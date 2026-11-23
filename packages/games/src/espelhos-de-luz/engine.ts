// Motor do Espelhos de Luz: um raio de sol entra pela beira do canteiro e precisa
// chegar às flores. Toque num espelho para girá-lo 90° (de "/" para "\" e de volta); o
// raio reflete nos espelhos, para nas pedras e passa pelas flores, que acendem.
// TypeScript puro; o desenho fica em render.ts.
//
// Regras: uma partida tem `stages.length` fases. Cada fase é gerada com a semente da
// partida: um caminho do sol até a última flor (sem cruzar a si mesmo) com um espelho em
// cada curva, flores no caminho, espelhos de enfeite e pedras fora dele; os espelhos
// giráveis são embaralhados. Testando todas as posições dos espelhos, o motor garante
// que há solução e conta os toques mínimos (quantos espelhos estão do lado errado na
// solução mais próxima). Estrelas pelos toques: no mínimo, 3; até `starsBy[1]` a mais,
// 2; senão, 1. Não dá para perder.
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

/** Espelho "/" (0) ou "\" (1): para onde vai o raio que chega andando em `dir`. */
const BOUNCE: [Dir[], Dir[]] = [
  [1, 0, 3, 2],
  [3, 2, 1, 0],
];
export const reflect = (dir: Dir, state: number): Dir => BOUNCE[state][dir];

export type Stage = {
  cols: number;
  rows: number;
  /** Curvas do caminho (espelhos necessários), flores, espelhos de enfeite, pedras e espelhos fixos. */
  turns: number;
  flowers: number;
  decoys: number;
  rocks: number;
  fixed: number;
  /** Faixa de toques mínimos. */
  taps: [number, number];
};

export const RULES = {
  stages: [
    { cols: 5, rows: 5, turns: 1, flowers: 1, decoys: 1, rocks: 0, fixed: 0, taps: [1, 1] },
    { cols: 6, rows: 5, turns: 2, flowers: 1, decoys: 1, rocks: 1, fixed: 0, taps: [1, 2] },
    { cols: 6, rows: 6, turns: 2, flowers: 2, decoys: 2, rocks: 2, fixed: 0, taps: [2, 2] },
    { cols: 7, rows: 6, turns: 3, flowers: 2, decoys: 2, rocks: 3, fixed: 0, taps: [2, 3] },
    { cols: 7, rows: 6, turns: 4, flowers: 2, decoys: 3, rocks: 3, fixed: 1, taps: [2, 3] },
    { cols: 8, rows: 6, turns: 4, flowers: 3, decoys: 3, rocks: 4, fixed: 1, taps: [3, 4] },
    { cols: 8, rows: 7, turns: 5, flowers: 3, decoys: 4, rocks: 5, fixed: 1, taps: [3, 5] },
    { cols: 9, rows: 7, turns: 6, flowers: 3, decoys: 4, rocks: 6, fixed: 2, taps: [4, 6] },
  ] as Stage[],
  tries: 400,
  /** Toques a mais que o mínimo para 3 e para 2 estrelas. */
  starsBy: [0, 2],
  starPoints: 100,
  /** Segundos com o raio aceso antes da fase seguinte. */
  solvedPause: 1.6,
  /** Giro do espelho, em segundos. */
  spinTime: 0.16,
  maxCell: 88,
  minCell: 34,
  margin: 8,
  /** Placar no canto de cima, longe do Guará. */
  hud: { width: 230, height: 110 },
  herGap: 12,
  maxDt: 0.05,
};

export type Cell = { x: number; y: number };
export type Mirror = Cell & {
  state: number;
  fixed: boolean;
  /** Giro em andamento: 1 acabou de girar, 0 parado. */
  spin: number;
};
export type Sun = Cell & { dir: Dir };

export type Board = {
  cols: number;
  rows: number;
  /** 1 = pedra. */
  rocks: Uint8Array;
  flowers: Cell[];
  mirrors: Mirror[];
  sun: Sun;
  /** Toques mínimos a partir do embaralhado. */
  best: number;
};

/** O raio: os pontos (em células, centros e bordas) e as flores que ele acende. */
export type Beam = { points: { x: number; y: number }[]; lit: boolean[] };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'spin' }
  | { kind: 'lit'; count: number }
  | { kind: 'dark' }
  | { kind: 'solved'; stars: number; taps: number; best: number }
  | { kind: 'level'; level: number }
  | { kind: 'won' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  hud: Box;
  avoid: Box[];
  seed: number;
  level: number;
  board: Board;
  beam: Beam;
  taps: number;
  /** Toques na partida inteira. */
  tapsTotal: number;
  /** Espelho do cursor do teclado (índice em `board.mirrors`). */
  cursor: number;
  stars: number[];
  score: number;
  solved: number;
  time: number;
  levelTime: number;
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

export const levelCount = () => RULES.stages.length;

/** A fase ajustada pela idade: os menores têm canteiros menores, menos espelhos e menos flores. */
export function stageFor(level: number, tuning: AgeTuning = NO_TUNING): Stage {
  const s = RULES.stages[Math.max(0, Math.min(RULES.stages.length - 1, level - 1))];
  if (tuning.size <= 1) {
    return s;
  }
  const k = tuning.size;
  const turns = Math.max(1, Math.round(s.turns / k));
  return {
    cols: Math.max(5, Math.round(s.cols / k)),
    rows: Math.max(5, Math.round(s.rows / k)),
    turns,
    flowers: Math.max(1, Math.round(s.flowers / k)),
    decoys: Math.round(s.decoys / k),
    rocks: Math.round(s.rocks / k),
    fixed: Math.min(turns - 1, Math.floor(s.fixed / k)),
    taps: [Math.max(1, Math.round(s.taps[0] / k)), Math.max(1, Math.min(turns, Math.round(s.taps[1] / k)))],
  };
}

/**
 * O caminho do raio com os espelhos em `states` (um por espelho, na ordem de
 * `b.mirrors`; padrão: o estado de cada um). Para na pedra, sai pela beira e não
 * dá voltas para sempre.
 */
export function traceBeam(b: Board, states: number[] = b.mirrors.map((m) => m.state)): Beam {
  const lit = b.flowers.map(() => false);
  const at = new Map<number, number>();
  b.mirrors.forEach((m, i) => at.set(idx(b, m.x, m.y), i));
  const flowerAt = new Map<number, number>();
  b.flowers.forEach((f, i) => flowerAt.set(idx(b, f.x, f.y), i));
  let x = b.sun.x;
  let y = b.sun.y;
  let dir = b.sun.dir;
  // entra pela borda da célula do sol
  const points = [{ x: x + 0.5 - DX[dir] * 0.5, y: y + 0.5 - DY[dir] * 0.5 }];
  const seen = new Set<number>();
  for (;;) {
    if (!inside(b, x, y)) {
      points.push({ x: x + 0.5 - DX[dir] * 0.5, y: y + 0.5 - DY[dir] * 0.5 });
      break;
    }
    const i = idx(b, x, y);
    if (b.rocks[i]) {
      // bate na face da pedra
      points.push({ x: x + 0.5 - DX[dir] * 0.5, y: y + 0.5 - DY[dir] * 0.5 });
      break;
    }
    const key = i * 4 + dir;
    if (seen.has(key)) {
      points.push({ x: x + 0.5, y: y + 0.5 });
      break;
    }
    seen.add(key);
    const f = flowerAt.get(i);
    if (f !== undefined) {
      lit[f] = true;
    }
    const m = at.get(i);
    if (m !== undefined) {
      points.push({ x: x + 0.5, y: y + 0.5 });
      dir = reflect(dir, states[m]);
    }
    x += DX[dir];
    y += DY[dir];
  }
  return { points, lit };
}

export const allLit = (beam: Beam) => beam.lit.every(Boolean);

/**
 * Toques mínimos a partir dos estados atuais: testa todas as posições dos espelhos
 * giráveis (no máximo 2^14) e devolve a solução mais perto (Infinity: não há).
 */
export function solve(b: Board): { best: number; solution: number[] | null } {
  const free = b.mirrors.map((m, i) => (m.fixed ? -1 : i)).filter((i) => i >= 0);
  const base = b.mirrors.map((m) => m.state);
  let best = Infinity;
  let solution: number[] | null = null;
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const states = [...base];
    let flips = 0;
    free.forEach((m, k) => {
      if (mask & (1 << k)) {
        states[m] = 1 - states[m];
        flips += 1;
      }
    });
    if (flips >= best) {
      continue;
    }
    if (allLit(traceBeam(b, states))) {
      best = flips;
      solution = states;
    }
  }
  return { best, solution };
}

/** O sol numa célula da beira, olhando para dentro. */
function randomSun(cols: number, rows: number, rng: () => number): Sun {
  const dir = Math.floor(rng() * 4) as Dir;
  const along = (n: number) => Math.floor(rng() * n);
  // entra andando em `dir`: vem da beira oposta
  switch (dir) {
    case 0:
      return { x: along(cols), y: rows - 1, dir };
    case 1:
      return { x: 0, y: along(rows), dir };
    case 2:
      return { x: along(cols), y: 0, dir };
    default:
      return { x: cols - 1, y: along(rows), dir };
  }
}

/** Um caminho do sol sem cruzar a si mesmo, com `turns` curvas; null se não deu. */
function randomPath(
  stage: Stage,
  sun: Sun,
  rng: () => number,
): { cells: Cell[]; turns: { at: number; state: number }[] } | null {
  const { cols, rows } = stage;
  const seen = new Set<number>();
  const cells: Cell[] = [{ x: sun.x, y: sun.y }];
  seen.add(idx(stage, sun.x, sun.y));
  const turns: { at: number; state: number }[] = [];
  let dir = sun.dir;
  let run = 0;
  for (let steps = 0; steps < cols * rows; steps++) {
    const here = cells[cells.length - 1];
    const ahead = (d: Dir) => {
      const nx = here.x + DX[d];
      const ny = here.y + DY[d];
      return inside(stage, nx, ny) && !seen.has(idx(stage, nx, ny));
    };
    const left = ((dir + 3) % 4) as Dir;
    const right = ((dir + 1) % 4) as Dir;
    const sides = [left, right].filter(ahead);
    const wantTurn = turns.length < stage.turns && run >= 1 && (rng() < 0.45 || !ahead(dir));
    if (wantTurn && sides.length > 0) {
      const next = sides[Math.floor(rng() * sides.length)];
      turns.push({ at: cells.length - 1, state: reflect(dir, 0) === next ? 0 : 1 });
      dir = next;
      run = 0;
    } else if (turns.length === stage.turns && run >= 1 && (rng() < 0.3 || !ahead(dir))) {
      return { cells, turns };
    }
    if (!ahead(dir)) {
      return null;
    }
    cells.push({ x: here.x + DX[dir], y: here.y + DY[dir] });
    seen.add(idx(stage, here.x + DX[dir], here.y + DY[dir]));
    run += 1;
  }
  return null;
}

function shuffle<T>(list: T[], rng: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Gera o canteiro de uma fase com solução garantida e toques mínimos na faixa pedida
 * (se nenhuma tentativa acertar a faixa, fica a mais perto, sempre com solução).
 */
export function generateBoard(stage: Stage, rng: () => number): Board {
  let fallback: Board | null = null;
  let fallbackGap = Infinity;
  for (let tries = 0; tries < RULES.tries; tries++) {
    const sun = randomSun(stage.cols, stage.rows, rng);
    const path = randomPath(stage, sun, rng);
    if (!path || path.turns.length < stage.turns) {
      continue;
    }
    const turnAt = new Set(path.turns.map((t) => t.at));
    // a última flor no fim do caminho; as outras em células retas do caminho, longe do sol
    const last = path.cells.length - 1;
    const straight = shuffle(
      path.cells.map((_, i) => i).filter((i) => i > 0 && i < last && !turnAt.has(i)),
      rng,
    );
    if (turnAt.has(last) || straight.length < stage.flowers - 1) {
      continue;
    }
    const flowers = [path.cells[last], ...straight.slice(0, stage.flowers - 1).map((i) => path.cells[i])];
    const onPath = new Set(path.cells.map((c) => idx(stage, c.x, c.y)));
    const off = shuffle(
      Array.from({ length: stage.cols * stage.rows }, (_, i) => i).filter((i) => !onPath.has(i)),
      rng,
    );
    if (off.length < stage.decoys + stage.rocks) {
      continue;
    }
    const rocks = new Uint8Array(stage.cols * stage.rows);
    for (const i of off.slice(0, stage.rocks)) {
      rocks[i] = 1;
    }
    const fixedTurns = new Set(shuffle([...path.turns.keys()], rng).slice(0, stage.fixed));
    const mirrors: Mirror[] = [
      ...path.turns.map((t, k) => ({
        ...path.cells[t.at],
        state: t.state,
        fixed: fixedTurns.has(k),
        spin: 0,
      })),
      ...off
        .slice(stage.rocks, stage.rocks + stage.decoys)
        .map((i) => ({
          x: i % stage.cols,
          y: Math.floor(i / stage.cols),
          state: Math.floor(rng() * 2),
          fixed: false,
          spin: 0,
        })),
    ];
    // embaralha os giráveis (os fixos já estão certos)
    for (const m of mirrors) {
      if (!m.fixed) {
        m.state = Math.floor(rng() * 2);
      }
    }
    const b: Board = { cols: stage.cols, rows: stage.rows, rocks, flowers, mirrors, sun, best: 0 };
    const { best } = solve(b);
    if (best === Infinity || best === 0) {
      continue;
    }
    b.best = best;
    const gap = best < stage.taps[0] ? stage.taps[0] - best : best > stage.taps[1] ? best - stage.taps[1] : 0;
    if (gap === 0) {
      return b;
    }
    if (gap < fallbackGap) {
      fallback = b;
      fallbackGap = gap;
    }
  }
  return fallback!;
}

/** Estrelas da fase pelos toques. */
export function starsFor(taps: number, best: number): number {
  const extra = taps - best;
  return extra <= RULES.starsBy[0] ? 3 : extra <= RULES.starsBy[1] ? 2 : 1;
}

/** Controles do portal por cima da área (px do jogo): só a barra de cima (o jogo se toca direto). */
export function portalBlocks(width: number, height: number, scale: number): Box[] {
  return [touchZones(width, height, scale, { left: 0, right: 0 }).bar];
}

function blocks(g: Game): Box[] {
  const m = RULES.herGap;
  return [
    { x: g.her.x - m, y: g.her.y - m, width: g.her.width + 2 * m, height: g.her.height + 2 * m },
    g.hud,
    ...g.avoid,
  ];
}

/** Põe o canteiro no maior espaço livre, com meia célula de beira em volta para o sol. */
export function placeBoard(g: Game) {
  const { cols, rows } = g.board;
  const f = fitBoard(g.width, g.height, blocks(g), cols + 1, rows + 1, RULES.margin, RULES.maxCell);
  g.cell = f.cell;
  g.ox = f.ox + f.cell / 2;
  g.oy = f.oy + f.cell / 2;
}

export function cellBox(g: Game, x: number, y: number): Box {
  return { x: g.ox + x * g.cell, y: g.oy + y * g.cell, width: g.cell, height: g.cell };
}

/** O espelho girável sob o ponto (px da arena), ou -1. */
export function mirrorAtPoint(g: Game, px: number, py: number): number {
  const x = Math.floor((px - g.ox) / g.cell);
  const y = Math.floor((py - g.oy) / g.cell);
  return g.board.mirrors.findIndex((m) => !m.fixed && m.x === x && m.y === y);
}

function hudFor(width: number, her: Box): Box {
  const herRight = her.x + her.width / 2 > width / 2;
  const w = Math.min(RULES.hud.width, width / 2);
  return { x: herRight ? 0 : width - w, y: 0, width: w, height: RULES.hud.height };
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  avoid: Box[] = [],
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g = {
    phase: 'start',
    width,
    height,
    her,
    hud: hudFor(width, her),
    avoid,
    seed: 1,
    level: 1,
    taps: 0,
    tapsTotal: 0,
    cursor: 0,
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
  } as unknown as Game;
  loadLevel(g, 1);
  g.events.length = 0;
  return g;
}

export function resizeGame(g: Game, width: number, height: number, her: Box, avoid: Box[] = []) {
  Object.assign(g, { width, height, her, avoid, hud: hudFor(width, her) });
  placeBoard(g);
}

function firstFree(b: Board): number {
  return Math.max(
    0,
    b.mirrors.findIndex((m) => !m.fixed),
  );
}

function loadLevel(g: Game, level: number) {
  g.level = level;
  g.board = generateBoard(stageFor(level, g.tuning), mulberry32(g.seed * 37 + level * 104729));
  g.beam = traceBeam(g.board);
  g.taps = 0;
  g.solved = 0;
  g.levelTime = 0;
  g.cursor = firstFree(g.board);
  placeBoard(g);
}

export function startMatch(g: Game, seed: number) {
  g.seed = seed;
  g.phase = 'playing';
  g.stars = [];
  g.score = 0;
  g.time = 0;
  g.tapsTotal = 0;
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

/** Toque (ou Espaço no cursor): gira o espelho `i` 90°. */
export function rotate(g: Game, i: number) {
  const m = g.board.mirrors[i];
  if (g.phase !== 'playing' || g.solved > 0 || !m || m.fixed) {
    return;
  }
  const before = g.beam.lit.filter(Boolean).length;
  m.state = 1 - m.state;
  m.spin = 1;
  g.cursor = i;
  g.taps += 1;
  g.tapsTotal += 1;
  g.beam = traceBeam(g.board);
  const after = g.beam.lit.filter(Boolean).length;
  g.events.push({ kind: 'spin' });
  if (after > before) {
    g.events.push({ kind: 'lit', count: after });
  } else if (after < before) {
    g.events.push({ kind: 'dark' });
  }
  if (allLit(g.beam)) {
    const stars = starsFor(g.taps, g.board.best);
    g.stars.push(stars);
    g.score += stars * RULES.starPoints;
    g.solved = RULES.solvedPause;
    g.events.push({ kind: 'solved', stars, taps: g.taps, best: g.board.best });
  }
}

/** Setas: o cursor pula para o espelho girável mais perto naquela direção. */
export function moveCursor(g: Game, dir: Dir) {
  const ms = g.board.mirrors;
  const from = ms[g.cursor];
  if (!from || g.phase !== 'playing') {
    return;
  }
  let pick = -1;
  let pickScore = Infinity;
  ms.forEach((m, i) => {
    if (m.fixed || i === g.cursor) {
      return;
    }
    const dx = m.x - from.x;
    const dy = m.y - from.y;
    const along = dx * DX[dir] + dy * DY[dir];
    const across = Math.abs(dx * DY[dir]) + Math.abs(dy * DX[dir]);
    if (along <= 0) {
      return;
    }
    const score = along + across * 2;
    if (score < pickScore) {
      pick = i;
      pickScore = score;
    }
  });
  if (pick >= 0) {
    g.cursor = pick;
  }
}

/** Ponto do cursor (centro do espelho, px da arena). */
export function cursorPoint(g: Game): { x: number; y: number } {
  const m = g.board.mirrors[g.cursor] ?? { x: 0, y: 0 };
  return { x: g.ox + (m.x + 0.5) * g.cell, y: g.oy + (m.y + 0.5) * g.cell };
}

export function step(g: Game, frame: number) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.levelTime += dt;
  for (const m of g.board.mirrors) {
    m.spin = Math.max(0, m.spin - dt / RULES.spinTime);
  }
  if (g.solved > 0) {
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
