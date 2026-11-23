// Motor do Duelo de Reflexo: você contra ela. Depois de uma espera sorteada vem o sinal,
// e quem reagir primeiro ganha. TypeScript puro (sem React nem desenho), testado com
// node --test.
//
// Regras: ela começa folgada e fica mais rápida a cada duelo, até um piso humano. A
// partir do segundo duelo ela às vezes blefa durante a espera. Apertar antes do sinal
// (na espera ou no blefe) é queimar a largada e perde o duelo. Cada duelo perdido custa
// uma vida; sem vidas, fim de jogo, depois de mostrar os tempos do último duelo.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
/** `wait`: espera, com os blefes; `signal`: o JÁ! está na tela; `result`: os tempos dos dois. */
export type Stage = 'wait' | 'signal' | 'result';
export type BluffMove = 'wink' | 'nod';
/**
 * Como o duelo acabou: `won`, você reagiu primeiro; `slow`, ela reagiu primeiro; `early`,
 * apertou na espera; `bluff`, apertou durante o blefe; `guess`, apertou tão logo depois
 * do sinal que só pode ter sido chute.
 */
export type Outcome = 'won' | 'slow' | 'early' | 'bluff' | 'guess';

export const RULES = {
  lives: 3,
  /** Espera até o sinal, em segundos. */
  waitMin: 1.5,
  waitMax: 5,
  /** Reação dela no primeiro duelo, quanto cai a cada duelo e o piso (s). */
  herStart: 0.63,
  herDrop: 0.04,
  herFloor: 0.23,
  /** Variação sorteada, sempre somada: em cima do piso ela fica entre 230 e 270 ms. */
  herJitter: 0.04,
  /** Primeiro duelo com blefe e a chance de blefar, que cresce a cada duelo até o teto. */
  bluffFromDuel: 2,
  bluffChance: 0.3,
  bluffGrow: 0.05,
  bluffMaxChance: 0.7,
  /** O blefe só vem depois de `bluffMinAt` s de espera e pelo menos `bluffGap` s antes do sinal. */
  bluffMinAt: 0.5,
  bluffGap: 0.7,
  /** Tempo do aviso falso na tela. */
  bluffShow: 0.45,
  /** Esperas de pelo menos `twoBluffsWait` s podem ter um segundo blefe, com metade da chance. */
  maxBluffs: 2,
  twoBluffsWait: 3.2,
  /** Abaixo disso não é reflexo, é chute: queimou a largada (e não suja o recorde). */
  minReaction: 0.08,
  /** Tempo com o resultado na tela. */
  afterWin: 1.6,
  afterLoss: 2.2,
  pointsPerWin: 100,
  /** Bônus: `bonusPerSecond` pontos por segundo abaixo de `bonusFrom` (200 ms → +200). */
  bonusFrom: 0.6,
  bonusPerSecond: 500,
  /** Tempo que enche a barra de reação. */
  barScale: 1,
  /** Tempo aceso do gatilho depois de apertar. */
  pressFlash: 0.18,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'bluff'; move: BluffMove }
  | { kind: 'signal' }
  | { kind: 'won'; you: number; her: number; points: number }
  | { kind: 'lost'; outcome: Outcome }
  | { kind: 'over' };

/** Resultado do último duelo. Os tempos são em segundos. */
export type DuelResult = {
  outcome: Outcome;
  /** Sua reação; null enquanto você não apertou, ou se apertou antes do sinal. */
  you: number | null;
  her: number;
  /** Quanto faltava para o sinal quando você queimou a largada. */
  earlyBy: number | null;
  points: number;
};

export type Game = {
  phase: Phase;
  stage: Stage;
  /** Número do duelo atual, a partir de 1. */
  duel: number;
  /** Quanto falta da espera, ou do resultado na tela. */
  timer: number;
  /** Quanto já passou da espera. */
  waited: number;
  /** O relógio do duelo: segundos desde que o sinal apareceu. */
  clock: number;
  /** Reação dela neste duelo. */
  her: number;
  /** Blefes ainda por vir nesta espera, em ordem. */
  bluffs: { at: number; move: BluffMove }[];
  /** Tempo restante do aviso falso na tela. */
  bluffTtl: number;
  pressTtl: number;
  last: DuelResult | null;
  /** Um item por duelo decidido, na ordem. */
  history: ('won' | 'lost')[];
  won: number;
  lives: number;
  score: number;
  /** Melhor reação da partida, em segundos. */
  bestReaction: number | null;
  /** Todas as reações medidas na partida (s), para a média da telemetria. */
  reactions: number[];
  /** Tempo total de jogo: anima a barra da espera sem dizer nada sobre o sinal. */
  time: number;
  /**
   * Ajuste pela idade de quem joga (shared/age): para os menores ela reage mais devagar
   * (mais tempo para ganhar dela) e o resultado fica mais tempo na tela. O tempo medido
   * da criança não muda.
   */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export function createGame(tuning: AgeTuning = NO_TUNING): Game {
  return {
    phase: 'start',
    stage: 'wait',
    duel: 1,
    timer: 0,
    waited: 0,
    clock: 0,
    her: RULES.herStart,
    bluffs: [],
    bluffTtl: 0,
    pressTtl: 0,
    last: null,
    history: [],
    won: 0,
    lives: RULES.lives,
    score: 0,
    bestReaction: null,
    reactions: [],
    time: 0,
    tuning,
    events: [],
  };
}

/**
 * Reação dela sem a variação: cai a cada duelo e para no piso. `tuning.time` a alonga
 * para os menores (aos 4 anos ela começa em ~950 ms e o piso fica em ~350 ms).
 */
export const herBaseAt = (duel: number, tuning: AgeTuning = NO_TUNING) =>
  Math.max(RULES.herFloor, RULES.herStart - (duel - 1) * RULES.herDrop) * tuning.time;

/** Reação dela num duelo. A variação só soma, então nunca passa do piso. */
export const herReactionAt = (duel: number, rng: () => number = Math.random, tuning: AgeTuning = NO_TUNING) =>
  herBaseAt(duel, tuning) + rng() * RULES.herJitter;

export const bluffChanceAt = (duel: number) =>
  duel < RULES.bluffFromDuel
    ? 0
    : Math.min(RULES.bluffMaxChance, RULES.bluffChance + (duel - RULES.bluffFromDuel) * RULES.bluffGrow);

/** Pontos de um duelo ganho: quanto mais curto o tempo, maior o bônus. */
export const pointsFor = (reaction: number) =>
  RULES.pointsPerWin + Math.round(Math.max(0, RULES.bonusFrom - reaction) * RULES.bonusPerSecond);

/** Sorteia os blefes de uma espera, um em cada fatia da janela permitida. */
export function planBluffs(duel: number, wait: number, rng: () => number): Game['bluffs'] {
  const chance = bluffChanceAt(duel);
  if (chance <= 0 || rng() >= chance) {
    return [];
  }
  const count =
    RULES.maxBluffs > 1 && wait >= RULES.twoBluffsWait && rng() < chance / 2 ? RULES.maxBluffs : 1;
  const span = wait - RULES.bluffGap - RULES.bluffMinAt;
  const slice = span / count;
  return Array.from({ length: count }, (_, i) => ({
    // só os 60 % iniciais da fatia, para dois blefes nunca ficarem colados
    at: RULES.bluffMinAt + (i + rng() * 0.6) * slice,
    move: (rng() < 0.5 ? 'wink' : 'nod') as BluffMove,
  }));
}

/** Arma a espera do duelo atual. */
function arm(g: Game, rng: () => number) {
  const wait = RULES.waitMin + rng() * (RULES.waitMax - RULES.waitMin);
  g.stage = 'wait';
  g.timer = wait;
  g.waited = 0;
  g.clock = 0;
  g.bluffTtl = 0;
  g.her = herReactionAt(g.duel, rng, g.tuning);
  g.bluffs = planBluffs(g.duel, wait, rng);
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, createGame(g.tuning), { phase: 'playing' });
  arm(g, rng);
  g.events.push({ kind: 'start' });
}

/**
 * Pausa e continua. Pausar com o sinal na tela refaz a espera do mesmo duelo, sem custo:
 * senão daria para ver o JÁ!, pausar, preparar o dedo e voltar já apertando.
 */
export function togglePause(g: Game, rng: () => number = Math.random) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
    if (g.stage === 'signal') {
      arm(g, rng);
    }
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function measured(g: Game, reaction: number) {
  g.bestReaction = g.bestReaction === null ? reaction : Math.min(g.bestReaction, reaction);
  g.reactions.push(reaction);
}

/** Reação média da partida (s), ou null se nada foi medido. */
export const averageReaction = (g: Game) =>
  g.reactions.length > 0 ? g.reactions.reduce((a, r) => a + r, 0) / g.reactions.length : null;

function settle(g: Game, outcome: Outcome, you: number | null, earlyBy: number | null) {
  const won = outcome === 'won';
  const points = won && you !== null ? pointsFor(you) : 0;
  g.last = { outcome, you, her: g.her, earlyBy, points };
  g.history.push(won ? 'won' : 'lost');
  g.stage = 'result';
  g.timer = (won ? RULES.afterWin : RULES.afterLoss) * g.tuning.time;
  g.bluffTtl = 0;
  g.bluffs = [];
  if (won && you !== null) {
    g.won += 1;
    g.score += points;
    g.events.push({ kind: 'won', you, her: g.her, points });
  } else {
    g.lives -= 1;
    g.events.push({ kind: 'lost', outcome });
  }
}

/**
 * O seu aperto (Espaço ou clique). `lag`: segundos desde o último `step`, para o tempo
 * não andar de quadro em quadro; o relógio continua sendo o do motor.
 */
export function press(g: Game, lag = 0) {
  if (g.phase !== 'playing') {
    return;
  }
  const reaction = g.clock + Math.max(0, lag);
  switch (g.stage) {
    case 'wait':
      g.pressTtl = RULES.pressFlash;
      settle(g, g.bluffTtl > 0 ? 'bluff' : 'early', null, g.timer);
      break;
    case 'signal':
      g.pressTtl = RULES.pressFlash;
      if (reaction < RULES.minReaction) {
        settle(g, 'guess', reaction, null);
      } else {
        measured(g, reaction);
        settle(g, reaction < g.her ? 'won' : 'slow', reaction, null);
      }
      break;
    case 'result':
      // ela já ganhou, mas o seu tempo ainda vale para o placar do duelo; o resto é ignorado
      if (g.last?.outcome === 'slow' && g.last.you === null) {
        g.pressTtl = RULES.pressFlash;
        g.last.you = reaction;
        measured(g, reaction);
      }
      break;
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  g.pressTtl = Math.max(0, g.pressTtl - dt);
  g.bluffTtl = Math.max(0, g.bluffTtl - dt);
  switch (g.stage) {
    case 'wait':
      g.waited += dt;
      g.timer -= dt;
      if (g.timer <= 0) {
        // o relógio começa no quadro em que o sinal aparece, sem herdar a sobra do quadro:
        // o tempo medido é o que você teve para ver
        g.stage = 'signal';
        g.clock = 0;
        g.bluffTtl = 0;
        g.bluffs = [];
        g.events.push({ kind: 'signal' });
      } else {
        while (g.bluffs.length > 0 && g.bluffs[0].at <= g.waited) {
          const bluff = g.bluffs.shift()!;
          g.bluffTtl = RULES.bluffShow;
          g.events.push({ kind: 'bluff', move: bluff.move });
        }
      }
      break;
    case 'signal':
      g.clock += dt;
      if (g.clock >= g.her) {
        settle(g, 'slow', null, null);
      }
      break;
    case 'result':
      g.clock += dt;
      g.timer -= dt;
      if (g.timer <= 0) {
        if (g.lives <= 0) {
          g.phase = 'over';
          g.events.push({ kind: 'over' });
        } else {
          g.duel += 1;
          arm(g, rng);
        }
      }
      break;
  }
}

export type DuelLayout = {
  /** Placar de duelos. */
  score: Box;
  /** Estado (espere, resultado). */
  state: Box;
  /** Barra da espera e, no resultado, as barras dos dois tempos. */
  bar: Box;
  /** Faixa do gatilho, que é o jogador. */
  trigger: Box;
};

const COLUMN_WIDTH = 0.82;
const MAX_COLUMN = 900;
const BOTTOM = 24;

/**
 * A coluna do jogo, no meio do espaço livre dela e abaixo do placar. Reparte a altura
 * que sobra na janela, então cabe em qualquer tela.
 */
export function duelLayout(free: { x: number; width: number }, height: number, hud: Box): DuelLayout {
  const width = Math.min(free.width * COLUMN_WIDTH, MAX_COLUMN);
  const x = free.x + (free.width - width) / 2;
  const top = hud.y + hud.height + 8;
  const room = Math.max(0, height - top - BOTTOM);
  const row = (share: number, before: number): Box => ({
    x,
    y: top + room * before,
    width,
    height: room * share,
  });
  return { score: row(0.16, 0), state: row(0.46, 0.16), bar: row(0.2, 0.62), trigger: row(0.18, 0.82) };
}

/**
 * A coluna na tela do portal: nas telas deitadas, no espaço livre ao lado dela; nas em pé
 * (ela embaixo, à direita), na largura toda, acima dela.
 */
export function duelLayoutOn(
  width: number,
  height: number,
  her: Box,
  free: { x: number; width: number },
  hud: Box,
): DuelLayout {
  return height > width && her.y > hud.y + hud.height
    ? duelLayout({ x: 0, width }, her.y, hud)
    : duelLayout(free, height, hud);
}
