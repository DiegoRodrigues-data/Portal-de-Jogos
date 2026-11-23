// Motor da Torre de Cupinzeiro: blocos de barro vêm balançando pendurados num cipó;
// tocar solta o bloco, que cai em cima da torre. O pedaço que fica para fora do bloco de
// baixo se solta e cai, e a torre fica mais estreita. Soltar bem em cima (dentro da folga)
// encaixa perfeito; três perfeitos seguidos e os cupins alargam o bloco de volta. Errar a
// torre inteira custa um coração. A torre cresce, a câmera sobe e o balanço acelera.
// TypeScript puro e determinístico: relógio por `dt`, aleatoriedade por `rng`.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export const RULES = {
  lives: 3,
  /** Maior passo de tempo (uma engasgada da janela não atravessa a torre). */
  maxDt: 0.05,

  // blocos
  blockHeight: 34,
  /** Largura do primeiro bloco (× `tuning.size`), limitada pelo espaço livre. */
  baseWidth: 190,
  /** Folga do encaixe perfeito, em px (× `tuning.size`): o bloco se alinha sozinho. */
  perfectTol: 8,
  /** Menos que isto de apoio e o bloco escorrega: conta como erro. */
  minOverlap: 6,
  /** Perfeitos seguidos para os cupins alargarem o bloco, e quanto alargam. */
  regrowEvery: 3,
  regrow: 16,

  // balanço
  /** Segundos de um vaivém completo no começo, quanto encurta por nível e o mínimo (÷ `tuning.pace`). */
  periodStart: 3.4,
  periodDecay: 0.93,
  periodMin: 2,
  /** Até onde o bloco vai de cada lado da torre. */
  swingReach: 220,
  /** Andares por nível. */
  perLevel: 5,
  /** Margem do bloco até a borda da tela, o corpo do mascote e o placar. */
  margin: 12,

  // queda
  /** Altura de onde o bloco cai, acima do topo da torre. */
  dropHeight: 170,
  gravity: 2200,
  /** Espera depois de assentar, antes do próximo bloco aparecer. */
  nextDelay: 0.45,

  // câmera: o topo da torre fica nesta fração da altura da tela (ou mais baixo, para o
  // bloco que balança passar por baixo do placar)
  topLine: 0.58,
  cameraSpeed: 6,

  // chão: altura acima da base da tela
  groundFromBottom: 26,

  // efeitos
  chunkLife: 2.2,
  popLife: 0.9,
  flashTime: 0.25,
  hurtTime: 0.6,
};

/** Um andar da torre: centro e largura (o andar `i` fica a `i × blockHeight` do chão). */
export type Floor = { x: number; width: number; tint: number };

/** Pedaço que se soltou (ou o bloco inteiro que errou): cai girando, só enfeite. */
export type Chunk = {
  x: number;
  /** Altura da base acima do chão, como os andares (sobe para cima). */
  h: number;
  width: number;
  vx: number;
  vh: number;
  angle: number;
  spin: number;
  ttl: number;
  tint: number;
};

export type Pop = { x: number; h: number; label: 'perfect' | 'regrow'; ttl: number };

/** O bloco da vez: balançando no cipó, caindo, ou esperando aparecer. */
export type Block = {
  state: 'swing' | 'fall' | 'wait';
  x: number;
  /** Altura da base acima do chão. */
  h: number;
  width: number;
  vh: number;
  /** Fase do balanço (rad). */
  phase: number;
  /** Centro e meia-largura do vaivém. */
  mid: number;
  amp: number;
  wait: number;
  tint: number;
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'drop' }
  | { kind: 'place'; perfect: boolean; cut: number; floors: number }
  | { kind: 'regrow'; width: number }
  | { kind: 'miss' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Corpo do mascote e placar (coordenadas da arena): o bloco não passa por cima deles. */
  her: Box;
  hud: Box;
  groundY: number;
  /** Centro da base da torre. */
  baseX: number;
  floors: Floor[];
  block: Block;
  /** Quanto a câmera subiu (px): a torre desce na tela. */
  cam: number;

  lives: number;
  level: number;
  /** Andares de pé (a métrica: altura). */
  score: number;
  perfects: number;
  streak: number;
  bestStreak: number;
  drops: number;
  misses: number;
  time: number;

  chunks: Chunk[];
  pops: Pop[];
  flash: number;
  hurt: number;
  /** Ajuste pela idade (shared/age): para os menores, balanço mais lento e bloco mais largo. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Segundos de um vaivém no nível; `tuning.pace` < 1 deixa mais lento. */
export const periodFor = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.periodMin, RULES.periodStart * Math.pow(RULES.periodDecay, level - 1)) / tuning.pace;

/** Folga do encaixe perfeito. */
export const perfectTol = (tuning: AgeTuning = NO_TUNING) => RULES.perfectTol * tuning.size;

/** Nível em que o balanço para de acelerar. */
export function capLevel(tuning: AgeTuning = NO_TUNING): number {
  let level = 1;
  while (periodFor(level, tuning) > RULES.periodMin / tuning.pace + 1e-9) {
    level++;
  }
  return level;
}

/** Largura do primeiro bloco: a da regra, sem passar do espaço ao lado do mascote. */
export function baseWidth(g: Game): number {
  const free = freeSpan(g, g.groundY - RULES.blockHeight, g.groundY);
  return Math.max(60, Math.min(RULES.baseWidth * g.tuning.size, free.max - free.min - 2 * RULES.margin));
}

/** Y na tela da altura `h` acima do chão. */
export const screenY = (g: Game, h: number) => g.groundY - h + g.cam;

/** Altura do topo da torre. */
export const towerTop = (g: Game) => g.floors.length * RULES.blockHeight;

/** O andar de cima (o primeiro é o alicerce, de pé desde o começo). */
export const topFloor = (g: Game) => g.floors[g.floors.length - 1];

/** Faixa horizontal livre entre `top` e `bottom` (y da tela): sem o mascote e sem o placar. */
export function freeSpan(g: Game, top: number, bottom: number): { min: number; max: number } {
  let min = 0;
  let max = g.width;
  for (const box of [g.her, g.hud]) {
    if (box.y < bottom && box.y + box.height > top) {
      // o obstáculo ocupa o lado mais perto dele
      if (box.x + box.width / 2 > g.width / 2) {
        max = Math.min(max, box.x);
      } else {
        min = Math.max(min, box.x + box.width);
      }
    }
  }
  return { min, max };
}

function layoutField(g: Game) {
  g.groundY = g.height - RULES.groundFromBottom;
  const free = freeSpan(g, g.groundY - RULES.blockHeight * 3, g.groundY);
  g.baseX = (free.min + free.max) / 2;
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
    groundY: 0,
    baseX: 0,
    floors: [],
    block: { state: 'wait', x: 0, h: 0, width: 0, vh: 0, phase: 0, mid: 0, amp: 0, wait: 0, tint: 0 },
    cam: 0,
    lives: RULES.lives,
    level: 1,
    score: 0,
    perfects: 0,
    streak: 0,
    bestStreak: 0,
    drops: 0,
    misses: 0,
    time: 0,
    chunks: [],
    pops: [],
    flash: 0,
    hurt: 0,
    tuning,
    events: [],
  };
  layoutField(g);
  g.floors = [{ x: g.baseX, width: baseWidth(g), tint: 0 }];
  return g;
}

/** A tela mudou de tamanho: refaz o chão e o centro; a torre vai junto. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  const oldBase = g.baseX;
  Object.assign(g, { width, height, her, hud });
  layoutField(g);
  const dx = g.baseX - oldBase;
  if (g.phase === 'start') {
    g.floors = [{ x: g.baseX, width: baseWidth(g), tint: 0 }];
    return;
  }
  for (const f of g.floors) {
    f.x += dx;
  }
  g.block.x += dx;
  g.block.mid += dx;
  aimSwing(g);
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    cam: 0,
    lives: RULES.lives,
    level: 1,
    score: 0,
    perfects: 0,
    streak: 0,
    bestStreak: 0,
    drops: 0,
    misses: 0,
    time: 0,
    chunks: [],
    pops: [],
    flash: 0,
    hurt: 0,
    events: [{ kind: 'start' }],
  });
  layoutField(g);
  g.floors = [{ x: g.baseX, width: baseWidth(g), tint: 0 }];
  newBlock(g, rng, 0.6);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Faixa do vaivém (centro `mid` ± `amp`) para um bloco de `width` na altura `h`, com a câmera já parada. */
export function swingRange(g: Game, h: number, width: number): { mid: number; amp: number } {
  const cam = cameraGoal(g);
  const top = g.groundY - h - RULES.blockHeight + cam;
  const free = freeSpan(g, top - RULES.margin, top + RULES.blockHeight + RULES.margin);
  const tx = topFloor(g).x;
  // até `swingReach` de cada lado da torre, sem sair da tela nem passar no mascote ou no placar
  let lo = Math.max(free.min + RULES.margin + width / 2, tx - RULES.swingReach);
  let hi = Math.min(free.max - RULES.margin - width / 2, tx + RULES.swingReach);
  // a faixa sempre passa sobre a torre
  lo = Math.min(lo, tx);
  hi = Math.max(hi, tx);
  return { mid: (lo + hi) / 2, amp: (hi - lo) / 2 };
}

function aimSwing(g: Game) {
  const b = g.block;
  Object.assign(b, swingRange(g, b.h, b.width));
}

/** Y da tela em que fica o topo da torre alta: o bloco que balança logo acima não encosta no placar. */
export const topLineY = (g: Game) =>
  Math.max(
    g.height * RULES.topLine,
    g.hud.y + g.hud.height + RULES.margin + RULES.dropHeight + RULES.blockHeight,
  );

/** Câmera alvo: o topo da torre não passa da linha do topo. */
export const cameraGoal = (g: Game) => Math.max(0, towerTop(g) - (g.groundY - topLineY(g)));

function newBlock(g: Game, rng: () => number, wait = RULES.nextDelay) {
  const top = topFloor(g);
  g.block = {
    state: 'wait',
    x: 0,
    h: towerTop(g) + RULES.dropHeight,
    width: top.width,
    vh: 0,
    // começa num dos lados, para não cair em cima sem esperar
    phase: rng() < 0.5 ? -Math.PI / 2 : Math.PI / 2,
    mid: 0,
    amp: 0,
    wait,
    tint: 1 + Math.floor(rng() * 4),
  };
}

/** Solta o bloco que balança (tocar, espaço, Enter, ↓). Diz se soltou. */
export function drop(g: Game): boolean {
  if (g.phase !== 'playing' || g.block.state !== 'swing') {
    return false;
  }
  g.block.state = 'fall';
  g.block.vh = 0;
  g.drops += 1;
  g.events.push({ kind: 'drop' });
  return true;
}

function loseLife(g: Game) {
  g.lives -= 1;
  g.hurt = RULES.hurtTime;
  g.streak = 0;
  g.misses += 1;
  g.events.push({ kind: 'miss' });
  if (g.lives <= 0) {
    g.lives = 0;
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

function chunk(g: Game, x: number, h: number, width: number, side: number, rng: () => number, tint: number) {
  g.chunks.push({
    x,
    h,
    width,
    vx: side * (40 + rng() * 60),
    vh: 40 + rng() * 60,
    angle: 0,
    spin: side * (1.5 + rng() * 2),
    ttl: RULES.chunkLife,
    tint,
  });
}

/** O bloco chegou ao topo: encaixa, corta o que sobra ou erra. */
function land(g: Game, rng: () => number) {
  const b = g.block;
  const top = topFloor(g);
  const tol = perfectTol(g.tuning);
  const off = b.x - top.x;
  const h = towerTop(g);
  if (Math.abs(off) <= tol) {
    g.floors.push({ x: top.x, width: b.width, tint: b.tint });
    g.perfects += 1;
    g.streak += 1;
    g.bestStreak = Math.max(g.bestStreak, g.streak);
    g.flash = RULES.flashTime;
    g.pops.push({ x: top.x, h: h + RULES.blockHeight, label: 'perfect', ttl: RULES.popLife });
    if (g.streak % RULES.regrowEvery === 0) {
      const f = topFloor(g);
      const grown = Math.min(baseWidth(g), f.width + RULES.regrow);
      if (grown > f.width) {
        f.width = grown;
        g.events.push({ kind: 'regrow', width: grown });
        g.pops.push({ x: f.x, h: h + RULES.blockHeight * 1.8, label: 'regrow', ttl: RULES.popLife });
      }
    }
    g.events.push({ kind: 'place', perfect: true, cut: 0, floors: g.floors.length - 1 });
  } else {
    const left = Math.max(b.x - b.width / 2, top.x - top.width / 2);
    const right = Math.min(b.x + b.width / 2, top.x + top.width / 2);
    const overlap = right - left;
    if (overlap < RULES.minOverlap) {
      // errou: o bloco inteiro cai
      chunk(g, b.x, h, b.width, Math.sign(off) || 1, rng, b.tint);
      loseLife(g);
      if (g.phase === 'playing') {
        newBlock(g, rng);
      }
      return;
    }
    const cut = b.width - overlap;
    const side = Math.sign(off);
    // o pedaço de fora: do lado em que passou
    const cx = side > 0 ? right + cut / 2 : left - cut / 2;
    chunk(g, cx, h, cut, side, rng, b.tint);
    g.floors.push({ x: (left + right) / 2, width: overlap, tint: b.tint });
    g.streak = 0;
    g.events.push({ kind: 'place', perfect: false, cut, floors: g.floors.length - 1 });
  }
  g.score = g.floors.length - 1;
  const level = 1 + Math.floor(g.score / RULES.perLevel);
  if (level > g.level) {
    g.level = level;
    g.events.push({ kind: 'levelUp', level });
  }
  newBlock(g, rng);
}

function moveBlock(g: Game, dt: number, rng: () => number) {
  const b = g.block;
  if (b.state === 'wait') {
    b.wait -= dt;
    if (b.wait <= 0) {
      b.state = 'swing';
      b.h = towerTop(g) + RULES.dropHeight;
      aimSwing(g);
      b.x = b.mid + b.amp * Math.sin(b.phase);
    }
    return;
  }
  if (b.state === 'swing') {
    b.phase += ((2 * Math.PI) / periodFor(g.level, g.tuning)) * dt;
    b.x = b.mid + b.amp * Math.sin(b.phase);
    return;
  }
  b.vh -= RULES.gravity * dt;
  b.h += b.vh * dt;
  if (b.h <= towerTop(g)) {
    b.h = towerTop(g);
    land(g, rng);
  }
}

function tickEffects(g: Game, dt: number) {
  g.flash = Math.max(0, g.flash - dt);
  g.hurt = Math.max(0, g.hurt - dt);
  const goal = cameraGoal(g);
  g.cam += (goal - g.cam) * Math.min(1, RULES.cameraSpeed * dt);
  for (let i = g.chunks.length - 1; i >= 0; i--) {
    const c = g.chunks[i];
    c.ttl -= dt;
    c.vh -= RULES.gravity * 0.6 * dt;
    c.h += c.vh * dt;
    c.x += c.vx * dt;
    c.angle += c.spin * dt;
    if (c.ttl <= 0) {
      g.chunks.splice(i, 1);
    }
  }
  for (let i = g.pops.length - 1; i >= 0; i--) {
    const p = g.pops[i];
    p.ttl -= dt;
    p.h += 40 * dt;
    if (p.ttl <= 0) {
      g.pops.splice(i, 1);
    }
  }
}

export function step(g: Game, rawDt: number, rng: () => number = Math.random) {
  const dt = Math.min(rawDt, RULES.maxDt);
  if (g.phase === 'over') {
    tickEffects(g, dt); // o último bloco termina de cair
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  moveBlock(g, dt, rng);
  tickEffects(g, dt);
}
