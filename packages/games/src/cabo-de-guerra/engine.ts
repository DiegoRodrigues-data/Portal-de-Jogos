// Motor do Cabo de Guerra: dois times puxam a corda tocando no seu lado da tela, o mais
// rápido que conseguirem. Cada toque dá um puxão; a corda anda para quem toca mais e o
// lenço do meio que chegar à marca de um lado dá a rodada para aquele time. TypeScript
// puro (sem React nem desenho), relógio por `dt` e sorteio por `rng`.
//
// Dois modos:
// - contra o Guará (1 jogador): ele puxa num ritmo que cresce a cada rodada que você ganha
//   (mais devagar para os menores, pela idade). Cada rodada ganha vale 100 × o número da
//   rodada; cada rodada perdida custa uma vida; sem vidas, fim.
// - dois jogadores: melhor de três rodadas, sem vidas.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
/** `ready`: contagem antes da rodada; `pull`: puxando; `result`: quem ganhou a rodada. */
export type Stage = 'ready' | 'pull' | 'result';
/** `solo`: você contra o Guará; `duo`: dois jogadores no mesmo aparelho. */
export type Mode = 'solo' | 'duo';
/** 0: o time da esquerda (jogador 1, quem está identificado); 1: o da direita (jogador 2 ou o Guará). */
export type Side = 0 | 1;

/** Nome do modo na telemetria (o modo a dois fica fora da nota da criança). */
export const MODE_NAME: Record<Mode, string> = { solo: 'contra-o-guara', duo: 'dois-jogadores' };

export const RULES = {
  /** Vidas contra o Guará. */
  lives: 2,
  /** A dois: quem ganhar duas rodadas leva a partida (melhor de três). */
  duoWins: 2,
  /** Contagem antes de cada rodada e tempo do resultado na tela (s). */
  ready: 1.8,
  result: 2.2,
  /**
   * Física da corda, em "caminhos" (do meio até a marca = 1): cada toque soma `impulse`
   * à velocidade e o atrito a freia (`drag` por segundo). Um toque sozinho anda
   * impulse/drag = 0,12 do caminho; um time 1 toque/s mais rápido atravessa em ~8 s.
   */
  impulse: 0.3,
  drag: 2.5,
  /** Velocidade máxima da corda (caminhos/s). */
  maxSpeed: 1.6,
  /** Uma rodada empatada demais acaba aqui: ganha quem está com o lenço do seu lado. */
  roundTime: 12,
  /** Ritmo do Guará (toques/s) na primeira rodada, quanto cresce a cada rodada e o teto. */
  guaraRate: 2.6,
  guaraGrow: 0.8,
  guaraMax: 9,
  /** Variação de cada intervalo entre os toques dele (fração, para cima e para baixo). */
  guaraJitter: 0.35,
  pointsPerRound: 100,
  /** Tempo aceso do botão de um time depois do toque. */
  tapFlash: 0.14,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'go' }
  | { kind: 'tap'; side: Side }
  /** `winner` null: empate no tempo (a rodada se repete). */
  | { kind: 'round'; winner: Side | null; points: number }
  | { kind: 'over'; winner: Side };

export type Game = {
  phase: Phase;
  stage: Stage;
  mode: Mode;
  /** Rodada atual, a partir de 1 (contra o Guará, é o nível dele). */
  round: number;
  /** Quanto falta da contagem ou do resultado. */
  timer: number;
  /** Segundos da rodada em andamento. */
  clock: number;
  /** Lenço: -1 chegou à marca da esquerda (time 0 ganha), +1 à da direita. */
  pos: number;
  vel: number;
  /** Toques de cada time nesta rodada e na partida. */
  taps: [number, number];
  totalTaps: [number, number];
  /** Tempo puxando, somado na partida (para o ritmo médio). */
  pullTime: number;
  /** Rodadas ganhas por time. */
  wins: [number, number];
  /** Um item por rodada decidida (null: empate). */
  history: (Side | null)[];
  lives: number;
  /** Pontos do time 0 (a criança). */
  score: number;
  /** Quando sai o próximo toque do Guará (s no relógio da rodada). */
  nextGuara: number;
  flash: [number, number];
  last: { winner: Side | null; points: number } | null;
  winner: Side | null;
  /** Relógio da partida (animações). */
  time: number;
  /** Ajuste pela idade (shared/age): o Guará puxa mais devagar para os menores. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export function createGame(tuning: AgeTuning = NO_TUNING, mode: Mode = 'solo'): Game {
  return {
    phase: 'start',
    stage: 'ready',
    mode,
    round: 1,
    timer: 0,
    clock: 0,
    pos: 0,
    vel: 0,
    taps: [0, 0],
    totalTaps: [0, 0],
    pullTime: 0,
    wins: [0, 0],
    history: [],
    lives: RULES.lives,
    score: 0,
    nextGuara: 0,
    flash: [0, 0],
    last: null,
    winner: null,
    time: 0,
    tuning,
    events: [],
  };
}

/** Ritmo do Guará (toques/s) numa rodada: cresce a cada rodada, `tuning.pace` o freia para os menores. */
export const guaraRateAt = (round: number, tuning: AgeTuning = NO_TUNING) =>
  Math.min(RULES.guaraMax, RULES.guaraRate + (round - 1) * RULES.guaraGrow) * tuning.pace;

/** Intervalo sorteado até o próximo toque dele. */
function guaraGap(g: Game, rng: () => number) {
  return (1 / guaraRateAt(g.round, g.tuning)) * (1 + RULES.guaraJitter * (2 * rng() - 1));
}

/** Arma a contagem da rodada atual: corda no meio. */
function arm(g: Game) {
  g.stage = 'ready';
  g.timer = RULES.ready * g.tuning.time;
  g.clock = 0;
  g.pos = 0;
  g.vel = 0;
  g.taps = [0, 0];
}

export function startMatch(g: Game, mode: Mode = g.mode) {
  Object.assign(g, createGame(g.tuning, mode), { phase: 'playing' });
  arm(g);
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/**
 * Um toque do time `side`: um puxão. Só vale puxando (na contagem não há largada
 * queimada: o toque é ignorado). Contra o Guará, o lado dele não aceita toques.
 */
export function tap(g: Game, side: Side) {
  if (g.phase !== 'playing' || g.stage !== 'pull' || (side === 1 && g.mode === 'solo')) {
    return;
  }
  pull(g, side);
}

function pull(g: Game, side: Side) {
  g.vel += side === 0 ? -RULES.impulse : RULES.impulse;
  g.vel = Math.max(-RULES.maxSpeed, Math.min(RULES.maxSpeed, g.vel));
  g.taps[side] += 1;
  g.totalTaps[side] += 1;
  g.flash[side] = RULES.tapFlash;
  g.events.push({ kind: 'tap', side });
}

/** Ritmo médio do time 0 na partida (toques/s puxando), ou null antes de puxar. */
export const tapRate = (g: Game, side: Side = 0) => (g.pullTime > 0 ? g.totalTaps[side] / g.pullTime : null);

function settle(g: Game, winner: Side | null) {
  const points = winner === 0 && g.mode === 'solo' ? RULES.pointsPerRound * g.round : 0;
  g.last = { winner, points };
  g.history.push(winner);
  g.stage = 'result';
  g.timer = RULES.result * g.tuning.time;
  if (winner !== null) {
    g.wins[winner] += 1;
  }
  if (g.mode === 'solo') {
    if (winner === 0) {
      g.score += points;
    } else if (winner === 1) {
      g.lives -= 1;
    }
  } else if (winner === 0) {
    g.score += RULES.pointsPerRound;
  }
  g.events.push({ kind: 'round', winner, points });
}

/** Acabou a partida depois desta rodada? */
function matchOver(g: Game): Side | null {
  if (g.mode === 'solo') {
    return g.lives <= 0 ? 1 : null;
  }
  return g.wins[0] >= RULES.duoWins ? 0 : g.wins[1] >= RULES.duoWins ? 1 : null;
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  g.flash = [Math.max(0, g.flash[0] - dt), Math.max(0, g.flash[1] - dt)];
  switch (g.stage) {
    case 'ready':
      g.timer -= dt;
      if (g.timer <= 0) {
        g.stage = 'pull';
        g.clock = 0;
        g.nextGuara = guaraGap(g, rng);
        g.events.push({ kind: 'go' });
      }
      break;
    case 'pull': {
      g.clock += dt;
      g.pullTime += dt;
      if (g.mode === 'solo') {
        // os toques dele, no relógio da rodada (vários num quadro longo)
        while (g.nextGuara <= g.clock) {
          pull(g, 1);
          g.nextGuara += guaraGap(g, rng);
        }
      }
      g.vel *= Math.exp(-RULES.drag * dt);
      g.pos += g.vel * dt;
      if (g.pos <= -1) {
        g.pos = -1;
        settle(g, 0);
      } else if (g.pos >= 1) {
        g.pos = 1;
        settle(g, 1);
      } else if (g.clock >= RULES.roundTime) {
        settle(g, g.pos < 0 ? 0 : g.pos > 0 ? 1 : null);
      }
      break;
    }
    case 'result':
      g.timer -= dt;
      // a corda volta devagar para o meio
      g.pos *= Math.exp(-1.5 * dt);
      if (g.timer <= 0) {
        const winner = matchOver(g);
        if (winner !== null) {
          g.phase = 'over';
          g.winner = winner;
          g.events.push({ kind: 'over', winner });
        } else {
          // contra o Guará, só a rodada ganha deixa ele mais forte
          if (g.mode === 'duo' || g.last?.winner === 0) {
            g.round += 1;
          }
          arm(g);
        }
      }
      break;
  }
}

// ------------------------------------------------------------------ geometria

export type TugLayout = {
  /** Altura da corda e onde ela começa e termina quando o lenço está no meio. */
  ropeY: number;
  ropeX0: number;
  ropeX1: number;
  /** O meio do campo (lenço parado) e o caminho até cada marca. */
  center: number;
  travel: number;
  /** Área de toque de cada time (a dois); contra o Guará, a do time 1 é null. */
  pads: [Box, Box | null];
  /** Onde fica o placar de cada lado. */
  score: [Box, Box];
  /** A mão do Guará (fim da corda no modo contra ele). */
  paw: { x: number; y: number };
};

const MARGIN = 16;

/**
 * Campo do Cabo de Guerra: o espaço à esquerda do mascote (que fica embaixo à direita)
 * dividido ao meio; cada metade é a área de toque de um time, abaixo da barra do portal
 * (`bar`). Contra o Guará, a corda vai até a mão dele.
 */
export function tugLayout(width: number, height: number, her: Box, bar: Box, mode: Mode): TugLayout {
  const field = Math.max(200, Math.min(width, her.x) - MARGIN);
  const center = field / 2;
  const top = bar.y + bar.height + MARGIN;
  const ropeY = Math.max(height * 0.5, Math.min(height * 0.72, her.y + her.height * 0.42));
  const paw = { x: her.x + her.width * 0.3, y: ropeY };
  const half = field / 2 - MARGIN;
  const travel = field * 0.22;
  const pads: [Box, Box | null] = [
    { x: MARGIN, y: top, width: half, height: height - top - MARGIN },
    mode === 'duo' ? { x: center + MARGIN / 2, y: top, width: half, height: height - top - MARGIN } : null,
  ];
  const scoreH = Math.min(90, (ropeY - top) * 0.45);
  return {
    ropeY,
    // as pontas andam com a corda: com o lenço numa bandeira, a mão ainda fica na tela
    ropeX0: MARGIN + travel + 20,
    ropeX1: mode === 'solo' ? paw.x : field - travel - 20,
    center,
    travel,
    pads,
    score: [
      { x: MARGIN, y: top, width: half, height: scoreH },
      { x: center + MARGIN / 2, y: top, width: half, height: scoreH },
    ],
    paw,
  };
}

const inside = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;

/**
 * Time do toque em (x, y): contra o Guará, qualquer lugar é o seu puxão; a dois, a
 * metade em que o dedo encostou (fora das duas áreas não conta).
 */
export function sideAt(l: TugLayout, mode: Mode, x: number, y: number): Side | null {
  if (mode === 'solo') {
    return 0;
  }
  if (inside(l.pads[0], x, y)) {
    return 0;
  }
  return l.pads[1] && inside(l.pads[1], x, y) ? 1 : null;
}
