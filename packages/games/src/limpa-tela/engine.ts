// Motor do Limpa-Tela: bolhas coloridas sobem pela tela e você as estoura em cadeia.
// TypeScript puro, testado com node --test; o desenho fica em render.ts.
//
// Regras: partida calma de `duration` segundos, sem derrota, e o objetivo é a maior
// pontuação. As bolhas nascem na base e oscilam; as que chegam ao topo só somem. Elas
// desviam do corpo dela. Estourar uma bolha estoura as da mesma cor dentro de
// `chainRadius`, em cascata e com um pequeno atraso; cada bolha da cadeia vale mais que a
// anterior, e por isso vale escolher: há bolhas de sobra e um intervalo depois de cada
// estouro. Estourar no vazio só dá um intervalo menor. A cada `starEvery` segundos entra
// uma estrela, que estoura tudo perto dela, de qualquer cor.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Input = Record<Dir, boolean>;

/** Cor da estrela (as bolhas comuns têm cor de 0 a RULES.colors - 1). */
export const STAR = -1;

export const RULES = {
  duration: 90,
  colors: 5,
  minRadius: 24,
  maxRadius: 32,
  /** Folga do clique em volta da bolha, em px: ela está se mexendo. */
  aimSlack: 8,
  /** Folga no toque: o dedo cobre o alvo e é menos preciso que o mouse (só a mira; os pontos não mudam). */
  touchSlack: 18,
  /** Subida, em px/s, sorteada por grupo: grupos de velocidades diferentes se encontram. */
  minRise: 42,
  maxRise: 72,
  /** Oscilação lateral: amplitude em px e velocidade em rad/s. */
  sway: 18,
  swaySpeed: 1.1,

  /** Bolhas comuns por milhão de px² livres, no começo e no fim da partida. */
  densityStart: 18,
  densityEnd: 36,
  /** Bolhas a mais por nível (o "visual" da subida de nível). */
  perLevel: 3,
  /** Mínimo por tela e teto da contagem de bolhas comuns: nunca lota a ponto de travar. */
  minBubbles: 16,
  maxBubbles: 70,
  /** Segundos entre um grupo e o seguinte, enquanto há espaço na contagem. */
  spawnEvery: 0.3,
  /** Peso dos grupos de 1, 2, 3, ... bolhas da mesma cor. */
  clusterWeights: [6, 3, 2, 2, 2],
  /** Distância máxima a outra do grupo, em frações do raio da cadeia: o grupo já nasce encadeado. */
  clusterSpread: 0.85,

  /** Raio da cadeia, de centro a centro. */
  chainRadius: 110,
  /** Atraso de cada elo da cascata. */
  chainDelay: 0.09,
  bubblePoints: 10,
  /** Cada bolha vale `bubblePoints` × (1 + bônus × posição na cadeia, a contar de 0): com 2, a cadeia de n vale 10 n². */
  chainBonus: 2,
  /** Cadeia a partir deste tamanho conta como combo. */
  comboAt: 5,

  /** Intervalo depois de estourar e depois de estourar no vazio. O primeiro dá tempo de ver a cadeia e escolher a seguinte. */
  popCooldown: 0.8,
  whiffCooldown: 0.4,

  /** Estrela: a cada tantos segundos, sobe mais devagar e estoura tudo neste raio (sem cascata de cor). */
  starEvery: 20,
  starRadius: 300,
  starRise: 46,
  starSize: 32,

  /** Faixas de pontos: o nível L + 1 chega com `levelScore` × L × (L + 1) / 2 pontos. */
  levelScore: 1500,
  levelFlash: 1.6,

  /** Velocidade do cursor com as teclas, em px/s. */
  cursorSpeed: 780,

  /** Folga em volta do corpo dela, velocidade do empurrão e freio da subida enquanto é empurrada. */
  herGap: 8,
  pushSpeed: 260,
  pushRise: 0.3,

  /** Quadro mais longo que o motor aceita (a janela pode ter ficado parada). */
  maxDt: 0.05,
  /** Vida dos efeitos visuais. */
  fxLife: 0.45,
  popupLife: 0.9,
};

/** Uma cadeia em andamento. */
export type Chain = { size: number; points: number; pending: number; star: boolean };

export type Bubble = {
  x: number;
  y: number;
  r: number;
  /** Cor (0..colors-1) ou STAR. */
  color: number;
  rise: number;
  sway: number;
  phase: number;
  /** Segundos de vida, para a animação de nascer. */
  age: number;
  /** A cadeia que já a pegou (fica parada até estourar) e o tempo que falta. */
  chain: Chain | null;
  popIn: number;
  /** Lado para onde está sendo empurrada por ela: -1, 0 ou 1. */
  side: number;
};

/** Anel e gotas de um estouro. */
export type Burst = { x: number; y: number; r: number; color: number; ttl: number };
/** Número que sobe: "+30", ou o tamanho da cadeia em `big`. */
export type Popup = { x: number; y: number; value: number; big: boolean; ttl: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'pop'; color: number }
  | { kind: 'whiff' }
  | { kind: 'chain'; size: number; points: number }
  | { kind: 'combo'; size: number; points: number }
  | { kind: 'star' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'timeUp' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** O corpo dela (herBody) e o placar: nada nasce neles. */
  her: Box;
  hud: Box;
  bubbles: Bubble[];
  cx: number;
  cy: number;
  cooldown: number;
  /** De quanto o intervalo atual partiu, para o anel do cursor. */
  cooldownFull: number;
  time: number;
  timeLeft: number;
  score: number;
  level: number;
  levelFlash: number;
  bestChain: number;
  popped: number;
  spawnIn: number;
  starIn: number;
  bursts: Burst[];
  popups: Popup[];
  /** Ajuste pela idade de quem joga (shared/age): para os menores, as bolhas sobem mais devagar e a mira é mais folgada. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Pontos para sair do nível `level`. */
export function levelGoal(level: number): number {
  return (RULES.levelScore * level * (level + 1)) / 2;
}

/** Quantos pontos vale a bolha na posição `index` (a contar de 0) da cadeia. */
export function bubbleValue(index: number): number {
  return RULES.bubblePoints * (1 + RULES.chainBonus * index);
}

/** Total de uma cadeia inteira de `size` bolhas. */
export function chainValue(size: number): number {
  let total = 0;
  for (let i = 0; i < size; i++) {
    total += bubbleValue(i);
  }
  return total;
}

/** O círculo (x, y, r) encosta na caixa? Aproximado pelo quadrado do círculo. */
function touches(box: Box, x: number, y: number, r: number): boolean {
  return x + r > box.x && x - r < box.x + box.width && y + r > box.y && y - r < box.y + box.height;
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** O meio do lado livre dela, onde o cursor começa. */
function freeCenterX(g: Game): number {
  const herRight = g.her.x + g.her.width / 2 > g.width / 2;
  return herRight ? g.her.x / 2 : (g.her.x + g.her.width + g.width) / 2;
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
    bubbles: [],
    cx: 0,
    cy: 0,
    cooldown: 0,
    cooldownFull: 1,
    time: 0,
    timeLeft: RULES.duration,
    score: 0,
    level: 1,
    levelFlash: 0,
    bestChain: 0,
    popped: 0,
    spawnIn: 0,
    starIn: RULES.starEvery,
    bursts: [],
    popups: [],
    tuning,
    events: [],
  };
  g.cx = freeCenterX(g);
  g.cy = height / 2;
  return g;
}

/** A janela cresce depois de o jogo montar: tudo volta para dentro; o empurrão dela cuida do resto. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  Object.assign(g, { width, height, her, hud });
  for (const b of g.bubbles) {
    b.x = Math.max(b.r, Math.min(width - b.r, b.x));
    b.y = Math.max(b.r, Math.min(height - b.r, b.y));
  }
  if (g.phase === 'start') {
    g.cx = freeCenterX(g);
    g.cy = height / 2;
  }
  setCursor(g, g.cx, g.cy);
}

export function startMatch(g: Game) {
  Object.assign(g, {
    phase: 'playing',
    bubbles: [],
    cooldown: 0,
    time: 0,
    timeLeft: RULES.duration,
    score: 0,
    level: 1,
    levelFlash: 0,
    bestChain: 0,
    popped: 0,
    spawnIn: 0,
    starIn: RULES.starEvery,
    bursts: [],
    popups: [],
    events: [{ kind: 'start' }],
  });
  g.cx = freeCenterX(g);
  g.cy = g.height / 2;
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Mouse: o cursor vai direto para o ponto, sem sair da tela. */
export function setCursor(g: Game, x: number, y: number) {
  g.cx = Math.max(0, Math.min(g.width, x));
  g.cy = Math.max(0, Math.min(g.height, y));
}

/** Uma bolha no ponto dado, sem movimento salvo o que for pedido. */
export function addBubble(g: Game, x: number, y: number, color: number, o: Partial<Bubble> = {}): Bubble {
  const b: Bubble = {
    x,
    y,
    r: color === STAR ? RULES.starSize : RULES.minRadius,
    color,
    rise: 0,
    sway: 0,
    phase: 0,
    age: 1,
    chain: null,
    popIn: 0,
    side: 0,
    ...o,
  };
  g.bubbles.push(b);
  return b;
}

/** Folga da mira a mais para os menores: alvos maiores sem mudar o tamanho das bolhas. */
export const extraSlack = (tuning: AgeTuning) => (tuning.size - 1) * RULES.maxRadius;

/** A bolha mais próxima sob o ponto que ainda não está numa cadeia (`slack`: folga da mira em volta dela). */
export function bubbleAt(g: Game, x: number, y: number, slack: number = RULES.aimSlack): Bubble | null {
  slack += extraSlack(g.tuning);
  let best: Bubble | null = null;
  let bestD = Infinity;
  for (const b of g.bubbles) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (!b.chain && d <= b.r + slack && d < bestD) {
      best = b;
      bestD = d;
    }
  }
  return best;
}

/** As bolhas livres que a explosão de `b` pega de imediato. */
function neighbours(g: Game, b: Bubble): Bubble[] {
  return g.bubbles.filter((o) => {
    if (o === b || o.chain) {
      return false;
    }
    return b.color === STAR
      ? distance(b, o) <= RULES.starRadius
      : o.color === b.color && distance(b, o) <= RULES.chainRadius;
  });
}

/** O que a explosão de `b` espalha: quem a estrela pegou estoura sem espalhar a própria cor. */
function spreads(b: Bubble, star: boolean): boolean {
  return !star || b.color === STAR;
}

/** Todas as bolhas que estourariam começando por `start` (para o aviso visual e o piloto). */
export function chainFrom(g: Game, start: Bubble): Bubble[] {
  const seen = new Set<Bubble>([start]);
  const queue = [start];
  const star = start.color === STAR;
  for (let i = 0; i < queue.length; i++) {
    if (!spreads(queue[i], star)) {
      continue;
    }
    for (const o of neighbours(g, queue[i])) {
      if (!seen.has(o)) {
        seen.add(o);
        queue.push(o);
      }
    }
  }
  return queue;
}

/** Clique, toque, Espaço ou Enter: estoura a bolha sob o cursor. Devolve se houve estouro. */
export function pop(g: Game, slack: number = RULES.aimSlack): boolean {
  if (g.phase !== 'playing' || g.cooldown > 0 || g.timeLeft <= 0) {
    return false;
  }
  const b = bubbleAt(g, g.cx, g.cy, slack);
  if (!b) {
    g.cooldown = g.cooldownFull = RULES.whiffCooldown;
    g.events.push({ kind: 'whiff' });
    return false;
  }
  g.cooldown = g.cooldownFull = RULES.popCooldown;
  b.chain = { size: 0, points: 0, pending: 1, star: b.color === STAR };
  b.popIn = 0;
  return true;
}

function burst(g: Game, b: Bubble) {
  const chain = b.chain!;
  const value = bubbleValue(chain.size);
  chain.size += 1;
  chain.points += value;
  chain.pending -= 1;
  g.score += value;
  g.popped += 1;
  g.bursts.push({ x: b.x, y: b.y, r: b.r, color: b.color, ttl: RULES.fxLife });
  g.popups.push({ x: b.x, y: b.y, value, big: false, ttl: RULES.popupLife });
  g.events.push({ kind: 'pop', color: b.color });
  for (const o of spreads(b, chain.star) ? neighbours(g, b) : []) {
    o.chain = chain;
    o.popIn = RULES.chainDelay;
    chain.pending += 1;
  }
  while (g.score >= levelGoal(g.level)) {
    g.level += 1;
    g.levelFlash = RULES.levelFlash;
    g.events.push({ kind: 'levelUp', level: g.level });
  }
  if (chain.pending === 0) {
    g.bestChain = Math.max(g.bestChain, chain.size);
    const combo = chain.size >= RULES.comboAt;
    if (combo) {
      g.popups.push({ x: b.x, y: b.y - b.r - 20, value: chain.size, big: true, ttl: RULES.popupLife * 1.5 });
    }
    g.events.push({ kind: combo ? 'combo' : 'chain', size: chain.size, points: chain.points });
  }
}

/** Empurra a bolha que encosta nela para o lado que tem saída. Devolve se empurrou. */
function avoidHer(g: Game, b: Bubble, dt: number): boolean {
  const m = b.r + RULES.herGap;
  const h = g.her;
  const left = h.x - m;
  const right = h.x + h.width + m;
  if (b.x <= left || b.x >= right || b.y <= h.y - m || b.y >= h.y + h.height + m) {
    b.side = 0;
    return false;
  }
  if (b.side === 0) {
    const canLeft = left >= b.r;
    const canRight = right <= g.width - b.r;
    b.side = canLeft && (!canRight || b.x - left < right - b.x) ? -1 : canRight ? 1 : 0;
  }
  b.x += b.side * RULES.pushSpeed * dt;
  return b.side !== 0;
}

function moveBubbles(g: Game, dt: number) {
  for (const b of g.bubbles) {
    b.age += dt;
    if (b.chain) {
      continue;
    }
    const pushed = avoidHer(g, b, dt);
    b.y -= b.rise * (pushed ? RULES.pushRise : 1) * dt;
    b.x += Math.cos(g.time * RULES.swaySpeed + b.phase) * b.sway * RULES.swaySpeed * dt;
    b.x = Math.max(b.r, Math.min(g.width - b.r, b.x));
    b.y = Math.min(g.height - b.r, b.y);
  }
  // quem chega ao topo só some, sem punição
  g.bubbles = g.bubbles.filter((b) => b.chain || b.y > b.r);
}

function runChains(g: Game, dt: number) {
  const due: Bubble[] = [];
  for (const b of g.bubbles) {
    if (b.chain) {
      b.popIn -= dt;
      if (b.popIn <= 0) {
        due.push(b);
      }
    }
  }
  if (due.length === 0) {
    return;
  }
  // tira antes de explodir: quem estourou não entra de novo em cadeia nenhuma
  g.bubbles = g.bubbles.filter((b) => !due.includes(b));
  for (const b of due) {
    burst(g, b);
  }
}

/** Quantas bolhas comuns a tela comporta agora: cresce com o tempo e o nível, até o teto. */
export function targetCount(g: Game): number {
  const free = (g.width * g.height - g.her.width * g.her.height) / 1e6;
  const density =
    RULES.densityStart + (RULES.densityEnd - RULES.densityStart) * Math.min(1, g.time / RULES.duration);
  return Math.min(
    RULES.maxBubbles,
    Math.max(RULES.minBubbles, Math.round(density * free)) + RULES.perLevel * (g.level - 1),
  );
}

/** Dá para nascer aqui? Dentro da tela, longe dela, fora do placar e sem cair em cima de outra. */
function freeSpot(g: Game, x: number, y: number, r: number, group: Bubble[]): boolean {
  if (
    x < r ||
    x > g.width - r ||
    y < r ||
    y > g.height - r ||
    touches(g.her, x, y, r + RULES.herGap) ||
    touches(g.hud, x, y, r)
  ) {
    return false;
  }
  return [...g.bubbles, ...group].every((o) => distance(o, { x, y }) >= (o.r + r) * 0.9);
}

function pickWeight(weights: number[], rng: () => number): number {
  let roll = rng() * weights.reduce((a, w) => a + w, 0);
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) {
      return i;
    }
  }
  return weights.length - 1;
}

/** Um ponto livre na base da tela para o primeiro do grupo. */
function baseSpot(g: Game, r: number, rng: () => number): { x: number; y: number } | null {
  for (let tries = 0; tries < 16; tries++) {
    const x = r + rng() * Math.max(0, g.width - 2 * r);
    const y = g.height - r;
    if (freeSpot(g, x, y, r, [])) {
      return { x, y };
    }
  }
  return null;
}

/** Um grupo da mesma cor: nasce na base, junto, e sobe no mesmo passo. */
function spawnCluster(g: Game, size: number, rng: () => number) {
  const r = () => RULES.minRadius + rng() * (RULES.maxRadius - RULES.minRadius);
  const firstR = r();
  const first = baseSpot(g, firstR, rng);
  if (!first) {
    return;
  }
  const shared = {
    color: Math.floor(rng() * RULES.colors),
    rise: (RULES.minRise + rng() * (RULES.maxRise - RULES.minRise)) * g.tuning.pace,
    sway: RULES.sway,
    phase: rng() * Math.PI * 2,
    age: 0,
  };
  const group: Bubble[] = [{ ...first, r: firstR, chain: null, popIn: 0, side: 0, ...shared }];
  for (let i = 1; i < size; i++) {
    const br = r();
    for (let tries = 0; tries < 10; tries++) {
      // cada uma ao alcance de outra do grupo, nunca abaixo da base
      const anchor = group[Math.floor(rng() * group.length)];
      const angle = rng() * Math.PI * 2;
      const dist = (0.5 + 0.5 * rng()) * RULES.clusterSpread * RULES.chainRadius;
      const x = anchor.x + Math.cos(angle) * dist;
      const y = anchor.y + Math.sin(angle) * dist;
      if (freeSpot(g, x, y, br, group)) {
        group.push({ x, y, r: br, chain: null, popIn: 0, side: 0, ...shared });
        break;
      }
    }
  }
  g.bubbles.push(...group);
}

function spawnStar(g: Game, rng: () => number) {
  const spot = baseSpot(g, RULES.starSize, rng);
  if (spot) {
    addBubble(g, spot.x, spot.y, STAR, {
      rise: RULES.starRise * g.tuning.pace,
      sway: RULES.sway,
      phase: rng() * Math.PI * 2,
      age: 0,
    });
    g.events.push({ kind: 'star' });
  }
}

function runSpawner(g: Game, dt: number, rng: () => number) {
  g.starIn -= dt;
  if (g.starIn <= 0) {
    g.starIn += RULES.starEvery;
    spawnStar(g, rng);
  }
  g.spawnIn -= dt;
  if (g.spawnIn > 0) {
    return;
  }
  g.spawnIn = RULES.spawnEvery;
  const room = targetCount(g) - g.bubbles.filter((b) => b.color !== STAR).length;
  if (room > 0) {
    spawnCluster(g, Math.min(room, pickWeight(RULES.clusterWeights, rng) + 1), rng);
  }
}

function decayFx(g: Game, dt: number) {
  for (const b of g.bursts) {
    b.ttl -= dt;
  }
  for (const p of g.popups) {
    p.ttl -= dt;
    p.y -= 40 * dt;
  }
  g.bursts = g.bursts.filter((b) => b.ttl > 0);
  g.popups = g.popups.filter((p) => p.ttl > 0);
  g.levelFlash = Math.max(0, g.levelFlash - dt);
}

export function step(g: Game, input: Input, frame: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.timeLeft = Math.max(0, g.timeLeft - dt);
  g.cooldown = Math.max(0, g.cooldown - dt);

  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx !== 0 || dy !== 0) {
    const d = (RULES.cursorSpeed * dt) / Math.hypot(dx, dy);
    setCursor(g, g.cx + dx * d, g.cy + dy * d);
  }

  moveBubbles(g, dt);
  runChains(g, dt);
  decayFx(g, dt);

  if (g.timeLeft > 0) {
    runSpawner(g, dt, rng);
  } else if (!g.bubbles.some((b) => b.chain)) {
    // o tempo acabou e a última cadeia terminou de estourar
    g.phase = 'over';
    g.events.push({ kind: 'timeUp' });
  }
}
