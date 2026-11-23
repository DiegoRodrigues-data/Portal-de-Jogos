// Motor do Siga o Mestre: ela faz uma sequência de gestos, cada um ligado a uma seta,
// e você repete. TypeScript puro (sem React nem desenho), testado com node --test.
//
// Regras: a sequência começa com `startLength` gestos e ganha um a cada rodada acertada
// (a parte antiga não muda). Os gestos ficam mais rápidos com o nível. Errar ou deixar
// o tempo acabar custa uma vida e ela repete a mesma sequência; sem vidas, fim de jogo.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Pad = 'up' | 'right' | 'down' | 'left';
/** `lead`: pausa antes de ela começar; `show`: ela mostra; `input`: sua vez; `feedback`: reação ao resultado. */
export type Stage = 'lead' | 'show' | 'input' | 'feedback';

export const PADS: Pad[] = ['up', 'right', 'down', 'left'];

export const RULES = {
  startLength: 2,
  lives: 3,
  /** Tempo de cada gesto na tela no nível 1 e o mínimo. */
  stepTime: 1.3,
  minStepTime: 0.75,
  stepShrink: 0.07,
  /** Fração do passo em que o botão fica aceso. */
  litRatio: 0.7,
  lead: 0.9,
  /** Segundos para cada tecla (renova a cada acerto). */
  inputTime: 5,
  afterGood: 1.2,
  afterBad: 1.8,
  /** Rodadas por nível. */
  roundsPerLevel: 3,
  pointsPerStep: 10,
  pointsPerRound: 25,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'show'; pad: Pad }
  | { kind: 'press'; pad: Pad }
  | { kind: 'round'; length: number }
  | { kind: 'wrong'; timeout: boolean }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  stage: Stage;
  sequence: Pad[];
  /** Posição: o que ela está mostrando (`show`) ou o que você deve apertar (`input`). */
  index: number;
  timer: number;
  /** Botão aceso e por quanto tempo, e se foi um erro. */
  lit: { pad: Pad; ttl: number; wrong: boolean } | null;
  lives: number;
  level: number;
  rounds: number;
  score: number;
  time: number;
  /** Ajuste pela idade de quem joga (shared/age): os menores veem cada gesto por mais tempo e têm mais tempo para responder. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export function createGame(tuning: AgeTuning = NO_TUNING): Game {
  return {
    phase: 'start',
    stage: 'lead',
    sequence: [],
    index: 0,
    timer: 0,
    lit: null,
    lives: RULES.lives,
    level: 1,
    rounds: 0,
    score: 0,
    time: 0,
    tuning,
    events: [],
  };
}

/** Tempo de cada gesto na tela no nível; `tuning.time` o alonga para os menores. */
export const stepTimeAt = (level: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.minStepTime, RULES.stepTime - (level - 1) * RULES.stepShrink) * tuning.time;

/** Segundos para cada tecla. */
export const inputTimeFor = (tuning: AgeTuning = NO_TUNING) => RULES.inputTime * tuning.time;

const randomPad = (rng: () => number): Pad => PADS[Math.floor(rng() * PADS.length) % PADS.length];

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, createGame(g.tuning), { phase: 'playing', stage: 'lead', timer: RULES.lead });
  for (let i = 0; i < RULES.startLength; i++) {
    g.sequence.push(randomPad(rng));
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

function showStep(g: Game) {
  const pad = g.sequence[g.index];
  const dur = stepTimeAt(g.level, g.tuning);
  g.lit = { pad, ttl: dur * RULES.litRatio, wrong: false };
  g.timer = dur;
  g.events.push({ kind: 'show', pad });
}

function fail(g: Game, timeout: boolean, pad?: Pad) {
  g.lives -= 1;
  g.events.push({ kind: 'wrong', timeout });
  if (pad) {
    g.lit = { pad, ttl: RULES.afterBad * 0.5, wrong: true };
  }
  if (g.lives <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
    return;
  }
  g.stage = 'feedback';
  g.timer = RULES.afterBad;
}

/** A tecla de um botão. Fora da sua vez, não faz nada. */
export function press(g: Game, pad: Pad, rng: () => number = Math.random) {
  if (g.phase !== 'playing' || g.stage !== 'input') {
    return;
  }
  if (g.sequence[g.index] !== pad) {
    fail(g, false, pad);
    return;
  }
  g.lit = { pad, ttl: 0.22, wrong: false };
  g.score += RULES.pointsPerStep;
  g.index += 1;
  g.timer = inputTimeFor(g.tuning);
  g.events.push({ kind: 'press', pad });
  if (g.index >= g.sequence.length) {
    g.rounds += 1;
    g.score += RULES.pointsPerRound;
    g.sequence.push(randomPad(rng));
    g.events.push({ kind: 'round', length: g.sequence.length - 1 });
    if (g.rounds % RULES.roundsPerLevel === 0) {
      g.level += 1;
      g.events.push({ kind: 'levelUp', level: g.level });
    }
    g.stage = 'feedback';
    g.timer = RULES.afterGood;
  }
}

export function step(g: Game, dt: number) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.lit) {
    g.lit.ttl -= dt;
    if (g.lit.ttl <= 0) {
      g.lit = null;
    }
  }
  g.timer -= dt;
  if (g.timer > 0) {
    return;
  }
  switch (g.stage) {
    case 'feedback':
      g.stage = 'lead';
      g.timer = RULES.lead;
      break;
    case 'lead':
      g.stage = 'show';
      g.index = 0;
      showStep(g);
      break;
    case 'show':
      g.index += 1;
      if (g.index < g.sequence.length) {
        showStep(g);
      } else {
        g.stage = 'input';
        g.index = 0;
        g.lit = null;
        g.timer = inputTimeFor(g.tuning);
      }
      break;
    case 'input':
      fail(g, true);
      break;
  }
}

/** Os quatro botões em cruz, no meio do espaço livre dela. */
export function padBoxes(free: { x: number; width: number }, height: number): Record<Pad, Box> {
  const size = Math.min(free.width * 0.2, height * 0.17, 170);
  const gap = size * 0.14;
  const cx = free.x + free.width / 2;
  const cy = height * 0.54;
  const box = (dx: number, dy: number): Box => ({
    x: cx + dx * (size + gap) - size / 2,
    y: cy + dy * (size + gap) - size / 2,
    width: size,
    height: size,
  });
  return { up: box(0, -1), right: box(1, 0), down: box(0, 1), left: box(-1, 0) };
}

/** Espaço abaixo dos botões para as bolinhas do progresso e a barra de tempo. */
const BELOW_PADS = 64;

/**
 * Faixa horizontal dos botões: o lado livre dela nas telas deitadas; nas telas em pé (ela
 * embaixo, à direita) a largura toda, se a cruz e o progresso couberem acima dela.
 */
export function padSpan(
  width: number,
  height: number,
  her: Box,
  free: { x: number; width: number },
): { x: number; width: number } {
  if (height <= width) {
    return free;
  }
  const full = { x: 0, width };
  const down = padBoxes(full, height).down;
  return down.y + down.height + BELOW_PADS <= her.y ? full : free;
}

/** O botão sob o ponto (toque ou clique), com metade do vão entre eles de folga para o dedo. */
export function padAt(boxes: Record<Pad, Box>, x: number, y: number): Pad | null {
  for (const p of PADS) {
    const b = boxes[p];
    const slack = b.width * 0.07;
    if (x >= b.x - slack && x <= b.x + b.width + slack && y >= b.y - slack && y <= b.y + b.height + slack) {
      return p;
    }
  }
  return null;
}
