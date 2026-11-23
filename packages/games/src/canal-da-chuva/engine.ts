// Motor do Canal da Chuva: uma grade de canos embaralhados entre a nuvem (em cima) e a
// horta (embaixo). Tocar num cano gira 90° no sentido do relógio. Quando os canos ligam a
// saída da nuvem à entrada da horta, a água corre pelo caminho, a horta brota e vem a
// próxima fase. Dez fases, sem perder: a grade cresce e aparecem tês de isca.
//
// Justiça: cada fase nasce de um caminho sorteado da nuvem à horta (com as peças certas
// nele), o resto é enchido com peças ao acaso e tudo é girado ao acaso, sem começar pronto.
// TypeScript puro e determinístico: relógio por `dt`, aleatoriedade por `rng`.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'won';

/** Lados de uma célula: 0 cima, 1 direita, 2 baixo, 3 esquerda. */
export type Dir = 0 | 1 | 2 | 3;
export type Kind = 'straight' | 'curve' | 'tee';

/** Aberturas de cada peça sem giro (um bit por lado). */
export const SHAPES: Record<Kind, number> = {
  straight: 0b0101, // cima e baixo
  curve: 0b0011, // cima e direita
  tee: 0b0111, // cima, direita e baixo
};

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
export const opposite = (d: number) => (d + 2) % 4;

export const RULES = {
  levels: 10,
  /**
   * Colunas × linhas de cada fase (deitado; em pé a grade vira). Cinco linhas no máximo: no
   * celular deitado, mais que isso deixa a célula menor que o dedo.
   */
  sizes: [
    [4, 4],
    [4, 4],
    [5, 4],
    [5, 4],
    [5, 5],
    [6, 5],
    [6, 5],
    [6, 5],
    [7, 5],
    [7, 5],
  ] as [number, number][],
  /** Até 6 anos: uma coluna e uma linha a menos (nunca menos que 3). */
  youngShrink: 1,
  minSide: 3,
  /** A partir desta fase (1..10) as peças de enchimento podem ser tês (não para os menores). */
  teeFrom: 5,
  teeChance: 0.25,
  /** Fração de curvas entre as peças de enchimento (o resto é reto). */
  fillCurve: 0.55,
  /** O caminho sorteado tem no máximo esta fração das células (fica sinuoso sem lotar). */
  pathShare: 0.6,

  // pontos
  levelPoints: 100,
  efficiencyPoints: 50,

  // dica: parado este tempo, um cano errado do caminho pisca
  hintDelay: 25,
  hintDelayYoung: 15,
  hintTime: 4,

  // água e horta
  flowTime: 1,
  growTime: 0.9,

  // grade na tela
  /** Espaço da nuvem acima e da horta abaixo da grade, em células. */
  cloudRows: 0.55,
  gardenRows: 0.55,
  maxCell: 120,
  margin: 10,
};

export type Cell = { kind: Kind; rot: number };

export type Grid = {
  cols: number;
  rows: number;
  cell: number;
  /** Canto de cima à esquerda da grade (sem a nuvem), em coordenadas da arena. */
  ox: number;
  oy: number;
};

/** A água correndo: as células do caminho na ordem, e quanto já andou (s). */
export type Flow = { path: number[]; t: number; grow: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'rotate'; cell: number }
  | { kind: 'connect'; level: number; points: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'hint'; cell: number }
  | { kind: 'win' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** O que a grade não pode cobrir: o corpo do mascote, o placar e a barra do portal. */
  holes: Box[];
  grid: Grid;
  cells: Cell[];
  /** Coluna da saída da nuvem (linha 0) e da entrada da horta (última linha). */
  src: number;
  dst: number;
  /** O caminho sorteado e o giro certo de cada célula dele (para a dica e a eficiência). */
  solution: { cell: number; rots: number[] }[];
  /** Giros mínimos para resolver pelo caminho sorteado. */
  minRotations: number;
  /** Giros nesta fase e na partida. */
  levelRotations: number;
  rotations: number;
  cx: number;
  cy: number;
  level: number;
  score: number;
  hints: number;
  /** Tempo parado (sem girar) e a dica piscando. */
  idle: number;
  hint: { cell: number; ttl: number } | null;
  flow: Flow | null;
  time: number;
  /** Relógio do desenho (chuva, brotos), anda até fora da partida. */
  clock: number;
  /** Ajuste pela idade (shared/age): grade menor, sem tês e dica mais cedo para os menores. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Aberturas de uma peça girada `rot` vezes no sentido do relógio. */
export function maskOf(kind: Kind, rot: number): number {
  const m = SHAPES[kind];
  const r = ((rot % 4) + 4) % 4;
  return ((m << r) | (m >> (4 - r))) & 0b1111;
}

const bit = (d: number) => 2 ** d;
export const opens = (mask: number, d: number) => (mask & bit(d)) !== 0;

const young = (t: AgeTuning) => t.size > 1;

/** Colunas × linhas da fase (1..10) para a idade, sem virar. */
export function sizeFor(level: number, tuning: AgeTuning = NO_TUNING): [number, number] {
  const [c, r] = RULES.sizes[Math.min(RULES.levels, Math.max(1, level)) - 1];
  const k = young(tuning) ? RULES.youngShrink : 0;
  return [Math.max(RULES.minSide, c - k), Math.max(RULES.minSide, r - k)];
}

export const hintDelay = (tuning: AgeTuning = NO_TUNING) =>
  young(tuning) ? RULES.hintDelayYoung : RULES.hintDelay;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/**
 * A maior grade de `cols`×`rows` (com a nuvem em cima e a horta embaixo) que cabe na área
 * sem cobrir os buracos: procura o maior retângulo livre entre as bordas dos buracos.
 */
export function gridFor(cols: number, rows: number, width: number, height: number, holes: Box[]): Grid {
  const m = RULES.margin;
  const xs = new Set([m, width - m]);
  const ys = new Set([m, height - m]);
  for (const h of holes) {
    xs.add(h.x - m);
    xs.add(h.x + h.width + m);
    ys.add(h.y - m);
    ys.add(h.y + h.height + m);
  }
  const X = [...xs].filter((x) => x >= m - 1e-9 && x <= width - m + 1e-9).sort((a, b) => a - b);
  const Y = [...ys].filter((y) => y >= m - 1e-9 && y <= height - m + 1e-9).sort((a, b) => a - b);
  const tall = rows + RULES.cloudRows + RULES.gardenRows;
  let best: Grid = { cols, rows, cell: 0, ox: 0, oy: 0 };
  for (let a = 0; a < X.length; a++) {
    for (let b = a + 1; b < X.length; b++) {
      for (let c = 0; c < Y.length; c++) {
        for (let d = c + 1; d < Y.length; d++) {
          const w = X[b] - X[a];
          const h = Y[d] - Y[c];
          const cell = Math.floor(Math.min(RULES.maxCell, w / cols, h / tall));
          if (cell <= best.cell) {
            continue;
          }
          const ox = X[a] + (w - cols * cell) / 2;
          const top = Y[c] + (h - tall * cell) / 2;
          const box = { x: ox, y: top, width: cols * cell, height: tall * cell };
          if (holes.some((hole) => overlaps(box, hole))) {
            continue;
          }
          best = { cols, rows, cell, ox, oy: top + RULES.cloudRows * cell };
        }
      }
    }
  }
  return best;
}

/** A grade da fase: deitada ou em pé, a que der células maiores. */
export function bestGrid(
  level: number,
  tuning: AgeTuning,
  width: number,
  height: number,
  holes: Box[],
): Grid {
  const [c, r] = sizeFor(level, tuning);
  const a = gridFor(c, r, width, height, holes);
  if (c === r) {
    return a;
  }
  const b = gridFor(r, c, width, height, holes);
  return b.cell > a.cell ? b : a;
}

/** Caixa da célula `i` (coordenadas da arena). */
export function cellBox(g: Pick<Game, 'grid'>, i: number): Box {
  const { cols, cell, ox, oy } = g.grid;
  return { x: ox + (i % cols) * cell, y: oy + Math.floor(i / cols) * cell, width: cell, height: cell };
}

/** Célula sob o ponto (arena), ou -1. */
export function cellAt(g: Pick<Game, 'grid'>, x: number, y: number): number {
  const { cols, rows, cell, ox, oy } = g.grid;
  const cx = Math.floor((x - ox) / cell);
  const cy = Math.floor((y - oy) / cell);
  return cx < 0 || cy < 0 || cx >= cols || cy >= rows ? -1 : cy * cols + cx;
}

/** Caixas da nuvem (sobre a saída) e da horta (sob a entrada). */
export function cloudBox(g: Pick<Game, 'grid' | 'src'>): Box {
  const { cell, ox, oy } = g.grid;
  return {
    x: ox + g.src * cell,
    y: oy - RULES.cloudRows * cell,
    width: cell,
    height: RULES.cloudRows * cell,
  };
}
export function gardenBox(g: Pick<Game, 'grid' | 'dst'>): Box {
  const { cols, rows, cell, ox, oy } = g.grid;
  // o canteiro é largo (até três células), centrado na entrada e dentro da grade
  const w = Math.min(cols, 3) * cell;
  const x = Math.max(ox, Math.min(ox + cols * cell - w, ox + (g.dst + 0.5) * cell - w / 2));
  return { x, y: oy + rows * cell, width: w, height: RULES.gardenRows * cell };
}

/**
 * Até onde a água da nuvem chega pelos canos ligados (cada célula com a anterior pelo
 * lado certo). Devolve as células molhadas e, se chegou à horta, o caminho até ela.
 */
export function flood(g: Pick<Game, 'grid' | 'cells' | 'src' | 'dst'>): {
  wet: Set<number>;
  path: number[] | null;
} {
  const { cols, rows } = g.grid;
  const wet = new Set<number>();
  const parent = new Map<number, number>();
  const start = g.src;
  if (!opens(maskOf(g.cells[start].kind, g.cells[start].rot), 0)) {
    return { wet, path: null };
  }
  wet.add(start);
  parent.set(start, -1);
  const queue = [start];
  const goal = (rows - 1) * cols + g.dst;
  let found = false;
  while (queue.length > 0) {
    const i = queue.shift()!;
    const m = maskOf(g.cells[i].kind, g.cells[i].rot);
    if (i === goal && opens(m, 2)) {
      found = true;
    }
    const x = i % cols;
    const y = Math.floor(i / cols);
    for (let d = 0; d < 4; d++) {
      if (!opens(m, d)) {
        continue;
      }
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) {
        continue;
      }
      const j = ny * cols + nx;
      if (wet.has(j) || !opens(maskOf(g.cells[j].kind, g.cells[j].rot), opposite(d))) {
        continue;
      }
      wet.add(j);
      parent.set(j, i);
      queue.push(j);
    }
  }
  if (!found) {
    return { wet, path: null };
  }
  const path: number[] = [];
  for (let i = goal; i !== -1; i = parent.get(i)!) {
    path.unshift(i);
  }
  return { wet, path };
}

export const isSolved = (g: Pick<Game, 'grid' | 'cells' | 'src' | 'dst'>) => flood(g).path !== null;

function shuffle<T>(list: T[], rng: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Caminho sorteado da célula (src, 0) até (dst, rows-1), sem passar duas vezes na mesma
 * célula: busca em profundidade com os vizinhos em ordem aleatória e um teto de tamanho
 * (para não lotar a grade). Sem achar dentro do orçamento, um caminho em L.
 */
export function randomPath(
  cols: number,
  rows: number,
  src: number,
  dst: number,
  rng: () => number,
): number[] {
  const maxLen = Math.max(cols + rows, Math.round(cols * rows * RULES.pathShare));
  const goal = (rows - 1) * cols + dst;
  const seen = new Uint8Array(cols * rows);
  const path: number[] = [];
  let budget = 20000;
  const dfs = (i: number): boolean => {
    if (--budget < 0) {
      return false;
    }
    path.push(i);
    seen[i] = 1;
    if (i === goal) {
      return true;
    }
    const x = i % cols;
    const y = Math.floor(i / cols);
    const left = rows - 1 - y + Math.abs(dst - x);
    if (path.length + left <= maxLen) {
      for (const d of shuffle([0, 1, 2, 3], rng)) {
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx] && dfs(ny * cols + nx)) {
          return true;
        }
      }
    }
    path.pop();
    seen[i] = 0;
    return false;
  };
  if (dfs(src)) {
    return path;
  }
  // em L: desce até a última linha e anda até a entrada
  const l: number[] = [];
  for (let y = 0; y < rows; y++) {
    l.push(y * cols + src);
  }
  for (let x = src; x !== dst; x += Math.sign(dst - x)) {
    l.push((rows - 1) * cols + x + Math.sign(dst - x));
  }
  return l;
}

/** Lado por onde se sai da célula `a` para a vizinha `b`. */
function sideTo(cols: number, a: number, b: number): Dir {
  const dx = (b % cols) - (a % cols);
  const dy = Math.floor(b / cols) - Math.floor(a / cols);
  return (dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0) as Dir;
}

/** Giros (0..3) de uma peça que abrem exatamente os lados `need` (o tê: pelo menos). */
export function rotsFor(kind: Kind, need: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < 4; r++) {
    const m = maskOf(kind, r);
    if (kind === 'tee' ? (m & need) === need : m === need) {
      out.push(r);
    }
  }
  return out;
}

/** Giros no sentido do relógio para ir de `rot` a algum dos giros certos. */
export const turnsTo = (rot: number, targets: number[]) =>
  Math.min(...targets.map((t) => (((t - rot) % 4) + 4) % 4));

/** Monta a fase `level` (1..10) na grade atual. */
export function buildLevel(g: Game, rng: () => number) {
  const { cols, rows } = g.grid;
  g.src = Math.floor(rng() * cols);
  g.dst = Math.floor(rng() * cols);
  const path = randomPath(cols, rows, g.src, g.dst, rng);
  const teeOk = !young(g.tuning) && g.level >= RULES.teeFrom;
  g.cells = Array.from({ length: cols * rows }, () => {
    const kind: Kind =
      teeOk && rng() < RULES.teeChance ? 'tee' : rng() < RULES.fillCurve ? 'curve' : 'straight';
    return { kind, rot: Math.floor(rng() * 4) };
  });
  g.solution = path.map((cell, k) => {
    const entry = k === 0 ? 0 : opposite(sideTo(cols, path[k - 1], cell));
    const exit = k === path.length - 1 ? 2 : sideTo(cols, cell, path[k + 1]);
    const need = bit(entry) | bit(exit);
    const kind: Kind = entry === opposite(exit) ? 'straight' : 'curve';
    g.cells[cell] = { kind, rot: Math.floor(rng() * 4) };
    return { cell, rots: rotsFor(kind, need) };
  });
  // nunca começa pronta: gira uma peça do caminho que esteja certa
  for (let guard = 0; isSolved(g) && guard < 50; guard++) {
    const s = g.solution[Math.floor(rng() * g.solution.length)];
    g.cells[s.cell].rot = (g.cells[s.cell].rot + 1) % 4;
  }
  g.minRotations = g.solution.reduce((n, s) => n + turnsTo(g.cells[s.cell].rot, s.rots), 0);
  g.levelRotations = 0;
  g.idle = 0;
  g.hint = null;
  g.flow = null;
  g.cx = g.src;
  g.cy = 0;
}

export function createGame(width: number, height: number, holes: Box[], tuning: AgeTuning = NO_TUNING): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    holes,
    grid: { cols: 1, rows: 1, cell: 0, ox: 0, oy: 0 },
    cells: [],
    src: 0,
    dst: 0,
    solution: [],
    minRotations: 0,
    levelRotations: 0,
    rotations: 0,
    cx: 0,
    cy: 0,
    level: 1,
    score: 0,
    hints: 0,
    idle: 0,
    hint: null,
    flow: null,
    time: 0,
    clock: 0,
    tuning,
    events: [],
  };
  g.grid = bestGrid(1, tuning, width, height, holes);
  return g;
}

/** A tela mudou: a mesma grade (colunas e linhas), com a célula e o lugar recalculados. */
export function resizeGame(g: Game, width: number, height: number, holes: Box[]) {
  Object.assign(g, { width, height, holes });
  if (g.phase === 'start') {
    g.grid = bestGrid(g.level, g.tuning, width, height, holes);
    return;
  }
  const { cols, rows } = g.grid;
  const a = gridFor(cols, rows, width, height, holes);
  g.grid = a;
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    level: 1,
    score: 0,
    hints: 0,
    rotations: 0,
    time: 0,
    events: [{ kind: 'start' }],
  });
  g.grid = bestGrid(1, g.tuning, g.width, g.height, g.holes);
  buildLevel(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Pontos de uma fase com `used` giros quando bastavam `min`. */
export const levelPoints = (min: number, used: number) =>
  RULES.levelPoints + Math.round(RULES.efficiencyPoints * Math.min(1, min / Math.max(1, used)));

/** Gira a célula `i` 90° no sentido do relógio (tocar, clicar, espaço). Diz se girou. */
export function rotate(g: Game, i: number): boolean {
  if (g.phase !== 'playing' || g.flow || i < 0 || i >= g.cells.length) {
    return false;
  }
  g.cells[i].rot = (g.cells[i].rot + 1) % 4;
  g.cx = i % g.grid.cols;
  g.cy = Math.floor(i / g.grid.cols);
  g.levelRotations += 1;
  g.rotations += 1;
  g.idle = 0;
  if (g.hint && g.hint.cell === i) {
    g.hint = null;
  }
  g.events.push({ kind: 'rotate', cell: i });
  const { path } = flood(g);
  if (path) {
    const points = levelPoints(g.minRotations, g.levelRotations);
    g.score += points;
    g.flow = { path, t: 0, grow: 0 };
    g.hint = null;
    g.events.push({ kind: 'connect', level: g.level, points });
  }
  return true;
}

/** Cursor do teclado (setas): anda uma célula, sem sair da grade. */
export function moveCursor(g: Game, d: Dir) {
  if (g.phase !== 'playing') {
    return;
  }
  g.cx = Math.max(0, Math.min(g.grid.cols - 1, g.cx + DX[d]));
  g.cy = Math.max(0, Math.min(g.grid.rows - 1, g.cy + DY[d]));
}

export const cursorCell = (g: Game) => g.cy * g.grid.cols + g.cx;

/** Primeira célula do caminho sorteado que ainda está girada errado (a dica). */
export function wrongCell(g: Game): number {
  for (const s of g.solution) {
    if (!s.rots.includes(g.cells[s.cell].rot)) {
      return s.cell;
    }
  }
  return -1;
}

function nextLevel(g: Game, rng: () => number) {
  if (g.level >= RULES.levels) {
    g.phase = 'won';
    g.flow = null;
    g.events.push({ kind: 'win' });
    return;
  }
  g.level += 1;
  g.grid = bestGrid(g.level, g.tuning, g.width, g.height, g.holes);
  buildLevel(g, rng);
  g.events.push({ kind: 'levelUp', level: g.level });
}

export function step(g: Game, rawDt: number, rng: () => number = Math.random) {
  const dt = Math.min(rawDt, 0.1);
  g.clock += dt;
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.flow) {
    g.flow.t += dt;
    if (g.flow.t >= RULES.flowTime) {
      g.flow.grow = Math.min(1, g.flow.grow + dt / RULES.growTime);
      if (g.flow.grow >= 1) {
        nextLevel(g, rng);
      }
    }
    return;
  }
  if (g.hint) {
    g.hint.ttl -= dt;
    if (g.hint.ttl <= 0) {
      g.hint = null;
    }
  }
  g.idle += dt;
  if (g.idle >= hintDelay(g.tuning)) {
    g.idle = 0;
    const cell = wrongCell(g);
    if (cell >= 0) {
      g.hint = { cell, ttl: RULES.hintTime };
      g.hints += 1;
      g.events.push({ kind: 'hint', cell });
    }
  }
}
