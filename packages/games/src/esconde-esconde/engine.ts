// Motor do Esconde-Esconde: ela some e se esconde atrás de um dos esconderijos, e você
// procura com uma lanterna guiada pela pista de distância. TypeScript puro (sem React
// nem desenho), testado com node --test.
//
// Regras: cada rodada espalha `hideoutsAt(round)` esconderijos pela arena inteira e dá
// `timeAt(round)` segundos. Abrir o errado custa `wrongPenalty` s; o certo faz ela aparecer
// e dá pontos pelo tempo que sobrou. Acabou o tempo: fim de jogo, e ela ganhou.
//
// A geometria é proporcional à diagonal da tela, então a pista e a lanterna valem o mesmo
// em qualquer monitor. Coordenadas da arena (quem chama soma `arena.x`).
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
/** `hide`: ela acabou de sumir, o relógio espera; `seek`: valendo; `found`: ela apareceu. */
export type Stage = 'hide' | 'seek' | 'found';
export type Kind = 'crate' | 'chest';

/** Da pista mais fria (0) à mais quente (4). */
export const HINTS = ['freezing', 'cold', 'warm', 'hot', 'burning'] as const;
export type Hint = (typeof HINTS)[number];

export const RULES = {
  startHideouts: 4,
  maxHideouts: 14,
  hideoutsPerRound: 1,
  /** Segundos da primeira rodada, quanto cada rodada tira e o piso. */
  startTime: 16,
  timeShrink: 0.9,
  minTime: 4.5,
  wrongPenalty: 3,
  /** Pausa antes do relógio andar, e depois de ela aparecer. */
  hideLead: 1,
  foundPause: 1.8,
  pointsPerSecond: 10,
  /** Bônus por achar sem abrir nenhum errado; `comboAt` limpas seguidas contam como combo. */
  cleanBonus: 25,
  comboAt: 3,
  /** A cada tantas rodadas, a vinheta de nível. */
  roundsPerLevel: 5,
  /** As medidas abaixo são frações da diagonal da tela. */
  lampSpeed: 0.3,
  lampRadius: 0.05,
  chestWidth: 0.05,
  chestAspect: 0.78,
  /** Distância mínima entre centros: maior que a faixa "pelando", para ela apontar um só. */
  spacing: 0.06,
  /** Folga em volta do esconderijo em que a lanterna ainda o abre. */
  openPad: 0.008,
  /** Até onde vale cada pista, da mais fria para a mais quente (cold, warm, hot, burning). */
  hintBands: [0.45, 0.26, 0.13, 0.055],
  /** Ela não se esconde a menos disto da lanterna no começo da rodada. */
  startFar: 0.2,
  dealTries: 30,
  /** Células da grade por esconderijo: quanto maior, mais espalhado e mais irregular. */
  gridSlack: 1.6,
  margin: 24,
  /** Abaixo disto, um tique por segundo. */
  tickFrom: 5,
  lidTime: 0.2,
  penaltyFloat: 0.9,
  sparks: 26,
  /** Passo máximo de um quadro (a aba travou: o relógio não salta). */
  maxStep: 0.1,
};

export type Hideout = Box & { kind: Kind; open: boolean; /** 0 fechado, 1 aberto (animado). */ lid: number };

export type Spark = { x: number; y: number; vx: number; vy: number; ttl: number; life: number };

export type Input = { up: boolean; down: boolean; left: boolean; right: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'round'; round: number }
  | { kind: 'found'; points: number; streak: number }
  | { kind: 'wrong' }
  | { kind: 'nothing' }
  | { kind: 'hotter'; hint: number }
  | { kind: 'tick' }
  | { kind: 'levelUp' }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  stage: Stage;
  /** Rodada atual (1 na primeira) e quantas ela foi encontrada. */
  round: number;
  rounds: number;
  hideouts: Hideout[];
  /** Índice do esconderijo em que ela está. */
  target: number;
  lamp: { x: number; y: number };
  /** Pista na posição da lanterna (índice em HINTS). */
  hint: number;
  /** Relógio da rodada e o total que ela começou com. */
  timeLeft: number;
  roundTime: number;
  /** Tempo restante da etapa `hide`/`found`, e há quanto a etapa começou. */
  timer: number;
  stageTime: number;
  score: number;
  lastPoints: number;
  /** Rodadas seguidas sem abrir o errado, e os errados nesta rodada e na partida. */
  streak: number;
  roundMisses: number;
  misses: number;
  /** "-3 s" subindo do esconderijo errado. */
  penalty: { x: number; y: number; ttl: number } | null;
  sparks: Spark[];
  time: number;
  width: number;
  height: number;
  diag: number;
  /** Ela no lugar de sempre, e o placar (nenhum esconderijo embaixo dele). */
  her: Box;
  hudBox: Box;
  /** Ajuste pela idade de quem joga (shared/age): os menores têm mais tempo em cada rodada. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const hideoutsAt = (round: number) =>
  Math.min(RULES.maxHideouts, RULES.startHideouts + (round - 1) * RULES.hideoutsPerRound);
/** Segundos da rodada; `tuning.time` dá mais tempo aos menores. */
export const timeAt = (round: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.minTime, RULES.startTime - (round - 1) * RULES.timeShrink) * tuning.time;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export const centerOf = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/** A pista para uma distância: quanto mais perto, maior. */
export function hintLevel(distance: number, diag: number): number {
  const r = distance / diag;
  let level = 0;
  for (const limit of RULES.hintBands) {
    if (r <= limit) {
      level += 1;
    }
  }
  return level;
}

/** A pista num ponto da arena. */
export function hintAt(g: Game, x: number, y: number): number {
  const h = g.hideouts[g.target];
  if (!h) {
    return 0;
  }
  const c = centerOf(h);
  return hintLevel(Math.hypot(x - c.x, y - c.y), g.diag);
}

/**
 * Espalha os esconderijos por uma grade com sorteio dentro de cada célula: a célula
 * reserva meio `spacing` de cada lado, então dois centros nunca ficam a menos de um
 * `spacing`, nenhum sai da tela e nenhum encosta no outro. As células sob o placar não
 * entram. Numa tela pequena demais vêm menos que `count`.
 */
export function scatter(
  width: number,
  height: number,
  hud: Box,
  count: number,
  rng: () => number = Math.random,
): Hideout[] {
  const diag = Math.hypot(width, height);
  const chestW = RULES.chestWidth * diag;
  const chestH = chestW * RULES.chestAspect;
  const space = RULES.spacing * diag;
  const m = RULES.margin;
  const innerW = width - m * 2;
  const innerH = height - m * 2;
  const maxCols = Math.max(1, Math.floor(innerW / space));
  const maxRows = Math.max(1, Math.floor(innerH / space));
  const want = Math.ceil(count * RULES.gridSlack) + 1;
  let cols = clamp(Math.round(Math.sqrt((want * innerW) / innerH)), 1, maxCols);
  let rows = clamp(Math.ceil(want / cols), 1, maxRows);
  const usable = () => {
    const cw = innerW / cols;
    const ch = innerH / rows;
    const out: Box[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = { x: m + c * cw, y: m + r * ch, width: cw, height: ch };
        if (!overlaps(cell, hud)) {
          out.push(cell);
        }
      }
    }
    return out;
  };
  let cells = usable();
  // o placar levou células demais: afina a grade enquanto couber
  while (cells.length < count && (cols < maxCols || rows < maxRows)) {
    if (rows >= maxRows || (cols < maxCols && innerW / cols >= innerH / rows)) {
      cols += 1;
    } else {
      rows += 1;
    }
    cells = usable();
  }
  // embaralha as células e fica com as primeiras
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, count).map((cell) => {
    const cx = cell.x + space / 2 + rng() * Math.max(0, cell.width - space);
    const cy = cell.y + space / 2 + rng() * Math.max(0, cell.height - space);
    return {
      x: cx - chestW / 2,
      y: cy - chestH / 2,
      width: chestW,
      height: chestH,
      kind: rng() < 0.5 ? 'crate' : 'chest',
      open: false,
      lid: 0,
    };
  });
}

/** Espalha os esconderijos da rodada e sorteia o certo, longe da lanterna. */
function deal(g: Game, rng: () => number) {
  let far: number[] = [];
  // com poucos esconderijos, todos podem cair perto da lanterna: espalha de novo
  for (let tries = 0; tries < RULES.dealTries && far.length === 0; tries++) {
    g.hideouts = scatter(g.width, g.height, g.hudBox, hideoutsAt(g.round), rng);
    far = g.hideouts.flatMap((h, i) => {
      const c = centerOf(h);
      return Math.hypot(c.x - g.lamp.x, c.y - g.lamp.y) >= RULES.startFar * g.diag ? [i] : [];
    });
  }
  const pool = far.length > 0 ? far : g.hideouts.map((_, i) => i);
  g.target = pool[Math.floor(rng() * pool.length)];
  g.hint = hintAt(g, g.lamp.x, g.lamp.y);
}

function beginRound(g: Game, rng: () => number) {
  g.round += 1;
  g.roundTime = timeAt(g.round, g.tuning);
  g.timeLeft = g.roundTime;
  g.roundMisses = 0;
  g.stage = 'hide';
  g.timer = RULES.hideLead;
  g.stageTime = 0;
  g.penalty = null;
  deal(g, rng);
  g.events.push({ kind: 'round', round: g.round });
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  hudBox: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  return {
    phase: 'start',
    stage: 'hide',
    round: 0,
    rounds: 0,
    hideouts: [],
    target: 0,
    lamp: { x: width / 2, y: height / 2 },
    hint: 0,
    timeLeft: 0,
    roundTime: 0,
    timer: 0,
    stageTime: 0,
    score: 0,
    lastPoints: 0,
    streak: 0,
    roundMisses: 0,
    misses: 0,
    penalty: null,
    sparks: [],
    time: 0,
    width,
    height,
    diag: Math.hypot(width, height),
    her,
    hudBox,
    tuning,
    events: [],
  };
}

/** A janela cresce depois de o jogo montar: se a geometria mudou no meio da partida, espalha de novo, sem mexer no relógio. */
export function resizeGame(
  g: Game,
  width: number,
  height: number,
  her: Box,
  hudBox: Box,
  rng: () => number = Math.random,
) {
  const changed =
    g.width !== width ||
    g.height !== height ||
    g.hudBox.x !== hudBox.x ||
    g.hudBox.width !== hudBox.width ||
    g.hudBox.height !== hudBox.height;
  g.her = her;
  if (!changed) {
    return;
  }
  Object.assign(g, { width, height, hudBox, diag: Math.hypot(width, height) });
  g.lamp.x = clamp(g.lamp.x, 0, width);
  g.lamp.y = clamp(g.lamp.y, 0, height);
  if (g.phase === 'start') {
    g.lamp = { x: width / 2, y: height / 2 };
  } else {
    deal(g, rng);
    if (g.stage === 'found' || g.phase === 'over') {
      const h = g.hideouts[g.target];
      h.open = true;
      h.lid = 1;
    }
    g.penalty = null;
  }
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  const { width, height, her, hudBox, tuning } = g;
  Object.assign(g, createGame(width, height, her, hudBox, tuning), { phase: 'playing' });
  g.events.push({ kind: 'start' });
  beginRound(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Leva a lanterna a um ponto (mouse); nunca sai da arena. */
export function moveLamp(g: Game, x: number, y: number) {
  if (g.phase !== 'playing') {
    return;
  }
  g.lamp.x = clamp(x, 0, g.width);
  g.lamp.y = clamp(y, 0, g.height);
}

/** O esconderijo sob um ponto (o de centro mais próximo, se dois alcançarem), ou -1. */
export function hideoutAt(g: Game, x: number, y: number): number {
  const pad = RULES.openPad * g.diag;
  let best = -1;
  let bestDist = Infinity;
  g.hideouts.forEach((h, i) => {
    if (x < h.x - pad || x > h.x + h.width + pad || y < h.y - pad || y > h.y + h.height + pad) {
      return;
    }
    const c = centerOf(h);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < bestDist) {
      best = i;
      bestDist = d;
    }
  });
  return best;
}

function endGame(g: Game) {
  g.timeLeft = 0;
  g.phase = 'over';
  // revela onde ela estava
  const h = g.hideouts[g.target];
  if (h) {
    h.open = true;
    h.lid = 1;
  }
  g.events.push({ kind: 'over' });
}

function burst(g: Game, h: Hideout, rng: () => number) {
  const c = centerOf(h);
  const speed = g.diag * 0.16;
  g.sparks = Array.from({ length: RULES.sparks }, () => {
    const a = rng() * Math.PI * 2;
    const v = speed * (0.4 + rng() * 0.8);
    const life = 0.5 + rng() * 0.6;
    return { x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life };
  });
}

/** Abre o esconderijo sob a lanterna. Em nenhum, ou num já aberto, não custa nada. */
export function openHere(g: Game, rng: () => number = Math.random) {
  if (g.phase !== 'playing' || g.stage !== 'seek') {
    return;
  }
  const i = hideoutAt(g, g.lamp.x, g.lamp.y);
  const h = g.hideouts[i];
  if (!h || h.open) {
    g.events.push({ kind: 'nothing' });
    return;
  }
  h.open = true;
  if (i !== g.target) {
    g.misses += 1;
    g.roundMisses += 1;
    g.streak = 0;
    g.penalty = { x: h.x + h.width / 2, y: h.y, ttl: RULES.penaltyFloat };
    g.events.push({ kind: 'wrong' });
    g.timeLeft -= RULES.wrongPenalty;
    if (g.timeLeft <= 0) {
      endGame(g);
    }
    return;
  }
  const clean = g.roundMisses === 0;
  const points = Math.ceil(g.timeLeft * RULES.pointsPerSecond) + (clean ? RULES.cleanBonus : 0);
  g.score += points;
  g.lastPoints = points;
  g.rounds += 1;
  g.streak = clean ? g.streak + 1 : 0;
  g.stage = 'found';
  g.timer = RULES.foundPause;
  g.stageTime = 0;
  g.penalty = null;
  burst(g, h, rng);
  g.events.push({ kind: 'found', points, streak: g.streak });
  if (g.rounds % RULES.roundsPerLevel === 0) {
    g.events.push({ kind: 'levelUp' });
  }
}

export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  const d = Math.min(dt, RULES.maxStep);
  g.time += d;
  g.stageTime += d;

  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx !== 0 || dy !== 0) {
    const v = (RULES.lampSpeed * g.diag * d) / Math.hypot(dx, dy);
    moveLamp(g, g.lamp.x + dx * v, g.lamp.y + dy * v);
  }

  for (const h of g.hideouts) {
    if (h.open && h.lid < 1) {
      h.lid = Math.min(1, h.lid + d / RULES.lidTime);
    }
  }
  for (const s of g.sparks) {
    s.x += s.vx * d;
    s.y += s.vy * d;
    s.ttl -= d;
  }
  g.sparks = g.sparks.filter((s) => s.ttl > 0);
  if (g.penalty) {
    g.penalty.ttl -= d;
    if (g.penalty.ttl <= 0) {
      g.penalty = null;
    }
  }

  const hint = hintAt(g, g.lamp.x, g.lamp.y);
  switch (g.stage) {
    case 'hide':
      g.hint = hint;
      g.timer -= d;
      if (g.timer <= 0) {
        g.stage = 'seek';
        g.stageTime = 0;
      }
      break;
    case 'seek': {
      if (hint > g.hint) {
        g.events.push({ kind: 'hotter', hint });
      }
      g.hint = hint;
      const before = g.timeLeft;
      g.timeLeft -= d;
      if (g.timeLeft <= 0) {
        endGame(g);
      } else if (Math.ceil(g.timeLeft) !== Math.ceil(before) && Math.ceil(g.timeLeft) <= RULES.tickFrom) {
        g.events.push({ kind: 'tick' });
      }
      break;
    }
    case 'found':
      g.timer -= d;
      if (g.timer <= 0) {
        beginRound(g, rng);
      }
      break;
  }
}

/** Onde ela fica ao aparecer no esconderijo `i`: os pés no pé dele, inteira dentro da tela. */
export function spotFor(g: Game, i: number): { x: number; y: number } {
  const h = g.hideouts[i];
  return {
    x: clamp(h.x + h.width / 2 - g.her.width / 2, 0, Math.max(0, g.width - g.her.width)),
    y: clamp(h.y + h.height - g.her.height, 0, Math.max(0, g.height - g.her.height)),
  };
}

/**
 * Onde ela deve estar agora (coordenadas da arena): no lugar de sempre antes e depois da
 * partida, escondida (null) enquanto você procura e na pausa, e no esconderijo ao ser achada.
 */
export function herSpot(g: Game): { x: number; y: number } | null {
  if (g.phase === 'start' || g.phase === 'over') {
    return { x: g.her.x, y: g.her.y };
  }
  return g.phase === 'playing' && g.stage === 'found' ? spotFor(g, g.target) : null;
}
