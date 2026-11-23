// Motor da Memória: pares de cartas com as expressões da personagem. TypeScript puro,
// testado com node --test; as imagens e o desenho ficam em index.tsx e render.ts.
//
// Regras: quatro níveis, com cada vez mais pares. Vire duas cartas: iguais ficam na
// mesa, diferentes voltam depois de `mismatchTime`. Não há derrota, é uma partida calma:
// o resultado é o tempo total, e pares seguidos dão pontos a mais.
import type { Expression } from '../core/mascot';
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** As expressões das cartas, escolhidas por serem bem diferentes umas das outras. */
export const FACES: Expression[] = [
  'joy',
  'surprise',
  'sleep',
  'wink',
  'sad',
  'laugh',
  'shy',
  'yawn',
  'hungry',
  'sick',
  'celebrate',
  'clock',
];

export const RULES = {
  /** Pares em cada nível. */
  levels: [6, 8, 10, 12],
  flipTime: 0.22,
  mismatchTime: 0.9,
  /** Pausa antes da mesa seguinte. */
  nextLevelTime: 1.4,
  pairPoints: 100,
  streakBonus: 50,
  /** Pares seguidos para contar como combo. */
  comboAt: 3,
  cardAspect: 0.84,
  gap: 12,
  /** Altura reservada para o placar, no alto do espaço livre. */
  hudHeight: 140,
  margin: 28,
};

export type Card = {
  /** Índice em FACES. */
  face: number;
  state: 'down' | 'up' | 'matched';
  /** 0 = de costas, 1 = de frente (animado). */
  flip: number;
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'flip' }
  | { kind: 'pair'; streak: number }
  | { kind: 'miss' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'win' };

export type Game = {
  phase: Phase;
  level: number;
  cards: Card[];
  cols: number;
  rows: number;
  cursor: number;
  /** Cartas viradas agora (no máximo duas). */
  open: number[];
  /** Tempo até as cartas erradas voltarem. */
  mismatch: number;
  /** Tempo até a mesa seguinte. */
  nextLevel: number;
  moves: number;
  misses: number;
  streak: number;
  score: number;
  time: number;
  /** Colunas e linhas seguem a forma do espaço livre. */
  area: Box;
  /** Ajuste pela idade de quem joga (shared/age): os menores veem o par errado por mais tempo. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** Espaço das cartas: o lado livre dela, abaixo do placar. */
export function cardArea(free: { x: number; width: number }, height: number): Box {
  return {
    x: free.x + RULES.margin,
    y: RULES.hudHeight,
    width: Math.max(0, free.width - RULES.margin * 2),
    height: Math.max(0, height - RULES.hudHeight - RULES.margin),
  };
}

/**
 * Melhor espaço para as cartas: o lado livre do mascote (telas deitadas) ou a faixa
 * acima dele na largura toda (telas em pé, em que o mascote fica embaixo), o que deixar
 * as cartas do maior nível maiores.
 */
export function bestCardArea(
  width: number,
  height: number,
  her: Box,
  free: { x: number; width: number },
): Box {
  const side = cardArea(free, height);
  const top: Box = {
    x: RULES.margin,
    y: RULES.hudHeight,
    width: Math.max(0, width - RULES.margin * 2),
    height: Math.max(0, her.y - RULES.hudHeight - RULES.margin),
  };
  const n = RULES.levels[RULES.levels.length - 1] * 2;
  return gridFor(n, top).cardW > gridFor(n, side).cardW ? top : side;
}

/** Quantas colunas e linhas deixam as cartas maiores nesse espaço. */
export function gridFor(
  count: number,
  area: Box,
): { cols: number; rows: number; cardW: number; cardH: number } {
  let best = { cols: count, rows: 1, cardW: 0, cardH: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const cellW = (area.width - (cols - 1) * RULES.gap) / cols;
    const cellH = (area.height - (rows - 1) * RULES.gap) / rows;
    const cardH = Math.min(cellH, cellW / RULES.cardAspect);
    const cardW = cardH * RULES.cardAspect;
    if (cardW > best.cardW) {
      best = { cols, rows, cardW, cardH };
    }
  }
  return best;
}

/** Caixa de cada carta, centrada no espaço (coordenadas da arena). */
export function cardBox(g: Game, index: number): Box {
  const { cols, rows, cardW, cardH } = gridFor(g.cards.length, g.area);
  const totalW = cols * cardW + (cols - 1) * RULES.gap;
  const totalH = rows * cardH + (rows - 1) * RULES.gap;
  const x0 = g.area.x + (g.area.width - totalW) / 2;
  const y0 = g.area.y + (g.area.height - totalH) / 2;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: x0 + col * (cardW + RULES.gap),
    y: y0 + row * (cardH + RULES.gap),
    width: cardW,
    height: cardH,
  };
}

export function cardAt(g: Game, x: number, y: number): number {
  return g.cards.findIndex((_, i) => {
    const b = cardBox(g, i);
    return x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;
  });
}

function deal(g: Game, rng: () => number) {
  const pairs = RULES.levels[g.level - 1];
  // sorteia quais expressões entram e embaralha (Fisher-Yates)
  const faces = FACES.map((_, i) => i);
  for (let i = faces.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  const deck = faces.slice(0, pairs).flatMap((f) => [f, f]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  g.cards = deck.map((face) => ({ face, state: 'down', flip: 0 }));
  const grid = gridFor(deck.length, g.area);
  g.cols = grid.cols;
  g.rows = grid.rows;
  g.cursor = 0;
  g.open = [];
  g.mismatch = 0;
  g.nextLevel = 0;
}

/** Tempo com as duas cartas erradas de frente; `tuning.time` o alonga para os menores. */
export const mismatchTimeFor = (tuning: AgeTuning = NO_TUNING) => RULES.mismatchTime * tuning.time;

export function createGame(area: Box, tuning: AgeTuning = NO_TUNING): Game {
  const g: Game = {
    phase: 'start',
    level: 1,
    cards: [],
    cols: 1,
    rows: 1,
    cursor: 0,
    open: [],
    mismatch: 0,
    nextLevel: 0,
    moves: 0,
    misses: 0,
    streak: 0,
    score: 0,
    time: 0,
    area,
    tuning,
    events: [],
  };
  deal(g, () => 0.5);
  return g;
}

/** A janela cresce depois de o jogo montar: as cartas seguem o espaço novo. */
export function resizeGame(g: Game, area: Box) {
  g.area = area;
  const grid = gridFor(g.cards.length, area);
  g.cols = grid.cols;
  g.rows = grid.rows;
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    level: 1,
    moves: 0,
    misses: 0,
    streak: 0,
    score: 0,
    time: 0,
    events: [{ kind: 'start' }],
  });
  deal(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Move o cursor pela grade; para na borda. */
export function moveCursor(g: Game, dx: number, dy: number) {
  if (g.phase !== 'playing') {
    return;
  }
  const col = g.cursor % g.cols;
  const row = Math.floor(g.cursor / g.cols);
  const nextCol = Math.max(0, Math.min(g.cols - 1, col + dx));
  const nextRow = Math.max(0, Math.min(g.rows - 1, row + dy));
  const next = nextRow * g.cols + nextCol;
  if (next < g.cards.length) {
    g.cursor = next;
  }
}

/** Vira uma carta. Não faz nada com duas já abertas, nem com uma carta já de frente. */
export function flip(g: Game, index: number) {
  const card = g.cards[index];
  if (g.phase !== 'playing' || !card || card.state !== 'down' || g.open.length >= 2 || g.nextLevel > 0) {
    return;
  }
  card.state = 'up';
  g.open.push(index);
  g.events.push({ kind: 'flip' });
  if (g.open.length < 2) {
    return;
  }
  g.moves += 1;
  const [a, b] = g.open.map((i) => g.cards[i]);
  if (a.face !== b.face) {
    g.misses += 1;
    g.streak = 0;
    g.mismatch = mismatchTimeFor(g.tuning);
    g.events.push({ kind: 'miss' });
    return;
  }
  a.state = 'matched';
  b.state = 'matched';
  g.open = [];
  g.score += RULES.pairPoints + g.streak * RULES.streakBonus;
  g.streak += 1;
  g.events.push({ kind: 'pair', streak: g.streak });
  if (g.cards.every((c) => c.state === 'matched')) {
    g.nextLevel = RULES.nextLevelTime;
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  for (const c of g.cards) {
    const want = c.state === 'down' ? 0 : 1;
    const d = dt / RULES.flipTime;
    c.flip = want > c.flip ? Math.min(want, c.flip + d) : Math.max(want, c.flip - d);
  }
  if (g.mismatch > 0) {
    g.mismatch -= dt;
    if (g.mismatch <= 0) {
      for (const i of g.open) {
        g.cards[i].state = 'down';
      }
      g.open = [];
    }
  }
  if (g.nextLevel > 0) {
    g.nextLevel -= dt;
    if (g.nextLevel <= 0) {
      if (g.level >= RULES.levels.length) {
        g.phase = 'over';
        g.events.push({ kind: 'win' });
      } else {
        g.level += 1;
        deal(g, rng);
        g.events.push({ kind: 'levelUp', level: g.level });
      }
    }
  }
}
