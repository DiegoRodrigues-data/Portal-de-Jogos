// Motor do Fliperama: a área de trabalho é a mesa de um pinball. TypeScript puro (sem
// React nem desenho), testado com node --test. O estado é mutado no lugar e a
// aleatoriedade chega por `rng`.
//
// Mesa, no espaço livre dela (a faixa entre a borda mais longe e o corpo dela):
// - o lançador fica na borda mais longe dela: uma canaleta vertical com a mola embaixo.
//   Abaixo do placar, uma cunha presa à borda desvia para a mesa a bola que sobe. Uma
//   tampa inclinada (`lid`) fecha a canaleta assim que a bola sai dela.
// - no centro, os dois flippers e o ralo entre eles; duas rampas descem das laterais até
//   os flippers, e o vão embaixo das rampas é fechado (só o ralo deixa a bola sair).
// - bumpers e alvos ficam acima das rampas, longe dela e do placar.
//
// Ela é o rebatedor gigante: um retângulo arredondado (`herBody`, esticado até a borda do
// lado dela e até a base, porque a fresta seria uma armadilha) que devolve a bola com
// impulso extra, pontos e 'hit'. Quem bate em cima dela sai para o lado livre, senão a
// bola quicaria para sempre na cabeça dela.
//
// Física: sub-passos fixos de 1/RULES.substepHz s. A bola nunca anda mais que o próprio
// raio por sub-passo (`maxSpeed`), e nem somada à ponta do flipper passa da soma dos
// raios, então o centro dela nunca cruza parede nem flipper. O flipper é um segmento que
// gira: a velocidade do ponto de contato (ω × braço) entra na colisão, é o que chuta a
// bola. O nível acelera o tempo da mesa (`pace`): gravidade × pace², impulsos e giro do
// flipper × pace, o que mantém a mesa jogável (o alcance dos chutes não muda).
//
// Escala: os números de RULES são px de uma tela de referência com 1000 px de altura.
import { herBody } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export type Box = { x: number; y: number; width: number; height: number };
export type RoundBox = Box & { radius: number };

export type Input = { left: boolean; right: boolean; launch: boolean };

/** `e`: restituição (0 = a bola desliza, 1 = quique perfeito). */
export type Segment = { ax: number; ay: number; bx: number; by: number; e: number };

export type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  /** Parada na mola, esperando o lançamento. */
  onPlunger: boolean;
  /** Ainda na canaleta: a tampa fica aberta até a bola sair. */
  inLane: boolean;
};

export type Flipper = {
  /** 1 = o da esquerda (a ponta aponta para a direita); -1 = o da direita. */
  side: 1 | -1;
  px: number;
  py: number;
  length: number;
  pivotRadius: number;
  tipRadius: number;
  /** Ângulo em radianos: 0 na horizontal, positivo levantado. */
  angle: number;
  /** Velocidade angular real deste sub-passo (rad/s). */
  omega: number;
  held: boolean;
};

export type Bumper = { x: number; y: number; radius: number; flash: number };
export type Target = Segment & { x: number; y: number; radius: number };

export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  tone: 'bumper' | 'target' | 'her' | 'lost';
};
/** Texto que sobe e some. `bonus`: é o bônus de nível; o resto do rótulo vem do render. */
export type Popup = { x: number; y: number; text: string; bonus: boolean; ttl: number; life: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'launch' }
  | { kind: 'flip' } // tecla apertada: o flipper subiu
  | { kind: 'flipper' } // o flipper subindo chutou a bola
  | { kind: 'bumper'; points: number }
  | { kind: 'target'; points: number }
  | { kind: 'hit'; points: number } // a bola bateu nela
  | { kind: 'combo'; chain: number }
  | { kind: 'nudge' } // a bola parou e levou um empurrão
  | { kind: 'lifeLost'; lives: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Altura da arena ÷ RULES.refHeight. */
  scale: number;
  her: Box;
  hud: Box;
  /** O corpo dela como obstáculo: até a borda do lado dela e até a base. */
  body: RoundBox;
  herRight: boolean;
  /** Faixa horizontal livre dela, até o corpo. */
  free: { x: number; width: number };
  /** Centro dos flippers e do ralo. */
  centerX: number;
  /** Paredes fixas: rampas, ralo, canaleta e cunha. */
  walls: Segment[];
  /** Índice em `walls` das duas faces da cunha, para o desenho. */
  wedgeAt: number;
  /** As duas rampas, a da esquerda primeiro (também estão em `walls`). */
  ramps: [Segment, Segment];
  /** A tampa da canaleta: sólida só com a bola fora dela. */
  lid: Segment;
  /** A parede da canaleta do lado da mesa, e o centro dela. */
  laneWallX: number;
  laneX: number;
  /** Altura do topo da mola em repouso. */
  plungerY: number;
  /** 0 a 1: quanto a mola está puxada. */
  pull: number;
  /** Esquerdo primeiro. */
  flippers: [Flipper, Flipper];
  ball: Ball;
  bumpers: Bumper[];
  targets: Target[];
  /** Alvos com que o nível começou. */
  targetsTotal: number;
  score: number;
  lives: number;
  level: number;
  /** Fator de tempo da mesa neste nível. */
  pace: number;
  /** Batidas desde o último chute de flipper. */
  chain: number;
  dropped: number;
  bumps: number;
  herHits: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  levelAt: number;
  /** Sobra de tempo que ainda não deu um sub-passo. */
  acc: number;
  /** Onde a bola está "parada": âncora e há quanto tempo não sai de perto dela. */
  stillX: number;
  stillY: number;
  stillFor: number;
  herFlash: number;
  lastHerAt: number;
  lastFlipperAt: number;
  /** Rastro recente da bola, para o desenho. */
  trail: { x: number; y: number }[];
  sparks: Spark[];
  popups: Popup[];
  events: EngineEvent[];
};

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

/** Todos os números de ajuste (px e px/s numa tela de referência de 1000 px de altura). */
export const RULES = {
  refHeight: 1000,
  substepHz: 240,
  lives: 3,
  gravity: 1200, // px/s²: de cima até os flippers em cerca de 1,2 s
  maxSpeed: 2100,
  ball: { radius: 12 },
  bounce: {
    wall: 0.7,
    ramp: 0.3, // nas rampas a bola rola em vez de pular
    rest: 60, // abaixo desta velocidade normal, não quica: desliza
  },
  flipper: {
    length: 130,
    pivotRadius: 13,
    tipRadius: 7,
    rest: -24 * DEG,
    up: 28 * DEG,
    upSpeed: 13, // rad/s: sobe em ~70 ms
    downSpeed: 9,
    restitution: 0.4,
    gap: 62, // entre os centros das pontas em repouso: o ralo; na horizontal, no meio do giro, a bola ainda passa
    bottom: 130, // do pivô até a base da tela
    kickCooldown: 0.1,
  },
  ramp: { slope: 0.4, minSlope: 0.12 },
  lane: {
    width: 40,
    plungerBottom: 40, // do topo da mola em repouso até a base
    travel: 30, // quanto a mola desce toda puxada
    pullTime: 0.8, // s para puxar tudo
    launchMax: 1950, // px/s com a mola toda puxada
    minPull: 0.05, // abaixo disso soltar não dispara
    wedge: 70, // tamanho da cunha que desvia a bola para a mesa
    opening: 110, // vão entre a cunha e o topo da parede da canaleta
    lidSlope: 0.7,
  },
  her: {
    radius: 40,
    kick: 900, // velocidade mínima de saída na direção normal
    assistFree: 320, // quem bate em cima dela vai para o lado livre
    assistUp: 260, // quem bate do lado sobe um pouco
    points: 150,
    cooldown: 0.4, // s entre dois pontos/'hit' nela
    topGap: 110, // cabeça a menos disso do teto: fecha a fresta
  },
  bumper: { radius: 34, kick: 720, jitter: 0.15, points: 100, flash: 0.14 },
  target: { length: 80, radius: 6, points: 500, restitution: 0.6 },
  clearBonus: 2000, // × nível
  combo: { every: 8, bonus: 250 },
  pace: { step: 0.07, max: 1.3 },
  /** Por nível: quantos elementos, do arranjo da vez. */
  counts: { bumpers: { start: 5, step: 0.5, max: 8 }, targets: { start: 5, step: 1, max: 10 } },
  /** Folgas em diâmetros da bola, para ela sempre passar entre as coisas. */
  clear: { walls: 1.5, placed: 1.7, flipper: 2, border: 2 },
  still: { time: 2.5, radius: 30, nudge: 640 },
  sparkLife: 0.5,
  maxSparks: 120,
  popupLife: 0.8,
  maxPopups: 10,
  trail: 9,
} as const;

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Fator de tempo da mesa num nível. */
export function paceAt(level: number) {
  return Math.min(RULES.pace.max, 1 + RULES.pace.step * (level - 1));
}

export function bumpersAt(level: number) {
  const { start, step, max } = RULES.counts.bumpers;
  return Math.min(max, Math.floor(start + step * (level - 1)));
}

export function targetsAt(level: number) {
  const { start, step, max } = RULES.counts.targets;
  return Math.min(max, Math.floor(start + step * (level - 1)));
}

/** Velocidade de saída com a mola puxada `pull` (0..1), já na escala e no ritmo da mesa. */
export function launchSpeed(g: Game, pull: number) {
  return RULES.lane.launchMax * g.scale * g.pace * pull;
}

/** Ponta do flipper no ângulo atual. */
export function flipperTip(f: Flipper) {
  return { x: f.px + f.side * f.length * Math.cos(f.angle), y: f.py - f.length * Math.sin(f.angle) };
}

/** Distância (com sinal, negativa dentro) de um ponto à borda do corpo dela, e a normal para fora. */
export function bodyContact(b: RoundBox, x: number, y: number) {
  const hx = b.width / 2;
  const hy = b.height / 2;
  const px = x - (b.x + hx);
  const py = y - (b.y + hy);
  const sx = px < 0 ? -1 : 1;
  const sy = py < 0 ? -1 : 1;
  const qx = Math.abs(px) - (hx - b.radius);
  const qy = Math.abs(py) - (hy - b.radius);
  if (qx > 0 && qy > 0) {
    const l = Math.hypot(qx, qy);
    return { distance: l - b.radius, nx: (sx * qx) / l, ny: (sy * qy) / l };
  }
  return qx > qy ? { distance: qx - b.radius, nx: sx, ny: 0 } : { distance: qy - b.radius, nx: 0, ny: sy };
}

/** Altura da superfície da rampa em `x`, ou null se `x` não está sobre uma rampa (o ralo, a canaleta). */
export function rampYAt(g: Game, x: number): number | null {
  for (const r of g.ramps) {
    const lo = Math.min(r.ax, r.bx);
    const hi = Math.max(r.ax, r.bx);
    if (x >= lo && x <= hi) {
      return r.ay + ((x - r.ax) / (r.bx - r.ax)) * (r.by - r.ay);
    }
  }
  return null;
}

/** Distância de um ponto a um segmento. */
export function segmentDistance(s: Segment, x: number, y: number) {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - (s.ax + t * dx), y - (s.ay + t * dy));
}

// A mesa inteira a partir do tamanho da arena, dela e do placar.
function buildTable(g: Game) {
  const s = g.height / RULES.refHeight;
  g.scale = s;
  g.ball.radius = RULES.ball.radius * s;
  g.herRight = g.her.x + g.her.width / 2 > g.width / 2;

  // o corpo dela: as quinas do lado da borda e da base ficam fora da tela, sem frestas
  const radius = RULES.her.radius * s;
  const b = herBody(g.her);
  const top = b.y < RULES.her.topGap * s ? -radius : b.y;
  const edgeX = clamp(g.herRight ? b.x : b.x + b.width, 0, g.width);
  g.body = g.herRight
    ? { x: edgeX, y: top, width: g.width + radius - edgeX, height: g.height + radius - top, radius }
    : { x: -radius, y: top, width: edgeX + radius, height: g.height + radius - top, radius };
  g.free = g.herRight ? { x: 0, width: edgeX } : { x: edgeX, width: g.width - edgeX };

  // distância a partir da borda mais longe dela
  const X = (u: number) => (g.herRight ? u : g.width - u);
  const laneW = RULES.lane.width * s;
  g.laneWallX = X(laneW);
  g.laneX = X(laneW / 2);
  g.plungerY = g.height - RULES.lane.plungerBottom * s;
  g.centerX = X((laneW + g.free.width) / 2);

  // flippers
  const F = RULES.flipper;
  const half = F.length * s * Math.cos(F.rest) + (F.gap * s) / 2;
  const py = g.height - F.bottom * s;
  const flipper = (side: 1 | -1): Flipper => ({
    side,
    px: g.centerX - side * half,
    py,
    length: F.length * s,
    pivotRadius: F.pivotRadius * s,
    tipRadius: F.tipRadius * s,
    angle: F.rest,
    omega: 0,
    held: false,
  });
  g.flippers = [flipper(1), flipper(-1)];

  // rampas: terminam na superfície de cima do flipper em repouso, sem degrau
  const nx = Math.sin(-F.rest) * F.pivotRadius * s;
  const endY = py - Math.cos(F.rest) * F.pivotRadius * s;
  const endL = g.flippers[0].px + nx;
  const endR = g.flippers[1].px - nx;
  const leftEdge = g.herRight ? g.laneWallX : edgeX;
  const rightEdge = g.herRight ? edgeX : g.laneWallX;
  const run = Math.max(1, endL - leftEdge);
  // a rampa não sobe acima da cabeça dela; numa personagem muito baixa, um poste fecha o vão
  const limit = top > 0 ? endY - (top + radius) : Infinity;
  const rise = Math.max(Math.min(run * RULES.ramp.slope, limit), run * RULES.ramp.minSlope);
  const rampY = endY - rise;
  const needsPost = top > 0 && rampY < top + radius;
  const overlap = needsPost ? 0 : 12 * s; // entra um pouco no corpo dela
  const herSide = g.herRight ? overlap : -overlap;
  const slope = rise / run;
  const seg = (ax: number, ay: number, bx: number, by: number, e: number): Segment => ({ ax, ay, bx, by, e });
  const leftRamp = g.herRight
    ? seg(leftEdge, rampY, endL, endY, RULES.bounce.ramp)
    : seg(leftEdge + herSide, rampY - Math.abs(herSide) * slope, endL, endY, RULES.bounce.ramp);
  const rightRamp = g.herRight
    ? seg(endR, endY, rightEdge + herSide, rampY - Math.abs(herSide) * slope, RULES.bounce.ramp)
    : seg(endR, endY, rightEdge, rampY, RULES.bounce.ramp);
  g.ramps = [leftRamp, rightRamp];

  // canaleta: a cunha fica logo abaixo do placar e a tampa logo abaixo da cunha
  const w = RULES.lane.wedge * s;
  const apex = g.hud.y + g.hud.height + 16 * s;
  const wedgeLow = apex + 2 * w;
  const wallTop = wedgeLow - laneW + RULES.lane.opening * s;
  const W = RULES.bounce.wall;
  const bottom = g.height + 4 * g.ball.radius;
  g.lid = seg(X(laneW), wallTop, X(0), wallTop - laneW * RULES.lane.lidSlope, RULES.bounce.ramp);
  g.walls = [
    leftRamp,
    rightRamp,
    seg(g.flippers[0].px, py, g.flippers[0].px, bottom, RULES.bounce.ramp), // paredes do ralo
    seg(g.flippers[1].px, py, g.flippers[1].px, bottom, RULES.bounce.ramp),
    seg(g.laneWallX, wallTop, g.laneWallX, bottom, W),
    seg(X(0), wedgeLow, X(w), apex + w, W), // a cunha: por baixo desvia, por cima escorre para a mesa
    seg(X(w), apex + w, X(0), apex, W),
  ];
  g.wedgeAt = 5;
  if (needsPost) {
    g.walls.push(seg(edgeX, rampY, edgeX, top + radius, W));
  }
}

// Arranjos por nível: bumpers [a, b] e alvos [a, b, inclinação em graus], em frações do
// campo acima das rampas. O que cair atrás dela ou do placar procura o lugar livre mais perto.
type Arrangement = { bumpers: [number, number][]; targets: [number, number, number][] };
const ARRANGEMENTS: Arrangement[] = [
  {
    // triângulo no meio, alvos em leque no alto (os primeiros de cada lista são os mais fáceis)
    bumpers: [
      [0.5, 0.3],
      [0.37, 0.58],
      [0.63, 0.58],
      [0.2, 0.36],
      [0.8, 0.36],
      [0.5, 0.78],
      [0.1, 0.72],
      [0.9, 0.72],
    ],
    targets: [
      [0.5, 0.52, 0],
      [0.27, 0.86, -22],
      [0.73, 0.86, 22],
      [0.36, 0.1, -12],
      [0.64, 0.1, 12],
      [0.5, 0.05, 0],
      [0.06, 0.5, 90],
      [0.94, 0.5, 90],
      [0.2, 0.14, -30],
      [0.8, 0.14, 30],
    ],
  },
  {
    // dois grupos, um de cada lado, e o corredor do meio livre
    bumpers: [
      [0.22, 0.28],
      [0.32, 0.55],
      [0.14, 0.58],
      [0.78, 0.28],
      [0.68, 0.55],
      [0.86, 0.58],
      [0.5, 0.16],
      [0.5, 0.45],
    ],
    targets: [
      [0.5, 0.68, 0],
      [0.42, 0.3, 90],
      [0.58, 0.3, 90],
      [0.23, 0.84, -25],
      [0.77, 0.84, 25],
      [0.5, 0.04, 0],
      [0.22, 0.06, 0],
      [0.78, 0.06, 0],
      [0.05, 0.3, 90],
      [0.95, 0.3, 90],
    ],
  },
  {
    // arco de bumpers, alvos embaixo dele
    bumpers: [
      [0.14, 0.62],
      [0.26, 0.32],
      [0.42, 0.14],
      [0.58, 0.14],
      [0.74, 0.32],
      [0.86, 0.62],
      [0.5, 0.62],
      [0.33, 0.72],
    ],
    targets: [
      [0.5, 0.36, 0],
      [0.38, 0.45, -30],
      [0.62, 0.45, 30],
      [0.5, 0.85, 0],
      [0.67, 0.85, 30],
      [0.24, 0.6, 90],
      [0.76, 0.6, 90],
      [0.5, 0.03, 0],
      [0.08, 0.2, -45],
      [0.92, 0.2, 45],
    ],
  },
  {
    // grade em ziguezague
    bumpers: [
      [0.16, 0.2],
      [0.5, 0.2],
      [0.84, 0.2],
      [0.33, 0.48],
      [0.67, 0.48],
      [0.16, 0.72],
      [0.84, 0.72],
      [0.5, 0.74],
    ],
    targets: [
      [0.5, 0.46, 90],
      [0.33, 0.78, -30],
      [0.67, 0.78, 30],
      [0.33, 0.14, 45],
      [0.67, 0.14, -45],
      [0.16, 0.46, 0],
      [0.84, 0.46, 0],
      [0.5, 0.02, 0],
      [0.04, 0.06, 45],
      [0.96, 0.06, -45],
    ],
  },
];

/** Um círculo de raio `rad` em (x, y) pode ficar aí? */
function fits(g: Game, x: number, y: number, rad: number, placed: { x: number; y: number; rad: number }[]) {
  const C = RULES.clear;
  const D = g.ball.radius * 2;
  if (
    x - rad < g.free.x + C.border * D ||
    x + rad > g.free.x + g.free.width - C.border * D ||
    y - rad < C.border * D
  ) {
    return false;
  }
  const circleHitsBox = (k: Box, pad: number) => {
    const dx = x - clamp(x, k.x, k.x + k.width);
    const dy = y - clamp(y, k.y, k.y + k.height);
    return Math.hypot(dx, dy) < rad + pad;
  };
  if (circleHitsBox(g.hud, 16 * g.scale) || circleHitsBox(g.her, 16 * g.scale)) {
    return false;
  }
  if (bodyContact(g.body, x, y).distance < rad + C.walls * D) {
    return false;
  }
  for (const s of [...g.walls, g.lid]) {
    if (segmentDistance(s, x, y) < rad + C.walls * D) {
      return false;
    }
  }
  // acima da rampa, nunca embaixo dela, e sem tampar o ar dos flippers
  const ramp = rampYAt(g, x);
  if (ramp !== null && y + rad + C.walls * D > ramp) {
    return false;
  }
  for (const f of g.flippers) {
    if (Math.hypot(x - f.px, y - f.py) < f.length + rad + C.flipper * D) {
      return false;
    }
  }
  return placed.every((p) => Math.hypot(x - p.x, y - p.y) >= rad + p.rad + C.placed * D);
}

/** Procura o ponto livre mais perto de (x, y), em anéis. */
function place(g: Game, x: number, y: number, rad: number, placed: { x: number; y: number; rad: number }[]) {
  if (fits(g, x, y, rad, placed)) {
    return { x, y };
  }
  const stepPx = 26 * g.scale;
  for (let ring = 1; ring <= 22; ring++) {
    const n = 8 + ring * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const px = x + Math.cos(a) * stepPx * ring;
      const py = y + Math.sin(a) * stepPx * ring;
      if (fits(g, px, py, rad, placed)) {
        return { x: px, y: py };
      }
    }
  }
  return null;
}

// Monta os bumpers e os alvos do nível.
function buildLevel(g: Game, rng: () => number) {
  const s = g.scale;
  const a = ARRANGEMENTS[(g.level - 1) % ARRANGEMENTS.length];
  const left = g.free.x;
  const across = g.free.width;
  const top = 60 * s;
  const down = Math.max(g.ramps[0].ay, g.ramps[1].by) - top;
  const jitter = () => (rng() - 0.5) * 0.05;
  const placed: { x: number; y: number; rad: number }[] = [];
  g.bumpers = [];
  g.targets = [];
  const R = RULES.bumper.radius * s;
  for (const [fa, fb] of a.bumpers.slice(0, bumpersAt(g.level))) {
    const p = place(g, left + (fa + jitter()) * across, top + (fb + jitter()) * down, R, placed);
    if (p) {
      placed.push({ ...p, rad: R });
      g.bumpers.push({ x: p.x, y: p.y, radius: R, flash: 0 });
    }
  }
  const half = (RULES.target.length * s) / 2;
  const tr = RULES.target.radius * s;
  for (const [fa, fb, deg] of a.targets.slice(0, targetsAt(g.level))) {
    const p = place(g, left + (fa + jitter()) * across, top + (fb + jitter()) * down, half + tr, placed);
    if (p) {
      placed.push({ ...p, rad: half + tr });
      const c = Math.cos(deg * DEG) * half;
      const n = Math.sin(deg * DEG) * half;
      g.targets.push({
        x: p.x,
        y: p.y,
        radius: tr,
        ax: p.x - c,
        ay: p.y - n,
        bx: p.x + c,
        by: p.y + n,
        e: RULES.target.restitution,
      });
    }
  }
  g.targetsTotal = g.targets.length;
  g.levelAt = g.time;
}

/** A bola volta para a mola. */
function seatBall(g: Game) {
  const b = g.ball;
  b.onPlunger = true;
  b.inLane = true;
  b.vx = 0;
  b.vy = 0;
  b.x = g.laneX;
  b.y = g.plungerY + g.pull * RULES.lane.travel * g.scale - b.radius;
  g.stillFor = 0;
  g.trail.length = 0;
}

/** `her` é a caixa dela e `hud` a do placar, em coordenadas da arena (`arenaLayout`). */
export function createGame(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  rng: () => number = Math.random,
): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    scale: 1,
    her,
    hud,
    body: { ...her, radius: 0 },
    herRight: true,
    free: { x: 0, width },
    centerX: 0,
    walls: [],
    wedgeAt: 0,
    ramps: [
      { ax: 0, ay: 0, bx: 0, by: 0, e: 0 },
      { ax: 0, ay: 0, bx: 0, by: 0, e: 0 },
    ],
    lid: { ax: 0, ay: 0, bx: 0, by: 0, e: 0 },
    laneWallX: 0,
    laneX: 0,
    plungerY: 0,
    pull: 0,
    flippers: [
      { side: 1, px: 0, py: 0, length: 0, pivotRadius: 0, tipRadius: 0, angle: 0, omega: 0, held: false },
      { side: -1, px: 0, py: 0, length: 0, pivotRadius: 0, tipRadius: 0, angle: 0, omega: 0, held: false },
    ],
    ball: { x: 0, y: 0, vx: 0, vy: 0, radius: 0, onPlunger: true, inLane: true },
    bumpers: [],
    targets: [],
    targetsTotal: 0,
    score: 0,
    lives: RULES.lives,
    level: 1,
    pace: 1,
    chain: 0,
    dropped: 0,
    bumps: 0,
    herHits: 0,
    time: 0,
    levelAt: 0,
    acc: 0,
    stillX: 0,
    stillY: 0,
    stillFor: 0,
    herFlash: 0,
    lastHerAt: -Infinity,
    lastFlipperAt: -Infinity,
    trail: [],
    sparks: [],
    popups: [],
    events: [],
  };
  buildTable(g);
  buildLevel(g, rng);
  seatBall(g);
  return g;
}

/**
 * A tela mudou de tamanho (ou ela de lugar): a mesa é refeita para o nível atual, com a
 * bola de volta na mola, sem custar nada. No mesmo tamanho não faz nada.
 */
export function resizeGame(
  g: Game,
  width: number,
  height: number,
  her: Box,
  hud: Box,
  rng: () => number = Math.random,
) {
  if (width <= 0 || height <= 0) {
    return;
  }
  const sameBox = (a: Box, b: Box) =>
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
  if (g.width === width && g.height === height && sameBox(g.her, her) && sameBox(g.hud, hud)) {
    return;
  }
  g.width = width;
  g.height = height;
  g.her = her;
  g.hud = hud;
  g.pull = 0;
  buildTable(g);
  buildLevel(g, rng);
  seatBall(g);
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  g.phase = 'playing';
  g.score = 0;
  g.lives = RULES.lives;
  g.level = 1;
  g.pace = paceAt(1);
  g.chain = 0;
  g.dropped = 0;
  g.bumps = 0;
  g.herHits = 0;
  g.time = 0;
  g.acc = 0;
  g.pull = 0;
  g.herFlash = 0;
  g.lastHerAt = -Infinity;
  g.lastFlipperAt = -Infinity;
  g.sparks.length = 0;
  g.popups.length = 0;
  buildTable(g);
  buildLevel(g, rng);
  seatBall(g);
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function burst(
  g: Game,
  x: number,
  y: number,
  count: number,
  speed: number,
  tone: Spark['tone'],
  rng: () => number,
) {
  for (let i = 0; i < count && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * TAU;
    const v = speed * g.scale * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.6 + 0.4 * rng());
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, tone });
  }
}

function popup(g: Game, x: number, y: number, text: string, bonus = false) {
  if (g.popups.length >= RULES.maxPopups) {
    g.popups.shift();
  }
  g.popups.push({ x, y, text, bonus, ttl: RULES.popupLife, life: RULES.popupLife });
}

/** Cada batida pontuável soma na sequência; o chute do flipper zera. */
function addChain(g: Game) {
  g.chain += 1;
  if (g.chain % RULES.combo.every === 0) {
    g.score += RULES.combo.bonus;
    g.events.push({ kind: 'combo', chain: g.chain });
  }
}

// Reflete a componente normal; devagar, a bola só desliza (não treme na rampa).
function bounce(g: Game, nx: number, ny: number, e: number) {
  const b = g.ball;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) {
    const k = -vn < RULES.bounce.rest * g.scale ? 1 : 1 + e;
    b.vx -= k * vn * nx;
    b.vy -= k * vn * ny;
  }
}

function collideSegment(g: Game, s: Segment) {
  const b = g.ball;
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const t = clamp(((b.x - s.ax) * dx + (b.y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const cx = s.ax + t * dx;
  const cy = s.ay + t * dy;
  const ox = b.x - cx;
  const oy = b.y - cy;
  const d = Math.hypot(ox, oy);
  const r = b.radius + ('radius' in s ? (s as Target).radius : 0);
  if (d >= r) {
    return false;
  }
  const nx = d > 1e-6 ? ox / d : 0;
  const ny = d > 1e-6 ? oy / d : -1;
  b.x = cx + nx * r;
  b.y = cy + ny * r;
  bounce(g, nx, ny, s.e);
  return true;
}

// O flipper: segmento que gira, com o raio afinando do pivô à ponta. O ponto de contato
// anda a ω × braço, e é essa velocidade relativa que entra no impacto.
function collideFlipper(g: Game, f: Flipper) {
  const b = g.ball;
  const tip = flipperTip(f);
  const dx = tip.x - f.px;
  const dy = tip.y - f.py;
  const t = clamp(((b.x - f.px) * dx + (b.y - f.py) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const cx = f.px + t * dx;
  const cy = f.py + t * dy;
  const ox = b.x - cx;
  const oy = b.y - cy;
  const d = Math.hypot(ox, oy);
  const contact = b.radius + f.pivotRadius + t * (f.tipRadius - f.pivotRadius);
  if (d >= contact) {
    return;
  }
  const nx = d > 1e-6 ? ox / d : Math.sin(f.angle) * f.side;
  const ny = d > 1e-6 ? oy / d : -Math.cos(f.angle);
  b.x = cx + nx * contact;
  b.y = cy + ny * contact;
  // velocidade do ponto de contato: perpendicular ao flipper, no sentido do giro
  const arm = f.omega * t * f.length;
  const fx = -f.side * Math.sin(f.angle) * arm;
  const fy = -Math.cos(f.angle) * arm;
  const vn = (b.vx - fx) * nx + (b.vy - fy) * ny;
  if (vn >= 0) {
    return;
  }
  const k = -vn < RULES.bounce.rest * g.scale ? 1 : 1 + RULES.flipper.restitution;
  b.vx -= k * vn * nx;
  b.vy -= k * vn * ny;
  if (f.omega > 0 && g.time - g.lastFlipperAt >= RULES.flipper.kickCooldown) {
    g.lastFlipperAt = g.time;
    g.chain = 0;
    g.events.push({ kind: 'flipper' });
  }
}

function collideBumpers(g: Game, rng: () => number) {
  const b = g.ball;
  for (const k of g.bumpers) {
    const ox = b.x - k.x;
    const oy = b.y - k.y;
    const d = Math.hypot(ox, oy);
    const contact = b.radius + k.radius;
    if (d >= contact) {
      continue;
    }
    const nx = d > 1e-6 ? ox / d : 0;
    const ny = d > 1e-6 ? oy / d : -1;
    b.x = k.x + nx * contact;
    b.y = k.y + ny * contact;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) {
      continue;
    }
    // sai pelo menos a `kick`, um pouco desviada: em cima de um bumper a bola não quica para sempre
    const out = Math.max(-vn * RULES.bounce.wall, RULES.bumper.kick * g.scale * g.pace);
    const a = (rng() - 0.5) * 2 * RULES.bumper.jitter;
    const jx = nx * Math.cos(a) - ny * Math.sin(a);
    const jy = nx * Math.sin(a) + ny * Math.cos(a);
    b.vx += -vn * nx + out * jx;
    b.vy += -vn * ny + out * jy;
    k.flash = RULES.bumper.flash;
    const points = RULES.bumper.points;
    g.score += points;
    g.bumps += 1;
    addChain(g);
    burst(g, b.x, b.y, 5, 130, 'bumper', rng);
    popup(g, k.x, k.y - k.radius, `+${points}`);
    g.events.push({ kind: 'bumper', points });
    return;
  }
}

function clearLevel(g: Game, rng: () => number) {
  const bonus = RULES.clearBonus * g.level;
  g.score += bonus;
  popup(g, g.free.x + g.free.width / 2, g.height * 0.45, `+${bonus}`, true);
  g.level += 1;
  g.pace = paceAt(g.level);
  g.chain = 0;
  g.pull = 0;
  buildLevel(g, rng);
  seatBall(g);
  g.events.push({ kind: 'levelUp', level: g.level });
}

function collideTargets(g: Game, rng: () => number) {
  for (let i = 0; i < g.targets.length; i++) {
    const k = g.targets[i];
    if (!collideSegment(g, k)) {
      continue;
    }
    g.targets.splice(i, 1);
    const points = RULES.target.points;
    g.score += points;
    g.dropped += 1;
    addChain(g);
    burst(g, k.x, k.y, 12, 170, 'target', rng);
    popup(g, k.x, k.y, `+${points}`);
    g.events.push({ kind: 'target', points });
    if (g.targets.length === 0) {
      clearLevel(g, rng);
    }
    return;
  }
}

// Ela, o rebatedor gigante: a bola sai sempre com pelo menos `kick` na normal. Em cima
// dela vai para o lado livre; do lado, sobe um pouco. Ela não sai do lugar.
function collideHer(g: Game, rng: () => number) {
  const b = g.ball;
  const c = bodyContact(g.body, b.x, b.y);
  if (c.distance >= b.radius) {
    return;
  }
  b.x += c.nx * (b.radius - c.distance);
  b.y += c.ny * (b.radius - c.distance);
  const vn = b.vx * c.nx + b.vy * c.ny;
  if (vn >= 0) {
    return;
  }
  const k = g.scale * g.pace;
  const out = Math.max(-vn * RULES.bounce.wall, RULES.her.kick * k);
  b.vx += (out - vn) * c.nx;
  b.vy += (out - vn) * c.ny;
  if (c.ny < -0.5) {
    b.vx += (g.herRight ? -1 : 1) * RULES.her.assistFree * k;
  } else {
    b.vy -= RULES.her.assistUp * k;
  }
  g.herFlash = 0.2;
  burst(g, b.x, b.y, 8, 190, 'her', rng);
  if (g.time - g.lastHerAt >= RULES.her.cooldown) {
    g.lastHerAt = g.time;
    const points = RULES.her.points;
    g.score += points;
    g.herHits += 1;
    addChain(g);
    popup(g, b.x, b.y, `+${points}`);
    g.events.push({ kind: 'hit', points });
  }
}

function collideBorders(g: Game) {
  const b = g.ball;
  const r = b.radius;
  const e = RULES.bounce.wall;
  if (b.x < r) {
    b.x = r;
    bounce(g, 1, 0, e);
  } else if (b.x > g.width - r) {
    b.x = g.width - r;
    bounce(g, -1, 0, e);
  }
  if (b.y < r) {
    b.y = r;
    bounce(g, 0, 1, e);
  }
}

function loseBall(g: Game, rng: () => number) {
  g.lives -= 1;
  g.chain = 0;
  burst(g, g.ball.x, g.height, 16, 140, 'lost', rng);
  g.pull = 0;
  if (g.lives <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
    return;
  }
  seatBall(g);
  g.events.push({ kind: 'lifeLost', lives: g.lives });
}

function moveFlippers(g: Game, input: Input, h: number) {
  const F = RULES.flipper;
  for (const f of g.flippers) {
    const held = f.side === 1 ? input.left : input.right;
    if (held && !f.held) {
      g.events.push({ kind: 'flip' });
    }
    f.held = held;
    const before = f.angle;
    f.angle = held
      ? Math.min(F.up, f.angle + F.upSpeed * g.pace * h)
      : Math.max(F.rest, f.angle - F.downSpeed * g.pace * h);
    f.omega = (f.angle - before) / h;
  }
}

// A bola quase parada (não sai de um círculo pequeno) por alguns segundos leva um
// empurrão para cima e para o centro da mesa.
function watchStill(g: Game, h: number) {
  const b = g.ball;
  if (Math.hypot(b.x - g.stillX, b.y - g.stillY) > RULES.still.radius * g.scale) {
    g.stillX = b.x;
    g.stillY = b.y;
    g.stillFor = 0;
    return;
  }
  g.stillFor += h;
  if (g.stillFor >= RULES.still.time) {
    const k = RULES.still.nudge * g.scale * g.pace;
    b.vx = (g.centerX < b.x ? -0.5 : 0.5) * k;
    b.vy = -k;
    g.stillFor = 0;
    g.events.push({ kind: 'nudge' });
  }
}

/** Um sub-passo fixo da mesa. */
function substep(g: Game, input: Input, h: number, rng: () => number) {
  moveFlippers(g, input, h);
  const b = g.ball;

  // na mola: segurar puxa, soltar lança
  if (b.onPlunger) {
    if (input.launch) {
      g.pull = Math.min(1, g.pull + h / RULES.lane.pullTime);
    } else if (g.pull >= RULES.lane.minPull) {
      b.onPlunger = false;
      b.vy = -launchSpeed(g, g.pull);
      g.pull = 0;
      g.events.push({ kind: 'launch' });
    } else {
      g.pull = 0;
    }
    if (b.onPlunger) {
      b.y = g.plungerY + g.pull * RULES.lane.travel * g.scale - b.radius;
      return;
    }
  }

  b.vy += RULES.gravity * g.scale * g.pace * g.pace * h;
  b.x += b.vx * h;
  b.y += b.vy * h;

  collideBorders(g);
  for (const s of g.walls) {
    collideSegment(g, s);
  }
  if (!b.inLane) {
    collideSegment(g, g.lid);
  }
  for (const f of g.flippers) {
    collideFlipper(g, f);
  }
  collideBumpers(g, rng);
  collideHer(g, rng);
  collideTargets(g, rng);
  if (b.onPlunger) {
    return; // o nível acabou de mudar
  }
  collideBorders(g);

  const max = RULES.maxSpeed * g.scale;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > max) {
    b.vx *= max / speed;
    b.vy *= max / speed;
  }

  if (b.inLane) {
    if (b.vy > 0 && b.y + b.radius >= g.plungerY) {
      seatBall(g); // não chegou à mesa: volta para a mola, sem custar nada
      return;
    }
    // saiu por cima da tampa ou já passou da parede: a tampa fecha
    const dx = g.lid.bx - g.lid.ax;
    const t = clamp((b.x - g.lid.ax) / (dx || 1), 0, 1);
    const lidY = g.lid.ay + t * (g.lid.by - g.lid.ay);
    const past = g.herRight ? b.x - b.radius > g.laneWallX : b.x + b.radius < g.laneWallX;
    if (b.y + b.radius * 1.3 < lidY || past) {
      b.inLane = false;
      g.stillFor = 0;
    }
    return;
  }

  watchStill(g, h);
  if (b.y - b.radius > g.height) {
    loseBall(g, rng);
  }
}

/** Avança `dt` segundos. Fora de uma partida em andamento, só os efeitos se mexem. */
export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  for (let i = g.sparks.length - 1; i >= 0; i--) {
    const s = g.sparks[i];
    s.ttl -= dt;
    if (s.ttl <= 0) {
      g.sparks.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  for (let i = g.popups.length - 1; i >= 0; i--) {
    const p = g.popups[i];
    p.ttl -= dt;
    p.y -= 40 * g.scale * dt;
    if (p.ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  g.herFlash = Math.max(0, g.herFlash - dt);
  for (const k of g.bumpers) {
    k.flash = Math.max(0, k.flash - dt);
  }
  const h = 1 / RULES.substepHz;
  g.acc += dt;
  while (g.acc >= h && g.phase === 'playing') {
    g.acc -= h;
    substep(g, input, h, rng);
  }
  const b = g.ball;
  if (!b.onPlunger) {
    g.trail.push({ x: b.x, y: b.y });
    if (g.trail.length > RULES.trail) {
      g.trail.shift();
    }
  }
}
