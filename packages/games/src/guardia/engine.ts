// Motor da Guardiã: monstrinhos surgem nas bordas da tela e caminham até ela; você
// pilota um orbe guardião e os elimina encostando neles. TypeScript puro (sem React
// nem desenho), testado com node --test. O estado é mutado no lugar a cada passo, a
// aleatoriedade chega por `rng` e os acontecimentos saem em `g.events`, como códigos.
//
// Regras: o orbe obedece às teclas seguradas, com inércia leve, e o corpo dela é sólido
// para ele (atrás dela ele sumiria). Encostar elimina; o cascudo (do nível 3) precisa de
// dois toques e recua no primeiro; o veloz (do nível 5) corre em zigue-zague. Espaço
// dispara um pulso curto em volta do orbe, com recarga. Monstrinho que chega nela tira 1
// de integridade (evento `struck`) e o tranco afasta os vizinhos; integridade 0 encerra.
// Eliminações em sequência rápida sobem o combo e multiplicam os pontos.
//
// Geometria: cada monstrinho anda por uma linha reta da borda até um ponto do corpo
// dela (`s` é a distância andada); o recuo só desfaz `s` e o zigue-zague é um desvio
// lateral limitado. Por isso dá para garantir no nascimento que o caminho inteiro fica
// longe do placar, com ela em qualquer lugar da tela: ninguém passa sob o placar.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type MonsterKind = 'walker' | 'tough' | 'darter';

export const RULES = {
  /** Toques que ela aguenta. */
  integrity: 5,
  /** Tamanho de tela (menor lado, em px) em que os números valem como estão; `unit()` escala velocidades e distâncias. */
  refSize: 1000,
  unitMin: 0.55,
  unitMax: 1.5,
  /** O maior passo de tempo simulado (s): uma engasgada não vira um salto. */
  maxDt: 0.05,

  orbRadius: 18,
  /** Aceleração e arrasto: velocidade final accel/drag (680 px/s), para em cerca de 1/drag s (inércia leve). */
  orbAccel: 3400,
  orbDrag: 5,

  /** Pulso: dura pouco, cresce de `pulseStart` até `pulseRadius`, e recarrega em `pulseCooldown` s. */
  pulseRadius: 175,
  pulseStart: 40,
  pulseTime: 0.2,
  pulseCooldown: 5,

  /** Velocidade base (px/s), quanto cresce por nível e o teto do multiplicador. */
  speed: 105,
  speedPerLevel: 0.07,
  speedCap: 2.1,
  kinds: {
    walker: { hp: 1, radius: 15, speed: 1, points: 10 },
    tough: { hp: 2, radius: 20, speed: 0.8, points: 25 },
    darter: { hp: 1, radius: 13, speed: 1.55, points: 20 },
  },
  /** Do nível `toughFrom` em diante: fração de cascudos, que cresce até o teto. O primeiro da onda de estreia é sempre dele. */
  toughFrom: 3,
  toughShare: 0.2,
  toughPerLevel: 0.03,
  toughMax: 0.4,
  /** Idem para o veloz. */
  darterFrom: 5,
  darterShare: 0.15,
  darterPerLevel: 0.03,
  darterMax: 0.35,
  /** Zigue-zague do veloz: desvio lateral máximo (px), velocidade lateral em relação à de avanço e intervalo das viradas (s). */
  darterAmp: 110,
  darterWeave: 1,
  darterTurnMin: 0.35,
  darterTurnMax: 0.8,

  /** Cascudo: tempo sem levar outro toque (maior que o pulso, para um pulso valer um toque só) e recuo. */
  toughImmune: 0.35,
  chipKnock: 900,
  chipPoints: 5,
  /** O recuo perde força assim (1/s): anda knock/knockDecay px no total. */
  knockDecay: 7,

  /** Ondas: monstrinhos por nível, intervalo entre eles (s), e quantos no máximo ao mesmo tempo. */
  wave: 8,
  wavePerLevel: 3,
  waveMax: 44,
  spawnEvery: 1.25,
  spawnDecay: 0.88,
  spawnMin: 0.4,
  aliveBase: 7,
  alivePerLevel: 2,
  aliveMax: 24,
  /** Bandos: do nível `packFrom`, às vezes nascem `packSize` juntos no mesmo trecho da borda (é para isso que serve o pulso). */
  packFrom: 2,
  packChance: 0.22,
  packSize: 3,
  packGrowEvery: 4,
  packMax: 5,
  packSpread: 200,

  /** Respiro antes da primeira onda e entre ondas (s). */
  firstBreak: 1.6,
  breakTime: 2.4,
  waveBonus: 50,
  /** Bônus extra por onda sem nenhum monstrinho chegar nela. */
  flawlessBonus: 100,

  /** Combo: janela para a próxima eliminação contar (s); a cada `comboAt` em sequência, o multiplicador sobe até o teto. */
  comboWindow: 1.8,
  comboAt: 3,
  comboMaxMult: 5,

  /** Ela: tempo depois de um toque em que não sofre outro, tranco nos vizinhos e alcance dele, e o tempo do clarão. */
  herGrace: 0.5,
  shockKnock: 1400,
  shockRange: 230,
  flashTime: 0.5,

  /**
   * Ela no meio da tela: é atacada por todos os lados e o orbe precisa dar a volta no
   * corpo dela. Na medida em que ela fica exposta (ver `exposure`), os monstrinhos vêm
   * mais espaçados e mais devagar, para valer a mesma partida que com ela num canto.
   */
  exposedFrom: 0.55,
  exposedSpawn: 0.9,
  exposedSpeed: 0.3,
  /** Nascimento: distância mínima até o corpo dela, folga até o placar, e tentativas de achar um lugar. */
  minPath: 360,
  hudPad: 14,
  spawnTries: 40,
  /** Distância para ela olhar o monstrinho em vez do orbe. */
  lookRange: 300,
  sparks: 8,
  maxSparks: 140,
};

export type Monster = {
  kind: MonsterKind;
  hp: number;
  radius: number;
  /** px/s de avanço. */
  speed: number;
  /** A linha: da borda (sx, sy) até o ponto do corpo dela (tx, ty), direção (ux, uy), comprimento len. */
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  ux: number;
  uy: number;
  len: number;
  /** Distância andada na linha. */
  s: number;
  /** Recuo em curso (px/s), desfazendo o avanço. */
  knock: number;
  /** Segundos sem poder levar outro toque. */
  hurt: number;
  age: number;
  /** Zigue-zague: posição lateral em -1..1, lado para onde vai e tempo até virar. */
  weave: number;
  side: number;
  turnIn: number;
  x: number;
  y: number;
  /** Para onde está indo (radianos). */
  angle: number;
  dead: boolean;
};

export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: MonsterKind | 'her';
};
/** Texto que sobe e some (+20 ×2); quem desenha formata. */
export type Popup = { x: number; y: number; points: number; mult: number; ttl: number; life: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'kill'; monster: MonsterKind; points: number; streak: number; mult: number }
  /** A sequência chegou a um múltiplo de comboAt. */
  | { kind: 'combo'; streak: number }
  /** O cascudo levou o primeiro toque. */
  | { kind: 'chip' }
  | { kind: 'pulse' }
  | { kind: 'pulseDenied' }
  | { kind: 'pulseReady' }
  | { kind: 'struck'; integrity: number }
  | { kind: 'levelUp'; level: number; bonus: number; flawless: boolean }
  | { kind: 'over' };

export type Input = { up: boolean; down: boolean; left: boolean; right: boolean };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** O corpo dela (herBody) e o placar, em coordenadas da arena. */
  her: Box;
  hud: Box;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Pulso em curso (segundos desde o disparo), null sem pulso. */
  pulse: number | null;
  /** Segundos até poder pulsar de novo. */
  pulseCd: number;
  monsters: Monster[];
  /** Quantos ainda vão nascer nesta onda, e quantos já nasceram. */
  left: number;
  spawned: number;
  spawnIn: number;
  level: number;
  /** Tempo restante da faixa de "ONDA n". */
  banner: number;
  /** Bônus ganho ao fechar a última onda, para a faixa. */
  bonus: number;
  flawless: boolean;
  integrity: number;
  herGrace: number;
  flash: number;
  score: number;
  kills: number;
  streak: number;
  bestStreak: number;
  comboLeft: number;
  time: number;
  sparks: Spark[];
  popups: Popup[];
  /** Ajuste pela idade de quem joga (shared/age): para os menores, monstrinhos mais lentos e mais espaçados. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Escala das velocidades e distâncias com o tamanho da tela. */
export const unit = (g: Pick<Game, 'width' | 'height'>) =>
  clamp(Math.min(g.width, g.height) / RULES.refSize, RULES.unitMin, RULES.unitMax);

export const waveCount = (level: number) =>
  Math.min(RULES.waveMax, RULES.wave + RULES.wavePerLevel * (level - 1));
export const spawnEvery = (level: number) =>
  Math.max(RULES.spawnMin, RULES.spawnEvery * RULES.spawnDecay ** (level - 1));
export const maxAlive = (level: number) =>
  Math.min(RULES.aliveMax, RULES.aliveBase + RULES.alivePerLevel * (level - 1));
/** Velocidade base do nível (px/s), sem o tipo nem a escala da tela. */
export const speedAt = (level: number) =>
  RULES.speed * Math.min(RULES.speedCap, 1 + RULES.speedPerLevel * (level - 1));
export const comboMult = (streak: number) =>
  Math.min(RULES.comboMaxMult, 1 + Math.floor(streak / RULES.comboAt));
export const pulseRadius = (g: Pick<Game, 'width' | 'height'>) => RULES.pulseRadius * unit(g);
export const packSize = (level: number) =>
  Math.min(RULES.packMax, RULES.packSize + Math.floor((level - RULES.packFrom) / RULES.packGrowEvery));

/**
 * Quanto do contorno dela está aberto (0..1): cada lado pesa pelo comprimento, e conta
 * inteiro quando há espaço para um monstrinho chegar por ali. Num canto dá cerca de 0,5,
 * no meio da tela, entre 0,8 e 0,9 (os lados de cima e de baixo têm menos distância).
 */
export function exposure(g: Pick<Game, 'width' | 'height' | 'her'>) {
  const b = g.her;
  const need = RULES.minPath * unit(g);
  const open = (gap: number) => clamp(gap / need, 0, 1);
  const total = 2 * (b.width + b.height);
  if (total <= 0) {
    return 0;
  }
  return (
    (b.height * (open(b.x) + open(g.width - b.x - b.width)) +
      b.width * (open(b.y) + open(g.height - b.y - b.height))) /
    total
  );
}

/** 0 com ela num canto, 1 com ela toda exposta. */
const exposedShare = (g: Pick<Game, 'width' | 'height' | 'her'>) =>
  clamp((exposure(g) - RULES.exposedFrom) / (1 - RULES.exposedFrom), 0, 1);

/** Intervalo entre nascimentos nesta tela. */
export const spawnGap = (g: Game) =>
  spawnEvery(g.level) * (1 + RULES.exposedSpawn * exposedShare(g)) * g.tuning.time;

/** Velocidade de um tipo nesta tela (px/s). */
export const monsterSpeed = (g: Game, kind: MonsterKind) =>
  ((speedAt(g.level) * RULES.kinds[kind].speed * unit(g)) / (1 + RULES.exposedSpeed * exposedShare(g))) *
  g.tuning.pace;

/** Tipo novo que estreia neste nível, para a faixa avisar. */
export function newKindAt(level: number): MonsterKind | null {
  return level === RULES.toughFrom ? 'tough' : level === RULES.darterFrom ? 'darter' : null;
}

/** Distância de um ponto a um retângulo (0 dentro dele). */
export function boxDistance(x: number, y: number, b: Box) {
  const dx = Math.max(b.x - x, 0, x - b.x - b.width);
  const dy = Math.max(b.y - y, 0, y - b.y - b.height);
  return Math.hypot(dx, dy);
}

/** Onde o orbe começa: ao lado dela, do lado com mais espaço. */
function placeOrb(g: Game) {
  const r = RULES.orbRadius;
  const room = g.her.x >= g.width - g.her.x - g.her.width;
  const gap = 90 * unit(g);
  g.x = clamp(room ? g.her.x - gap : g.her.x + g.her.width + gap, r, g.width - r);
  g.y = clamp(g.her.y + g.her.height * 0.4, r, g.height - r);
  g.vx = 0;
  g.vy = 0;
  pushOrbOut(g);
}

/** Se o orbe ficou dentro do corpo dela (janela mudou), põe para fora pelo lado mais perto. */
function pushOrbOut(g: Game) {
  const r = RULES.orbRadius;
  const b = g.her;
  if (g.x <= b.x - r || g.x >= b.x + b.width + r || g.y <= b.y - r || g.y >= b.y + b.height + r) {
    return;
  }
  const exits: [number, number, number][] = [
    [b.x - r, g.y, g.x - b.x + r],
    [b.x + b.width + r, g.y, b.x + b.width + r - g.x],
    [g.x, b.y - r, g.y - b.y + r],
    [g.x, b.y + b.height + r, b.y + b.height + r - g.y],
  ];
  const inside = exits.filter(([x, y]) => x >= r && x <= g.width - r && y >= r && y <= g.height - r);
  const [x, y] = (inside.length > 0 ? inside : exits).reduce((a, c) => (c[2] < a[2] ? c : a));
  g.x = clamp(x, r, g.width - r);
  g.y = clamp(y, r, g.height - r);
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
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    pulse: null,
    pulseCd: 0,
    monsters: [],
    left: 0,
    spawned: 0,
    spawnIn: 0,
    level: 1,
    banner: 0,
    bonus: 0,
    flawless: true,
    integrity: RULES.integrity,
    herGrace: 0,
    flash: 0,
    score: 0,
    kills: 0,
    streak: 0,
    bestStreak: 0,
    comboLeft: 0,
    time: 0,
    sparks: [],
    popups: [],
    tuning,
    events: [],
  };
  placeOrb(g);
  return g;
}

/** A janela cresce depois de o jogo montar. Na partida só acomoda o orbe. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  g.width = width;
  g.height = height;
  g.her = her;
  g.hud = hud;
  if (g.phase === 'start') {
    placeOrb(g);
  } else {
    g.x = clamp(g.x, RULES.orbRadius, width - RULES.orbRadius);
    g.y = clamp(g.y, RULES.orbRadius, height - RULES.orbRadius);
    pushOrbOut(g);
  }
}

function beginWave(g: Game, delay: number) {
  g.left = waveCount(g.level);
  g.spawned = 0;
  g.spawnIn = delay;
  g.banner = delay;
  g.flawless = true;
}

export function startMatch(g: Game) {
  Object.assign(g, {
    phase: 'playing',
    pulse: null,
    pulseCd: 0,
    monsters: [],
    level: 1,
    bonus: 0,
    integrity: RULES.integrity,
    herGrace: 0,
    flash: 0,
    score: 0,
    kills: 0,
    streak: 0,
    bestStreak: 0,
    comboLeft: 0,
    time: 0,
    sparks: [],
    popups: [],
    events: [{ kind: 'start' }],
  });
  placeOrb(g);
  beginWave(g, RULES.firstBreak);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Espaço: dispara o pulso se estiver carregado. Sem monstrinho na tela não gasta a carga à toa. */
export function firePulse(g: Game): boolean {
  if (g.phase !== 'playing' || g.monsters.length === 0) {
    return false;
  }
  if (g.pulseCd > 0) {
    g.events.push({ kind: 'pulseDenied' });
    return false;
  }
  g.pulse = 0;
  g.pulseCd = RULES.pulseCooldown;
  g.events.push({ kind: 'pulse' });
  return true;
}

/** Raio atual do pulso, ou 0 sem pulso. */
export function currentPulseRadius(g: Game) {
  if (g.pulse === null) {
    return 0;
  }
  const k = Math.min(1, g.pulse / RULES.pulseTime);
  const start = RULES.pulseStart * unit(g);
  return start + (pulseRadius(g) - start) * (1 - (1 - k) * (1 - k));
}

/** O ponto de chegada na linha: dentro do corpo dela e sempre dentro da tela. */
function targetOnHer(g: Game, rng: () => number) {
  const b = g.her;
  return {
    x: clamp(b.x + b.width * (0.3 + rng() * 0.4), 30, g.width - 30),
    y: clamp(b.y + b.height * (0.25 + rng() * 0.5), 30, g.height - 30),
  };
}

/** Ponto do contorno da tela (p em px, a partir do canto de cima à esquerda), `r` para dentro. */
function edgePoint(g: Game, p: number, r: number) {
  const W = g.width;
  const H = g.height;
  const q = ((p % (2 * (W + H))) + 2 * (W + H)) % (2 * (W + H));
  const inset = r + 2;
  if (q < W) {
    return { x: clamp(q, inset, W - inset), y: inset };
  }
  if (q < W + H) {
    return { x: W - inset, y: clamp(q - W, inset, H - inset) };
  }
  if (q < 2 * W + H) {
    return { x: clamp(2 * W + H - q, inset, W - inset), y: H - inset };
  }
  return { x: inset, y: clamp(2 * (W + H) - q, inset, H - inset) };
}

/** O caminho (reto, com desvio lateral até `clearance`) passa longe do placar? */
function pathClear(g: Game, sx: number, sy: number, tx: number, ty: number, clearance: number) {
  if (g.hud.width <= 0 || g.hud.height <= 0) {
    return true;
  }
  const len = Math.hypot(tx - sx, ty - sy);
  const steps = Math.max(1, Math.ceil(len / 12));
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    if (boxDistance(sx + (tx - sx) * k, sy + (ty - sy) * k, g.hud) < clearance) {
      return false;
    }
  }
  return true;
}

/**
 * Lugar na borda: longe dela e com o caminho livre do placar. Numa janela apertada em
 * que isso não exista, o mais longe dela sem passar no placar; em último caso, o mais longe.
 */
function pickSpawn(
  g: Game,
  lateral: number,
  r: number,
  tx: number,
  ty: number,
  rng: () => number,
  near?: number,
) {
  const perimeter = 2 * (g.width + g.height);
  const need = RULES.minPath * unit(g);
  const clearance = lateral + r + RULES.hudPad;
  let bestClear: { x: number; y: number; p: number } | null = null;
  let bestClearD = -1;
  let bestAny = { ...edgePoint(g, 0, r), p: 0 };
  let bestAnyD = -1;
  for (let i = 0; i < RULES.spawnTries; i++) {
    const p =
      near !== undefined && i < RULES.spawnTries / 2
        ? near + (rng() - 0.5) * RULES.packSpread * unit(g)
        : rng() * perimeter;
    const c = edgePoint(g, p, r);
    const d = boxDistance(c.x, c.y, g.her);
    const clear = pathClear(g, c.x, c.y, tx, ty, clearance);
    if (clear && d >= need) {
      return { ...c, p };
    }
    if (clear && d > bestClearD) {
      bestClear = { ...c, p };
      bestClearD = d;
    }
    if (d > bestAnyD) {
      bestAny = { ...c, p };
      bestAnyD = d;
    }
  }
  return bestClear ?? bestAny;
}

/** Cria um monstrinho numa linha dada. */
export function addMonster(
  g: Game,
  kind: MonsterKind,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  rng: () => number = Math.random,
): Monster {
  const k = RULES.kinds[kind];
  const len = Math.max(1, Math.hypot(tx - sx, ty - sy));
  const m: Monster = {
    kind,
    hp: k.hp,
    radius: k.radius,
    speed: monsterSpeed(g, kind),
    sx,
    sy,
    tx,
    ty,
    ux: (tx - sx) / len,
    uy: (ty - sy) / len,
    len,
    s: 0,
    knock: 0,
    hurt: 0,
    age: 0,
    weave: 0,
    side: rng() < 0.5 ? -1 : 1,
    turnIn: RULES.darterTurnMin,
    x: sx,
    y: sy,
    angle: Math.atan2(ty - sy, tx - sx),
    dead: false,
  };
  g.monsters.push(m);
  return m;
}

/** Sorteia o tipo; a primeira de uma onda de estreia é sempre do tipo novo. */
function rollKind(g: Game, rng: () => number): MonsterKind {
  const fresh = g.spawned === 0 ? newKindAt(g.level) : null;
  if (fresh) {
    return fresh;
  }
  const tough =
    g.level >= RULES.toughFrom
      ? Math.min(RULES.toughMax, RULES.toughShare + RULES.toughPerLevel * (g.level - RULES.toughFrom))
      : 0;
  const darter =
    g.level >= RULES.darterFrom
      ? Math.min(RULES.darterMax, RULES.darterShare + RULES.darterPerLevel * (g.level - RULES.darterFrom))
      : 0;
  const roll = rng();
  return roll < tough ? 'tough' : roll < tough + darter ? 'darter' : 'walker';
}

function spawnOne(g: Game, rng: () => number, near?: number) {
  const kind = rollKind(g, rng);
  const lateral = kind === 'darter' ? RULES.darterAmp * unit(g) : 0;
  const target = targetOnHer(g, rng);
  const c = pickSpawn(g, lateral, RULES.kinds[kind].radius, target.x, target.y, rng, near);
  addMonster(g, kind, c.x, c.y, target.x, target.y, rng);
  g.left -= 1;
  g.spawned += 1;
  return c.p;
}

function spawnTick(g: Game, dt: number, rng: () => number) {
  g.spawnIn -= dt;
  if (g.spawnIn > 0 || g.left <= 0 || g.monsters.length >= maxAlive(g.level)) {
    return;
  }
  const pack =
    g.level >= RULES.packFrom && rng() < RULES.packChance ? Math.min(g.left, packSize(g.level)) : 1;
  let near: number | undefined;
  for (let i = 0; i < pack; i++) {
    near = spawnOne(g, rng, near);
  }
  g.spawnIn = spawnGap(g) * (pack > 1 ? pack * 0.7 : 1);
}

function moveOrb(g: Game, input: Input, dt: number) {
  const r = RULES.orbRadius;
  let ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (ax !== 0 && ay !== 0) {
    ax *= Math.SQRT1_2;
    ay *= Math.SQRT1_2;
  }
  const accel = RULES.orbAccel * unit(g);
  g.vx += ax * accel * dt;
  g.vy += ay * accel * dt;
  const decay = Math.exp(-RULES.orbDrag * dt);
  g.vx *= decay;
  g.vy *= decay;
  const b = g.her;
  const left = b.x - r;
  const right = b.x + b.width + r;
  const top = b.y - r;
  const bottom = b.y + b.height + r;
  // eixo a eixo, para deslizar pelo corpo dela e pelas bordas
  let nx = g.x + g.vx * dt;
  if (g.y > top && g.y < bottom && nx > left && nx < right) {
    nx = g.vx > 0 ? left : right;
    g.vx = 0;
  }
  if (nx < r || nx > g.width - r) {
    nx = clamp(nx, r, g.width - r);
    g.vx = 0;
  }
  g.x = nx;
  let ny = g.y + g.vy * dt;
  if (g.x > left && g.x < right && ny > top && ny < bottom) {
    ny = g.vy > 0 ? top : bottom;
    g.vy = 0;
  }
  if (ny < r || ny > g.height - r) {
    ny = clamp(ny, r, g.height - r);
    g.vy = 0;
  }
  g.y = ny;
}

function burst(g: Game, x: number, y: number, color: Spark['color'], rng: () => number) {
  for (let i = 0; i < RULES.sparks && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * Math.PI * 2;
    const v = 90 + rng() * 170;
    const life = 0.3 + rng() * 0.3;
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color });
  }
}

/** Um toque no monstrinho (do orbe ou do pulso). */
function touch(g: Game, m: Monster, rng: () => number) {
  if (m.hurt > 0 || m.dead) {
    return;
  }
  m.hp -= 1;
  if (m.hp > 0) {
    m.hurt = RULES.toughImmune;
    m.knock = RULES.chipKnock * unit(g);
    g.score += RULES.chipPoints;
    burst(g, m.x, m.y, m.kind, rng);
    g.events.push({ kind: 'chip' });
    return;
  }
  m.dead = true;
  g.streak = g.comboLeft > 0 ? g.streak + 1 : 1;
  g.comboLeft = RULES.comboWindow;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  g.kills += 1;
  const mult = comboMult(g.streak);
  const points = RULES.kinds[m.kind].points * mult;
  g.score += points;
  burst(g, m.x, m.y, m.kind, rng);
  g.popups.push({ x: m.x, y: m.y, points, mult, ttl: 0.8, life: 0.8 });
  g.events.push({ kind: 'kill', monster: m.kind, points, streak: g.streak, mult });
  if (g.streak % RULES.comboAt === 0) {
    g.events.push({ kind: 'combo', streak: g.streak });
  }
}

function moveMonster(g: Game, m: Monster, dt: number, rng: () => number) {
  m.age += dt;
  m.hurt = Math.max(0, m.hurt - dt);
  m.knock *= Math.exp(-RULES.knockDecay * dt);
  if (m.knock < 1) {
    m.knock = 0;
  }
  m.s = clamp(m.s + (m.speed - m.knock) * dt, 0, m.len);
  let lateral = 0;
  if (m.kind === 'darter') {
    const amp = RULES.darterAmp * unit(g);
    m.turnIn -= dt;
    if (m.turnIn <= 0 || Math.abs(m.weave) >= 1) {
      // vira: volta para dentro quando bate no limite
      m.side = Math.abs(m.weave) >= 1 ? -Math.sign(m.weave) : -m.side;
      m.turnIn = RULES.darterTurnMin + rng() * (RULES.darterTurnMax - RULES.darterTurnMin);
    }
    m.weave = clamp(m.weave + (m.side * m.speed * RULES.darterWeave * dt) / amp, -1, 1);
    // o desvio some perto das pontas: nasce na borda e termina nela
    lateral = m.weave * Math.min(amp, m.s * 0.6, (m.len - m.s) * 0.6);
  }
  const nx = clamp(m.sx + m.ux * m.s - m.uy * lateral, m.radius, g.width - m.radius);
  const ny = clamp(m.sy + m.uy * m.s + m.ux * lateral, m.radius, g.height - m.radius);
  if (dt > 0 && (nx !== m.x || ny !== m.y)) {
    m.angle = Math.atan2(ny - m.y, nx - m.x);
  }
  m.x = nx;
  m.y = ny;
}

/** Monstrinho chegou nela: tira integridade, e o tranco afasta os que estão por perto. */
function strike(g: Game, m: Monster, rng: () => number) {
  m.dead = true;
  g.integrity -= 1;
  g.herGrace = RULES.herGrace;
  g.flash = RULES.flashTime;
  g.flawless = false;
  g.streak = 0;
  g.comboLeft = 0;
  burst(g, m.x, m.y, 'her', rng);
  const range = RULES.shockRange * unit(g);
  for (const o of g.monsters) {
    if (!o.dead && boxDistance(o.x, o.y, g.her) < range) {
      o.knock = Math.max(o.knock, RULES.shockKnock * unit(g));
    }
  }
  g.events.push({ kind: 'struck', integrity: g.integrity });
  if (g.integrity <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

/** O monstrinho nela: encostou no corpo ou chegou ao fim da linha (ela pode estar saindo da tela). */
export function reachedHer(g: Game, m: Monster) {
  return m.s >= m.len || boxDistance(m.x, m.y, g.her) < m.radius;
}

function fx(g: Game, dt: number) {
  for (const s of g.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.ttl -= dt;
  }
  g.sparks = g.sparks.filter((s) => s.ttl > 0);
  for (const p of g.popups) {
    p.y -= 40 * dt;
    p.ttl -= dt;
  }
  g.popups = g.popups.filter((p) => p.ttl > 0);
}

export function step(g: Game, input: Input, rawDt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(rawDt, RULES.maxDt);
  g.time += dt;
  g.banner = Math.max(0, g.banner - dt);
  g.herGrace = Math.max(0, g.herGrace - dt);
  g.flash = Math.max(0, g.flash - dt);
  if (g.comboLeft > 0) {
    g.comboLeft -= dt;
    if (g.comboLeft <= 0) {
      g.comboLeft = 0;
      g.streak = 0;
    }
  }
  if (g.pulseCd > 0) {
    g.pulseCd -= dt;
    if (g.pulseCd <= 0) {
      g.pulseCd = 0;
      g.events.push({ kind: 'pulseReady' });
    }
  }
  fx(g, dt);
  moveOrb(g, input, dt);
  spawnTick(g, dt, rng);

  if (g.pulse !== null) {
    g.pulse += dt;
  }
  const reach = Math.max(RULES.orbRadius, currentPulseRadius(g));
  for (const m of g.monsters) {
    moveMonster(g, m, dt, rng);
    if (Math.hypot(m.x - g.x, m.y - g.y) < reach + m.radius) {
      touch(g, m, rng);
    }
    if (!m.dead && reachedHer(g, m)) {
      if (g.herGrace > 0) {
        m.knock = Math.max(m.knock, RULES.shockKnock * unit(g));
      } else {
        strike(g, m, rng);
        if (g.phase !== 'playing') {
          break;
        }
      }
    }
  }
  g.monsters = g.monsters.filter((m) => !m.dead);
  if (g.pulse !== null && g.pulse >= RULES.pulseTime) {
    g.pulse = null;
  }
  if (g.phase === 'playing' && g.left <= 0 && g.monsters.length === 0) {
    const bonus = RULES.waveBonus * g.level + (g.flawless ? RULES.flawlessBonus * g.level : 0);
    const flawless = g.flawless;
    g.score += bonus;
    g.bonus = bonus;
    g.level += 1;
    g.events.push({ kind: 'levelUp', level: g.level, bonus, flawless });
    beginWave(g, RULES.breakTime);
  }
}

/** O monstrinho mais perto dela, se perto o bastante para ela prestar atenção. */
export function nearestThreat(g: Game): Monster | null {
  let best: Monster | null = null;
  let bestD = RULES.lookRange * unit(g);
  for (const m of g.monsters) {
    const d = boxDistance(m.x, m.y, g.her);
    if (d < bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

/**
 * Teclas que levam o orbe até (tx, ty), olhando à frente o que a inércia ainda anda:
 * no toque, o orbe segue o dedo arrastado na tela.
 */
export function steerTo(g: Game, tx: number, ty: number, dead = 10): Input {
  const px = g.x + g.vx / RULES.orbDrag;
  const py = g.y + g.vy / RULES.orbDrag;
  return { left: px > tx + dead, right: px < tx - dead, up: py > ty + dead, down: py < ty - dead };
}
