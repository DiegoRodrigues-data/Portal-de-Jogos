// Motor da Pipa no Vento: o Guará segura a linha e a criança arrasta um alvo (dedo, mouse
// ou setas); a pipa é puxada para ele com força limitada, enquanto o vento muda de direção
// e de força. Cada mudança é avisada antes (seta piscando): quem antecipa e puxa contra o
// vento que vem mantém a pipa no ar. Encostar no chão, nas copas, no Guará ou sair da tela
// derruba a pipa (perde um coração); ela volta perto da mão dele, com um tempo de proteção.
// Pontos: 1 por segundo no ar e flores de ipê que flutuam pelo céu.
// TypeScript puro e determinístico: relógio por `dt`, aleatoriedade por `rng`.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export const RULES = {
  lives: 3,
  /** Maior passo de tempo (uma engasgada da janela não atravessa o chão). */
  maxDt: 0.05,

  // pipa. As forças (px/s²) valem para uma tela de 1000 px de largura e crescem com ela
  // (`unit`): o vento empurra a mesma fração do céu em qualquer aparelho.
  kiteRadius: 22,
  /** Gravidade e arrasto do ar (1/s). */
  gravity: 60,
  drag: 2,
  /**
   * Puxada da linha: mola até o alvo (1/s²), limitada a `maxPull`, sempre maior que vento
   * máximo + gravidade. Mola mole: contra o vento forte, o dedo fica bem do lado de onde ele vem.
   */
  stiffness: 0.9,
  maxPull: 760,
  /** Linha: esta fração da distância da mão ao canto de cima do lado livre. */
  lineShare: 0.92,
  /** Velocidade do alvo pelas setas (px/s). */
  targetSpeed: 650,
  /**
   * O vento também leva a mão (o alvo anda com o vento, em px/s por px/s²): quem deixa o dedo
   * parado vê a pipa ser carregada e precisa corrigir. Sem isso, ficar parado rendia mais pontos
   * que o "bom" da ficha.
   */
  slack: 0.25,

  // vento (px/s²; × `tuning.pace` para os menores)
  windBase: 240,
  windPerLevel: 40,
  windCap: 480,
  /** Força mínima de um vento novo, como fração do máximo do nível. */
  windMinShare: 0.35,
  /** Parte vertical (sobe/desce) como fração da força, crescendo com o nível. */
  liftBase: 0.2,
  liftPerLevel: 0.04,
  liftCap: 0.4,
  /** Segundos entre mudanças (× `tuning.time`), quanto encurta por nível e o mínimo, com variação. */
  changeEvery: 6,
  changeDecay: 0.4,
  changeMin: 3.5,
  changeJitter: 0.2,
  /** Aviso antes da mudança (× `tuning.time`) e tempo da virada. */
  warn: 2,
  ramp: 0.6,
  /** Vento do começo, como fração do máximo. */
  firstWind: 0.4,

  /** Segundos por nível. */
  levelEvery: 30,

  // faixa de baixo (chão e copas das árvores), acima da base da tela
  dangerBand: 95,
  groundFromBottom: 26,

  // flores de ipê
  flowerRadius: 18,
  flowerPoints: 10,
  flowerEvery: 2.5,
  flowerLife: 9,
  maxFlowers: 3,
  /** Distância mínima da flor até as bordas, a faixa de baixo, o placar, a barra e o Guará. */
  flowerMargin: 40,
  /** As flores andam com uma fração do vento (px/s por px/s²). */
  flowerDrift: 0.08,

  // queda
  fallTime: 0.9,
  guardTime: 1.5,

  // efeitos
  popLife: 0.8,
  hurtTime: 0.6,
};

export type Vec = { x: number; y: number };
export type Flower = { id: number; x: number; y: number; r: number; ttl: number; born: number };
export type Pop = { x: number; y: number; ttl: number };

export type EngineEvent =
  | { kind: 'start' }
  /** O vento vai mudar daqui a `in` segundos para `wind`. */
  | { kind: 'warn'; wind: Vec; in: number }
  | { kind: 'gust'; wind: Vec }
  | { kind: 'flower'; points: number }
  | { kind: 'fall'; reason: 'ground' | 'edge' | 'her' }
  /** A pipa voltou perto da mão dele (o alvo também volta). */
  | { kind: 'respawn' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Input = { up: boolean; down: boolean; left: boolean; right: boolean };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Corpo do Guará, placar e barra do portal (coordenadas da arena). */
  her: Box;
  hud: Box;
  bar: Box;
  herRight: boolean;
  /** De onde sai a linha, onde a pipa volta, comprimento da linha e a linha da faixa de baixo. */
  hand: Vec;
  spawn: Vec;
  line: number;
  dangerY: number;
  /** Escala das forças: largura da tela / 1000. */
  unit: number;
  groundY: number;

  kite: Vec;
  vel: Vec;
  /** Para onde a criança puxa. */
  target: Vec;
  /** Ângulo da pipa (rad), só para o desenho. */
  angle: number;
  /** >0: a pipa está caindo (segundos que faltam); depois volta. */
  falling: number;
  /** >0: proteção depois de voltar. */
  guard: number;

  wind: Vec;
  windFrom: Vec;
  windTo: Vec;
  rampLeft: number;
  /** Próximo vento, já sorteado e avisado (null antes do aviso). */
  next: Vec | null;
  changeAt: number;
  warnAt: number;
  /** Quanto o vento "andou" (para os riscos do céu). */
  drift: Vec;

  flowers: Flower[];
  nextFlowerId: number;
  flowerIn: number;

  lives: number;
  level: number;
  score: number;
  airTime: number;
  flowersCaught: number;
  falls: number;
  time: number;

  pops: Pop[];
  hurt: number;
  /** Ajuste pela idade (shared/age): para os menores, vento mais fraco, aviso mais longo e flores maiores. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Força máxima do vento no nível. */
export const windFor = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.min(RULES.windCap, RULES.windBase + RULES.windPerLevel * (level - 1)) * tuning.pace;

/** Segundos entre mudanças de vento no nível (sem a variação). */
export const changeFor = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.changeMin, RULES.changeEvery - RULES.changeDecay * (level - 1)) * tuning.time;

/** Aviso antes da mudança. */
export const warnFor = (tuning: AgeTuning = NO_TUNING) => RULES.warn * tuning.time;

/** Raio de pega de uma flor. */
export const flowerRadius = (tuning: AgeTuning = NO_TUNING) => RULES.flowerRadius * tuning.size;

const liftShare = (level: number) =>
  Math.min(RULES.liftCap, RULES.liftBase + RULES.liftPerLevel * (level - 1));

/** Nível em que o vento para de crescer. */
export function capLevel(): number {
  let level = 1;
  while (windFor(level) < RULES.windCap || changeFor(level) > RULES.changeMin) {
    level++;
  }
  return level;
}

/** A puxada da linha para o alvo: mola limitada. */
export function pullOf(g: Game): Vec {
  const dx = g.target.x - g.kite.x;
  const dy = g.target.y - g.kite.y;
  const px = RULES.stiffness * dx;
  const py = RULES.stiffness * dy;
  const m = Math.hypot(px, py);
  const max = RULES.maxPull * g.unit;
  const k = m > max ? max / m : 1;
  return { x: px * k, y: py * k };
}

const overlapsCircle = (b: Box, x: number, y: number, r: number) => {
  const cx = Math.max(b.x, Math.min(b.x + b.width, x));
  const cy = Math.max(b.y, Math.min(b.y + b.height, y));
  return Math.hypot(x - cx, y - cy) < r;
};

function layoutField(g: Game) {
  const { her, width, height } = g;
  g.herRight = her.x + her.width / 2 > width / 2;
  g.unit = width / 1000;
  g.groundY = height - RULES.groundFromBottom;
  g.dangerY = height - RULES.dangerBand;
  g.hand = {
    x: g.herRight ? her.x + her.width * 0.2 : her.x + her.width * 0.8,
    y: Math.min(g.dangerY - 10, her.y + her.height * 0.35),
  };
  // a pipa volta no meio do lado livre, um pouco acima do meio do céu
  const freeX = g.herRight ? her.x * 0.6 : her.x + her.width + (width - her.x - her.width) * 0.4;
  g.spawn = { x: freeX, y: Math.max(g.hud.y + g.hud.height * 0.5, g.dangerY * 0.45) };
  const corner = { x: g.herRight ? 0 : width, y: 0 };
  g.line = RULES.lineShare * Math.hypot(g.hand.x - corner.x, g.hand.y - corner.y);
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  bar: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    her,
    hud,
    bar,
    herRight: true,
    hand: { x: 0, y: 0 },
    spawn: { x: 0, y: 0 },
    line: 0,
    dangerY: 0,
    unit: 1,
    groundY: 0,
    kite: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    angle: 0,
    falling: 0,
    guard: 0,
    wind: { x: 0, y: 0 },
    windFrom: { x: 0, y: 0 },
    windTo: { x: 0, y: 0 },
    rampLeft: 0,
    next: null,
    changeAt: 0,
    warnAt: 0,
    drift: { x: 0, y: 0 },
    flowers: [],
    nextFlowerId: 1,
    flowerIn: 0,
    lives: RULES.lives,
    level: 1,
    score: 0,
    airTime: 0,
    flowersCaught: 0,
    falls: 0,
    time: 0,
    pops: [],
    hurt: 0,
    tuning,
    events: [],
  };
  layoutField(g);
  g.kite = { ...g.spawn };
  g.target = { ...g.spawn };
  return g;
}

/** A tela mudou de tamanho: refaz a geometria e traz a pipa e o alvo para dentro. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box, bar: Box) {
  Object.assign(g, { width, height, her, hud, bar });
  layoutField(g);
  if (g.phase === 'start') {
    g.kite = { ...g.spawn };
    g.target = { ...g.spawn };
    return;
  }
  const r = RULES.kiteRadius;
  g.kite.x = Math.max(r, Math.min(width - r, g.kite.x));
  g.kite.y = Math.max(r, Math.min(g.dangerY - r, g.kite.y));
  setTarget(g, g.target.x, g.target.y);
  g.flowers = g.flowers.filter((f) => flowerSpotOk(g, f.x, f.y, f.r));
}

function scheduleChange(g: Game, rng: () => number) {
  const jitter = 1 + (rng() * 2 - 1) * RULES.changeJitter;
  g.changeAt = g.time + changeFor(g.level, g.tuning) * jitter;
  g.warnAt = g.changeAt - warnFor(g.tuning);
  g.next = null;
}

/** Um vento novo: força entre o mínimo e o máximo do nível, de lado (às vezes o mesmo lado), subindo ou descendo um pouco. */
export function rollWind(g: Game, rng: () => number): Vec {
  const max = windFor(g.level, g.tuning) * g.unit;
  const mag = max * (RULES.windMinShare + (1 - RULES.windMinShare) * rng());
  // tende a virar de lado, mas nem sempre
  const side = rng() < 0.65 ? -Math.sign(g.wind.x || 1) : Math.sign(g.wind.x || 1);
  const lift = liftShare(g.level) * (rng() * 2 - 1);
  return { x: side * mag * Math.sqrt(1 - lift * lift), y: mag * lift };
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    vel: { x: 0, y: 0 },
    angle: 0,
    falling: 0,
    guard: RULES.guardTime,
    rampLeft: 0,
    drift: { x: 0, y: 0 },
    flowers: [],
    nextFlowerId: 1,
    flowerIn: 1,
    lives: RULES.lives,
    level: 1,
    score: 0,
    airTime: 0,
    flowersCaught: 0,
    falls: 0,
    time: 0,
    pops: [],
    hurt: 0,
    events: [{ kind: 'start' }],
  });
  layoutField(g);
  g.kite = { ...g.spawn };
  g.target = { ...g.spawn };
  const side = rng() < 0.5 ? -1 : 1;
  g.wind = { x: side * windFor(1, g.tuning) * g.unit * RULES.firstWind, y: 0 };
  g.windFrom = { ...g.wind };
  g.windTo = { ...g.wind };
  scheduleChange(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Onde o dedo (ou o mouse) está puxando, em coordenadas da arena (dentro da tela). */
export function setTarget(g: Game, x: number, y: number) {
  g.target = { x: Math.max(0, Math.min(g.width, x)), y: Math.max(0, Math.min(g.height, y)) };
}

/** Uma flor pode estar aqui: longe das bordas, da faixa de baixo, do placar, da barra e do Guará. */
export function flowerSpotOk(g: Game, x: number, y: number, r: number): boolean {
  const m = RULES.flowerMargin;
  if (x < m || x > g.width - m || y < m || y > g.dangerY - m) {
    return false;
  }
  for (const box of [g.her, g.hud, g.bar]) {
    if (overlapsCircle(box, x, y, r + m)) {
      return false;
    }
  }
  return true;
}

function spawnFlower(g: Game, rng: () => number) {
  const r = flowerRadius(g.tuning);
  for (let tries = 0; tries < 30; tries++) {
    const x = rng() * g.width;
    const y = rng() * g.dangerY;
    if (flowerSpotOk(g, x, y, r) && Math.hypot(x - g.kite.x, y - g.kite.y) > 120) {
      g.flowers.push({ id: g.nextFlowerId++, x, y, r, ttl: RULES.flowerLife * g.tuning.time, born: g.time });
      return;
    }
  }
}

function crashReason(g: Game): 'ground' | 'edge' | 'her' | null {
  const { x, y } = g.kite;
  const r = RULES.kiteRadius;
  if (y + r > g.dangerY) {
    return 'ground';
  }
  if (x - r < 0 || x + r > g.width || y - r < 0) {
    return 'edge';
  }
  if (overlapsCircle(g.her, x, y, r)) {
    return 'her';
  }
  return null;
}

/** Na proteção, a pipa não cai: fica dentro do céu. */
function keepInside(g: Game) {
  const r = RULES.kiteRadius;
  const k = g.kite;
  const v = g.vel;
  if (k.x < r || k.x > g.width - r) {
    k.x = Math.max(r, Math.min(g.width - r, k.x));
    v.x = 0;
  }
  if (k.y < r || k.y > g.dangerY - r) {
    k.y = Math.max(r, Math.min(g.dangerY - r, k.y));
    v.y = 0;
  }
  if (overlapsCircle(g.her, k.x, k.y, r)) {
    k.x = g.herRight ? g.her.x - r : g.her.x + g.her.width + r;
    v.x = 0;
  }
}

function fall(g: Game, reason: 'ground' | 'edge' | 'her') {
  g.falling = RULES.fallTime;
  g.falls += 1;
  g.lives -= 1;
  g.hurt = RULES.hurtTime;
  g.events.push({ kind: 'fall', reason });
  if (g.lives <= 0) {
    g.lives = 0;
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

function respawn(g: Game) {
  g.kite = { ...g.spawn };
  g.vel = { x: 0, y: 0 };
  g.target = { ...g.spawn };
  g.guard = RULES.guardTime;
  g.events.push({ kind: 'respawn' });
}

function moveTarget(g: Game, input: Input, dt: number) {
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx !== 0 || dy !== 0) {
    setTarget(g, g.target.x + dx * RULES.targetSpeed * dt, g.target.y + dy * RULES.targetSpeed * dt);
  }
  if (g.falling === 0) {
    setTarget(g, g.target.x + g.wind.x * RULES.slack * dt, g.target.y + g.wind.y * RULES.slack * dt);
  }
}

function updateWind(g: Game, dt: number, rng: () => number) {
  if (!g.next && g.time >= g.warnAt) {
    g.next = rollWind(g, rng);
    g.events.push({ kind: 'warn', wind: { ...g.next }, in: g.changeAt - g.time });
  }
  if (g.next && g.time >= g.changeAt) {
    g.windFrom = { ...g.wind };
    g.windTo = g.next;
    g.rampLeft = RULES.ramp;
    g.events.push({ kind: 'gust', wind: { ...g.next } });
    scheduleChange(g, rng);
  }
  if (g.rampLeft > 0) {
    g.rampLeft = Math.max(0, g.rampLeft - dt);
    const f = 1 - g.rampLeft / RULES.ramp;
    g.wind = {
      x: g.windFrom.x + (g.windTo.x - g.windFrom.x) * f,
      y: g.windFrom.y + (g.windTo.y - g.windFrom.y) * f,
    };
  }
  g.drift.x += (g.wind.x / g.unit) * dt;
  g.drift.y += (g.wind.y / g.unit) * dt;
}

function moveKite(g: Game, dt: number) {
  const k = g.kite;
  const v = g.vel;
  if (g.falling > 0) {
    // caindo rodopiando, sem a linha
    v.y += RULES.gravity * g.unit * 12 * dt;
    v.x *= 1 - Math.min(1, 2 * dt);
    k.x += v.x * dt;
    k.y += v.y * dt;
    g.angle += 9 * dt;
    return;
  }
  const pull = pullOf(g);
  v.x += (g.wind.x + pull.x - RULES.drag * v.x) * dt;
  v.y += (g.wind.y + RULES.gravity * g.unit + pull.y - RULES.drag * v.y) * dt;
  k.x += v.x * dt;
  k.y += v.y * dt;
  // a linha não estica além do comprimento
  const dx = k.x - g.hand.x;
  const dy = k.y - g.hand.y;
  const d = Math.hypot(dx, dy);
  if (d > g.line) {
    const ux = dx / d;
    const uy = dy / d;
    k.x = g.hand.x + ux * g.line;
    k.y = g.hand.y + uy * g.line;
    const out = v.x * ux + v.y * uy;
    if (out > 0) {
      v.x -= out * ux;
      v.y -= out * uy;
    }
  }
  // a pipa se inclina com o vento que sente
  const goal = Math.atan2(g.wind.x - v.x * 0.5, 400) * 0.8;
  g.angle += (goal - g.angle) * Math.min(1, 5 * dt);
}

function catchFlowers(g: Game) {
  for (let i = g.flowers.length - 1; i >= 0; i--) {
    const f = g.flowers[i];
    if (Math.hypot(f.x - g.kite.x, f.y - g.kite.y) < f.r + RULES.kiteRadius) {
      g.flowers.splice(i, 1);
      g.flowersCaught += 1;
      g.pops.push({ x: f.x, y: f.y, ttl: RULES.popLife });
      g.events.push({ kind: 'flower', points: RULES.flowerPoints });
    }
  }
}

function moveFlowers(g: Game, dt: number, rng: () => number) {
  for (let i = g.flowers.length - 1; i >= 0; i--) {
    const f = g.flowers[i];
    f.ttl -= dt;
    const nx = f.x + g.wind.x * RULES.flowerDrift * dt;
    const ny = f.y + (Math.sin((g.time - f.born) * 2) * 12 + g.wind.y * RULES.flowerDrift) * dt;
    // levada para um lugar ruim (ou murchou): some
    if (f.ttl <= 0 || !flowerSpotOk(g, nx, ny, f.r)) {
      g.flowers.splice(i, 1);
      continue;
    }
    f.x = nx;
    f.y = ny;
  }
  g.flowerIn -= dt;
  if (g.flowerIn <= 0) {
    g.flowerIn = RULES.flowerEvery * g.tuning.time;
    if (g.flowers.length < RULES.maxFlowers) {
      spawnFlower(g, rng);
    }
  }
}

function tickEffects(g: Game, dt: number) {
  g.hurt = Math.max(0, g.hurt - dt);
  for (let i = g.pops.length - 1; i >= 0; i--) {
    const p = g.pops[i];
    p.ttl -= dt;
    p.y -= 40 * dt;
    if (p.ttl <= 0) {
      g.pops.splice(i, 1);
    }
  }
}

export const scoreOf = (g: Game) => Math.floor(g.airTime) + g.flowersCaught * RULES.flowerPoints;

export function step(g: Game, input: Input, rawDt: number, rng: () => number = Math.random) {
  const dt = Math.min(rawDt, RULES.maxDt);
  if (g.phase === 'over') {
    if (g.falling > 0) {
      g.falling = Math.max(0, g.falling - dt);
      moveKite(g, dt); // a pipa termina de cair
    }
    tickEffects(g, dt);
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const level = 1 + Math.floor(g.time / RULES.levelEvery);
  if (level > g.level) {
    g.level = level;
    g.events.push({ kind: 'levelUp', level });
  }
  moveTarget(g, input, dt);
  updateWind(g, dt, rng);
  moveFlowers(g, dt, rng);
  if (g.falling > 0) {
    moveKite(g, dt);
    g.falling -= dt;
    if (g.falling <= 0) {
      g.falling = 0;
      respawn(g);
    }
  } else {
    moveKite(g, dt);
    if (g.guard > 0) {
      g.guard = Math.max(0, g.guard - dt);
      keepInside(g);
    } else {
      const reason = crashReason(g);
      if (reason) {
        fall(g, reason);
      }
    }
    if (g.falling === 0 && g.phase === 'playing') {
      g.airTime += dt;
      catchFlowers(g);
    }
  }
  g.score = scoreOf(g);
  tickEffects(g, dt);
}
