// Copiado do motor do Peão Brabo (../Xadrez/packages/engine/src/search.ts) em 2026-11-23, sem mudança de lógica.
// Cópia versionada: ao mexer no original, traga de novo e rode os testes de perft (engine/perft.test.ts).
// Busca: aprofundamento iterativo + negamax alfa-beta (PVS), quiescência (capturas + promoções),
// ordenação MVV-LVA, killers, histórico, tabela de transposição, extensão de xeque,
// poda de lance nulo, poda reversa de futilidade e LMR leve. Multi-PV na raiz.

import { Board, KING, moveCaptured, movePiece, movePromo, moveTo, moveToUci, QUEEN } from './board';
import { evaluate } from './eval';

export const MATE_SCORE = 100000;
/** Qualquer placar com módulo acima disso é placar de mate. */
export const MATE_BOUND = MATE_SCORE - 1000;
const INF = 1000000;
const MAX_PLY = 128;
const MAX_DEPTH = 64;

const TT_BITS = 18;
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 1;
const TT_LOWER = 2;
const TT_UPPER = 3;

// Valor aproximado das peças para poda delta da quiescência.
const DELTA_VALUE = [0, 100, 320, 330, 500, 900, 0, 0];

export interface SearchOptions {
  maxDepth?: number;
  timeMs?: number;
  maxNodes?: number;
  now?: () => number;
  multiPv?: number;
}

export interface ScoredMove {
  uci: string;
  score: number;
}

export interface AnalysisResult {
  best: string | null;
  score: number;
  depth: number;
  nodes: number;
  lines: ScoredMove[];
}

export function isMateScore(score: number): boolean {
  return Math.abs(score) >= MATE_BOUND;
}

function toTT(score: number, ply: number): number {
  if (score >= MATE_BOUND) return score + ply;
  if (score <= -MATE_BOUND) return score - ply;
  return score;
}

function fromTT(score: number, ply: number): number {
  if (score >= MATE_BOUND) return score - ply;
  if (score <= -MATE_BOUND) return score + ply;
  return score;
}

interface RootMove {
  move: number;
  score: number;
  exact: boolean;
}

class Searcher {
  private board!: Board;
  nodes = 0;
  private stopped = false;
  private deadline = Infinity;
  private maxNodes = Infinity;
  private now: () => number = () => Date.now();

  // Tabela de transposição (vetores paralelos). `ttGen` invalida entradas de buscas anteriores.
  private readonly ttKey = new Int32Array(TT_SIZE);
  private readonly ttMove = new Int32Array(TT_SIZE);
  private readonly ttScore = new Int32Array(TT_SIZE);
  private readonly ttDepth = new Int8Array(TT_SIZE);
  private readonly ttFlag = new Uint8Array(TT_SIZE);
  private readonly ttGen = new Uint8Array(TT_SIZE);
  private gen = 0;

  private readonly moves = new Int32Array(MAX_PLY * 256);
  private readonly scores = new Int32Array(MAX_PLY * 256);
  private readonly killers = new Int32Array(MAX_PLY * 2);
  private readonly history = new Int32Array(16 * 128);

  run(board: Board, opts: SearchOptions): AnalysisResult {
    this.board = board;
    this.nodes = 0;
    this.stopped = false;
    this.now = opts.now ?? (() => Date.now());
    const noLimits = opts.maxDepth === undefined && opts.timeMs === undefined && opts.maxNodes === undefined;
    const timeMs = opts.timeMs ?? (noLimits ? 1000 : Infinity);
    const maxDepth = Math.max(1, Math.min(MAX_DEPTH, Math.floor(opts.maxDepth ?? MAX_DEPTH)));
    const multiPv = Math.max(1, Math.floor(opts.multiPv ?? 1));
    const start = this.now();
    this.deadline = start + Math.max(0, timeMs);
    this.maxNodes = opts.maxNodes ?? Infinity;

    // Nova geração da TT (equivale a limpá-la) e heurísticas zeradas: resultados reprodutíveis.
    this.gen = (this.gen + 1) & 255;
    if (this.gen === 0) {
      this.ttGen.fill(0);
      this.gen = 1;
    }
    this.killers.fill(0);
    this.history.fill(0);

    const b = board;
    const legal = b.legalMoves();
    if (legal.length === 0) {
      const score = b.inCheck() ? -MATE_SCORE : 0;
      return { best: null, score, depth: 0, nodes: 0, lines: [] };
    }

    // "Profundidade 0": avaliação estática depois de cada lance, garante resposta mesmo se parar cedo.
    const root: RootMove[] = legal.map((m) => {
      b.make(m);
      const s = -evaluate(b);
      b.unmake(m);
      return { move: m, score: s, exact: true };
    });
    root.sort((x, y) => y.score - x.score);
    let lines: RootMove[] = root.slice(0, multiPv).map((r) => ({ ...r }));
    let completedDepth = 0;

    for (let depth = 1; depth <= maxDepth; depth++) {
      const iter: RootMove[] = [];
      // Placares exatos desta iteração, em ordem decrescente (no máximo multiPv).
      const top: number[] = [];
      let completed = 0;
      for (const rm of root) {
        const lower = top.length >= multiPv ? top[multiPv - 1]! : -INF;
        b.make(rm.move);
        let s: number;
        if (lower === -INF) {
          s = -this.negamax(depth - 1, -INF, INF, 1, true);
        } else {
          s = -this.negamax(depth - 1, -lower - 1, -lower, 1, true);
          if (s > lower && !this.stopped) s = -this.negamax(depth - 1, -INF, -lower, 1, true);
        }
        b.unmake(rm.move);
        if (this.stopped) break;
        const exact = lower === -INF || s > lower;
        iter.push({ move: rm.move, score: s, exact });
        if (exact) {
          let i = top.length;
          top.push(s);
          while (i > 0 && top[i - 1]! < s) {
            top[i] = top[i - 1]!;
            i--;
          }
          top[i] = s;
          if (top.length > multiPv) top.length = multiPv;
        }
        completed++;
      }

      if (this.stopped) {
        // Iteração incompleta: com 1 linha, o primeiro lance (o melhor anterior) foi buscado com
        // janela cheia, então qualquer lance exato que o supere é confiável.
        if (multiPv === 1 && completed > 0) {
          let bestIt = iter[0]!;
          for (const r of iter) if (r.exact && r.score > bestIt.score) bestIt = r;
          if (bestIt.move !== lines[0]!.move || completedDepth === 0) lines = [bestIt];
          else lines = [{ ...lines[0]!, score: bestIt.score }];
        }
        break;
      }

      // Iteração completa: reordena a raiz (exatos primeiro em caso de empate).
      for (let i = 0; i < root.length; i++) root[i] = iter[i]!;
      root.sort((x, y) => y.score - x.score || Number(y.exact) - Number(x.exact));
      lines = root.filter((r) => r.exact).slice(0, multiPv);
      completedDepth = depth;

      const best = lines[0]!.score;
      if (multiPv === 1 && isMateScore(best) && MATE_SCORE - Math.abs(best) <= depth) break;
      if (root.length === 1 && depth >= 4) break;
      // Não começa uma iteração que provavelmente não terminaria.
      if (this.deadline !== Infinity && this.now() - start > (this.deadline - start) * 0.5) break;
      // Idem para o orçamento de nós (critério determinístico, independe do relógio).
      if (this.nodes >= this.maxNodes * 0.5) break;
    }

    return {
      best: moveToUci(lines[0]!.move),
      score: lines[0]!.score,
      depth: completedDepth,
      nodes: this.nodes,
      lines: lines.map((l) => ({ uci: moveToUci(l.move), score: l.score })),
    };
  }

  private checkLimits(): void {
    if ((this.nodes & 1023) === 0 && (this.nodes >= this.maxNodes || this.now() >= this.deadline)) {
      this.stopped = true;
    }
  }

  private scoreMoves(base: number, end: number, ttMove: number, ply: number): void {
    const k1 = this.killers[ply * 2]!;
    const k2 = this.killers[ply * 2 + 1]!;
    for (let i = base; i < end; i++) {
      const m = this.moves[i]!;
      let s: number;
      const capt = moveCaptured(m);
      const promo = movePromo(m);
      if (m === ttMove) s = 3000000;
      else if (capt || promo === QUEEN)
        s = 2000000 + (capt & 7) * 64 - (movePiece(m) & 7) + (promo ? 600 : 0);
      else if (promo)
        s = -1000000; // subpromoções por último
      else if (m === k1) s = 1900000;
      else if (m === k2) s = 1800000;
      else s = this.history[movePiece(m) * 128 + moveTo(m)]!;
      this.scores[i] = s;
    }
  }

  /** Seleção: traz o lance de maior nota para a posição i. */
  private pickNext(i: number, end: number): number {
    const moves = this.moves;
    const scores = this.scores;
    let bi = i;
    let bs = scores[i]!;
    for (let j = i + 1; j < end; j++) {
      if (scores[j]! > bs) {
        bs = scores[j]!;
        bi = j;
      }
    }
    if (bi !== i) {
      const tm = moves[i]!;
      moves[i] = moves[bi]!;
      moves[bi] = tm;
      scores[bi] = scores[i]!;
      scores[i] = bs;
    }
    return moves[i]!;
  }

  private negamax(depth: number, alpha: number, beta: number, ply: number, allowNull: boolean): number {
    const b = this.board;

    // Empates: regra dos 50 lances, repetição, material insuficiente.
    if (b.halfmove >= 100 || b.isRepetition() || b.insufficientMaterial()) return 0;
    // Poda por distância de mate.
    const ma = -MATE_SCORE + ply;
    if (alpha < ma) alpha = ma;
    const mb = MATE_SCORE - ply - 1;
    if (beta > mb) beta = mb;
    if (alpha >= beta) return alpha;

    const inCheck = b.inCheck();
    if (inCheck && ply < MAX_PLY / 2) depth++; // extensão de xeque
    if (depth <= 0) return this.qsearch(alpha, beta, ply);
    if (ply >= MAX_PLY - 2) return evaluate(b);

    this.nodes++;
    this.checkLimits();
    if (this.stopped) return 0;

    const pv = beta - alpha > 1;
    const idx = b.hashLo & TT_MASK;
    let ttMove = 0;
    if (this.ttGen[idx] === this.gen && this.ttKey[idx] === b.hashHi) {
      ttMove = this.ttMove[idx]!;
      if (!pv && this.ttDepth[idx]! >= depth) {
        const s = fromTT(this.ttScore[idx]!, ply);
        const flag = this.ttFlag[idx]!;
        if (flag === TT_EXACT || (flag === TT_LOWER && s >= beta) || (flag === TT_UPPER && s <= alpha)) {
          return s;
        }
      }
    }

    if (!pv && !inCheck && Math.abs(beta) < MATE_BOUND) {
      const staticEval = evaluate(b);
      // Poda reversa de futilidade.
      if (depth <= 3 && staticEval - 120 * depth >= beta) return staticEval;
      // Poda de lance nulo.
      if (allowNull && depth >= 3 && staticEval >= beta && b.hasNonPawn(b.side)) {
        const r = depth >= 6 ? 3 : 2;
        b.makeNull();
        const s = -this.negamax(depth - 1 - r, -beta, -beta + 1, ply + 1, false);
        b.unmakeNull();
        if (this.stopped) return 0;
        if (s >= beta) return s >= MATE_BOUND ? beta : s;
      }
    }

    const base = ply * 256;
    const end = b.genMoves(this.moves, base, false);
    this.scoreMoves(base, end, ttMove, ply);
    const k1 = this.killers[ply * 2]!;
    const k2 = this.killers[ply * 2 + 1]!;
    const origAlpha = alpha;
    let best = -INF;
    let bestMove = 0;
    let legal = 0;

    for (let i = base; i < end; i++) {
      const m = this.pickNext(i, end);
      if (!b.makeLegal(m)) continue;
      legal++;
      const quiet = moveCaptured(m) === 0 && movePromo(m) === 0;
      let s: number;
      if (legal === 1) {
        s = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
      } else {
        let r = 0;
        if (depth >= 3 && legal > 3 && quiet && !inCheck && m !== k1 && m !== k2 && !b.inCheck()) {
          r = legal > 8 && depth >= 5 ? 2 : 1;
        }
        s = -this.negamax(depth - 1 - r, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && r > 0 && !this.stopped)
          s = -this.negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && s < beta && !this.stopped)
          s = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
      }
      b.unmake(m);
      if (this.stopped) return 0;
      if (s > best) {
        best = s;
        bestMove = m;
        if (s > alpha) {
          alpha = s;
          if (s >= beta) {
            if (quiet) {
              if (m !== k1) {
                this.killers[ply * 2 + 1] = k1;
                this.killers[ply * 2] = m;
              }
              const h = movePiece(m) * 128 + moveTo(m);
              const v = this.history[h]! + depth * depth;
              this.history[h] = v;
              if (v > 500000)
                for (let j = 0; j < this.history.length; j++) this.history[j] = this.history[j]! >> 1;
            }
            break;
          }
        }
      }
    }

    if (legal === 0) return inCheck ? -MATE_SCORE + ply : 0;

    // Grava na TT (substitui sempre que for de outra geração/posição ou não for mais rasa).
    if (this.ttGen[idx] !== this.gen || this.ttKey[idx] !== b.hashHi || depth >= this.ttDepth[idx]!) {
      this.ttGen[idx] = this.gen;
      this.ttKey[idx] = b.hashHi;
      this.ttMove[idx] = bestMove;
      this.ttScore[idx] = toTT(best, ply);
      this.ttDepth[idx] = depth;
      this.ttFlag[idx] = best >= beta ? TT_LOWER : best > origAlpha ? TT_EXACT : TT_UPPER;
    }
    return best;
  }

  private qsearch(alpha: number, beta: number, ply: number): number {
    const b = this.board;
    this.nodes++;
    this.checkLimits();
    if (this.stopped) return 0;
    if (ply >= MAX_PLY - 2) return evaluate(b);

    // Em xeque não há "ficar parado": geram-se todas as evasões.
    const inCheck = b.inCheck();
    let best: number;
    if (inCheck) {
      best = -MATE_SCORE + ply;
    } else {
      const stand = evaluate(b);
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      best = stand;
    }

    const base = ply * 256;
    const end = b.genMoves(this.moves, base, !inCheck);
    this.scoreMoves(base, end, 0, ply);
    let legal = 0;
    for (let i = base; i < end; i++) {
      const m = this.pickNext(i, end);
      if (!inCheck) {
        // Poda delta: nem ganhando a peça a nota chega perto de alfa.
        const gain = DELTA_VALUE[moveCaptured(m) & 7]! + (movePromo(m) ? 800 : 0);
        if (best + gain + 200 < alpha) continue;
        // O rei nunca é capturado (lance ilegal antes disso), mas por segurança:
        if ((moveCaptured(m) & 7) === KING) continue;
      }
      if (!b.makeLegal(m)) continue;
      legal++;
      const s = -this.qsearch(-beta, -alpha, ply + 1);
      b.unmake(m);
      if (this.stopped) return 0;
      if (s > best) {
        best = s;
        if (s > alpha) {
          alpha = s;
          if (s >= beta) break;
        }
      }
    }
    if (inCheck && legal === 0) return -MATE_SCORE + ply;
    return best;
  }
}

let searcher: Searcher | null = null;

/** Busca a partir de um tabuleiro já carregado (o tabuleiro volta ao estado original ao final). */
export function searchBoard(board: Board, opts: SearchOptions = {}): AnalysisResult {
  if (!searcher) searcher = new Searcher();
  return searcher.run(board, opts);
}
