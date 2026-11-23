// Motor do Lançamento Orbital: um foguete de dois estágios sai da plataforma e
// precisa chegar à órbita alvo antes que o combustível acabe. TypeScript puro (sem
// React nem desenho), testado com node --test. O estado é mutado no lugar a cada
// passo; o lançamento (camadas de turbulência e detritos) sai de uma semente, e
// "Repetir" com a mesma semente dá o mesmo lançamento.
//
// Tela inteira (imersivo): o motor trabalha em px da arena (a área de trabalho
// toda) e sabe da cena (`Scene`): a faixa horizontal livre dela, onde o foguete voa,
// e a área do placar. O céu atravessa a largura toda; a plataforma fica no meio da
// faixa livre, com o chão no pé da tela, e ela fica de pé ao lado, olhando.
//
// Física em unidades de mundo (metros, m/s, toneladas, kN), separada da tela:
// gravidade constante, arrasto ∝ densidade·v² com densidade ~ exp(−altitude/H),
// massa = estrutura + combustível (cai ao queimar), dois estágios com tanques e
// motores próprios, empuxo na direção do nariz. A câmera acompanha o foguete na
// vertical: `RULES.view.meters` metros cabem na altura da tela (escala px/m =
// altura / meters, a mesma sensação em qualquer monitor), e a plataforma, as
// camadas e as marcas de altitude rolam.
//
// Decisão sobre a lateral: o prompt pede velocidade horizontal mínima para a órbita
// e laterais que contêm o foguete, o que conflita (em órbita ele andaria muitos
// quilômetros para o lado). Aqui `vx` é física — é ela que conta para a órbita e as
// laterais nunca a zeram — e a posição na tela é só visual. A primeira versão era a
// deriva pura `x += vx·dt·escala`, mas com ela o foguete encosta numa lateral na
// metade do voo e nada do que se faz o tira do caminho de um detrito (cortar o
// propulsor a 300 m/s não muda nada): 30–40% dos lançamentos acabavam num detrito
// inevitável. Então a câmera também segue o foguete na horizontal, como uma mola
// criticamente amortecida (`RULES.lateral.follow`), e x na tela é o atraso dela em
// escala pequena (`lateral.scale`, fração da largura da faixa livre), saturado
// suavemente (tanh) antes das bordas da faixa: o foguete escorrega para o lado
// enquanto acelera inclinado e volta ao centro ao soltar o propulsor ou endireitar,
// e nunca passa por trás dela. O placar fica no alto, e o foguete sempre a 60% da
// altura ou mais abaixo, então nunca passa sob ele.
//
// Detritos nascem acima da tela, na faixa livre e fora da coluna do placar, e
// derivam pela largura toda com wrap (podem passar por trás dela, onde o foguete
// nunca está); a quantidade e a velocidade são proporcionais à largura da tela, para
// a dificuldade não mudar com o monitor. A colisão é por distância na tela. Um piloto
// automático que desvia vence 93–99% dos lançamentos; sem desviar, 68–85%,
// parecido em 1920×1050 e 1440×900, com ela de qualquer lado.
//
// Fim com sucesso: altitude ≥ alvo com |vx| ≥ mínima. Derrota: sem combustível e já
// caindo (ou sem como chegar à vx da órbita); bater num detrito; inclinar além do
// limite na atmosfera densa; voltar ao chão depois de decolar.

import { mulberry32 } from '../shared/random';

/** Retângulo em px da arena (a tela inteira). */
export type Box = { x: number; y: number; width: number; height: number };
/** A cena: a faixa horizontal livre dela (onde o foguete voa) e o placar. */
export type Scene = { free: { x: number; width: number }; hudBox: Box };

export type Phase = 'start' | 'countdown' | 'playing' | 'paused' | 'won' | 'over';
export type OverReason = 'fuel' | 'debris' | 'tilt' | 'ground';

export type Rocket = {
  /** Altitude do encaixe entre os estágios (m). 0 = pousado na plataforma. */
  alt: number;
  /** m/s; vy > 0 sobe, vx > 0 vai para a direita. */
  vx: number;
  vy: number;
  /** Posição na tela (px do campo), derivada de `lag` (ver o cabeçalho). */
  x: number;
  /** Atraso da câmera horizontal: distância (m) e velocidade (m/s) do foguete em relação a ela. */
  lag: number;
  lagV: number;
  /** Radianos; 0 aponta para cima, cresce no sentido horário (para a direita). */
  angle: number;
  stage: 1 | 2;
  /** Combustível em cada tanque (t). */
  fuel1: number;
  fuel2: number;
  thrusting: boolean;
  /** Já saiu da plataforma (voltar a altitude 0 depois disso é queda). */
  lifted: boolean;
  alive: boolean;
};

/** Faixa de altitude com vento lateral; `push` em m/s² (sinal = direção). */
export type Layer = { bottom: number; top: number; push: number; phase: number };
/** Detrito: x em px da tela, altitude em m, deriva em px/s. */
export type Debris = { x: number; alt: number; speed: number; radius: number; spin: number; angle: number };
/** O primeiro estágio vazio caindo depois da separação (só efeito). */
export type Shell = {
  alt: number;
  x: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  ttl: number;
  life: number;
};
/** Fagulhas em coordenadas de mundo na vertical (alt em m) e px na horizontal. */
export type Spark = {
  x: number;
  alt: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: 'flame' | 'boom' | 'stage';
};

export type Input = { left: boolean; right: boolean; thrust: boolean };

export type EngineEvent =
  | { kind: 'start'; level: number }
  | { kind: 'launch' }
  | { kind: 'separate' }
  | { kind: 'win'; time: number }
  | { kind: 'over'; reason: OverReason };

/** Parâmetros de um nível: altitude e velocidade horizontal da órbita, fração dos tanques. */
export type Level = { level: number; targetAlt: number; minVx: number; fuelScale: number };

export type Game = {
  phase: Phase;
  /** Para onde a pausa volta ('countdown' ou 'playing'). */
  resume: 'countdown' | 'playing';
  width: number;
  height: number;
  /** Faixa em que o foguete voa (a livre dela) e área do placar. */
  scene: Scene;
  seed: number;
  target: Level;
  rocket: Rocket;
  layers: Layer[];
  debris: Debris[];
  shell: Shell | null;
  sparks: Spark[];
  /** Segundos da contagem regressiva que faltam (3 → 0). */
  countdown: number;
  /** Cronômetro do voo (só conta em 'playing'). */
  time: number;
  /** Relógio dos efeitos (rajadas, giro dos detritos); para na pausa. */
  clock: number;
  /** Maior altitude alcançada (dado do painel de fim). */
  maxAlt: number;
  overReason: OverReason | null;
  /** Aleatoriedade dos efeitos (fagulhas), semeada junto com o lançamento. */
  fx: () => number;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo. */
export const RULES = {
  gravity: 9.8, // m/s²
  /** Arrasto: a = drag·densidade·v²/massa, densidade = exp(−alt/scaleHeight). */
  drag: 0.0011,
  scaleHeight: 3500, // m
  maxSpeed: 1800, // m/s: teto de segurança, o arrasto já segura antes
  turnRate: 0.75, // rad/s ao segurar A/D
  maxAngle: 1.9, // rad: inclinação máxima possível (um pouco além da horizontal)
  /** Abaixo de `below` m, inclinar mais que `angle` rad faz perder o controle. */
  denseAir: { below: 4000, angle: (45 * Math.PI) / 180, warn: 0.8 },
  /** Estágios: estrutura e tanque (t), empuxo (kN) e consumo (t/s). */
  stage1: { dry: 4, fuel: 14, thrust: 460, burn: 0.45 },
  stage2: { dry: 2, fuel: 6, thrust: 110, burn: 0.12 },
  countdown: 3, // s
  /** Nível: alvo mais alto e menos combustível a cada órbita, até os tetos. */
  level: {
    altitude: { start: 12000, step: 2000, max: 20000 },
    minVx: 600, // m/s
    fuel: { start: 1, step: 0.04, min: 0.84 },
  },
  /** Câmera: metros visíveis na altura do campo; onde ficam o chão (no início) e o foguete. */
  view: { meters: 4000, groundPx: 26, rocketAt: 0.6, mark: 1000 },
  /**
   * Lateral na tela: a câmera segue o foguete como mola criticamente amortecida de
   * frequência `follow` (1/s); `scale` = fração da largura do campo por metro de atraso;
   * `margin` (px) é onde as laterais o seguram.
   */
  lateral: { follow: 0.8, scale: 0.0033, margin: 40 },
  turbulence: {
    count: 5,
    perLevel: 1,
    max: 8,
    from: 700, // m: a primeira camada nunca está colada na plataforma
    upTo: 0.9, // fração do alvo
    thickness: [300, 700], // m
    push: [3, 7], // m/s²
    torque: 0.025, // rad/s por m/s² de rajada: o vento também tomba o nariz
  },
  debris: {
    // por 1000 px de largura da tela: a mesma densidade em qualquer monitor
    count: 4,
    perLevel: 0.7,
    max: 9,
    from: 0.45, // fração do alvo
    upTo: 0.97,
    speed: [0.012, 0.03], // fração da largura da tela por s
    radius: [7, 11], // px
  },
  /** Silhueta do foguete (px), usada no desenho e na colisão. */
  rocket: { width: 12, stage1Px: 26, stage2Px: 24, hitRadius: 6 },
  shellLife: 6, // s
  shellDrift: 25, // px/s: o estágio solto escorrega para trás na tela
  sparkLife: 0.8,
  maxSparks: 140,
} as const;

const TAU = Math.PI * 2;

export function levelAt(level: number): Level {
  const { altitude, minVx, fuel } = RULES.level;
  return {
    level,
    targetAlt: Math.min(altitude.max, altitude.start + altitude.step * (level - 1)),
    minVx,
    fuelScale: Math.max(fuel.min, fuel.start - fuel.step * (level - 1)),
  };
}

/** Escala da tela (px por metro na vertical). */
export function pxPerMeter(g: Game) {
  return g.height / RULES.view.meters;
}

/** Altitude (m) na borda de baixo da tela: o chão no pé dela no começo, depois segue o foguete. */
export function cameraBottom(g: Game) {
  const { meters, groundPx, rocketAt } = RULES.view;
  // a plataforma fica no pé do 1º estágio, `groundPx` acima da borda de baixo
  const ground = -(groundPx + RULES.rocket.stage1Px) / pxPerMeter(g);
  return Math.max(ground, g.rocket.alt - (1 - rocketAt) * meters);
}

/** Altitude → y no campo (px). */
export function screenY(g: Game, alt: number, bottom = cameraBottom(g)) {
  return g.height - (alt - bottom) * pxPerMeter(g);
}

export function airDensity(alt: number) {
  return Math.exp(-Math.max(0, alt) / RULES.scaleHeight);
}

export function mass(r: Rocket) {
  const top = RULES.stage2.dry + r.fuel2;
  return r.stage === 1 ? top + RULES.stage1.dry + r.fuel1 : top;
}

/** Combustível que ainda pode ser usado (o do 1º estágio só enquanto ele está preso). */
export function usableFuel(r: Rocket) {
  return r.stage === 1 ? r.fuel1 + r.fuel2 : r.fuel2;
}

/** Inclinação máxima permitida nesta altitude (rad): o limite só vale na atmosfera densa. */
export function tiltLimitAt(alt: number) {
  return alt < RULES.denseAir.below ? RULES.denseAir.angle : Infinity;
}

function freshRocket(g: Game): Rocket {
  return {
    alt: 0,
    vx: 0,
    vy: 0,
    x: laneCenter(g.scene),
    lag: 0,
    lagV: 0,
    angle: 0,
    stage: 1,
    fuel1: RULES.stage1.fuel * g.target.fuelScale,
    fuel2: RULES.stage2.fuel * g.target.fuelScale,
    thrusting: false,
    lifted: false,
    alive: true,
  };
}

export function laneCenter(scene: Scene) {
  return scene.free.x + scene.free.width / 2;
}

export function createGame(width: number, height: number, scene: Scene): Game {
  const g: Game = {
    phase: 'start',
    resume: 'countdown',
    width,
    height,
    scene,
    seed: 1,
    target: levelAt(1),
    rocket: null as unknown as Rocket,
    layers: [],
    debris: [],
    shell: null,
    sparks: [],
    countdown: RULES.countdown,
    time: 0,
    clock: 0,
    maxAlt: 0,
    overReason: null,
    fx: mulberry32(1),
    events: [],
  };
  g.rocket = freshRocket(g);
  return g;
}

/** A tela mudou de tamanho (ou ela de lugar): o que está em px na horizontal acompanha a largura. */
export function resizeGame(g: Game, width: number, height: number, scene: Scene) {
  const k = g.width > 0 ? width / g.width : 1;
  g.width = width;
  g.height = height;
  g.scene = scene;
  g.rocket.x = lateralX(g.rocket.lag, scene);
  for (const d of g.debris) {
    d.x *= k;
    d.speed *= k;
  }
  if (g.shell) {
    g.shell.x *= k;
  }
}

function between(rng: () => number, [a, b]: readonly [number, number]) {
  return a + (b - a) * rng();
}

/**
 * x de nascimento de um detrito (u em 0..1): na faixa livre dela e fora da coluna
 * do placar. Eles nascem acima da tela; depois derivam pela largura toda.
 */
export function spawnX(g: Game, u: number) {
  const { free, hudBox } = g.scene;
  let a = free.x;
  let b = free.x + free.width;
  // tira a coluna do placar do lado em que ele encosta
  if (hudBox.x <= a + 1 && hudBox.x + hudBox.width < b) {
    a = Math.max(a, hudBox.x + hudBox.width);
  } else if (hudBox.x + hudBox.width >= b - 1 && hudBox.x > a) {
    b = Math.min(b, hudBox.x);
  }
  const pad = RULES.debris.radius[1] + RULES.lateral.margin;
  return a + pad + u * Math.max(0, b - a - 2 * pad);
}

// Camadas e detritos em fatias iguais da faixa, com folga sorteada dentro de cada
// fatia: nunca se sobrepõem e nada fica perto da plataforma.
function generate(g: Game, rng: () => number) {
  const t = RULES.turbulence;
  const nLayers = Math.min(t.max, t.count + t.perLevel * (g.target.level - 1));
  const top = g.target.targetAlt * t.upTo;
  const slice = (top - t.from) / nLayers;
  g.layers = [];
  for (let i = 0; i < nLayers; i++) {
    const thick = Math.min(between(rng, t.thickness), slice * 0.8);
    const bottom = t.from + i * slice + rng() * (slice - thick);
    const push = between(rng, t.push) * (rng() < 0.5 ? -1 : 1);
    g.layers.push({ bottom, top: bottom + thick, push, phase: rng() * TAU });
  }
  const d = RULES.debris;
  const nDebris = Math.max(
    1,
    Math.round((Math.min(d.max, d.count + d.perLevel * (g.target.level - 1)) * g.width) / 1000),
  );
  const from = g.target.targetAlt * d.from;
  const span = (g.target.targetAlt * d.upTo - from) / nDebris;
  g.debris = [];
  for (let i = 0; i < nDebris; i++) {
    g.debris.push({
      x: spawnX(g, rng()),
      alt: from + (i + 0.15 + 0.7 * rng()) * span,
      speed: between(rng, d.speed) * g.width * (rng() < 0.5 ? -1 : 1),
      radius: between(rng, d.radius),
      spin: (rng() - 0.5) * 2,
      angle: rng() * TAU,
    });
  }
}

/** Começa (ou repete, com a mesma semente) um lançamento no `level`: contagem 3-2-1 primeiro. */
export function startMatch(g: Game, seed: number, level = 1) {
  g.seed = seed;
  g.target = levelAt(level);
  g.phase = 'countdown';
  g.resume = 'countdown';
  g.rocket = freshRocket(g);
  g.shell = null;
  g.sparks = [];
  g.countdown = RULES.countdown;
  g.time = 0;
  g.clock = 0;
  g.maxAlt = 0;
  g.overReason = null;
  g.fx = mulberry32(seed ^ 0x5bd1e995);
  generate(g, mulberry32(seed));
  g.events.push({ kind: 'start', level });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing' || g.phase === 'countdown') {
    g.resume = g.phase;
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = g.resume;
  }
}

function burst(
  g: Game,
  x: number,
  alt: number,
  count: number,
  speed: number,
  color: Spark['color'],
  rng: () => number,
) {
  for (let i = 0; i < count && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * TAU;
    const v = speed * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.6 + 0.4 * rng());
    // vx em px/s, vy em px/s convertidos para m/s na hora de mover
    g.sparks.push({ x, alt, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color });
  }
}

/** Espaço: solta o primeiro estágio (uma vez só; o combustível que sobrou nele vai junto). */
export function separateStage(g: Game) {
  const r = g.rocket;
  if (g.phase !== 'playing' || r.stage !== 1) {
    return false;
  }
  r.stage = 2;
  g.shell = {
    alt: r.alt,
    x: r.x,
    vx: r.vx,
    vy: r.vy,
    angle: r.angle,
    spin: r.angle >= 0 ? 0.6 : -0.6,
    ttl: RULES.shellLife,
    life: RULES.shellLife,
  };
  r.fuel1 = 0;
  burst(g, r.x, r.alt, 16, 90, 'stage', g.fx);
  g.events.push({ kind: 'separate' });
  return true;
}

function endMatch(g: Game, reason: OverReason, boom: boolean) {
  g.phase = 'over';
  g.overReason = reason;
  g.rocket.thrusting = false;
  if (boom) {
    g.rocket.alive = false;
    burst(g, g.rocket.x, g.rocket.alt, 30, 160, 'boom', g.fx);
  }
  g.events.push({ kind: 'over', reason });
}

/**
 * Atraso da câmera (m) → x na tela: o meio da faixa livre mais o atraso em escala
 * (fração da largura da faixa), saturado suavemente (tanh) antes das bordas dela —
 * encosta devagar e nunca passa por trás dela.
 */
export function lateralX(lag: number, scene: Scene) {
  const { width } = scene.free;
  const half = Math.max(1, width / 2 - RULES.lateral.margin);
  return laneCenter(scene) + half * Math.tanh((lag * RULES.lateral.scale * width) / half);
}

/** Rajada da camada em que o foguete está (m/s², com sinal), ou 0 fora delas. */
export function gustAt(g: Game, alt: number) {
  for (const l of g.layers) {
    if (alt >= l.bottom && alt <= l.top) {
      return l.push * (0.65 + 0.35 * Math.sin(g.clock * 1.7 + l.phase));
    }
  }
  return 0;
}

/** Alguma parte do foguete (círculos ao longo do eixo) encosta no detrito? */
function hitsDebris(g: Game, d: Debris) {
  const r = g.rocket;
  const k = pxPerMeter(g);
  const { stage1Px, stage2Px, hitRadius } = RULES.rocket;
  const sin = Math.sin(r.angle);
  const cos = Math.cos(r.angle);
  const dyBase = (d.alt - r.alt) * k; // px, para cima
  const dxBase = d.x - r.x;
  // do pé do 1º estágio (se preso) até perto do nariz
  const from = r.stage === 1 ? -stage1Px + hitRadius : 0;
  const to = stage2Px - hitRadius;
  for (let s = from; s <= to + 1e-6; s += hitRadius) {
    const dx = dxBase - sin * s;
    const dy = dyBase - cos * s;
    if (dx * dx + dy * dy < (d.radius + hitRadius) * (d.radius + hitRadius)) {
      return true;
    }
  }
  return false;
}

/** Avança `dt` segundos. Fora do voo só os efeitos se mexem. */
export function step(g: Game, input: Input, dt: number, rng: () => number = g.fx) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  if (g.phase === 'paused') {
    return;
  }
  g.clock += dt;
  const k = pxPerMeter(g);
  for (let i = g.sparks.length - 1; i >= 0; i--) {
    const s = g.sparks[i];
    s.ttl -= dt;
    if (s.ttl <= 0) {
      g.sparks.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.alt += (s.vy * dt) / k;
  }
  const sh = g.shell;
  if (sh) {
    sh.ttl -= dt;
    sh.vy -= RULES.gravity * dt;
    sh.alt += sh.vy * dt;
    // fica para trás: a câmera continua acompanhando o foguete
    sh.x -= Math.sign(sh.vx) * RULES.shellDrift * dt;
    sh.angle += sh.spin * dt;
    if (sh.ttl <= 0 || sh.alt < 0) {
      g.shell = null;
    }
  }
  for (const d of g.debris) {
    d.angle += d.spin * dt;
  }
  if (g.phase === 'countdown') {
    g.countdown -= dt;
    if (g.countdown <= 0) {
      g.countdown = 0;
      g.phase = 'playing';
      g.events.push({ kind: 'launch' });
    }
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const r = g.rocket;

  // --- detritos: deriva lenta, volta pela lateral oposta
  for (const d of g.debris) {
    d.x += d.speed * dt;
    if (d.x < -d.radius) {
      d.x += g.width + 2 * d.radius;
    } else if (d.x > g.width + d.radius) {
      d.x -= g.width + 2 * d.radius;
    }
  }

  // --- inclinação: A/D contínuo, mais o tombo da rajada
  const gust = gustAt(g, r.alt);
  r.angle +=
    ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * RULES.turnRate * dt +
    gust * RULES.turbulence.torque * dt;
  r.angle = Math.max(-RULES.maxAngle, Math.min(RULES.maxAngle, r.angle));

  // --- forças: empuxo no nariz (se o estágio ativo tem combustível), gravidade, arrasto, vento
  const spec = r.stage === 1 ? RULES.stage1 : RULES.stage2;
  const tank = r.stage === 1 ? r.fuel1 : r.fuel2;
  r.thrusting = input.thrust && tank > 0;
  let ax = gust;
  let ay = -RULES.gravity;
  const m = mass(r);
  if (r.thrusting) {
    // o último pedacinho do tanque dá só a fração de empuxo que ainda queima
    const burnt = Math.min(tank, spec.burn * dt);
    const f = (spec.thrust / m) * (burnt / (spec.burn * dt));
    ax += Math.sin(r.angle) * f;
    ay += Math.cos(r.angle) * f;
    if (r.stage === 1) {
      r.fuel1 -= burnt;
    } else {
      r.fuel2 -= burnt;
    }
    if (g.sparks.length < RULES.maxSparks && rng() < 0.5) {
      // fumaça/chama saindo do bocal
      const tail = r.stage === 1 ? RULES.rocket.stage1Px : 0;
      const a = r.angle + Math.PI + (rng() - 0.5) * 0.5;
      const v = 60 + 60 * rng();
      const life = RULES.sparkLife * 0.5;
      g.sparks.push({
        x: r.x - Math.sin(r.angle) * tail,
        alt: r.alt - (Math.cos(r.angle) * tail) / k,
        vx: Math.sin(a) * v,
        vy: Math.cos(a) * v,
        ttl: life,
        life,
        color: 'flame',
      });
    }
  }
  const speed = Math.hypot(r.vx, r.vy);
  if (speed > 0) {
    const dragA = (RULES.drag * airDensity(r.alt) * speed * speed) / m;
    ax -= (dragA * r.vx) / speed;
    ay -= (dragA * r.vy) / speed;
  }
  r.vx += ax * dt;
  r.vy += ay * dt;
  const v = Math.hypot(r.vx, r.vy);
  if (v > RULES.maxSpeed) {
    r.vx *= RULES.maxSpeed / v;
    r.vy *= RULES.maxSpeed / v;
  }

  // --- na plataforma, até o empuxo vencer o peso
  if (!r.lifted) {
    r.vx = 0;
    if (r.vy < 0) {
      r.vy = 0;
    }
  }
  r.alt += r.vy * dt;
  if (!r.lifted) {
    if (r.alt <= 0) {
      r.alt = 0;
    } else if (r.alt > 2) {
      r.lifted = true;
    }
  }
  // câmera horizontal: mola criticamente amortecida atrás do foguete; o atraso vira x
  if (r.lifted) {
    const w = RULES.lateral.follow;
    r.lagV += (ax - w * w * r.lag - 2 * w * r.lagV) * dt;
    r.lag += r.lagV * dt;
  }
  r.x = lateralX(r.lag, g.scene);
  g.maxAlt = Math.max(g.maxAlt, r.alt);

  // --- órbita
  if (r.alt >= g.target.targetAlt && Math.abs(r.vx) >= g.target.minVx) {
    g.phase = 'won';
    r.thrusting = false;
    g.events.push({ kind: 'win', time: g.time });
    return;
  }
  // --- derrotas
  if (r.lifted && r.alt <= 0) {
    r.alt = 0;
    endMatch(g, 'ground', true);
    return;
  }
  if (Math.abs(r.angle) > tiltLimitAt(r.alt) && r.lifted) {
    endMatch(g, 'tilt', true);
    return;
  }
  for (const d of g.debris) {
    if (hitsDebris(g, d)) {
      endMatch(g, 'debris', true);
      return;
    }
  }
  // sem combustível: caindo, ou sem a vx da órbita (que só o motor dá), acabou
  if (usableFuel(r) <= 0 && (r.vy < 0 || Math.abs(r.vx) < g.target.minVx)) {
    endMatch(g, 'fuel', false);
  }
}
