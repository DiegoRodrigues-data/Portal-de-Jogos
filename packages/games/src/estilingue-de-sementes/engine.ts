// Motor do Estilingue de Sementes: puxe o estilingue e solte para lançar sementes em
// arco até os buracos da terra, que viram brotos. TypeScript puro; o desenho fica em
// render.ts.
//
// Regras: a semente sai com velocidade proporcional ao quanto se puxou (até
// `maxPull`) e cai pela gravidade; nas fases altas o vento empurra de lado e um
// cupinzeiro fica no caminho dos tiros baixos. Cair num buraco planta (100 pontos e até
// 50 pela pontaria no meio); cair fora, bater no cupinzeiro, no Guará ou sair da tela
// perde a semente. Cada fase traz `holes` buracos e sementes para eles mais `extra`;
// plantar todos passa de fase (50 por semente que sobrou). Faltando semente, a partida
// acaba. Depois de `stages.length` fases, o canteiro está completo. Nas fases fáceis,
// enquanto se puxa, aparecem os primeiros pontos da trajetória.
//
// O campo escala com a tela: gravidade e velocidade máxima saem da largura do campo,
// então o tempo de voo e o alcance (em fração do campo) são os mesmos em todo aparelho.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';

export type Phase = 'start' | 'playing' | 'paused' | 'over' | 'won';
export type Input = { up: boolean; down: boolean; left: boolean; right: boolean };

export type Stage = {
  holes: number;
  /** Largura do buraco em px (numa tela de 700 de altura). */
  hole: number;
  /** Vento máximo, em fração da gravidade (o sinal é sorteado). */
  wind: number;
  /** Altura do cupinzeiro, em px (0: sem). */
  mound: number;
  /** Pontos de trajetória mostrados enquanto se puxa. */
  preview: number;
};

export const RULES = {
  stages: [
    { holes: 2, hole: 78, wind: 0, mound: 0, preview: 14 },
    { holes: 3, hole: 74, wind: 0, mound: 0, preview: 14 },
    { holes: 3, hole: 70, wind: 0, mound: 90, preview: 12 },
    { holes: 3, hole: 66, wind: 0.04, mound: 110, preview: 8 },
    { holes: 4, hole: 62, wind: 0.06, mound: 120, preview: 6 },
    { holes: 4, hole: 60, wind: 0.08, mound: 140, preview: 5 },
    { holes: 4, hole: 56, wind: 0.1, mound: 150, preview: 0 },
    { holes: 5, hole: 54, wind: 0.12, mound: 160, preview: 0 },
    { holes: 5, hole: 52, wind: 0.14, mound: 170, preview: 0 },
    { holes: 5, hole: 50, wind: 0.16, mound: 180, preview: 0 },
  ] as Stage[],
  /** Sementes a mais por fase, além de uma por buraco. */
  extra: 2,
  /** Gravidade em fração da largura do campo por s² e alcance máximo (a 45°) em larguras. */
  gravity: 0.9,
  reach: 1.35,
  /** Puxada máxima e mínima (fração da máxima) para lançar, e o raio da semente (px numa tela de 700). */
  maxPull: 120,
  minPower: 0.12,
  seed: 9,
  /** Altura do estilingue sobre o chão (px numa tela de 700) e o chão na fração da altura. */
  slingHeight: 95,
  ground: 0.86,
  /** Pontos por buraco, bônus pela pontaria e por semente que sobrou. */
  plantPoints: 100,
  aimBonus: 50,
  leftoverPoints: 50,
  /** Teclado: graus por segundo e potência por segundo. */
  turnSpeed: 50,
  powerSpeed: 0.6,
  minAngle: 5,
  maxAngle: 85,
  /** Intervalo entre os pontos da trajetória mostrada (s). */
  previewStep: 0.07,
  phasePause: 1.4,
  herGap: 10,
  maxDt: 0.033,
};

export type Hole = { x: number; width: number; planted: boolean; grow: number };
export type Shot = { x: number; y: number; vx: number; vy: number; t: number };
export type Landing = 'hole' | 'ground' | 'mound' | 'her' | 'out';
export type Mark = { x: number; y: number; ttl: number; kind: Landing };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'shoot'; power: number }
  | { kind: 'plant'; points: number; accuracy: number }
  | { kind: 'miss'; where: Landing }
  | { kind: 'phase'; level: number; bonus: number }
  | { kind: 'level'; level: number }
  | { kind: 'over' }
  | { kind: 'won' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  seed: number;
  level: number;
  stage: Stage;
  holes: Hole[];
  /** Cupinzeiro: centro na base, meia largura e altura (0: sem). */
  mound: { x: number; half: number; height: number };
  /** Vento em px/s² (positivo: para a direita). */
  wind: number;
  seeds: number;
  shot: Shot | null;
  marks: Mark[];
  /** Mira: ângulo em graus (0 deitado, 90 para cima) e potência 0..1. */
  angle: number;
  power: number;
  /** Puxando com o dedo/mouse: onde começou e onde está (px da arena). */
  pull: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
  score: number;
  planted: number;
  shots: number;
  /** Soma da pontaria (0..1) de cada buraco plantado, para a média. */
  accuracy: number;
  /** Festa de fim de fase (s). */
  between: number;
  time: number;
  levelTime: number;
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const levelCount = () => RULES.stages.length;

/** Escala do campo: as medidas em px de RULES são para uma tela de 700 de altura. */
export const unit = (g: { height: number }) => g.height / 700;

export const groundY = (g: { height: number }) => g.height * RULES.ground;

/** Ponto de descanso do estilingue (de onde a semente sai). */
export function slingPoint(g: { width: number; height: number }): { x: number; y: number } {
  return { x: Math.max(60, g.width * 0.07), y: groundY(g) - RULES.slingHeight * unit(g) };
}

/** Fim do campo: antes do corpo dele (ou da tela). */
export function fieldEnd(g: { width: number; her: Box }): number {
  const right = g.her.x + g.her.width / 2 > g.width / 2;
  return right ? g.her.x - RULES.herGap : g.width;
}

const fieldWidth = (g: Game) => fieldEnd(g) - slingPoint(g).x;
export const gravity = (g: Game) => RULES.gravity * fieldWidth(g);
/** Velocidade com a potência máxima: a 45° vai a `reach` larguras do campo. */
export const maxSpeed = (g: Game) => Math.sqrt(RULES.reach * fieldWidth(g) * gravity(g));

/** A fase ajustada pela idade: para os menores, buracos maiores, mais trajetória à mostra e menos vento. */
export function stageFor(level: number, tuning: AgeTuning = NO_TUNING): Stage {
  const s = RULES.stages[Math.max(0, Math.min(RULES.stages.length - 1, level - 1))];
  if (tuning.size <= 1) {
    return s;
  }
  return { ...s, hole: s.hole * tuning.size, wind: s.wind / tuning.size, preview: Math.max(s.preview, 10) };
}

/** Sementes por fase (os menores ganham uma a mais). */
export const seedsFor = (stage: Stage, tuning: AgeTuning) =>
  stage.holes + RULES.extra + (tuning.size > 1 ? 1 : 0);

export function createGame(width: number, height: number, her: Box, tuning: AgeTuning = NO_TUNING): Game {
  const g = {
    phase: 'start',
    width,
    height,
    her,
    seed: 1,
    level: 1,
    holes: [],
    mound: { x: 0, half: 0, height: 0 },
    wind: 0,
    seeds: 0,
    shot: null,
    marks: [],
    angle: 45,
    power: 0.6,
    pull: null,
    score: 0,
    planted: 0,
    shots: 0,
    accuracy: 0,
    between: 0,
    time: 0,
    levelTime: 0,
    tuning,
    events: [],
  } as unknown as Game;
  loadLevel(g, 1);
  return g;
}

/** A tela mudou: a fase é refeita no novo campo (os buracos já plantados continuam plantados). */
export function resizeGame(g: Game, width: number, height: number, her: Box) {
  const planted = g.holes.map((h) => h.planted);
  Object.assign(g, { width, height, her });
  layoutLevel(g);
  g.holes.forEach((h, i) => (h.planted = planted[i] ?? false));
}

function layoutLevel(g: Game) {
  const rng = mulberry32(g.seed * 43 + g.level * 7907);
  const s = g.stage;
  const k = unit(g);
  const sling = slingPoint(g);
  const end = fieldEnd(g);
  const w = end - sling.x;
  const width = s.hole * k;
  const lo = sling.x + w * 0.3;
  const hi = end - width / 2 - 12 * k;
  // buracos espalhados: cada um numa faixa do campo, sorteado dentro dela
  const band = (hi - lo) / s.holes;
  g.holes = Array.from({ length: s.holes }, (_, i) => ({
    x: lo + band * i + width / 2 + rng() * Math.max(0, band - width),
    width,
    planted: false,
    grow: 0,
  }));
  if (s.mound > 0) {
    const first = Math.min(...g.holes.map((h) => h.x - h.width / 2));
    // longe o bastante do primeiro buraco para ele não ficar na "sombra" do cupinzeiro
    const height = s.mound * k;
    const left = sling.x + w * 0.12;
    const right = Math.max(left, first - height - 40 * k);
    g.mound = { x: left + rng() * (right - left), half: 34 * k, height };
  } else {
    g.mound = { x: 0, half: 0, height: 0 };
  }
  g.wind = s.wind > 0 ? (rng() < 0.5 ? -1 : 1) * s.wind * (0.6 + 0.4 * rng()) * gravity(g) : 0;
}

function loadLevel(g: Game, level: number) {
  g.level = level;
  g.stage = stageFor(level, g.tuning);
  g.seeds = seedsFor(g.stage, g.tuning);
  g.shot = null;
  g.pull = null;
  g.between = 0;
  g.levelTime = 0;
  layoutLevel(g);
}

export function startMatch(g: Game, seed: number) {
  g.seed = seed;
  g.phase = 'playing';
  g.score = 0;
  g.planted = 0;
  g.shots = 0;
  g.accuracy = 0;
  g.marks = [];
  g.time = 0;
  g.angle = 45;
  g.power = 0.6;
  g.events = [{ kind: 'start' }];
  loadLevel(g, 1);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
    g.pull = null;
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

const canShoot = (g: Game) => g.phase === 'playing' && !g.shot && g.between === 0 && g.seeds > 0;

/** Velocidade de lançamento para uma mira (graus) e potência (0..1). */
export function launchVelocity(g: Game, angle: number, power: number): { vx: number; vy: number } {
  const v = maxSpeed(g) * Math.max(0, Math.min(1, power));
  const a = (angle * Math.PI) / 180;
  return { vx: Math.cos(a) * v, vy: -Math.sin(a) * v };
}

/** Lança com a mira atual (teclado) ou a dada. Devolve se lançou. */
export function shoot(g: Game, angle = g.angle, power = g.power): boolean {
  if (!canShoot(g) || power < RULES.minPower) {
    return false;
  }
  const p = slingPoint(g);
  const v = launchVelocity(g, angle, power);
  g.shot = { x: p.x, y: p.y, vx: v.vx, vy: v.vy, t: 0 };
  g.seeds -= 1;
  g.shots += 1;
  g.angle = angle;
  g.power = power;
  g.events.push({ kind: 'shoot', power });
  return true;
}

/** A mira que sai de uma puxada (de `from` até `to`): para o lado oposto, mais forte quanto mais longe. */
export function aimFromPull(g: Game, from: { x: number; y: number }, to: { x: number; y: number }) {
  const dx = from.x - to.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  const power = Math.min(1, len / (RULES.maxPull * unit(g)));
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (dx < 0) {
    // puxou para o lado errado: vai para cima
    angle = RULES.maxAngle;
  }
  angle = Math.max(RULES.minAngle, Math.min(RULES.maxAngle, angle));
  return { angle, power };
}

/** Dedo ou mouse: começa a puxar. */
export function pullStart(g: Game, x: number, y: number) {
  if (canShoot(g)) {
    g.pull = { from: { x, y }, to: { x, y } };
  }
}

export function pullMove(g: Game, x: number, y: number) {
  if (g.pull) {
    g.pull.to = { x, y };
    const a = aimFromPull(g, g.pull.from, g.pull.to);
    g.angle = a.angle;
    g.power = a.power;
  }
}

/** Soltou: lança se puxou o bastante. */
export function pullRelease(g: Game): boolean {
  const p = g.pull;
  g.pull = null;
  if (!p) {
    return false;
  }
  const a = aimFromPull(g, p.from, p.to);
  return shoot(g, a.angle, a.power);
}

/** Onde a semente (x, y) bate, se bate: chão (buraco ou não), cupinzeiro, Guará ou fora. */
function hitTest(g: Game, x: number, y: number): Landing | null {
  const r = RULES.seed * unit(g);
  if (x < -r || x > g.width + r) {
    return 'out';
  }
  const m = g.mound;
  if (m.height > 0 && Math.abs(x - m.x) < m.half + r) {
    // cúpula: mais baixa nas beiradas
    const k = 1 - ((x - m.x) / (m.half + r)) ** 2;
    if (y > groundY(g) - m.height * Math.sqrt(Math.max(0, k)) - r) {
      return 'mound';
    }
  }
  const h = g.her;
  if (x + r > h.x && x - r < h.x + h.width && y + r > h.y && y - r < h.y + h.height) {
    return 'her';
  }
  if (y >= groundY(g)) {
    return holeAt(g, x) ? 'hole' : 'ground';
  }
  return null;
}

/** O buraco ainda vazio que pega a semente que cai em `x`. */
function holeAt(g: Game, x: number): Hole | null {
  const r = RULES.seed * unit(g);
  return g.holes.find((h) => !h.planted && Math.abs(x - h.x) <= h.width / 2 + r * 0.5) ?? null;
}

/** Um passo de física (Euler semi-implícito) da semente. */
function advance(g: Game, s: Shot, dt: number) {
  s.vx += g.wind * dt;
  s.vy += gravity(g) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.t += dt;
}

/**
 * Para onde vai um tiro, sem mexer na partida: onde cai e no quê (o piloto e os testes
 * usam; o jogo anda pelo mesmo `advance`, com passos do mesmo tamanho).
 */
export function simulateShot(
  g: Game,
  angle: number,
  power: number,
  dt = 1 / 120,
): { x: number; where: Landing } {
  const p = slingPoint(g);
  const v = launchVelocity(g, angle, power);
  const s: Shot = { x: p.x, y: p.y, vx: v.vx, vy: v.vy, t: 0 };
  for (let i = 0; i < 20000; i++) {
    advance(g, s, dt);
    const hit = hitTest(g, s.x, s.y);
    if (hit) {
      return { x: s.x, where: hit };
    }
  }
  return { x: s.x, where: 'out' };
}

/** Os primeiros pontos da trajetória da mira atual (para as fases fáceis). */
export function previewPoints(g: Game): { x: number; y: number }[] {
  const n = g.stage.preview;
  if (n <= 0 || g.power < RULES.minPower) {
    return [];
  }
  const p = slingPoint(g);
  const v = launchVelocity(g, g.angle, g.power);
  const s: Shot = { x: p.x, y: p.y, vx: v.vx, vy: v.vy, t: 0 };
  const points: { x: number; y: number }[] = [];
  const sub = 6;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < sub; k++) {
      advance(g, s, RULES.previewStep / sub);
    }
    if (hitTest(g, s.x, s.y)) {
      break;
    }
    points.push({ x: s.x, y: s.y });
  }
  return points;
}

function land(g: Game, s: Shot, where: Landing) {
  g.shot = null;
  const y = where === 'ground' || where === 'hole' ? groundY(g) : s.y;
  g.marks.push({ x: s.x, y, ttl: 1.2, kind: where });
  if (where === 'hole') {
    const h = holeAt(g, s.x)!;
    h.planted = true;
    const accuracy = Math.max(0, 1 - Math.abs(s.x - h.x) / (h.width / 2));
    const points = RULES.plantPoints + Math.round(RULES.aimBonus * accuracy);
    g.score += points;
    g.planted += 1;
    g.accuracy += accuracy;
    g.events.push({ kind: 'plant', points, accuracy });
    if (g.holes.every((k) => k.planted)) {
      const bonus = g.seeds * RULES.leftoverPoints;
      g.score += bonus;
      g.between = RULES.phasePause;
      g.events.push({ kind: 'phase', level: g.level, bonus });
    }
  } else {
    g.events.push({ kind: 'miss', where });
  }
  if (g.seeds === 0 && g.between === 0) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

/** Um quadro: o teclado mexe a mira, a semente voa (devagar para os menores), os brotos crescem. */
export function step(g: Game, input: Input, frame: number) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.levelTime += dt;
  const turn = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const pow = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (!g.pull && (turn || pow)) {
    g.angle = Math.max(RULES.minAngle, Math.min(RULES.maxAngle, g.angle + turn * RULES.turnSpeed * dt));
    g.power = Math.max(RULES.minPower, Math.min(1, g.power + pow * RULES.powerSpeed * dt));
  }
  for (const h of g.holes) {
    if (h.planted) {
      h.grow = Math.min(1, h.grow + dt / 0.8);
    }
  }
  for (const m of g.marks) {
    m.ttl -= dt;
  }
  g.marks = g.marks.filter((m) => m.ttl > 0);
  const s = g.shot;
  if (s) {
    // passos fixos e pequenos: o voo é o mesmo de simulateShot
    let left = dt * g.tuning.pace;
    const h = 1 / 120;
    while (left > 1e-9 && g.shot) {
      const d = Math.min(h, left);
      advance(g, s, d);
      left -= d;
      const hit = hitTest(g, s.x, s.y);
      if (hit) {
        land(g, s, hit);
      }
    }
  }
  if (g.between > 0) {
    g.between = Math.max(0, g.between - dt);
    if (g.between === 0) {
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

/**
 * A melhor mira para cair em `x` (busca nos ângulos e potências): o piloto automático
 * usa, e os testes conferem que todo buraco é alcançável.
 */
export function aimAt(g: Game, x: number): { angle: number; power: number; error: number } {
  let best = { angle: 45, power: 0.5, error: Infinity };
  for (let angle = 15; angle <= 80; angle += 5) {
    let lo = RULES.minPower;
    let hi = 1;
    // a distância cresce com a potência: busca binária, conferindo que não bate antes
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      const r = simulateShot(g, angle, mid);
      if (r.where === 'mound' || r.x < x) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const power = (lo + hi) / 2;
    const r = simulateShot(g, angle, power);
    const error = r.where === 'hole' || r.where === 'ground' ? Math.abs(r.x - x) : Infinity;
    if (
      error < best.error - 0.5 ||
      (error < best.error + 0.5 && Math.abs(angle - 45) < Math.abs(best.angle - 45))
    ) {
      best = { angle, power, error };
    }
  }
  return best;
}
