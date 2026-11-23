// Motor do Pouso Lunar: cápsula sob gravidade constante, com rotação, propulsor na
// direção do nariz e combustível limitado, sobre um relevo poligonal gerado com
// semente. TypeScript puro (sem React nem desenho), testado com node --test. O
// estado é mutado no lugar a cada passo.
//
// Tela inteira (imersivo): o relevo atravessa o pé da área de trabalho e ela faz
// parte da cena, de pé sobre o solo lunar — debaixo da caixa dela o relevo é um platô
// baixo e plano, na base da caixa. O corpo dela (`scene.body`) é obstáculo: encostar
// nela é queda ("bateu nela"), com fagulhas — mais divertido que uma parede, e ela
// reage ("ai!"). A plataforma fica sempre na faixa livre dela (nunca atrás dela nem
// sob o placar), num dos três terços dessa faixa, e a cápsula começa no alto da mesma
// faixa a uma distância horizontal limitada (RULES.start.dMin..dMax), para o desafio
// não crescer com a largura da tela; abaixo do placar se ele estiver em cima.
//
// Regras: pouse na plataforma (o trecho plano marcado) com velocidade vertical,
// velocidade horizontal e inclinação dentro dos limites de RULES.landing, no menor
// tempo. Tocar o relevo fora da plataforma, ou a plataforma rápido/torto demais, é
// queda. Sem combustível o propulsor morre e a cápsula cai até tocar o chão (o toque
// ainda é julgado: se já estava pousando, vale; senão a falha é "sem combustível").
// Cada pouso seguido leva ao próximo nível (semente nova, plataforma mais estreita,
// menos combustível); uma queda volta ao nível 1.
//
// Unidades: posições e velocidades em pixels da arena (0..width, 0..height, y para
// baixo), como os outros jogos; RULES está em metros. A arena tem sempre
// RULES.worldHeight metros de altura (a largura em metros sai da proporção da tela),
// então `ppm` (pixels por metro) converte; picos, segmentos do relevo, distâncias e
// limites ficam em metros e a partida é parecida em qualquer tela.
import { mulberry32, newSeed } from '../shared/random';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Por que a cápsula caiu. */
export type CrashReason = 'terrain' | 'hard' | 'drift' | 'tilt' | 'fuel' | 'her';

export type Point = { x: number; y: number };

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };

/**
 * Onde ela está na arena: a caixa inteira (nada nasce atrás), o corpo (obstáculo) e o
 * placar; `controls` é o canto coberto pelos botões de toque (a plataforma não fica embaixo).
 */
export type Scene = { her: Box; body: Box; hud: Box; controls?: Box };

export type Capsule = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radianos; 0 = nariz para cima, cresce no sentido horário (limitado a ±RULES.maxTilt). */
  angle: number;
  thrusting: boolean;
  alive: boolean;
  landed: boolean;
};

export type Flat = { x0: number; x1: number; y: number };

/** Relevo: poligonal da esquerda à direita da arena; a plataforma e o platô dela são trechos planos. */
export type Terrain = { points: Point[]; pad: Flat; plateau: Flat };

export type Spark = { x: number; y: number; vx: number; vy: number; ttl: number; life: number; color: 'fire' | 'dust' };

export type Input = { left: boolean; right: boolean; thrust: boolean };

/** Valores no instante do toque, em m/s e graus (para o painel de fim). */
export type Touch = { vx: number; vy: number; tilt: number };

export type EngineEvent =
  | { kind: 'start'; level: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'fuelOut' }
  | { kind: 'landed'; time: number; fuel: number }
  | { kind: 'crash'; reason: CrashReason };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  scene: Scene;
  /** Pixels por metro (height / RULES.worldHeight). */
  ppm: number;
  level: number;
  seed: number;
  terrain: Terrain;
  capsule: Capsule;
  /** Segundos de propulsor que restam, e quantos o nível deu. */
  fuel: number;
  fuelMax: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  sparks: Spark[];
  /** 'landed' depois de um pouso bom, o motivo depois de uma queda, null durante o voo. */
  outcome: 'landed' | CrashReason | null;
  touch: Touch | null;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo (em metros, segundos e graus). */
export const RULES = {
  worldHeight: 100, // m: altura da arena; a largura vem da proporção (1920 × 1050 → 183 m)
  gravity: 1.62, // m/s², a da Lua
  thrust: 4.4, // m/s² do propulsor (≈ 2,7 × a gravidade)
  turnSpeed: 2.2, // rad/s
  maxTilt: Math.PI / 2, // não passa de deitada: mais fácil de controlar
  maxSpeed: 30, // m/s
  /** Combustível (segundos de propulsor): `start` no nível 1, menos `step` por nível, nunca abaixo de `min`. */
  fuel: { start: 32, step: 3, min: 16 },
  /** Largura da plataforma (m), com o mesmo esquema. As patas da cápsula ocupam 3,2 m. */
  pad: { start: 16, step: 2, min: 6 },
  /** Limites do pouso bom: velocidade de descida e lateral (m/s) e inclinação (graus). */
  landing: { vy: 3, vx: 2, tilt: 12 },
  /**
   * Começo: a 8 m do topo (ou logo abaixo do placar), a `dMin`..`dMax` m na horizontal
   * da plataforma, com uma velocidade lateral pequena (m/s) para um lado qualquer.
   */
  start: { y: 8, dMin: 28, dMax: 50, vxMin: 1, vxMax: 3 },
  /**
   * Relevo: um vértice a cada `segment` m; altura entre `top` e `bottom` (fração da
   * arena, de cima); `roughness` = maior degrau por vértice (fração da altura); a
   * plataforma entre `padTop` e `padBottom`. A faixa livre dela perde `herGap` m do lado
   * dela e `edge` m da borda; o platô dela vai `plateauPad` m além da caixa e fica
   * `plateauLift` m acima da base da caixa (para o traço aparecer sob os pés dela).
   */
  terrain: {
    segment: 4.5,
    top: 0.5,
    bottom: 0.95,
    roughness: 0.16,
    padTop: 0.7,
    padBottom: 0.88,
    herGap: 8,
    edge: 3,
    plateauPad: 2,
    plateauLift: 0.5,
  },
  /** Cápsula, em metros no referencial dela (y para baixo): patas primeiro. */
  hull: [
    [-1.6, 1.3],
    [1.6, 1.3],
    [1.25, 0.3],
    [1, -0.9],
    [0, -1.7],
    [-1, -0.9],
    [-1.25, 0.3],
  ] as const,
  substep: 1 / 120, // s: passos menores que o quadro, para não atravessar o chão
  maxSparks: 90,
  sparkLife: 1.1,
} as const;

export const ZONES = 3; // a plataforma cai num terço da faixa livre: perto da borda, no meio ou perto dela

const DEG = 180 / Math.PI;

export function fuelAt(level: number) {
  const { start, step, min } = RULES.fuel;
  return Math.max(min, start - step * (level - 1));
}

export function padWidthAt(level: number) {
  const { start, step, min } = RULES.pad;
  return Math.max(min, start - step * (level - 1));
}

/** Em que terço da faixa livre a plataforma dessa semente fica (o primeiro sorteio da semente). */
export function padZoneOf(seed: number) {
  return Math.floor(mulberry32(seed)() * ZONES);
}

/** Semente do próximo nível: a plataforma muda de terço. */
export function nextSeed(g: Game, rng: () => number = Math.random) {
  let seed = newSeed(rng);
  for (let i = 0; i < 20 && padZoneOf(seed) === padZoneOf(g.seed); i++) {
    seed = newSeed(rng);
  }
  return seed;
}

/**
 * Faixa da arena livre dela (em pixels), onde ficam a plataforma e o começo. Com
 * `controls` (o canto dos botões de toque), a faixa também começa depois dele.
 */
export function freeStrip(width: number, ppm: number, her: Box, controls?: Box) {
  const T = RULES.terrain;
  const herRight = her.x + her.width / 2 > width / 2;
  const strip = herRight
    ? { x0: T.edge * ppm, x1: Math.max(T.edge * ppm, her.x - T.herGap * ppm), herRight }
    : { x0: Math.min(width - T.edge * ppm, her.x + her.width + T.herGap * ppm), x1: width - T.edge * ppm, herRight };
  if (controls && controls.width > 0) {
    // sobra pelo menos metade da faixa: numa tela estreita demais, os botões ficam por cima
    const half = (strip.x1 - strip.x0) / 2;
    if (controls.x + controls.width / 2 < width / 2) {
      strip.x0 = Math.min(strip.x0 + half, Math.max(strip.x0, controls.x + controls.width + T.edge * ppm));
    } else {
      strip.x1 = Math.max(strip.x1 - half, Math.min(strip.x1, controls.x - T.edge * ppm));
    }
  }
  return strip;
}

/**
 * Canto de baixo à esquerda coberto pelos botões de toque (dois botões lado a lado, até
 * 76 px de tela cada, a 14 px da borda), em pixels da arena (que começa em `arenaX`).
 */
export function touchCorner(height: number, arenaX: number, scale: number): Box {
  const k = 1 / (scale || 1);
  const w = (14 + 76 * 2 + 12 + 10) * k;
  const h = (14 + 76 + 10) * k;
  return { x: -arenaX, y: height - h, width: w, height: h };
}

/**
 * Gera o relevo e o ponto de partida de uma semente, em pixels da arena. Mesma
 * semente, mesma tela e mesmo nível → mesmo relevo (o nível só muda a largura da
 * plataforma).
 */
export function generate(width: number, height: number, scene: Scene, seed: number, level: number) {
  const rng = mulberry32(seed);
  const T = RULES.terrain;
  const ppm = height / RULES.worldHeight;
  const { her, hud } = scene;
  const zone = Math.floor(rng() * ZONES);
  const strip = freeStrip(width, ppm, her, scene.controls);
  const stripW = strip.x1 - strip.x0;
  const padW = Math.min(padWidthAt(level) * ppm, stripW);
  // terços contados a partir da borda (0) até o lado dela (2)
  const u = (zone + 0.5) / ZONES + (rng() - 0.5) * 0.12;
  const raw = strip.herRight ? strip.x0 + u * stripW : strip.x1 - u * stripW;
  const center = Math.min(strip.x1 - padW / 2, Math.max(strip.x0 + padW / 2, raw));
  const pad = { x0: center - padW / 2, x1: center + padW / 2, y: height * (T.padTop + rng() * (T.padBottom - T.padTop)) };

  // o platô dela: na base da caixa, até a borda se a sobra for estreita
  const plateau = {
    x0: Math.max(0, her.x - T.plateauPad * ppm),
    x1: Math.min(width, her.x + her.width + T.plateauPad * ppm),
    y: Math.min(height, her.y + her.height) - T.plateauLift * ppm,
  };
  if (plateau.x0 < 10 * ppm) {
    plateau.x0 = 0;
  }
  if (width - plateau.x1 < 10 * ppm) {
    plateau.x1 = width;
  }

  // passeio aleatório entre `top` e `bottom`; os vértices dentro dos trechos planos saem
  const points: Point[] = [];
  const segments = Math.max(4, Math.round(width / (T.segment * ppm)));
  let y = height * (T.top + 0.15 + rng() * (T.bottom - T.top - 0.15));
  for (let i = 0; i <= segments; i++) {
    const x = (i / segments) * width;
    if (i > 0) {
      y = Math.min(height * T.bottom, Math.max(height * T.top, y + (rng() - 0.5) * 2 * T.roughness * height));
    }
    if ((x >= pad.x0 && x <= pad.x1) || (x >= plateau.x0 && x <= plateau.x1)) {
      continue;
    }
    points.push({ x, y });
  }
  for (const f of [pad, plateau]) {
    points.push({ x: f.x0, y: f.y }, { x: f.x1, y: f.y });
  }
  points.sort((a, b) => a.x - b.x);

  // começa no alto da faixa livre, longe (mas não longe demais) da plataforma, fora do placar
  const S = RULES.start;
  const d = (S.dMin + rng() * (S.dMax - S.dMin)) * ppm;
  const lo = strip.x0 + 2 * ppm;
  const hi = strip.x1 - 2 * ppm;
  const first = rng() < 0.5 ? -1 : 1;
  let x = center + first * d;
  if (x < lo || x > hi) {
    x = center - first * d;
  }
  if (x < lo || x > hi) {
    x = center - lo > hi - center ? lo : hi;
  }
  const start = { x, y: S.y * ppm };
  if (x > hud.x - 3 * ppm && x < hud.x + hud.width + 3 * ppm) {
    start.y = Math.max(start.y, hud.y + hud.height + 3 * ppm);
  }
  const speed = (S.vxMin + rng() * (S.vxMax - S.vxMin)) * ppm;
  const vx = rng() < 0.5 ? -speed : speed;
  return { terrain: { points, pad, plateau }, start, vx };
}

/** Altura do chão (y em pixels) na coluna x. */
export function groundY(t: Terrain, x: number): number {
  const p = t.points;
  if (x <= p[0].x) {
    return p[0].y;
  }
  for (let i = 1; i < p.length; i++) {
    if (x <= p[i].x) {
      const a = p[i - 1];
      const b = p[i];
      return b.x === a.x ? Math.min(a.y, b.y) : a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
    }
  }
  return p[p.length - 1].y;
}

// pontos da cápsula na arena, reaproveitados a cada passo (sem alocar no laço)
const HULL: Point[] = RULES.hull.map(() => ({ x: 0, y: 0 }));

/** Atualiza HULL com os pontos da cápsula (patas em 0 e 1) e o devolve. */
export function hullPoints(c: Capsule, ppm: number): Point[] {
  const cos = Math.cos(c.angle);
  const sin = Math.sin(c.angle);
  RULES.hull.forEach(([lx, ly], i) => {
    HULL[i].x = c.x + (lx * cos - ly * sin) * ppm;
    HULL[i].y = c.y + (lx * sin + ly * cos) * ppm;
  });
  return HULL;
}

function inside(poly: Point[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) {
      hit = !hit;
    }
  }
  return hit;
}

function inBox(b: Box, x: number, y: number) {
  return x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;
}

/**
 * O que a cápsula está tocando: o corpo dela (um ponto da cápsula dentro dele, ou um
 * canto dele dentro da cápsula), o relevo (um ponto abaixo do chão, ou um pico dentro
 * da cápsula) ou nada.
 */
export function touching(g: Game): 'her' | 'ground' | null {
  const hull = hullPoints(g.capsule, g.ppm);
  const b = g.scene.body;
  for (const p of hull) {
    if (inBox(b, p.x, p.y)) {
      return 'her';
    }
  }
  if (inside(hull, b.x, b.y) || inside(hull, b.x + b.width, b.y)) {
    return 'her';
  }
  for (const p of hull) {
    if (p.y >= groundY(g.terrain, p.x)) {
      return 'ground';
    }
  }
  return g.terrain.points.some((v) => inside(hull, v.x, v.y)) ? 'ground' : null;
}

/** Leitura dos instrumentos, em m/s e graus (vy > 0 = descendo). */
export function readings(g: Game): Touch {
  return { vx: g.capsule.vx / g.ppm, vy: g.capsule.vy / g.ppm, tilt: Math.abs(g.capsule.angle) * DEG };
}

/** As duas patas estão sobre a plataforma. */
export function overPad(g: Game): boolean {
  const hull = hullPoints(g.capsule, g.ppm);
  const { x0, x1 } = g.terrain.pad;
  return Math.min(hull[0].x, hull[1].x) >= x0 && Math.max(hull[0].x, hull[1].x) <= x1;
}

/** Quais limites de pouso estão sendo respeitados agora (para o HUD e para as patas verdes). */
export function withinLimits(g: Game) {
  const r = readings(g);
  const L = RULES.landing;
  const vy = r.vy <= L.vy;
  const vx = Math.abs(r.vx) <= L.vx;
  const tilt = r.tilt <= L.tilt;
  return { vy, vx, tilt, all: vy && vx && tilt };
}

/** Altitude (m) das patas sobre o chão logo abaixo. */
export function altitude(g: Game): number {
  const hull = hullPoints(g.capsule, g.ppm);
  const foot = Math.max(hull[0].y, hull[1].y);
  return Math.max(0, (groundY(g.terrain, g.capsule.x) - foot) / g.ppm);
}

function newCapsule(): Capsule {
  return { x: 0, y: 0, vx: 0, vy: 0, angle: 0, thrusting: false, alive: true, landed: false };
}

export function createGame(width: number, height: number, scene: Scene): Game {
  const flat = { x0: 0, x1: 0, y: height };
  return {
    phase: 'start',
    width,
    height,
    scene,
    ppm: height / RULES.worldHeight,
    level: 1,
    seed: 1,
    // o relevo só é gerado em startMatch (a janela cresce depois de o jogo montar)
    terrain: { points: [{ x: 0, y: height }, { x: width, y: height }], pad: flat, plateau: { ...flat } },
    capsule: newCapsule(),
    fuel: fuelAt(1),
    fuelMax: fuelAt(1),
    time: 0,
    sparks: [],
    outcome: null,
    touch: null,
    events: [],
  };
}

/**
 * A arena mudou de tamanho (ou ela de lugar). Antes da partida basta guardar; no meio
 * dela, relevo, cápsula e fagulhas escalam junto (a próxima partida gera tudo de novo).
 */
export function resizeGame(g: Game, width: number, height: number, scene: Scene) {
  g.scene = scene;
  if (width <= 0 || height <= 0 || (width === g.width && height === g.height)) {
    return;
  }
  const kx = width / g.width;
  const ky = height / g.height;
  for (const p of g.terrain.points) {
    p.x *= kx;
    p.y *= ky;
  }
  for (const f of [g.terrain.pad, g.terrain.plateau]) {
    f.x0 *= kx;
    f.x1 *= kx;
    f.y *= ky;
  }
  for (const o of [g.capsule, ...g.sparks]) {
    o.x *= kx;
    o.y *= ky;
    o.vx *= kx;
    o.vy *= ky;
  }
  g.width = width;
  g.height = height;
  g.ppm = height / RULES.worldHeight;
}

/** Começa uma partida com essa semente e nível (Repetir = mesma semente). */
export function startMatch(g: Game, seed: number, level = 1) {
  const up = g.phase === 'over' && g.outcome === 'landed' && level > g.level;
  const { terrain, start, vx } = generate(g.width, g.height, g.scene, seed, level);
  g.phase = 'playing';
  g.seed = seed;
  g.level = level;
  g.terrain = terrain;
  g.capsule = { ...newCapsule(), x: start.x, y: start.y, vx };
  g.fuelMax = fuelAt(level);
  g.fuel = g.fuelMax;
  g.time = 0;
  g.sparks = [];
  g.outcome = null;
  g.touch = null;
  g.events.push(up ? { kind: 'levelUp', level } : { kind: 'start', level });
}

/** Nível da próxima partida: o mesmo depois de um pouso, o 1 depois de uma queda. */
export function levelAfter(g: Game) {
  return g.outcome === 'landed' ? g.level : 1;
}

/** Depois de um pouso: semente nova (plataforma noutro terço) e um nível acima. */
export function nextLevel(g: Game, rng: () => number = Math.random) {
  startMatch(g, nextSeed(g, rng), g.level + 1);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function burst(g: Game, x: number, y: number, rng: () => number) {
  for (let i = 0; i < 60 && g.sparks.length < RULES.maxSparks; i++) {
    // leque para cima: a explosão sai do chão
    const a = -Math.PI / 2 + (rng() - 0.5) * Math.PI * 1.4;
    const v = (6 + 18 * rng()) * g.ppm;
    const life = RULES.sparkLife * (0.5 + 0.5 * rng());
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color: i % 3 === 0 ? 'dust' : 'fire' });
  }
}

// Toque: pouso bom ou queda (com o motivo). Nela é sempre queda.
function touchdown(g: Game, hit: 'her' | 'ground', rng: () => number) {
  const c = g.capsule;
  const r = readings(g);
  const ok = withinLimits(g);
  const onPad = overPad(g);
  g.touch = r;
  g.phase = 'over';
  c.thrusting = false;
  if (hit === 'ground' && onPad && ok.all) {
    c.landed = true;
    // assenta as patas na plataforma
    const hull = hullPoints(c, g.ppm);
    c.y -= Math.max(hull[0].y, hull[1].y) - g.terrain.pad.y;
    c.vx = 0;
    c.vy = 0;
    g.outcome = 'landed';
    g.events.push({ kind: 'landed', time: g.time, fuel: g.fuel });
    return;
  }
  const reason: CrashReason = hit === 'her' ? 'her' : g.fuel <= 0 ? 'fuel' : !onPad ? 'terrain' : !ok.vy ? 'hard' : !ok.tilt ? 'tilt' : 'drift';
  c.alive = false;
  g.outcome = reason;
  burst(g, c.x, c.y + 0.8 * g.ppm, rng);
  g.events.push({ kind: 'crash', reason });
}

/** Avança `dt` segundos. Pausado, nada se mexe; fora da partida, só as fagulhas. */
export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  if (g.phase === 'paused') {
    return;
  }
  const gravity = RULES.gravity * g.ppm;
  for (let i = g.sparks.length - 1; i >= 0; i--) {
    const s = g.sparks[i];
    s.ttl -= dt;
    if (s.ttl <= 0) {
      g.sparks.splice(i, 1);
      continue;
    }
    s.vy += gravity * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  if (g.phase !== 'playing') {
    return;
  }
  const c = g.capsule;
  const n = Math.max(1, Math.ceil(dt / RULES.substep - 1e-9));
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    g.time += h;
    // --- rotação (limitada) e propulsor na direção do nariz, só com combustível
    c.angle += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * RULES.turnSpeed * h;
    c.angle = Math.min(RULES.maxTilt, Math.max(-RULES.maxTilt, c.angle));
    c.thrusting = input.thrust && g.fuel > 0;
    if (c.thrusting) {
      const a = RULES.thrust * g.ppm;
      c.vx += Math.sin(c.angle) * a * h;
      c.vy -= Math.cos(c.angle) * a * h;
      g.fuel = Math.max(0, g.fuel - h);
      if (g.fuel === 0) {
        g.events.push({ kind: 'fuelOut' });
      }
    }
    c.vy += gravity * h;
    const speed = Math.hypot(c.vx, c.vy);
    const max = RULES.maxSpeed * g.ppm;
    if (speed > max) {
      c.vx *= max / speed;
      c.vy *= max / speed;
    }
    c.x += c.vx * h;
    c.y += c.vy * h;

    // --- laterais e topo: segura a cápsula e zera a velocidade para fora
    const side = 1.7 * g.ppm;
    if (c.x < side) {
      c.x = side;
      c.vx = Math.max(0, c.vx);
    } else if (c.x > g.width - side) {
      c.x = g.width - side;
      c.vx = Math.min(0, c.vx);
    }
    if (c.y < side) {
      c.y = side;
      c.vy = Math.max(0, c.vy);
    }

    // --- chão (pouso ou queda) ou ela (queda)
    const hit = touching(g);
    if (hit) {
      touchdown(g, hit, rng);
      return;
    }
  }
}
