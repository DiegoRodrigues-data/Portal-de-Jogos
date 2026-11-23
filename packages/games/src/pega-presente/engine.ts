// Motor do Pega-Presente: ela arremessa itens em arco para o lado livre da tela e você
// os apanha com uma cesta na base. TypeScript puro, testado com node --test.
//
// Regras: presente e estrela dão pontos, coração devolve uma vida, bomba não se pega.
// Pegar bomba ou deixar cair presente custa vida; a bomba que chega ao chão não custa
// nada. A estrela é mais rápida e o coração, mais lento; deixá-los cair só quebra o combo.
//
// Justiça: cada arremesso é planejado pela hora em que chega à cesta. As chegadas ficam
// em fila, nunca fora de ordem, e formam uma cadeia de pontos: cada item que se pega cai
// a no máximo `hopLimit(dt)` do anterior, calculado com a própria física da cesta. A
// bomba não anda na cadeia (ficar parado é uma resposta certa) e cai longe do último ponto.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type ItemKind = 'gift' | 'star' | 'heart' | 'bomb';

export const RULES = {
  lives: 3,
  maxLives: 3,
  /** Maior passo de tempo: uma engasgada da janela não atravessa a cesta. */
  maxDt: 0.05,

  // cesta
  basketHalf: 64,
  /** Altura da boca da cesta acima da base da tela, e a altura da própria cesta. */
  basketRim: 76,
  basketDepth: 46,
  basketSpeed: 1050,
  basketAccel: 3600,
  /** Freia ao soltar a tecla; ao inverter, soma-se à aceleração. */
  basketBrake: 8000,
  /** Folga da cesta até a borda da tela e até o corpo dela. */
  wallMargin: 10,
  herGap: 12,

  // itens
  itemRadius: 22,
  /** O centro do item conta como pego até esta distância além da boca... */
  catchPad: 8,
  /** ...e a bomba só pega dentro da cesta, com esta folga a favor do jogador. */
  bombPad: -6,
  /** Altura do chão acima da base da tela. */
  floorFromBottom: 16,
  /** As mãos dela: fração da altura do corpo, a partir do topo. */
  handY: 0.18,

  // arco: tudo proporcional à altura, para o tempo de voo ser igual em qualquer tela
  /** Quanto o arco sobe acima das mãos (fração da altura da tela), com variação. */
  liftShare: 0.32,
  liftJitter: 0.15,
  gravityShare: 1.28,
  gravityPerLevel: 0.09,
  gravityCap: 1.7,
  /** A estrela cai mais forte, em arco mais baixo; o coração flutua. */
  starGravity: 1.5,
  starLift: 0.75,
  heartGravity: 0.8,

  // cadência: segundos entre duas chegadas à cesta
  startDelay: 1,
  gapStart: 1.5,
  gapDecay: 0.9,
  gapMin: 0.6,
  gapJitter: 0.12,
  /** Respiro a mais depois de subir de nível. */
  levelBreath: 0.9,

  // alcance garantido
  /** Tempo de reação descontado de cada intervalo. */
  reaction: 0.2,
  /** Fração do alcance físico da cesta (de parada) que os arremessos usam. */
  reachSafety: 0.8,
  /** Fração da largura de pega somada ao alcance. */
  catchMargin: 0.5,
  /** Distância mínima entre dois pontos da cadeia, quando couber: senão fica parado. */
  minHop: 90,

  // sorteio
  starBase: 0.1,
  starPerLevel: 0.015,
  starMax: 0.24,
  bombBase: 0.12,
  bombPerLevel: 0.02,
  bombMax: 0.3,
  /** Primeiros arremessos sem bomba, para aprender a cesta. */
  bombFromThrow: 3,
  /** Bombas seguidas, no máximo. */
  maxBombRun: 2,
  /** Distância mínima entre a bomba e o último ponto da cadeia, em larguras de cesta, e o quanto ela varia. */
  bombClear: 1.15,
  bombSpread: 260,
  /** Coração: raro, e só quando falta vida. */
  heartChance: 0.1,
  heartEvery: 12,

  // pontos
  giftPoints: 10,
  starPoints: 25,
  heartPoints: 15,
  /** Coração com as vidas cheias (o outro foi pego antes de este chegar). */
  heartBonus: 30,
  /** O multiplicador sobe 1 a cada `comboStep` pegas seguidas, até `comboMax`. */
  comboStep: 5,
  comboMax: 5,
  /** Pegas por nível, e bônus por nível alcançado. */
  perLevel: 10,
  levelBonus: 50,

  /** No máximo um gesto dela a cada tantos segundos (não vira agitação). */
  gestureGap: 3,

  // efeitos
  sparkLife: 0.45,
  popLife: 0.8,
  flashTime: 0.18,
  hurtTime: 0.5,
};

export type Item = {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  /** Onde e quando chega à boca da cesta. */
  tx: number;
  landAt: number;
  /** Passou da boca sem ser pego: só falta chegar ao chão. */
  passed: boolean;
  born: number;
  spin: number;
};

export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  kind: ItemKind;
};
export type Pop = { x: number; y: number; value: number; ttl: number };

/** Próximo arremesso, já sorteado. */
export type Plan = { kind: ItemKind; gravity: number; lift: number; throwAt: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'throw'; item: ItemKind }
  /** Hora de ela fazer o gesto de arremessar (espaçado). */
  | { kind: 'toss' }
  | { kind: 'catch'; item: ItemKind; points: number; combo: number }
  | { kind: 'heal' }
  /** Pegou a bomba. */
  | { kind: 'bomb' }
  /** Um item bom chegou ao chão. */
  | { kind: 'dropped'; item: ItemKind; costLife: boolean }
  /** A bomba chegou ao chão, sem custo. */
  | { kind: 'fizzle' }
  | { kind: 'comboUp'; combo: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Input = { left: boolean; right: boolean };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  hud: Box;
  // geometria, derivada dos quatro acima
  herRight: boolean;
  /** Faixa do centro da cesta e faixa do centro dos itens: as duas fora dela e da tela. */
  laneMin: number;
  laneMax: number;
  itemMin: number;
  itemMax: number;
  handX: number;
  handY: number;
  catchY: number;
  floorY: number;
  apexFloor: number;

  basketX: number;
  basketV: number;
  items: Item[];
  nextId: number;
  plan: Plan | null;
  /** O último ponto da cadeia: onde e quando se está garantidamente a salvo. */
  lastX: number;
  lastLand: number;
  throws: number;
  sinceHeart: number;
  bombRun: number;
  breath: number;
  nextGesture: number;

  lives: number;
  level: number;
  score: number;
  caught: number;
  levelCaught: number;
  combo: number;
  bestCombo: number;
  time: number;

  sparks: Spark[];
  pops: Pop[];
  flash: number;
  hurt: number;
  /** Ajuste pela idade de quem joga (shared/age): para os menores, os itens caem mais devagar e mais espaçados. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Distância que a cesta anda a partir de parada, segurando a tecla por `t` segundos. */
export function reachIn(t: number): number {
  if (t <= 0) {
    return 0;
  }
  const ramp = RULES.basketSpeed / RULES.basketAccel;
  if (t < ramp) {
    return 0.5 * RULES.basketAccel * t * t;
  }
  return 0.5 * RULES.basketAccel * ramp * ramp + RULES.basketSpeed * (t - ramp);
}

/** Maior distância entre dois pontos da cadeia que chegam com `dt` segundos de diferença. */
export function hopLimit(dt: number): number {
  return (
    RULES.reachSafety * reachIn(dt - RULES.reaction) + (RULES.basketHalf + RULES.catchPad) * RULES.catchMargin
  );
}

/**
 * Segundos entre duas chegadas à cesta no nível; `tuning.time` espaça mais para os menores
 * (a cadeia de pontos usa a mesma física da cesta, então segue alcançável: há mais tempo).
 */
export const gapFor = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.gapMin, RULES.gapStart * Math.pow(RULES.gapDecay, level - 1)) * tuning.time;

/** Gravidade de um item; com `tuning.pace` < 1 o arco é o mesmo, mais lento (o voo dura 1/pace). */
export function gravityFor(
  level: number,
  kind: ItemKind,
  height: number,
  tuning: AgeTuning = NO_TUNING,
): number {
  const base =
    RULES.gravityShare *
    height *
    Math.min(RULES.gravityCap, 1 + RULES.gravityPerLevel * (level - 1)) *
    tuning.pace *
    tuning.pace;
  return base * (kind === 'star' ? RULES.starGravity : kind === 'heart' ? RULES.heartGravity : 1);
}

/** Nível em que a cadência e a queda param de subir. */
export function capLevel(): number {
  let level = 1;
  while (gapFor(level) > RULES.gapMin || 1 + RULES.gravityPerLevel * (level - 1) < RULES.gravityCap) {
    level++;
  }
  return level;
}

export const multiplier = (combo: number) =>
  Math.min(RULES.comboMax, 1 + Math.floor(combo / RULES.comboStep));
export const bombClearance = () => RULES.bombClear * RULES.basketHalf * 2;

function layoutField(g: Game) {
  const { her, hud, width, height } = g;
  const r = RULES.itemRadius;
  g.herRight = her.x + her.width / 2 > width / 2;
  const edge = Math.max(0, Math.min(width, g.herRight ? her.x : her.x + her.width));
  const half = RULES.basketHalf;
  g.laneMin = g.herRight ? half + RULES.wallMargin : edge + RULES.herGap + half;
  g.laneMax = g.herRight ? edge - RULES.herGap - half : width - RULES.wallMargin - half;
  if (g.laneMin > g.laneMax) {
    g.laneMin = g.laneMax = (g.laneMin + g.laneMax) / 2;
  }
  g.itemMin = g.herRight ? r : edge + r;
  g.itemMax = g.herRight ? edge - r : width - r;
  if (g.itemMin > g.itemMax) {
    g.itemMin = g.itemMax = (g.itemMin + g.itemMax) / 2;
  }
  g.catchY = Math.max(r + 40, height - RULES.basketRim);
  g.floorY = Math.max(g.catchY + 10, height - RULES.floorFromBottom);
  g.handX = Math.max(g.itemMin, Math.min(g.itemMax, g.herRight ? edge - r : edge + r));
  g.handY = Math.max(r, Math.min(g.catchY - 40, her.y + her.height * RULES.handY));
  g.apexFloor = hud.y + hud.height + r + 12;
}

/** Velocidade vertical de saída e tempo até a boca da cesta. */
export function ballistics(g: Game, gravity: number, lift: number) {
  const apex = Math.min(g.handY, Math.max(g.apexFloor, g.handY - lift));
  const vy = -Math.sqrt(2 * gravity * (g.handY - apex));
  const flight = (-vy + Math.sqrt(vy * vy + 2 * gravity * (g.catchY - g.handY))) / gravity;
  return { vy, flight };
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
    herRight: true,
    laneMin: 0,
    laneMax: 0,
    itemMin: 0,
    itemMax: 0,
    handX: 0,
    handY: 0,
    catchY: 0,
    floorY: 0,
    apexFloor: 0,
    basketX: 0,
    basketV: 0,
    items: [],
    nextId: 1,
    plan: null,
    lastX: 0,
    lastLand: 0,
    throws: 0,
    sinceHeart: 0,
    bombRun: 0,
    breath: 0,
    nextGesture: 0,
    lives: RULES.lives,
    level: 1,
    score: 0,
    caught: 0,
    levelCaught: 0,
    combo: 0,
    bestCombo: 0,
    time: 0,
    sparks: [],
    pops: [],
    flash: 0,
    hurt: 0,
    tuning,
    events: [],
  };
  layoutField(g);
  g.basketX = (g.laneMin + g.laneMax) / 2;
  return g;
}

/** A janela cresce depois de o jogo montar: refaz a geometria e traz a cesta para dentro. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  Object.assign(g, { width, height, her, hud });
  layoutField(g);
  if (g.phase === 'start') {
    g.basketX = (g.laneMin + g.laneMax) / 2;
    return;
  }
  g.basketX = Math.max(g.laneMin, Math.min(g.laneMax, g.basketX));
  g.lastX = Math.max(g.laneMin, Math.min(g.laneMax, g.lastX));
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    basketX: (g.laneMin + g.laneMax) / 2,
    basketV: 0,
    items: [],
    nextId: 1,
    throws: 0,
    sinceHeart: RULES.heartEvery,
    bombRun: 0,
    breath: 0,
    nextGesture: 0,
    lives: RULES.lives,
    level: 1,
    score: 0,
    caught: 0,
    levelCaught: 0,
    combo: 0,
    bestCombo: 0,
    time: 0,
    sparks: [],
    pops: [],
    flash: 0,
    hurt: 0,
    events: [{ kind: 'start' }],
  });
  g.lastX = g.basketX;
  g.lastLand = 0;
  g.plan = null;
  planNext(g, rng, RULES.startDelay);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function pickKind(g: Game, rng: () => number): ItemKind {
  const r = rng();
  if (g.lives < RULES.maxLives && g.sinceHeart >= RULES.heartEvery && r < RULES.heartChance) {
    return 'heart';
  }
  const bomb = Math.min(RULES.bombMax, RULES.bombBase + RULES.bombPerLevel * (g.level - 1));
  const star = Math.min(RULES.starMax, RULES.starBase + RULES.starPerLevel * (g.level - 1));
  const roll = rng();
  if (g.throws >= RULES.bombFromThrow && g.bombRun < RULES.maxBombRun && roll < bomb) {
    return 'bomb';
  }
  return roll < bomb + star ? 'star' : 'gift';
}

/** Sorteia o próximo item e decide quando ele sai, para chegar depois do anterior. */
function planNext(g: Game, rng: () => number, wait = 0) {
  const kind = pickKind(g, rng);
  const gravity = gravityFor(g.level, kind, g.height, g.tuning);
  const jitter = 1 + (rng() * 2 - 1) * RULES.liftJitter;
  const lift = RULES.liftShare * g.height * jitter * (kind === 'star' ? RULES.starLift : 1);
  const { flight } = ballistics(g, gravity, lift);
  const gap = gapFor(g.level, g.tuning) * (1 + (rng() * 2 - 1) * RULES.gapJitter) + g.breath;
  g.breath = 0;
  const landAt = Math.max(g.lastLand + gap, g.time + wait + flight);
  g.plan = { kind, gravity, lift, throwAt: landAt - flight };
}

/** Ponto de chegada a até `hopLimit` do último ponto da cadeia, dentro da faixa da cesta. */
function pickTarget(g: Game, dt: number, rng: () => number): number {
  const limit = hopLimit(dt);
  const lo = Math.max(g.laneMin, g.lastX - limit);
  const hi = Math.min(g.laneMax, g.lastX + limit);
  const x = lo + rng() * (hi - lo);
  if (Math.abs(x - g.lastX) >= RULES.minHop) {
    return x;
  }
  const pushed = g.lastX + (x >= g.lastX ? 1 : -1) * RULES.minHop;
  // sem espaço de um lado, vai para o outro
  const inside = pushed >= lo && pushed <= hi ? pushed : g.lastX - (pushed - g.lastX);
  return Math.max(lo, Math.min(hi, inside));
}

/** A bomba cai perto do último ponto, mas nunca sobre ele. Sem espaço na tela, null. */
function pickBomb(g: Game, rng: () => number): number | null {
  const clear = bombClearance();
  const off = clear + rng() * RULES.bombSpread;
  const side = rng() < 0.5 ? -1 : 1;
  for (const s of [side, -side]) {
    for (const d of [off, clear]) {
      const x = g.lastX + s * d;
      if (x >= g.laneMin && x <= g.laneMax) {
        return x;
      }
    }
  }
  return null;
}

function throwItem(g: Game, rng: () => number) {
  const plan = g.plan!;
  const { vy, flight } = ballistics(g, plan.gravity, plan.lift);
  const landAt = g.time + flight;
  let kind = plan.kind;
  let tx: number;
  const bombAt = kind === 'bomb' ? pickBomb(g, rng) : null;
  if (bombAt !== null) {
    tx = bombAt;
    g.bombRun += 1;
  } else {
    // bomba sem espaço vira presente: o voo é o mesmo
    kind = kind === 'bomb' ? 'gift' : kind;
    tx = pickTarget(g, landAt - g.lastLand, rng);
    g.lastX = tx;
    g.bombRun = 0;
  }
  g.lastLand = landAt;
  g.sinceHeart = kind === 'heart' ? 0 : g.sinceHeart + 1;
  g.throws += 1;
  g.items.push({
    id: g.nextId++,
    kind,
    x: g.handX,
    y: g.handY,
    vx: (tx - g.handX) / flight,
    vy,
    gravity: plan.gravity,
    tx,
    landAt,
    passed: false,
    born: g.time,
    spin: (rng() < 0.5 ? -1 : 1) * (1.5 + rng() * 2.5),
  });
  g.events.push({ kind: 'throw', item: kind });
  if (g.time >= g.nextGesture) {
    g.nextGesture = g.time + RULES.gestureGap;
    g.events.push({ kind: 'toss' });
  }
  planNext(g, rng);
}

/** A cesta: acelera, freia ao soltar e freia forte ao inverter; nunca passa da faixa livre. */
export function moveBasket(g: Game, input: Input, dt: number) {
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    const braking = g.basketV * dir < 0;
    g.basketV += dir * (RULES.basketAccel + (braking ? RULES.basketBrake : 0)) * dt;
    g.basketV = Math.max(-RULES.basketSpeed, Math.min(RULES.basketSpeed, g.basketV));
  } else {
    const slow = RULES.basketBrake * dt;
    g.basketV = Math.abs(g.basketV) <= slow ? 0 : g.basketV - Math.sign(g.basketV) * slow;
  }
  g.basketX += g.basketV * dt;
  if (g.basketX <= g.laneMin) {
    g.basketX = g.laneMin;
    g.basketV = Math.max(0, g.basketV);
  }
  if (g.basketX >= g.laneMax) {
    g.basketX = g.laneMax;
    g.basketV = Math.min(0, g.basketV);
  }
}

/** Perto assim do ponto, a cesta já chegou. */
export const STEER_DONE = 10;

/**
 * As teclas que levam a cesta até `x` sem passar do ponto: o toque e o mouse movem a cesta
 * com a mesma física das setas (acelera, freia ao soltar), então a dificuldade não muda.
 */
export function steerTo(g: Game, x: number): Input {
  const goal = Math.max(g.laneMin, Math.min(g.laneMax, x));
  const dist = goal - g.basketX;
  if (Math.abs(dist) < STEER_DONE) {
    return { left: false, right: false };
  }
  // já vem para cá e a freada leva até o ponto: solta
  if (g.basketV * dist > 0 && (g.basketV * g.basketV) / (2 * RULES.basketBrake) >= Math.abs(dist)) {
    return { left: false, right: false };
  }
  return { left: dist < 0, right: dist > 0 };
}

function burst(g: Game, x: number, y: number, kind: ItemKind, count: number, rng: () => number) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const speed = 90 + rng() * 240;
    g.sparks.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      ttl: RULES.sparkLife,
      life: RULES.sparkLife,
      kind,
    });
  }
}

function loseLife(g: Game) {
  g.lives -= 1;
  g.hurt = RULES.hurtTime;
  if (g.lives <= 0) {
    g.lives = 0;
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

function catchGood(g: Game, it: Item, x: number, rng: () => number) {
  g.combo += 1;
  g.bestCombo = Math.max(g.bestCombo, g.combo);
  g.caught += 1;
  g.levelCaught += 1;
  let base =
    it.kind === 'star' ? RULES.starPoints : it.kind === 'heart' ? RULES.heartPoints : RULES.giftPoints;
  if (it.kind === 'heart') {
    if (g.lives < RULES.maxLives) {
      g.lives += 1;
      g.events.push({ kind: 'heal' });
    } else {
      base += RULES.heartBonus;
    }
  }
  const points = base * multiplier(g.combo);
  g.score += points;
  g.flash = RULES.flashTime;
  g.pops.push({ x, y: g.catchY - 24, value: points, ttl: RULES.popLife });
  burst(g, x, g.catchY, it.kind, it.kind === 'star' ? 16 : 9, rng);
  g.events.push({ kind: 'catch', item: it.kind, points, combo: g.combo });
  if (g.combo % RULES.comboStep === 0) {
    g.events.push({ kind: 'comboUp', combo: g.combo });
  }
  if (g.levelCaught >= RULES.perLevel) {
    g.levelCaught = 0;
    g.level += 1;
    g.score += RULES.levelBonus * g.level;
    g.breath = RULES.levelBreath;
    g.events.push({ kind: 'levelUp', level: g.level });
  }
}

/** O item acabou de cruzar a boca da cesta em `x`. Diz se ele sai de jogo. */
function atRim(g: Game, it: Item, x: number, rng: () => number): boolean {
  const off = Math.abs(x - g.basketX);
  if (it.kind === 'bomb') {
    if (off > RULES.basketHalf + RULES.bombPad) {
      return false;
    }
    g.combo = 0;
    burst(g, x, g.catchY, 'bomb', 26, rng);
    g.events.push({ kind: 'bomb' });
    loseLife(g);
    return true;
  }
  if (off > RULES.basketHalf + RULES.catchPad) {
    return false;
  }
  catchGood(g, it, x, rng);
  return true;
}

function atFloor(g: Game, it: Item, rng: () => number) {
  burst(g, it.x, g.floorY, it.kind, it.kind === 'bomb' ? 14 : 6, rng);
  if (it.kind === 'bomb') {
    g.events.push({ kind: 'fizzle' });
    return;
  }
  g.combo = 0;
  const costLife = it.kind === 'gift';
  g.events.push({ kind: 'dropped', item: it.kind, costLife });
  if (costLife) {
    loseLife(g);
  }
}

function moveItems(g: Game, dt: number, rng: () => number) {
  for (let i = g.items.length - 1; i >= 0; i--) {
    const it = g.items[i];
    const px = it.x;
    const py = it.y;
    it.y += it.vy * dt + 0.5 * it.gravity * dt * dt;
    it.vy += it.gravity * dt;
    it.x = Math.max(g.itemMin, Math.min(g.itemMax, it.x + it.vx * dt));
    let gone = false;
    if (!it.passed && it.y >= g.catchY) {
      // onde cruzou a boca, para um passo grande não atravessar a cesta
      const f = it.y > py ? (g.catchY - py) / (it.y - py) : 1;
      gone = atRim(g, it, px + (it.x - px) * f, rng);
      it.passed = !gone;
    }
    if (!gone && it.passed && it.y >= g.floorY) {
      atFloor(g, it, rng);
      gone = true;
    }
    if (gone) {
      g.items.splice(i, 1);
    }
    if (g.phase !== 'playing') {
      return;
    }
  }
}

function tickEffects(g: Game, dt: number) {
  g.flash = Math.max(0, g.flash - dt);
  g.hurt = Math.max(0, g.hurt - dt);
  for (let i = g.sparks.length - 1; i >= 0; i--) {
    const s = g.sparks[i];
    s.ttl -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 500 * dt;
    if (s.ttl <= 0) {
      g.sparks.splice(i, 1);
    }
  }
  for (let i = g.pops.length - 1; i >= 0; i--) {
    const p = g.pops[i];
    p.ttl -= dt;
    p.y -= 50 * dt;
    if (p.ttl <= 0) {
      g.pops.splice(i, 1);
    }
  }
}

export function step(g: Game, input: Input, rawDt: number, rng: () => number = Math.random) {
  const dt = Math.min(rawDt, RULES.maxDt);
  if (g.phase === 'over') {
    tickEffects(g, dt); // as fagulhas da última explosão terminam de cair
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  moveBasket(g, input, dt);
  if (g.plan && g.time >= g.plan.throwAt) {
    throwItem(g, rng);
  }
  moveItems(g, dt, rng);
  tickEffects(g, dt);
}
