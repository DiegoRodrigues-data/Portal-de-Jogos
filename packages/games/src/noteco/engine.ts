// Motor do NotEco: corrida contra o tempo de A até a última letra, passando em
// ordem pelos pontos do percurso, com um foguete de inércia (o mesmo da Coleta
// Orbital) e obstáculos estáticos e móveis. TypeScript puro (sem React nem
// desenho), testado com node --test. O estado é mutado no lugar a cada passo.
//
// Arena: a tela inteira (shared/layout.ts `arenaLayout`), com ela num canto de baixo
// e o placar no canto de cima oposto. Ela faz parte da cena: é uma parede (o foguete
// ricocheteia nela como nas bordas) e os obstáculos móveis podem passar por trás.
//
// Percurso: gerado com semente (`generateCourse`) em coordenadas normalizadas 0..1
// da arena (x·largura, y·altura), recebendo as áreas proibidas também normalizadas
// (ela, com folga, e o placar). Por isso "mesma semente = mesmo percurso" vale para
// o mesmo layout (mesma tela e ela no mesmo lugar). Os raios normalizados viram
// pixels pelo lado menor da arena (`unit`): como a conversão nunca encurta distâncias
// abaixo de unit × distância normalizada, as folgas checadas na geração valem em
// qualquer tela. Garantias: distância mínima entre pontos consecutivos; nenhum
// ponto, obstáculo estático ou largada atrás dela ou sob o placar; nenhum obstáculo
// sobre um ponto; o corredor reto entre dois pontos consecutivos não cruza a caixa
// dela nem tem obstáculo estático (sempre há caminho; os móveis cruzam o corredor e
// é preciso esperar a vez).
//
// Decisões (o prompt pedia para documentar):
// - Contagem 3-2-1 com o foguete parado no ponto A e os obstáculos congelados; o
//   cronômetro só começa quando a contagem termina.
// - Colisão: volta ao último ponto alcançado, velocidade zero, apontando para o
//   próximo, +3 s de penalidade e 1,5 s de invulnerabilidade (o foguete pisca).
// - Bordas da arena e a caixa dela: o foguete não atravessa; ricocheteia suave (perde
//   boa parte da velocidade na direção da parede). Os obstáculos móveis saem por uma
//   borda e voltam pela oposta.
// - O tempo exibido e registrado é o de voo mais as penalidades.
// - Pausa congela cronômetro, contagem, foguete e obstáculos.
// - Se a janela muda no meio da corrida, o percurso é só reconvertido (não é gerado
//   de novo).
import { formatTime, mulberry32 } from '../shared/random';
import { touchButtonSize, touchZones } from '../shared/screens';

export type Phase = 'start' | 'countdown' | 'playing' | 'paused' | 'over';

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };
/** Ponto em coordenadas normalizadas (0..1 da arena). */
export type NPoint = { x: number; y: number };
/** Retângulo normalizado (frações da largura e da altura). */
export type NBox = { x: number; y: number; w: number; h: number };
/** Obstáculo normalizado: raio em frações do lado menor da arena, velocidade em frações/s. */
export type NObstacle = { x: number; y: number; r: number; vx: number; vy: number; moving: boolean };
/** O percurso de uma semente num layout. */
export type Course = { seed: number; points: NPoint[]; obstacles: NObstacle[] };

export type Ship = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radianos; 0 aponta para cima, cresce no sentido horário. */
  angle: number;
  thrusting: boolean;
  braking: boolean;
};

/** Obstáculo em jogo: a posição normalizada é a verdade; px/py/radius em pixels são derivados. */
export type Obstacle = NObstacle & { px: number; py: number; radius: number; spin: number };
/** Ponto em pixels da arena. */
export type Checkpoint = { x: number; y: number };
export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: 'point' | 'crash';
};
/** Texto que sobe e some (parcial de cada trecho, +3 s). */
export type Popup = {
  x: number;
  y: number;
  text: string;
  ttl: number;
  life: number;
  color: 'point' | 'crash';
};

export type Input = { left: boolean; right: boolean; thrust: boolean; brake: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'go' }
  | { kind: 'checkpoint'; index: number; split: number }
  | { kind: 'crash'; collisions: number }
  | { kind: 'finish'; total: number };

export type Game = {
  phase: Phase;
  /** Fase a que a pausa volta (contagem ou corrida). */
  resumeTo: 'countdown' | 'playing';
  /** Tamanho da arena em pixels; `unit` = lado menor (escala dos raios). */
  width: number;
  height: number;
  unit: number;
  /** Ela (parede) e o placar, em pixels da arena. */
  her: Box;
  hud: Box;
  /** Botões de toque por cima da arena (celular/tablet): nenhuma letra nasce embaixo deles. */
  controls: Box[];
  course: Course;
  points: Checkpoint[];
  obstacles: Obstacle[];
  ship: Ship;
  /** Pontos já alcançados (A conta desde a largada): o próximo é `points[reached]`. */
  reached: number;
  /** Segundos de voo (só em 'playing'; não conta contagem nem pausa). */
  time: number;
  /** Segundos que ainda faltam na contagem 3-2-1. */
  countdown: number;
  /** Segundos desde a largada, para o "VAI!". */
  sinceGo: number;
  collisions: number;
  penalty: number;
  /** Tempo de invulnerabilidade restante depois de uma colisão. */
  invulnerable: number;
  /** Tempo total (voo + penalidade) ao passar cada ponto; marks[0] = 0 (largada). */
  marks: number[];
  /** Duração de cada trecho (A→B, B→C, ...), com as penalidades do trecho. */
  splits: number[];
  /** Último parcial, mostrado por um instante no placar. */
  flash: { text: string; ttl: number } | null;
  sparks: Spark[];
  popups: Popup[];
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo. */
export const RULES = {
  points: 7, // total de pontos, contando A (largada) e a última letra (chegada)
  // --- foguete (pixels), como na Coleta Orbital
  turnSpeed: 4.4, // rad/s
  thrust: 380, // px/s²
  brake: 520, // px/s² contra a velocidade (retropropulsão; não dá ré)
  maxSpeed: 400, // px/s
  drag: 0.35, // 1/s: desliza (metade a cada ~2 s); para frear de verdade existe o `brake`
  shipRadius: 13,
  bounce: 0.45, // fração da velocidade que volta ao bater numa parede (borda ou ela)
  herPad: 24, // px de folga em volta dela para nada nascer encostado
  // --- percurso (normalizado: frações da arena; raios em frações do lado menor)
  margin: 0.07, // pontos longe das bordas
  minStep: 0.25, // distância mínima entre pontos consecutivos
  minApart: 0.12, // e entre quaisquer dois pontos
  pointRadius: 0.04, // raio de captura do ponto (~42 px numa tela de 1050)
  staticObstacles: 14,
  movingObstacles: 7,
  maxObstacles: 28, // teto para o desempenho
  obstacleRadius: { min: 0.02, max: 0.045 },
  obstacleSpeed: { min: 0.03, max: 0.065 }, // frações do lado menor por segundo
  pointClear: 0.05, // folga entre a borda de um obstáculo e a de um ponto
  zoneClear: 0.01, // folga entre um obstáculo (ao nascer) e ela ou o placar
  corridor: 0.05, // meia-largura do corredor entre pontos: sem estáticos e sem cruzar a caixa dela
  obstacleGap: 0.015, // folga entre obstáculos estáticos
  // --- corrida
  countdown: 3, // s de contagem antes de liberar os controles
  penalty: 3, // s somados a cada colisão
  invulnerable: 1.5, // s sem colisão depois de reaparecer
  flashLife: 2.2, // s que o parcial fica no placar
  pointerDistance: 260, // px: a partir daqui, uma seta aponta o próximo ponto
  sparkLife: 0.7,
  maxSparks: 120,
  popupLife: 1.6,
  maxPopups: 6,
} as const;

const TAU = Math.PI * 2;

/** Letra do ponto `i` (0 = A). */
export function letter(i: number): string {
  return String.fromCharCode(65 + i);
}

function dist(a: NPoint, b: NPoint) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Distância do ponto p ao segmento ab. */
export function segmentDistance(p: NPoint, a: NPoint, b: NPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Distância do ponto p ao retângulo (0 dentro). */
export function boxDistance(p: NPoint, b: NBox): number {
  const dx = Math.max(b.x - p.x, 0, p.x - (b.x + b.w));
  const dy = Math.max(b.y - p.y, 0, p.y - (b.y + b.h));
  return Math.hypot(dx, dy);
}

// O segmento ab corta o retângulo? (recorte de Liang–Barsky)
function segmentHitsBox(a: NPoint, b: NPoint, box: NBox): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sides: [number, number][] = [
    [-dx, a.x - box.x],
    [dx, box.x + box.w - a.x],
    [-dy, a.y - box.y],
    [dy, box.y + box.h - a.y],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) {
        return false;
      }
      continue;
    }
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
  return true;
}

/** Menor distância entre o segmento ab e o retângulo (0 se ele o corta). */
export function segmentBoxDistance(a: NPoint, b: NPoint, box: NBox): number {
  if (segmentHitsBox(a, b, box)) {
    return 0;
  }
  const corners = [
    { x: box.x, y: box.y },
    { x: box.x + box.w, y: box.y },
    { x: box.x, y: box.y + box.h },
    { x: box.x + box.w, y: box.y + box.h },
  ];
  return Math.min(boxDistance(a, box), boxDistance(b, box), ...corners.map((c) => segmentDistance(c, a, b)));
}

/** Retângulo em pixels → normalizado, com `pad` px de folga em volta. */
export function normalizeBox(b: Box, width: number, height: number, pad = 0): NBox {
  return {
    x: (b.x - pad) / width,
    y: (b.y - pad) / height,
    w: (b.width + 2 * pad) / width,
    h: (b.height + 2 * pad) / height,
  };
}

/**
 * Onde ficam os botões de toque (dois em cada canto de baixo), em pixels da arena que
 * começa em `arenaX`, para o percurso não pôr letras embaixo deles: do tamanho exato do
 * botão nessa tela, sem folga.
 */
export function touchControls(width: number, height: number, scale: number, arenaX: number): Box[] {
  const z = touchZones(width, height, scale, {
    size: touchButtonSize(width * scale, height * scale),
    clear: 0,
    at: { x: arenaX, y: 0 },
  });
  return [z.left!, z.right!];
}

/** Áreas proibidas de uma arena: `avoid` (ela com folga, o placar e os botões de toque) e `walls` (ela, que o corredor não cruza). */
export type Zones = { avoid: NBox[]; walls: NBox[] };

export function zonesFor(width: number, height: number, her: Box, hud: Box, controls: Box[] = []): Zones {
  const herBox = normalizeBox(her, width, height, RULES.herPad);
  return {
    avoid: [herBox, normalizeBox(hud, width, height), ...controls.map((c) => normalizeBox(c, width, height))],
    walls: [herBox],
  };
}

// Sequência de pontos: consecutivos a `minStep`, todos a `minApart` uns dos outros,
// fora das áreas proibidas e com o corredor de um ao outro longe da caixa dela. Se
// empaca (tela pequena, ela ocupando quase tudo), afrouxa as áreas e, no limite,
// aceita qualquer ponto; a semente continua determinando tudo.
function generatePoints(rng: () => number, zones: Zones): NPoint[] {
  const span = 1 - 2 * RULES.margin;
  const free = (p: NPoint, prev: NPoint | undefined, strict: boolean) => {
    if (prev && dist(p, prev) < RULES.minStep) {
      return false;
    }
    if (!strict) {
      return true;
    }
    if (zones.avoid.some((b) => boxDistance(p, b) < RULES.pointRadius + RULES.zoneClear)) {
      return false;
    }
    return !prev || zones.walls.every((b) => segmentBoxDistance(prev, p, b) >= RULES.corridor);
  };
  let points: NPoint[] = [];
  for (let attempt = 0; attempt < 60; attempt++) {
    const strict = attempt < 50;
    points = [];
    for (let i = 0; i < RULES.points; i++) {
      let placed = false;
      for (let tries = 0; tries < 200 && !placed; tries++) {
        const p = { x: RULES.margin + rng() * span, y: RULES.margin + rng() * span };
        if (free(p, points[i - 1], strict) && points.every((q) => dist(p, q) >= RULES.minApart)) {
          points.push(p);
          placed = true;
        }
      }
      if (!placed) {
        break;
      }
    }
    if (points.length === RULES.points) {
      return points;
    }
  }
  while (points.length < RULES.points) {
    points.push({ x: RULES.margin + rng() * span, y: RULES.margin + rng() * span });
  }
  return points;
}

/** Gera o percurso de uma semente: pontos A…, obstáculos estáticos e móveis. Normalizado, puro. */
export function generateCourse(seed: number, zones: Zones = { avoid: [], walls: [] }): Course {
  const rng = mulberry32(seed);
  const points = generatePoints(rng, zones);
  const obstacles: NObstacle[] = [];
  const total = Math.min(RULES.maxObstacles, RULES.staticObstacles + RULES.movingObstacles);
  for (let i = 0; i < total; i++) {
    const moving = i >= RULES.staticObstacles;
    for (let tries = 0; tries < 80; tries++) {
      const { min, max } = RULES.obstacleRadius;
      const r = min + rng() * (max - min);
      const o = { x: r + 0.02 + rng() * (1 - 2 * (r + 0.02)), y: r + 0.02 + rng() * (1 - 2 * (r + 0.02)) };
      if (points.some((p) => dist(o, p) < r + RULES.pointRadius + RULES.pointClear)) {
        continue;
      }
      // ninguém nasce atrás dela nem sob o placar (os móveis podem passar por trás depois)
      if (zones.avoid.some((b) => boxDistance(o, b) < r + RULES.zoneClear)) {
        continue;
      }
      if (!moving) {
        let blocked = false;
        for (let k = 1; k < points.length && !blocked; k++) {
          blocked = segmentDistance(o, points[k - 1], points[k]) < r + RULES.corridor;
        }
        if (blocked || obstacles.some((q) => dist(o, q) < r + q.r + RULES.obstacleGap)) {
          continue;
        }
      }
      let vx = 0;
      let vy = 0;
      if (moving) {
        const a = rng() * TAU;
        const v = RULES.obstacleSpeed.min + rng() * (RULES.obstacleSpeed.max - RULES.obstacleSpeed.min);
        vx = Math.cos(a) * v;
        vy = Math.sin(a) * v;
      }
      obstacles.push({ x: o.x, y: o.y, r, vx, vy, moving });
      break;
    }
  }
  return { seed, points, obstacles };
}

/** Ângulo (0 = para cima, horário) de `from` para `to`. */
function heading(from: { x: number; y: number }, to: { x: number; y: number }) {
  return Math.atan2(to.x - from.x, -(to.y - from.y));
}

// Converte o percurso normalizado para os pixels da arena atual.
function place(g: Game) {
  g.points = g.course.points.map((p) => ({ x: p.x * g.width, y: p.y * g.height }));
  for (const o of g.obstacles) {
    o.px = o.x * g.width;
    o.py = o.y * g.height;
    o.radius = o.r * g.unit;
  }
}

/** `her` e `hud` em pixels da arena (shared/layout.ts: `her`, `hudBox`); `controls`, os botões de toque. */
export function createGame(width: number, height: number, her: Box, hud: Box, controls: Box[] = []): Game {
  return {
    phase: 'start',
    resumeTo: 'playing',
    width,
    height,
    unit: Math.min(width, height),
    her,
    hud,
    controls,
    course: { seed: 0, points: [], obstacles: [] },
    points: [],
    obstacles: [],
    ship: { x: width / 2, y: height / 2, vx: 0, vy: 0, angle: 0, thrusting: false, braking: false },
    reached: 0,
    time: 0,
    countdown: 0,
    sinceGo: 0,
    collisions: 0,
    penalty: 0,
    invulnerable: 0,
    marks: [],
    splits: [],
    flash: null,
    sparks: [],
    popups: [],
    events: [],
  };
}

/** A arena mudou de tamanho (ou ela de lugar): o percurso é reconvertido e o foguete vai junto, na mesma proporção. */
export function resizeGame(
  g: Game,
  width: number,
  height: number,
  her: Box,
  hud: Box,
  controls: Box[] = g.controls,
) {
  const sx = g.width > 0 ? width / g.width : 1;
  const sy = g.height > 0 ? height / g.height : 1;
  g.ship.x = Math.min(Math.max(g.ship.x * sx, RULES.shipRadius), width - RULES.shipRadius);
  g.ship.y = Math.min(Math.max(g.ship.y * sy, RULES.shipRadius), height - RULES.shipRadius);
  g.width = width;
  g.height = height;
  g.unit = Math.min(width, height);
  g.her = her;
  g.hud = hud;
  g.controls = controls;
  place(g);
}

/** Raio de captura do ponto, em pixels. */
export function captureRadius(g: Game) {
  return RULES.pointRadius * g.unit;
}

/** Começa uma corrida no percurso da semente (neste layout): foguete em A, apontando para B, e a contagem 3-2-1. */
export function startMatch(g: Game, seed: number) {
  g.course = generateCourse(seed, zonesFor(g.width, g.height, g.her, g.hud, g.controls));
  g.obstacles = g.course.obstacles.map((o) => ({ ...o, px: 0, py: 0, radius: 0, spin: o.x * 7 }));
  place(g);
  g.phase = 'countdown';
  g.resumeTo = 'countdown';
  g.reached = 1;
  g.time = 0;
  g.countdown = RULES.countdown;
  g.sinceGo = 0;
  g.collisions = 0;
  g.penalty = 0;
  g.invulnerable = 0;
  g.marks = [0];
  g.splits = [];
  g.flash = null;
  g.sparks = [];
  g.popups = [];
  respawn(g);
  g.events.push({ kind: 'start' });
}

// Foguete parado no último ponto alcançado, de frente para o próximo.
function respawn(g: Game) {
  const at = g.points[g.reached - 1];
  const next = g.points[Math.min(g.reached, g.points.length - 1)];
  g.ship = { x: at.x, y: at.y, vx: 0, vy: 0, angle: heading(at, next), thrusting: false, braking: false };
}

export function togglePause(g: Game) {
  if (g.phase === 'playing' || g.phase === 'countdown') {
    g.resumeTo = g.phase;
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = g.resumeTo;
  }
}

/** Tempo da corrida: voo + penalidades. */
export function totalTime(g: Game) {
  return g.time + g.penalty;
}

/** O próximo ponto a alcançar, ou null depois da chegada. */
export function nextPoint(g: Game): Checkpoint | null {
  return g.reached < g.points.length ? g.points[g.reached] : null;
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

function popup(g: Game, x: number, y: number, text: string, color: Popup['color']) {
  if (g.popups.length >= RULES.maxPopups) {
    g.popups.shift();
  }
  g.popups.push({ x, y, text, ttl: RULES.popupLife, life: RULES.popupLife, color });
}

// Obstáculos móveis derivam em linha reta e voltam pela borda oposta.
function moveObstacles(g: Game, dt: number) {
  for (const o of g.obstacles) {
    o.spin += dt * (o.moving ? 1.2 : 0.25);
    if (!o.moving) {
      continue;
    }
    o.x += (o.vx * g.unit * dt) / g.width;
    o.y += (o.vy * g.unit * dt) / g.height;
    if (o.x < -o.r) {
      o.x += 1 + 2 * o.r;
    } else if (o.x > 1 + o.r) {
      o.x -= 1 + 2 * o.r;
    }
    if (o.y < -o.r) {
      o.y += 1 + 2 * o.r;
    } else if (o.y > 1 + o.r) {
      o.y -= 1 + 2 * o.r;
    }
    o.px = o.x * g.width;
    o.py = o.y * g.height;
  }
}

// Ela é uma parede: o foguete que encosta na caixa dela é empurrado para fora e
// ricocheteia suave, como nas bordas.
function bounceOffBox(ship: Ship, b: Box) {
  const r = RULES.shipRadius;
  const cx = Math.min(Math.max(ship.x, b.x), b.x + b.width);
  const cy = Math.min(Math.max(ship.y, b.y), b.y + b.height);
  let nx = ship.x - cx;
  let ny = ship.y - cy;
  const d2 = nx * nx + ny * ny;
  if (d2 >= r * r) {
    return;
  }
  if (d2 === 0) {
    // centro dentro da caixa (só depois de um redimensionamento): sai pelo lado mais perto
    const gaps = [ship.x - b.x, b.x + b.width - ship.x, ship.y - b.y, b.y + b.height - ship.y];
    const side = gaps.indexOf(Math.min(...gaps));
    nx = side === 0 ? -1 : side === 1 ? 1 : 0;
    ny = side === 2 ? -1 : side === 3 ? 1 : 0;
    ship.x = side === 0 ? b.x - r : side === 1 ? b.x + b.width + r : ship.x;
    ship.y = side === 2 ? b.y - r : side === 3 ? b.y + b.height + r : ship.y;
  } else {
    const d = Math.sqrt(d2);
    nx /= d;
    ny /= d;
    ship.x = cx + nx * r;
    ship.y = cy + ny * r;
  }
  const vn = ship.vx * nx + ship.vy * ny;
  if (vn < 0) {
    ship.vx -= (1 + RULES.bounce) * vn * nx;
    ship.vy -= (1 + RULES.bounce) * vn * ny;
  }
}

/** Avança `dt` segundos. Fora da contagem e da corrida, só os efeitos se mexem. */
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
    p.y -= 30 * dt;
    if (p.ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  if (g.phase === 'over') {
    g.sinceGo += dt;
  }
  if (g.phase === 'countdown') {
    // foguete e obstáculos parados: a largada é igual em todas as tentativas
    g.countdown -= dt;
    if (g.countdown <= 0) {
      g.countdown = 0;
      g.phase = 'playing';
      g.events.push({ kind: 'go' });
    }
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  g.sinceGo += dt;
  if (g.flash) {
    g.flash.ttl -= dt;
    if (g.flash.ttl <= 0) {
      g.flash = null;
    }
  }
  g.invulnerable = Math.max(0, g.invulnerable - dt);
  moveObstacles(g, dt);
  const ship = g.ship;

  // --- foguete: rotação, empuxo com inércia, freio, arrasto, limite de velocidade
  ship.angle += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * RULES.turnSpeed * dt;
  ship.thrusting = input.thrust;
  ship.braking = input.brake;
  if (input.thrust) {
    ship.vx += Math.sin(ship.angle) * RULES.thrust * dt;
    ship.vy -= Math.cos(ship.angle) * RULES.thrust * dt;
  }
  const damp = Math.exp(-RULES.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  let speed = Math.hypot(ship.vx, ship.vy);
  if (input.brake && speed > 0) {
    // retropropulsão: tira velocidade na direção do movimento, sem passar de zero
    const k = Math.max(0, speed - RULES.brake * dt) / speed;
    ship.vx *= k;
    ship.vy *= k;
    speed *= k;
  }
  if (speed > RULES.maxSpeed) {
    ship.vx *= RULES.maxSpeed / speed;
    ship.vy *= RULES.maxSpeed / speed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // --- paredes: ela e as bordas da arena, com ricochete suave, sem atravessar
  bounceOffBox(ship, g.her);
  const r = RULES.shipRadius;
  if (ship.x < r) {
    ship.x = r;
    ship.vx = Math.abs(ship.vx) * RULES.bounce;
  } else if (ship.x > g.width - r) {
    ship.x = g.width - r;
    ship.vx = -Math.abs(ship.vx) * RULES.bounce;
  }
  if (ship.y < r) {
    ship.y = r;
    ship.vy = Math.abs(ship.vy) * RULES.bounce;
  } else if (ship.y > g.height - r) {
    ship.y = g.height - r;
    ship.vy = -Math.abs(ship.vy) * RULES.bounce;
  }

  // --- colisão: volta ao último ponto, parado, com penalidade
  if (g.invulnerable <= 0) {
    for (const o of g.obstacles) {
      const reach = RULES.shipRadius * 0.85 + o.radius;
      const dx = ship.x - o.px;
      const dy = ship.y - o.py;
      if (dx * dx + dy * dy < reach * reach) {
        burst(g, ship.x, ship.y, 22, 170, 'crash', rng);
        g.collisions += 1;
        g.penalty += RULES.penalty;
        g.invulnerable = RULES.invulnerable;
        respawn(g);
        popup(g, g.ship.x, g.ship.y - 30, `+${RULES.penalty} s`, 'crash');
        g.events.push({ kind: 'crash', collisions: g.collisions });
        return;
      }
    }
  }

  // --- ponto de passagem: só o próximo da sequência conta
  const next = g.points[g.reached];
  const capture = captureRadius(g) + RULES.shipRadius * 0.5;
  if (next && Math.hypot(ship.x - next.x, ship.y - next.y) < capture) {
    const index = g.reached;
    const now = totalTime(g);
    const split = now - g.marks[g.marks.length - 1];
    g.marks.push(now);
    g.splits.push(split);
    g.reached += 1;
    burst(g, next.x, next.y, 14, 130, 'point', rng);
    const label = `${letter(index - 1)}→${letter(index)} ${formatTime(split)}`;
    popup(g, next.x, next.y - 34, label, 'point');
    g.flash = { text: label, ttl: RULES.flashLife };
    if (g.reached >= g.points.length) {
      g.phase = 'over';
      ship.thrusting = false;
      ship.braking = false;
      g.events.push({ kind: 'finish', total: now });
    } else {
      g.events.push({ kind: 'checkpoint', index, split });
    }
  }
}
