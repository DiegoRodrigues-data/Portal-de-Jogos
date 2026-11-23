// Motor da Serpente Orbital: a cobrinha em grade sobre a área de trabalho inteira, sem
// paredes (quem sai por uma borda volta pela oposta). TypeScript puro, testado com
// node --test.
//
// Regras: a serpente anda sempre, célula a célula, e aceita até duas viradas na fila.
// O corpo dela e o placar ocupam células bloqueadas; bater neles ou em si mesma encerra.
// Comida cresce 1 e dá pontos; de vez em quando há uma dourada, que some em poucos
// segundos e vale mais. A cada `foodsPerLevel` comidas sobe de nível e acelera, até o teto.
// Se a serpente ocupar todas as células livres, a tela encheu: vitória.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Dir = 'up' | 'down' | 'left' | 'right';
export type CrashReason = 'self' | 'her' | 'hud';

/** Conteúdo fixo de uma célula. */
export const FREE = 0;
export const HER = 1;
export const HUD = 2;

export const RULES = {
  /** Lado aproximado da célula; o exato divide a tela sem sobra (a volta orbital é na borda real). */
  cell: 26,
  minGrid: 8,
  startLength: 5,
  /** Segundos parada ao começar, para achar a cabeça na tela cheia. */
  startDelay: 1,
  /** Células livres, em linha reta e sem cruzar a borda, à frente da cabeça ao nascer. */
  startAhead: 16,
  /** Distância mínima dela ao nascer, em células. */
  startFromHer: 12,
  /** Células por segundo: começa em `baseRate`, sobe por nível e para em `maxRate`. */
  baseRate: 8,
  ratePerLevel: 0.7,
  maxRate: 14,
  foodsPerLevel: 5,
  /** Viradas guardadas na fila, para curvas rápidas. */
  queue: 2,
  /** Caminho (em células) entre a cabeça e a comida nova: nem colada, nem do outro lado do mundo. */
  foodMin: 6,
  foodMax: 32,
  foodPoints: 10,
  foodGrow: 1,
  /** A dourada aparece a cada tantas comidas comuns, sorteado neste intervalo. */
  goldenMinGap: 4,
  goldenMaxGap: 7,
  goldenLife: 7,
  /** Fração da vida da dourada que basta para alcançá-la, na velocidade do momento. */
  goldenReach: 0.6,
  goldenMultiplier: 5,
  goldenGrow: 1,
  /** Comidas seguidas, cada uma até `comboWindow` s depois da outra; o combo vale a partir de `comboMin`. */
  comboWindow: 3.2,
  comboMin: 3,
  comboBonus: 5,
  comboBonusMax: 50,
  /** Prêmio por encher a tela. */
  fullBonus: 1000,
  /** Uma fresta de até tantas células entre um obstáculo e a borda vira parte dele (não dá para virar lá dentro). */
  edgeSnap: 2,
  /** Segundos entre a batida e o fim: ela reage e dá para ver onde foi. */
  deathTime: 0.7,
  popLife: 0.7,
  /** Maior passo de tempo de um quadro. */
  maxDt: 0.1,
};

export const DIRS: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const ALL_DIRS = Object.keys(DIRS) as Dir[];

export type Golden = { cell: number; ttl: number };
/** Efeito de quando comeu (só desenho). */
export type Pop = { cell: number; points: number; golden: boolean; ttl: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'food'; cell: number; points: number }
  | { kind: 'golden'; cell: number; points: number }
  | { kind: 'combo'; streak: number }
  | { kind: 'goldenGone' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'crash'; reason: CrashReason }
  | { kind: 'struck' }
  | { kind: 'over' }
  | { kind: 'win' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** O corpo dela e o retângulo do placar, em coordenadas da arena. */
  her: Box;
  hud: Box;
  cols: number;
  rows: number;
  /** Tamanho exato da célula em pixels. */
  cw: number;
  ch: number;
  /** FREE, HER ou HUD, por linha. */
  blocked: Uint8Array;
  /** Quantas células não são bloqueadas. */
  freeTotal: number;
  /** A serpente, da cabeça ao rabo (índices de célula). */
  body: number[];
  /** 1 onde há corpo da serpente, para consulta rápida. */
  occupied: Uint8Array;
  dir: Dir;
  queue: Dir[];
  grow: number;
  /** Fração da próxima célula já andada. */
  progress: number;
  delay: number;
  /** A célula que o rabo acabou de deixar (-1 se não andou), para o desenho deslizar. */
  vacated: number;
  food: number | null;
  golden: Golden | null;
  /** Comidas comuns até a próxima dourada. */
  foodsToGolden: number;
  eaten: number;
  level: number;
  score: number;
  streak: number;
  lastEat: number;
  time: number;
  /** Bateu: a fase continua 'playing' durante `dying`, depois vai a 'over'. */
  crash: CrashReason | null;
  dying: number;
  won: boolean;
  pops: Pop[];
  /** Ajuste pela idade de quem joga (shared/age): para os menores a serpente anda mais devagar. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const cellX = (g: Game, cell: number) => cell % g.cols;
export const cellY = (g: Game, cell: number) => Math.floor(cell / g.cols);
export const idx = (g: Game, cx: number, cy: number) => cy * g.cols + cx;

/** A célula vizinha, dando a volta nas bordas. */
export function neighbor(g: Game, cell: number, dir: Dir): number {
  const [dx, dy] = DIRS[dir];
  return idx(g, (cellX(g, cell) + dx + g.cols) % g.cols, (cellY(g, cell) + dy + g.rows) % g.rows);
}

/** Células por segundo no nível atual (× `tuning.pace`: mais devagar para os menores). */
export function rate(g: Game): number {
  return Math.min(RULES.maxRate, RULES.baseRate + (g.level - 1) * RULES.ratePerLevel) * g.tuning.pace;
}

/** Passos até cada célula, sem atravessar bloqueio nem corpo; -1 onde não chega. O rabo que vai andar não atrapalha. */
export function distancesFrom(g: Game, start: number): Int16Array {
  const dist = new Int16Array(g.blocked.length).fill(-1);
  const tail = g.grow === 0 ? g.body[g.body.length - 1] : -1;
  dist[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    for (const d of ALL_DIRS) {
      const n = neighbor(g, i, d);
      if (dist[n] < 0 && g.blocked[n] === FREE && (!g.occupied[n] || n === tail)) {
        dist[n] = dist[i] + 1;
        queue.push(n);
      }
    }
  }
  return dist;
}

/** Retângulo de células, inclusivo. */
type CellRect = { c0: number; c1: number; r0: number; r1: number };

/** Marca as células sob `box`; o que sobra de fresta até a borda entra junto. Devolve as células marcadas. */
function markBox(g: Game, box: Box, kind: number): CellRect | null {
  const TOLERANCE = 1; // encostar um pixel não bloqueia a célula
  let c0 = Math.max(0, Math.floor((box.x + TOLERANCE) / g.cw));
  let c1 = Math.min(g.cols - 1, Math.ceil((box.x + box.width - TOLERANCE) / g.cw) - 1);
  let r0 = Math.max(0, Math.floor((box.y + TOLERANCE) / g.ch));
  let r1 = Math.min(g.rows - 1, Math.ceil((box.y + box.height - TOLERANCE) / g.ch) - 1);
  if (c0 > c1 || r0 > r1) {
    return null;
  }
  if (c0 <= RULES.edgeSnap) c0 = 0;
  if (r0 <= RULES.edgeSnap) r0 = 0;
  if (g.cols - 1 - c1 <= RULES.edgeSnap) c1 = g.cols - 1;
  if (g.rows - 1 - r1 <= RULES.edgeSnap) r1 = g.rows - 1;
  fillRect(g, { c0, c1, r0, r1 }, kind);
  return { c0, c1, r0, r1 };
}

function fillRect(g: Game, r: CellRect, kind: number) {
  for (let cy = r.r0; cy <= r.r1; cy++) {
    for (let cx = r.c0; cx <= r.c1; cx++) {
      g.blocked[idx(g, cx, cy)] = kind;
    }
  }
}

/**
 * Becos sem saída: a faixa entre um obstáculo e a borda, na altura (ou largura) dele, que
 * só se abre por um lado (os outros três dão no obstáculo ou, dando a volta, em outro).
 * Em pé (18 colunas no celular) o placar e o corpo dela formam becos assim; a serpente
 * longa entra atrás da comida e não tem como voltar. Eles viram parte do obstáculo.
 */
function sealAlleys(g: Game, marked: { rect: CellRect; kind: number }[]) {
  const wrapX = (cx: number) => (cx + g.cols) % g.cols;
  const wrapY = (cy: number) => (cy + g.rows) % g.rows;
  const blockedAt = (cx: number, cy: number) => g.blocked[idx(g, wrapX(cx), wrapY(cy))] !== FREE;
  const allFree = (r: CellRect) => {
    for (let cy = r.r0; cy <= r.r1; cy++) {
      for (let cx = r.c0; cx <= r.c1; cx++) {
        if (g.blocked[idx(g, cx, cy)] !== FREE) {
          return false;
        }
      }
    }
    return true;
  };
  const closedSides = (r: CellRect) => {
    let closed = 0;
    const column = (cx: number) => {
      for (let cy = r.r0; cy <= r.r1; cy++) if (!blockedAt(cx, cy)) return false;
      return true;
    };
    const row = (cy: number) => {
      for (let cx = r.c0; cx <= r.c1; cx++) if (!blockedAt(cx, cy)) return false;
      return true;
    };
    if (column(r.c0 - 1)) closed++;
    if (column(r.c1 + 1)) closed++;
    if (row(r.r0 - 1)) closed++;
    if (row(r.r1 + 1)) closed++;
    return closed;
  };
  for (const { rect: b, kind } of marked) {
    const strips: CellRect[] = [
      { c0: 0, c1: b.c0 - 1, r0: b.r0, r1: b.r1 },
      { c0: b.c1 + 1, c1: g.cols - 1, r0: b.r0, r1: b.r1 },
      { c0: b.c0, c1: b.c1, r0: 0, r1: b.r0 - 1 },
      { c0: b.c0, c1: b.c1, r0: b.r1 + 1, r1: g.rows - 1 },
    ];
    for (const s of strips) {
      if (s.c0 <= s.c1 && s.r0 <= s.r1 && allFree(s) && closedSides(s) >= 3) {
        fillRect(g, s, kind);
      }
    }
  }
}

/** Fica só a maior região livre: nada de bolsão fechado onde a comida não chegaria. */
function sealPockets(g: Game) {
  const seen = new Uint8Array(g.blocked.length);
  let best: number[] = [];
  for (let start = 0; start < g.blocked.length; start++) {
    if (seen[start] || g.blocked[start] !== FREE) {
      continue;
    }
    seen[start] = 1;
    const region = [start];
    for (let head = 0; head < region.length; head++) {
      for (const d of ALL_DIRS) {
        const n = neighbor(g, region[head], d);
        if (!seen[n] && g.blocked[n] === FREE) {
          seen[n] = 1;
          region.push(n);
        }
      }
    }
    if (region.length > best.length) {
      best = region;
    }
  }
  const keep = new Uint8Array(g.blocked.length);
  for (const i of best) {
    keep[i] = 1;
  }
  for (let i = 0; i < g.blocked.length; i++) {
    if (g.blocked[i] === FREE && !keep[i]) {
      g.blocked[i] = HER;
    }
  }
}

function buildGrid(g: Game) {
  g.cols = Math.max(RULES.minGrid, Math.round(g.width / RULES.cell));
  g.rows = Math.max(RULES.minGrid, Math.round(g.height / RULES.cell));
  g.cw = g.width / g.cols;
  g.ch = g.height / g.rows;
  g.blocked = new Uint8Array(g.cols * g.rows);
  g.occupied = new Uint8Array(g.cols * g.rows);
  const marked = [
    { rect: markBox(g, g.her, HER), kind: HER },
    { rect: markBox(g, g.hud, HUD), kind: HUD },
  ].filter((m): m is { rect: CellRect; kind: number } => m.rect !== null);
  sealAlleys(g, marked);
  sealPockets(g);
}

const countFree = (g: Game) => g.blocked.reduce((n, kind) => n + (kind === FREE ? 1 : 0), 0);

/** O melhor lugar para nascer: longe dela, com espaço à frente, e de preferência numa linha toda livre. */
function findStart(g: Game): { head: number; dir: Dir } | null {
  const left = g.her.x;
  const right = g.width - (g.her.x + g.her.width);
  const away: Dir = left >= right ? 'left' : 'right';
  const anchorX = (left >= right ? left / 2 : g.her.x + g.her.width + right / 2) / g.cw;
  const anchorY = g.rows / 2;
  const herCx = (g.her.x + g.her.width / 2) / g.cw;
  const herCy = (g.her.y + g.her.height / 2) / g.ch;
  const herGap = Math.max(g.her.width / g.cw, g.her.height / g.ch) / 2;
  const isFree = (cx: number, cy: number) =>
    cx >= 0 && cy >= 0 && cx < g.cols && cy < g.rows && g.blocked[idx(g, cx, cy)] === FREE;
  const clearLane = (d: Dir, fixed: number) => {
    const size = d === 'left' || d === 'right' ? g.cols : g.rows;
    for (let k = 0; k < size; k++) {
      if (!(d === 'left' || d === 'right' ? isFree(k, fixed) : isFree(fixed, k))) {
        return false;
      }
    }
    return true;
  };
  const lanes: Record<'row' | 'col', boolean[]> = {
    row: Array.from({ length: g.rows }, (_, cy) => clearLane('left', cy)),
    col: Array.from({ length: g.cols }, (_, cx) => clearLane('up', cx)),
  };
  let best: { head: number; dir: Dir } | null = null;
  let bestScore = -Infinity;
  for (let cy = 0; cy < g.rows; cy++) {
    for (let cx = 0; cx < g.cols; cx++) {
      if (!isFree(cx, cy)) {
        continue;
      }
      for (const dir of ALL_DIRS) {
        const [dx, dy] = DIRS[dir];
        let fits = true;
        for (let k = 1; k < RULES.startLength && fits; k++) {
          fits = isFree(cx - dx * k, cy - dy * k);
        }
        if (!fits) {
          continue;
        }
        let ahead = 0;
        while (ahead < RULES.startAhead && isFree(cx + dx * (ahead + 1), cy + dy * (ahead + 1))) {
          ahead++;
        }
        const lane = dx !== 0 ? lanes.row[cy] : lanes.col[cx];
        const fromHer = Math.hypot(cx - herCx, cy - herCy) - herGap;
        const score =
          (lane ? 5000 : 0) +
          (fromHer >= RULES.startFromHer ? 2000 : 0) +
          ahead * 100 +
          (dir === away ? 3 : 0) -
          Math.hypot(cx - anchorX, cy - anchorY);
        if (score > bestScore) {
          bestScore = score;
          best = { head: idx(g, cx, cy), dir };
        }
      }
    }
  }
  return best;
}

function placeSnake(g: Game) {
  let start = findStart(g);
  if (!start) {
    // janela ainda minúscula, toda coberta por ela: joga-se sem obstáculos até crescer
    g.blocked.fill(FREE);
    start = findStart(g)!;
  }
  g.freeTotal = countFree(g);
  g.dir = start.dir;
  const [dx, dy] = DIRS[start.dir];
  g.body = [];
  g.occupied.fill(0);
  const hx = cellX(g, start.head);
  const hy = cellY(g, start.head);
  for (let k = 0; k < RULES.startLength; k++) {
    const cell = idx(g, hx - dx * k, hy - dy * k);
    g.body.push(cell);
    g.occupied[cell] = 1;
  }
}

function resetField(g: Game) {
  buildGrid(g);
  placeSnake(g);
  g.queue = [];
  g.grow = 0;
  g.progress = 0;
  g.vacated = -1;
  g.food = null;
  g.golden = null;
  g.pops = [];
}

/** Os botões de toque da Serpente (a cruz direcional embaixo à esquerda), para `touchZones`. */
export const TOUCH_CORNERS = { left: 'dpad', right: 0 } as const;

/**
 * Altura do mundo no toque: ele termina acima da faixa dos botões (senão a cobrinha e a
 * comida passariam embaixo deles), até 55% da arena. `strip` é a altura da faixa em
 * pixels do jogo (`touchZones(...).strip`: os botões não encolhem com a escala).
 */
export function aboveButtons(height: number, strip: number): number {
  return Math.max(height * 0.55, height - strip);
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    her,
    hud,
    cols: 0,
    rows: 0,
    cw: RULES.cell,
    ch: RULES.cell,
    blocked: new Uint8Array(0),
    freeTotal: 0,
    body: [],
    occupied: new Uint8Array(0),
    dir: 'left',
    queue: [],
    grow: 0,
    progress: 0,
    delay: 0,
    vacated: -1,
    food: null,
    golden: null,
    foodsToGolden: 0,
    eaten: 0,
    level: 1,
    score: 0,
    streak: 0,
    lastEat: -Infinity,
    time: 0,
    crash: null,
    dying: 0,
    won: false,
    pops: [],
    tuning,
    events: [],
  };
  resetField(g);
  return g;
}

/** A janela cresce depois de o jogo montar. Só refaz a grade fora da partida; uma partida nova usa o tamanho novo. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  g.width = width;
  g.height = height;
  g.her = her;
  g.hud = hud;
  if (g.phase === 'start') {
    resetField(g);
  }
}

function goldenGap(rng: () => number) {
  return RULES.goldenMinGap + Math.floor(rng() * (RULES.goldenMaxGap - RULES.goldenMinGap + 1));
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    eaten: 0,
    level: 1,
    score: 0,
    streak: 0,
    lastEat: -Infinity,
    time: 0,
    crash: null,
    dying: 0,
    won: false,
    delay: RULES.startDelay,
    foodsToGolden: goldenGap(rng),
    events: [{ kind: 'start' }],
  });
  resetField(g);
  spawnFood(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/**
 * Pede uma virada. Vale em relação à última da fila (ou à direção atual): nem a mesma
 * direção, nem meia-volta direta, e no máximo `RULES.queue` guardadas.
 */
export function turn(g: Game, dir: Dir): boolean {
  if (g.phase !== 'playing' || g.crash) {
    return false;
  }
  const last = g.queue[g.queue.length - 1] ?? g.dir;
  if (dir === last || dir === OPPOSITE[last] || g.queue.length >= RULES.queue) {
    return false;
  }
  g.queue.push(dir);
  return true;
}

/** Células livres de tudo, separadas pelo que a cabeça alcança. */
function candidates(g: Game, min: number, max: number) {
  const dist = distancesFrom(g, g.body[0]);
  const near: number[] = [];
  const reachable: number[] = [];
  const loose: number[] = [];
  for (let i = 0; i < g.blocked.length; i++) {
    if (g.blocked[i] !== FREE || g.occupied[i] || i === g.food || i === g.golden?.cell) {
      continue;
    }
    if (dist[i] > 0) {
      reachable.push(i);
      if (dist[i] >= min && dist[i] <= max) {
        near.push(i);
      }
    } else {
      loose.push(i);
    }
  }
  return { near, reachable, loose };
}

/** Comida nova: a uma distância boa; se não houver, em qualquer lugar que a cabeça alcance. */
function spawnFood(g: Game, rng: () => number) {
  const { near, reachable, loose } = candidates(g, RULES.foodMin, RULES.foodMax);
  // `loose`: tudo livre está fechado pelo próprio corpo; abre quando a serpente andar
  const pool = near.length > 0 ? near : reachable.length > 0 ? reachable : loose;
  g.food = pool.length > 0 ? pool[Math.floor(rng() * pool.length)] : null;
}

/** A dourada só aparece onde dá tempo de chegar. */
function spawnGolden(g: Game, rng: () => number) {
  const max = Math.min(RULES.foodMax, Math.floor(rate(g) * RULES.goldenLife * RULES.goldenReach));
  const { near } = candidates(g, RULES.foodMin, max);
  if (near.length > 0) {
    g.golden = { cell: near[Math.floor(rng() * near.length)], ttl: RULES.goldenLife };
  }
}

function eat(g: Game, cell: number, golden: boolean) {
  g.eaten += 1;
  g.streak = g.time - g.lastEat <= RULES.comboWindow ? g.streak + 1 : 1;
  g.lastEat = g.time;
  const value = RULES.foodPoints * g.level * (golden ? RULES.goldenMultiplier : 1);
  const combo = g.streak >= RULES.comboMin;
  const bonus = combo ? Math.min(RULES.comboBonusMax, RULES.comboBonus * (g.streak - RULES.comboMin + 1)) : 0;
  g.score += value + bonus;
  g.grow += golden ? RULES.goldenGrow : RULES.foodGrow;
  g.pops.push({ cell, points: value + bonus, golden, ttl: RULES.popLife });
  g.events.push(
    golden ? { kind: 'golden', cell, points: value + bonus } : { kind: 'food', cell, points: value + bonus },
  );
  // o bônus vale em toda comida da sequência; o evento só a cada `comboMin`, para ela não repetir a mesma festa
  if (combo && g.streak % RULES.comboMin === 0) {
    g.events.push({ kind: 'combo', streak: g.streak });
  }
  const level = 1 + Math.floor(g.eaten / RULES.foodsPerLevel);
  if (level > g.level) {
    g.level = level;
    g.events.push({ kind: 'levelUp', level });
  }
}

function crash(g: Game, reason: CrashReason) {
  g.crash = reason;
  g.dying = RULES.deathTime;
  g.queue = [];
  g.golden = null;
  g.events.push({ kind: 'crash', reason });
  if (reason === 'her') {
    g.events.push({ kind: 'struck' });
  }
}

/** Anda uma célula. */
function advance(g: Game, rng: () => number) {
  g.dir = g.queue.shift() ?? g.dir;
  const next = neighbor(g, g.body[0], g.dir);
  const kind = g.blocked[next];
  if (kind !== FREE) {
    crash(g, kind === HER ? 'her' : 'hud');
    return;
  }
  const tail = g.body[g.body.length - 1];
  if (g.occupied[next] && !(next === tail && g.grow === 0)) {
    crash(g, 'self');
    return;
  }
  const ateFood = next === g.food;
  const ateGolden = next === g.golden?.cell;
  if (ateFood) {
    g.food = null;
    eat(g, next, false);
    g.foodsToGolden -= 1;
  } else if (ateGolden) {
    g.golden = null;
    eat(g, next, true);
  }
  if (g.grow > 0) {
    g.grow -= 1;
    g.vacated = -1;
  } else {
    g.body.pop();
    g.occupied[tail] = 0;
    g.vacated = tail;
  }
  g.body.unshift(next);
  g.occupied[next] = 1;
  if (g.body.length >= g.freeTotal) {
    g.food = null;
    g.score += RULES.fullBonus;
    g.won = true;
    g.phase = 'over';
    g.events.push({ kind: 'win' });
    return;
  }
  if (g.food === null) {
    spawnFood(g, rng);
  }
  if (ateFood && g.foodsToGolden <= 0 && !g.golden) {
    spawnGolden(g, rng);
    g.foodsToGolden = goldenGap(rng);
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  dt = Math.min(dt, RULES.maxDt);
  g.time += dt;
  for (const p of g.pops) {
    p.ttl -= dt;
  }
  g.pops = g.pops.filter((p) => p.ttl > 0);
  if (g.crash) {
    g.dying -= dt;
    if (g.dying <= 0) {
      g.phase = 'over';
      g.events.push({ kind: 'over' });
    }
    return;
  }
  if (g.delay > 0) {
    g.delay -= dt;
    if (g.delay > 0) {
      return;
    }
    g.delay = 0;
    g.progress = 0;
    advance(g, rng);
  }
  if (g.golden) {
    g.golden.ttl -= dt;
    if (g.golden.ttl <= 0) {
      g.golden = null;
      g.events.push({ kind: 'goldenGone' });
    }
  }
  g.progress += rate(g) * dt;
  while (g.progress >= 1 && g.phase === 'playing' && !g.crash) {
    g.progress -= 1;
    advance(g, rng);
  }
}
