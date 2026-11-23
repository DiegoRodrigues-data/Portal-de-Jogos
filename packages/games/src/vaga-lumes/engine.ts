// Motor dos Vaga-lumes: na noite do Cerrado, vaga-lumes espalhados piscam numa ordem e a
// criança toca neles na mesma ordem. TypeScript puro (sem React nem desenho).
//
// Regras: cada vaga-lume fica num lugar da noite (sorteado no começo da partida, longe do
// Guará, do placar e da barra do portal) e todos têm a mesma cor: o que importa é onde
// ele está. A sequência começa com `startLength` piscadas e, a cada acerto, ganha mais
// uma no fim (a parte antiga não muda). Errar não tira nada: o vaga-lume certo pisca
// para mostrar e a mesma sequência se repete; dois erros seguidos encurtam a sequência.
// Ficar parado muito tempo só faz a sequência ser mostrada de novo. A partida tem
// `rounds` tentativas (acertando ou não) e termina sempre com festa.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { touchZones } from '../shared/screens';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
/** `lead`: pausa antes de mostrar; `show`: eles piscam; `input`: vez da criança; `feedback`: reação. */
export type Stage = 'lead' | 'show' | 'input' | 'feedback';
export type Dir = 'up' | 'down' | 'left' | 'right';

export const RULES = {
  /** Tentativas por partida. */
  rounds: 10,
  startLength: 2,
  maxLength: 9,
  /** Vaga-lumes na noite (para os menores, menos: ÷ `size`). */
  fireflies: 6,
  /** Raio de toque de cada um (× `size`). */
  radius: 46,
  /** Distância mínima entre dois, em raios, e da borda das áreas proibidas. */
  spacing: 3,
  margin: 12,
  /** Cada piscada na hora de mostrar (× `time`) e a fração dela acesa. */
  stepTime: 0.85,
  litRatio: 0.65,
  lead: 1.0,
  /** Segundos esperando cada toque (× `time`); passou disso, mostra de novo. */
  inputTime: 7,
  afterGood: 1.2,
  afterBad: 1.8,
  /** Quanto tempo o vaga-lume tocado fica aceso. */
  tapLit: 0.35,
  /** Erros seguidos no mesmo tamanho que encurtam a sequência. */
  shrinkAfter: 2,
  stepPoints: 10,
  /** Bônus da sequência completa: × o tamanho dela. */
  roundPoints: 10,
  /** Folga do toque além do raio. */
  aimSlack: 8,
  touchSlack: 18,
};

export type Firefly = { x: number; y: number; r: number; phase: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'show'; index: number }
  | { kind: 'tap'; index: number }
  | { kind: 'round'; length: number }
  | { kind: 'wrong'; expected: number; tapped: number }
  /** Ficou parado: a sequência vai ser mostrada de novo. */
  | { kind: 'again' }
  /** Sequência mais longa que já acertou nesta partida. */
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  stage: Stage;
  width: number;
  height: number;
  /** Onde não pode haver vaga-lume: o corpo do Guará, o placar e a barra do portal. */
  holes: Box[];
  fireflies: Firefly[];
  sequence: number[];
  /** O que está piscando (`show`) ou o próximo a tocar (`input`). */
  index: number;
  timer: number;
  /** Vaga-lume aceso agora e por quanto tempo; `hint` é o certo mostrado depois de um erro. */
  lit: { index: number; ttl: number; hint: boolean } | null;
  /** Vaga-lume com o foco do teclado. */
  focus: number;
  round: number;
  fails: number;
  score: number;
  /** Maior sequência acertada. */
  longest: number;
  wins: number;
  mistakes: number;
  time: number;
  /** Último resultado, para o desenho reagir no `feedback`. */
  last: 'good' | 'bad' | null;
  /** Ajuste pela idade (shared/age): menos vaga-lumes, maiores, piscando mais devagar. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** A barra do portal (em cima à direita), em coordenadas da arena que começa em `arenaX`. */
export function portalBar(width: number, height: number, arenaX: number, scale: number): Box {
  return touchZones(width, height, scale, { left: 0, right: 0, at: { x: arenaX, y: 0 } }).bar;
}

/** Onde o desenho mostra de quem é a vez (👀/👆) e o tamanho da sequência: no alto, no meio da faixa livre. */
export function statusBox(free: { x: number; width: number }): Box {
  return { x: free.x + free.width / 2 - 130, y: 0, width: 260, height: 90 };
}

export const countOf = (tuning: AgeTuning) => Math.round(RULES.fireflies / tuning.size);
export const radiusOf = (tuning: AgeTuning) => RULES.radius * tuning.size;
export const stepTimeOf = (g: Game) => RULES.stepTime * g.tuning.time;

const touches = (box: Box, x: number, y: number, r: number) =>
  x + r > box.x && x - r < box.x + box.width && y + r > box.y && y - r < box.y + box.height;

/**
 * Espalha os vaga-lumes pela noite: longe das bordas, das áreas proibidas e uns dos
 * outros. Se a tela é pequena, aperta o espaçamento até caber.
 */
export function scatter(
  width: number,
  height: number,
  holes: Box[],
  count: number,
  r: number,
  rng: () => number,
): Firefly[] {
  for (let spacing = RULES.spacing; spacing >= 2.1; spacing -= 0.15) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const out: Firefly[] = [];
      for (let tries = 0; tries < 400 && out.length < count; tries++) {
        const x = r + RULES.margin + rng() * (width - 2 * (r + RULES.margin));
        const y = r + RULES.margin + rng() * (height - 2 * (r + RULES.margin));
        if (holes.some((h) => touches(h, x, y, r + RULES.margin))) {
          continue;
        }
        if (out.every((f) => Math.hypot(f.x - x, f.y - y) >= spacing * r)) {
          out.push({ x, y, r, phase: rng() * Math.PI * 2 });
        }
      }
      if (out.length === count) {
        return out;
      }
    }
  }
  throw new Error('não cabem os vaga-lumes nesta tela');
}

export function createGame(
  width: number,
  height: number,
  holes: Box[],
  tuning: AgeTuning = NO_TUNING,
  rng: () => number = Math.random,
): Game {
  return {
    phase: 'start',
    stage: 'lead',
    width,
    height,
    holes,
    fireflies: scatter(width, height, holes, countOf(tuning), radiusOf(tuning), rng),
    sequence: [],
    index: 0,
    timer: 0,
    lit: null,
    focus: 0,
    round: 0,
    fails: 0,
    score: 0,
    longest: 0,
    wins: 0,
    mistakes: 0,
    time: 0,
    last: null,
    tuning,
    events: [],
  };
}

/** A tela mudou: os vaga-lumes são espalhados de novo (a sequência continua a mesma). */
export function resizeGame(
  g: Game,
  width: number,
  height: number,
  holes: Box[],
  rng: () => number = Math.random,
) {
  Object.assign(g, { width, height, holes });
  g.fireflies = scatter(width, height, holes, countOf(g.tuning), radiusOf(g.tuning), rng);
  if (g.phase === 'playing' || g.phase === 'paused') {
    // os lugares mudaram: mostra de novo
    g.stage = 'lead';
    g.timer = RULES.lead;
    g.index = 0;
    g.lit = null;
  }
}

/** Um vaga-lume diferente do anterior (o mesmo duas vezes seguidas confunde). */
function nextFirefly(g: Game, rng: () => number): number {
  const prev = g.sequence[g.sequence.length - 1];
  let i = Math.floor(rng() * g.fireflies.length);
  if (i === prev) {
    i = (i + 1 + Math.floor(rng() * (g.fireflies.length - 1))) % g.fireflies.length;
  }
  return i;
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  g.fireflies = scatter(g.width, g.height, g.holes, countOf(g.tuning), radiusOf(g.tuning), rng);
  Object.assign(g, {
    phase: 'playing',
    stage: 'lead',
    sequence: [],
    index: 0,
    timer: RULES.lead,
    lit: null,
    focus: 0,
    round: 0,
    fails: 0,
    score: 0,
    longest: 0,
    wins: 0,
    mistakes: 0,
    time: 0,
    last: null,
    events: [{ kind: 'start' }],
  });
  for (let i = 0; i < RULES.startLength; i++) {
    g.sequence.push(nextFirefly(g, rng));
  }
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** O vaga-lume sob o ponto (com a folga `slack`), ou -1. */
export function fireflyAt(g: Game, x: number, y: number, slack: number = RULES.aimSlack): number {
  let best = -1;
  let bestD = Infinity;
  g.fireflies.forEach((f, i) => {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d <= f.r + slack && d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/** Toque num vaga-lume (índice). Só vale na vez da criança. Devolve se estava certo. */
export function tap(g: Game, index: number): boolean | null {
  if (g.phase !== 'playing' || g.stage !== 'input' || index < 0 || index >= g.fireflies.length) {
    return null;
  }
  g.focus = index;
  const expected = g.sequence[g.index];
  if (index !== expected) {
    g.mistakes += 1;
    g.fails += 1;
    g.round += 1;
    g.last = 'bad';
    // o certo pisca para mostrar onde era
    g.lit = { index: expected, ttl: RULES.afterBad * 0.8, hint: true };
    g.events.push({ kind: 'wrong', expected, tapped: index });
    g.stage = 'feedback';
    g.timer = RULES.afterBad;
    return false;
  }
  g.lit = { index, ttl: RULES.tapLit, hint: false };
  g.score += RULES.stepPoints;
  g.events.push({ kind: 'tap', index });
  g.index += 1;
  g.timer = RULES.inputTime * g.tuning.time;
  if (g.index === g.sequence.length) {
    const length = g.sequence.length;
    g.score += RULES.roundPoints * length;
    g.wins += 1;
    g.fails = 0;
    g.round += 1;
    g.last = 'good';
    g.events.push({ kind: 'round', length });
    if (length > g.longest) {
      g.longest = length;
      g.events.push({ kind: 'levelUp', level: length });
    }
    g.stage = 'feedback';
    g.timer = RULES.afterGood;
  }
  return true;
}

/** Teclado: o foco vai para o vaga-lume mais perto na direção da seta. */
export function moveFocus(g: Game, dir: Dir) {
  const from = g.fireflies[g.focus];
  if (!from) {
    return;
  }
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  let best = -1;
  let bestScore = Infinity;
  g.fireflies.forEach((f, i) => {
    const vx = f.x - from.x;
    const vy = f.y - from.y;
    const along = vx * dx + vy * dy;
    if (i === g.focus || along <= 0) {
      return;
    }
    const across = Math.abs(vx * dy - vy * dx);
    const score = along + 2 * across;
    if (score < bestScore) {
      best = i;
      bestScore = score;
    }
  });
  if (best >= 0) {
    g.focus = best;
  }
}

function startShow(g: Game) {
  g.stage = 'show';
  g.index = 0;
  g.timer = 0;
}

function afterFeedback(g: Game, rng: () => number) {
  if (g.round >= RULES.rounds) {
    g.phase = 'over';
    g.lit = null;
    g.events.push({ kind: 'over' });
    return;
  }
  if (g.last === 'good') {
    if (g.sequence.length < RULES.maxLength) {
      g.sequence.push(nextFirefly(g, rng));
    }
  } else if (g.fails >= RULES.shrinkAfter && g.sequence.length > RULES.startLength) {
    g.sequence.pop();
    g.fails = 0;
  }
  g.stage = 'lead';
  g.timer = RULES.lead;
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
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
  switch (g.stage) {
    case 'lead':
      g.timer -= dt;
      if (g.timer <= 0) {
        startShow(g);
      }
      break;
    case 'show': {
      g.timer -= dt;
      if (g.timer > 0) {
        break;
      }
      if (g.index >= g.sequence.length) {
        g.stage = 'input';
        g.index = 0;
        g.timer = RULES.inputTime * g.tuning.time;
        break;
      }
      const s = stepTimeOf(g);
      const index = g.sequence[g.index];
      g.lit = { index, ttl: s * RULES.litRatio, hint: false };
      g.events.push({ kind: 'show', index });
      g.index += 1;
      g.timer = s;
      break;
    }
    case 'input':
      g.timer -= dt;
      if (g.timer <= 0) {
        // parado demais: mostra de novo, sem contar como erro
        g.events.push({ kind: 'again' });
        g.stage = 'lead';
        g.timer = RULES.lead;
      }
      break;
    case 'feedback':
      g.timer -= dt;
      if (g.timer <= 0) {
        afterFeedback(g, rng);
      }
      break;
  }
}
