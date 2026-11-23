// Dama: a partida contra o Guará (ou dois jogadores no mesmo aparelho). Puro e
// determinístico (rng injetado, relógio por `dt`): seleção por toque/teclado, lances em
// cadeia casa a casa, dica, desfazer, o tempo de pensar do Guará e a animação dos lances.
// As regras do jogo de damas estão em board.ts e o adversário em ai.ts. Serve também à
// Dama Rápida (variante 'rapida', tabuleiro 6×6).
import { AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { chooseMove, searchMove, AI } from './ai';
import {
  BoardRules,
  Cells,
  countPieces,
  destination,
  initialPosition,
  legalMoves,
  Move,
  Outcome,
  outcome,
  play,
  Position,
  positionKey,
  Side,
  sideOf,
} from './board';

export type VariantId = 'classic' | 'rapida';
export type Mode = 'guara' | 'dois-jogadores';
export type Phase = 'start' | 'playing' | 'paused' | 'over';

export type Variant = {
  size: number;
  rows: number;
  /** Níveis do Guará que dá para escolher. */
  levels: number;
  /** A partir de que nível vale a lei da maioria (Infinity: nunca; 1: sempre). */
  majorityFrom: number;
  /** A lei da maioria no modo dois jogadores. */
  majorityTwoPlayers: boolean;
  /** Nível padrão por idade (anos inteiros, do menor para o maior); sem idade, `noAge`. */
  levelByAge: [number, number][];
  noAge: number;
  /** Desfazer: até que idade (exclusive); sem idade, liberado. */
  undoUntil: number;
};

export const RULES = {
  variants: {
    classic: {
      size: 8,
      rows: 3,
      levels: 5,
      majorityFrom: 1,
      majorityTwoPlayers: true,
      levelByAge: [
        [7, 1],
        [8, 2],
        [9, 3],
        [10, 3],
      ],
      noAge: 2,
      undoUntil: 9,
    } as Variant,
    rapida: {
      size: 6,
      rows: 2,
      levels: 3,
      // simplificada: só a captura obrigatória nos níveis 1–2
      majorityFrom: 3,
      majorityTwoPlayers: false,
      levelByAge: [
        [5, 1],
        [6, 1],
        [7, 2],
      ],
      noAge: 1,
      undoUntil: Infinity,
    } as Variant,
  },
  /** Lances seguidos só de damas, sem captura, para o empate (contando os dois jogadores). */
  kingDraw: 20,
  /** A mesma posição pela terceira vez empata. */
  repetitions: 3,
  /** Segundos que o Guará "pensa" antes de jogar (× tempo pela idade). */
  think: 0.7,
  /** Segundos de animação por casa do caminho (× tempo pela idade). */
  step: 0.26,
  /** Pontos por peça capturada e pelo resultado (× nível do Guará; dois jogadores = 1). */
  capturePoints: 10,
  winPoints: 100,
  drawPoints: 30,
};

/** O lado de quem joga contra o Guará (embaixo, começa). */
export const KID: Side = 1;

export type EngineEvent =
  | { kind: 'select'; sq: number }
  | { kind: 'move'; side: Side; move: Move }
  | { kind: 'capture'; side: Side; count: number }
  | { kind: 'promote'; side: Side }
  | { kind: 'invalid'; reason: Message }
  | { kind: 'hint' }
  | { kind: 'undo' }
  | { kind: 'think' }
  | { kind: 'over'; outcome: Outcome };

/** Explicação curta para a criança. */
export type Message = 'must-capture' | 'majority' | 'stuck' | null;

export type Stats = {
  /** Lances de quem joga (o lado de baixo). */
  moves: number;
  /** Peças que quem joga capturou e que perdeu. */
  captures: number;
  lost: number;
  /** Damas que fez. */
  kings: number;
  hints: number;
  undos: number;
  /** Toques numa peça que não podia jogar quando havia captura obrigatória. */
  missed: number;
  plies: number;
};

type Snapshot = { pos: Position; seen: [string, number][]; stats: Stats; lastMove: Move | null };

export type Anim = { move: Move; before: Cells; t: number; duration: number };

export type Game = {
  variant: VariantId;
  level: number;
  mode: Mode;
  tuning: AgeTuning;
  undoAllowed: boolean;
  rules: BoardRules;
  pos: Position;
  /** Lances legais da posição. */
  moves: Move[];
  seen: Map<string, number>;
  phase: Phase;
  selected: number | null;
  /** Casas já escolhidas de uma captura em cadeia. */
  partial: number[];
  cursor: number;
  anim: Anim | null;
  /** Segundos até o Guará jogar. */
  think: number;
  hint: Move | null;
  message: Message;
  lastMove: Move | null;
  history: Snapshot[];
  stats: Stats;
  time: number;
  result: Outcome | null;
  events: EngineEvent[];
  /** Muda a cada alteração visível (o componente redesenha). */
  version: number;
};

/** Nível padrão do Guará para a idade. */
export function levelForAge(variant: VariantId, age?: number): number {
  const v = RULES.variants[variant];
  if (age === undefined || !Number.isFinite(age)) {
    return v.noAge;
  }
  let level = v.levelByAge[0][1];
  for (const [a, l] of v.levelByAge) {
    if (Math.floor(age) >= a) {
      level = l;
    }
  }
  return level;
}

export function undoAllowedFor(variant: VariantId, age?: number): boolean {
  return age === undefined || !Number.isFinite(age) || age < RULES.variants[variant].undoUntil;
}

export function rulesFor(variant: VariantId, level: number, mode: Mode): BoardRules {
  const v = RULES.variants[variant];
  return {
    size: v.size,
    rows: v.rows,
    majority: mode === 'dois-jogadores' ? v.majorityTwoPlayers : level >= v.majorityFrom,
    kingDraw: RULES.kingDraw,
    repetitions: RULES.repetitions,
  };
}

/** `mode` da telemetria: o nível do Guará ("guara-2") ou "dois-jogadores". */
export function telemetryMode(g: Pick<Game, 'mode' | 'level'>): string {
  return g.mode === 'dois-jogadores' ? 'dois-jogadores' : `guara-${g.level}`;
}

const emptyStats = (): Stats => ({
  moves: 0,
  captures: 0,
  lost: 0,
  kings: 0,
  hints: 0,
  undos: 0,
  missed: 0,
  plies: 0,
});

export function createGame(
  variant: VariantId,
  opts: { level?: number; mode?: Mode; tuning?: AgeTuning; undo?: boolean } = {},
): Game {
  const level = opts.level ?? RULES.variants[variant].noAge;
  const mode = opts.mode ?? 'guara';
  const rules = rulesFor(variant, level, mode);
  const pos = initialPosition(rules);
  return {
    variant,
    level,
    mode,
    tuning: opts.tuning ?? NO_TUNING,
    undoAllowed: opts.undo ?? true,
    rules,
    pos,
    moves: legalMoves(pos, rules),
    seen: new Map([[positionKey(pos), 1]]),
    phase: 'start',
    selected: null,
    partial: [],
    cursor: (rules.size - 1) * rules.size + 1,
    anim: null,
    think: 0,
    hint: null,
    message: null,
    lastMove: null,
    history: [],
    stats: emptyStats(),
    time: 0,
    result: null,
    events: [],
    version: 0,
  };
}

/** Escolhe o nível (1..máximo da variante) e o modo, antes de começar. */
export function configure(g: Game, level: number, mode: Mode) {
  g.level = Math.max(1, Math.min(RULES.variants[g.variant].levels, Math.round(level)));
  g.mode = mode;
  g.rules = rulesFor(g.variant, g.level, mode);
  g.version++;
}

/** Começa uma partida nova com o nível e o modo atuais. */
export function startMatch(g: Game) {
  g.rules = rulesFor(g.variant, g.level, g.mode);
  g.pos = initialPosition(g.rules);
  g.moves = legalMoves(g.pos, g.rules);
  g.seen = new Map([[positionKey(g.pos), 1]]);
  g.cursor = g.moves[0]?.from ?? g.cursor; // o cursor do teclado começa numa peça que anda
  g.phase = 'playing';
  g.selected = null;
  g.partial = [];
  g.anim = null;
  g.think = 0;
  g.hint = null;
  g.message = null;
  g.lastMove = null;
  g.history = [];
  g.stats = emptyStats();
  g.time = 0;
  g.result = null;
  g.events = [];
  g.version++;
}

/** É a vez de alguém tocar (não do Guará)? */
export function humanTurn(g: Game): boolean {
  return g.mode === 'dois-jogadores' || g.pos.turn === KID;
}

/** Pode mexer agora: jogando, sem animação, partida em andamento e vez de quem toca. */
export function canAct(g: Game): boolean {
  return g.phase === 'playing' && !g.anim && !g.result && humanTurn(g);
}

/** Os lances da peça selecionada que seguem o caminho já escolhido. */
export function candidates(g: Game): Move[] {
  if (g.selected === null) {
    return [];
  }
  return g.moves.filter((m) => m.from === g.selected && g.partial.every((sq, i) => m.path[i] === sq));
}

/** Casas que dá para tocar agora: o próximo pouso de cada lance e o destino final. */
export function targets(g: Game): { next: Set<number>; final: Set<number> } {
  const next = new Set<number>();
  const final = new Set<number>();
  for (const m of candidates(g)) {
    if (m.path.length > g.partial.length) {
      next.add(m.path[g.partial.length]);
    }
    final.add(destination(m));
  }
  return { next, final };
}

/** Peças do lado da vez que têm lance (com captura obrigatória, só as que capturam). */
export function movablePieces(g: Game): Set<number> {
  return new Set(g.moves.map((m) => m.from));
}

/** A captura é obrigatória agora? */
export const mustCapture = (g: Game) => g.moves.length > 0 && g.moves[0].captured.length > 0;

function snapshot(g: Game): Snapshot {
  return { pos: g.pos, seen: [...g.seen], stats: { ...g.stats }, lastMove: g.lastMove };
}

/** Faz o lance (de quem estiver na vez) e começa a animação. */
export function commit(g: Game, move: Move) {
  const side = g.pos.turn;
  const human = g.mode === 'dois-jogadores' || side === KID;
  if (human && g.undoAllowed) {
    g.history.push(snapshot(g));
  }
  const before = g.pos.cells;
  g.pos = play(g.pos, move);
  g.moves = legalMoves(g.pos, g.rules);
  const key = positionKey(g.pos);
  g.seen.set(key, (g.seen.get(key) ?? 0) + 1);
  g.stats.plies++;
  if (side === KID) {
    g.stats.moves++;
    g.stats.captures += move.captured.length;
    if (move.promotes) {
      g.stats.kings++;
    }
  } else {
    g.stats.lost += move.captured.length;
  }
  g.selected = null;
  g.partial = [];
  g.hint = null;
  g.message = null;
  g.lastMove = move;
  g.anim = { move, before, t: 0, duration: RULES.step * g.tuning.time * move.path.length };
  g.events.push({ kind: 'move', side, move });
  if (move.captured.length > 0) {
    g.events.push({ kind: 'capture', side, count: move.captured.length });
  }
  if (move.promotes) {
    g.events.push({ kind: 'promote', side });
  }
  g.version++;
}

/** Explica por que a peça tocada não pode jogar. */
function whyNot(g: Game, sq: number): Message {
  if (!mustCapture(g)) {
    return 'stuck';
  }
  // pela lei da maioria, ela captura, mas menos que outra
  const all = legalMoves(g.pos, { majority: false });
  return all.some((m) => m.from === sq && m.captured.length > 0) ? 'majority' : 'must-capture';
}

/** Toque (ou Enter) numa casa do tabuleiro. */
export function tap(g: Game, sq: number) {
  if (!canAct(g) || sq < 0 || sq >= g.pos.cells.length) {
    return;
  }
  g.cursor = sq;
  g.version++;
  if (g.selected !== null) {
    const cands = candidates(g);
    // próximo pouso de uma captura em cadeia
    const stepping = cands.filter((m) => m.path[g.partial.length] === sq);
    if (stepping.length > 0) {
      g.partial = [...g.partial, sq];
      const done = stepping.filter((m) => m.path.length === g.partial.length);
      if (done.length > 0 && stepping.length === done.length) {
        commit(g, done[0]);
      } else if (stepping.length === 1 && stepping[0].path.length === g.partial.length) {
        commit(g, stepping[0]);
      }
      return;
    }
    // destino final tocado direto (sem ambiguidade)
    const ending = cands.filter((m) => destination(m) === sq);
    if (ending.length === 1) {
      commit(g, ending[0]);
      return;
    }
  }
  const piece = g.pos.cells[sq];
  if (sideOf(piece) === g.pos.turn) {
    if (g.moves.some((m) => m.from === sq)) {
      g.selected = sq;
      g.partial = [];
      g.message = mustCapture(g) ? 'must-capture' : null;
      g.events.push({ kind: 'select', sq });
    } else {
      g.selected = null;
      g.partial = [];
      g.message = whyNot(g, sq);
      if (g.message !== 'stuck') {
        g.stats.missed++;
        g.events.push({ kind: 'invalid', reason: g.message });
      }
    }
    return;
  }
  g.selected = null;
  g.partial = [];
}

/** Dica: o melhor lance que o motor acha (seleciona a peça e mostra o caminho). */
export function hint(g: Game, rng: () => number) {
  if (!canAct(g) || g.moves.length === 0) {
    return;
  }
  g.hint = searchMove(g.pos, g.rules, AI.hintDepth, rng);
  g.selected = g.hint.from;
  g.partial = [];
  g.stats.hints++;
  g.events.push({ kind: 'hint' });
  g.version++;
}

/** Desfaz o último lance de quem joga (e a resposta do Guará). */
export function undo(g: Game) {
  if (!g.undoAllowed || g.phase !== 'playing' || g.anim || g.history.length === 0) {
    return;
  }
  if (!g.result && !humanTurn(g)) {
    return; // o Guará está pensando
  }
  const s = g.history.pop()!;
  const undos = g.stats.undos + 1;
  g.pos = s.pos;
  g.seen = new Map(s.seen);
  g.stats = { ...s.stats, undos };
  g.lastMove = s.lastMove;
  g.moves = legalMoves(g.pos, g.rules);
  g.selected = null;
  g.partial = [];
  g.hint = null;
  g.message = null;
  g.result = null;
  g.events.push({ kind: 'undo' });
  g.version++;
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
  g.version++;
}

/** Cursor do teclado: anda pelas casas e para nas bordas. */
export function moveCursor(g: Game, dx: number, dy: number) {
  const n = g.rules.size;
  const r = Math.max(0, Math.min(n - 1, Math.floor(g.cursor / n) + dy));
  const c = Math.max(0, Math.min(n - 1, (g.cursor % n) + dx));
  g.cursor = r * n + c;
  g.version++;
}

/** Fim do lance animado: confere se a partida acabou e prepara a vez seguinte. */
function settle(g: Game) {
  const end = outcome(g.pos, g.moves, g.rules, g.seen.get(positionKey(g.pos)) ?? 1);
  if (end) {
    g.result = end;
    g.phase = 'over';
    g.events.push({ kind: 'over', outcome: end });
    return;
  }
  if (!humanTurn(g)) {
    g.think = RULES.think * g.tuning.time;
    g.events.push({ kind: 'think' });
  } else if (mustCapture(g)) {
    g.message = 'must-capture';
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.anim) {
    g.anim.t += dt;
    g.version++;
    if (g.anim.t >= g.anim.duration) {
      g.anim = null;
      settle(g);
    }
    return;
  }
  if (g.result || humanTurn(g)) {
    return;
  }
  g.think -= dt;
  if (g.think <= 0) {
    commit(g, chooseMove(g.pos, g.rules, g.level, rng));
  }
}

/** Pontos da partida (de quem joga embaixo): peças capturadas e o resultado, × nível do Guará. */
export function scoreOf(g: Game): number {
  const k = g.mode === 'dois-jogadores' ? 1 : g.level;
  const result =
    g.result?.winner === KID ? RULES.winPoints * k : g.result?.winner === 0 ? RULES.drawPoints * k : 0;
  return g.stats.captures * RULES.capturePoints + result;
}

/** Peças em jogo de cada lado (comuns + damas). */
export function piecesLeft(g: Game, side: Side): number {
  const [men, kings] = countPieces(g.pos, side);
  return men + kings;
}

// ------------------------------------------------------------------ tela

export type BoardLayout = {
  /** O tabuleiro (quadrado), em pixels do jogo. */
  board: Box;
  /** A caixa de informações (vez, mensagens, botões de dica e desfazer). */
  info: Box;
  portrait: boolean;
};

const MARGIN = 16;
/** Tamanho mínimo da caixa de informações. */
export const INFO = { width: 220, height: 250 };

/**
 * Onde ficam o tabuleiro e a caixa de informações numa área de `width`×`height`, sem
 * cobrir o Guará (`her`) nem a barra do portal (`bar`). Em pé, o tabuleiro fica em cima
 * e a caixa embaixo, ao lado do Guará; deitado, a caixa vai ao lado do tabuleiro ou em
 * cima do Guará — o que deixar o tabuleiro maior.
 */
export function boardLayout(width: number, height: number, her: Box, bar: Box): BoardLayout {
  const m = MARGIN;
  if (height > width) {
    const top = bar.y + bar.height + m / 2;
    const side = Math.min(width - 2 * m, her.y - top - m, height - top - INFO.height - 2 * m);
    const board = { x: (width - side) / 2, y: top, width: side, height: side };
    const infoY = board.y + side + m;
    return {
      board,
      info: { x: m, y: infoY, width: her.x - 2 * m, height: height - infoY - m },
      portrait: true,
    };
  }
  // deitado: o tabuleiro fica do lado livre do Guará (e longe da barra)
  const herRight = her.x + her.width / 2 > width / 2;
  const freeX = herRight ? 0 : her.x + her.width;
  const freeR = herRight ? Math.min(her.x, bar.x) : bar.x;
  const freeW = freeR - freeX;
  const full = height - 2 * m;
  // A: caixa ao lado do tabuleiro, do lado oposto ao Guará
  const sideA = Math.min(full, freeW - INFO.width - 3 * m);
  // B: caixa em cima do Guará (entre a barra e a cabeça dele)
  const aboveTop = bar.y + bar.height + m / 2;
  const above: Box = herRight
    ? { x: her.x, y: aboveTop, width: width - her.x - m / 2, height: her.y - aboveTop - m / 2 }
    : { x: m / 2, y: aboveTop, width: her.x + her.width - m / 2, height: her.y - aboveTop - m / 2 };
  const canB = above.height >= INFO.height && above.width >= INFO.width;
  const sideB = canB ? Math.min(full, freeW - 2 * m) : 0;
  if (sideB > sideA) {
    const x = freeX + (freeW - sideB) / 2;
    return {
      board: { x, y: (height - sideB) / 2, width: sideB, height: sideB },
      info: above,
      portrait: false,
    };
  }
  const slack = freeW - sideA - INFO.width - 3 * m;
  const infoW = Math.min(300, INFO.width + Math.max(0, slack / 2));
  const x0 = freeX + m + slack / 2;
  const info = { x: x0 + INFO.width - infoW, y: m, width: infoW, height: height - 2 * m };
  const board = { x: x0 + INFO.width + m, y: (height - sideA) / 2, width: sideA, height: sideA };
  return herRight
    ? { board, info, portrait: false }
    : {
        board: { ...board, x: freeX + freeR - board.x - sideA },
        info: { ...info, x: freeX + freeR - info.x - infoW },
        portrait: false,
      };
}

/** A casa sob o ponto (x, y) em pixels do tabuleiro de lado `side`; -1 fora. */
export function squareAt(size: number, side: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= side || y >= side) {
    return -1;
  }
  const cell = side / size;
  return Math.floor(y / cell) * size + Math.floor(x / cell);
}
