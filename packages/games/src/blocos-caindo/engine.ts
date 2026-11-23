// Motor do Blocos Caindo: sete formas caem num poço de 10×20 e cada linha completa
// some. TypeScript puro, testado com node --test; o desenho fica em render.ts.
//
// Regras: as peças vêm da sacola de 7 (todas as formas, embaralhadas, antes de repetir).
// Girar usa os "wall kicks" da tabela SRS. A peça no chão espera `lockDelay` antes de
// travar; mexer nela renova a espera, até `maxLockResets` vezes por altura. Pontos por
// 1/2/3/4 linhas vezes o nível; o nível sobe a cada `linesPerLevel` linhas e a gravidade
// acelera até `fallMin`. A partida acaba quando uma peça nova não cabe ou quando algo
// fica acima do topo do poço.
//
// Coordenadas: x de 0 a cols-1, y de 0 (topo visível) a rows-1 (fundo). Acima do topo há
// `hidden` linhas fora da vista (y negativo), para girar perto do topo e para uma peça
// travar além dele quando as linhas limpas ainda a trazem de volta.
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export const RULES = {
  cols: 10,
  rows: 20,
  /** Linhas fora da vista, acima do topo. */
  hidden: 2,
  /** Segundos por linha no nível 1, quanto sobra a cada nível e o teto da velocidade. */
  fallBase: 0.85,
  fallDecay: 0.82,
  fallMin: 0.08,
  /** Segundos por linha com a descida rápida. */
  softFall: 0.04,
  /** Espera no chão antes de travar; quantas vezes mexer nela renova a espera. */
  lockDelay: 0.45,
  maxLockResets: 15,
  /** Repetição ao segurar ←/→: atraso até começar e intervalo entre os passos. */
  dasDelay: 0.16,
  dasRate: 0.05,
  /** Pontos por 1, 2, 3 e 4 linhas, vezes o nível. */
  linePoints: [100, 300, 500, 800],
  softPoints: 1,
  hardPoints: 2,
  linesPerLevel: 10,
  /** Quanto as linhas limpas ficam piscando, e o intervalo de cada piscada. */
  clearTime: 0.28,
  clearBlink: 0.07,
  /** Maior passo de tempo: uma engasgada da janela não derruba a peça de uma vez. */
  maxDt: 0.1,
  // Tela
  /** Tamanho da célula, em pixels. */
  minCell: 10,
  maxCell: 56,
  marginX: 12,
  marginY: 24,
  /** Caixas da peça seguinte e da guardada, e a folga até o poço, em células. */
  sideCells: 4,
  sideHeightCells: 3.4,
  sideGapCells: 0.5,
};

/** Tipos, na ordem de SHAPES. No tabuleiro cada célula guarda tipo + 1 (0 é vazio). */
export const I = 0;
export const O = 1;
export const T = 2;
export const S = 3;
export const Z = 4;
export const J = 5;
export const L = 6;
export const TYPES = [I, O, T, S, Z, J, L];

/** Formas na rotação inicial: tamanho da caixa e células [x, y] dentro dela. */
const SHAPES: { size: number; cells: [number, number][] }[] = [
  {
    size: 4,
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  },
  {
    size: 4,
    cells: [
      [1, 0],
      [2, 0],
      [1, 1],
      [2, 1],
    ],
  },
  {
    size: 3,
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    size: 3,
    cells: [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    size: 3,
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  {
    size: 3,
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    size: 3,
    cells: [
      [2, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
];

/** Células de cada tipo em cada rotação: gira a caixa em sentido horário (O não muda). */
const ROTATIONS: [number, number][][][] = SHAPES.map(({ size, cells }, type) => {
  const all = [cells];
  for (let r = 1; r < 4; r++) {
    all.push(type === O ? cells : all[r - 1].map(([x, y]) => [size - 1 - y, x] as [number, number]));
  }
  return all;
});

// "Wall kicks" da tabela SRS, só no sentido horário: o que tentar saindo da rotação do
// índice. Com y para baixo, ao contrário da tabela publicada.
const KICKS: [number, number][][] = [
  [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
];
const KICKS_I: [number, number][][] = [
  [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, 1],
    [1, -2],
  ],
  [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, -2],
    [2, 1],
  ],
  [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, -1],
    [-1, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, 2],
    [-2, -1],
  ],
];

export const cellsOf = (type: number, rot: number) => ROTATIONS[type][rot];
export const boxSize = (type: number) => SHAPES[type].size;

/** Índice de (x, y) no tabuleiro, com as linhas fora da vista no começo. */
export const cellIndex = (x: number, y: number) => (y + RULES.hidden) * RULES.cols + x;

export type Piece = { type: number; rot: number; x: number; y: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'move' }
  | { kind: 'rotate' }
  | { kind: 'hardDrop'; cells: number }
  | { kind: 'lock' }
  | { kind: 'hold' }
  | { kind: 'denied' }
  | { kind: 'clear'; lines: number }
  | { kind: 'quad'; lines: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

/** O que fica segurado a cada quadro: direção (-1, 0, 1) e descida rápida. */
export type Input = { dx: number; down: boolean };

export type Clearing = { rows: number[]; time: number; gain: number };

export type Game = {
  phase: Phase;
  board: Uint8Array;
  piece: Piece | null;
  /** Peças por vir; a primeira é a seguinte. */
  queue: number[];
  hold: number | null;
  /** Só se guarda uma vez por peça. */
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  time: number;
  fallTimer: number;
  lockTimer: number;
  lockResets: number;
  /** A linha mais baixa que a peça já alcançou: descer além dela renova as esperas. */
  lowest: number;
  /** Linhas completas piscando; não há peça enquanto isso. */
  clearing: Clearing | null;
  dasDir: number;
  dasTimer: number;
  rng: () => number;
  events: EngineEvent[];
};

/** Segundos por linha num nível: acelera a cada nível até o teto. */
export function fallTime(level: number): number {
  return Math.max(RULES.fallMin, RULES.fallBase * Math.pow(RULES.fallDecay, level - 1));
}

export function createGame(rng: () => number = Math.random): Game {
  return {
    phase: 'start',
    board: new Uint8Array((RULES.rows + RULES.hidden) * RULES.cols),
    piece: null,
    queue: [],
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    time: 0,
    fallTimer: 0,
    lockTimer: 0,
    lockResets: 0,
    lowest: 0,
    clearing: null,
    dasDir: 0,
    dasTimer: 0,
    rng,
    events: [],
  };
}

/** Sacola de 7: todas as formas, embaralhadas (Fisher-Yates). */
function refill(g: Game) {
  const bag = [...TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(g.rng() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  g.queue.push(...bag);
}

function takeNext(g: Game): number {
  const type = g.queue.shift()!;
  if (g.queue.length === 0) {
    refill(g);
  }
  return type;
}

/** Bate na parede, no fundo ou no que já travou? Acima do poço, entre as paredes, é livre. */
export function collides(g: Game, type: number, rot: number, x: number, y: number): boolean {
  for (const [cx, cy] of cellsOf(type, rot)) {
    const px = x + cx;
    const py = y + cy;
    if (px < 0 || px >= RULES.cols || py >= RULES.rows) {
      return true;
    }
    if (py >= -RULES.hidden && g.board[cellIndex(px, py)] !== 0) {
      return true;
    }
  }
  return false;
}

function finish(g: Game) {
  g.phase = 'over';
  g.events.push({ kind: 'over' });
}

/** Põe uma peça no topo, com a primeira linha ocupada dela na primeira linha visível. */
function spawn(g: Game, type: number) {
  const size = boxSize(type);
  const piece: Piece = { type, rot: 0, x: Math.floor((RULES.cols - size) / 2), y: type === I ? -1 : 0 };
  g.piece = piece;
  g.fallTimer = 0;
  g.lockTimer = 0;
  g.lockResets = 0;
  g.lowest = piece.y;
  if (collides(g, type, piece.rot, piece.x, piece.y)) {
    finish(g);
  }
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    board: new Uint8Array(g.board.length),
    piece: null,
    queue: [],
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    time: 0,
    clearing: null,
    dasDir: 0,
    dasTimer: 0,
    rng,
    events: [{ kind: 'start' }],
  });
  refill(g);
  spawn(g, takeNext(g));
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** A peça em jogo, se o jogador pode mexer nela agora. */
function active(g: Game): Piece | null {
  return g.phase === 'playing' ? g.piece : null;
}

/** Mexer na peça no chão renova a espera, com limite: ela não pode ficar girando para sempre. */
function renewLock(g: Game) {
  if (g.lockResets < RULES.maxLockResets) {
    g.lockTimer = 0;
    g.lockResets += 1;
  }
}

function tryShift(g: Game, dx: number): boolean {
  const p = active(g);
  if (!p || collides(g, p.type, p.rot, p.x + dx, p.y)) {
    return false;
  }
  p.x += dx;
  renewLock(g);
  return true;
}

/** Tecla ←/→ apertada: anda na hora e arma a repetição; o quadro seguinte não anda de novo. */
export function pressMove(g: Game, dx: number) {
  if (g.phase !== 'playing') {
    return;
  }
  g.dasDir = dx;
  g.dasTimer = RULES.dasDelay;
  if (tryShift(g, dx)) {
    g.events.push({ kind: 'move' });
  }
}

/** Gira em sentido horário, tentando os "wall kicks" da tabela. Diz se girou. */
export function rotate(g: Game): boolean {
  const p = active(g);
  if (!p || p.type === O) {
    return false;
  }
  const next = (p.rot + 1) % 4;
  for (const [dx, dy] of (p.type === I ? KICKS_I : KICKS)[p.rot]) {
    if (!collides(g, p.type, next, p.x + dx, p.y + dy)) {
      p.rot = next;
      p.x += dx;
      p.y += dy;
      renewLock(g);
      g.events.push({ kind: 'rotate' });
      return true;
    }
  }
  return false;
}

/** A altura em que a peça para se cair daqui: a sombra da queda. */
export function ghostY(g: Game): number {
  const p = g.piece;
  if (!p) {
    return 0;
  }
  let y = p.y;
  while (!collides(g, p.type, p.rot, p.x, y + 1)) {
    y += 1;
  }
  return y;
}

function removeRows(g: Game, rows: number[]) {
  const gone = new Set(rows.map((y) => y + RULES.hidden));
  const total = RULES.rows + RULES.hidden;
  const next = new Uint8Array(g.board.length);
  let write = total - 1;
  for (let read = total - 1; read >= 0; read--) {
    if (!gone.has(read)) {
      next.set(g.board.subarray(read * RULES.cols, (read + 1) * RULES.cols), write * RULES.cols);
      write -= 1;
    }
  }
  g.board = next;
}

/** Depois de travar e de limpar: acabou se algo ficou acima do topo; senão vem a peça seguinte. */
function nextPiece(g: Game) {
  g.piece = null;
  if (g.board.subarray(0, RULES.hidden * RULES.cols).some((v) => v !== 0)) {
    finish(g);
    return;
  }
  spawn(g, takeNext(g));
}

function lock(g: Game) {
  const p = g.piece!;
  for (const [cx, cy] of cellsOf(p.type, p.rot)) {
    const y = p.y + cy;
    if (y >= -RULES.hidden) {
      g.board[cellIndex(p.x + cx, y)] = p.type + 1;
    } else {
      // acima até das linhas fora da vista: nem cabe no tabuleiro
      g.piece = null;
      g.events.push({ kind: 'lock' });
      finish(g);
      return;
    }
  }
  g.piece = null;
  g.canHold = true;
  g.events.push({ kind: 'lock' });
  const rows: number[] = [];
  for (let y = -RULES.hidden; y < RULES.rows; y++) {
    let full = true;
    for (let x = 0; x < RULES.cols && full; x++) {
      full = g.board[cellIndex(x, y)] !== 0;
    }
    if (full) {
      rows.push(y);
    }
  }
  if (rows.length === 0) {
    nextPiece(g);
    return;
  }
  const count = rows.length;
  const gain = RULES.linePoints[count - 1] * g.level;
  g.score += gain;
  g.lines += count;
  g.clearing = { rows, time: RULES.clearTime, gain };
  g.events.push({ kind: count === RULES.linePoints.length ? 'quad' : 'clear', lines: count });
  const level = Math.floor(g.lines / RULES.linesPerLevel) + 1;
  if (level !== g.level) {
    g.level = level;
    g.events.push({ kind: 'levelUp', level });
  }
}

/** Solta de uma vez: desce até a sombra e trava na hora. */
export function hardDrop(g: Game) {
  const p = active(g);
  if (!p) {
    return;
  }
  const y = ghostY(g);
  const cells = y - p.y;
  p.y = y;
  g.score += cells * RULES.hardPoints;
  g.events.push({ kind: 'hardDrop', cells });
  lock(g);
}

/** Guarda a peça (troca com a guardada, se houver); uma vez por peça. */
export function holdPiece(g: Game) {
  const p = active(g);
  if (!p) {
    return;
  }
  if (!g.canHold) {
    g.events.push({ kind: 'denied' });
    return;
  }
  const swap = g.hold;
  g.hold = p.type;
  g.canHold = false;
  g.events.push({ kind: 'hold' });
  spawn(g, swap ?? takeNext(g));
}

function autoRepeat(g: Game, dx: number, dt: number) {
  if (dx !== g.dasDir) {
    // soltou, ou passou para a outra direção sem apertar de novo
    g.dasDir = dx;
    g.dasTimer = RULES.dasDelay;
    if (dx !== 0) {
      tryShift(g, dx);
    }
    return;
  }
  if (dx === 0) {
    return;
  }
  g.dasTimer -= dt;
  while (g.dasTimer <= 0) {
    g.dasTimer += RULES.dasRate;
    tryShift(g, dx);
  }
}

function gravity(g: Game, p: Piece, down: boolean, dt: number) {
  const interval = down ? Math.min(RULES.softFall, fallTime(g.level)) : fallTime(g.level);
  g.fallTimer += dt;
  while (g.fallTimer >= interval) {
    if (collides(g, p.type, p.rot, p.x, p.y + 1)) {
      g.fallTimer = 0;
      break;
    }
    g.fallTimer -= interval;
    p.y += 1;
    if (down) {
      g.score += RULES.softPoints;
    }
    if (p.y > g.lowest) {
      g.lowest = p.y;
      g.lockTimer = 0;
      g.lockResets = 0;
    }
  }
}

export function step(g: Game, input: Input, dt: number) {
  if (g.phase !== 'playing') {
    return;
  }
  dt = Math.min(dt, RULES.maxDt);
  g.time += dt;
  autoRepeat(g, input.dx, dt);
  if (g.clearing) {
    g.clearing.time -= dt;
    if (g.clearing.time <= 0) {
      removeRows(g, g.clearing.rows);
      g.clearing = null;
      nextPiece(g);
    }
    return;
  }
  const p = g.piece;
  if (!p) {
    return;
  }
  gravity(g, p, input.down, dt);
  if (collides(g, p.type, p.rot, p.x, p.y + 1)) {
    g.lockTimer += dt;
    if (g.lockTimer >= RULES.lockDelay) {
      lock(g);
    }
  }
}

// ------------------------------------------------------------------ tela

export type WellLayout = {
  /** Lado da célula, em pixels. */
  cell: number;
  well: Box;
  /** Caixas da peça guardada (à esquerda) e da seguinte (à direita). */
  hold: Box;
  next: Box;
};

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function placeWell(
  free: { x: number; width: number },
  height: number,
  hud: Box,
  cell: number,
  force: boolean,
): WellLayout | null {
  const side = RULES.sideCells * cell;
  const gap = Math.round(RULES.sideGapCells * cell);
  const wellW = RULES.cols * cell;
  const wellH = RULES.rows * cell;
  if (!force && wellW + 2 * (side + gap) > free.width - 2 * RULES.marginX) {
    return null;
  }
  const x = Math.round(free.x + free.width / 2 - wellW / 2);
  // no centro da altura, mas abaixo do placar se ele estiver em cima do poço
  let y = Math.round((height - wellH) / 2);
  const belowHud = hud.y + hud.height + gap;
  if (overlap({ x, y, width: wellW, height: wellH }, hud)) {
    y = belowHud;
    if (!force && y + wellH > height - RULES.marginY) {
      return null;
    }
  }
  // as duas caixas na mesma altura, abaixo do placar se ele pegar uma delas
  const hold = { x: x - gap - side, y, width: side, height: Math.round(RULES.sideHeightCells * cell) };
  const next = { ...hold, x: x + wellW + gap };
  if (overlap(hold, hud) || overlap(next, hud)) {
    hold.y = belowHud;
    next.y = belowHud;
  }
  return { cell, well: { x, y, width: wellW, height: wellH }, hold, next };
}

/**
 * O poço no centro do espaço livre dela, na maior célula em que ele e as duas caixas
 * cabem sem invadir o placar. Coordenadas da arena. Com a janela ainda pequena (ela
 * cresce depois de o jogo montar), a menor célula, sem garantias.
 */
export function wellLayout(free: { x: number; width: number }, height: number, hud: Box): WellLayout {
  const largest = Math.min(RULES.maxCell, Math.floor((height - 2 * RULES.marginY) / RULES.rows));
  for (let cell = largest; cell >= RULES.minCell; cell--) {
    const placed = placeWell(free, height, hud, cell, false);
    if (placed) {
      return placed;
    }
  }
  return placeWell(free, height, hud, RULES.minCell, true)!;
}
