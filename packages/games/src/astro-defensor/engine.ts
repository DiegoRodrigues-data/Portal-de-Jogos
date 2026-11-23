// Motor do Astro Defensor: física da nave, asteroides, tiros, colisões, ondas e
// pontuação. TypeScript puro (sem React nem desenho), testado com node --test.
// O estado é mutado no lugar a cada passo: o laço roda a 60 Hz e copiar tudo a
// cada quadro só geraria lixo.
//
// Dois modos, sorteados a cada partida:
//   classic – asteroides vagando; limpe a tela para a próxima onda.
//   defend  – os asteroides miram na personagem; ela aguenta poucos impactos.

export type Mode = 'classic' | 'defend';
export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Retângulo em pixels da janela do jogo. */
export type Box = { x: number; y: number; width: number; height: number };
export type Circle = { x: number; y: number; r: number };

export type Ship = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radianos; 0 aponta para cima, cresce no sentido horário. */
  angle: number;
  thrusting: boolean;
  alive: boolean;
  /** Tempo de jogo (s) em que volta depois de destruída, e até quando fica imune. */
  respawnAt: number;
  invulnerableUntil: number;
};

export type RockSize = 1 | 2 | 3;
export type Rock = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  size: RockSize;
  angle: number;
  spin: number;
  /** Raio relativo de cada vértice (contorno irregular, fixo por asteroide). */
  shape: number[];
};

export type Shot = { x: number; y: number; vx: number; vy: number; ttl: number };
export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: 'rock' | 'ship' | 'shield';
};

export type Input = { left: boolean; right: boolean; thrust: boolean; fire: boolean };

export type EngineEvent =
  | { kind: 'start'; mode: Mode }
  | { kind: 'shot' }
  | { kind: 'hit'; size: RockSize }
  | { kind: 'lifeLost' }
  | { kind: 'struck' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  mode: Mode;
  phase: Phase;
  width: number;
  height: number;
  /** A personagem: no modo defesa, o alvo dos asteroides. */
  target: Circle;
  ship: Ship;
  rocks: Rock[];
  shots: Shot[];
  sparks: Spark[];
  score: number;
  lives: number;
  /** Impactos que ela ainda aguenta (só no modo defesa). */
  shield: number;
  level: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  nextShotAt: number;
  nextSpawnAt: number;
  nextLevelAt: number;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

export const RULES = {
  turnSpeed: 4.4, // rad/s
  thrust: 430, // px/s²
  maxSpeed: 470, // px/s
  drag: 0.3, // 1/s: quase sem atrito, como no espaço (metade da velocidade a cada ~2,3 s); a tela dá a volta
  shipRadius: 14,
  shotSpeed: 720,
  shotTtl: 0.9,
  fireEvery: 0.2, // intervalo mínimo entre tiros
  maxShots: 6,
  rockRadius: { 1: 15, 2: 28, 3: 48 } as Record<RockSize, number>,
  rockScore: { 1: 100, 2: 50, 3: 20 } as Record<RockSize, number>,
  maxRocks: 28, // teto para o desempenho
  lives: 3,
  shield: 5,
  respawnDelay: 1.2,
  invulnerable: 2.5,
  safeRadius: 170, // nada nasce tão perto da nave
  sparkLife: 0.7,
  maxSparks: 160,
  defendLevelEvery: 25, // s
} as const;

const TAU = Math.PI * 2;

/** Um asteroide que sai por uma borda volta pela oposta (com folga do raio, para não "piscar"). */
export function wrap(v: number, max: number, margin = 0): number {
  if (v < -margin) {
    return v + max + 2 * margin;
  }
  if (v > max + margin) {
    return v - max - 2 * margin;
  }
  return v;
}

function hits(a: { x: number; y: number }, ar: number, b: { x: number; y: number }, br: number) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy < (ar + br) * (ar + br);
}

/** Bolha de escudo em volta dela, a partir do retângulo da personagem (ilustração 736×1075). */
export function targetFromBox(box: Box): Circle {
  return { x: box.x + box.width / 2, y: box.y + box.height * 0.45, r: box.width * 0.5 };
}

function newShip(x: number, y: number, time: number): Ship {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    thrusting: false,
    alive: true,
    respawnAt: 0,
    invulnerableUntil: time + RULES.invulnerable,
  };
}

// Onde a nave nasce: no centro, ou do outro lado da tela se ela estiver ali.
function spawnPoint(g: Game) {
  const cx = g.width / 2;
  const cy = g.height / 2;
  if (Math.hypot(cx - g.target.x, cy - g.target.y) > g.target.r + 140) {
    return { x: cx, y: cy };
  }
  return { x: g.target.x < cx ? g.width * 0.75 : g.width * 0.25, y: cy };
}

export function createGame(
  width: number,
  height: number,
  character: Box,
  rng: () => number = Math.random,
): Game {
  const g: Game = {
    mode: rng() < 0.5 ? 'classic' : 'defend',
    phase: 'start',
    width,
    height,
    target: targetFromBox(character),
    ship: newShip(width / 2, height / 2, 0),
    rocks: [],
    shots: [],
    sparks: [],
    score: 0,
    lives: RULES.lives,
    shield: RULES.shield,
    level: 1,
    time: 0,
    nextShotAt: 0,
    nextSpawnAt: 0,
    nextLevelAt: 0,
    events: [],
  };
  const p = spawnPoint(g);
  g.ship.x = p.x;
  g.ship.y = p.y;
  return g;
}

/** A janela mudou de tamanho (ou ela de lugar). */
export function resizeGame(g: Game, width: number, height: number, character: Box) {
  g.width = width;
  g.height = height;
  g.target = targetFromBox(character);
}

/** Começa uma partida. `drawMode` sorteia o modo de novo (reinício); na primeira o da tela inicial vale. */
export function startMatch(g: Game, rng: () => number = Math.random, drawMode = false) {
  if (drawMode) {
    g.mode = rng() < 0.5 ? 'classic' : 'defend';
  }
  g.phase = 'playing';
  g.rocks = [];
  g.shots = [];
  g.sparks = [];
  g.score = 0;
  g.lives = RULES.lives;
  g.shield = RULES.shield;
  g.level = 1;
  g.time = 0;
  g.nextShotAt = 0;
  const p = spawnPoint(g);
  g.ship = newShip(p.x, p.y, 0);
  if (g.mode === 'classic') {
    spawnWave(g, rng);
    g.nextSpawnAt = classicSpawnEvery(g);
  } else {
    g.nextSpawnAt = 1;
    g.nextLevelAt = RULES.defendLevelEvery;
  }
  g.events.push({ kind: 'start', mode: g.mode });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function makeRock(x: number, y: number, vx: number, vy: number, size: RockSize, rng: () => number): Rock {
  const vertices = 9 + Math.floor(rng() * 4);
  return {
    x,
    y,
    vx,
    vy,
    r: RULES.rockRadius[size],
    size,
    angle: rng() * TAU,
    spin: (rng() - 0.5) * 1.6,
    shape: Array.from({ length: vertices }, () => 0.72 + rng() * 0.4),
  };
}

// Ponto logo fora de uma borda, longe da nave e, no modo defesa, longe dela: com
// a personagem num canto, nascer na borda ao lado seria um golpe sem chance de defesa.
function edgePoint(g: Game, r: number, rng: () => number) {
  const far = g.mode === 'defend' ? 0.5 * Math.hypot(g.width, g.height) : 0;
  let best = { x: -r, y: 0 };
  let bestDist = -1;
  for (let tries = 0; tries < 16; tries++) {
    const side = Math.floor(rng() * 4);
    const t = rng();
    const p =
      side === 0
        ? { x: t * g.width, y: -r }
        : side === 1
          ? { x: g.width + r, y: t * g.height }
          : side === 2
            ? { x: t * g.width, y: g.height + r }
            : { x: -r, y: t * g.height };
    const fromHer = Math.hypot(p.x - g.target.x, p.y - g.target.y);
    if (Math.hypot(p.x - g.ship.x, p.y - g.ship.y) <= RULES.safeRadius + r) {
      continue;
    }
    if (fromHer >= far) {
      return p;
    }
    if (fromHer > bestDist) {
      best = p;
      bestDist = fromHer;
    }
  }
  return best;
}

function rockSpeed(g: Game, size: RockSize) {
  // menores são mais rápidos; cada nível acelera um pouco
  return (g.mode === 'defend' ? 55 : 45) * (1 + 0.1 * (g.level - 1)) * (1 + (3 - size) * 0.45);
}

function spawnRock(g: Game, rng: () => number) {
  if (g.rocks.length >= RULES.maxRocks) {
    return;
  }
  const size: RockSize = g.mode === 'defend' && rng() < 0.35 ? 2 : 3;
  const p = edgePoint(g, RULES.rockRadius[size], rng);
  const speed = rockSpeed(g, size) * (0.8 + 0.4 * rng());
  let heading: number;
  if (g.mode === 'defend') {
    // mira nela, com um desvio para alguns passarem raspando
    heading = Math.atan2(g.target.y - p.y, g.target.x - p.x) + (rng() - 0.5) * 0.5;
  } else {
    // para dentro da tela, em direção a um ponto qualquer do miolo
    const aim = { x: g.width * (0.25 + 0.5 * rng()), y: g.height * (0.25 + 0.5 * rng()) };
    heading = Math.atan2(aim.y - p.y, aim.x - p.x);
  }
  g.rocks.push(makeRock(p.x, p.y, Math.cos(heading) * speed, Math.sin(heading) * speed, size, rng));
}

function spawnWave(g: Game, rng: () => number) {
  const count = Math.min(3 + g.level, 10);
  for (let i = 0; i < count; i++) {
    spawnRock(g, rng);
  }
}

function classicSpawnEvery(g: Game) {
  return g.time + Math.max(4, 12 - g.level);
}

function defendSpawnEvery(g: Game) {
  return g.time + Math.max(1.1, 3.4 - 0.3 * (g.level - 1));
}

function burst(
  g: Game,
  x: number,
  y: number,
  count: number,
  speed: number,
  color: Spark['color'],
  rng: () => number,
) {
  for (let i = 0; i < count && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * TAU;
    const v = speed * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.6 + 0.4 * rng());
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color });
  }
}

// Quebra um asteroide: os grandes viram dois menores, os pequenos somem.
function breakRock(g: Game, index: number, rng: () => number) {
  const rock = g.rocks[index];
  g.rocks.splice(index, 1);
  burst(g, rock.x, rock.y, 6 + rock.size * 3, 120, 'rock', rng);
  if (rock.size === 1) {
    return;
  }
  const size = (rock.size - 1) as RockSize;
  const heading = Math.atan2(rock.vy, rock.vx);
  const speed = Math.max(Math.hypot(rock.vx, rock.vy) * 1.25, rockSpeed(g, size));
  for (const turn of [-0.5, 0.5]) {
    if (g.rocks.length >= RULES.maxRocks) {
      break;
    }
    const a = heading + turn * (0.6 + 0.6 * rng());
    g.rocks.push(makeRock(rock.x, rock.y, Math.cos(a) * speed, Math.sin(a) * speed, size, rng));
  }
}

function endMatch(g: Game) {
  g.phase = 'over';
  g.ship.thrusting = false;
  g.events.push({ kind: 'over' });
}

/** Avança `dt` segundos. Fora de uma partida em andamento, só as fagulhas se mexem. */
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
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const ship = g.ship;

  // --- nave: rotação, empuxo com inércia, arrasto e limite de velocidade
  if (ship.alive) {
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

    if (input.fire && g.time >= g.nextShotAt && g.shots.length < RULES.maxShots) {
      g.nextShotAt = g.time + RULES.fireEvery;
      const nx = Math.sin(ship.angle);
      const ny = -Math.cos(ship.angle);
      g.shots.push({
        x: ship.x + nx * RULES.shipRadius,
        y: ship.y + ny * RULES.shipRadius,
        vx: nx * RULES.shotSpeed + ship.vx,
        vy: ny * RULES.shotSpeed + ship.vy,
        ttl: RULES.shotTtl,
      });
      g.events.push({ kind: 'shot' });
    }
  } else if (g.time >= ship.respawnAt) {
    // volta quando o lugar de nascer está livre (ou depois de esperar demais)
    const p = spawnPoint(g);
    const clear = g.rocks.every((r) => !hits(p, RULES.safeRadius * 0.6, r, r.r));
    if (clear || g.time >= ship.respawnAt + 3) {
      g.ship = newShip(p.x, p.y, g.time);
    }
  }

  // --- tiros
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    s.ttl -= dt;
    if (s.ttl <= 0) {
      g.shots.splice(i, 1);
      continue;
    }
    s.x = wrap(s.x + s.vx * dt, g.width);
    s.y = wrap(s.y + s.vy * dt, g.height);
  }

  // --- asteroides
  for (const r of g.rocks) {
    r.x = wrap(r.x + r.vx * dt, g.width, r.r);
    r.y = wrap(r.y + r.vy * dt, g.height, r.r);
    r.angle += r.spin * dt;
  }

  // --- colisões: tiro × asteroide
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    const j = g.rocks.findIndex((r) => hits(s, 2, r, r.r));
    if (j >= 0) {
      const size = g.rocks[j].size;
      g.score += RULES.rockScore[size];
      g.shots.splice(i, 1);
      breakRock(g, j, rng);
      g.events.push({ kind: 'hit', size });
    }
  }

  // --- nave × asteroide
  if (g.ship.alive && g.time >= g.ship.invulnerableUntil) {
    const j = g.rocks.findIndex((r) => hits(g.ship, RULES.shipRadius * 0.8, r, r.r * 0.9));
    if (j >= 0) {
      const s = g.ship;
      burst(g, s.x, s.y, 24, 180, 'ship', rng);
      breakRock(g, j, rng);
      s.alive = false;
      s.thrusting = false;
      s.respawnAt = g.time + RULES.respawnDelay;
      g.lives -= 1;
      g.events.push({ kind: 'lifeLost' });
      if (g.lives <= 0) {
        endMatch(g);
        return;
      }
    }
  }

  // --- asteroide × personagem (só no modo defesa)
  if (g.mode === 'defend') {
    for (let j = g.rocks.length - 1; j >= 0; j--) {
      const r = g.rocks[j];
      if (hits(r, r.r * 0.8, g.target, g.target.r)) {
        g.rocks.splice(j, 1);
        burst(g, r.x, r.y, 18, 150, 'shield', rng);
        g.shield -= 1;
        g.events.push({ kind: 'struck' });
        if (g.shield <= 0) {
          endMatch(g);
          return;
        }
      }
    }
  }

  // --- progressão
  if (g.mode === 'classic') {
    if (g.rocks.length === 0) {
      g.level += 1;
      g.events.push({ kind: 'levelUp', level: g.level });
      spawnWave(g, rng);
      g.nextSpawnAt = classicSpawnEvery(g);
    } else if (g.time >= g.nextSpawnAt) {
      spawnRock(g, rng);
      g.nextSpawnAt = classicSpawnEvery(g);
    }
  } else {
    if (g.time >= g.nextLevelAt) {
      g.level += 1;
      g.nextLevelAt = g.time + RULES.defendLevelEvery;
      g.events.push({ kind: 'levelUp', level: g.level });
    }
    if (g.time >= g.nextSpawnAt) {
      spawnRock(g, rng);
      g.nextSpawnAt = defendSpawnEvery(g);
    }
  }
}
