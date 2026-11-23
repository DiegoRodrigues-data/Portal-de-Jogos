// O Guará como adversário de damas. Puro, com a aleatoriedade por `rng` injetado.
// Nível 1: lance legal ao acaso (a captura já é obrigatória pelas regras).
// Nível 2: guloso — o lance que deixa mais material depois da resposta imediata (busca de 2
// meios-lances que só conta peças, sem extensão: não vê trocas mais longas).
// Nível 3 em diante: busca alfa-beta rasa (profundidade = nível), com avaliação de posição
// e extensão nas capturas obrigatórias para não parar a conta no meio de uma troca.
import { BoardRules, crownRow, isKing, legalMoves, Move, play, Position, sideOf } from './board';

export const AI = {
  /** Valor de cada peça (a dama de longo alcance vale umas três peças comuns). */
  man: 100,
  king: 300,
  /** Por fileira que a peça comum já avançou. */
  advance: 4,
  /** Peça na fileira de trás (protege contra a promoção do outro). */
  guard: 6,
  /** Plies a mais, no máximo, seguindo capturas obrigatórias depois da profundidade. */
  extension: 6,
  win: 100000,
  /** Profundidade da dica (o melhor lance que o motor acha rápido). */
  hintDepth: 6,
};

/** Avaliação da posição para as brancas (positivo = brancas melhor). */
export function evaluate(pos: Position, greedy = false): number {
  const { size, cells } = pos;
  let score = 0;
  for (let sq = 0; sq < cells.length; sq++) {
    const p = cells[sq];
    if (p === 0) {
      continue;
    }
    const side = sideOf(p) as 1 | -1;
    let v: number;
    if (isKing(p)) {
      v = AI.king;
    } else if (greedy) {
      v = AI.man;
    } else {
      const r = Math.floor(sq / size);
      const advanced = side === 1 ? size - 1 - r : r;
      v = AI.man + advanced * AI.advance + (r === crownRow(size, -side as 1 | -1) ? AI.guard : 0);
    }
    score += side * v;
  }
  return score;
}

function negamax(
  pos: Position,
  rules: BoardRules,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ext: number,
  greedy: boolean,
): number {
  const moves = legalMoves(pos, rules);
  if (moves.length === 0) {
    return -AI.win + ply;
  }
  if (pos.quiet >= rules.kingDraw) {
    return 0;
  }
  if (depth <= 0) {
    if (moves[0].captured.length === 0 || ext <= 0) {
      return evaluate(pos, greedy) * pos.turn;
    }
    depth = 1;
    ext--;
  }
  let best = -Infinity;
  for (const m of moves) {
    const v = -negamax(play(pos, m), rules, depth - 1, -beta, -alpha, ply + 1, ext, greedy);
    if (v > best) {
      best = v;
    }
    if (v > alpha) {
      alpha = v;
    }
    if (alpha >= beta) {
      break;
    }
  }
  return best;
}

function shuffle<T>(list: T[], rng: () => number): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * O melhor lance por busca de profundidade `depth` (empates resolvidos pela ordem
 * embaralhada). `greedy`: só conta peças e não estende as capturas (o nível 2).
 */
export function searchMove(
  pos: Position,
  rules: BoardRules,
  depth: number,
  rng: () => number,
  greedy = false,
): Move {
  const moves = shuffle(legalMoves(pos, rules), rng);
  if (moves.length <= 1) {
    return moves[0];
  }
  // capturas maiores e promoções primeiro: cortes mais cedo
  moves.sort((a, b) => b.captured.length - a.captured.length || Number(b.promotes) - Number(a.promotes));
  let best = moves[0];
  let alpha = -Infinity;
  for (const m of moves) {
    const v = -negamax(
      play(pos, m),
      rules,
      depth - 1,
      -Infinity,
      -alpha,
      1,
      greedy ? 0 : AI.extension,
      greedy,
    );
    if (v > alpha) {
      alpha = v;
      best = m;
    }
  }
  return best;
}

/** Profundidade da busca por nível (o 2 só olha a resposta imediata). */
export function depthFor(level: number): number {
  return level <= 2 ? 2 : level;
}

/** O lance do Guará no nível `level` (1 em diante). */
export function chooseMove(pos: Position, rules: BoardRules, level: number, rng: () => number): Move {
  const moves = legalMoves(pos, rules);
  if (moves.length <= 1 || level <= 1) {
    return moves[Math.floor(rng() * moves.length)];
  }
  return searchMove(pos, rules, depthFor(level), rng, level === 2);
}
