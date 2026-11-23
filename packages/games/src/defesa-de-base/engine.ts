// Motor da Defesa de Base: um canhão fixo no meio da base gira dentro de limites e
// atira nos mísseis que caem do céu. TypeScript puro (sem React nem desenho),
// testado com node --test. O estado é mutado no lugar a cada passo, e a
// aleatoriedade chega por `rng` para os testes serem determinísticos.
//
// Tela inteira (shared/layout.ts → arenaLayout): a arena é a área de trabalho, e ela
// (a personagem) faz parte da cena — está de pé no fim da base e também precisa ser
// defendida. A base é uma faixa no pé da tela ao longo da faixa livre dela; o canhão
// fica no meio dessa faixa. Os mísseis nascem no topo da tela (fora da coluna do
// placar) e descem em linha reta, ora rumo a um segmento da base, ora rumo a ela;
// os que miram a base nunca passam atrás dela nem sob o placar.
//
// Regras: o projétil que toca um míssil vira uma explosão (círculo que cresce e
// some); o que passa raspando (RULES.fuse) explode ali mesmo, como uma espoleta de
// proximidade, porque na tela larga antecipar o alvo no teclado é difícil. A
// explosão destrói os mísseis que tocar, e cada míssil destruído assim explode
// também — reação em cadeia. Na cadeia, o n-ésimo míssil vale n × 25
// pontos (25, 50, 75...), e uma cadeia de 3 ou mais é um combo. Integridade única
// (100) para a defesa toda: míssil na base tira 20, míssil nela tira 25; zero
// encerra a partida. Cada onda tem mais mísseis, mais rápidos e mais deles ao mesmo
// tempo (com teto); quantidade, intervalo e teto escalam com a largura livre (um
// pouco menos que proporcional: o canhão é um só), para a densidade ser parecida em
// telas diferentes, e as velocidades são em alturas da tela por segundo. Entre ondas há uma pausa curta com a faixa "ONDA n" e um bônus.
import { herBody } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };

export type Cannon = {
  /** Pivô do cano, no meio do topo da base. */
  x: number;
  y: number;
  /** Radianos; 0 aponta para cima, cresce no sentido horário, limitado a ±RULES.maxAngle. */
  angle: number;
  /** -1, 0 ou 1: para onde está girando (a velocidade cresce enquanto segura). */
  turning: number;
  turnHeld: number;
};

/** Míssil: sai de (sx, sy) no topo e desce em linha reta até (tx, ty), na base ou nela. */
export type Missile = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  atHer: boolean;
};
export type Shell = { x: number; y: number; vx: number; vy: number };
/** Cadeia de explosões que começou num tiro: conta os mísseis que ela destruiu. */
export type Chain = { count: number };
export type Explosion = {
  x: number;
  y: number;
  age: number;
  radius: number;
  maxRadius: number;
  chain: Chain;
};
export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: 'missile' | 'base' | 'her';
};
/** Texto que sobe e some onde algo aconteceu (+50, -20). O bônus de fim de onda leva a
 *  onda em `wave` (`text` = +100): quem desenha escreve "ONDA 2 +100" no idioma em uso. */
export type Popup = { x: number; y: number; text: string; wave: number | null; ttl: number; life: number };

export type Input = { left: boolean; right: boolean; fire: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'shot' }
  | { kind: 'hit'; points: number; chain: number }
  | { kind: 'combo'; chain: number }
  | { kind: 'lifeLost'; integrity: number }
  | { kind: 'struck'; integrity: number }
  | { kind: 'levelUp'; wave: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Ela (caixa do sprite, para nada passar escondido) e o corpo dela (o alvo). */
  her: Box;
  body: Box;
  herRight: boolean;
  /** Área do placar, onde nada nasce nem passa. */
  hudBox: Box;
  /** A base: de `baseLeft` a `baseRight`, no pé da tela, dividida em segmentos. */
  baseLeft: number;
  baseRight: number;
  /** Mísseis que acertaram cada segmento (só para o desenho: rachaduras). */
  segmentHits: number[];
  /** Escala das ondas pela largura livre (1 = RULES.refWidth). */
  density: number;
  cannon: Cannon;
  missiles: Missile[];
  shells: Shell[];
  explosions: Explosion[];
  sparks: Spark[];
  popups: Popup[];
  score: number;
  integrity: number;
  baseHits: number;
  herHits: number;
  /** s de partida do último acerto nela / na base (para piscar). */
  herFlashAt: number;
  baseFlashAt: number;
  /** Onda atual (ou a próxima, durante o intervalo). */
  wave: number;
  /** false durante o intervalo entre ondas. */
  waveActive: boolean;
  breakLeft: number;
  waveSize: number;
  spawned: number;
  nextSpawnAt: number;
  /** Quando a faixa "ONDA n" apareceu (s de partida). */
  bannerAt: number;
  kills: number;
  shots: number;
  /** Tiros que explodiram (tocaram ou passaram raspando num míssil), para a precisão no fim. */
  shotHits: number;
  bestChain: number;
  nextShotAt: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo. Velocidades em alturas da tela por segundo. */
export const RULES = {
  maxAngle: (80 * Math.PI) / 180, // limite do cano para cada lado da vertical (alcança os cantos de cima)
  /** Giro (rad/s): começa em `min` (mira fina) e chega a `max` depois de `ramp` s segurando. */
  turnSpeed: { min: 1.1, max: 2.8, ramp: 0.35 },
  barrel: 34, // comprimento do cano (px)
  fireEvery: 0.22, // intervalo mínimo entre tiros (s)
  maxShells: 12,
  shellSpeed: 1.2, // alturas/s (rápido: a tela é larga e antecipar o alvo no teclado é difícil)
  shellRadius: 3,
  fuse: 40, // px: o tiro que passa a esta distância de um míssil explode ali (espoleta de proximidade)
  missileRadius: 12, // raio de colisão (generoso: o desenho é menor, e mirar no teclado é difícil)
  /** Velocidade do míssil por onda, × (1 ± spread) sorteado; teto em `max`. */
  missileSpeed: { start: 0.07, step: 0.012, max: 0.2, spread: 0.15 },
  /** Largura livre de referência: as quantidades abaixo valem para ela e escalam com a largura (entre min e max). */
  refWidth: 1200,
  /**
   * Densidade = (largura livre / refWidth) ^ power, entre min e max. Um pouco menos que
   * proporcional: o canhão é um só (giro e cadência fixos), e com 1 a tela larga ficava
   * bem mais difícil que a de 1440.
   */
  density: { power: 0.6, min: 0.7, max: 1.5 },
  /** Mísseis por onda (× densidade). */
  waveSize: { start: 6, step: 2, max: 36 },
  /** Intervalo entre mísseis (s, ÷ densidade), ± jitter. */
  spawnEvery: { start: 2, step: 0.18, min: 0.5, jitter: 0.3 },
  /** Mísseis ao mesmo tempo (× densidade). */
  maxAlive: { start: 3, step: 1, max: 12 },
  herShare: 0.3, // fração dos mísseis que mira nela
  firstBreak: 2, // s antes da primeira onda (a faixa "ONDA 1")
  waveBreak: 2.5, // s entre ondas
  bannerTime: 2.2,
  /** Explosão do tiro e das da cadeia (px); cresce em `grow` s, fica `hold`, encolhe em `fade`. */
  explosion: { radius: 50, chainRadius: 44, grow: 0.3, hold: 0.2, fade: 0.3 },
  maxExplosions: 24,
  integrity: 100,
  baseDamage: 20, // por míssil que chega à base
  herDamage: 25, // por míssil que chega nela
  baseHeight: 26, // px, faixa no pé da tela
  baseSegments: 6,
  baseMargin: 30, // px entre a base e a borda da tela (e 10 do lado dela)
  spawnMargin: 24, // px das bordas laterais para nascer
  missilePoints: 25, // × posição na cadeia
  waveBonus: 50, // × número da onda concluída
  comboChain: 3, // cadeia a partir da qual é combo
  flash: 0.5, // s piscando depois de um acerto
  sparkLife: 0.7,
  maxSparks: 160,
  popupLife: 0.9,
} as const;

const TAU = Math.PI * 2;

export const waveSizeAt = (wave: number, density = 1) =>
  Math.max(
    3,
    Math.round(
      Math.min(RULES.waveSize.max, RULES.waveSize.start + RULES.waveSize.step * (wave - 1)) * density,
    ),
  );
export const missileSpeedAt = (wave: number) =>
  Math.min(RULES.missileSpeed.max, RULES.missileSpeed.start + RULES.missileSpeed.step * (wave - 1));
export const spawnEveryAt = (wave: number, density = 1) =>
  Math.max(RULES.spawnEvery.min, RULES.spawnEvery.start - RULES.spawnEvery.step * (wave - 1)) / density;
export const maxAliveAt = (wave: number, density = 1) =>
  Math.max(
    2,
    Math.round(
      Math.min(RULES.maxAlive.max, RULES.maxAlive.start + RULES.maxAlive.step * (wave - 1)) * density,
    ),
  );

/** Topo da base (onde os mísseis explodem e o canhão fica). */
export const baseTop = (g: Game) => g.height - RULES.baseHeight;

/** Ângulo do cano (0 = para cima) que aponta do pivô para (x, y). */
export function aimAngle(g: Game, x: number, y: number) {
  return Math.atan2(x - g.cannon.x, g.cannon.y - y);
}

/**
 * Comando para levar o cano até o ponto (x, y) da arena — o toque no céu: gira como as
 * setas (mesma velocidade) e atira quando está mirado. Ponto fora do alcance: vai até o limite.
 */
export function aimAt(g: Game, x: number, y: number): Input {
  const a = Math.max(-RULES.maxAngle, Math.min(RULES.maxAngle, aimAngle(g, x, y)));
  const err = a - g.cannon.angle;
  return { left: err < -0.02, right: err > 0.02, fire: Math.abs(err) < 0.04 };
}

/** Segundos até o míssil chegar ao alvo. */
export function timeToImpact(m: Missile) {
  return Math.hypot(m.tx - m.x, m.ty - m.y) / (Math.hypot(m.vx, m.vy) || 1);
}

/** O míssil mais perigoso: o que chega primeiro ao alvo (na base ou nela), ou null. */
export function mostDangerous(g: Game): Missile | null {
  let best: Missile | null = null;
  let bestT = Infinity;
  for (const m of g.missiles) {
    const t = timeToImpact(m);
    if (t < bestT) {
      best = m;
      bestT = t;
    }
  }
  return best;
}

export function inBox(x: number, y: number, b: Box, pad = 0) {
  return x > b.x - pad && x < b.x + b.width + pad && y > b.y - pad && y < b.y + b.height + pad;
}

/** O segmento (ax, ay)–(bx, by) cruza a caixa (aumentada de `pad`)? Recorte de Liang–Barsky. */
export function segmentCrossesBox(ax: number, ay: number, bx: number, by: number, b: Box, pad = 0) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, ax - (b.x - pad)],
    [dx, b.x + b.width + pad - ax],
    [-dy, ay - (b.y - pad)],
    [dy, b.y + b.height + pad - ay],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) {
        return false;
      }
    } else {
      const t = q / p;
      if (p < 0) {
        t0 = Math.max(t0, t);
      } else {
        t1 = Math.min(t1, t);
      }
      if (t0 > t1) {
        return false;
      }
    }
  }
  return true;
}

// Base, canhão e densidade a partir do tamanho e de onde ela está.
function placeScene(g: Game) {
  g.body = herBody(g.her);
  g.herRight = g.her.x + g.her.width / 2 > g.width / 2;
  let left = g.herRight ? RULES.baseMargin : g.her.x + g.her.width + 10;
  let right = g.herRight ? g.her.x - 10 : g.width - RULES.baseMargin;
  // ela ocupando quase tudo (janela pequena, antes de crescer): a base usa a largura toda
  if (right - left < 300) {
    left = RULES.baseMargin;
    right = g.width - RULES.baseMargin;
  }
  g.baseLeft = left;
  g.baseRight = right;
  g.cannon.x = (left + right) / 2;
  g.cannon.y = baseTop(g);
  const d = Math.pow((right - left) / RULES.refWidth, RULES.density.power);
  g.density = Math.min(RULES.density.max, Math.max(RULES.density.min, d));
}

export function createGame(width: number, height: number, her: Box, hudBox: Box): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    her,
    body: herBody(her),
    herRight: true,
    hudBox,
    baseLeft: 0,
    baseRight: width,
    segmentHits: new Array<number>(RULES.baseSegments).fill(0),
    density: 1,
    cannon: { x: 0, y: 0, angle: 0, turning: 0, turnHeld: 0 },
    missiles: [],
    shells: [],
    explosions: [],
    sparks: [],
    popups: [],
    score: 0,
    integrity: RULES.integrity,
    baseHits: 0,
    herHits: 0,
    herFlashAt: -Infinity,
    baseFlashAt: -Infinity,
    wave: 1,
    waveActive: false,
    breakLeft: RULES.firstBreak,
    waveSize: 0,
    spawned: 0,
    nextSpawnAt: 0,
    bannerAt: 0,
    kills: 0,
    shots: 0,
    shotHits: 0,
    bestChain: 0,
    nextShotAt: 0,
    time: 0,
    events: [],
  };
  placeScene(g);
  g.waveSize = waveSizeAt(1, g.density);
  return g;
}

/**
 * A janela mudou de tamanho (ou ela de lugar): tudo o que está em jogo acompanha na
 * mesma proporção; base, canhão e densidade são recalculados.
 */
export function resizeGame(g: Game, width: number, height: number, her: Box, hudBox: Box) {
  if (g.width > 0 && g.height > 0 && width > 0 && height > 0) {
    const kx = width / g.width;
    const ky = height / g.height;
    for (const m of g.missiles) {
      m.x *= kx;
      m.y *= ky;
      m.sx *= kx;
      m.sy *= ky;
      m.tx *= kx;
      m.ty *= ky;
      m.vx *= kx;
      m.vy *= ky;
    }
    for (const s of g.shells) {
      s.x *= kx;
      s.y *= ky;
    }
    for (const e of g.explosions) {
      e.x *= kx;
      e.y *= ky;
    }
  }
  g.width = width;
  g.height = height;
  g.her = her;
  g.hudBox = hudBox;
  placeScene(g);
}

/** Começa (ou recomeça) uma partida: defesa inteira, onda 1 depois de um breve intervalo. */
export function startMatch(g: Game) {
  g.phase = 'playing';
  g.cannon.angle = 0;
  g.cannon.turning = 0;
  g.cannon.turnHeld = 0;
  placeScene(g);
  g.segmentHits.fill(0);
  g.missiles = [];
  g.shells = [];
  g.explosions = [];
  g.sparks = [];
  g.popups = [];
  g.score = 0;
  g.integrity = RULES.integrity;
  g.baseHits = 0;
  g.herHits = 0;
  g.herFlashAt = -Infinity;
  g.baseFlashAt = -Infinity;
  g.wave = 1;
  g.waveActive = false;
  g.breakLeft = RULES.firstBreak;
  g.waveSize = waveSizeAt(1, g.density);
  g.spawned = 0;
  g.nextSpawnAt = 0;
  g.bannerAt = 0;
  g.kills = 0;
  g.shots = 0;
  g.shotHits = 0;
  g.bestChain = 0;
  g.nextShotAt = 0;
  g.time = 0;
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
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

function popup(g: Game, x: number, y: number, text: string, wave: number | null = null) {
  g.popups.push({ x, y, text, wave, ttl: RULES.popupLife, life: RULES.popupLife });
}

// Raio da explosão pela idade: cresce rápido, fica, encolhe; 0 quando acabou.
function explosionRadius(e: Explosion) {
  const { grow, hold, fade } = RULES.explosion;
  if (e.age < grow) {
    const t = e.age / grow;
    return e.maxRadius * (1 - (1 - t) * (1 - t));
  }
  if (e.age < grow + hold) {
    return e.maxRadius;
  }
  return e.maxRadius * Math.max(0, 1 - (e.age - grow - hold) / fade);
}

/** Um míssil destruído: pontos pela posição na cadeia, e ele explode também (continua a cadeia). */
function destroyMissile(g: Game, i: number, chain: Chain, maxRadius: number) {
  const m = g.missiles[i];
  g.missiles.splice(i, 1);
  chain.count += 1;
  g.kills += 1;
  g.bestChain = Math.max(g.bestChain, chain.count);
  const points = RULES.missilePoints * chain.count;
  g.score += points;
  popup(g, m.x, m.y - 14, chain.count > 1 ? `+${points}  x${chain.count}` : `+${points}`);
  g.events.push({ kind: 'hit', points, chain: chain.count });
  if (chain.count === RULES.comboChain) {
    g.events.push({ kind: 'combo', chain: chain.count });
  }
  if (g.explosions.length < RULES.maxExplosions) {
    g.explosions.push({ x: m.x, y: m.y, age: 0, radius: 0, maxRadius, chain });
  }
}

/** Segmento da base em x (0..baseSegments-1), ou -1 fora dela. */
export function segmentAt(g: Game, x: number) {
  if (x < g.baseLeft || x > g.baseRight) {
    return -1;
  }
  return Math.min(
    RULES.baseSegments - 1,
    Math.floor(((x - g.baseLeft) / (g.baseRight - g.baseLeft)) * RULES.baseSegments),
  );
}

// x de nascimento no topo, fora da coluna do placar.
function spawnX(g: Game, rng: () => number) {
  const lo = RULES.spawnMargin;
  const hi = g.width - RULES.spawnMargin;
  const hudLo = Math.max(lo, g.hudBox.x);
  const hudHi = Math.min(hi, g.hudBox.x + g.hudBox.width);
  const gap = Math.max(0, hudHi - hudLo);
  const x = lo + rng() * Math.max(0, hi - lo - gap);
  return x < hudLo ? x : x + gap;
}

function spawnMissile(g: Game, rng: () => number) {
  const atHer = rng() < RULES.herShare;
  const sy = -RULES.missileRadius;
  let sx = 0;
  let tx = 0;
  let ty = 0;
  // sorteia até achar um caminho que não passe sob o placar nem (mirando a base) atrás dela
  for (let tries = 0; tries < 24; tries++) {
    sx = spawnX(g, rng);
    if (atHer) {
      tx = g.body.x + g.body.width * (0.3 + 0.4 * rng());
      ty = g.body.y + g.body.height * (0.15 + 0.3 * rng());
    } else {
      const seg = (g.baseRight - g.baseLeft) / RULES.baseSegments;
      tx = g.baseLeft + seg * (Math.floor(rng() * RULES.baseSegments) + 0.15 + 0.7 * rng());
      ty = baseTop(g);
    }
    const underHud = segmentCrossesBox(sx, sy, tx, ty, g.hudBox, RULES.missileRadius);
    const behindHer = !atHer && segmentCrossesBox(sx, sy, tx, ty, g.her, RULES.missileRadius);
    if (!underHud && !behindHer) {
      break;
    }
  }
  const speed = missileSpeedAt(g.wave) * (1 + RULES.missileSpeed.spread * (2 * rng() - 1)) * g.height;
  const d = Math.hypot(tx - sx, ty - sy) || 1;
  g.missiles.push({
    x: sx,
    y: sy,
    vx: ((tx - sx) / d) * speed,
    vy: ((ty - sy) / d) * speed,
    sx,
    sy,
    tx,
    ty,
    atHer,
  });
  g.spawned += 1;
  const every = spawnEveryAt(g.wave, g.density);
  g.nextSpawnAt = g.time + every * (1 + RULES.spawnEvery.jitter * (2 * rng() - 1));
}

// Distância² do ponto (px, py) ao segmento (ax, ay)–(bx, by): o projétil é rápido e
// atravessaria o míssil entre dois quadros se só o ponto final contasse.
function segmentDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  const cx = ax + dx * t - px;
  const cy = ay + dy * t - py;
  return cx * cx + cy * cy;
}

function endMatch(g: Game, rng: () => number) {
  g.phase = 'over';
  g.cannon.turning = 0;
  burst(g, g.cannon.x, g.cannon.y, 30, 200, 'base', rng);
  g.events.push({ kind: 'over' });
}

/** Avança `dt` segundos. Pausado, nada se mexe; fora da partida, só os efeitos. */
export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  if (g.phase === 'paused') {
    return;
  }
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
  const c = g.cannon;

  // --- canhão: gira mais rápido quanto mais tempo segura; trocar de lado ou soltar recomeça devagar
  const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (turn !== c.turning) {
    c.turning = turn;
    c.turnHeld = 0;
  }
  if (turn !== 0) {
    c.turnHeld += dt;
    const { min, max, ramp } = RULES.turnSpeed;
    const speed = min + (max - min) * Math.min(1, c.turnHeld / ramp);
    c.angle = Math.min(RULES.maxAngle, Math.max(-RULES.maxAngle, c.angle + turn * speed * dt));
  }

  // --- disparo: segurar atira em sequência, respeitando o intervalo mínimo
  if (input.fire && g.time >= g.nextShotAt && g.shells.length < RULES.maxShells) {
    const sin = Math.sin(c.angle);
    const cos = Math.cos(c.angle);
    const v = RULES.shellSpeed * g.height;
    g.shells.push({ x: c.x + sin * RULES.barrel, y: c.y - cos * RULES.barrel, vx: sin * v, vy: -cos * v });
    g.shots += 1;
    g.nextShotAt = g.time + RULES.fireEvery;
    g.events.push({ kind: 'shot' });
  }

  // --- ondas: intervalo com a faixa, depois os mísseis um a um (com teto de simultâneos)
  if (!g.waveActive) {
    g.breakLeft -= dt;
    if (g.breakLeft <= 0) {
      g.waveActive = true;
      g.waveSize = waveSizeAt(g.wave, g.density);
      g.spawned = 0;
      g.nextSpawnAt = g.time;
    }
  } else if (
    g.spawned < g.waveSize &&
    g.time >= g.nextSpawnAt &&
    g.missiles.length < maxAliveAt(g.wave, g.density)
  ) {
    spawnMissile(g, rng);
  }

  // --- projéteis: andam em linha reta; o que toca um míssil vira explosão; saiu da tela, some
  const hit = RULES.missileRadius + RULES.shellRadius;
  for (let i = g.shells.length - 1; i >= 0; i--) {
    const s = g.shells[i];
    const ox = s.x;
    const oy = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    let struck = -1;
    let near = false;
    for (let j = 0; j < g.missiles.length; j++) {
      const m = g.missiles[j];
      const d2 = segmentDist2(m.x, m.y, ox, oy, s.x, s.y);
      if (d2 < hit * hit) {
        struck = j;
        break;
      }
      near ||= d2 < RULES.fuse * RULES.fuse;
    }
    if (struck >= 0) {
      g.shells.splice(i, 1);
      g.shotHits += 1;
      destroyMissile(g, struck, { count: 0 }, RULES.explosion.radius);
      continue;
    }
    if (near) {
      // espoleta de proximidade: passou raspando, explode ali (a explosão pega o míssil se ele estiver perto)
      g.shells.splice(i, 1);
      g.shotHits += 1;
      if (g.explosions.length < RULES.maxExplosions) {
        g.explosions.push({
          x: s.x,
          y: s.y,
          age: 0,
          radius: 0,
          maxRadius: RULES.explosion.radius,
          chain: { count: 0 },
        });
      }
      continue;
    }
    if (s.x < -10 || s.x > g.width + 10 || s.y < -10 || s.y > g.height + 10) {
      g.shells.splice(i, 1);
    }
  }

  // --- mísseis: descem; o que chega nela ou na base tira integridade
  const top = baseTop(g);
  for (let i = g.missiles.length - 1; i >= 0; i--) {
    const m = g.missiles[i];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    const onHer = inBox(m.x, m.y, g.body);
    if (onHer || m.y >= top) {
      g.missiles.splice(i, 1);
      if (onHer) {
        g.integrity = Math.max(0, g.integrity - RULES.herDamage);
        g.herHits += 1;
        g.herFlashAt = g.time;
        burst(g, m.x, m.y, 18, 160, 'her', rng);
        popup(g, m.x, m.y - 20, `-${RULES.herDamage}`);
        g.events.push({ kind: 'struck', integrity: g.integrity });
      } else {
        g.integrity = Math.max(0, g.integrity - RULES.baseDamage);
        g.baseHits += 1;
        g.baseFlashAt = g.time;
        const seg = segmentAt(g, m.x);
        if (seg >= 0) {
          g.segmentHits[seg] += 1;
        }
        burst(g, m.x, top, 16, 150, 'base', rng);
        popup(g, m.x, top - 20, `-${RULES.baseDamage}`);
        g.events.push({ kind: 'lifeLost', integrity: g.integrity });
      }
      if (g.integrity <= 0) {
        endMatch(g, rng);
        return;
      }
    } else if (m.x < -40 || m.x > g.width + 40 || m.y > g.height + 40) {
      g.missiles.splice(i, 1); // só depois de um redimensionamento estranho
    }
  }

  // --- explosões: crescem e somem; a que toca um míssil destrói e faz ele explodir (cadeia)
  for (let i = g.explosions.length - 1; i >= 0; i--) {
    const e = g.explosions[i];
    e.age += dt;
    e.radius = explosionRadius(e);
    if (e.age >= RULES.explosion.grow + RULES.explosion.hold + RULES.explosion.fade) {
      g.explosions.splice(i, 1);
      continue;
    }
    const reach = e.radius + RULES.missileRadius;
    for (let j = g.missiles.length - 1; j >= 0; j--) {
      const m = g.missiles[j];
      const dx = m.x - e.x;
      const dy = m.y - e.y;
      if (dx * dx + dy * dy < reach * reach) {
        burst(g, m.x, m.y, 8, 120, 'missile', rng);
        destroyMissile(g, j, e.chain, RULES.explosion.chainRadius);
      }
    }
  }

  // --- onda concluída: bônus, próxima onda depois do intervalo
  if (g.waveActive && g.spawned >= g.waveSize && g.missiles.length === 0) {
    const bonus = RULES.waveBonus * g.wave;
    g.score += bonus;
    popup(g, g.cannon.x, g.height * 0.5, `+${bonus}`, g.wave);
    g.wave += 1;
    g.waveActive = false;
    g.breakLeft = RULES.waveBreak;
    g.bannerAt = g.time;
    g.events.push({ kind: 'levelUp', wave: g.wave });
  }
}
