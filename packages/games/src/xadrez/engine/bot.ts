// Copiado do motor do Peão Brabo (../Xadrez/packages/engine/src/bot.ts) em 2026-11-23, sem mudança de lógica.
// Cópia versionada: ao mexer no original, traga de novo e rode os testes de perft (engine/perft.test.ts).
// Jogador simulado com força "humana": profundidade/orçamento conforme o Elo, ruído gaussiano
// na avaliação dos candidatos, escolha por softmax e erros ocasionais ("blunders") plausíveis.

import { BISHOP, Board, KNIGHT, moveCaptured, movePiece, moveTo, PAWN, QUEEN, ROOK, F_CASTLE } from './board';
import { isMateScore, MATE_SCORE, searchBoard } from './search';

export type BotStyle = 'equilibrado' | 'agressivo' | 'solido' | 'caotico';

export interface BotProfile {
  elo: number;
  style?: BotStyle;
  /** 0..1: chance extra de escolher um lance claramente pior (soma-se à taxa base do Elo). */
  blunderRate?: number;
  rng?: () => number;
  /** Teto de tempo por lance (ms). */
  timeMs?: number;
  now?: () => number;
}

export interface BotMove {
  uci: string;
  score: number;
  best: string;
  bestScore: number;
}

/** PRNG pequeno e determinístico (mulberry32), devolve [0, 1). */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const defaultRng = mulberry32(0x0b0a7);

const MIN_ELO = 250;
const MAX_ELO = 2400;

// Pontos de ancoragem para interpolação linear dos parâmetros.
const ANCHOR_ELO = [250, 800, 1200, 1600, 2000, 2400];
const ANCHOR_SIGMA = [220, 120, 70, 40, 18, 6]; // desvio do ruído (cp)
const ANCHOR_TEMP = [90, 50, 30, 18, 10, 5]; // temperatura do softmax (cp)
const ANCHOR_BLUNDER = [0.3, 0.15, 0.08, 0.04, 0.015, 0.004]; // chance base de erro
const ANCHOR_MAX_LOSS = [600, 450, 350, 250, 200, 150]; // perda máxima de um erro "plausível"
const ANCHOR_MIN_LOSS = [80, 80, 70, 60, 50, 40]; // perda mínima para contar como erro
// Orçamento de nós: limite principal (determinístico) até ~1600; acima disso o teto de tempo manda.
const ANCHOR_NODES = [3000, 8000, 15000, 30000, 50000, 80000];
const ANCHOR_TIME = [25, 35, 50, 75, 95, 120]; // ms (teto padrão)

function interp(elo: number, values: number[]): number {
  if (elo <= ANCHOR_ELO[0]!) return values[0]!;
  for (let i = 1; i < ANCHOR_ELO.length; i++) {
    const e1 = ANCHOR_ELO[i]!;
    if (elo <= e1) {
      const e0 = ANCHOR_ELO[i - 1]!;
      const t = (elo - e0) / (e1 - e0);
      return values[i - 1]! + (values[i]! - values[i - 1]!) * t;
    }
  }
  return values[values.length - 1]!;
}

interface EloParams {
  depth: number;
  multiPv: number;
  nodes: number;
  timeMs: number;
  sigma: number;
  temp: number;
  blunder: number;
  minLoss: number;
  maxLoss: number;
}

function eloParams(elo: number): EloParams {
  const depth = elo < 600 ? 1 : elo < 1000 ? 2 : elo < 1400 ? 3 : elo < 1800 ? 4 : elo < 2200 ? 5 : 6;
  return {
    depth,
    multiPv: elo < 1000 ? 10 : elo < 1800 ? 6 : 4,
    nodes: Math.round(interp(elo, ANCHOR_NODES)),
    timeMs: interp(elo, ANCHOR_TIME),
    sigma: interp(elo, ANCHOR_SIGMA),
    temp: interp(elo, ANCHOR_TEMP),
    blunder: interp(elo, ANCHOR_BLUNDER),
    minLoss: interp(elo, ANCHOR_MIN_LOSS),
    maxLoss: interp(elo, ANCHOR_MAX_LOSS),
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Converte placar de mate em um valor finito (mate mais curto vale mais) para o softmax. */
function utilityScore(score: number): number {
  if (!isMateScore(score)) return score;
  const plies = MATE_SCORE - Math.abs(score);
  return Math.sign(score) * (3000 - plies * 10);
}

const PIECE_VALUE = [0, 100, 320, 330, 500, 900, 0, 0];

interface Candidate {
  uci: string;
  score: number;
  util: number;
}

export function pickMove(fen: string, profile: BotProfile): BotMove {
  const elo = Math.min(MAX_ELO, Math.max(MIN_ELO, Number.isFinite(profile.elo) ? profile.elo : 1200));
  const style: BotStyle = profile.style ?? 'equilibrado';
  const rng = profile.rng ?? defaultRng;
  const p = eloParams(elo);

  let sigma = p.sigma;
  let temp = p.temp;
  let blunder = p.blunder + Math.min(1, Math.max(0, profile.blunderRate ?? 0));
  let maxLoss = p.maxLoss;
  let multiPv = p.multiPv;
  if (style === 'caotico') {
    sigma *= 1.6;
    temp *= 1.8;
    blunder += 0.05;
    multiPv += 2;
  } else if (style === 'solido') {
    sigma *= 0.75;
    blunder *= 0.5;
    maxLoss *= 0.7;
  }
  blunder = Math.min(0.9, blunder);

  const timeMs = Math.min(p.timeMs, profile.timeMs ?? Infinity);
  const board = new Board(fen);
  const res = searchBoard(board, {
    maxDepth: p.depth,
    maxNodes: p.nodes,
    timeMs,
    multiPv,
    ...(profile.now ? { now: profile.now } : {}),
  });
  if (!res.best || res.lines.length === 0) throw new Error('Sem lances legais nesta posição');

  const best = res.lines[0]!;
  const result = (c: { uci: string; score: number }): BotMove => ({
    uci: c.uci,
    score: c.score,
    best: best.uci,
    bestScore: best.score,
  });
  if (res.lines.length === 1) return result(best);

  const bestUtil = utilityScore(best.score);
  const us = board.side;
  const enemyKing = board.king[us ^ 1]!;
  const cands: Candidate[] = [];
  for (const line of res.lines) {
    const m = board.findUci(line.uci);
    let util = utilityScore(line.score);
    const loss = bestUtil - util;
    if (m !== 0 && style !== 'equilibrado' && style !== 'caotico') {
      util += styleBonus(board, m, style, enemyKing);
    }
    if (style === 'solido') util -= 0.5 * loss; // amplifica a perda: evita lances duvidosos
    cands.push({ uci: line.uci, score: line.score, util });
  }

  // Erro plausível: lance claramente pior, mas não absurdo (e nunca um que leve a mate).
  if (rng() < blunder) {
    const pool = cands.filter((c) => {
      const loss = bestUtil - utilityScore(c.score);
      return loss >= p.minLoss && loss <= maxLoss && !(isMateScore(c.score) && c.score < 0);
    });
    if (pool.length > 0) {
      const pick = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!;
      return result(pick);
    }
  }

  // Ruído gaussiano + softmax.
  let maxU = -Infinity;
  const noisy = cands.map((c) => {
    const u = c.util + gaussian(rng) * sigma;
    if (u > maxU) maxU = u;
    return u;
  });
  const weights = noisy.map((u) => Math.exp((u - maxU) / temp));
  const total = weights.reduce((a, w) => a + w, 0);
  let r = rng() * total;
  for (let i = 0; i < cands.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return result(cands[i]!);
  }
  return result(cands[0]!);
}

/** Ajuste de preferência por estilo (em centipeões), só usado na escolha entre candidatos. */
function styleBonus(board: Board, m: number, style: BotStyle, enemyKing: number): number {
  const captured = moveCaptured(m);
  const piece = movePiece(m);
  const to = moveTo(m);
  let bonus = 0;
  board.make(m);
  const givesCheck = board.inCheck();
  if (style === 'agressivo') {
    if (captured) bonus += 20 + PIECE_VALUE[captured & 7]! / 50;
    if (givesCheck) bonus += 35;
    const type = piece & 7;
    if (type === QUEEN || type === ROOK || type === KNIGHT || type === BISHOP || type === PAWN) {
      const df = Math.abs((to & 7) - (enemyKing & 7));
      const dr = Math.abs((to >> 4) - (enemyKing >> 4));
      if (Math.max(df, dr) <= 2) bonus += 12;
    }
  } else if (style === 'solido') {
    // Peça largada: atacada pelo adversário e sem defesa.
    const mover = board.side ^ 1;
    if (board.attacked(to, board.side) && !board.attacked(to, mover)) {
      bonus -= PIECE_VALUE[(board.sq[to]! & 7) as number]! / 3;
    }
    if (m & F_CASTLE) bonus += 20;
    if (givesCheck) bonus += 5;
  }
  board.unmake(m);
  return bonus;
}
