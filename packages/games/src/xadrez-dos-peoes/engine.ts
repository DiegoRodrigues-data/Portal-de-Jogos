// Xadrez dos Peões: só os 16 peões, na posição inicial do xadrez. O peão anda uma casa
// para a frente (duas na primeira vez), captura na diagonal; vence quem levar um peão até
// a última fileira ou deixar o outro sem lance (todos travados ou capturados). Sem en
// passant (fica de fora de propósito: é a regra mais difícil de ver para 5–7 anos).
// Toda partida termina: cada lance faz um peão andar ao menos uma casa para a frente.
//
// O Guará tem três jeitos de jogar: Sonolento (lance ao acaso), Comilão (captura sempre
// que pode, senão ao acaso) e Esperto (busca alfa-beta de 4 meios-lances). Puro e
// determinístico: aleatoriedade por `rng`, relógio por `dt`.
//
// Casas: 0..63, `rank * 8 + file`, rank 0 = 1ª fileira (lado das brancas).
import { AgeTuning, NO_TUNING } from '../shared/age';

export type Color = 'w' | 'b';
export type Cell = Color | null;
export type Square = number;
export type Move = { from: Square; to: Square; capture: boolean };
export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Mode = 'guara' | 'dois';

export const LEVELS = [{ id: 'guara-sonolento' }, { id: 'guara-comilao' }, { id: 'guara-esperto' }] as const;
export const TWO_PLAYERS = 'dois-jogadores';

export const RULES = {
  /** Segundos que o Guará "pensa" antes de jogar (× tempo da idade). */
  thinkTime: 1,
  /** Profundidade (meios-lances) do Esperto e da dica. */
  depth: 4,
  /** Pontos: cada peão capturado; vencer; bônus por nível vencido (Sonolento, Comilão, Esperto). */
  capture: 10,
  win: 100,
  levelBonus: [0, 40, 80],
};

/** Jeito do Guará sugerido pela idade: 5 anos Sonolento, 6 Comilão, 7 ou mais Esperto. */
export function levelForAge(age?: number | null): number {
  if (age === undefined || age === null || !Number.isFinite(age)) {
    return 1;
  }
  return Math.max(0, Math.min(2, Math.floor(age) - 5));
}

export type EndReason = 'chegou' | 'semLances' | 'semPeoes';
export type Outcome = { winner: Color; reason: EndReason };
export type Message = 'noMoves' | 'notYours';

export type EngineEvent =
  | { kind: 'move'; by: Color; capture: boolean; near: boolean }
  | { kind: 'hint' }
  | { kind: 'undo' }
  | { kind: 'end'; outcome: Outcome };

export type Game = {
  phase: Phase;
  mode: Mode;
  level: number;
  human: Color;
  tuning: AgeTuning;
  cells: Cell[];
  side: Color;
  /** Posições antes de cada lance (para desfazer) e os lances feitos. */
  history: { cells: Cell[]; side: Color }[];
  moves: Move[];
  movers: Color[];
  selected: Square | null;
  targets: { to: Square; capture: boolean }[];
  cursor: Square;
  hint: { from: Square; to: Square } | null;
  hints: number;
  undos: number;
  think: number;
  outcome: Outcome | null;
  message: Message | null;
  flipped: boolean;
  time: number;
  events: EngineEvent[];
};

export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const forward = (c: Color) => (c === 'w' ? 8 : -8);
const lastRank = (c: Color) => (c === 'w' ? 7 : 0);
const startRank = (c: Color) => (c === 'w' ? 1 : 6);
export const squareName = (sq: Square) => `${'abcdefgh'[sq & 7]}${(sq >> 3) + 1}`;

/** Posição inicial: peões brancos na 2ª fileira, pretos na 7ª. */
export function initialCells(): Cell[] {
  const cells: Cell[] = Array(64).fill(null);
  for (let f = 0; f < 8; f++) {
    cells[8 + f] = 'w';
    cells[48 + f] = 'b';
  }
  return cells;
}

/** Posição a partir de 8 linhas (de cima, 8ª fileira, para baixo): 'w', 'b' ou '.'. */
export function cellsFrom(rows: string[]): Cell[] {
  const cells: Cell[] = Array(64).fill(null);
  rows.forEach((row, i) => {
    for (let f = 0; f < 8; f++) {
      const ch = row[f];
      cells[(7 - i) * 8 + f] = ch === 'w' ? 'w' : ch === 'b' ? 'b' : null;
    }
  });
  return cells;
}

/** Lances de `side`: uma casa à frente (duas da fileira inicial) e captura na diagonal. */
export function legalMoves(cells: Cell[], side: Color): Move[] {
  const out: Move[] = [];
  const d = forward(side);
  for (let s = 0; s < 64; s++) {
    if (cells[s] !== side) {
      continue;
    }
    const file = s & 7;
    const one = s + d;
    if (one < 0 || one > 63) {
      continue;
    }
    if (cells[one] === null) {
      out.push({ from: s, to: one, capture: false });
      const two = one + d;
      if (s >> 3 === startRank(side) && cells[two] === null) {
        out.push({ from: s, to: two, capture: false });
      }
    }
    for (const df of [-1, 1]) {
      if (file + df < 0 || file + df > 7) {
        continue;
      }
      const to = one + df;
      if (cells[to] === other(side)) {
        out.push({ from: s, to, capture: true });
      }
    }
  }
  return out;
}

/** Resultado depois que `mover` jogou (ou null se a partida segue). */
export function outcomeAfter(cells: Cell[], mover: Color, to: Square): Outcome | null {
  if (to >> 3 === lastRank(mover)) {
    return { winner: mover, reason: 'chegou' };
  }
  const opp = other(mover);
  if (!cells.includes(opp)) {
    return { winner: mover, reason: 'semPeoes' };
  }
  if (legalMoves(cells, opp).length === 0) {
    return { winner: mover, reason: 'semLances' };
  }
  return null;
}

export function createGame(tuning: AgeTuning = NO_TUNING): Game {
  return {
    phase: 'start',
    mode: 'guara',
    level: 1,
    human: 'w',
    tuning,
    cells: initialCells(),
    side: 'w',
    history: [],
    moves: [],
    movers: [],
    selected: null,
    targets: [],
    cursor: 12,
    hint: null,
    hints: 0,
    undos: 0,
    think: 0,
    outcome: null,
    message: null,
    flipped: false,
    time: 0,
    events: [],
  };
}

export type MatchOptions = { mode?: Mode; level?: number; human?: Color; cells?: Cell[]; side?: Color };

export function startMatch(g: Game, opts: MatchOptions = {}) {
  g.mode = opts.mode ?? g.mode;
  g.level = Math.max(0, Math.min(LEVELS.length - 1, opts.level ?? g.level));
  g.human = opts.human ?? g.human;
  g.cells = opts.cells ? [...opts.cells] : initialCells();
  g.side = opts.side ?? 'w';
  g.history = [];
  g.moves = [];
  g.movers = [];
  g.selected = null;
  g.targets = [];
  g.cursor = g.mode === 'guara' && g.human === 'b' ? 52 : 12;
  g.hint = null;
  g.hints = 0;
  g.undos = 0;
  g.outcome = null;
  g.message = null;
  g.flipped = g.mode === 'guara' && g.human === 'b';
  g.time = 0;
  g.events.length = 0;
  g.phase = 'playing';
  g.think = guaraTurn(g) ? thinkTime(g) : 0;
}

export const guaraTurn = (g: Game) => g.mode === 'guara' && g.side !== g.human;
export const humanTurn = (g: Game) => g.phase === 'playing' && !g.outcome && !guaraTurn(g);
const thinkTime = (g: Game) => RULES.thinkTime * g.tuning.time;

export function targetsFrom(g: Game, sq: Square) {
  return legalMoves(g.cells, g.side)
    .filter((m) => m.from === sq)
    .map((m) => ({ to: m.to, capture: m.capture }));
}

/** Peões a um lance da última fileira (brilham no tabuleiro). */
export function nearEnd(cells: Cell[]): Square[] {
  const out: Square[] = [];
  cells.forEach((c, s) => {
    if (c && s >> 3 === lastRank(c) - Math.sign(forward(c))) {
      out.push(s);
    }
  });
  return out;
}

/** Toque (ou Enter) numa casa: escolhe o peão, joga para uma casa marcada ou desmarca. */
export function tap(g: Game, sq: Square) {
  if (!humanTurn(g)) {
    return;
  }
  g.cursor = sq;
  if (g.selected !== null && g.targets.some((t) => t.to === sq)) {
    const m = legalMoves(g.cells, g.side).find((x) => x.from === g.selected && x.to === sq)!;
    applyMove(g, m);
    return;
  }
  const mine = g.cells[sq] === g.side;
  if (mine && g.selected !== sq) {
    g.selected = sq;
    g.targets = targetsFrom(g, sq);
    g.message = g.targets.length === 0 ? 'noMoves' : null;
    return;
  }
  g.selected = null;
  g.targets = [];
  g.message = g.cells[sq] && !mine ? 'notYours' : null;
}

/** Joga um lance (testes e piloto automático); devolve se era legal. */
export function play(g: Game, from: Square, to: Square): boolean {
  if (g.phase !== 'playing' || g.outcome) {
    return false;
  }
  const m = legalMoves(g.cells, g.side).find((x) => x.from === from && x.to === to);
  if (!m) {
    return false;
  }
  applyMove(g, m);
  return true;
}

function applyMove(g: Game, m: Move) {
  const by = g.side;
  g.history.push({ cells: [...g.cells], side: g.side });
  g.cells[m.to] = by;
  g.cells[m.from] = null;
  g.moves.push(m);
  g.movers.push(by);
  g.side = other(by);
  g.selected = null;
  g.targets = [];
  g.hint = null;
  g.message = null;
  g.cursor = m.to;
  const near = m.to >> 3 === lastRank(by) - Math.sign(forward(by));
  g.events.push({ kind: 'move', by, capture: m.capture, near });
  const o = outcomeAfter(g.cells, by, m.to);
  if (o) {
    g.outcome = o;
    g.phase = 'over';
    g.events.push({ kind: 'end', outcome: o });
  }
  g.think = guaraTurn(g) ? thinkTime(g) : 0;
}

export function step(g: Game, dt: number, rng: () => number) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (guaraTurn(g) && !g.outcome) {
    g.think -= dt;
    if (g.think <= 0) {
      guaraMove(g, rng);
    }
  }
}

/** O lance do Guará pelo jeito do nível. */
export function guaraMove(g: Game, rng: () => number) {
  if (g.outcome) {
    return;
  }
  const m = chooseMove(g.cells, g.side, g.level, rng);
  if (m) {
    applyMove(g, m);
  }
}

const pick = <T>(list: T[], rng: () => number): T =>
  list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;

/** Lance para `side` no nível `level` (0 Sonolento, 1 Comilão, 2 Esperto). */
export function chooseMove(cells: Cell[], side: Color, level: number, rng: () => number): Move | null {
  const moves = legalMoves(cells, side);
  if (moves.length === 0) {
    return null;
  }
  if (level <= 0) {
    return pick(moves, rng);
  }
  if (level === 1) {
    const wins = moves.filter((m) => m.to >> 3 === lastRank(side));
    if (wins.length) {
      return pick(wins, rng);
    }
    const captures = moves.filter((m) => m.capture);
    return pick(captures.length ? captures : moves, rng);
  }
  return bestMove(cells, side, RULES.depth, rng);
}

// ------------------------------------------------------------------ busca do Esperto

const WIN = 100000;

/** Avaliação do ponto de vista de `side`: peões, quanto andaram e se o caminho está livre. */
export function evaluate(cells: Cell[], side: Color): number {
  let score = 0;
  for (let s = 0; s < 64; s++) {
    const c = cells[s];
    if (!c) {
      continue;
    }
    const rank = s >> 3;
    const adv = c === 'w' ? rank - 1 : 6 - rank;
    let v = 100 + adv * adv * 6;
    // passado: nenhum peão do outro na frente, na mesma coluna ou nas vizinhas
    const file = s & 7;
    let passed = true;
    for (let r = rank + Math.sign(forward(c)); r >= 0 && r <= 7 && passed; r += Math.sign(forward(c))) {
      for (let f = Math.max(0, file - 1); f <= Math.min(7, file + 1); f++) {
        if (cells[r * 8 + f] === other(c)) {
          passed = false;
        }
      }
    }
    if (passed) {
      v += 30 + adv * 25;
    }
    score += c === side ? v : -v;
  }
  return score;
}

function negamax(
  cells: Cell[],
  side: Color,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
): number {
  const moves = legalMoves(cells, side);
  if (moves.length === 0) {
    return -WIN + ply;
  }
  if (depth === 0) {
    return evaluate(cells, side);
  }
  moves.sort((a, b) => Number(b.capture) - Number(a.capture));
  let best = -Infinity;
  for (const m of moves) {
    let score: number;
    if (m.to >> 3 === lastRank(side)) {
      score = WIN - ply - 1;
    } else {
      cells[m.to] = side;
      cells[m.from] = null;
      const opp = other(side);
      score = cells.includes(opp) ? -negamax(cells, opp, depth - 1, -beta, -alpha, ply + 1) : WIN - ply - 1;
      cells[m.from] = side;
      cells[m.to] = m.capture ? opp : null;
    }
    if (score > best) {
      best = score;
    }
    if (score > alpha) {
      alpha = score;
    }
    if (alpha >= beta) {
      break;
    }
  }
  return best;
}

/** Melhor lance por busca alfa-beta de `depth` meios-lances (empates sorteados por `rng`). */
export function bestMove(cells: Cell[], side: Color, depth: number, rng: () => number): Move | null {
  const moves = legalMoves(cells, side);
  if (moves.length === 0) {
    return null;
  }
  const work = [...cells];
  let best = -Infinity;
  let top: Move[] = [];
  for (const m of moves) {
    let score: number;
    if (m.to >> 3 === lastRank(side)) {
      score = WIN;
    } else {
      work[m.to] = side;
      work[m.from] = null;
      const opp = other(side);
      score = work.includes(opp) ? -negamax(work, opp, depth - 1, -WIN * 2, -best + 1, 1) : WIN;
      work[m.from] = side;
      work[m.to] = m.capture ? opp : null;
    }
    if (score > best) {
      best = score;
      top = [m];
    } else if (score === best) {
      top.push(m);
    }
  }
  return pick(top, rng);
}

/** Dica: o lance que o Esperto faria no lugar de quem joga. */
export function hint(g: Game, rng: () => number): boolean {
  if (!humanTurn(g)) {
    return false;
  }
  const m = bestMove(g.cells, g.side, RULES.depth, rng);
  if (!m) {
    return false;
  }
  g.hint = { from: m.from, to: m.to };
  g.selected = m.from;
  g.targets = targetsFrom(g, m.from);
  g.cursor = m.from;
  g.hints++;
  g.events.push({ kind: 'hint' });
  return true;
}

/** Desfaz o último lance de quem joga (contra o Guará, também a resposta dele). */
export function undo(g: Game): boolean {
  if (g.phase !== 'playing' || g.outcome || g.history.length === 0) {
    return false;
  }
  let plies = g.mode === 'guara' && !guaraTurn(g) ? 2 : 1;
  plies = Math.min(plies, g.history.length);
  if (g.mode === 'guara' && g.human === 'b' && g.history.length - plies < 1) {
    if (g.history.length < 2) {
      return false;
    }
    plies = g.history.length - 1;
  }
  const back = g.history[g.history.length - plies]!;
  g.history.length -= plies;
  g.moves.length -= plies;
  g.movers.length -= plies;
  g.cells = [...back.cells];
  g.side = back.side;
  g.selected = null;
  g.targets = [];
  g.hint = null;
  g.message = null;
  g.undos++;
  g.think = guaraTurn(g) ? thinkTime(g) : 0;
  g.events.push({ kind: 'undo' });
  return true;
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

export function flip(g: Game) {
  g.flipped = !g.flipped;
}

export function moveCursor(g: Game, dx: number, dy: number) {
  const s = g.flipped ? -1 : 1;
  const file = Math.max(0, Math.min(7, (g.cursor & 7) + dx * s));
  const rank = Math.max(0, Math.min(7, (g.cursor >> 3) - dy * s));
  g.cursor = rank * 8 + file;
}

/** Peões capturados por `by`. */
export const capturesBy = (g: Game, by: Color) =>
  g.moves.filter((m, i) => m.capture && g.movers[i] === by).length;
export const movesBy = (g: Game, by: Color) => g.movers.filter((c) => c === by).length;

/** Resultado para quem joga (no jogo a dois, pelas brancas): 1 venceu, 0 perdeu. */
export const outcomeFor = (g: Game) => (g.outcome ? (g.outcome.winner === g.human ? 1 : 0) : 0);

/** Pontos: peões capturados × 10 + vitória (100 + bônus do nível do Guará). */
export function scoreOf(g: Game): number {
  const bonus = g.mode === 'guara' ? RULES.levelBonus[g.level]! : 0;
  return capturesBy(g, g.human) * RULES.capture + outcomeFor(g) * (RULES.win + bonus);
}

export const modeId = (g: Game) => (g.mode === 'dois' ? TWO_PLAYERS : LEVELS[g.level]!.id);
