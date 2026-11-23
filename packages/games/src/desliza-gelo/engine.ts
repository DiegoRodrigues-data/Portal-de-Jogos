// Motor do Desliza-Gelo: a lagoa congelou (de brincadeira) e o Guará escorrega. Ele
// anda numa direção e só para quando bate numa pedra ou na beira da lagoa; a saída é
// um vão na beira, e é preciso escorregar por ele. TypeScript puro; o desenho fica em
// render.ts.
//
// Regras: uma partida tem `levels` fases, cada uma maior que a anterior. Cada fase é
// gerada com a semente da partida e resolvida por busca em largura (BFS): o início é
// escolhido para o menor caminho ter o número de movimentos pedido pela fase. Estrelas
// pelos movimentos: no mínimo, 3; até `starsBy[1]` a mais, 2; senão, 1. Não dá para
// perder: se ele ficar preso, "Recomeçar" volta ao início da fase, e a "Dica" mostra o
// próximo movimento do caminho mais curto (a fase passa a valer no máximo 2 estrelas).
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { touchZones } from '../shared/screens';
import { fitBoard } from './board';

export type Phase = 'start' | 'playing' | 'paused' | 'won';
/** 0 cima, 1 direita, 2 baixo, 3 esquerda. */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export type Stage = { cols: number; rows: number; moves: [number, number]; rocks: number };

export const RULES = {
  /** Fases de uma partida, da menor para a maior: mínimo de movimentos entre `moves[0]` e `moves[1]`. */
  stages: [
    { cols: 6, rows: 5, moves: [2, 3], rocks: 0.14 },
    { cols: 6, rows: 5, moves: [3, 4], rocks: 0.16 },
    { cols: 7, rows: 6, moves: [3, 5], rocks: 0.16 },
    { cols: 8, rows: 6, moves: [4, 5], rocks: 0.17 },
    { cols: 8, rows: 7, moves: [5, 6], rocks: 0.18 },
    { cols: 9, rows: 7, moves: [5, 7], rocks: 0.18 },
    { cols: 10, rows: 7, moves: [6, 8], rocks: 0.19 },
    { cols: 10, rows: 8, moves: [7, 9], rocks: 0.2 },
  ] as Stage[],
  /** Tentativas de gerar a fase antes de aceitar um mínimo fora da faixa. */
  tries: 600,
  /** Escorregar: células por segundo. */
  slideSpeed: 11,
  /** Movimentos a mais que o mínimo para 3 e para 2 estrelas. */
  starsBy: [0, 2],
  starPoints: 100,
  /** Segundos de festa depois de sair, antes da fase seguinte. */
  solvedPause: 1.4,
  /** Célula: maior e menor lado em px (a menor ainda dá para o dedo). */
  maxCell: 92,
  minCell: 30,
  margin: 10,
  /** Placar no canto de cima, longe do Guará (texto e os botões Recomeçar e Dica). */
  hud: { width: 220, height: 166 },
  /** Botões do placar, em px da arena a partir do canto do placar. */
  buttonSize: { width: 60, height: 46 },
  /** Folga em volta do corpo dele. */
  herGap: 12,
  /** Quadro mais longo que o motor aceita. */
  maxDt: 0.05,
};

/** No toque, a cruz direcional fica no canto de baixo à esquerda (sem botões à direita). */
export const TOUCH_CORNERS = { left: 'dpad', right: 0 } as const;

/**
 * Controles do portal por cima da área (px do jogo): a barra de cima sempre e, no toque,
 * a cruz direcional. `scale` é a redução com que o portal mostra a área.
 */
export function portalBlocks(width: number, height: number, scale: number, touch: boolean): Box[] {
  const z = touchZones(width, height, scale, TOUCH_CORNERS);
  return [z.bar, ...(touch && z.left ? [z.left] : [])];
}

export type Cell = { x: number; y: number };
export type Exit = Cell & { dir: Dir };

export type Board = {
  cols: number;
  rows: number;
  /** 1 = pedra. */
  rocks: Uint8Array;
  start: Cell;
  exit: Exit;
  /** Menor número de movimentos do início até sair. */
  best: number;
};

/** Escorregão em andamento: de onde, até onde (em células) e se sai pela abertura. */
export type Slide = { from: Cell; to: Cell; dir: Dir; length: number; t: number; exits: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'slide'; length: number }
  | { kind: 'bump' }
  | { kind: 'stop' }
  | { kind: 'solved'; stars: number; moves: number; best: number }
  | { kind: 'level'; level: number }
  | { kind: 'restart' }
  | { kind: 'hint'; dir: Dir | null }
  | { kind: 'won' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** O corpo dele (herBody), o placar e o que mais não pode ficar embaixo do tabuleiro. */
  her: Box;
  hud: Box;
  avoid: Box[];
  seed: number;
  /** Fase atual, a contar de 1. */
  level: number;
  board: Board;
  pos: Cell;
  slide: Slide | null;
  /** Um movimento pedido durante o escorregão (sai em seguida). */
  queued: Dir | null;
  moves: number;
  restarts: number;
  /** Dicas nesta fase e na partida. */
  hints: number;
  hintsTotal: number;
  /** A dica que está na tela (null: nenhuma) e se ele está preso (a dica é recomeçar). */
  hint: Dir | null;
  stuck: boolean;
  /** Estrelas de cada fase vencida. */
  stars: number[];
  score: number;
  /** Segundos de festa que faltam depois de sair (0: jogando a fase). */
  solved: number;
  time: number;
  /** Segundos desde o começo da fase (a faixa "Fase N" some sozinha). */
  levelTime: number;
  /** Tabuleiro na tela: lado da célula e canto (px da arena). */
  cell: number;
  ox: number;
  oy: number;
  tuning: AgeTuning;
  events: EngineEvent[];
};

const idx = (b: { cols: number }, x: number, y: number) => y * b.cols + x;

export function inside(b: { cols: number; rows: number }, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < b.cols && y < b.rows;
}

export function isRock(b: Board, x: number, y: number): boolean {
  return b.rocks[idx(b, x, y)] === 1;
}

/** A fase `level` (a contar de 1) ajustada pela idade: os menores têm lagoas menores e caminhos mais curtos. */
export function stageFor(level: number, tuning: AgeTuning = NO_TUNING): Stage {
  const s = RULES.stages[Math.max(0, Math.min(RULES.stages.length - 1, level - 1))];
  if (tuning.size <= 1) {
    return s;
  }
  const k = tuning.size;
  return {
    cols: Math.max(5, Math.round(s.cols / k)),
    rows: Math.max(4, Math.round(s.rows / k)),
    moves: [Math.max(1, Math.round(s.moves[0] / k)), Math.max(2, Math.round(s.moves[1] / k))],
    rocks: s.rocks,
  };
}

export const levelCount = () => RULES.stages.length;

/**
 * Para onde ele escorrega saindo de (x, y) na direção `dir`: até a última célula
 * livre antes de uma pedra ou da beira. `exits` quando a beira é o vão da saída.
 */
export function slideFrom(
  b: Board,
  x: number,
  y: number,
  dir: Dir,
): { to: Cell; length: number; exits: boolean } {
  let cx = x;
  let cy = y;
  let length = 0;
  for (;;) {
    const nx = cx + DX[dir];
    const ny = cy + DY[dir];
    if (!inside(b, nx, ny)) {
      const exits = cx === b.exit.x && cy === b.exit.y && dir === b.exit.dir;
      return { to: { x: cx, y: cy }, length: exits ? length + 1 : length, exits };
    }
    if (isRock(b, nx, ny)) {
      return { to: { x: cx, y: cy }, length, exits: false };
    }
    cx = nx;
    cy = ny;
    length += 1;
  }
}

/**
 * Menor número de movimentos de cada célula até sair (Infinity: dali não sai), por BFS
 * de trás para a frente no grafo dos escorregões.
 */
export function distances(b: Board): number[] {
  const n = b.cols * b.rows;
  const into: number[][] = Array.from({ length: n }, () => []);
  const exitsFrom: number[] = [];
  for (let y = 0; y < b.rows; y++) {
    for (let x = 0; x < b.cols; x++) {
      if (isRock(b, x, y)) {
        continue;
      }
      for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
        const s = slideFrom(b, x, y, d);
        if (s.exits) {
          exitsFrom.push(idx(b, x, y));
        } else if (s.length > 0) {
          into[idx(b, s.to.x, s.to.y)].push(idx(b, x, y));
        }
      }
    }
  }
  const dist = new Array<number>(n).fill(Infinity);
  const queue: number[] = [];
  for (const c of exitsFrom) {
    if (dist[c] === Infinity) {
      dist[c] = 1;
      queue.push(c);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    for (const p of into[c]) {
      if (dist[p] === Infinity) {
        dist[p] = dist[c] + 1;
        queue.push(p);
      }
    }
  }
  return dist;
}

/** Primeiro movimento de um caminho mais curto a partir de `at`; null se dali não sai. */
export function bestMove(b: Board, at: Cell, dist = distances(b)): Dir | null {
  let pick: Dir | null = null;
  let pickD = Infinity;
  for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
    const s = slideFrom(b, at.x, at.y, d);
    const v = s.exits ? 0 : s.length > 0 ? dist[idx(b, s.to.x, s.to.y)] : Infinity;
    if (v < pickD) {
      pick = d;
      pickD = v;
    }
  }
  return pick;
}

/** Abertura na beira, longe dos cantos (assim só há uma direção de saída). */
function randomExit(cols: number, rows: number, rng: () => number): Exit {
  const dir = Math.floor(rng() * 4) as Dir;
  const along = (n: number) => 1 + Math.floor(rng() * (n - 2));
  switch (dir) {
    case 0:
      return { x: along(cols), y: 0, dir };
    case 1:
      return { x: cols - 1, y: along(rows), dir };
    case 2:
      return { x: along(cols), y: rows - 1, dir };
    default:
      return { x: 0, y: along(rows), dir };
  }
}

/**
 * Gera a lagoa de uma fase: pedras ao acaso, a saída na beira, e o início na célula
 * cujo menor caminho tem o número de movimentos pedido (o maior da faixa que houver).
 * Se nenhuma tentativa acertar a faixa, fica a que chegou mais perto (sempre com saída).
 */
export function generateBoard(stage: Stage, rng: () => number): Board {
  const { cols, rows } = stage;
  let fallback: Board | null = null;
  let fallbackGap = Infinity;
  for (let tries = 0; tries < RULES.tries; tries++) {
    const exit = randomExit(cols, rows, rng);
    const rocks = new Uint8Array(cols * rows);
    for (let i = 0; i < rocks.length; i++) {
      rocks[i] = rng() < stage.rocks ? 1 : 0;
    }
    rocks[idx({ cols }, exit.x, exit.y)] = 0;
    const b: Board = { cols, rows, rocks, start: { x: 0, y: 0 }, exit, best: 0 };
    const dist = distances(b);
    let pick = -1;
    let pickGap = Infinity;
    for (let i = 0; i < dist.length; i++) {
      const d = dist[i];
      if (rocks[i] || d === Infinity) {
        continue;
      }
      // dentro da faixa vale o maior; fora, o mais perto dela
      const gap =
        d < stage.moves[0] ? stage.moves[0] - d : d > stage.moves[1] ? d - stage.moves[1] : -d / 100;
      if (gap < pickGap) {
        pick = i;
        pickGap = gap;
      }
    }
    if (pick < 0) {
      continue;
    }
    b.start = { x: pick % cols, y: Math.floor(pick / cols) };
    b.best = dist[pick];
    if (pickGap <= 0) {
      return b;
    }
    if (pickGap < fallbackGap) {
      fallback = b;
      fallbackGap = pickGap;
    }
  }
  return fallback!;
}

/** Estrelas da fase pelos movimentos (com dica, no máximo 2). */
export function starsFor(moves: number, best: number, hinted: boolean): number {
  const extra = moves - best;
  const stars = extra <= RULES.starsBy[0] ? 3 : extra <= RULES.starsBy[1] ? 2 : 1;
  return hinted ? Math.min(2, stars) : stars;
}

/** O que o tabuleiro não pode cobrir: o corpo dele (com folga), o placar e os controles do portal. */
function blocks(g: Game): Box[] {
  const m = RULES.herGap;
  return [
    { x: g.her.x - m, y: g.her.y - m, width: g.her.width + 2 * m, height: g.her.height + 2 * m },
    g.hud,
    ...g.avoid,
  ];
}

/** Põe a lagoa da fase no maior espaço livre. */
export function placeBoard(g: Game) {
  const f = fitBoard(g.width, g.height, blocks(g), g.board.cols, g.board.rows, RULES.margin, RULES.maxCell);
  g.cell = f.cell;
  g.ox = f.ox;
  g.oy = f.oy;
}

/** Caixa da célula (x, y) em px da arena. */
export function cellBox(g: Game, x: number, y: number): Box {
  return { x: g.ox + x * g.cell, y: g.oy + y * g.cell, width: g.cell, height: g.cell };
}

/** A célula sob o ponto (px da arena), ou null fora da lagoa. */
export function cellAt(g: Game, px: number, py: number): Cell | null {
  const x = Math.floor((px - g.ox) / g.cell);
  const y = Math.floor((py - g.oy) / g.cell);
  return inside(g.board, x, y) ? { x, y } : null;
}

/** Centro dele agora (px da arena), no meio do escorregão se estiver escorregando. */
export function playerPoint(g: Game): { x: number; y: number } {
  let x = g.pos.x;
  let y = g.pos.y;
  if (g.slide) {
    const k = Math.min(g.slide.t, g.slide.length);
    x = g.slide.from.x + DX[g.slide.dir] * k;
    y = g.slide.from.y + DY[g.slide.dir] * k;
  }
  return { x: g.ox + (x + 0.5) * g.cell, y: g.oy + (y + 0.5) * g.cell };
}

/** Botões Recomeçar e Dica, no placar (px da arena). */
export function hudButtons(g: Game): { restart: Box; hint: Box } {
  const { width, height } = RULES.buttonSize;
  const y = g.hud.y + g.hud.height - height - 8;
  const left = g.hud.x + 20;
  return { restart: { x: left, y, width, height }, hint: { x: left + width + 10, y, width, height } };
}

function hudFor(width: number, her: Box): Box {
  const herRight = her.x + her.width / 2 > width / 2;
  const w = Math.min(RULES.hud.width, width / 2);
  return { x: herRight ? 0 : width - w, y: 0, width: w, height: RULES.hud.height };
}

function emptyBoard(): Board {
  return {
    cols: 6,
    rows: 5,
    rocks: new Uint8Array(30),
    start: { x: 0, y: 0 },
    exit: { x: 1, y: 0, dir: 0 },
    best: 1,
  };
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  avoid: Box[] = [],
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    her,
    hud: hudFor(width, her),
    avoid,
    seed: 1,
    level: 1,
    board: emptyBoard(),
    pos: { x: 0, y: 0 },
    slide: null,
    queued: null,
    moves: 0,
    restarts: 0,
    hints: 0,
    hintsTotal: 0,
    hint: null,
    stuck: false,
    stars: [],
    score: 0,
    solved: 0,
    time: 0,
    levelTime: 0,
    cell: 0,
    ox: 0,
    oy: 0,
    tuning,
    events: [],
  };
  loadLevel(g, 1);
  g.events.length = 0;
  return g;
}

/** A área mudou (girou o aparelho, a janela cresceu): a lagoa vai para o novo espaço livre. */
export function resizeGame(g: Game, width: number, height: number, her: Box, avoid: Box[] = []) {
  Object.assign(g, { width, height, her, avoid, hud: hudFor(width, her) });
  placeBoard(g);
}

function loadLevel(g: Game, level: number) {
  g.level = level;
  g.board = generateBoard(stageFor(level, g.tuning), mulberry32(g.seed * 31 + level * 7919));
  g.pos = { ...g.board.start };
  g.slide = null;
  g.queued = null;
  g.moves = 0;
  g.hint = null;
  g.stuck = false;
  g.solved = 0;
  g.levelTime = 0;
  // a dica vale por fase
  g.hints = 0;
  placeBoard(g);
}

export function startMatch(g: Game, seed: number) {
  g.seed = seed;
  g.phase = 'playing';
  g.stars = [];
  g.score = 0;
  g.time = 0;
  g.restarts = 0;
  g.hintsTotal = 0;
  g.events = [{ kind: 'start' }];
  loadLevel(g, 1);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

const canAct = (g: Game) => g.phase === 'playing' && g.solved === 0;

/** Seta, deslizar o dedo ou toque ao lado dele: escorrega até bater. */
export function move(g: Game, dir: Dir) {
  if (!canAct(g)) {
    return;
  }
  if (g.slide) {
    g.queued = dir;
    return;
  }
  const s = slideFrom(g.board, g.pos.x, g.pos.y, dir);
  if (s.length === 0) {
    g.events.push({ kind: 'bump' });
    return;
  }
  g.moves += 1;
  g.hint = null;
  g.slide = { from: { ...g.pos }, to: s.to, dir, length: s.length, t: 0, exits: s.exits };
  g.events.push({ kind: 'slide', length: s.length });
}

/** Volta ao início da fase (os movimentos recomeçam do zero). */
export function restart(g: Game) {
  if (!canAct(g) || (g.moves === 0 && !g.slide)) {
    return;
  }
  g.pos = { ...g.board.start };
  g.slide = null;
  g.queued = null;
  g.moves = 0;
  g.hint = null;
  g.stuck = false;
  g.restarts += 1;
  g.events.push({ kind: 'restart' });
}

/** Mostra o próximo movimento do caminho mais curto (ou avisa que é melhor recomeçar). */
export function askHint(g: Game) {
  if (!canAct(g) || g.slide) {
    return;
  }
  const dir = bestMove(g.board, g.pos);
  g.hint = dir;
  g.stuck = dir === null;
  g.hints += 1;
  g.hintsTotal += 1;
  g.events.push({ kind: 'hint', dir });
}

function finishSlide(g: Game, s: Slide) {
  g.slide = null;
  g.pos = { ...s.to };
  if (s.exits) {
    const stars = starsFor(g.moves, g.board.best, g.hints > 0);
    g.stars.push(stars);
    g.score += stars * RULES.starPoints;
    g.solved = RULES.solvedPause;
    g.queued = null;
    g.events.push({ kind: 'solved', stars, moves: g.moves, best: g.board.best });
    return;
  }
  g.events.push({ kind: 'stop' });
  // preso: dali não há saída (a dica avisa; o placar sugere recomeçar)
  g.stuck = bestMove(g.board, g.pos) === null;
  const q = g.queued;
  g.queued = null;
  if (q !== null) {
    move(g, q);
  }
}

export function step(g: Game, frame: number) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.levelTime += dt;
  if (g.slide) {
    const s = g.slide;
    s.t += RULES.slideSpeed * g.tuning.pace * dt;
    if (s.t >= s.length) {
      finishSlide(g, s);
    }
  } else if (g.solved > 0) {
    g.solved = Math.max(0, g.solved - dt);
    if (g.solved === 0) {
      if (g.level >= levelCount()) {
        g.phase = 'won';
        g.events.push({ kind: 'won' });
      } else {
        loadLevel(g, g.level + 1);
        g.events.push({ kind: 'level', level: g.level });
      }
    }
  }
}

/** Quanto ele já andou para fora da lagoa depois de sair, em células (0 jogando a fase). */
export function leaving(g: Game): number {
  return g.solved > 0 ? (RULES.solvedPause - g.solved) * RULES.slideSpeed * 0.25 : 0;
}
