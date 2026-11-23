// Motor do Salto Rítmico: um corredor parado na horizontal, com gravidade, pulo
// variável e agachamento, e um cenário que rola com obstáculos. TypeScript puro
// (sem React nem desenho), testado com node --test. O estado é mutado no lugar a
// cada passo, e a aleatoriedade chega por `rng` para os testes serem determinísticos.
//
// Regras: ela corre sozinha; W/↑/espaço pulam (segurar sobe mais, soltar cedo corta
// a subida), S/↓ agacha (caixa mais baixa; no ar, desce mais rápido). Blocos no chão
// e buracos exigem pulo, obstáculos aéreos exigem agachar. Encostar num obstáculo ou
// cair num buraco encerra a partida. A métrica é a distância, em metros inteiros. A
// velocidade sobe um degrau a cada `metersPerLevel` até o teto, e o espaço entre dois
// obstáculos nunca é menor que o alcance do pulo na velocidade em que eles chegam.
//
// Tela inteira: a pista atravessa a área de trabalho no pé da tela, na altura da base
// dela, e ela faz parte da cena — os obstáculos saem de trás do corpo dela (lado livre)
// e correm até o corredor, que fica perto da borda oposta, correndo na direção dela.
// Com ela à esquerda, tudo se espelha (`Track.dir`).
//
// Coordenadas: a física é em unidades de mundo (u), numa pista 1D: x = 0 é a borda da
// tela do lado do corredor e cresce na direção dela; `g.width` é a borda do corpo dela
// (onde os obstáculos nascem); y para baixo, chão em `RULES.groundY`. `trackLayout`
// escolhe a escala (px por u) para que entre a saída dos obstáculos e o corredor caibam
// sempre `minVisible` u (o tempo de reação não depende da tela) e o pulo mais alto não
// passe sob o placar; `toArenaX/Y` convertem para a arena.
import { type AgeTuning, NO_TUNING } from '../shared/age';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export type ObstacleKind = 'block' | 'air' | 'pit';
export type OverReason = ObstacleKind;

/** `x` é a borda do lado do corredor (pista, u); `height` é a altura do bloco ou da peça aérea (0 no buraco). */
export type Obstacle = {
  kind: ObstacleKind;
  x: number;
  width: number;
  height: number;
  /** Já passou pelo corredor (conta como superado). */
  passed: boolean;
  /** Menor folga vertical enquanto ele esteve sobre/sob o corredor (para o "raspou!"). */
  closest: number;
};

export type Runner = {
  /** Pés (base da caixa), em y de mundo; no chão vale `RULES.groundY`. */
  y: number;
  vy: number;
  onGround: boolean;
  crouching: boolean;
  /** Segurando o pulo, com a gravidade reduzida, por até `maxHold`. */
  holding: boolean;
  holdTime: number;
  /** Tempo que ainda dá para pular depois de perder o chão. */
  coyote: number;
  /** Pulo pedido há pouco, esperando o chão. */
  buffer: number;
  alive: boolean;
};

export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: 'hit' | 'dust';
};
/** Texto que sobe e some: o "raspou!" (`nearMiss`) ou um marco de distância (`meters`); o texto no idioma vem do render. */
export type Popup = {
  x: number;
  y: number;
  kind: 'nearMiss' | 'milestone';
  meters: number;
  ttl: number;
  life: number;
};
/** Aviso de degrau de velocidade ("MAIS RÁPIDO", "VELOCIDADE MÁXIMA"). */
export type Notice = 'faster' | 'maxSpeed';

/** `jumpPress`: o pulo foi apertado desde o último passo (um toque rápido entre dois quadros também conta). */
export type Input = { jump: boolean; crouch: boolean; jumpPress?: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'jump' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'milestone'; meters: number }
  | { kind: 'nearMiss' }
  | { kind: 'over'; reason: OverReason };

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };

/** Como a pista (u) se encaixa na arena (px): arenaX = originX + dir · x · scale. */
export type Track = {
  scale: number;
  originX: number;
  /** +1 com ela à direita (obstáculos andam para a esquerda); -1 espelhado. */
  dir: 1 | -1;
  /** y da arena da linha do chão. */
  groundPx: number;
  herRight: boolean;
  arenaWidth: number;
  arenaHeight: number;
};

export type Game = {
  phase: Phase;
  /** Comprimento da pista visível (u): da borda da tela do corredor até a borda do corpo dela. */
  width: number;
  track: Track;
  runner: Runner;
  obstacles: Obstacle[];
  sparks: Spark[];
  popups: Popup[];
  /** Velocidade de rolagem atual (unidades/s). */
  speed: number;
  level: number;
  /** Unidades percorridas; os metros são `meters(g)`. */
  distance: number;
  /** Último marco de 100 m anunciado. */
  milestone: number;
  /** Onde nasce o próximo obstáculo (pista, u; anda com o cenário). */
  spawnAt: number;
  spawned: number;
  cleared: number;
  jumps: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  /** Aviso discreto no lado livre ("MAIS RÁPIDO"). */
  notice: { kind: Notice; ttl: number } | null;
  overReason: OverReason | null;
  /** O pulo estava apertado no passo anterior (para achar o momento do aperto). */
  jumpWasHeld: boolean;
  /**
   * Ajuste pela idade de quem joga (shared/age): para os menores a pista corre mais devagar
   * (`speed` × pace) e o espaço entre obstáculos conta uma reação mais lenta (× time). O
   * pulo é o mesmo.
   */
  tuning: AgeTuning;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo (unidades de mundo, segundos). */
export const RULES = {
  groundY: 320, // linha do chão (u); só a diferença para ela importa
  runnerX: 60, // borda de trás do corredor, a partir da borda da tela
  /** Pista entre a saída dos obstáculos (o corpo dela) e a frente do corredor, no mínimo. */
  minVisible: 880,
  /** O chão fica esta faixa acima da base dela, para buracos e marcas aparecerem. */
  groundBand: 40,
  maxScale: 2, // px por u, em telas muito grandes
  hudGap: 16, // u entre o topo do pulo mais alto e o placar
  runner: { width: 30, height: 56, crouchHeight: 30 },
  hitInset: 4, // a caixa de colisão é um pouco menor que o desenho, para perdoar raspões
  gravity: 2400, // unidades/s²
  jumpSpeed: 700, // impulso inicial
  holdGravity: 0.5, // fator da gravidade enquanto o pulo é segurado, subindo
  maxHold: 0.2, // s: segurar além disso não sobe mais
  cutSpeed: 520, // soltar cedo corta a subida para esta velocidade
  fastFall: 2.5, // fator da gravidade agachado no ar
  maxFall: 1500, // velocidade máxima de queda
  /** Tolerância de pulo depois de perder o chão (beira do buraco): 0,1 s. */
  coyoteTime: 0.1,
  /** Pulo apertado até 0,12 s antes de tocar o chão sai assim que toca. */
  jumpBuffer: 0.12,
  /** Velocidade: começa em `start`, sobe `step` por nível até `maxLevel`, chegando lá a `ramp` unidades/s². */
  speed: { start: 330, step: 45, maxLevel: 9, ramp: 40 },
  metersPerLevel: 150,
  unitsPerMeter: 30,
  milestoneMeters: 100,
  /** Espaço mínimo = alcance do pulo cheio + reação + margem; o sorteio soma até `gapExtra` disso. */
  reactionTime: 0.3,
  gapMargin: 30,
  gapExtra: 0.9,
  firstGap: 0.6, // s: o primeiro obstáculo nasce esse tempo além da borda dela (escondido)
  easyStart: 2, // os primeiros obstáculos são blocos baixos
  block: { minWidth: 22, maxWidth: 72, minHeight: 26, maxHeight: 62, easyHeight: 38 },
  /** Aéreo: a base fica `clearance` acima do chão (agachado passa, de pé bate). */
  air: {
    clearance: 40,
    minHeight: 22,
    maxHeight: 34,
    minWidth: 40,
    maxWidth: 76,
    fromLevel: 2,
    chance: 0.28,
  },
  /** Buraco: afunda `death` e acabou; de volta ao chão até `stepUp` abaixo, sobe o degrau. */
  pit: { minWidth: 50, maxWidth: 110, fromLevel: 3, chance: 0.16, death: 26, stepUp: 8 },
  clearMargin: 20, // folga exigida ao calcular a largura máxima transponível
  maxObstacles: 10,
  nearMiss: 10, // folga vertical abaixo disso é um "raspou!"
  sparkLife: 0.7,
  maxSparks: 80,
  popupLife: 0.9,
  noticeTime: 1.6,
} as const;

// --- perfil do pulo cheio (segurado o tempo todo), simulado uma vez com passo fino

type JumpProfile = { airTime: number; apex: number; heights: number[]; dt: number };

function simulateJump(hold: boolean): JumpProfile {
  const dt = 1 / 480;
  const heights: number[] = [];
  let y = 0;
  let vy: number = RULES.jumpSpeed;
  let held = 0;
  let apex = 0;
  while (heights.length < 4000) {
    const holding = hold && held < RULES.maxHold && vy > 0;
    if (!hold && vy > RULES.cutSpeed) {
      vy = RULES.cutSpeed;
    }
    held += dt;
    vy -= RULES.gravity * (holding ? RULES.holdGravity : 1) * dt;
    y += vy * dt;
    if (y <= 0) {
      break;
    }
    heights.push(y);
    apex = Math.max(apex, y);
  }
  return { airTime: heights.length * dt, apex, heights, dt };
}

/** Pulo cheio e pulo de toque (solto na hora), para o espaçamento e os testes. */
export const FULL_JUMP = simulateJump(true);
export const TAP_JUMP = simulateJump(false);

/** Quanto tempo o pulo cheio passa com os pés acima de `h`. */
export function timeAbove(h: number): number {
  let n = 0;
  for (const y of FULL_JUMP.heights) {
    if (y > h) {
      n++;
    }
  }
  return n * FULL_JUMP.dt;
}

/** Distância horizontal coberta por um pulo cheio na velocidade `v`. */
export function jumpReach(v: number): number {
  return v * FULL_JUMP.airTime;
}

/** Menor espaço entre dois obstáculos (borda a borda) na velocidade `v`: pousar e ter tempo de pular de novo. */
export function minGap(v: number, tuning: AgeTuning = NO_TUNING): number {
  return jumpReach(v) + v * RULES.reactionTime * tuning.time + RULES.gapMargin;
}

/** Bloco mais largo que o pulo cheio transpõe na altura `h` e na velocidade `v`. */
export function maxBlockWidth(v: number, h: number): number {
  return Math.min(RULES.block.maxWidth, v * timeAbove(h) - RULES.runner.width - RULES.clearMargin);
}

/** Buraco mais largo que o pulo de toque transpõe na velocidade `v`. */
export function maxPitWidth(v: number): number {
  return Math.min(RULES.pit.maxWidth, v * TAP_JUMP.airTime - RULES.clearMargin);
}

export function speedAt(level: number, tuning: AgeTuning = NO_TUNING): number {
  const { start, step, maxLevel } = RULES.speed;
  return (start + step * (Math.min(level, maxLevel) - 1)) * tuning.pace;
}

export function meters(g: Game): number {
  return Math.floor(g.distance / RULES.unitsPerMeter);
}

/** Altura atual da caixa do corredor. */
export function runnerHeight(r: Runner): number {
  return r.crouching ? RULES.runner.crouchHeight : RULES.runner.height;
}

function freshRunner(): Runner {
  return {
    y: RULES.groundY,
    vy: 0,
    onGround: true,
    crouching: false,
    holding: false,
    holdTime: 0,
    coyote: RULES.coyoteTime,
    buffer: 0,
    alive: true,
  };
}

/**
 * Encaixa a pista na arena. `body` é o corpo dela (`herBody`), `hud` o retângulo do
 * placar, ambos em coordenadas da arena.
 */
export function trackLayout(width: number, height: number, body: Box, hud: Box): Track {
  const herRight = body.x + body.width / 2 > width / 2;
  const edge = herRight ? body.x : body.x + body.width;
  const free = Math.max(1, herRight ? edge : width - edge);
  const base = Math.min(height, body.y + body.height);
  // largura: a pista mínima cabe no lado livre; altura: o pulo mais alto fica abaixo do placar
  const tallest = RULES.groundBand + FULL_JUMP.apex + RULES.runner.height + RULES.hudGap;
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

/** Os botões de toque do Salto: um em cada canto de baixo (▼ e ▲), para `touchZones`. */
export const TOUCH_CORNERS = { left: 1, right: 1 } as const;

/**
 * No toque, a pista sobe acima dos botões dos cantos de baixo (senão cobririam o
 * corredor): o corpo dela "termina" `lift` px (do jogo, a `strip` de `touchZones`) mais
 * acima, até 60% dele.
 */
export function aboveButtons(body: Box, lift: number): Box {
  return { ...body, height: Math.max(body.height * 0.4, body.height - lift) };
}

/** x da pista (u) → x da arena (px). */
export function toArenaX(g: Game, x: number): number {
  return g.track.originX + g.track.dir * x * g.track.scale;
}

/** y do mundo (u) → y da arena (px). */
export function toArenaY(g: Game, y: number): number {
  return g.track.groundPx + (y - RULES.groundY) * g.track.scale;
}

/** `width`/`height`: a arena; `body`: o corpo dela; `hud`: o placar (coordenadas da arena). */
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
    sparks: [],
    popups: [],
    speed: speedAt(1, tuning),
    level: 1,
    distance: 0,
    milestone: 0,
    spawnAt: 0,
    spawned: 0,
    cleared: 0,
    jumps: 0,
    time: 0,
    notice: null,
    overReason: null,
    jumpWasHeld: false,
    tuning,
    events: [],
  };
  resizeGame(g, width, height, body, hud);
  return g;
}

/** A arena mudou (a janela cresce depois de o jogo montar) ou ela mudou de lugar. */
export function resizeGame(g: Game, width: number, height: number, body: Box, hud: Box) {
  g.track = trackLayout(width, height, body, hud);
  const edge = g.track.herRight ? body.x : body.x + body.width;
  g.width = Math.max(1, Math.abs(edge - g.track.originX)) / g.track.scale;
}

export function startMatch(g: Game) {
  g.phase = 'playing';
  g.runner = freshRunner();
  g.obstacles = [];
  g.sparks = [];
  g.popups = [];
  g.speed = speedAt(1, g.tuning);
  g.level = 1;
  g.distance = 0;
  g.milestone = 0;
  g.spawnAt = g.width + g.speed * RULES.firstGap;
  g.spawned = 0;
  g.cleared = 0;
  g.jumps = 0;
  g.time = 0;
  g.notice = null;
  g.overReason = null;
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

// Velocidade usada para espaçar um obstáculo novo: a do próximo degrau, porque ele
// pode subir enquanto o obstáculo atravessa o campo (um campo é bem menos que um degrau).
function planSpeed(g: Game) {
  return Math.max(g.speed, speedAt(g.level + 1, g.tuning));
}

const between = (rng: () => number, min: number, max: number) => min + rng() * Math.max(0, max - min);

/** Cria um obstáculo em `spawnAt` e marca onde nasce o seguinte. Exportado para os testes. */
export function spawnObstacle(g: Game, rng: () => number) {
  const v = planSpeed(g);
  const easy = g.spawned < RULES.easyStart;
  const roll = rng();
  let kind: ObstacleKind = 'block';
  if (!easy && g.level >= RULES.air.fromLevel && roll < RULES.air.chance) {
    kind = 'air';
  } else if (!easy && g.level >= RULES.pit.fromLevel && roll < RULES.air.chance + RULES.pit.chance) {
    kind = 'pit';
  }
  let width: number;
  let height = 0;
  if (kind === 'block') {
    const b = RULES.block;
    height = Math.round(between(rng, b.minHeight, easy ? b.easyHeight : b.maxHeight));
    width = Math.round(between(rng, b.minWidth, maxBlockWidth(v, height)));
  } else if (kind === 'air') {
    const a = RULES.air;
    height = Math.round(between(rng, a.minHeight, a.maxHeight));
    width = Math.round(between(rng, a.minWidth, a.maxWidth));
  } else {
    width = Math.round(between(rng, RULES.pit.minWidth, maxPitWidth(v)));
  }
  g.obstacles.push({ kind, x: g.spawnAt, width, height, passed: false, closest: Infinity });
  g.spawned += 1;
  g.spawnAt += width + minGap(v, g.tuning) * (1 + rng() * RULES.gapExtra);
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
    const a = color === 'dust' ? Math.PI + rng() * Math.PI : rng() * Math.PI * 2;
    const v = speed * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.5 + 0.5 * rng()) * (color === 'dust' ? 0.5 : 1);
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color });
  }
}

function popup(g: Game, x: number, y: number, kind: Popup['kind'], meters = 0) {
  g.popups.push({ x, y, kind, meters, ttl: RULES.popupLife, life: RULES.popupLife });
}

function endMatch(g: Game, reason: OverReason, rng: () => number) {
  const r = g.runner;
  r.alive = false;
  r.holding = false;
  g.phase = 'over';
  g.overReason = reason;
  burst(g, RULES.runnerX + RULES.runner.width / 2, r.y - runnerHeight(r) / 2, 24, 180, 'hit', rng);
  g.events.push({ kind: 'over', reason });
}

// O chão sustenta o corredor se algum pedaço dos pés estiver fora de um buraco.
function supported(g: Game) {
  const left = RULES.runnerX;
  const right = left + RULES.runner.width;
  for (const o of g.obstacles) {
    if (o.kind === 'pit' && o.x <= left && o.x + o.width >= right) {
      return false;
    }
  }
  return true;
}

// Pulo, gravidade, agachamento, chão e buracos.
function moveRunner(g: Game, input: Input, dt: number, rng: () => number) {
  const r = g.runner;
  const pressed = !!input.jumpPress || (input.jump && !g.jumpWasHeld);
  g.jumpWasHeld = input.jump;
  if (pressed) {
    r.buffer = RULES.jumpBuffer;
  }
  if (r.onGround && !supported(g)) {
    r.onGround = false; // a beira do buraco: o coyote começa a contar
  }
  if (r.onGround) {
    r.coyote = RULES.coyoteTime;
  }
  if (r.buffer > 0 && (r.onGround || r.coyote > 0)) {
    r.vy = -RULES.jumpSpeed;
    r.onGround = false;
    r.coyote = 0;
    r.buffer = 0;
    r.holding = true;
    r.holdTime = 0;
    g.events.push({ kind: 'jump' });
    g.jumps += 1;
  }
  r.buffer = Math.max(0, r.buffer - dt);
  r.crouching = input.crouch;
  if (r.onGround) {
    return;
  }
  r.coyote = Math.max(0, r.coyote - dt);

  // pulo variável: segurando (até maxHold, subindo) a gravidade é menor; soltar ou agachar corta a subida
  if (r.holding && (!input.jump || input.crouch || r.holdTime >= RULES.maxHold || r.vy >= 0)) {
    if ((!input.jump || input.crouch) && r.vy < -RULES.cutSpeed) {
      r.vy = -RULES.cutSpeed;
    }
    r.holding = false;
  }
  let gravity = RULES.gravity;
  if (r.holding) {
    gravity *= RULES.holdGravity;
    r.holdTime += dt;
  } else if (input.crouch) {
    gravity *= RULES.fastFall;
  }
  r.vy = Math.min(RULES.maxFall, r.vy + gravity * dt);
  const prevY = r.y;
  r.y += r.vy * dt;

  const ground = RULES.groundY;
  if (supported(g)) {
    if (r.y >= ground) {
      if (r.vy >= 0 && prevY <= ground + RULES.pit.stepUp) {
        r.y = ground;
        r.vy = 0;
        r.onGround = true;
        r.holding = false;
        burst(g, RULES.runnerX + RULES.runner.width / 2, ground, 4, 60, 'dust', rng);
      } else if (r.y > ground + RULES.pit.stepUp) {
        endMatch(g, 'pit', rng); // bateu na parede do outro lado do buraco
      }
    }
  } else if (r.y > ground + RULES.pit.death) {
    endMatch(g, 'pit', rng);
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
    p.y -= 40 * dt;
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

  // --- velocidade: sobe até a do degrau atual; o cenário rola
  const target = speedAt(g.level, g.tuning);
  g.speed = Math.min(target, g.speed + RULES.speed.ramp * g.tuning.pace * dt);
  const dx = g.speed * dt;
  g.distance += dx;
  g.spawnAt -= dx;
  for (const o of g.obstacles) {
    o.x -= dx;
  }
  for (const s of g.sparks) {
    if (s.color === 'dust') {
      s.x -= dx;
    }
  }

  // --- distância: marcos de 100 m e degraus de velocidade
  const m = meters(g);
  const mark = Math.floor(m / RULES.milestoneMeters) * RULES.milestoneMeters;
  if (mark > g.milestone) {
    g.milestone = mark;
    popup(g, RULES.runnerX + RULES.runner.width / 2, RULES.groundY - 110, 'milestone', mark);
    g.events.push({ kind: 'milestone', meters: mark });
  }
  const level = Math.min(RULES.speed.maxLevel, 1 + Math.floor(m / RULES.metersPerLevel));
  if (level > g.level) {
    g.level = level;
    g.notice = { kind: level === RULES.speed.maxLevel ? 'maxSpeed' : 'faster', ttl: RULES.noticeTime };
    g.events.push({ kind: 'levelUp', level });
  }

  moveRunner(g, input, dt, rng);
  if (g.phase !== 'playing') {
    return;
  }

  // --- obstáculos: saem pela borda da tela do corredor, nascem atrás dela
  for (let i = g.obstacles.length - 1; i >= 0; i--) {
    if (g.obstacles[i].x + g.obstacles[i].width < -20) {
      g.obstacles.splice(i, 1);
    }
  }
  while (g.spawnAt <= g.width + 40 && g.obstacles.length < RULES.maxObstacles) {
    spawnObstacle(g, rng);
  }

  // --- colisões por caixas (os buracos já foram tratados no chão)
  const r = g.runner;
  const inset = RULES.hitInset;
  const left = RULES.runnerX + inset;
  const right = RULES.runnerX + RULES.runner.width - inset;
  const bottom = r.y - inset;
  const top = r.y - runnerHeight(r) + inset;
  for (const o of g.obstacles) {
    if (o.kind === 'pit') {
      if (!o.passed && o.x + o.width < RULES.runnerX) {
        o.passed = true;
        g.cleared += 1;
      }
      continue;
    }
    const oBottom = o.kind === 'air' ? RULES.groundY - RULES.air.clearance : RULES.groundY;
    const oTop = oBottom - o.height;
    if (o.x < right && o.x + o.width > left) {
      if (top < oBottom && bottom > oTop) {
        endMatch(g, o.kind, rng);
        return;
      }
      o.closest = Math.min(o.closest, bottom <= oTop ? oTop - bottom : top - oBottom);
    } else if (!o.passed && o.x + o.width <= left) {
      o.passed = true;
      g.cleared += 1;
      if (o.closest < RULES.nearMiss) {
        popup(g, RULES.runnerX + RULES.runner.width / 2, r.y - runnerHeight(r) - 24, 'nearMiss');
        g.events.push({ kind: 'nearMiss' });
      }
    }
  }
}
