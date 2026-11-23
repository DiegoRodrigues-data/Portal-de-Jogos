// Motor da Coleta Orbital: nave com inércia, cristais que expiram, minas fixas,
// combo e progressão. TypeScript puro (sem React nem desenho), testado com
// node --test. O estado é mutado no lugar a cada passo, e a aleatoriedade chega
// por `rng` para os testes serem determinísticos.
//
// Regras: pegue os cristais (no máximo dois na tela) antes que expirem — quanto
// mais rápido, mais pontos; coletas seguidas em pouco tempo somam combo. Bater numa
// mina ou deixar três cristais expirarem encerra a partida. A cada cinco cristais
// surge mais uma mina e os cristais duram menos.

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Retângulo em pixels da janela do jogo. */
export type Box = { x: number; y: number; width: number; height: number };

export type Ship = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radianos; 0 aponta para cima, cresce no sentido horário. */
  angle: number;
  thrusting: boolean;
  alive: boolean;
};

export type Crystal = { x: number; y: number; ttl: number; life: number; spin: number };
export type Mine = { x: number; y: number; phase: number };
export type Spark = { x: number; y: number; vx: number; vy: number; ttl: number; life: number; color: 'crystal' | 'mine' | 'lost' };
/** Texto que sobe e some onde algo aconteceu: pontos (`text`: +120, x3) ou um cristal
 *  perdido (`lost`, sem texto: quem desenha escreve a palavra no idioma em uso). */
export type Popup = { x: number; y: number; text: string; lost: boolean; ttl: number; life: number };

export type Input = { left: boolean; right: boolean; thrust: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'collect'; points: number; combo: number }
  | { kind: 'combo'; combo: number }
  | { kind: 'missed'; misses: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over'; reason: 'mine' | 'misses' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Áreas onde nada nasce: a personagem (que fica por cima do jogo) e o placar. */
  avoid: Box[];
  ship: Ship;
  crystals: Crystal[];
  mines: Mine[];
  sparks: Spark[];
  popups: Popup[];
  score: number;
  misses: number;
  collected: number;
  combo: number;
  bestCombo: number;
  level: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  lastCollectAt: number;
  nextCrystalAt: number;
  overReason: 'mine' | 'misses' | null;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo. */
export const RULES = {
  turnSpeed: 4.4, // rad/s
  thrust: 380, // px/s²
  maxSpeed: 400, // px/s
  drag: 0.45, // 1/s: desliza (metade a cada ~1,5 s), mas freia mais que no Astro: sem retropropulsão, é o que deixa parar no cristal
  shipRadius: 13,
  crystalRadius: 13,
  maxCrystals: 2,
  /** Vida do cristal (s): começa em `start`, perde `step` por nível, nunca abaixo de `min`. */
  crystalLife: { start: 7, step: 0.6, min: 3 },
  crystalEvery: 1, // s entre um cristal e o próximo
  crystalPoints: 50, // base de cada coleta
  speedBonus: 100, // × fração da vida que ainda restava
  comboWindow: 3, // s entre coletas para o combo continuar
  comboBonus: 25, // por coleta seguida além da primeira
  mineRadius: 15,
  minesStart: 3,
  maxMines: 18, // teto para o desempenho e para a tela não fechar
  crystalsPerLevel: 5,
  maxMisses: 3,
  margin: 40, // distância mínima das bordas para nascer
  gap: 28, // folga entre entidades
  mineSafeRadius: 220, // nenhuma mina nasce tão perto da nave
  crystalSafeRadius: 110, // nem cristal em cima da nave
  pointerDistance: 320, // a partir daqui, uma seta aponta o cristal mais próximo
  sparkLife: 0.7,
  maxSparks: 120,
  popupLife: 0.9,
} as const;

const TAU = Math.PI * 2;

/** A nave que sai por uma borda volta pela oposta. */
export function wrap(v: number, max: number, margin = 0): number {
  if (v < -margin) {
    return v + max + 2 * margin;
  }
  if (v > max + margin) {
    return v - max - 2 * margin;
  }
  return v;
}

function near(a: { x: number; y: number }, b: { x: number; y: number }, distance: number) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy < distance * distance;
}

function inBox(p: { x: number; y: number }, b: Box, pad: number) {
  return p.x > b.x - pad && p.x < b.x + b.width + pad && p.y > b.y - pad && p.y < b.y + b.height + pad;
}

/**
 * Canto de baixo à esquerda coberto pelos botões de toque (dois botões lado a lado, até
 * 76 px de tela cada, a 14 px da borda), em pixels do jogo.
 */
export function touchCorner(width: number, height: number, scale: number): Box {
  const w = (14 + 76 * 2 + 12 + 10) / (scale || 1);
  const h = (14 + 76 + 10) / (scale || 1);
  return { x: 0, y: height - h, width: Math.min(w, width), height: h };
}

export function crystalLifeAt(level: number) {
  const { start, step, min } = RULES.crystalLife;
  return Math.max(min, start - step * (level - 1));
}

// Onde a nave começa: no meio da tela, ou do outro lado se ela (a personagem) estiver ali.
function spawnPoint(g: Game) {
  const p = { x: g.width / 2, y: g.height / 2 };
  if (g.avoid.some((b) => inBox(p, b, 60))) {
    p.x = g.avoid[0].x + g.avoid[0].width / 2 < g.width / 2 ? g.width * 0.75 : g.width * 0.25;
  }
  return p;
}

export function createGame(width: number, height: number, avoid: Box[]): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    avoid,
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: 0, thrusting: false, alive: true },
    crystals: [],
    mines: [],
    sparks: [],
    popups: [],
    score: 0,
    misses: 0,
    collected: 0,
    combo: 0,
    bestCombo: 0,
    level: 1,
    time: 0,
    lastCollectAt: -Infinity,
    nextCrystalAt: 0,
    overReason: null,
    events: [],
  };
  const p = spawnPoint(g);
  g.ship.x = p.x;
  g.ship.y = p.y;
  return g;
}

/** A janela mudou de tamanho (ou ela de lugar). Minas e cristais fora da área voltam para dentro. */
export function resizeGame(g: Game, width: number, height: number, avoid: Box[]) {
  g.width = width;
  g.height = height;
  g.avoid = avoid;
  const clamp = (e: { x: number; y: number }) => {
    e.x = Math.min(Math.max(e.x, RULES.margin), width - RULES.margin);
    e.y = Math.min(Math.max(e.y, RULES.margin), height - RULES.margin);
  };
  g.mines.forEach(clamp);
  g.crystals.forEach(clamp);
}

// Ponto livre: longe das bordas, das áreas proibidas, das minas, dos cristais e (a
// `fromShip` px) da nave. Null se a tela estiver cheia demais.
function freeSpot(g: Game, radius: number, fromShip: number, rng: () => number) {
  for (let tries = 0; tries < 40; tries++) {
    const p = {
      x: RULES.margin + rng() * (g.width - 2 * RULES.margin),
      y: RULES.margin + rng() * (g.height - 2 * RULES.margin),
    };
    if (g.avoid.some((b) => inBox(p, b, radius + RULES.gap))) {
      continue;
    }
    if (near(p, g.ship, fromShip)) {
      continue;
    }
    if (g.mines.some((m) => near(p, m, radius + RULES.mineRadius + RULES.gap))) {
      continue;
    }
    if (g.crystals.some((c) => near(p, c, radius + RULES.crystalRadius + RULES.gap))) {
      continue;
    }
    return p;
  }
  return null;
}

function addMine(g: Game, rng: () => number) {
  if (g.mines.length >= RULES.maxMines) {
    return;
  }
  const p = freeSpot(g, RULES.mineRadius, RULES.mineSafeRadius, rng);
  if (p) {
    g.mines.push({ x: p.x, y: p.y, phase: rng() * TAU });
  }
}

function addCrystal(g: Game, rng: () => number) {
  const p = freeSpot(g, RULES.crystalRadius, RULES.crystalSafeRadius, rng);
  if (p) {
    const life = crystalLifeAt(g.level);
    g.crystals.push({ x: p.x, y: p.y, ttl: life, life, spin: rng() * TAU });
  }
}

/** Começa (ou recomeça) uma partida: nave no lugar inicial, minas novas, nada de cristal ainda. */
export function startMatch(g: Game, rng: () => number = Math.random) {
  g.phase = 'playing';
  const p = spawnPoint(g);
  g.ship = { x: p.x, y: p.y, vx: 0, vy: 0, angle: 0, thrusting: false, alive: true };
  g.crystals = [];
  g.mines = [];
  g.sparks = [];
  g.popups = [];
  g.score = 0;
  g.misses = 0;
  g.collected = 0;
  g.combo = 0;
  g.bestCombo = 0;
  g.level = 1;
  g.time = 0;
  g.lastCollectAt = -Infinity;
  // o primeiro cristal aparece logo; o segundo, um instante depois
  g.nextCrystalAt = 0.3;
  g.overReason = null;
  for (let i = 0; i < RULES.minesStart; i++) {
    addMine(g, rng);
  }
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function burst(g: Game, x: number, y: number, count: number, speed: number, color: Spark['color'], rng: () => number) {
  for (let i = 0; i < count && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * TAU;
    const v = speed * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.6 + 0.4 * rng());
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color });
  }
}

function popup(g: Game, x: number, y: number, text: string, lost = false) {
  g.popups.push({ x, y, text, lost, ttl: RULES.popupLife, life: RULES.popupLife });
}

function endMatch(g: Game, reason: 'mine' | 'misses') {
  g.phase = 'over';
  g.overReason = reason;
  g.ship.thrusting = false;
  g.events.push({ kind: 'over', reason });
}

/** Cristal mais próximo da nave, ou null. */
export function nearestCrystal(g: Game): Crystal | null {
  let best: Crystal | null = null;
  let bestD = Infinity;
  for (const c of g.crystals) {
    const d = Math.hypot(c.x - g.ship.x, c.y - g.ship.y);
    if (d < bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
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
    p.y -= 40 * dt;
    if (p.ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const ship = g.ship;

  // --- nave: rotação, empuxo com inércia, arrasto, limite de velocidade, bordas que se ligam
  ship.angle += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * RULES.turnSpeed * dt;
  ship.thrusting = input.thrust;
  if (input.thrust) {
    ship.vx += Math.sin(ship.angle) * RULES.thrust * dt;
    ship.vy -= Math.cos(ship.angle) * RULES.thrust * dt;
  }
  const damp = Math.exp(-RULES.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > RULES.maxSpeed) {
    ship.vx *= RULES.maxSpeed / speed;
    ship.vy *= RULES.maxSpeed / speed;
  }
  ship.x = wrap(ship.x + ship.vx * dt, g.width, RULES.shipRadius);
  ship.y = wrap(ship.y + ship.vy * dt, g.height, RULES.shipRadius);

  // --- mina: fim de jogo na hora
  for (const m of g.mines) {
    m.phase += dt * 3;
    if (near(ship, m, RULES.shipRadius * 0.85 + RULES.mineRadius)) {
      ship.alive = false;
      burst(g, ship.x, ship.y, 26, 190, 'mine', rng);
      endMatch(g, 'mine');
      return;
    }
  }

  // --- cristais: coleta (pontos pela rapidez, combo) ou expiração (perda, combo zera)
  for (let i = g.crystals.length - 1; i >= 0; i--) {
    const c = g.crystals[i];
    c.ttl -= dt;
    c.spin += dt * 1.5;
    if (near(ship, c, RULES.shipRadius + RULES.crystalRadius)) {
      g.crystals.splice(i, 1);
      g.combo = g.time - g.lastCollectAt <= RULES.comboWindow ? g.combo + 1 : 1;
      g.bestCombo = Math.max(g.bestCombo, g.combo);
      g.lastCollectAt = g.time;
      const points = Math.round(RULES.crystalPoints + RULES.speedBonus * Math.max(0, c.ttl / c.life) + RULES.comboBonus * (g.combo - 1));
      g.score += points;
      g.collected += 1;
      burst(g, c.x, c.y, 14, 140, 'crystal', rng);
      popup(g, c.x, c.y - 18, g.combo > 1 ? `+${points}  x${g.combo}` : `+${points}`);
      g.events.push({ kind: 'collect', points, combo: g.combo });
      if (g.combo >= 3 && g.combo % 3 === 0) {
        g.events.push({ kind: 'combo', combo: g.combo });
      }
      g.nextCrystalAt = Math.max(g.nextCrystalAt, g.time + RULES.crystalEvery * 0.5);
      // a cada cinco: mais uma mina e cristais mais curtos
      if (g.collected % RULES.crystalsPerLevel === 0) {
        g.level += 1;
        addMine(g, rng);
        g.events.push({ kind: 'levelUp', level: g.level });
      }
    } else if (c.ttl <= 0) {
      g.crystals.splice(i, 1);
      g.misses += 1;
      g.combo = 0;
      burst(g, c.x, c.y, 10, 80, 'lost', rng);
      popup(g, c.x, c.y - 18, '', true);
      g.events.push({ kind: 'missed', misses: g.misses });
      g.nextCrystalAt = Math.max(g.nextCrystalAt, g.time + RULES.crystalEvery * 0.5);
      if (g.misses >= RULES.maxMisses) {
        endMatch(g, 'misses');
        return;
      }
    }
  }

  if (g.crystals.length < RULES.maxCrystals && g.time >= g.nextCrystalAt) {
    addCrystal(g, rng);
    g.nextCrystalAt = g.time + RULES.crystalEvery;
  }
}
