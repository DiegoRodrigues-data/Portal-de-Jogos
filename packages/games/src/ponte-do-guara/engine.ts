// Motor da Ponte do Guará: entre duas ribanceiras de terra vermelha do Cerrado há um buraco.
// A criança desenha linhas com tinta limitada (o comprimento total) e aperta IR: o Guará
// anda sozinho para a direita, e as linhas viram chão (só por cima). Ele sobe rampas até
// uma inclinação máxima; linha mais íngreme que isso vira parede e ele empaca. Sem chão,
// cai; se sair por baixo da tela, caiu no buraco. Chegou à toca do outro lado: fase vencida.
//
// Fases geradas pelo `rng` da partida: o buraco cresce, a outra ribanceira fica mais alta
// ou mais baixa (sempre vencível com rampa suave), a tinta encurta e, mais adiante, um
// cupinzeiro no meio do buraco dá apoio (ou atrapalha, se a linha passar por dentro dele).
// Cair ou empacar custa um coração e repete a fase com os mesmos traços e a mesma tinta
// (dá para desfazer e corrigir). TypeScript puro: relógio por `dt`, aleatoriedade por `rng`.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over' | 'won';

export const RULES = {
  lives: 3,
  stages: 12,
  maxDt: 0.05,
  /** Passo da física (px andados por subpasso, no máximo). */
  subStep: 2,

  // Guará
  walkSpeed: 120,
  gravity: 1500,
  /** Altura do corpo (desenho e paredes) e degrau que ele sobe sem rampa. */
  bodyHeight: 70,
  stepUp: 12,
  /** Inclinação máxima que ele sobe (graus); mais que isso é parede. */
  maxSlope: 45,
  /** Inclinação de descida que ele ainda acompanha sem pular. */
  maxDown: 62,
  /** Parado diante de uma parede por tanto tempo: empacou. */
  stuckTime: 1.5,
  /** Uma tentativa não passa disto (segurança). */
  maxWalk: 40,
  startX: 60,
  /** Tempo mostrando "chegou!"/"caiu!" antes da próxima fase (ou de repetir). */
  resultTime: 1.6,
  stepSound: 0.32,

  // tinta
  /** Distância mínima entre dois pontos do traço. */
  pointGap: 8,
  /** Tinta a mais além da reta × folga (para encostar nas bordas). */
  inkMargin: 30,
  slackStart: 1.6,
  slackEnd: 1.15,

  // fases (px)
  /** Espaço da largada (à esquerda do buraco) e da toca (à direita). */
  leftMin: 150,
  rightMin: 140,
  /** Fração da largura disponível que o buraco ocupa, da primeira à última fase. */
  gapStart: 0.3,
  gapEnd: 0.85,
  /** O buraco nunca passa disto (telas grandes), nem fica menor que `gapMin`. */
  gapCap: 820,
  gapMin: 90,
  /** Altura da ribanceira da esquerda: fração da altura da tela. */
  leftTop: [0.5, 0.75] as const,
  rightTop: [0.42, 0.8] as const,
  /** Inclinação máxima da reta entre as bordas (graus) e o desnível por fase. */
  rampSlope: 25,
  dropBase: 30,
  dropPerStage: 14,
  /** Cupinzeiro no meio do buraco a partir desta fase (na maioria delas). */
  pillarFrom: 6,
  pillarChance: 0.75,
  pillarWidth: [44, 70] as const,
  pillarOffset: 40,
  /** Inclinação máxima entre a borda e o topo do cupinzeiro (graus). */
  pillarSlope: 30,
  /** Folga mínima entre o cupinzeiro e cada ribanceira. */
  pillarGap: 50,

  // pontos
  stagePoints: 100,
  inkBonus: 100,

  // botões (px da tela: o jogo divide pela escala)
  buttonScreen: 72,
  buttonGap: 12,
  margin: 14,
};

const rad = (deg: number) => (deg * Math.PI) / 180;

export type Point = { x: number; y: number };
/** Segmento de chão: de `a` a `b`, com `a.x < b.x`. */
export type Segment = { ax: number; ay: number; bx: number; by: number };
/** Bloco maciço (ribanceira, cupinzeiro): topo é chão, lados são parede. */
export type Solid = { x: number; y: number; width: number; kind: 'cliff' | 'mound' };

/** Parâmetros sorteados de uma fase, em frações: a fase se refaz em qualquer tamanho de tela. */
export type StageSpec = {
  stage: number;
  gapFrac: number;
  posFrac: number;
  leftFrac: number;
  dropFrac: number;
  pillar: { posFrac: number; width: number; offsetFrac: number } | null;
  slack: number;
};

export type Stage = {
  spec: StageSpec;
  leftEdge: number;
  leftY: number;
  rightEdge: number;
  rightY: number;
  goalX: number;
  solids: Solid[];
  /** Topo do cupinzeiro (null sem ele). */
  pillar: Solid | null;
  inkMax: number;
};

export type Stroke = { points: Point[]; length: number };

export type WalkerState = 'idle' | 'walk' | 'fall' | 'arrived' | 'fell' | 'stuck';
export type Walker = {
  x: number;
  y: number;
  vy: number;
  state: WalkerState;
  /** Tempo parado diante de uma parede. */
  blocked: number;
  walked: number;
  stepIn: number;
};

export type Buttons = { go: Box; undo: Box; ink: Box };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'stage'; stage: number }
  | { kind: 'inkOut' }
  | { kind: 'undo' }
  | { kind: 'go' }
  | { kind: 'step' }
  | { kind: 'arrive'; stage: number; points: number; inkLeft: number }
  | { kind: 'fall' }
  | { kind: 'stuck' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' }
  | { kind: 'win' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  hud: Box;
  /** A barra do portal (em cima à direita), em coordenadas da arena: nada clicável embaixo dela. */
  bar: Box | null;
  buttons: Buttons;
  buttonSize: number;

  rng: () => number;
  stage: Stage;
  /** Fase atual (1..stages). */
  level: number;
  strokes: Stroke[];
  /** O traço sendo desenhado (o dedo ainda na tela). */
  drawing: Stroke | null;
  ink: number;
  walker: Walker;
  /** 'draw': desenhando; 'walk': ele anda; 'result': mostrando o que houve. */
  mode: 'draw' | 'walk' | 'result';
  resultIn: number;

  lives: number;
  score: number;
  /** Fases vencidas. */
  cleared: number;
  falls: number;
  strokeCount: number;
  /** Soma das frações de tinta que sobraram nas fases vencidas. */
  inkSavedSum: number;
  time: number;

  tuning: AgeTuning;
  events: EngineEvent[];
};

// ------------------------------------------------------------------ fases

/** Fração do caminho da primeira à última fase. */
const along = (stage: number) => Math.min(1, Math.max(0, (stage - 1) / (RULES.stages - 1)));

/** Folga de tinta da fase (× `tuning.time`: mais tinta para os menores). */
export const slackFor = (stage: number, tuning: AgeTuning = NO_TUNING) =>
  (RULES.slackStart + (RULES.slackEnd - RULES.slackStart) * along(stage)) * tuning.time;

/** Sorteia os parâmetros da fase `stage`. */
export function makeSpec(stage: number, rng: () => number, tuning: AgeTuning = NO_TUNING): StageSpec {
  const gapFrac = RULES.gapStart + (RULES.gapEnd - RULES.gapStart) * along(stage);
  const posFrac = rng();
  const leftFrac = rng();
  const dropFrac = rng() * 2 - 1;
  let pillar: StageSpec['pillar'] = null;
  const roll = rng();
  if (stage >= RULES.pillarFrom && roll < RULES.pillarChance) {
    pillar = {
      posFrac: 0.35 + rng() * 0.3,
      width: RULES.pillarWidth[0] + rng() * (RULES.pillarWidth[1] - RULES.pillarWidth[0]),
      offsetFrac: rng() * 2 - 1,
    };
  }
  return { stage, gapFrac, posFrac, leftFrac, dropFrac, pillar, slack: slackFor(stage, tuning) };
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);

/** Monta a fase na tela atual: ribanceiras, cupinzeiro, toca e tinta. */
export function buildStage(g: Game, spec: StageSpec): Stage {
  const W = g.width;
  const H = g.height;
  const freeR = Math.min(W, g.her.x);
  const avail = Math.max(RULES.gapMin, freeR - RULES.leftMin - RULES.rightMin);
  const gap = Math.max(RULES.gapMin, (Math.min(avail, RULES.gapCap) * spec.gapFrac) / g.tuning.size);
  const leftEdge = RULES.leftMin + spec.posFrac * Math.max(0, avail - gap);
  const rightEdge = leftEdge + gap;
  const leftY = H * (RULES.leftTop[0] + (RULES.leftTop[1] - RULES.leftTop[0]) * spec.leftFrac);
  const maxDrop = Math.min(
    gap * Math.tan(rad(RULES.rampSlope)),
    RULES.dropBase + RULES.dropPerStage * spec.stage,
  );
  const rightY = Math.max(
    H * RULES.rightTop[0],
    Math.min(H * RULES.rightTop[1], leftY + spec.dropFrac * maxDrop),
  );
  const goalX = Math.max(rightEdge + 50, Math.min(freeR - 50, rightEdge + 110));
  const solids: Solid[] = [
    { x: -40, y: leftY, width: leftEdge + 40, kind: 'cliff' },
    { x: rightEdge, y: rightY, width: W + 40 - rightEdge, kind: 'cliff' },
  ];
  const straight = dist(leftEdge, leftY, rightEdge, rightY);
  let route = straight;
  let pillar: Solid | null = null;
  if (spec.pillar && gap >= spec.pillar.width + 2 * RULES.pillarGap) {
    const w = spec.pillar.width;
    const span = gap - w - 2 * RULES.pillarGap;
    const px = leftEdge + RULES.pillarGap + span * spec.pillar.posFrac;
    const t = (px + w / 2 - leftEdge) / gap;
    let top = leftY + (rightY - leftY) * t + spec.pillar.offsetFrac * RULES.pillarOffset;
    // as duas rampas até o topo dele continuam suaves
    const tan = Math.tan(rad(RULES.pillarSlope));
    const ok = (y: number) =>
      Math.abs(y - leftY) <= (px - leftEdge) * tan && Math.abs(rightY - y) <= (rightEdge - px - w) * tan;
    if (!ok(top)) {
      top = leftY + (rightY - leftY) * t;
    }
    if (ok(top)) {
      pillar = { x: px, y: top, width: w, kind: 'mound' };
      solids.push(pillar);
      route = Math.max(straight, dist(leftEdge, leftY, px, top) + dist(px + w, top, rightEdge, rightY));
    }
  }
  return {
    spec,
    leftEdge,
    leftY,
    rightEdge,
    rightY,
    goalX,
    solids,
    pillar,
    inkMax: route * spec.slack + RULES.inkMargin,
  };
}

// ------------------------------------------------------------------ jogo

function emptyWalker(): Walker {
  return { x: 0, y: 0, vy: 0, state: 'idle', blocked: 0, walked: 0, stepIn: 0 };
}

const zeroBox: Box = { x: 0, y: 0, width: 0, height: 0 };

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
    bar: null,
    buttons: { go: zeroBox, undo: zeroBox, ink: zeroBox },
    buttonSize: RULES.buttonScreen,
    rng: Math.random,
    stage: null as unknown as Stage,
    level: 1,
    strokes: [],
    drawing: null,
    ink: 0,
    walker: emptyWalker(),
    mode: 'draw',
    resultIn: 0,
    lives: RULES.lives,
    score: 0,
    cleared: 0,
    falls: 0,
    strokeCount: 0,
    inkSavedSum: 0,
    time: 0,
    tuning,
    events: [],
  };
  // fase de enfeite atrás do painel de início (sem sorteio)
  g.stage = buildStage(g, {
    stage: 1,
    gapFrac: RULES.gapStart,
    posFrac: 0.5,
    leftFrac: 0.5,
    dropFrac: 0,
    pillar: null,
    slack: slackFor(1, tuning),
  });
  g.ink = g.stage.inkMax;
  resetWalker(g);
  layoutButtons(g);
  return g;
}

/**
 * Botões IR e desfazer (e a barra de tinta embaixo deles), com `size` px do jogo de lado:
 * ao lado do placar, ou embaixo dele se não couber antes da barra do portal.
 */
export function layoutButtons(g: Game) {
  const s = g.buttonSize;
  const gap = RULES.buttonGap;
  const goW = s * 1.6;
  const total = goW + gap + s;
  const hudLeft = g.hud.x + g.hud.width / 2 < g.width / 2;
  let x = hudLeft ? g.hud.x + g.hud.width + gap : g.hud.x - gap - total;
  let y = RULES.margin;
  const limit = g.bar && hudLeft ? g.bar.x - gap : g.width - RULES.margin;
  if (x < RULES.margin || x + total > limit) {
    // embaixo do placar
    x = hudLeft ? g.hud.x + RULES.margin : g.hud.x + g.hud.width - RULES.margin - total;
    y = g.hud.y + g.hud.height + gap;
  }
  g.buttons = {
    go: { x, y, width: goW, height: s },
    undo: { x: x + goW + gap, y, width: s, height: s },
    ink: { x, y: y + s + gap, width: total, height: Math.max(14, s * 0.22) },
  };
}

/** Tamanho dos botões (px do jogo) e a barra do portal (coordenadas da arena). */
export function setButtons(g: Game, size: number, bar: Box | null) {
  g.buttonSize = size;
  g.bar = bar;
  layoutButtons(g);
}

const inside = (b: Box, x: number, y: number, pad = 0) =>
  x >= b.x - pad && x <= b.x + b.width + pad && y >= b.y - pad && y <= b.y + b.height + pad;

/** Qual botão está em (x, y). */
export function buttonAt(g: Game, x: number, y: number): 'go' | 'undo' | null {
  if (inside(g.buttons.go, x, y, 4)) {
    return 'go';
  }
  if (inside(g.buttons.undo, x, y, 4)) {
    return 'undo';
  }
  return null;
}

export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  Object.assign(g, { width, height, her, hud });
  layoutButtons(g);
  // a fase se refaz na tela nova; os traços eram da tela velha
  g.stage = buildStage(g, g.stage.spec);
  g.strokes = [];
  g.drawing = null;
  g.ink = g.stage.inkMax;
  if (g.mode !== 'result' || g.phase !== 'playing') {
    g.mode = 'draw';
  }
  resetWalker(g);
}

function resetWalker(g: Game) {
  const w = emptyWalker();
  w.x = Math.min(RULES.startX, g.stage.leftEdge - 40);
  w.y = g.stage.leftY;
  g.walker = w;
}

function enterStage(g: Game, level: number) {
  g.level = level;
  g.stage = buildStage(g, makeSpec(level, g.rng, g.tuning));
  g.strokes = [];
  g.drawing = null;
  g.ink = g.stage.inkMax;
  g.mode = 'draw';
  resetWalker(g);
  g.events.push({ kind: 'stage', stage: level });
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    rng,
    lives: RULES.lives,
    score: 0,
    cleared: 0,
    falls: 0,
    strokeCount: 0,
    inkSavedSum: 0,
    time: 0,
    events: [{ kind: 'start' }],
  });
  enterStage(g, 1);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
    endStroke(g);
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

// ------------------------------------------------------------------ desenho

const canDraw = (g: Game) => g.phase === 'playing' && g.mode === 'draw';

/** Começa um traço em (x, y). Não começa em cima de botão, sem tinta ou com ele andando. */
export function beginStroke(g: Game, x: number, y: number): boolean {
  if (!canDraw(g) || g.ink <= 0.5 || buttonAt(g, x, y) || (g.bar && inside(g.bar, x, y))) {
    return false;
  }
  g.drawing = { points: [{ x, y }], length: 0 };
  return true;
}

/** O dedo andou até (x, y): o traço cresce até a tinta acabar. */
export function extendStroke(g: Game, x: number, y: number) {
  const s = g.drawing;
  if (!s || !canDraw(g)) {
    return;
  }
  const px = Math.max(0, Math.min(g.width, x));
  const py = Math.max(0, Math.min(g.height, y));
  const last = s.points[s.points.length - 1];
  const d = dist(last.x, last.y, px, py);
  if (d < RULES.pointGap) {
    return;
  }
  const left = g.ink - s.length;
  if (d <= left) {
    s.points.push({ x: px, y: py });
    s.length += d;
    return;
  }
  // a tinta acaba no meio do caminho: o traço para ali
  if (left > 0.5) {
    const k = left / d;
    s.points.push({ x: last.x + (px - last.x) * k, y: last.y + (py - last.y) * k });
    s.length += left;
  }
  g.events.push({ kind: 'inkOut' });
  endStroke(g);
}

/** O dedo saiu: o traço fica (um toque só, sem arrastar, não vira traço). */
export function endStroke(g: Game) {
  const s = g.drawing;
  g.drawing = null;
  if (!s || s.points.length < 2 || s.length < 1) {
    return;
  }
  g.strokes.push(s);
  g.ink = Math.max(0, g.ink - s.length);
  g.strokeCount += 1;
}

/** Apaga o último traço e devolve a tinta dele. */
export function undo(g: Game): boolean {
  if (!canDraw(g) || g.drawing || g.strokes.length === 0) {
    return false;
  }
  const s = g.strokes.pop()!;
  g.ink = Math.min(g.stage.inkMax, g.ink + s.length);
  g.events.push({ kind: 'undo' });
  return true;
}

/** Apaga todos os traços. */
export function clearStrokes(g: Game): boolean {
  if (!canDraw(g) || g.strokes.length === 0) {
    return false;
  }
  g.strokes = [];
  g.drawing = null;
  g.ink = g.stage.inkMax;
  g.events.push({ kind: 'undo' });
  return true;
}

/** IR: ele começa a andar. */
export function go(g: Game): boolean {
  if (!canDraw(g)) {
    return false;
  }
  endStroke(g);
  g.mode = 'walk';
  g.walker.state = 'walk';
  g.walker.stepIn = 0;
  g.events.push({ kind: 'go' });
  return true;
}

// ------------------------------------------------------------------ física

/** Todos os segmentos de chão: topos dos blocos maciços e os traços. */
export function segments(g: Game): Segment[] {
  const out: Segment[] = [];
  for (const s of g.stage.solids) {
    out.push({ ax: s.x, ay: s.y, bx: s.x + s.width, by: s.y });
  }
  for (const st of g.strokes) {
    for (let i = 1; i < st.points.length; i++) {
      const a = st.points[i - 1];
      const b = st.points[i];
      if (Math.abs(b.x - a.x) < 1e-6) {
        continue; // reta em pé não é chão
      }
      out.push(a.x < b.x ? { ax: a.x, ay: a.y, bx: b.x, by: b.y } : { ax: b.x, ay: b.y, bx: a.x, by: a.y });
    }
  }
  return out;
}

const yAt = (s: Segment, x: number) => s.ay + ((s.by - s.ay) * (x - s.ax)) / (s.bx - s.ax);
const covers = (s: Segment, x: number) => x >= s.ax - 1e-9 && x <= s.bx + 1e-9;

/**
 * Um passo para a frente de `dx`: o chão em que ele pisa em `nx` (y), `wall` se algo
 * na frente é íngreme demais ou alto demais, `air` se não há chão perto dos pés.
 */
export function probe(g: Game, segs: Segment[], x: number, y: number, nx: number) {
  const dx = nx - x;
  const up = Math.tan(rad(RULES.maxSlope));
  const down = Math.tan(rad(RULES.maxDown));
  let best: number | null = null;
  let wall = false;
  for (const s of segs) {
    if (!covers(s, nx)) {
      continue;
    }
    const sy = yAt(s, nx);
    const rise = y - sy; // > 0: acima dos pés
    if (rise >= RULES.bodyHeight || rise < -(dx * down + 1)) {
      continue; // muito acima (passa por baixo) ou abaixo (vai cair até lá)
    }
    const slopeUp = -(s.by - s.ay) / (s.bx - s.ax);
    if (slopeUp > up && rise > -0.5) {
      wall = true; // rampa íngreme demais na frente
      continue;
    }
    if (rise > RULES.stepUp + dx * Math.max(0, slopeUp) + 0.5) {
      wall = true; // degrau alto demais
      continue;
    }
    if (best === null || sy < best) {
      best = sy;
    }
  }
  // lados dos blocos maciços
  for (const b of g.stage.solids) {
    if (x < b.x && nx >= b.x && y > b.y + RULES.stepUp) {
      wall = true;
    }
  }
  return { ground: best, wall };
}

/** Chão logo abaixo de (x, y) entre y e y2 (cruzando de cima para baixo). */
function landing(segs: Segment[], x: number, y: number, y2: number): number | null {
  let best: number | null = null;
  for (const s of segs) {
    if (!covers(s, x)) {
      continue;
    }
    const sy = yAt(s, x);
    if (sy >= y - 0.5 && sy <= y2 && (best === null || sy < best)) {
      best = sy;
    }
  }
  return best;
}

function finish(g: Game, state: 'arrived' | 'fell' | 'stuck') {
  const w = g.walker;
  w.state = state;
  g.mode = 'result';
  g.resultIn = RULES.resultTime;
  if (state === 'arrived') {
    const inkLeft = g.stage.inkMax > 0 ? g.ink / g.stage.inkMax : 0;
    const points = RULES.stagePoints + Math.round(RULES.inkBonus * inkLeft);
    g.score += points;
    g.cleared += 1;
    g.inkSavedSum += inkLeft;
    g.events.push({ kind: 'arrive', stage: g.level, points, inkLeft });
  } else {
    g.falls += 1;
    g.lives -= 1;
    g.events.push({ kind: state === 'fell' ? 'fall' : 'stuck' });
  }
}

function walk(g: Game, dt: number) {
  const w = g.walker;
  const segs = segments(g);
  const speed = RULES.walkSpeed * g.tuning.pace;
  let left = speed * dt;
  w.walked += dt;
  while (left > 1e-9 && (w.state === 'walk' || w.state === 'fall')) {
    const dx = Math.min(RULES.subStep, left);
    const sdt = dx / speed;
    left -= dx;
    if (w.state === 'walk') {
      const p = probe(g, segs, w.x, w.y, w.x + dx);
      if (p.wall) {
        w.blocked += sdt;
        if (w.blocked >= RULES.stuckTime) {
          finish(g, 'stuck');
        }
        continue;
      }
      w.blocked = 0;
      w.x += dx;
      if (p.ground !== null) {
        w.y = p.ground;
      } else {
        w.state = 'fall';
        w.vy = 0;
      }
    } else {
      // caindo: segue para a frente (os lados dos blocos seguram) e pousa no primeiro chão
      if (!g.stage.solids.some((b) => w.x < b.x && w.x + dx >= b.x && w.y > b.y + RULES.stepUp)) {
        w.x += dx;
      }
      w.vy += RULES.gravity * sdt;
      const ny = w.y + w.vy * sdt;
      const land = landing(segs, w.x, w.y, ny);
      if (land !== null) {
        w.y = land;
        w.vy = 0;
        w.state = 'walk';
      } else {
        w.y = ny;
      }
    }
    if (w.state === 'walk' && w.x >= g.stage.goalX) {
      finish(g, 'arrived');
      return;
    }
    if (w.y > g.height + RULES.bodyHeight) {
      finish(g, 'fell');
      return;
    }
  }
  if (w.state === 'fall') {
    return;
  }
  if (w.state === 'walk') {
    w.stepIn -= dt;
    if (w.stepIn <= 0) {
      w.stepIn = RULES.stepSound;
      g.events.push({ kind: 'step' });
    }
    if (w.walked >= RULES.maxWalk) {
      finish(g, 'stuck');
    }
  }
}

/** Fim de "chegou!"/"caiu!": próxima fase, repetir, fim de jogo ou vitória. */
function afterResult(g: Game) {
  if (g.walker.state === 'arrived') {
    if (g.level >= RULES.stages) {
      g.phase = 'won';
      g.events.push({ kind: 'win' });
      return;
    }
    enterStage(g, g.level + 1);
    g.events.push({ kind: 'levelUp', level: g.level });
    return;
  }
  if (g.lives <= 0) {
    g.lives = 0;
    g.phase = 'over';
    g.events.push({ kind: 'over' });
    return;
  }
  // repete a fase com os mesmos traços (e a mesma tinta)
  g.mode = 'draw';
  resetWalker(g);
}

export function step(g: Game, rawDt: number) {
  const dt = Math.min(rawDt, RULES.maxDt);
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.mode === 'walk') {
    walk(g, dt);
  } else if (g.mode === 'result') {
    // ele termina de cair enquanto aparece o "caiu!"
    const w = g.walker;
    if (w.state === 'fell') {
      w.vy += RULES.gravity * dt;
      w.y += w.vy * dt;
    }
    g.resultIn -= dt;
    if (g.resultIn <= 0) {
      afterResult(g);
    }
  }
}

/** Média da tinta que sobrou nas fases vencidas, em %. */
export const inkSavedPct = (g: Game) => (g.cleared > 0 ? Math.round((100 * g.inkSavedSum) / g.cleared) : 0);
