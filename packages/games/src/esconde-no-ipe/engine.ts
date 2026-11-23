// Motor do Esconde no Ipê: bichos se escondem entre as flores de um ipê; as flores se
// fecham, um bicho sai sem ninguém ver, e a criança diz quem saiu. TypeScript puro (sem
// React nem desenho).
//
// Regras: em cada rodada, alguns bichos (todos diferentes) aparecem em lugares da copa
// (`look`); as flores incham e cobrem tudo (`hide`) e, por trás delas, um bicho vai
// embora; as flores abrem (`answer`) e embaixo aparecem figuras para escolher: o que saiu
// e outros (primeiro os que ainda estão lá, que é onde mora a confusão). Acertar pontua
// pelo número de bichos; errar não tira nada: o que saiu volta ao lugar para mostrar.
// Dois acertos seguidos põem mais um bicho na árvore; dois erros seguidos tiram um. A
// partida tem `rounds` rodadas e termina sempre com festa.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { touchZones } from '../shared/screens';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Stage = 'look' | 'hide' | 'answer' | 'feedback';
export type Point = { x: number; y: number };

/** Quantos bichos diferentes existem (o desenho escolhe a figura pelo índice). */
export const ANIMALS = 10;

export const RULES = {
  rounds: 10,
  /** Bichos na primeira rodada (os menores começam com um a menos) e o máximo. */
  startAnimals: 3,
  minAnimals: 2,
  maxAnimals: 7,
  /** Lugares na copa: sempre sobram vazios. */
  spots: 9,
  /** Segundos olhando (× `time`): a base mais um tanto por bicho. */
  look: 2.2,
  lookPerAnimal: 0.5,
  /** Flores fechadas. */
  hide: 1.4,
  afterGood: 1.6,
  afterBad: 2.4,
  /** Figuras para escolher. */
  choices: 3,
  /** Raio de cada lugar da copa e lado das figuras de escolha (× `size`). */
  spotRadius: 40,
  choiceSize: 104,
  /** Menor lado que a figura de escolha pode ter quando a tela é estreita. */
  minChoice: 84,
  gap: 18,
  margin: 14,
  /** Acertos (ou erros) seguidos que mudam o número de bichos. */
  streak: 2,
  pointsPerAnimal: 10,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'look'; animals: number }
  | { kind: 'hide' }
  | { kind: 'reveal' }
  | { kind: 'right'; animal: number }
  | { kind: 'wrong'; animal: number; chosen: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Scene = {
  /** Lugares da copa, a copa e o tronco (para o desenho). */
  spots: Point[];
  spotRadius: number;
  crown: Box;
  trunk: { x: number; top: number; bottom: number };
  /** Onde ficam as figuras de escolha. */
  choices: Box[];
};

export type Game = {
  phase: Phase;
  stage: Stage;
  width: number;
  height: number;
  /** O corpo do Guará, o placar e a barra do portal: nada fica embaixo deles. */
  her: Box;
  holes: Box[];
  scene: Scene;
  /** Bichos na rodada: figura e lugar (índice em `scene.spots`). */
  animals: { animal: number; spot: number }[];
  /** O que saiu (posição em `animals`). */
  gone: number;
  /** Figuras oferecidas (índices de bicho). */
  options: number[];
  /** A figura escolhida e se estava certa. */
  chosen: number | null;
  last: 'good' | 'bad' | null;
  focus: number;
  count: number;
  timer: number;
  round: number;
  goodStreak: number;
  badStreak: number;
  score: number;
  right: number;
  wrong: number;
  most: number;
  time: number;
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** A barra do portal (em cima à direita), em coordenadas da arena que começa em `arenaX`. */
export function portalBar(width: number, height: number, arenaX: number, scale: number): Box {
  return touchZones(width, height, scale, { left: 0, right: 0, at: { x: arenaX, y: 0 } }).bar;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Uma fileira de `n` figuras de lado `size` centrada no vão [x0, x1], na altura `y`. */
function row(n: number, size: number, x0: number, x1: number, y: number): Box[] | null {
  const need = n * size + (n - 1) * RULES.gap;
  if (x1 - x0 < need) {
    return null;
  }
  const left = (x0 + x1) / 2 - need / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: left + i * (size + RULES.gap),
    y,
    width: size,
    height: size,
  }));
}

/**
 * Monta a cena: as figuras de escolha embaixo, no lado livre do Guará (ou, se não
 * couberem, por cima dele, na largura toda), e a copa do ipê no que sobra em cima, com os
 * lugares numa grade que foge do placar e da barra.
 */
export function buildScene(width: number, height: number, her: Box, holes: Box[], tuning: AgeTuning): Scene {
  const m = RULES.margin;
  const herRight = her.x + her.width / 2 > width / 2;
  const free = herRight ? { x0: m, x1: her.x - m } : { x0: her.x + her.width + m, x1: width - m };
  let choices: Box[] | null = null;
  for (let size = RULES.choiceSize * tuning.size; size >= RULES.minChoice && !choices; size -= 4) {
    choices = row(RULES.choices, size, free.x0, free.x1, height - size - m);
  }
  if (!choices) {
    // tela estreita (em pé): a fileira passa por cima do Guará
    let size = RULES.choiceSize * tuning.size;
    while (!row(RULES.choices, size, m, width - m, 0) && size > 40) {
      size -= 4;
    }
    choices = row(RULES.choices, size, m, width - m, her.y - size - m)!;
  }
  const choiceTop = Math.min(...choices.map((c) => c.y));
  const top = Math.max(m, ...holes.filter((h) => h.y <= 0).map((h) => Math.min(h.y + h.height, 120) + m));
  const crownBottom = choiceTop - Math.max(50, (choiceTop - top) * 0.18);
  // a copa só no lado livre, salvo se a fileira de escolha já passou por cima do Guará
  const span = choiceTop < her.y ? { x0: m, x1: width - m } : free;
  const crown = { x: span.x0, y: top, width: span.x1 - span.x0, height: Math.max(0, crownBottom - top) };

  let r = RULES.spotRadius * tuning.size;
  let spots: Point[] = [];
  for (; r >= 26; r -= 2) {
    spots = [];
    const pitch = 2 * r + RULES.gap;
    const cols = Math.floor((crown.width - 2 * m + RULES.gap) / pitch);
    const rows = Math.floor((crown.height + RULES.gap) / pitch);
    for (let j = 0; j < rows; j++) {
      // fileiras desencontradas (uma a menos nas ímpares), como flores num galho
      const n = j % 2 === 1 ? cols - 1 : cols;
      const x0 = crown.x + (crown.width - (n - 1) * pitch) / 2;
      for (let i = 0; i < n; i++) {
        const p = { x: x0 + i * pitch, y: crown.y + r + j * pitch };
        const box = { x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r };
        if (![her, ...holes].some((h) => overlaps(box, h)) && box.x >= 0 && box.x + box.width <= width) {
          spots.push(p);
        }
      }
    }
    if (spots.length >= RULES.spots) {
      break;
    }
  }
  // os mais perto do centro da copa: a árvore fica redonda
  const cx = crown.x + crown.width / 2;
  const cy = crown.y + crown.height / 2;
  spots.sort((a, b) => Math.hypot(a.x - cx, (a.y - cy) * 1.4) - Math.hypot(b.x - cx, (b.y - cy) * 1.4));
  spots = spots.slice(0, RULES.spots);
  return { spots, spotRadius: r, crown, trunk: { x: cx, top: cy, bottom: choiceTop - m }, choices };
}

/** Bichos da primeira rodada para quem está jogando: os menores começam com menos. */
export const firstCount = (tuning: AgeTuning) =>
  tuning.size > 1.15 ? RULES.startAnimals - 1 : RULES.startAnimals;

export function createGame(
  width: number,
  height: number,
  her: Box,
  holes: Box[],
  tuning: AgeTuning = NO_TUNING,
): Game {
  return {
    phase: 'start',
    stage: 'look',
    width,
    height,
    her,
    holes,
    scene: buildScene(width, height, her, holes, tuning),
    animals: [],
    gone: -1,
    options: [],
    chosen: null,
    last: null,
    focus: 0,
    count: firstCount(tuning),
    timer: 0,
    round: 0,
    goodStreak: 0,
    badStreak: 0,
    score: 0,
    right: 0,
    wrong: 0,
    most: 0,
    time: 0,
    tuning,
    events: [],
  };
}

/** A tela mudou: a cena é montada de novo e a rodada recomeça com outros lugares. */
export function resizeGame(g: Game, width: number, height: number, her: Box, holes: Box[]) {
  Object.assign(g, { width, height, her, holes });
  g.scene = buildScene(width, height, her, holes, g.tuning);
  if (g.phase === 'playing' || g.phase === 'paused') {
    g.animals.forEach((a, i) => (a.spot = i % g.scene.spots.length));
  }
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const lookTime = (g: Game) => (RULES.look + RULES.lookPerAnimal * g.count) * g.tuning.time;

function newRound(g: Game, rng: () => number) {
  const kinds = shuffle(
    Array.from({ length: ANIMALS }, (_, i) => i),
    rng,
  ).slice(0, g.count);
  const spots = shuffle(
    g.scene.spots.map((_, i) => i),
    rng,
  ).slice(0, g.count);
  g.animals = kinds.map((animal, i) => ({ animal, spot: spots[i] }));
  g.gone = Math.floor(rng() * g.count);
  const missing = g.animals[g.gone].animal;
  const present = shuffle(
    g.animals.filter((_, i) => i !== g.gone).map((a) => a.animal),
    rng,
  );
  const unseen = shuffle(
    Array.from({ length: ANIMALS }, (_, i) => i).filter((i) => !kinds.includes(i)),
    rng,
  );
  g.options = shuffle([missing, ...[...present, ...unseen].slice(0, RULES.choices - 1)], rng);
  g.chosen = null;
  g.last = null;
  g.focus = 0;
  g.stage = 'look';
  g.timer = lookTime(g);
  g.most = Math.max(g.most, g.count);
  g.events.push({ kind: 'look', animals: g.count });
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  g.scene = buildScene(g.width, g.height, g.her, g.holes, g.tuning);
  Object.assign(g, {
    phase: 'playing',
    count: firstCount(g.tuning),
    round: 0,
    goodStreak: 0,
    badStreak: 0,
    score: 0,
    right: 0,
    wrong: 0,
    most: 0,
    time: 0,
    events: [{ kind: 'start' }],
  });
  newRound(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** A figura de escolha sob o ponto, ou -1. */
export function choiceAt(g: Game, x: number, y: number, slack = 8): number {
  return g.scene.choices.findIndex(
    (c) => x >= c.x - slack && x <= c.x + c.width + slack && y >= c.y - slack && y <= c.y + c.height + slack,
  );
}

/** Escolhe a figura `index` (posição em `options`). Só vale depois que as flores abrem. */
export function answer(g: Game, index: number): boolean | null {
  if (g.phase !== 'playing' || g.stage !== 'answer' || index < 0 || index >= g.options.length) {
    return null;
  }
  const missing = g.animals[g.gone].animal;
  const chosen = g.options[index];
  g.chosen = index;
  g.focus = index;
  g.round += 1;
  if (chosen === missing) {
    g.last = 'good';
    g.right += 1;
    g.score += RULES.pointsPerAnimal * g.count;
    g.goodStreak += 1;
    g.badStreak = 0;
    g.events.push({ kind: 'right', animal: missing });
    g.stage = 'feedback';
    g.timer = RULES.afterGood;
    return true;
  }
  g.last = 'bad';
  g.wrong += 1;
  g.badStreak += 1;
  g.goodStreak = 0;
  g.events.push({ kind: 'wrong', animal: missing, chosen });
  g.stage = 'feedback';
  g.timer = RULES.afterBad;
  return false;
}

/** Teclado: ←/→ passam pelas figuras. */
export function moveFocus(g: Game, delta: number) {
  const n = g.options.length;
  g.focus = (((g.focus + delta) % n) + n) % n;
}

function afterFeedback(g: Game, rng: () => number) {
  if (g.round >= RULES.rounds) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
    return;
  }
  const max = Math.min(RULES.maxAnimals, g.scene.spots.length - 1);
  if (g.goodStreak >= RULES.streak && g.count < max) {
    g.count += 1;
    g.goodStreak = 0;
    if (g.count > g.most) {
      g.events.push({ kind: 'levelUp', level: g.count });
    }
  } else if (g.badStreak >= RULES.streak && g.count > RULES.minAnimals) {
    g.count -= 1;
    g.badStreak = 0;
  }
  newRound(g, rng);
}

/** O bicho `i` (posição em `animals`) está à vista? O que saiu some depois que as flores fecham. */
export function visible(g: Game, i: number): boolean {
  if (g.stage === 'hide') {
    return false;
  }
  if (i !== g.gone) {
    return true;
  }
  // volta ao lugar no fim da rodada, para mostrar quem era
  return g.stage === 'look' || g.stage === 'feedback';
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  g.timer -= dt;
  if (g.timer > 0) {
    return;
  }
  switch (g.stage) {
    case 'look':
      g.stage = 'hide';
      g.timer = RULES.hide;
      g.events.push({ kind: 'hide' });
      break;
    case 'hide':
      g.stage = 'answer';
      g.timer = Infinity; // espera a resposta, sem pressa
      g.events.push({ kind: 'reveal' });
      break;
    case 'feedback':
      afterFeedback(g, rng);
      break;
  }
}
