// Motor do Constroem Juntos: a casa de barro do joão-de-barro está desenhada no chão do
// Cerrado só pelo contorno, dividido em peças. Uma peça de cada vez aparece no cesto; um
// jogador a arrasta até o contorno e o outro a gira (botões do lado dele) até ela encaixar.
// Sozinho, o mesmo jogador faz as duas coisas. TypeScript puro (sem React nem desenho),
// relógio por `dt` e sorteio por `rng`.
//
// Unidades: células do quadro da obra (x para a direita, y para baixo; o chão é a última
// fileira). A peça tem o centro em coordenadas de célula (pode estar fora do quadro, no
// cesto). Cada fase sai de um sorteio que empilha as peças sem deixar buracos (cada coluna
// é uma pilha desde o chão) e todas encostadas: o contorno é a união delas, então sempre
// tem solução. Vale encaixar a peça em qualquer vaga do mesmo formato e na mesma posição de
// giro (a peça que iria para aquela vaga passa a ir para a outra, igual a ela).
//
// A métrica é o tempo para erguer as 5 casas (o relógio só anda montando).
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'won';
/** `build`: montando; `done`: a casa ficou pronta (festa antes da próxima). */
export type Stage = 'build' | 'done';
export type Mode = 'solo' | 'duo';
export const MODE_NAME: Record<Mode, string> = { solo: 'sozinho', duo: 'dois-jogadores' };

export type Cell = [number, number];
export type PieceType = 'I3' | 'L3' | 'O' | 'I' | 'L' | 'J' | 'T' | 'S' | 'Z';

/** Formatos das peças (células na posição de giro 0). */
export const SHAPES: Record<PieceType, Cell[]> = {
  I3: [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  L3: [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  O: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  I: [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  L: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  J: [
    [1, 0],
    [1, 1],
    [1, 2],
    [0, 2],
  ],
  T: [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
  S: [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ],
  Z: [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
};

/** As cinco casas: tamanho do quadro e as peças, das mais simples às de quatro blocos. */
export const LEVELS: { cols: number; rows: number; pieces: PieceType[] }[] = [
  { cols: 4, rows: 3, pieces: ['L3', 'I3'] },
  { cols: 5, rows: 4, pieces: ['I3', 'L3', 'L3'] },
  { cols: 5, rows: 4, pieces: ['O', 'L', 'T'] },
  { cols: 6, rows: 5, pieces: ['I', 'T', 'S', 'J'] },
  { cols: 6, rows: 5, pieces: ['L', 'Z', 'O', 'T', 'J'] },
];

export const RULES = {
  /**
   * Quanto a peça solta pode estar fora da vaga (em células, para cada lado) e ainda
   * encaixar; × `tuning.size` para os menores.
   */
  snap: 0.5,
  /** Folga em volta da peça para pegá-la com o dedo (células). */
  grabPad: 0.35,
  /** Tempo da festa da casa pronta. */
  doneTime: 1.8,
  /** Tremida da peça que não encaixou. */
  shakeTime: 0.4,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'spawn' }
  | { kind: 'grab' }
  | { kind: 'turn' }
  | { kind: 'fit' }
  | { kind: 'miss' }
  /** Soltou fora da obra: a peça volta para o cesto sem contar erro. */
  | { kind: 'back' }
  | { kind: 'built'; level: number }
  | { kind: 'won' };

/** Vaga do contorno: o formato, a posição de giro, o canto de cima à esquerda e as células. */
export type Slot = { type: PieceType; rot: number; x: number; y: number; cells: Cell[]; filled: boolean };

export type Piece = {
  type: PieceType;
  rot: number;
  /** Vaga para onde ela vai (a dica mostra esta). */
  slot: number;
  /** Centro, em células do quadro. */
  x: number;
  y: number;
  /** Presa ao dedo, e onde o dedo pegou (centro − dedo). */
  held: boolean;
  dx: number;
  dy: number;
};

export type Game = {
  phase: Phase;
  stage: Stage;
  mode: Mode;
  /** Casa atual, a partir de 1. */
  level: number;
  cols: number;
  rows: number;
  slots: Slot[];
  /** Ordem das vagas (das peças que vêm): a peça atual é `order[next]`. */
  order: number[];
  next: number;
  piece: Piece | null;
  /** Centro do cesto, em células do quadro (o layout da tela decide; ver setHome). */
  home: { x: number; y: number };
  /** Mostrar a vaga da peça atual (para os menores sempre; para os outros depois de um erro). */
  hint: boolean;
  timer: number;
  /** Tempo montando (a métrica: só anda na montagem e sem pausa). */
  time: number;
  /** Relógio de animação. */
  clock: number;
  shake: number;
  placed: number;
  misses: number;
  rotations: number;
  tuning: AgeTuning;
  events: EngineEvent[];
};

// ------------------------------------------------------------------ formatos

/** Gira as células `times` vezes no sentido do relógio (na tela, y para baixo) e encosta no canto. */
export function rotateCells(cells: Cell[], times: number): Cell[] {
  let out = cells.map(([x, y]) => [x, y] as Cell);
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) {
    out = out.map(([x, y]) => [-y, x] as Cell);
  }
  const minX = Math.min(...out.map((c) => c[0]));
  const minY = Math.min(...out.map((c) => c[1]));
  return out.map(([x, y]) => [x - minX, y - minY] as Cell);
}

/** Chave de um formato já encostado no canto: iguais na mesma posição de giro têm a mesma chave. */
export const shapeKey = (cells: Cell[]) =>
  cells
    .map(([x, y]) => `${x},${y}`)
    .sort()
    .join(';');

export const pieceCells = (type: PieceType, rot: number) => rotateCells(SHAPES[type], rot);

/** Largura e altura (em células) de um formato. */
export function dims(cells: Cell[]): { w: number; h: number } {
  return { w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 };
}

/** As posições de giro que mudam o formato (O tem 1; I, S e Z têm 2; os outros 4). */
export function distinctRotations(type: PieceType): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  for (let r = 0; r < 4; r++) {
    const k = shapeKey(pieceCells(type, r));
    if (!seen.has(k)) {
      seen.add(k);
      out.push(r);
    }
  }
  return out;
}

/** Giros no sentido do relógio (0 a 3) para a peça no giro `from` ficar como `target`; -1 se não dá. */
export function turnsNeeded(type: PieceType, from: number, target: Cell[]): number {
  const k = shapeKey(target);
  for (let i = 0; i < 4; i++) {
    if (shapeKey(pieceCells(type, from + i)) === k) {
      return i;
    }
  }
  return -1;
}

// ------------------------------------------------------------------ sorteio da obra

type Candidate = { rot: number; x: number; y: number; cells: Cell[] };

/**
 * Empilha as peças da casa no quadro: cada peça cai numa coluna e num giro sorteados,
 * apoiada sem deixar vão embaixo de nenhuma célula, encostada nas outras e o mais baixo
 * possível. Assim o contorno é sempre a união das vagas e tem solução.
 */
export function buildLevel(def: (typeof LEVELS)[number], rng: () => number): Slot[] {
  const { cols, rows } = def;
  for (let attempt = 0; ; attempt++) {
    const grid: boolean[][] = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
    const slots: Slot[] = [];
    let ok = true;
    for (const type of def.pieces) {
      const all: Candidate[] = [];
      for (const rot of distinctRotations(type)) {
        const shape = pieceCells(type, rot);
        const { w, h } = dims(shape);
        for (let x = 0; x + w <= cols; x++) {
          const fits = (y: number) => y + h <= rows && shape.every(([cx, cy]) => !grid[y + cy][x + cx]);
          if (!fits(0)) {
            continue;
          }
          let y = 0;
          while (fits(y + 1)) {
            y += 1;
          }
          const cells = shape.map(([cx, cy]) => [x + cx, y + cy] as Cell);
          const own = new Set(cells.map(([a, b]) => `${a},${b}`));
          const supported = cells.every(
            ([a, b]) => b + 1 === rows || grid[b + 1][a] || own.has(`${a},${b + 1}`),
          );
          const touches = cells.some(([a, b]) =>
            [
              [a + 1, b],
              [a - 1, b],
              [a, b + 1],
              [a, b - 1],
            ].some(([p, q]) => p >= 0 && p < cols && q >= 0 && q < rows && grid[q][p]),
          );
          if (supported && (slots.length === 0 || touches)) {
            all.push({ rot, x, y, cells });
          }
        }
      }
      // a primeira peça no meio do quadro; depois, entre as mais baixas
      let pool = all;
      if (slots.length === 0) {
        pool = all.filter((c) => {
          const { w } = dims(pieceCells(type, c.rot));
          return Math.abs(c.x + w / 2 - cols / 2) <= 1;
        });
      } else if (all.length > 0) {
        const deepest = Math.max(...all.map((c) => c.y));
        pool = all.filter((c) => c.y >= deepest - 1);
      }
      if (pool.length === 0) {
        ok = false;
        break;
      }
      const pick = pool[Math.floor(rng() * pool.length)];
      for (const [a, b] of pick.cells) {
        grid[b][a] = true;
      }
      slots.push({ type, rot: pick.rot, x: pick.x, y: pick.y, cells: pick.cells, filled: false });
    }
    if (ok || attempt >= 200) {
      return slots;
    }
  }
}

// ------------------------------------------------------------------ partida

export function createGame(tuning: AgeTuning = NO_TUNING, mode: Mode = 'solo'): Game {
  return {
    phase: 'start',
    stage: 'build',
    mode,
    level: 1,
    cols: LEVELS[0].cols,
    rows: LEVELS[0].rows,
    slots: [],
    order: [],
    next: 0,
    piece: null,
    home: { x: -3, y: 1 },
    hint: false,
    timer: 0,
    time: 0,
    clock: 0,
    shake: 0,
    placed: 0,
    misses: 0,
    rotations: 0,
    tuning,
    events: [],
  };
}

/** Os menores sempre veem a vaga da peça; os outros, depois de errar. */
const youngHint = (g: Game) => g.tuning.size > 1;

/** Põe a próxima peça no cesto, virada num giro diferente do da vaga (quando o formato gira). */
function spawn(g: Game, rng: () => number) {
  const slotIndex = g.order[g.next];
  const slot = g.slots[slotIndex];
  const rots = distinctRotations(slot.type).filter(
    (r) => shapeKey(pieceCells(slot.type, r)) !== shapeKey(pieceCells(slot.type, slot.rot)),
  );
  const rot = rots.length > 0 ? rots[Math.floor(rng() * rots.length)] : slot.rot;
  g.piece = { type: slot.type, rot, slot: slotIndex, x: g.home.x, y: g.home.y, held: false, dx: 0, dy: 0 };
  g.hint = youngHint(g);
  g.events.push({ kind: 'spawn' });
}

function loadLevel(g: Game, level: number, rng: () => number) {
  const def = LEVELS[level - 1];
  g.level = level;
  g.cols = def.cols;
  g.rows = def.rows;
  g.slots = buildLevel(def, rng);
  g.order = g.slots.map((_, i) => i);
  g.next = 0;
  g.stage = 'build';
  spawn(g, rng);
}

export function startMatch(g: Game, mode: Mode = g.mode, rng: () => number = Math.random) {
  const home = g.home;
  Object.assign(g, createGame(g.tuning, mode), { phase: 'playing', home });
  loadLevel(g, 1, rng);
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
    if (g.piece) {
      g.piece.held = false;
    }
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** O cesto mudou de lugar (a tela mudou): a peça que está nele vai junto. */
export function setHome(g: Game, x: number, y: number) {
  const p = g.piece;
  if (p && !p.held && p.x === g.home.x && p.y === g.home.y) {
    p.x = x;
    p.y = y;
  }
  g.home = { x, y };
}

const active = (g: Game) => g.phase === 'playing' && g.stage === 'build' && g.piece !== null;

/** Gira a peça (1: sentido do relógio; -1: contra), em volta do centro, até presa ao dedo. */
export function rotate(g: Game, dir: 1 | -1) {
  if (!active(g)) {
    return;
  }
  const p = g.piece!;
  p.rot = (p.rot + dir + 4) % 4;
  g.rotations += 1;
  if (!p.held && onBoard(g)) {
    snap(g); // no teclado a peça anda de célula em célula: continua alinhada depois de girar
  }
  g.events.push({ kind: 'turn' });
}

/** Retângulo da peça atual, em células: canto de cima à esquerda (pode ser fracionário) e tamanho. */
export function pieceBox(g: Game): { x: number; y: number; w: number; h: number } | null {
  const p = g.piece;
  if (!p) {
    return null;
  }
  const { w, h } = dims(pieceCells(p.type, p.rot));
  return { x: p.x - w / 2, y: p.y - h / 2, w, h };
}

/** Encostou o dedo em (x, y) células: se for na peça (com uma folga), ela fica presa a ele. */
export function grab(g: Game, x: number, y: number): boolean {
  if (!active(g) || g.piece!.held) {
    return false;
  }
  const p = g.piece!;
  const b = pieceBox(g)!;
  const pad = RULES.grabPad * g.tuning.size;
  if (x < b.x - pad || x > b.x + b.w + pad || y < b.y - pad || y > b.y + b.h + pad) {
    return false;
  }
  p.held = true;
  p.dx = p.x - x;
  p.dy = p.y - y;
  g.events.push({ kind: 'grab' });
  return true;
}

/** O dedo que segura a peça andou. */
export function drag(g: Game, x: number, y: number) {
  const p = g.piece;
  if (!active(g) || !p || !p.held) {
    return;
  }
  p.x = x + p.dx;
  p.y = y + p.dy;
}

const onBoard = (g: Game) => {
  const p = g.piece!;
  return p.x >= -0.5 && p.x <= g.cols + 0.5 && p.y >= -0.5 && p.y <= g.rows + 0.5;
};

/** Alinha a peça às células, dentro do quadro. */
function snap(g: Game) {
  const p = g.piece!;
  const b = pieceBox(g)!;
  const x = Math.max(0, Math.min(g.cols - b.w, Math.round(b.x)));
  const y = Math.max(0, Math.min(g.rows - b.h, Math.round(b.y)));
  p.x = x + b.w / 2;
  p.y = y + b.h / 2;
}

/**
 * Teclado: anda a peça uma célula. Do cesto, ela vai primeiro para o alto do meio da obra.
 */
export function nudge(g: Game, dx: number, dy: number) {
  if (!active(g) || g.piece!.held) {
    return;
  }
  const p = g.piece!;
  if (!onBoard(g)) {
    const b = pieceBox(g)!;
    p.x = Math.floor((g.cols - b.w) / 2) + b.w / 2;
    p.y = b.h / 2;
    return;
  }
  p.x += dx;
  p.y += dy;
  snap(g);
}

/** Solta a peça presa ao dedo (ou, no teclado, encaixa onde ela está). */
export function release(g: Game, rng: () => number = Math.random) {
  if (!active(g)) {
    return;
  }
  g.piece!.held = false;
  drop(g, rng);
}

/** Vaga livre onde a peça encaixa, do jeito que ela está agora; -1 se nenhuma. */
export function fittingSlot(g: Game): number {
  const p = g.piece;
  if (!p) {
    return -1;
  }
  const shape = pieceCells(p.type, p.rot);
  const k = shapeKey(shape);
  const b = pieceBox(g)!;
  const tol = RULES.snap * g.tuning.size + 1e-9;
  let best = -1;
  let bestD = Infinity;
  g.slots.forEach((s, i) => {
    if (s.filled || shapeKey(pieceCells(s.type, s.rot)) !== k) {
      return;
    }
    const ex = Math.abs(b.x - s.x);
    const ey = Math.abs(b.y - s.y);
    if (ex <= tol && ey <= tol && ex + ey < bestD) {
      best = i;
      bestD = ex + ey;
    }
  });
  return best;
}

function goHome(g: Game) {
  const p = g.piece!;
  p.x = g.home.x;
  p.y = g.home.y;
}

function drop(g: Game, rng: () => number) {
  const p = g.piece!;
  if (!onBoard(g)) {
    goHome(g);
    g.events.push({ kind: 'back' });
    return;
  }
  const i = fittingSlot(g);
  if (i < 0) {
    g.misses += 1;
    g.hint = true;
    g.shake = RULES.shakeTime;
    goHome(g);
    g.events.push({ kind: 'miss' });
    return;
  }
  // encaixou noutra vaga igual: a peça que iria para ela vai para a vaga desta
  if (i !== p.slot) {
    const j = g.order.indexOf(i, g.next + 1);
    if (j >= 0) {
      g.order[j] = p.slot;
    }
  }
  g.slots[i].filled = true;
  g.placed += 1;
  g.piece = null;
  g.events.push({ kind: 'fit' });
  g.next += 1;
  if (g.next < g.order.length) {
    spawn(g, rng);
  } else {
    g.stage = 'done';
    g.timer = RULES.doneTime;
    g.events.push({ kind: 'built', level: g.level });
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.clock += dt;
  g.shake = Math.max(0, g.shake - dt);
  if (g.stage === 'build') {
    g.time += dt;
    return;
  }
  g.timer -= dt;
  if (g.timer <= 0) {
    if (g.level >= LEVELS.length) {
      g.phase = 'won';
      g.events.push({ kind: 'won' });
    } else {
      loadLevel(g, g.level + 1, rng);
    }
  }
}

// ------------------------------------------------------------------ geometria

export type BuildLayout = {
  /** Lado da célula, em px do jogo. */
  cell: number;
  /** O quadro da obra (o chão é a borda de baixo). */
  board: Box;
  /** O cesto de onde vêm as peças (lado do jogador 1). */
  tray: Box;
  /** Os botões de girar (lado do jogador 2): centro e raio. */
  turnLeft: { x: number; y: number; r: number };
  turnRight: { x: number; y: number; r: number };
  /** Centro do cesto em células do quadro (para setHome). */
  home: { x: number; y: number };
};

const MARGIN = 16;
const MAX_CELL = 90;
/** Largura do cesto e o vão até a obra, em células. */
const TRAY = 4.6;
const GAP = 0.8;

/**
 * Tela do Constroem Juntos (o mascote embaixo à direita, a barra do portal em cima à
 * direita): o cesto à esquerda (jogador 1 arrasta), a obra no meio, apoiada no chão, e os
 * botões de girar acima do mascote (jogador 2 gira), longe da barra.
 */
export function buildLayout(
  width: number,
  height: number,
  her: Box,
  bar: Box,
  cols: number,
  rows: number,
): BuildLayout {
  // a célula tem o mesmo tamanho em todas as casas (a da maior): as peças não mudam de tamanho
  const maxCols = Math.max(cols, ...LEVELS.map((l) => l.cols));
  const maxRows = Math.max(rows, ...LEVELS.map((l) => l.rows));
  const top = bar.y + bar.height + MARGIN;
  const bottom = height - MARGIN;
  const right = Math.min(width, her.x) - MARGIN;
  const room = right - MARGIN;
  const cell = Math.min(MAX_CELL, room / (maxCols + TRAY + GAP), (bottom - top) / (maxRows + 0.6));
  const used = (maxCols + TRAY + GAP) * cell;
  const left = MARGIN + (room - used) / 2;
  const tray: Box = {
    x: left,
    y: top + (bottom - top) / 2 - (TRAY * cell) / 2,
    width: TRAY * cell,
    height: TRAY * cell,
  };
  const board: Box = {
    x: left + (TRAY + GAP) * cell + ((maxCols - cols) * cell) / 2,
    y: bottom - 0.3 * cell - rows * cell,
    width: cols * cell,
    height: rows * cell,
  };
  const zoneTop = top;
  const zoneBottom = her.y - MARGIN;
  const r = Math.max(26, Math.min(64, (zoneBottom - zoneTop) * 0.4, her.width * 0.24));
  const cy = (zoneTop + zoneBottom) / 2;
  const cx = her.x + her.width / 2;
  return {
    cell,
    board,
    tray,
    turnLeft: { x: cx - r * 1.15, y: cy, r },
    turnRight: { x: cx + r * 1.15, y: cy, r },
    home: { x: (tray.x + tray.width / 2 - board.x) / cell, y: (tray.y + tray.height / 2 - board.y) / cell },
  };
}

/** Ponto da tela → células do quadro. */
export const toCells = (l: BuildLayout, x: number, y: number) => ({
  x: (x - l.board.x) / l.cell,
  y: (y - l.board.y) / l.cell,
});

/** Botão de girar sob o ponto (com uma folga para o dedo): -1, 1 ou 0. */
export function turnAt(l: BuildLayout, x: number, y: number): -1 | 0 | 1 {
  const near = (b: { x: number; y: number; r: number }) => Math.hypot(x - b.x, y - b.y) <= b.r * 1.15;
  return near(l.turnLeft) ? -1 : near(l.turnRight) ? 1 : 0;
}
