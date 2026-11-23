// Motor do Balão Flutuante: o Guará voa num balão de ar quente sobre o Cerrado, que passa
// da direita para a esquerda. Segurar aquece o ar e o balão sobe acelerando aos poucos;
// soltar, ele esfria e desce. O movimento tem inércia (acelera, freia, tem velocidade
// máxima): é controle fino, não "bater asas". Galhos descem do alto e árvores sobem do
// chão, deixando um vão; sementes no caminho valem um coração a cada tantas. Bater num
// galho custa um coração (e pisca invencível um tempo). A métrica é a distância, em metros.
//
// Justiça: cada vão novo fica no máximo à distância que o balão consegue andar (com a
// física de verdade, descontado um tempo de reação) no tempo livre entre um obstáculo e o
// outro, calculado com a velocidade do nível seguinte (a rolagem só acelera).
// TypeScript puro e determinístico: relógio por `dt`, aleatoriedade por `rng`.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export const RULES = {
  lives: 3,
  maxLives: 3,
  /** Maior passo de tempo. */
  maxDt: 0.05,

  // balão: o envelope é um círculo de raio `radius`; o cesto fica `basketDrop` abaixo do círculo
  radius: 34,
  basketDrop: 38,
  basketHalf: 15,
  /** Distância do balão até o placar (à esquerda dele). */
  hudGap: 40,

  // física vertical (px/s², 1/s, px/s)
  lift: 600,
  sink: 480,
  drag: 2,
  maxSpeed: 300,

  // céu e chão (o balão encosta e para, sem dano)
  ceiling: 8,
  groundFromBottom: 34,

  // rolagem
  speedStart: 170,
  speedPerLevel: 16,
  speedMax: 370,
  /** Metros por nível, e pixels por metro. */
  metersPerLevel: 150,
  pxPerMeter: 20,

  // obstáculos
  obstacleWidth: 72,
  /** Largura do tronco/galho (a parte estreita) e altura da copa/folhagem (a parte larga). */
  trunkWidth: 26,
  crownHeight: 40,
  /** Vão: tantas vezes a altura do balão (× `tuning.size`), encolhendo por nível até o mínimo. */
  gapStart: 2.15,
  gapPerLevel: 0.05,
  gapMin: 1.5,
  /** Segundos entre um obstáculo e o próximo, encolhendo por nível, com variação. */
  spacingStart: 2.1,
  spacingPerLevel: 0.06,
  spacingMin: 1.3,
  spacingJitter: 0.15,
  /** Primeiro obstáculo: tantos segundos depois da largada. */
  firstAfter: 2.2,
  /** Folga das caixas de colisão para dentro do desenho (a favor de quem joga). */
  hitPad: 4,

  // passagem garantida
  /** Tempo de reação descontado (× `tuning.time`). */
  reaction: 0.3,
  /** Fração do alcance físico que os vãos usam. */
  reachSafety: 0.75,

  // sementes
  seedRadius: 11,
  /** Chance de uma semente no meio do caminho entre dois vãos. */
  seedChance: 0.7,
  /** Sementes para ganhar um coração. */
  seedsPerHeart: 15,

  /** Invencível depois de bater. */
  hurtTime: 1.5,

  // efeitos
  sparkLife: 0.5,
  popLife: 0.8,
};

/** Caixa de colisão, em coordenadas do obstáculo (x relativo à borda esquerda). */
export type Part = { dx: number; y: number; width: number; height: number };

export type Obstacle = {
  id: number;
  /** Borda esquerda na tela. */
  x: number;
  width: number;
  gapTop: number;
  gapBottom: number;
  /** Galho de cima e árvore de baixo (vazios quando o vão encosta no céu ou no chão). */
  parts: Part[];
  /** Enfeite: o formato torto de cada um. */
  look: number;
  passed: boolean;
};

export type Seed = { id: number; x: number; y: number };
export type Spark = { x: number; y: number; vx: number; vy: number; ttl: number; life: number };
export type Pop = { x: number; y: number; ttl: number; heart: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'seed'; seeds: number }
  | { kind: 'heal' }
  | { kind: 'bump' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Input = { up: boolean };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  hud: Box;
  /** Coluna do balão e limites do centro do envelope. */
  balloonX: number;
  minY: number;
  maxY: number;
  groundY: number;
  /** Onde os obstáculos nascem (fora da tela, à direita: saem de trás do mascote). */
  spawnX: number;

  y: number;
  vy: number;
  /** Aquecendo (para o desenho do fogo). */
  heating: boolean;

  obstacles: Obstacle[];
  seeds: Seed[];
  nextId: number;
  /** Pixels até o próximo obstáculo nascer, a distância dele ao anterior e o centro do último vão. */
  untilNext: number;
  spacing: number;
  lastCenter: number;

  traveled: number;
  level: number;
  lives: number;
  seedsCaught: number;
  bumps: number;
  passedCount: number;
  hurt: number;
  time: number;

  sparks: Spark[];
  pops: Pop[];
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Altura do balão inteiro (do alto do envelope ao fundo do cesto). */
export const balloonHeight = () => 2 * RULES.radius + RULES.basketDrop;

/** Velocidade de rolagem no nível (× `tuning.pace`). */
export const speedFor = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.min(RULES.speedMax, RULES.speedStart + RULES.speedPerLevel * (level - 1)) * tuning.pace;

/** Altura do vão no nível. */
export const gapFor = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.gapMin, RULES.gapStart - RULES.gapPerLevel * (level - 1)) * balloonHeight() * tuning.size;

/** Segundos médios entre dois obstáculos no nível. */
export const spacingFor = (level: number) =>
  Math.max(RULES.spacingMin, RULES.spacingStart - RULES.spacingPerLevel * (level - 1));

/** Nível em que a rolagem para de acelerar. */
export function capLevel(): number {
  let level = 1;
  while (speedFor(level) < RULES.speedMax || gapFor(level) > RULES.gapMin * balloonHeight() + 1e-9) {
    level++;
  }
  return level;
}

export const meters = (g: Game) => Math.floor(g.traveled / RULES.pxPerMeter);

/**
 * Quanto o balão anda numa direção em `t` segundos partindo parado, com a física real
 * (a aceleração mais fraca das duas, a de descer).
 */
export function reachIn(t: number): number {
  if (t <= 0) {
    return 0;
  }
  const h = 1 / 240;
  const a = Math.min(RULES.lift, RULES.sink);
  let v = 0;
  let d = 0;
  for (let s = 0; s < t; s += h) {
    v += (a - v * RULES.drag) * h;
    v = Math.min(RULES.maxSpeed, v);
    d += v * h;
  }
  return d;
}

/** Um passo da física vertical: segurar sobe (y diminui), soltar desce; arrasto e limite. */
export function moveBalloon(g: Game, up: boolean, dt: number) {
  const a = up ? -RULES.lift : RULES.sink;
  g.vy += (a - g.vy * RULES.drag) * dt;
  g.vy = Math.max(-RULES.maxSpeed, Math.min(RULES.maxSpeed, g.vy));
  g.y += g.vy * dt;
  if (g.y < g.minY) {
    g.y = g.minY;
    g.vy = Math.max(0, g.vy);
  }
  if (g.y > g.maxY) {
    g.y = g.maxY;
    g.vy = Math.min(0, g.vy);
  }
  g.heating = up;
}

/** Caixas de colisão do balão: o envelope (quadrado dentro do círculo, generoso) e o cesto. */
export function balloonBoxes(g: Game): Box[] {
  const r = RULES.radius * 0.82;
  const b = RULES.basketHalf;
  return [
    { x: g.balloonX - r, y: g.y - r, width: 2 * r, height: 2 * r },
    { x: g.balloonX - b, y: g.y + RULES.basketDrop + RULES.radius - 24, width: 2 * b, height: 24 },
  ];
}

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Caixas de colisão de um obstáculo na tela (já com a folga). */
export function obstacleBoxes(o: Obstacle): Box[] {
  const p = RULES.hitPad;
  return o.parts.map((part) => ({
    x: o.x + part.dx + p,
    y: part.y + p,
    width: Math.max(0, part.width - 2 * p),
    height: Math.max(0, part.height - 2 * p),
  }));
}

function layoutField(g: Game) {
  const herRight = g.her.x + g.her.width / 2 > g.width / 2;
  g.groundY = g.height - RULES.groundFromBottom;
  g.minY = RULES.ceiling + RULES.radius;
  g.maxY = g.groundY - RULES.radius - RULES.basketDrop;
  // ao lado do placar, do lado oposto ao mascote
  g.balloonX = herRight
    ? g.hud.x + g.hud.width + RULES.hudGap + RULES.radius
    : g.her.x + g.her.width + RULES.hudGap + RULES.radius;
  g.spawnX = g.width + 20;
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
    balloonX: 0,
    minY: 0,
    maxY: 0,
    groundY: 0,
    spawnX: 0,
    y: 0,
    vy: 0,
    heating: false,
    obstacles: [],
    seeds: [],
    nextId: 1,
    untilNext: 0,
    spacing: 0,
    lastCenter: 0,
    traveled: 0,
    level: 1,
    lives: RULES.lives,
    seedsCaught: 0,
    bumps: 0,
    passedCount: 0,
    hurt: 0,
    time: 0,
    sparks: [],
    pops: [],
    tuning,
    events: [],
  };
  layoutField(g);
  g.y = (g.minY + g.maxY) / 2;
  return g;
}

/** A tela mudou de tamanho: refaz a geometria e traz o balão para dentro. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  Object.assign(g, { width, height, her, hud });
  layoutField(g);
  g.y = g.phase === 'start' ? (g.minY + g.maxY) / 2 : Math.max(g.minY, Math.min(g.maxY, g.y));
}

export function startMatch(g: Game) {
  Object.assign(g, {
    phase: 'playing',
    vy: 0,
    heating: false,
    obstacles: [],
    seeds: [],
    nextId: 1,
    traveled: 0,
    level: 1,
    lives: RULES.lives,
    seedsCaught: 0,
    bumps: 0,
    passedCount: 0,
    hurt: 0,
    time: 0,
    sparks: [],
    pops: [],
    events: [{ kind: 'start' }],
  });
  layoutField(g);
  g.y = (g.minY + g.maxY) / 2;
  g.lastCenter = (RULES.ceiling + g.groundY) / 2;
  // o primeiro obstáculo chega ao balão `firstAfter` segundos depois da largada
  g.untilNext = Math.max(0, speedFor(1, g.tuning) * RULES.firstAfter - (g.spawnX - g.balloonX));
  // o balão parte do meio: o primeiro vão fica ao alcance dele no tempo até chegar
  g.spacing = speedFor(1, g.tuning) * RULES.firstAfter;
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Maior mudança do centro do vão para obstáculos a `spacing` px um do outro. */
export function maxShift(g: Game, spacing: number): number {
  const speed = speedFor(g.level + 1, g.tuning);
  const free = (spacing - RULES.obstacleWidth - 2 * RULES.radius) / speed;
  return RULES.reachSafety * reachIn(free - RULES.reaction * g.tuning.time);
}

/** Onde o centro do envelope fica com o balão inteiro no meio do vão. */
export const aimY = (o: Pick<Obstacle, 'gapTop' | 'gapBottom'>) =>
  (o.gapTop + o.gapBottom) / 2 - RULES.basketDrop / 2;

/** Faixa em que o centro do vão pode ficar (o vão inteiro entre o céu e o chão). */
export function centerRange(g: Game, gap: number): { lo: number; hi: number } {
  return { lo: RULES.ceiling + gap / 2, hi: g.groundY - gap / 2 };
}

function spawn(g: Game, spacing: number, rng: () => number) {
  const gap = gapFor(g.level, g.tuning);
  const { lo, hi } = centerRange(g, gap);
  const shift = maxShift(g, spacing);
  const min = Math.max(lo, g.lastCenter - shift);
  const max = Math.min(hi, g.lastCenter + shift);
  const center = min <= max ? min + rng() * (max - min) : Math.max(lo, Math.min(hi, g.lastCenter));
  const gapTop = center - gap / 2;
  const gapBottom = center + gap / 2;
  const W = RULES.obstacleWidth;
  const tw = RULES.trunkWidth;
  const ch = RULES.crownHeight;
  const parts: Part[] = [];
  // galho de cima: galho estreito e o cacho de folhas embaixo
  if (gapTop - RULES.ceiling > 12) {
    const leaf = Math.min(ch, gapTop);
    parts.push({ dx: (W - tw) / 2, y: 0, width: tw, height: gapTop - leaf });
    parts.push({ dx: 0, y: gapTop - leaf, width: W, height: leaf });
  }
  // árvore de baixo: a copa larga em cima e o tronco até o chão
  if (g.groundY - gapBottom > 12) {
    const crown = Math.min(ch, g.height - gapBottom);
    parts.push({ dx: 0, y: gapBottom, width: W, height: crown });
    parts.push({ dx: (W - tw) / 2, y: gapBottom + crown, width: tw, height: g.height - gapBottom - crown });
  }
  const prev = g.obstacles[g.obstacles.length - 1];
  const x = g.spawnX + Math.min(0, g.untilNext);
  g.obstacles.push({
    id: g.nextId++,
    x,
    width: W,
    gapTop,
    gapBottom,
    parts: parts.filter((p) => p.height > 0),
    look: rng(),
    passed: false,
  });
  // semente no meio do caminho, entre o vão de antes e este (a meia distância também dá tempo)
  if (prev && rng() < RULES.seedChance) {
    const sx = (prev.x + prev.width + x) / 2;
    const prevCenter = (prev.gapTop + prev.gapBottom) / 2;
    g.seeds.push({ id: g.nextId++, x: sx, y: (prevCenter + center) / 2 - RULES.basketDrop / 2 });
  } else if (rng() < RULES.seedChance / 2) {
    // ou bem no meio do vão
    g.seeds.push({ id: g.nextId++, x: x + W / 2, y: center - RULES.basketDrop / 2 });
  }
  g.lastCenter = center;
}

function burst(g: Game, x: number, y: number, count: number, rng: () => number) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const s = 60 + rng() * 180;
    g.sparks.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      ttl: RULES.sparkLife,
      life: RULES.sparkLife,
    });
  }
}

function scroll(g: Game, dt: number, rng: () => number) {
  const speed = speedFor(g.level, g.tuning);
  const dx = speed * dt;
  g.traveled += dx;
  for (const o of g.obstacles) {
    o.x -= dx;
  }
  for (const s of g.seeds) {
    s.x -= dx;
  }
  g.untilNext -= dx;
  const level = 1 + Math.floor(meters(g) / RULES.metersPerLevel);
  if (level > g.level) {
    g.level = level;
    g.events.push({ kind: 'levelUp', level });
  }
  while (g.untilNext <= 0) {
    spawn(g, g.spacing, rng);
    const jitter = 1 + (rng() * 2 - 1) * RULES.spacingJitter;
    g.spacing = speedFor(g.level, g.tuning) * spacingFor(g.level) * jitter;
    g.untilNext += g.spacing;
  }
  g.obstacles = g.obstacles.filter((o) => o.x + o.width > -20);
  g.seeds = g.seeds.filter((s) => s.x > -20);
}

function collide(g: Game, rng: () => number) {
  const boxes = balloonBoxes(g);
  // sementes
  for (let i = g.seeds.length - 1; i >= 0; i--) {
    const s = g.seeds[i];
    const near =
      Math.hypot(s.x - g.balloonX, s.y - g.y) < RULES.radius + RULES.seedRadius ||
      boxes.some((b) =>
        overlap(b, {
          x: s.x - RULES.seedRadius,
          y: s.y - RULES.seedRadius,
          width: 2 * RULES.seedRadius,
          height: 2 * RULES.seedRadius,
        }),
      );
    if (!near) {
      continue;
    }
    g.seeds.splice(i, 1);
    g.seedsCaught += 1;
    burst(g, s.x, s.y, 8, rng);
    g.events.push({ kind: 'seed', seeds: g.seedsCaught });
    const heart = g.seedsCaught % RULES.seedsPerHeart === 0 && g.lives < RULES.maxLives;
    if (heart) {
      g.lives += 1;
      g.events.push({ kind: 'heal' });
    }
    g.pops.push({ x: s.x, y: s.y - 20, ttl: RULES.popLife, heart });
  }
  // obstáculos passados
  for (const o of g.obstacles) {
    if (!o.passed && o.x + o.width < g.balloonX - RULES.radius) {
      o.passed = true;
      g.passedCount += 1;
    }
  }
  if (g.hurt > 0) {
    return;
  }
  for (const o of g.obstacles) {
    if (o.x > g.balloonX + RULES.radius || o.x + o.width < g.balloonX - RULES.radius) {
      continue;
    }
    if (obstacleBoxes(o).some((ob) => boxes.some((b) => overlap(ob, b)))) {
      g.bumps += 1;
      g.lives -= 1;
      g.hurt = RULES.hurtTime;
      burst(g, g.balloonX, g.y, 14, rng);
      g.events.push({ kind: 'bump' });
      if (g.lives <= 0) {
        g.lives = 0;
        g.phase = 'over';
        g.events.push({ kind: 'over' });
      }
      return;
    }
  }
}

function tickEffects(g: Game, dt: number) {
  g.hurt = Math.max(0, g.hurt - dt);
  for (let i = g.sparks.length - 1; i >= 0; i--) {
    const s = g.sparks[i];
    s.ttl -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 300 * dt;
    if (s.ttl <= 0) {
      g.sparks.splice(i, 1);
    }
  }
  for (let i = g.pops.length - 1; i >= 0; i--) {
    const p = g.pops[i];
    p.ttl -= dt;
    p.y -= 40 * dt;
    if (p.ttl <= 0) {
      g.pops.splice(i, 1);
    }
  }
}

export function step(g: Game, input: Input, rawDt: number, rng: () => number = Math.random) {
  const dt = Math.min(rawDt, RULES.maxDt);
  if (g.phase === 'over') {
    // o balão desce devagar até o chão
    moveBalloon(g, false, dt);
    tickEffects(g, dt);
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  moveBalloon(g, input.up, dt);
  scroll(g, dt, rng);
  collide(g, rng);
  tickEffects(g, dt);
}
