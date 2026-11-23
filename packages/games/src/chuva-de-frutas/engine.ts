// Motor da Chuva de Frutas: frutas caem das árvores, o Guará pede uma (a figura no balão)
// e a criança arrasta a cesta para pegar só a pedida. TypeScript puro (sem React nem desenho).
//
// Regras: partida de `duration` segundos, sem derrota. As frutas caem devagar no lado livre
// do Guará; a cesta anda no pé da tela (segue o dedo/mouse, ou as setas). Pegar a fruta
// pedida pontua; pegar outra não tira ponto — ela pula para fora da cesta e o Guará balança
// a cabeça. Fruta pedida que cai no chão só se perde. A cada `askEvery` frutas certas o
// Guará pede outra; a cada `levelEvery` sobe o nível: um pouco mais rápido e com mais tipos
// de fruta misturados.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Input = { left: boolean; right: boolean };

/** Tipos de fruta (o desenho escolhe a figura pelo índice). */
export const KINDS = 8;

export const RULES = {
  duration: 75,
  /**
   * Cesta: largura e altura (× `size`), velocidade com as setas e folga do chão. Se o lado
   * livre do Guará for estreito (tela em pé), a cesta anda por cima dele, na largura toda.
   */
  basketWidth: 150,
  basketHeight: 56,
  basketSpeed: 900,
  floor: 18,
  /** Raio das frutas (× `size`). */
  fruitRadius: 30,
  /** Queda em px/s (× `pace`) e quanto cada nível acelera. */
  minFall: 135,
  maxFall: 150,
  levelFall: 0.08,
  /** Segundos entre uma fruta e a seguinte (÷ `pace`), no nível 1. */
  spawnEvery: 1.05,
  /** Chance de a fruta ser a pedida, e o máximo de frutas seguidas sem ela. */
  wantedShare: 0.45,
  maxWithout: 2,
  /** Tipos misturados no nível 1, a mais por nível e o teto. */
  kindsStart: 3,
  kindsPerLevel: 1,
  /** Frutas certas até o Guará pedir outra, e até subir o nível. */
  askEvery: 4,
  levelEvery: 5,
  /** Logo depois de um pedido novo, a fruta do pedido antigo que cai na cesta não conta como engano. */
  askGrace: 1.5,
  points: 10,
  /** Fruta que encosta no Guará escorrega para o lado livre. */
  gap: 10,
  /** Lado livre mais estreito que isto (em cestas) põe a cesta por cima do Guará. */
  narrow: 2.4,
  maxDt: 0.05,
  fxLife: 0.7,
};

export type Fruit = { id: number; kind: number; x: number; y: number; vy: number; r: number; spin: number };
/** Efeitos: a fruta certa entrando na cesta, a errada pulando fora. */
export type Fx = {
  kind: 'in' | 'out';
  fruit: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'ask'; fruit: number }
  | { kind: 'catch'; fruit: number }
  | { kind: 'wrong'; fruit: number }
  | { kind: 'drop'; fruit: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'timeUp' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  /** Faixa livre onde as frutas caem e a cesta anda, e o chão dela (base da cesta). */
  span: { x0: number; x1: number };
  floorY: number;
  fruits: Fruit[];
  basketX: number;
  /** Para onde o dedo mandou a cesta (null: as setas mandam). */
  target: number | null;
  wanted: number;
  /** O pedido anterior e quando mudou. */
  previous: number;
  askedAt: number;
  /** Frutas certas desde o último pedido. */
  sinceAsk: number;
  without: number;
  time: number;
  timeLeft: number;
  spawnIn: number;
  nextId: number;
  score: number;
  level: number;
  caught: number;
  wrong: number;
  dropped: number;
  fx: Fx[];
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const basketWidthOf = (g: Game) => RULES.basketWidth * g.tuning.size;
export const fruitRadiusOf = (g: Game) => RULES.fruitRadius * g.tuning.size;
/** Altura da borda da cesta (onde a fruta entra). */
export const catchY = (g: Game) => g.floorY - RULES.basketHeight;
/** Tipos de fruta misturados no nível atual. */
export const kindsOf = (g: Game) => Math.min(KINDS, RULES.kindsStart + RULES.kindsPerLevel * (g.level - 1));

function measure(g: Game) {
  const herRight = g.her.x + g.her.width / 2 > g.width / 2;
  g.span = herRight
    ? { x0: 0, x1: Math.max(0, g.her.x - RULES.gap) }
    : { x0: Math.min(g.width, g.her.x + g.her.width + RULES.gap), x1: g.width };
  g.floorY = g.height - RULES.floor;
  if (g.span.x1 - g.span.x0 < RULES.narrow * basketWidthOf(g)) {
    g.span = { x0: 0, x1: g.width };
    g.floorY = g.her.y - RULES.gap;
  }
}

function clampBasket(g: Game, x: number): number {
  const half = basketWidthOf(g) / 2;
  return Math.max(g.span.x0 + half, Math.min(g.span.x1 - half, x));
}

export function createGame(width: number, height: number, her: Box, tuning: AgeTuning = NO_TUNING): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    her,
    span: { x0: 0, x1: width },
    floorY: height,
    fruits: [],
    basketX: 0,
    target: null,
    wanted: 0,
    previous: -1,
    askedAt: 0,
    sinceAsk: 0,
    without: 0,
    time: 0,
    timeLeft: RULES.duration,
    spawnIn: 0,
    nextId: 1,
    score: 0,
    level: 1,
    caught: 0,
    wrong: 0,
    dropped: 0,
    fx: [],
    tuning,
    events: [],
  };
  measure(g);
  g.basketX = clampBasket(g, (g.span.x0 + g.span.x1) / 2);
  return g;
}

export function resizeGame(g: Game, width: number, height: number, her: Box) {
  Object.assign(g, { width, height, her });
  measure(g);
  g.basketX = clampBasket(g, g.basketX);
  const r = fruitRadiusOf(g);
  for (const f of g.fruits) {
    f.x = Math.max(g.span.x0 + r, Math.min(g.span.x1 - r, f.x));
  }
}

/** O Guará pede outra fruta (diferente da de agora), entre as do nível. */
function ask(g: Game, rng: () => number) {
  const n = kindsOf(g);
  let next = Math.floor(rng() * n);
  if (next === g.wanted && n > 1) {
    next = (next + 1 + Math.floor(rng() * (n - 1))) % n;
  }
  g.previous = g.wanted;
  g.askedAt = g.time;
  g.wanted = next;
  g.sinceAsk = 0;
  g.events.push({ kind: 'ask', fruit: next });
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    fruits: [],
    target: null,
    wanted: -1,
    sinceAsk: 0,
    without: 0,
    time: 0,
    timeLeft: RULES.duration,
    spawnIn: 0.6,
    score: 0,
    level: 1,
    caught: 0,
    wrong: 0,
    dropped: 0,
    fx: [],
    events: [{ kind: 'start' }],
  });
  measure(g);
  g.basketX = clampBasket(g, (g.span.x0 + g.span.x1) / 2);
  ask(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Dedo ou mouse: a cesta vai para baixo do ponto (null: solta, as setas voltam a mandar). */
export function steer(g: Game, x: number | null) {
  g.target = x === null ? null : clampBasket(g, x);
}

/** Uma fruta parada no ponto (testes). */
export function addFruit(g: Game, kind: number, x: number, y: number, vy = 0): Fruit {
  const f = { id: g.nextId++, kind, x, y, vy, r: fruitRadiusOf(g), spin: 0 };
  g.fruits.push(f);
  return f;
}

function spawn(g: Game, rng: () => number) {
  const r = fruitRadiusOf(g);
  const n = kindsOf(g);
  let kind: number;
  if (g.without >= RULES.maxWithout || rng() < RULES.wantedShare) {
    kind = g.wanted;
  } else {
    kind = Math.floor(rng() * n);
    if (kind === g.wanted) {
      kind = (kind + 1 + Math.floor(rng() * (n - 1))) % n;
    }
  }
  g.without = kind === g.wanted ? 0 : g.without + 1;
  const fall =
    (RULES.minFall + rng() * (RULES.maxFall - RULES.minFall)) *
    g.tuning.pace *
    (1 + RULES.levelFall * (g.level - 1));
  g.fruits.push({
    id: g.nextId++,
    kind,
    x: g.span.x0 + r + rng() * Math.max(0, g.span.x1 - g.span.x0 - 2 * r),
    y: -r,
    vy: fall,
    r,
    spin: rng() * Math.PI * 2,
  });
}

function land(g: Game, f: Fruit, rng: () => number) {
  if (f.kind === g.wanted) {
    g.caught += 1;
    g.sinceAsk += 1;
    g.score += RULES.points;
    g.fx.push({ kind: 'in', fruit: f.kind, x: f.x, y: f.y, vx: 0, vy: 0, ttl: RULES.fxLife });
    g.events.push({ kind: 'catch', fruit: f.kind });
    if (g.caught % RULES.levelEvery === 0) {
      g.level += 1;
      g.events.push({ kind: 'levelUp', level: g.level });
    }
    if (g.sinceAsk >= RULES.askEvery) {
      ask(g, rng);
    }
  } else {
    // pula para fora da cesta, para longe do Guará
    const away = g.span.x0 > 0 ? 1 : -1;
    g.fx.push({ kind: 'out', fruit: f.kind, x: f.x, y: f.y, vx: away * 160, vy: -320, ttl: RULES.fxLife });
    if (f.kind === g.previous && g.time - g.askedAt < RULES.askGrace) {
      return; // ainda era a pedida há pouco: não foi engano
    }
    g.wrong += 1;
    g.events.push({ kind: 'wrong', fruit: f.kind });
  }
}

export function step(g: Game, input: Input, frame: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.timeLeft = Math.max(0, g.timeLeft - dt);

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    g.target = null;
    g.basketX = clampBasket(g, g.basketX + dir * RULES.basketSpeed * dt);
  } else if (g.target !== null) {
    // a cesta corre até o dedo (rápida, mas sem teletransporte)
    const d = g.target - g.basketX;
    const max = RULES.basketSpeed * 1.6 * dt;
    g.basketX = clampBasket(g, g.basketX + Math.max(-max, Math.min(max, d)));
  }

  const top = catchY(g);
  const half = basketWidthOf(g) / 2;
  const kept: Fruit[] = [];
  for (const f of g.fruits) {
    const before = f.y;
    f.y += f.vy * dt;
    f.spin += dt;
    if (before < top && f.y >= top && Math.abs(f.x - g.basketX) <= half + f.r * 0.4) {
      land(g, f, rng);
      continue;
    }
    // passou da cesta: cai no capim (some no chão dela)
    if (f.y + f.r > g.floorY + RULES.gap / 2) {
      if (f.kind === g.wanted) {
        g.dropped += 1;
        g.events.push({ kind: 'drop', fruit: f.kind });
      }
      continue;
    }
    kept.push(f);
  }
  g.fruits = kept;

  for (const e of g.fx) {
    e.ttl -= dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vy += 900 * dt;
  }
  g.fx = g.fx.filter((e) => e.ttl > 0);

  if (g.timeLeft <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'timeUp' });
    return;
  }
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    g.spawnIn = RULES.spawnEvery / g.tuning.pace / (1 + RULES.levelFall * (g.level - 1));
    spawn(g, rng);
  }
}
