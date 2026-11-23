// Motor da Corrida da Seriema: uma seriema corre sozinha pelo cerrado, numa pista que
// rola. TypeScript puro (sem React nem desenho); o estado é mutado no lugar a cada
// passo e a aleatoriedade chega por `rng`, para os testes serem determinísticos.
//
// Regras: tocar / espaço / ↑ pula (pulo de altura fixa, bom para os pequenos);
// deslizar o dedo para baixo / ↓ abaixa (no ar, desce mais rápido). Cupinzeiros e
// buracos pedem pulo; galhos baixos pedem abaixar. Encostar num obstáculo (ou pisar
// num buraco) custa uma pena: são 3, e a corrida acaba quando elas acabam. O obstáculo
// em que ela bateu deixa de contar (o buraco ganha uma pinguela), então ninguém fica
// preso. A métrica é a distância, em metros inteiros. A velocidade sobe um degrau a
// cada `metersPerLevel` até o teto, e o espaço entre dois obstáculos nunca é menor que
// o alcance do pulo mais o tempo de reação: sempre dá para passar.
//
// Tela: a pista atravessa a tela no pé dela, na altura dos pés do Guará, que torce no
// canto. A seriema fica perto da borda oposta, e os obstáculos saem de trás do Guará.
//
// Coordenadas: unidades de mundo (u) numa pista 1D. x = 0 é a borda da tela do lado da
// seriema e cresce na direção do Guará; `g.width` é a borda do corpo dele (onde os
// obstáculos nascem). A altura `h` cresce para cima a partir do chão (h = 0).
// `trackLayout` escolhe a escala (px por u) para que entre a saída dos obstáculos e a
// seriema caibam sempre `minVisible` u (o tempo de reação não depende da tela) e o pulo
// não passe sob o placar; `toArenaX/Y` convertem para a arena.
import { type AgeTuning, NO_TUNING } from '../shared/age';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Cupinzeiro (pular), buraco (pular) e galho baixo (abaixar). */
export type ObstacleKind = 'cupinzeiro' | 'buraco' | 'galho';

export type Obstacle = {
  kind: ObstacleKind;
  /** Borda do lado da seriema (u). */
  x: number;
  width: number;
  /** Altura do cupinzeiro ou espessura do galho (0 no buraco). */
  height: number;
  /** Já passou pela seriema sem bater. */
  passed: boolean;
  /** Ela bateu nele: não conta mais (o buraco ganha uma pinguela). */
  hit: boolean;
  /** Variação do desenho (0..1). */
  look: number;
};

export type Runner = {
  /** Altura dos pés acima do chão (u). */
  h: number;
  /** Velocidade vertical (u/s, para cima é positiva). */
  vy: number;
  onGround: boolean;
  ducking: boolean;
  /** Pulo pedido há pouco, esperando o chão. */
  buffer: number;
  /** Tempo que ainda dá para pular depois de sair do chão sem pular. */
  coyote: number;
  /** Pisca depois de bater (só o desenho). */
  blink: number;
};

/** Penas que voam quando ela bate, e poeira dos pés. */
export type Puff = { x: number; h: number; vx: number; vy: number; ttl: number; life: number; dust: boolean };

/** Texto que sobe e some (o texto no idioma vem do render). */
export type Popup = {
  x: number;
  h: number;
  kind: 'milestone' | 'ouch' | 'nice';
  meters: number;
  ttl: number;
};

export type Notice = 'faster' | 'maxSpeed';

/** `jumpPress`: o pulo foi pedido desde o último passo (um toque rápido também conta). */
export type Input = { jump: boolean; duck: boolean; jumpPress?: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'jump' }
  | { kind: 'duck' }
  | { kind: 'cleared'; obstacle: ObstacleKind }
  | { kind: 'crash'; obstacle: ObstacleKind; lives: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'milestone'; meters: number }
  | { kind: 'over' };

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };

/** Como a pista (u) se encaixa na arena (px): arenaX = originX + dir · x · scale. */
export type Track = {
  scale: number;
  originX: number;
  /** +1 com o Guará à direita (obstáculos andam para a esquerda); -1 espelhado. */
  dir: 1 | -1;
  /** y da arena da linha do chão. */
  groundPx: number;
  herRight: boolean;
  arenaWidth: number;
  arenaHeight: number;
};

export type Game = {
  phase: Phase;
  /** Comprimento da pista visível (u): da borda da tela da seriema até o corpo do Guará. */
  width: number;
  track: Track;
  runner: Runner;
  obstacles: Obstacle[];
  puffs: Puff[];
  popups: Popup[];
  /** Velocidade de rolagem (u/s). */
  speed: number;
  level: number;
  /** Unidades percorridas; os metros são `meters(g)`. */
  distance: number;
  milestone: number;
  /** Onde nasce o próximo obstáculo (u; anda com o cenário). */
  spawnAt: number;
  spawned: number;
  cleared: number;
  jumps: number;
  ducks: number;
  crashes: number;
  lives: number;
  /** Segundos de corrida (sem pausa). */
  time: number;
  notice: { kind: Notice; ttl: number } | null;
  jumpWasHeld: boolean;
  /**
   * Ajuste pela idade (shared/age): para os menores a pista corre mais devagar (× pace) e
   * o espaço entre obstáculos conta uma reação mais lenta (× time). O pulo é o mesmo.
   */
  tuning: AgeTuning;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste (unidades de mundo, segundos). */
export const RULES = {
  runnerX: 70, // borda de trás da seriema, a partir da borda da tela
  runner: { width: 34, height: 66, duckHeight: 34 },
  hitInset: 5, // a caixa de colisão é menor que o desenho: raspão não conta
  /** Pista entre a saída dos obstáculos (o corpo do Guará) e a frente da seriema, no mínimo. */
  minVisible: 760,
  /** O chão fica esta faixa acima da base do Guará (os buracos aparecem). */
  groundBand: 36,
  maxScale: 1.7,
  hudGap: 16,
  gravity: 2600,
  jumpSpeed: 820, // pulo fixo: ~0,63 s no ar, ~129 u de altura
  fastFall: 2.5, // abaixar no ar: a gravidade vezes isto
  coyoteTime: 0.08,
  jumpBuffer: 0.15,
  /** Velocidade: começa em `start`, sobe `step` por nível até `maxLevel`, chegando lá a `ramp` u/s². */
  speed: { start: 300, step: 28, maxLevel: 8, ramp: 40 },
  metersPerLevel: 120,
  unitsPerMeter: 30,
  milestoneMeters: 50,
  /** Espaço mínimo = alcance do pulo + reação + margem; o sorteio soma até `gapExtra` disso. */
  reactionTime: 0.45,
  gapMargin: 40,
  gapExtra: 0.8,
  firstGap: 0.8, // s: o primeiro obstáculo nasce esse tempo além do Guará
  easyStart: 3, // os primeiros são cupinzeiros baixos
  clearMargin: 14, // folga exigida ao calcular o maior obstáculo transponível
  cupinzeiro: { minWidth: 26, maxWidth: 64, minHeight: 26, maxHeight: 58, easyHeight: 36 },
  buraco: { minWidth: 40, maxWidth: 100, fromLevel: 2, chance: 0.3 },
  /** Galho: a base fica `clearance` acima do chão (abaixada passa, em pé bate). */
  galho: {
    clearance: 46,
    minHeight: 22,
    maxHeight: 34,
    minWidth: 60,
    maxWidth: 120,
    fromLevel: 3,
    chance: 0.3,
  },
  lives: 3,
  blink: 1.2,
  maxObstacles: 10,
  maxPuffs: 60,
  popupLife: 1,
  noticeTime: 1.6,
} as const;

// --- o pulo (fixo): tempo no ar, altura e tempo acima de uma altura, em fórmula fechada

/** Tempo no ar do pulo (s). */
export const AIR_TIME = (2 * RULES.jumpSpeed) / RULES.gravity;
/** Altura máxima do pulo (u). */
export const APEX = (RULES.jumpSpeed * RULES.jumpSpeed) / (2 * RULES.gravity);

/** Quanto tempo o pulo passa com os pés acima de `h`. */
export function timeAbove(h: number): number {
  const d = RULES.jumpSpeed * RULES.jumpSpeed - 2 * RULES.gravity * h;
  return d <= 0 ? 0 : (2 * Math.sqrt(d)) / RULES.gravity;
}

/** Menor espaço entre dois obstáculos (borda a borda) na velocidade `v`. */
export function minGap(v: number, tuning: AgeTuning = NO_TUNING): number {
  return v * (AIR_TIME + RULES.reactionTime * tuning.time) + RULES.gapMargin;
}

/** Cupinzeiro mais largo que o pulo transpõe na altura `h` e na velocidade `v`. */
export function maxMoundWidth(v: number, h: number): number {
  return Math.min(RULES.cupinzeiro.maxWidth, v * timeAbove(h) - RULES.runner.width - RULES.clearMargin);
}

/** Buraco mais largo que o pulo transpõe na velocidade `v`. */
export function maxHoleWidth(v: number): number {
  return Math.min(RULES.buraco.maxWidth, v * AIR_TIME - RULES.clearMargin);
}

export function speedAt(level: number, tuning: AgeTuning = NO_TUNING): number {
  const { start, step, maxLevel } = RULES.speed;
  return (start + step * (Math.min(level, maxLevel) - 1)) * tuning.pace;
}

export function meters(g: Game): number {
  return Math.floor(g.distance / RULES.unitsPerMeter);
}

/** Altura atual da caixa da seriema. */
export function runnerHeight(r: Runner): number {
  return r.ducking ? RULES.runner.duckHeight : RULES.runner.height;
}

function freshRunner(): Runner {
  return { h: 0, vy: 0, onGround: true, ducking: false, buffer: 0, coyote: 0, blink: 0 };
}

/**
 * Encaixa a pista na arena. `body` é o corpo do Guará (`herBody`), `hud` o placar,
 * ambos em coordenadas da arena.
 */
export function trackLayout(width: number, height: number, body: Box, hud: Box): Track {
  const herRight = body.x + body.width / 2 > width / 2;
  const edge = herRight ? body.x : body.x + body.width;
  const free = Math.max(1, herRight ? edge : width - edge);
  const base = Math.min(height, body.y + body.height);
  const tallest = RULES.groundBand + APEX + RULES.runner.height + RULES.hudGap;
  const byWidth = free / (RULES.runnerX + RULES.runner.width + RULES.minVisible);
  const byHeight = (base - hud.y - hud.height) / tallest;
  const scale = Math.max(0.05, Math.min(RULES.maxScale, byWidth, byHeight));
  return {
    scale,
    originX: herRight ? 0 : width,
    dir: herRight ? 1 : -1,
    groundPx: base - RULES.groundBand * scale,
    herRight,
    arenaWidth: width,
    arenaHeight: height,
  };
}

/** x da pista (u) → x da arena (px). */
export function toArenaX(g: Game, x: number): number {
  return g.track.originX + g.track.dir * x * g.track.scale;
}

/** Altura (u) → y da arena (px). */
export function toArenaY(g: Game, h: number): number {
  return g.track.groundPx - h * g.track.scale;
}

export function createGame(
  width: number,
  height: number,
  body: Box,
  hud: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g: Game = {
    phase: 'start',
    width: 0,
    track: trackLayout(width, height, body, hud),
    runner: freshRunner(),
    obstacles: [],
    puffs: [],
    popups: [],
    speed: speedAt(1, tuning),
    level: 1,
    distance: 0,
    milestone: 0,
    spawnAt: 0,
    spawned: 0,
    cleared: 0,
    jumps: 0,
    ducks: 0,
    crashes: 0,
    lives: RULES.lives,
    time: 0,
    notice: null,
    jumpWasHeld: false,
    tuning,
    events: [],
  };
  resizeGame(g, width, height, body, hud);
  return g;
}

/** A arena mudou de tamanho ou o Guará mudou de lugar. */
export function resizeGame(g: Game, width: number, height: number, body: Box, hud: Box) {
  g.track = trackLayout(width, height, body, hud);
  const edge = g.track.herRight ? body.x : body.x + body.width;
  g.width = Math.max(1, Math.abs(edge - g.track.originX)) / g.track.scale;
}

export function startMatch(g: Game) {
  g.phase = 'playing';
  g.runner = freshRunner();
  g.obstacles = [];
  g.puffs = [];
  g.popups = [];
  g.speed = speedAt(1, g.tuning);
  g.level = 1;
  g.distance = 0;
  g.milestone = 0;
  g.spawnAt = g.width + g.speed * RULES.firstGap;
  g.spawned = 0;
  g.cleared = 0;
  g.jumps = 0;
  g.ducks = 0;
  g.crashes = 0;
  g.lives = RULES.lives;
  g.time = 0;
  g.notice = null;
  g.jumpWasHeld = false;
  g.events = [{ kind: 'start' }];
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

// Velocidade para espaçar um obstáculo novo: a do próximo degrau, porque ela pode subir
// enquanto ele atravessa o campo.
function planSpeed(g: Game) {
  return Math.max(g.speed, speedAt(g.level + 1, g.tuning));
}

const between = (rng: () => number, min: number, max: number) => min + rng() * Math.max(0, max - min);

/** Cria um obstáculo em `spawnAt` e marca onde nasce o seguinte. Exportado para os testes. */
export function spawnObstacle(g: Game, rng: () => number) {
  // larguras pela velocidade de agora (ela só sobe: o pulo alcança mais quando ele chegar)
  const v = g.speed;
  const easy = g.spawned < RULES.easyStart;
  const roll = rng();
  let kind: ObstacleKind = 'cupinzeiro';
  if (!easy && g.level >= RULES.galho.fromLevel && roll < RULES.galho.chance) {
    kind = 'galho';
  } else if (!easy && g.level >= RULES.buraco.fromLevel && roll < RULES.galho.chance + RULES.buraco.chance) {
    kind = 'buraco';
  }
  let width: number;
  let height = 0;
  if (kind === 'cupinzeiro') {
    const c = RULES.cupinzeiro;
    height = Math.round(between(rng, c.minHeight, easy ? c.easyHeight : c.maxHeight));
    width = Math.floor(between(rng, c.minWidth, Math.max(c.minWidth, maxMoundWidth(v, height))));
  } else if (kind === 'galho') {
    const b = RULES.galho;
    height = Math.round(between(rng, b.minHeight, b.maxHeight));
    width = Math.round(between(rng, b.minWidth, b.maxWidth));
  } else {
    const b = RULES.buraco;
    width = Math.floor(between(rng, b.minWidth, Math.max(b.minWidth, maxHoleWidth(v))));
  }
  g.obstacles.push({ kind, x: g.spawnAt, width, height, passed: false, hit: false, look: rng() });
  g.spawned += 1;
  g.spawnAt += width + minGap(planSpeed(g), g.tuning) * (1 + rng() * RULES.gapExtra);
}

function puffs(g: Game, x: number, h: number, count: number, dust: boolean, rng: () => number) {
  for (let i = 0; i < count && g.puffs.length < RULES.maxPuffs; i++) {
    const a = dust ? Math.PI * (0.55 + 0.4 * rng()) : rng() * Math.PI * 2;
    const v = (dust ? 60 : 150) * (0.4 + 0.6 * rng());
    const life = (dust ? 0.4 : 0.9) * (0.6 + 0.4 * rng());
    g.puffs.push({ x, h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, dust });
  }
}

function popup(g: Game, kind: Popup['kind'], meters = 0) {
  const x = RULES.runnerX + RULES.runner.width / 2;
  g.popups.push({ x, h: RULES.runner.height + 50, kind, meters, ttl: RULES.popupLife });
}

function crash(g: Game, o: Obstacle, rng: () => number) {
  o.hit = true;
  g.crashes += 1;
  g.lives -= 1;
  g.runner.blink = RULES.blink;
  puffs(g, RULES.runnerX + RULES.runner.width / 2, runnerHeight(g.runner) / 2 + g.runner.h, 14, false, rng);
  popup(g, 'ouch');
  g.events.push({ kind: 'crash', obstacle: o.kind, lives: g.lives });
  if (g.lives <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

/** Os pés estão inteiros sobre um buraco (sem pinguela)? Devolve o buraco. */
function holeUnder(g: Game): Obstacle | null {
  const left = RULES.runnerX + RULES.hitInset;
  const right = RULES.runnerX + RULES.runner.width - RULES.hitInset;
  for (const o of g.obstacles) {
    if (o.kind === 'buraco' && !o.hit && o.x <= left && o.x + o.width >= right) {
      return o;
    }
  }
  return null;
}

function moveRunner(g: Game, input: Input, dt: number, rng: () => number) {
  const r = g.runner;
  const pressed = !!input.jumpPress || (input.jump && !g.jumpWasHeld);
  g.jumpWasHeld = input.jump;
  if (pressed) {
    r.buffer = RULES.jumpBuffer;
  }
  if (r.onGround) {
    r.coyote = RULES.coyoteTime;
  }
  if (r.buffer > 0 && (r.onGround || r.coyote > 0)) {
    r.vy = RULES.jumpSpeed;
    r.onGround = false;
    r.coyote = 0;
    r.buffer = 0;
    g.jumps += 1;
    g.events.push({ kind: 'jump' });
  }
  r.buffer = Math.max(0, r.buffer - dt);
  const duck = input.duck && r.vy <= 0; // abaixar não corta o pulo na subida
  if (duck && !r.ducking && r.onGround) {
    g.ducks += 1;
    g.events.push({ kind: 'duck' });
  }
  r.ducking = input.duck;
  if (r.onGround) {
    return;
  }
  r.coyote = Math.max(0, r.coyote - dt);
  // parábola exata no passo: a altura do pulo não depende do quadro
  const gravity = RULES.gravity * (duck ? RULES.fastFall : 1);
  r.h += r.vy * dt - 0.5 * gravity * dt * dt;
  r.vy -= gravity * dt;
  if (r.h <= 0) {
    r.h = 0;
    r.vy = 0;
    r.onGround = true;
    puffs(g, RULES.runnerX + RULES.runner.width / 2, 0, 4, true, rng);
  }
}

/** Avança `dt` segundos. Fora de uma corrida em andamento, só os efeitos se mexem. */
export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  for (let i = g.puffs.length - 1; i >= 0; i--) {
    const p = g.puffs[i];
    p.ttl -= dt;
    if (p.ttl <= 0) {
      g.puffs.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.h += p.vy * dt;
    p.vy -= (p.dust ? 0 : 200) * dt;
  }
  for (let i = g.popups.length - 1; i >= 0; i--) {
    const p = g.popups[i];
    p.ttl -= dt;
    p.h += 40 * dt;
    if (p.ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  if (g.notice) {
    g.notice.ttl -= dt;
    if (g.notice.ttl <= 0) {
      g.notice = null;
    }
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  g.runner.blink = Math.max(0, g.runner.blink - dt);

  // --- velocidade: sobe até a do degrau atual; o cenário rola
  g.speed = Math.min(speedAt(g.level, g.tuning), g.speed + RULES.speed.ramp * g.tuning.pace * dt);
  const dx = g.speed * dt;
  g.distance += dx;
  g.spawnAt -= dx;
  for (const o of g.obstacles) {
    o.x -= dx;
  }
  for (const p of g.puffs) {
    if (p.dust) {
      p.x -= dx;
    }
  }

  // --- marcos e degraus de velocidade
  const m = meters(g);
  const mark = Math.floor(m / RULES.milestoneMeters) * RULES.milestoneMeters;
  if (mark > g.milestone) {
    g.milestone = mark;
    popup(g, 'milestone', mark);
    g.events.push({ kind: 'milestone', meters: mark });
  }
  const level = Math.min(RULES.speed.maxLevel, 1 + Math.floor(m / RULES.metersPerLevel));
  if (level > g.level) {
    g.level = level;
    g.notice = { kind: level === RULES.speed.maxLevel ? 'maxSpeed' : 'faster', ttl: RULES.noticeTime };
    g.events.push({ kind: 'levelUp', level });
  }

  moveRunner(g, input, dt, rng);

  // --- obstáculos: saem pela borda da seriema, nascem atrás do Guará
  for (let i = g.obstacles.length - 1; i >= 0; i--) {
    if (g.obstacles[i].x + g.obstacles[i].width < -40) {
      g.obstacles.splice(i, 1);
    }
  }
  while (g.spawnAt <= g.width + 40 && g.obstacles.length < RULES.maxObstacles) {
    spawnObstacle(g, rng);
  }

  // --- buraco sob os pés, colisões por caixas e obstáculos superados
  const r = g.runner;
  if (r.onGround) {
    const hole = holeUnder(g);
    if (hole) {
      crash(g, hole, rng);
      if (g.phase !== 'playing') {
        return;
      }
    }
  }
  const inset = RULES.hitInset;
  const left = RULES.runnerX + inset;
  const right = RULES.runnerX + RULES.runner.width - inset;
  const bottom = r.h + inset;
  const top = r.h + runnerHeight(r) - inset;
  for (const o of g.obstacles) {
    if (o.hit || o.passed) {
      continue;
    }
    if (o.x + o.width < left) {
      o.passed = true;
      g.cleared += 1;
      g.events.push({ kind: 'cleared', obstacle: o.kind });
      continue;
    }
    if (o.kind === 'buraco' || o.x >= right) {
      continue;
    }
    const oBottom = o.kind === 'galho' ? RULES.galho.clearance : 0;
    const oTop = oBottom + o.height;
    if (bottom < oTop && top > oBottom) {
      crash(g, o, rng);
      if (g.phase !== 'playing') {
        return;
      }
    }
  }
}
