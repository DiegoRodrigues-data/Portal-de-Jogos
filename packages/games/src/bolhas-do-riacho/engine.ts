// Motor das Bolhas do Riacho: bolhas sobem devagar do riacho e a criança estoura com um
// toque. Algumas trazem um bichinho dentro: essas pedem um toque mais cuidadoso — segurar
// um instante — para o bichinho sair voando, sem estourar com ele dentro. TypeScript puro
// (sem React nem desenho); o desenho fica em render.ts.
//
// Regras: partida calma de `duration` segundos, sem derrota. As bolhas nascem na água, no
// lado livre do Guará, e sobem oscilando; as que chegam lá em cima só somem. Tocar uma
// bolha comum estoura (pontos); tocar numa com bichinho começa a soltar: segurando por
// `hold` segundos (a bolha para de subir enquanto o dedo está nela), o bichinho sai e vale
// mais. Soltar antes só faz a bolha balançar (o bichinho continua lá dentro). Tocar no
// vazio não pune. A cada faixa de pontos sobe o nível: mais bolhas ao mesmo tempo.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { touchZones } from '../shared/screens';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Input = Record<Dir, boolean>;

/** Bichinhos que podem vir dentro das bolhas (o desenho escolhe a figura pelo índice). */
export const CRITTERS = 6;
/** Bolha sem bichinho. */
export const EMPTY = -1;

export const RULES = {
  duration: 75,
  /** Raio das bolhas (para os menores, × `size`). */
  radius: 44,
  /** Subida em px/s (para os menores, × `pace`). */
  minRise: 38,
  maxRise: 62,
  sway: 14,
  swaySpeed: 1.3,
  /** Segundos entre uma bolha e a seguinte (÷ `pace`), no nível 1; cada nível encurta 8 %. */
  spawnEvery: 0.85,
  levelSpeedup: 0.08,
  /** Bolhas na tela ao mesmo tempo: no nível 1, a mais por nível e o teto. */
  startCount: 5,
  perLevel: 1,
  maxCount: 10,
  /** Chance de a bolha trazer um bichinho; as primeiras são sempre comuns (para aprender a estourar). */
  critterChance: 0.3,
  plainFirst: 3,
  /** Segundos segurando para soltar o bichinho. */
  hold: 0.6,
  /** O dedo pode escorregar um pouco enquanto segura. */
  holdSlack: 30,
  /** Folga do toque em volta da bolha (o mouse e o dedo). */
  aimSlack: 10,
  touchSlack: 22,
  bubblePoints: 10,
  critterPoints: 30,
  /** Pontos por nível. */
  levelEvery: 150,
  /** Altura do riacho no pé da área livre. */
  creek: 80,
  /** Folga em volta do corpo do Guará e da barra do portal. */
  gap: 10,
  /** Velocidade do cursor com as setas, px/s. */
  cursorSpeed: 700,
  maxDt: 0.05,
  fxLife: 0.6,
  wobble: 0.5,
};

export type Bubble = {
  id: number;
  x: number;
  y: number;
  r: number;
  rise: number;
  phase: number;
  /** Bichinho dentro (0..CRITTERS-1) ou EMPTY. */
  critter: number;
  /** Segundos de vida (animação de nascer). */
  age: number;
  /** Tempo segurando (só as com bichinho). */
  held: number;
  /** Balanço depois de um toque apressado. */
  wobble: number;
};

/** Efeito: estouro de bolha, ou o bichinho voando para fora. */
export type Fx = { kind: 'pop' | 'free'; x: number; y: number; r: number; critter: number; ttl: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'pop' }
  | { kind: 'whiff' }
  | { kind: 'holdStart' }
  /** Soltou a bolha com bichinho antes da hora. */
  | { kind: 'early' }
  | { kind: 'free'; critter: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'timeUp' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Corpo do Guará (nada passa nele) e a barra do portal (botões por cima do jogo). */
  her: Box;
  bar: Box;
  /** Faixa horizontal livre (ao lado do Guará), onde o riacho corre e as bolhas sobem. */
  span: { x0: number; x1: number };
  /** Acima disto as bolhas somem (a barra do portal fica ali). */
  ceiling: number;
  bubbles: Bubble[];
  cx: number;
  cy: number;
  /** A bolha que o dedo (ou o Espaço) está segurando. */
  holding: Bubble | null;
  time: number;
  timeLeft: number;
  score: number;
  level: number;
  popped: number;
  freed: number;
  whiffs: number;
  early: number;
  spawned: number;
  spawnIn: number;
  nextId: number;
  fx: Fx[];
  /** Ajuste pela idade (shared/age): para os menores, bolhas maiores e mais lentas. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/**
 * O que os controles do portal cobrem em cima do jogo (a barra de cima à direita), em
 * coordenadas da arena que começa em `arenaX`. O jogo se joga tocando direto na tela,
 * sem botões de toque.
 */
export function portalBar(width: number, height: number, arenaX: number, scale: number): Box {
  return touchZones(width, height, scale, { left: 0, right: 0, at: { x: arenaX, y: 0 } }).bar;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Raio das bolhas para quem está jogando. */
export const radiusOf = (g: Game) => RULES.radius * g.tuning.size;

function measure(g: Game) {
  const herRight = g.her.x + g.her.width / 2 > g.width / 2;
  g.span = herRight
    ? { x0: 0, x1: Math.max(0, g.her.x - RULES.gap) }
    : { x0: Math.min(g.width, g.her.x + g.her.width + RULES.gap), x1: g.width };
  // se a barra fica em cima da faixa livre, as bolhas somem antes de chegar nela
  const band: Box = { x: g.span.x0, y: g.bar.y, width: g.span.x1 - g.span.x0, height: g.bar.height };
  g.ceiling = overlaps(band, g.bar) ? g.bar.y + g.bar.height + RULES.gap : 0;
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  bar: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    her,
    bar,
    span: { x0: 0, x1: width },
    ceiling: 0,
    bubbles: [],
    cx: 0,
    cy: 0,
    holding: null,
    time: 0,
    timeLeft: RULES.duration,
    score: 0,
    level: 1,
    popped: 0,
    freed: 0,
    whiffs: 0,
    early: 0,
    spawned: 0,
    spawnIn: 0,
    nextId: 1,
    fx: [],
    tuning,
    events: [],
  };
  measure(g);
  g.cx = (g.span.x0 + g.span.x1) / 2;
  g.cy = height / 2;
  return g;
}

/** A tela mudou de tamanho: tudo volta para a faixa livre. */
export function resizeGame(g: Game, width: number, height: number, her: Box, bar: Box) {
  Object.assign(g, { width, height, her, bar });
  measure(g);
  for (const b of g.bubbles) {
    clampX(g, b);
    b.y = Math.min(b.y, height - b.r);
  }
  setCursor(g, g.cx, g.cy);
}

export function startMatch(g: Game) {
  Object.assign(g, {
    phase: 'playing',
    bubbles: [],
    holding: null,
    time: 0,
    timeLeft: RULES.duration,
    score: 0,
    level: 1,
    popped: 0,
    freed: 0,
    whiffs: 0,
    early: 0,
    spawned: 0,
    spawnIn: 0,
    fx: [],
    events: [{ kind: 'start' }],
  });
  g.cx = (g.span.x0 + g.span.x1) / 2;
  g.cy = g.height / 2;
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    drop(g);
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

export function setCursor(g: Game, x: number, y: number) {
  g.cx = Math.max(0, Math.min(g.width, x));
  g.cy = Math.max(0, Math.min(g.height, y));
  const h = g.holding;
  if (h && Math.hypot(h.x - g.cx, h.y - g.cy) > h.r + RULES.holdSlack) {
    // o dedo escorregou para fora: é como soltar
    release(g);
  }
}

/** Uma bolha parada no ponto dado (testes e cenas montadas à mão). */
export function addBubble(g: Game, x: number, y: number, critter = EMPTY, o: Partial<Bubble> = {}): Bubble {
  const b: Bubble = {
    id: g.nextId++,
    x,
    y,
    r: radiusOf(g),
    rise: 0,
    phase: 0,
    critter,
    age: 1,
    held: 0,
    wobble: 0,
    ...o,
  };
  g.bubbles.push(b);
  return b;
}

/** A bolha sob o ponto (a mais perto, se houver duas), com a folga `slack`. */
export function bubbleAt(g: Game, x: number, y: number, slack: number = RULES.aimSlack): Bubble | null {
  let best: Bubble | null = null;
  let bestD = Infinity;
  for (const b of g.bubbles) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d <= b.r + slack && d < bestD) {
      best = b;
      bestD = d;
    }
  }
  return best;
}

function remove(g: Game, b: Bubble) {
  g.bubbles = g.bubbles.filter((o) => o !== b);
  if (g.holding === b) {
    g.holding = null;
  }
}

function addPoints(g: Game, points: number) {
  g.score += points;
  while (g.score >= g.level * RULES.levelEvery) {
    g.level += 1;
    g.events.push({ kind: 'levelUp', level: g.level });
  }
}

/**
 * Toque, clique ou Espaço no cursor: estoura a bolha comum na hora; a com bichinho
 * começa a ser segurada. Devolve o que aconteceu.
 */
export function press(g: Game, slack: number = RULES.aimSlack): 'pop' | 'hold' | 'whiff' | null {
  if (g.phase !== 'playing' || g.timeLeft <= 0) {
    return null;
  }
  release(g);
  const b = bubbleAt(g, g.cx, g.cy, slack);
  if (!b) {
    g.whiffs += 1;
    g.events.push({ kind: 'whiff' });
    return 'whiff';
  }
  if (b.critter === EMPTY) {
    remove(g, b);
    g.popped += 1;
    g.fx.push({ kind: 'pop', x: b.x, y: b.y, r: b.r, critter: EMPTY, ttl: RULES.fxLife });
    g.events.push({ kind: 'pop' });
    addPoints(g, RULES.bubblePoints);
    return 'pop';
  }
  g.holding = b;
  b.held = 0;
  g.events.push({ kind: 'holdStart' });
  return 'hold';
}

/** Larga a bolha segura sem contar como pressa (pausa, fim do tempo). */
function drop(g: Game) {
  if (g.holding) {
    g.holding.held = 0;
    g.holding = null;
  }
}

/** O dedo saiu (ou o Espaço foi solto): a bolha que ainda não soltou o bichinho só balança. */
export function release(g: Game) {
  const b = g.holding;
  if (!b) {
    return;
  }
  g.holding = null;
  if (b.held < RULES.hold) {
    b.held = 0;
    b.wobble = RULES.wobble;
    g.early += 1;
    g.events.push({ kind: 'early' });
  }
}

function clampX(g: Game, b: Bubble) {
  const lo = g.span.x0 + b.r;
  const hi = g.span.x1 - b.r;
  b.x = lo > hi ? (g.span.x0 + g.span.x1) / 2 : Math.max(lo, Math.min(hi, b.x));
}

/** Quantas bolhas cabem na tela agora. */
export function targetCount(g: Game): number {
  return Math.min(RULES.maxCount, RULES.startCount + RULES.perLevel * (g.level - 1));
}

function spawn(g: Game, rng: () => number) {
  const r = radiusOf(g);
  const y = g.height - RULES.creek / 2;
  for (let tries = 0; tries < 8; tries++) {
    const x = g.span.x0 + r + rng() * Math.max(0, g.span.x1 - g.span.x0 - 2 * r);
    // sem nascer em cima de outra bolha que ainda está saindo da água
    if (g.bubbles.every((b) => Math.hypot(b.x - x, b.y - y) >= b.r + r)) {
      const critter = g.spawned >= RULES.plainFirst && rng() < RULES.critterChance;
      g.bubbles.push({
        id: g.nextId++,
        x,
        y,
        r,
        rise: (RULES.minRise + rng() * (RULES.maxRise - RULES.minRise)) * g.tuning.pace,
        phase: rng() * Math.PI * 2,
        critter: critter ? Math.floor(rng() * CRITTERS) : EMPTY,
        age: 0,
        held: 0,
        wobble: 0,
      });
      g.spawned += 1;
      return;
    }
  }
}

export function step(g: Game, input: Input, frame: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.timeLeft = Math.max(0, g.timeLeft - dt);

  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx !== 0 || dy !== 0) {
    const d = (RULES.cursorSpeed * dt) / Math.hypot(dx, dy);
    setCursor(g, g.cx + dx * d, g.cy + dy * d);
  }

  const h = g.holding;
  if (h) {
    h.held += dt;
    if (h.held >= RULES.hold) {
      remove(g, h);
      g.freed += 1;
      g.fx.push({ kind: 'free', x: h.x, y: h.y, r: h.r, critter: h.critter, ttl: RULES.fxLife * 2 });
      g.events.push({ kind: 'free', critter: h.critter });
      addPoints(g, RULES.critterPoints);
    }
  }

  for (const b of g.bubbles) {
    b.age += dt;
    b.wobble = Math.max(0, b.wobble - dt);
    if (b === g.holding) {
      continue; // o dedo segura a bolha no lugar
    }
    b.y -= b.rise * dt;
    b.x += Math.cos(g.time * RULES.swaySpeed + b.phase) * RULES.sway * RULES.swaySpeed * dt;
    clampX(g, b);
  }
  // lá em cima elas só somem, sem punição
  g.bubbles = g.bubbles.filter((b) => b === g.holding || b.y - b.r > g.ceiling);

  for (const f of g.fx) {
    f.ttl -= dt;
  }
  g.fx = g.fx.filter((f) => f.ttl > 0);

  if (g.timeLeft <= 0) {
    drop(g);
    g.phase = 'over';
    g.events.push({ kind: 'timeUp' });
    return;
  }
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    g.spawnIn = RULES.spawnEvery / g.tuning.pace / (1 + RULES.levelSpeedup * (g.level - 1));
    if (g.bubbles.length < targetCount(g)) {
      spawn(g, rng);
    }
  }
}
