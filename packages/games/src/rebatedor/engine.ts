// Motor do Rebatedor: raquete na base da tela, bola que quica e uma grade de blocos
// por fase. TypeScript puro (sem React nem desenho), testado com node --test. O
// estado é mutado no lugar a cada passo, e a aleatoriedade chega por `rng` para os
// testes serem determinísticos.
//
// Regras: a bola começa presa à raquete em cada vida e sai com espaço. Ela anda
// com velocidade de módulo constante na fase, reflete nas laterais e no topo, e o
// ângulo de saída na raquete depende do ponto de contato (centro sobe reto, pontas
// abrem até 60°). Cada fileira tem cor e pontos (as de cima valem mais); a partir
// da fase 2 há blocos resistentes, que racham no primeiro toque e quebram no
// segundo. Blocos seguidos sem tocar a raquete somam bônus. A bola caindo pela
// base custa uma vida; sem vidas, acabou. Fase limpa: bônus, bola mais rápida e
// mais fileiras (com teto), e a bola volta presa.
//
// Arena: a tela inteira (shared/layout.ts `arenaLayout`), com ela num canto de
// baixo. Os blocos ocupam o alto da tela de lado a lado (mais colunas em telas mais
// largas), menos onde ficariam sob o placar ou atrás dela. A raquete anda só na
// faixa livre dela, até o corpo dela (a margem transparente do sprite não conta).
// Ela é um obstáculo indestrutível: o corpo (`herBody`, esticado até a borda da tela
// do lado dela, porque a fresta entre ela e a borda seria indefensável) reflete a
// bola como um bloco, sem mudar o módulo. Na cabeça a reflexão é a normal, mas a
// pelo menos 20° da vertical (bola quase vertical vai para o lado livre), para não
// ficar quicando entre ela e o teto. Bater nela gera 'struck' no máximo a cada 30 s
// (ela diz "ai!" sem virar ladainha). Se ela não estiver encostada na base, a bola
// que passa por baixo dela e cai também é vida perdida.
//
// Escala: os números de RULES são px de uma tela de referência com 1000 px de
// altura e escalam com a altura da arena (`scale`). Distâncias verticais e
// velocidades crescem juntas, então cada ida e volta da bola dura o mesmo em
// qualquer tela; a largura muda só o número de colunas.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import { herBody } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Retângulo em coordenadas da arena. */
export type Box = { x: number; y: number; width: number; height: number };

export type Paddle = {
  /** Centro horizontal; `y` é o topo da raquete. */
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
};

export type Ball = { x: number; y: number; vx: number; vy: number; radius: number; stuck: boolean };

export type Brick = {
  col: number;
  /** Fileira contando de cima (0 = a mais alta). */
  row: number;
  /** Fileira contando de baixo: dá a cor e os pontos. */
  tier: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  points: number;
  /** Brilho rápido depois de um toque (s). */
  flash: number;
};

/** `tier` -1 = a bola perdida, -2 = a bola batendo nela. */
export type Spark = { x: number; y: number; vx: number; vy: number; ttl: number; life: number; tier: number };
/**
 * Texto que sobe e some onde algo aconteceu (+40, x4). `cleared`: é o bônus de fase
 * limpa; o rótulo no idioma vem do render, `text` é só o "+N".
 */
export type Popup = { x: number; y: number; text: string; cleared: boolean; ttl: number; life: number };

export type Input = { left: boolean; right: boolean; launch: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'launch' }
  | { kind: 'paddle' }
  | { kind: 'crack' } // bloco resistente rachou
  | { kind: 'hit'; points: number; chain: number } // bloco destruído
  | { kind: 'combo'; chain: number }
  | { kind: 'bounceHer' } // a bola quicou nela (todo toque; só para o desenho)
  | { kind: 'struck' } // idem, no máximo a cada RULES.struckCooldown s: para ela reagir
  | { kind: 'lifeLost'; lives: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** Altura da arena ÷ RULES.refHeight. */
  scale: number;
  /** Ela (caixa do sprite), o corpo dela (onde a bola quica, até a borda do lado dela) e o placar. */
  her: Box;
  body: Box;
  hud: Box;
  herRight: boolean;
  /** Faixa horizontal livre dela, até o corpo: onde a raquete anda. */
  free: { x: number; width: number };
  paddle: Paddle;
  ball: Ball;
  /** Colunas da grade desta fase (dependem da largura). */
  cols: number;
  bricks: Brick[];
  /** Blocos com que a fase começou. */
  bricksTotal: number;
  sparks: Spark[];
  popups: Popup[];
  score: number;
  lives: number;
  level: number;
  /** Blocos destruídos na partida. */
  broken: number;
  /** Blocos destruídos desde o último toque na raquete. */
  chain: number;
  bestChain: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  /** Quando a fase atual começou (para a faixa "FASE n"). */
  levelAt: number;
  /** Há quanto tempo a bola está presa à raquete. */
  stuckFor: number;
  /** A tecla de lançar foi solta desde que a bola prendeu: segurar não relança sozinho. */
  launchReady: boolean;
  lastStruckAt: number;
  /** Ajuste pela idade de quem joga (shared/age): para os menores, bola mais lenta e raquete maior. */
  tuning: AgeTuning;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

const DEG = Math.PI / 180;

/** Todos os números de ajuste do jogo (px e px/s numa tela de referência de 1000 px de altura). */
export const RULES = {
  refHeight: 1000,
  lives: 3,
  paddle: {
    width: 150,
    height: 14,
    bottom: 48, // distância do topo da raquete até a base da tela
    maxSpeed: 1250, // px/s: atravessa a faixa livre de uma tela larga em ~1,3 s
    accel: 9500, // px/s²: chega à velocidade máxima em ~0,13 s
    brake: 13000, // px/s² ao soltar (soma-se a `accel` ao inverter)
  },
  ball: {
    radius: 9,
    /** Módulo da velocidade (px/s): começa em `start`, ganha `step` por fase, até `max`. */
    speed: { start: 640, step: 40, max: 900 },
  },
  /** Ângulo de saída nas pontas da raquete, a partir da vertical: nunca quase horizontal. */
  maxBounce: 60 * DEG,
  /** Na cabeça dela a bola sai a pelo menos este ângulo da vertical. */
  headBounce: 20 * DEG,
  /** Lançamento: entre `min` e `max` da vertical, para um lado sorteado. */
  launch: { min: 12 * DEG, max: 30 * DEG },
  serveDelay: 0.25, // s com a bola presa antes de poder lançar
  bricks: {
    width: 96, // largura desejada; as colunas se ajustam para encher a tela
    rows: { start: 3, step: 1, max: 7 },
    top: 56,
    height: 26,
    gap: 8,
    side: 20, // margem das laterais
    clear: 18, // folga do placar e dela: bloco nenhum fica embaixo ou atrás
    points: 10, // × (fileira contando de baixo + 1)
  },
  /** Blocos resistentes (dois toques) a partir da fase 2, cada vez mais comuns; valem o dobro. */
  tough: { fromLevel: 2, chance: { start: 0.18, step: 0.06, max: 0.4 }, multiplier: 2 },
  comboEvery: 4, // a cada 4 blocos sem tocar a raquete, um 'combo'
  comboBonus: 5, // por bloco da sequência além do primeiro…
  comboCap: 12, // …até este tanto de blocos
  clearBonus: 100, // × fase limpa
  struckCooldown: 30, // s entre dois 'struck' (a bola batendo nela)
  substep: 0.5, // a bola anda no máximo meio raio por subpasso (não atravessa blocos)
  bannerTime: 2.2,
  sparkLife: 0.6,
  maxSparks: 160,
  popupLife: 0.8,
  maxPopups: 12,
} as const;

const TAU = Math.PI * 2;

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function overlaps(a: Box, b: Box, pad: number) {
  return (
    a.x < b.x + b.width + pad &&
    a.x + a.width > b.x - pad &&
    a.y < b.y + b.height + pad &&
    a.y + a.height > b.y - pad
  );
}

/** Velocidade da bola na fase (× `tuning.pace`: mais lenta para os menores). */
export function ballSpeedAt(level: number, tuning: AgeTuning = NO_TUNING) {
  const { start, step, max } = RULES.ball.speed;
  return Math.min(max, start + step * (level - 1)) * tuning.pace;
}

export function rowsAt(level: number) {
  const { start, step, max } = RULES.bricks.rows;
  return Math.min(max, start + step * (level - 1));
}

export function toughChanceAt(level: number) {
  if (level < RULES.tough.fromLevel) {
    return 0;
  }
  const { start, step, max } = RULES.tough.chance;
  return Math.min(max, start + step * (level - RULES.tough.fromLevel));
}

/** Limites do centro da raquete: a faixa livre dela. */
export function paddleRange(g: Game): [number, number] {
  const half = g.paddle.width / 2;
  const lo = g.free.x + half;
  const hi = g.free.x + g.free.width - half;
  return lo <= hi ? [lo, hi] : [g.free.x + g.free.width / 2, g.free.x + g.free.width / 2];
}

// Onde ela está, o corpo dela (esticado até a borda do lado dela) e a faixa livre até o corpo.
function placeHer(g: Game, her: Box, hud: Box) {
  g.her = her;
  g.hud = hud;
  g.herRight = her.x + her.width / 2 > g.width / 2;
  const body = herBody(her);
  if (g.herRight) {
    g.body = { ...body, width: g.width - body.x };
    g.free = { x: 0, width: clamp(body.x, 0, g.width) };
  } else {
    const right = body.x + body.width;
    g.body = { ...body, x: 0, width: right };
    g.free = { x: clamp(right, 0, g.width), width: Math.max(0, g.width - right) };
  }
}

// Tamanhos que dependem da escala da arena.
function applySizes(g: Game) {
  g.scale = g.height / RULES.refHeight;
  const p = g.paddle;
  p.width = RULES.paddle.width * g.scale * g.tuning.size;
  p.height = RULES.paddle.height * g.scale;
  p.y = g.height - RULES.paddle.bottom * g.scale;
  const [lo, hi] = paddleRange(g);
  p.x = clamp(p.x, lo, hi);
  g.ball.radius = RULES.ball.radius * g.scale;
}

/** Colunas que cabem na largura com blocos de largura parecida com RULES.bricks.width. */
export function colsFor(width: number, scale: number) {
  const { width: w, gap, side } = RULES.bricks;
  return Math.max(4, Math.round((width - 2 * side * scale + gap * scale) / ((w + gap) * scale)));
}

/** Posição de um bloco a partir da coluna e da fileira. */
function placeBrick(g: Game, b: Brick) {
  const { top, height, gap, side } = RULES.bricks;
  const s = g.scale;
  const w = (g.width - 2 * side * s - (g.cols - 1) * gap * s) / g.cols;
  b.x = side * s + b.col * (w + gap * s);
  b.y = (top + b.row * (height + gap)) * s;
  b.width = w;
  b.height = height * s;
}

/** A bola presa fica em cima do centro da raquete. */
function attachBall(g: Game) {
  const b = g.ball;
  b.stuck = true;
  b.vx = 0;
  b.vy = 0;
  b.x = g.paddle.x;
  b.y = g.paddle.y - b.radius;
  g.stuckFor = 0;
  g.launchReady = false;
}

/** `her` é a caixa dela e `hud` a do placar, em coordenadas da arena (`arenaLayout`). */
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
    scale: 1,
    her,
    body: her,
    hud,
    herRight: true,
    free: { x: 0, width },
    paddle: { x: 0, y: 0, width: 0, height: 0, vx: 0 },
    ball: { x: 0, y: 0, vx: 0, vy: 0, radius: 0, stuck: true },
    cols: 0,
    bricks: [],
    bricksTotal: 0,
    sparks: [],
    popups: [],
    score: 0,
    lives: RULES.lives,
    level: 1,
    broken: 0,
    chain: 0,
    bestChain: 0,
    time: 0,
    levelAt: 0,
    stuckFor: 0,
    launchReady: false,
    lastStruckAt: -Infinity,
    tuning,
    events: [],
  };
  placeHer(g, her, hud);
  g.paddle.x = g.free.x + g.free.width / 2;
  applySizes(g);
  attachBall(g);
  return g;
}

/** A tela mudou de tamanho (ou ela de lugar): tudo escala junto, e a bola mantém a direção. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  if (width <= 0 || height <= 0) {
    return;
  }
  const rx = g.width > 0 ? width / g.width : 1;
  const ry = g.height > 0 ? height / g.height : 1;
  g.width = width;
  g.height = height;
  placeHer(g, her, hud);
  g.paddle.x *= rx;
  g.paddle.vx *= ry;
  applySizes(g);
  for (const k of g.bricks) {
    placeBrick(g, k);
  }
  const b = g.ball;
  if (b.stuck) {
    b.x = g.paddle.x;
    b.y = g.paddle.y - b.radius;
  } else {
    b.x *= rx;
    b.y *= ry;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 0) {
      const k = (ballSpeedAt(g.level, g.tuning) * g.scale) / speed;
      b.vx *= k;
      b.vy *= k;
    }
  }
}

/** Grade da fase atual: fileiras de lado a lado, menos sob o placar e atrás dela; os resistentes, sorteados. */
function buildLevel(g: Game, rng: () => number) {
  const rows = rowsAt(g.level);
  const chance = toughChanceAt(g.level);
  const pad = RULES.bricks.clear * g.scale;
  g.cols = colsFor(g.width, g.scale);
  g.bricks.length = 0;
  for (let row = 0; row < rows; row++) {
    const tier = rows - 1 - row;
    for (let col = 0; col < g.cols; col++) {
      const hp = rng() < chance ? 2 : 1;
      const points = RULES.bricks.points * (tier + 1) * (hp === 2 ? RULES.tough.multiplier : 1);
      const b: Brick = { col, row, tier, x: 0, y: 0, width: 0, height: 0, hp, maxHp: hp, points, flash: 0 };
      placeBrick(g, b);
      if (!overlaps(b, g.hud, pad) && !overlaps(b, g.her, pad)) {
        g.bricks.push(b);
      }
    }
  }
  g.bricksTotal = g.bricks.length;
  g.levelAt = g.time;
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  g.phase = 'playing';
  g.score = 0;
  g.lives = RULES.lives;
  g.level = 1;
  g.broken = 0;
  g.chain = 0;
  g.bestChain = 0;
  g.time = 0;
  g.lastStruckAt = -Infinity;
  g.sparks.length = 0;
  g.popups.length = 0;
  g.paddle.x = g.free.x + g.free.width / 2;
  g.paddle.vx = 0;
  applySizes(g);
  buildLevel(g, rng);
  attachBall(g);
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function burst(g: Game, x: number, y: number, count: number, speed: number, tier: number, rng: () => number) {
  for (let i = 0; i < count && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * TAU;
    const v = speed * g.scale * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.6 + 0.4 * rng());
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, tier });
  }
}

function popup(g: Game, x: number, y: number, text: string, cleared = false) {
  if (g.popups.length >= RULES.maxPopups) {
    g.popups.shift();
  }
  g.popups.push({ x, y, text, cleared, ttl: RULES.popupLife, life: RULES.popupLife });
}

function launch(g: Game, rng: () => number) {
  const b = g.ball;
  const a = (RULES.launch.min + rng() * (RULES.launch.max - RULES.launch.min)) * (rng() < 0.5 ? -1 : 1);
  const s = ballSpeedAt(g.level, g.tuning) * g.scale;
  b.stuck = false;
  b.vx = Math.sin(a) * s;
  b.vy = -Math.cos(a) * s;
  g.events.push({ kind: 'launch' });
}

/** Saída da raquete: o ponto de contato (−1 na ponta esquerda, 1 na direita) vira o ângulo. */
function bounceOffPaddle(g: Game) {
  const b = g.ball;
  const p = g.paddle;
  const t = clamp((b.x - p.x) / (p.width / 2), -1, 1);
  const a = t * RULES.maxBounce;
  const s = ballSpeedAt(g.level, g.tuning) * g.scale;
  b.vx = Math.sin(a) * s;
  b.vy = -Math.cos(a) * s;
  b.y = p.y - b.radius;
  g.chain = 0;
  g.events.push({ kind: 'paddle' });
}

// Bola contra um retângulo num subpasso: se encostou, reflete e devolve 'top' |
// 'bottom' | 'side' (a face atingida); senão null. O eixo vem de onde a bola estava
// antes do subpasso (fora da faixa vertical = bateu em cima ou embaixo); se estava
// fora nas duas (quina) ou dentro (depois de redimensionar), vale o eixo de menor
// penetração. A bola sai empurrada para fora, afastando-se; o módulo não muda.
function reflectOffBox(b: Ball, k: Box, px: number, py: number): 'top' | 'bottom' | 'side' | null {
  const r = b.radius;
  const dx = b.x - clamp(b.x, k.x, k.x + k.width);
  const dy = b.y - clamp(b.y, k.y, k.y + k.height);
  if (dx * dx + dy * dy > r * r) {
    return null;
  }
  const clearY = py + r <= k.y || py - r >= k.y + k.height;
  const clearX = px + r <= k.x || px - r >= k.x + k.width;
  let vertical: boolean;
  if (clearY !== clearX) {
    vertical = clearY;
  } else {
    const ox = Math.min(b.x + r - k.x, k.x + k.width - (b.x - r));
    const oy = Math.min(b.y + r - k.y, k.y + k.height - (b.y - r));
    vertical = oy <= ox;
  }
  if (vertical) {
    if (b.y < k.y + k.height / 2) {
      b.y = k.y - r;
      b.vy = -Math.abs(b.vy);
      return 'top';
    }
    b.y = k.y + k.height + r;
    b.vy = Math.abs(b.vy);
    return 'bottom';
  }
  if (b.x < k.x + k.width / 2) {
    b.x = k.x - r;
    b.vx = -Math.abs(b.vx);
  } else {
    b.x = k.x + k.width + r;
    b.vx = Math.abs(b.vx);
  }
  return 'side';
}

function hitBrick(g: Game, i: number, rng: () => number) {
  const k = g.bricks[i];
  k.hp -= 1;
  k.flash = 0.15;
  const cx = k.x + k.width / 2;
  const cy = k.y + k.height / 2;
  if (k.hp > 0) {
    burst(g, cx, cy, 5, 90, k.tier, rng);
    g.events.push({ kind: 'crack' });
    return;
  }
  g.bricks.splice(i, 1);
  g.chain += 1;
  g.bestChain = Math.max(g.bestChain, g.chain);
  g.broken += 1;
  const points = k.points + RULES.comboBonus * Math.min(g.chain - 1, RULES.comboCap);
  g.score += points;
  burst(g, cx, cy, 10, 150, k.tier, rng);
  popup(g, cx, cy, g.chain >= RULES.comboEvery ? `+${points}  x${g.chain}` : `+${points}`);
  g.events.push({ kind: 'hit', points, chain: g.chain });
  if (g.chain % RULES.comboEvery === 0) {
    g.events.push({ kind: 'combo', chain: g.chain });
  }
}

function collideBricks(g: Game, px: number, py: number, rng: () => number) {
  for (let i = 0; i < g.bricks.length; i++) {
    if (reflectOffBox(g.ball, g.bricks[i], px, py)) {
      hitBrick(g, i, rng);
      return;
    }
  }
}

// Ela: obstáculo indestrutível. Na cabeça (face de cima) a bola sai a pelo menos
// `headBounce` da vertical, mesmo módulo; quase vertical, vai para o lado livre.
function collideHer(g: Game, px: number, py: number, rng: () => number) {
  const b = g.ball;
  const face = reflectOffBox(b, g.body, px, py);
  if (!face) {
    return;
  }
  if (face === 'top') {
    const s = Math.hypot(b.vx, b.vy);
    const a = Math.atan2(b.vx, -b.vy);
    if (Math.abs(a) < RULES.headBounce) {
      b.vx = Math.sin(RULES.headBounce) * s * (g.herRight ? -1 : 1);
      b.vy = -Math.cos(RULES.headBounce) * s;
    }
  }
  burst(g, b.x, b.y, 6, 110, -2, rng);
  g.events.push({ kind: 'bounceHer' });
  if (g.time - g.lastStruckAt >= RULES.struckCooldown) {
    g.lastStruckAt = g.time;
    g.events.push({ kind: 'struck' });
  }
}

function loseLife(g: Game, rng: () => number) {
  g.lives -= 1;
  g.chain = 0;
  burst(g, g.ball.x, g.height, 16, 120, -1, rng);
  if (g.lives <= 0) {
    g.phase = 'over';
    g.paddle.vx = 0;
    g.events.push({ kind: 'over' });
    return;
  }
  attachBall(g);
  g.events.push({ kind: 'lifeLost', lives: g.lives });
}

function clearLevel(g: Game, rng: () => number) {
  const bonus = RULES.clearBonus * g.level;
  g.score += bonus;
  popup(g, g.free.x + g.free.width / 2, g.height * 0.5, `+${bonus}`, true);
  g.level += 1;
  g.chain = 0;
  buildLevel(g, rng);
  attachBall(g);
  g.events.push({ kind: 'levelUp', level: g.level });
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
    p.y -= 40 * g.scale * dt;
    if (p.ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  for (const k of g.bricks) {
    k.flash = Math.max(0, k.flash - dt);
  }

  // --- raquete: acelera até a velocidade máxima, freia ao soltar, para nas bordas da faixa livre
  const p = g.paddle;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const target = dir * RULES.paddle.maxSpeed * g.scale;
  const reversing = dir !== 0 && p.vx * dir < 0;
  const rate =
    (dir === 0
      ? RULES.paddle.brake
      : reversing
        ? RULES.paddle.accel + RULES.paddle.brake
        : RULES.paddle.accel) *
    g.scale *
    dt;
  p.vx = p.vx < target ? Math.min(target, p.vx + rate) : Math.max(target, p.vx - rate);
  p.x += p.vx * dt;
  const [lo, hi] = paddleRange(g);
  if (p.x < lo || p.x > hi) {
    p.x = clamp(p.x, lo, hi);
    p.vx = 0;
  }

  // --- bola presa: segue a raquete até o lançamento (soltar e apertar de novo)
  const b = g.ball;
  if (!input.launch) {
    g.launchReady = true;
  }
  if (b.stuck) {
    g.stuckFor += dt;
    b.x = p.x;
    b.y = p.y - b.radius;
    if (input.launch && g.launchReady && g.stuckFor >= RULES.serveDelay) {
      launch(g, rng);
    }
    return;
  }

  // --- bola solta: subpassos curtos para não atravessar blocos, ela nem a raquete
  const r = b.radius;
  const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / (r * RULES.substep)));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    const px = b.x;
    const py = b.y;
    b.x += b.vx * h;
    b.y += b.vy * h;
    // laterais e topo da tela: reflexão (só troca o sinal, o módulo não muda)
    if (b.x < r) {
      b.x = r;
      b.vx = Math.abs(b.vx);
    } else if (b.x > g.width - r) {
      b.x = g.width - r;
      b.vx = -Math.abs(b.vx);
    }
    if (b.y < r) {
      b.y = r;
      b.vy = Math.abs(b.vy);
    }
    // raquete: só descendo e com o centro acima do meio dela (pela lateral, já era)
    if (b.vy > 0 && b.y < p.y + p.height / 2) {
      const dx = b.x - clamp(b.x, p.x - p.width / 2, p.x + p.width / 2);
      const dy = b.y - clamp(b.y, p.y, p.y + p.height);
      if (dx * dx + dy * dy <= r * r) {
        bounceOffPaddle(g);
      }
    }
    collideHer(g, px, py, rng);
    collideBricks(g, px, py, rng);
    if (g.bricks.length === 0) {
      clearLevel(g, rng);
      return;
    }
    if (b.y - r > g.height) {
      loseLife(g, rng);
      return;
    }
  }
}

/**
 * Teclas que levam a raquete até `x` (o dedo, no toque), freando a tempo de parar
 * nele: a raquete anda com a mesma aceleração e velocidade das setas.
 */
export function steerTo(g: Game, x: number): Pick<Input, 'left' | 'right'> {
  const p = g.paddle;
  const [lo, hi] = paddleRange(g);
  const want = clamp(x, lo, hi);
  const stop = p.x + (p.vx * Math.abs(p.vx)) / (2 * RULES.paddle.brake * g.scale);
  const dead = 4 * g.scale;
  return { left: stop > want + dead, right: stop < want - dead };
}
