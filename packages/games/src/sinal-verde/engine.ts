// Motor do Sinal Verde: figuras aparecem uma de cada vez e só vale tocar quando a cor E
// a forma combinam com a regra que o Guará mostra na placa. De tempos em tempos a regra
// muda (com um aviso bem claro e uma pausa sem figuras). TypeScript puro: o estado é
// mutado no lugar a cada passo e a aleatoriedade chega por `rng`.
//
// É um jogo de "vai / não vai": tocar na figura certa é acerto; tocar na errada é
// "tocou quando não devia" (falso alarme, impulso); deixar a certa passar é "não tocou
// quando devia" (omissão, distração); deixar a errada passar é a espera certa. Os
// erros dos dois tipos são contados separados. Cada regra é um bloco de `perRule`
// figuras, com `targets` certas e distratoras que repetem só a cor ou só a forma (e,
// depois da troca, a figura da regra antiga). A partida tem `rules` blocos, cada um um
// pouco mais rápido; a métrica é a pontuação.
//
// Tela: a placa com a regra fica acima do Guará; as figuras aparecem no palco, o lado
// livre da tela, longe do placar, da barra do portal e da placa (`boardLayout`).
import { type AgeTuning, NO_TUNING } from '../shared/age';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export const SHAPES = ['circulo', 'quadrado', 'triangulo', 'estrela'] as const;
export const COLORS = ['verde', 'vermelho', 'azul', 'amarelo'] as const;
export type Shape = (typeof SHAPES)[number];
export type Color = (typeof COLORS)[number];

export type Rule = { color: Color; shape: Shape };
export type Look = Rule & { target: boolean };

/** hit: tocou a certa; falseAlarm: tocou a errada; omission: deixou a certa passar; reject: esperou a errada. */
export type Answer = 'hit' | 'falseAlarm' | 'omission' | 'reject';

export type Figure = Look & {
  /** Centro e lado (px da arena). */
  x: number;
  y: number;
  size: number;
  /** Segundos desde que apareceu. */
  age: number;
  /** Quanto tempo fica esperando o toque. */
  window: number;
  answer: Answer | null;
  /** Quando sai (age), depois de respondida. */
  leave: number;
  reactionMs: number | null;
  points: number;
};

/** announce: aviso de regra nova (sem figuras); show: figura na tela; gap: intervalo. */
export type Stage = 'announce' | 'show' | 'gap';

export type Box = { x: number; y: number; width: number; height: number };

/** Onde fica cada coisa (px da arena). */
export type Board = {
  /** A placa com a regra, acima do Guará. */
  card: Box;
  /** Onde as figuras aparecem. */
  stage: Box;
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'rule'; index: number; rule: Rule }
  | { kind: 'show'; target: boolean }
  | { kind: 'hit'; points: number; reactionMs: number }
  | { kind: 'falseAlarm' }
  | { kind: 'omission' }
  | { kind: 'reject' }
  | { kind: 'streak'; count: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  stage: Stage;
  /** Segundos que faltam no aviso ou no intervalo. */
  stageLeft: number;
  rule: Rule;
  /** Regra anterior (o aviso mostra a troca). */
  prevRule: Rule | null;
  /** Bloco atual (1..RULES.rules): é o nível. */
  level: number;
  /** Figuras que faltam neste bloco. */
  queue: Look[];
  figure: Figure | null;
  score: number;
  streak: number;
  bestStreak: number;
  hits: number;
  falseAlarms: number;
  omissions: number;
  rejects: number;
  reactionSum: number;
  shown: number;
  time: number;
  board: Board;
  /** Ajuste pela idade: mais tempo para ver e responder (× time), figuras maiores (× size). */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const RULES = {
  /** Blocos (regras) por partida. */
  rules: 5,
  /** Figuras por bloco, e quantas delas são as certas. */
  perRule: 12,
  targets: 5,
  /** Quanto tempo a figura espera o toque, por bloco (s). */
  window: [1.9, 1.7, 1.5, 1.35, 1.2],
  /** Intervalo entre figuras (s). */
  gap: 0.55,
  /** A figura respondida fica mais isto na tela, com o sinal de certo ou errado (s). */
  feedback: 0.5,
  /** A espera certa sai logo (s). */
  rejectLeave: 0.15,
  /** Aviso de regra nova, sem figuras (s); o primeiro é um pouco mais curto. */
  announce: 2.6,
  firstAnnounce: 2.2,
  /** Pontos: acerto (+ até `fast` pela rapidez), espera certa e bônus a cada `streakEvery` certas seguidas. */
  points: { hit: 50, fast: 50, reject: 10, streakEvery: 5, streakBonus: 30 },
  /** Lado da figura (px) e quanto ela pode sair do meio do palco (fração da folga). */
  figure: 130,
  jitter: 0.7,
  /** Placa: tamanho e distância do Guará e das bordas. */
  card: { width: 250, height: 150, gap: 12, margin: 10 },
  /** O primeiro bloco começa pela regra da casa: círculo verde (o "sinal verde"). */
  first: { color: 'verde', shape: 'circulo' } as Rule,
} as const;

export const sameRule = (a: Rule, b: Rule) => a.color === b.color && a.shape === b.shape;
export const matches = (look: Rule, rule: Rule) => sameRule(look, rule);

function pick<T>(items: readonly T[], rng: () => number, not?: T): T {
  const options = not === undefined ? items : items.filter((i) => i !== not);
  return options[Math.min(options.length - 1, Math.floor(rng() * options.length))];
}

/** Regra nova, diferente da atual: às vezes muda só a cor, às vezes só a forma, às vezes as duas. */
export function nextRule(rule: Rule, rng: () => number): Rule {
  const r = rng();
  if (r < 0.35) {
    return { color: pick(COLORS, rng, rule.color), shape: rule.shape };
  }
  if (r < 0.7) {
    return { color: rule.color, shape: pick(SHAPES, rng, rule.shape) };
  }
  return { color: pick(COLORS, rng, rule.color), shape: pick(SHAPES, rng, rule.shape) };
}

/**
 * As figuras de um bloco, embaralhadas: `targets` certas e as distratoras, que repetem
 * só a cor ou só a forma da regra (as difíceis) e, depois de uma troca, a figura da
 * regra antiga. O primeiro bloco começa por uma certa (para mostrar como é).
 */
export function makeBlock(rule: Rule, prev: Rule | null, rng: () => number): Look[] {
  const looks: Look[] = [];
  for (let i = 0; i < RULES.targets; i++) {
    looks.push({ ...rule, target: true });
  }
  const distractors = RULES.perRule - RULES.targets;
  if (prev && !sameRule(prev, rule)) {
    looks.push({ ...prev, target: false });
  }
  const kinds = ['color', 'shape', 'color', 'shape', 'none', 'color', 'shape'] as const;
  for (let k = 0; looks.length < RULES.targets + distractors; k++) {
    const kind = kinds[k % kinds.length];
    if (kind === 'color') {
      looks.push({ color: rule.color, shape: pick(SHAPES, rng, rule.shape), target: false });
    } else if (kind === 'shape') {
      looks.push({ color: pick(COLORS, rng, rule.color), shape: rule.shape, target: false });
    } else {
      looks.push({
        color: pick(COLORS, rng, rule.color),
        shape: pick(SHAPES, rng, rule.shape),
        target: false,
      });
    }
  }
  // embaralha (Fisher–Yates)
  for (let i = looks.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [looks[i], looks[j]] = [looks[j], looks[i]];
  }
  if (!prev) {
    const first = looks.findIndex((l) => l.target);
    [looks[0], looks[first]] = [looks[first], looks[0]];
  }
  return looks;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/**
 * Placa e palco na arena `width`×`height`. `her` é o Guará, `hud` o placar e `bar` a
 * barra do portal (em cima à direita), todos em px da arena.
 */
export function boardLayout(width: number, height: number, her: Box, hud: Box, bar: Box): Board {
  const c = RULES.card;
  const m = c.margin;
  const cardW = Math.min(c.width, width - 2 * m);
  // a placa acima do Guará, sem passar da barra nem das bordas
  let card: Box = {
    x: Math.max(m, Math.min(width - cardW - m, her.x + her.width / 2 - cardW / 2)),
    y: Math.max(bar.y + bar.height + m, her.y - c.height - c.gap),
    width: cardW,
    height: c.height,
  };
  if (overlaps(card, her)) {
    // o Guará está alto demais: a placa vai para o lado livre, embaixo do placar
    const herRight = her.x + her.width / 2 > width / 2;
    card = { ...card, x: herRight ? m : width - cardW - m, y: hud.y + hud.height + m };
  }
  // palco: o lado livre do Guará, abaixo do placar
  const herRight = her.x + her.width / 2 > width / 2;
  const left = herRight ? m : her.x + her.width + m;
  const right = herRight ? her.x - m : width - m;
  let stage: Box = {
    x: left,
    y: hud.y + hud.height + m,
    width: right - left,
    height: height - hud.y - hud.height - 2 * m,
  };
  if (overlaps(stage, card)) {
    // corta embaixo (placa no meio) ou do lado, o que deixar o palco maior
    const below = { ...stage, height: card.y - m - stage.y };
    const beside = herRight
      ? { ...stage, width: card.x - m - stage.x }
      : { ...stage, x: card.x + card.width + m, width: stage.x + stage.width - card.x - card.width - m };
    const fit = (b: Box) => Math.min(b.width, b.height);
    stage = fit(below) >= fit(beside) ? below : beside;
  }
  return { card, stage };
}

export function createGame(board: Board, tuning: AgeTuning = NO_TUNING): Game {
  return {
    phase: 'start',
    stage: 'announce',
    stageLeft: 0,
    rule: { ...RULES.first },
    prevRule: null,
    level: 1,
    queue: [],
    figure: null,
    score: 0,
    streak: 0,
    bestStreak: 0,
    hits: 0,
    falseAlarms: 0,
    omissions: 0,
    rejects: 0,
    reactionSum: 0,
    shown: 0,
    time: 0,
    board,
    tuning,
    events: [],
  };
}

/** A arena mudou de tamanho ou o Guará mudou de lugar. */
export function resizeGame(g: Game, board: Board) {
  g.board = board;
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  g.phase = 'playing';
  g.rule = { ...RULES.first };
  g.prevRule = null;
  g.level = 1;
  g.queue = makeBlock(g.rule, null, rng);
  g.figure = null;
  g.score = 0;
  g.streak = 0;
  g.bestStreak = 0;
  g.hits = 0;
  g.falseAlarms = 0;
  g.omissions = 0;
  g.rejects = 0;
  g.reactionSum = 0;
  g.shown = 0;
  g.time = 0;
  g.stage = 'announce';
  g.stageLeft = RULES.firstAnnounce * g.tuning.time;
  g.events = [{ kind: 'start' }, { kind: 'rule', index: 1, rule: g.rule }];
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Lado da figura para a idade. */
export function figureSize(tuning: AgeTuning = NO_TUNING): number {
  return RULES.figure * tuning.size;
}

/** Quanto tempo a figura espera o toque no bloco `level`, para a idade. */
export function windowFor(level: number, tuning: AgeTuning = NO_TUNING): number {
  const w = RULES.window;
  return w[Math.min(w.length - 1, Math.max(0, level - 1))] * tuning.time;
}

/** Tempo médio de reação nos acertos (ms), 0 sem acertos. */
export function meanReaction(g: Game): number {
  return g.hits > 0 ? Math.round(g.reactionSum / g.hits) : 0;
}

/** Respostas certas (acertos e esperas) sobre todas as figuras respondidas, em %. */
export function accuracy(g: Game): number {
  const total = g.hits + g.rejects + g.falseAlarms + g.omissions;
  return total > 0 ? Math.round((100 * (g.hits + g.rejects)) / total) : 0;
}

function showNext(g: Game, rng: () => number) {
  const look = g.queue.shift()!;
  const s = g.board.stage;
  const size = Math.min(figureSize(g.tuning), s.width * 0.9, s.height * 0.9);
  const room = (d: number) => Math.max(0, d - size) / 2;
  g.figure = {
    ...look,
    x: s.x + s.width / 2 + (rng() * 2 - 1) * room(s.width) * RULES.jitter,
    y: s.y + s.height / 2 + (rng() * 2 - 1) * room(s.height) * RULES.jitter,
    size,
    age: 0,
    window: windowFor(g.level, g.tuning),
    answer: null,
    leave: Infinity,
    reactionMs: null,
    points: 0,
  };
  g.shown += 1;
  g.stage = 'show';
  g.events.push({ kind: 'show', target: look.target });
}

function good(g: Game) {
  g.streak += 1;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  if (g.streak % RULES.points.streakEvery === 0) {
    g.score += RULES.points.streakBonus;
    g.events.push({ kind: 'streak', count: g.streak });
  }
}

function resolve(g: Game, f: Figure, answer: Answer) {
  f.answer = answer;
  switch (answer) {
    case 'hit': {
      const reaction = f.age;
      const fast = Math.round(RULES.points.fast * Math.max(0, 1 - reaction / f.window));
      f.points = RULES.points.hit + fast;
      f.reactionMs = Math.round(reaction * 1000);
      g.score += f.points;
      g.hits += 1;
      g.reactionSum += f.reactionMs;
      g.events.push({ kind: 'hit', points: f.points, reactionMs: f.reactionMs });
      good(g);
      f.leave = f.age + RULES.feedback;
      break;
    }
    case 'reject':
      f.points = RULES.points.reject;
      g.score += f.points;
      g.rejects += 1;
      g.events.push({ kind: 'reject' });
      good(g);
      f.leave = f.age + RULES.rejectLeave;
      break;
    case 'falseAlarm':
      g.falseAlarms += 1;
      g.streak = 0;
      g.events.push({ kind: 'falseAlarm' });
      f.leave = f.age + RULES.feedback;
      break;
    case 'omission':
      g.omissions += 1;
      g.streak = 0;
      g.events.push({ kind: 'omission' });
      f.leave = f.age + RULES.feedback;
      break;
  }
}

/**
 * Um toque (tela, clique, espaço). Só vale com uma figura esperando resposta; fora
 * disso (aviso, intervalo, figura já respondida) não conta nada. Devolve a resposta.
 */
export function press(g: Game): Answer | null {
  const f = g.figure;
  if (g.phase !== 'playing' || g.stage !== 'show' || !f || f.answer !== null) {
    return null;
  }
  resolve(g, f, f.target ? 'hit' : 'falseAlarm');
  return f.answer;
}

/** Avança `dt` segundos. */
export function step(g: Game, dt: number, rng: () => number = Math.random) {
  dt = Math.min(dt, 0.05);
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.stage === 'show') {
    const f = g.figure!;
    f.age += dt;
    if (f.answer === null && f.age >= f.window) {
      resolve(g, f, f.target ? 'omission' : 'reject');
    }
    if (f.age >= f.leave) {
      g.figure = null;
      g.stage = 'gap';
      g.stageLeft = RULES.gap * g.tuning.time;
    }
    return;
  }
  g.stageLeft -= dt;
  if (g.stageLeft > 0) {
    return;
  }
  if (g.queue.length > 0) {
    showNext(g, rng);
    return;
  }
  // fim do bloco: regra nova ou fim da partida
  if (g.level >= RULES.rules) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
    return;
  }
  g.level += 1;
  g.prevRule = g.rule;
  g.rule = nextRule(g.rule, rng);
  g.queue = makeBlock(g.rule, g.prevRule, rng);
  g.stage = 'announce';
  g.stageLeft = RULES.announce * g.tuning.time;
  g.events.push({ kind: 'rule', index: g.level, rule: g.rule });
}
