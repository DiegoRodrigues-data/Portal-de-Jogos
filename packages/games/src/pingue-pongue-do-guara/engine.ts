// Motor do Pingue-Pongue do Guará: uma raquete em cada ponta da mesa e uma lobeira (a
// fruta preferida do lobo-guará) fazendo de bola. Quem deixa a bola passar dá o ponto ao
// outro. TypeScript puro (sem React nem desenho), relógio por `dt` e sorteio por `rng`.
//
// Unidades: a mesa tem altura 1 e largura `aspect` (a proporção dela na tela); x cresce
// para a direita, y para baixo. A bola cruza a mesa sempre no mesmo tempo, qualquer que
// seja a largura, e acelera a cada rebatida. Efeito simples: a velocidade da raquete na
// hora da batida vira "efeito", que curva a bola e vai sumindo.
//
// Dois modos:
// - contra o Guará: a raquete da direita é dele, automática, com erro de mira e velocidade
//   pela idade de quem joga; a cada ponto seu ele fica mais esperto. Você tem 3 vidas (os
//   pontos dele) e soma 100 por ponto e 10 por rebatida.
// - dois jogadores no mesmo aparelho: quem fizer 5 pontos ganha.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
/** `serve`: a bola parada no meio antes do saque; `rally`: em jogo; `point`: alguém marcou. */
export type Stage = 'serve' | 'rally' | 'point';
export type Mode = 'solo' | 'duo';
/** 0: raquete da esquerda (jogador 1, quem está identificado); 1: a da direita (jogador 2 ou o Guará). */
export type Side = 0 | 1;

export const MODE_NAME: Record<Mode, string> = { solo: 'contra-o-guara', duo: 'dois-jogadores' };

export const RULES = {
  /** A dois: pontos para ganhar a partida. */
  target: 5,
  /** Contra o Guará: as vidas (os pontos que ele pode fazer); os seus não têm teto. */
  lives: 3,
  /** Raquete: altura (fração da mesa), espessura e distância da borda. */
  paddleH: 0.22,
  paddleW: 0.035,
  inset: 0.05,
  ballR: 0.028,
  /** Tempo da bola para cruzar a mesa no saque, o mínimo e quanto cai a cada rebatida (×). */
  crossTime: 2.0,
  minCross: 0.6,
  speedUp: 0.94,
  /** Velocidade vertical de referência: tan(ângulo) × `vRef` / travessia (alturas/s). */
  vRef: 1.4,
  /** Ângulo máximo da rebatida (na ponta da raquete) e o do saque. */
  maxAngle: 1.0,
  serveAngle: 0.45,
  /** Efeito: fração da velocidade da raquete que vira efeito, e como ele some (1/s). */
  spin: 0.35,
  spinDecay: 1.5,
  /** Raquete seguindo o dedo e com as teclas (alturas/s). */
  fingerSpeed: 3.2,
  keySpeed: 1.4,
  /** Tempo da bola parada antes do saque e do ponto na tela. */
  serveDelay: 1.1,
  pointDelay: 1.2,
  /**
   * O Guará: velocidade da raquete (alturas/s), erro máximo de mira (alturas; sorteado a
   * cada bola que vem) e a partir de que fração da mesa ele começa a ir atrás da bola.
   */
  guaraSpeed: 1.05,
  guaraError: 0.2,
  guaraVision: 0.4,
  /** A cada ponto seu ele fica mais esperto: o erro × `guaraSharpen`, a velocidade + `guaraFaster` (até `guaraMaxSpeed`). */
  guaraSharpen: 0.85,
  guaraFaster: 0.08,
  guaraMaxSpeed: 2.2,
  /** Pontos de quem joga: por ponto marcado e por rebatida. */
  pointScore: 100,
  hitScore: 10,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'serve' }
  | { kind: 'hit'; side: Side }
  | { kind: 'wall' }
  | { kind: 'point'; winner: Side }
  | { kind: 'over'; winner: Side };

export type Paddle = {
  /** Centro (y) e velocidade (alturas/s) da raquete. */
  y: number;
  vy: number;
  h: number;
  /** Para onde o dedo leva a raquete (null: sem dedo) e a direção das teclas (-1, 0, 1). */
  target: number | null;
  dir: number;
};

export type Ball = { x: number; y: number; vx: number; vy: number; spin: number; angle: number };

export type Game = {
  phase: Phase;
  stage: Stage;
  mode: Mode;
  aspect: number;
  timer: number;
  ball: Ball;
  /** Tempo de travessia atual (cai a cada rebatida). */
  cross: number;
  paddles: [Paddle, Paddle];
  points: [number, number];
  /** Rebatidas de cada lado na partida, a sequência atual e a maior. */
  returns: [number, number];
  rally: number;
  longestRally: number;
  /** Quem saca a próxima bola (ela vai na direção dele). */
  serveTo: Side;
  /** Erro de mira do Guará para a bola que está vindo. */
  aim: number;
  /** Pontos de quem está identificado (o jogador 1). */
  score: number;
  lastPoint: Side | null;
  winner: Side | null;
  /** Relógio da partida (animações). */
  time: number;
  /** Ajuste pela idade (shared/age): bola mais lenta, raquetes maiores e o Guará mais lento e errando mais. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

const paddle = (h: number): Paddle => ({ y: 0.5, vy: 0, h, target: null, dir: 0 });
const still = (): Ball => ({ x: 0, y: 0.5, vx: 0, vy: 0, spin: 0, angle: 0 });

export function createGame(aspect: number, tuning: AgeTuning = NO_TUNING, mode: Mode = 'solo'): Game {
  const h = RULES.paddleH * tuning.size;
  return {
    phase: 'start',
    stage: 'serve',
    mode,
    aspect,
    timer: 0,
    ball: { ...still(), x: aspect / 2 },
    cross: RULES.crossTime / tuning.pace,
    paddles: [paddle(h), paddle(h)],
    points: [0, 0],
    returns: [0, 0],
    rally: 0,
    longestRally: 0,
    serveTo: 0,
    aim: 0,
    score: 0,
    lastPoint: null,
    winner: null,
    time: 0,
    tuning,
    events: [],
  };
}

/** A mesa mudou de proporção (a janela cresceu): a bola fica no mesmo ponto relativo. */
export function resizeGame(g: Game, aspect: number) {
  g.ball.x *= aspect / g.aspect;
  g.ball.vx *= aspect / g.aspect;
  g.aspect = aspect;
}

/** Bola parada no meio, esperando o saque. */
function arm(g: Game) {
  g.stage = 'serve';
  g.timer = RULES.serveDelay * g.tuning.time;
  g.ball = { ...still(), x: g.aspect / 2 };
  g.cross = RULES.crossTime / g.tuning.pace;
  g.rally = 0;
}

export function startMatch(g: Game, mode: Mode = g.mode) {
  Object.assign(g, createGame(g.aspect, g.tuning, mode), { phase: 'playing' });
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

/** Velocidade vertical para um ângulo (rad), com a travessia atual. */
const vyFor = (g: Game, angle: number) => (Math.tan(angle) * RULES.vRef) / g.cross;

/** Face da raquete de cada lado (onde a bola bate), em x. */
export const faceX = (g: Game, side: Side) =>
  side === 0 ? RULES.inset + RULES.paddleW : g.aspect - RULES.inset - RULES.paddleW;

function serve(g: Game, rng: () => number) {
  const dir = g.serveTo === 0 ? -1 : 1;
  const angle = (2 * rng() - 1) * RULES.serveAngle;
  g.ball.vx = (dir * g.aspect) / g.cross;
  g.ball.vy = vyFor(g, angle);
  g.stage = 'rally';
  g.aim = (2 * rng() - 1) * guaraErrorFor(g.points[0], g.tuning, g.cross);
  g.events.push({ kind: 'serve' });
}

/**
 * Erro de mira máximo do Guará depois de você fazer `points` pontos, com a bola cruzando a
 * mesa em `cross` s: maior para os menores e com a bola mais rápida (como uma pessoa).
 */
export const guaraErrorFor = (points: number, tuning: AgeTuning = NO_TUNING, cross = RULES.crossTime) =>
  ((RULES.guaraError * RULES.guaraSharpen ** points) / tuning.pace) *
  Math.max(1, RULES.crossTime / tuning.pace / cross);
/** Velocidade da raquete dele depois de você fazer `points` pontos: mais lenta para os menores. */
export const guaraSpeedFor = (points: number, tuning: AgeTuning = NO_TUNING) =>
  Math.min(RULES.guaraMaxSpeed, RULES.guaraSpeed * (1 + RULES.guaraFaster * points)) * tuning.pace;

/**
 * Onde a bola vai cruzar o x `atX`, refletindo nas bordas (sem o efeito): o que o Guará e o
 * piloto automático "veem". null se ela não está indo para lá.
 */
export function predictY(g: Game, atX: number): number | null {
  const b = g.ball;
  if (b.vx === 0 || (atX - b.x) / b.vx < 0) {
    return null;
  }
  const t = (atX - b.x) / b.vx;
  const lo = RULES.ballR;
  const span = 1 - 2 * RULES.ballR;
  // desdobra as reflexões: posição num corredor de largura `span`, rebatida nas paredes
  let y = (b.y + b.vy * t - lo) % (2 * span);
  if (y < 0) {
    y += 2 * span;
  }
  return lo + (y > span ? 2 * span - y : y);
}

/** Dedo (ou mouse) na raquete de um lado: para onde ela vai (y da mesa) ou null ao soltar. */
export function steer(g: Game, side: Side, y: number | null) {
  g.paddles[side].target = y;
}

/** Teclas de um lado: -1 sobe, 1 desce, 0 para. */
export function press(g: Game, side: Side, dir: number) {
  g.paddles[side].dir = dir;
}

function movePaddle(p: Paddle, dt: number, speed: number, to: number | null, dir: number) {
  const before = p.y;
  if (to !== null) {
    const d = to - p.y;
    p.y += Math.sign(d) * Math.min(Math.abs(d), speed * dt);
  } else if (dir !== 0) {
    p.y += dir * RULES.keySpeed * dt;
  }
  p.y = Math.max(p.h / 2, Math.min(1 - p.h / 2, p.y));
  p.vy = dt > 0 ? (p.y - before) / dt : 0;
}

/** A raquete do Guará: vai atrás de onde a bola vai chegar (com o erro dele), senão volta ao meio. */
function guaraTarget(g: Game): number {
  const b = g.ball;
  if (g.stage === 'rally' && b.vx > 0 && b.x >= g.aspect * RULES.guaraVision) {
    const y = predictY(g, faceX(g, 1) - RULES.ballR);
    if (y !== null) {
      return y + g.aim;
    }
  }
  return 0.5;
}

function bounce(g: Game, side: Side, atY: number, rng: () => number) {
  const p = g.paddles[side];
  const b = g.ball;
  const offset = Math.max(-1, Math.min(1, (atY - p.y) / (p.h / 2 + RULES.ballR)));
  g.cross = Math.max(RULES.minCross / g.tuning.pace, g.cross * RULES.speedUp);
  const dir = side === 0 ? 1 : -1;
  b.vx = (dir * g.aspect) / g.cross;
  b.vy = vyFor(g, offset * RULES.maxAngle);
  b.spin = p.vy * RULES.spin;
  b.x = faceX(g, side) + dir * RULES.ballR;
  g.returns[side] += 1;
  g.rally += 1;
  g.longestRally = Math.max(g.longestRally, g.rally);
  if (side === 0) {
    g.score += RULES.hitScore;
    // a bola agora vai para o Guará: ele sorteia o erro dele para esta
    g.aim = (2 * rng() - 1) * guaraErrorFor(g.points[0], g.tuning, g.cross);
  }
  g.events.push({ kind: 'hit', side });
}

function scorePoint(g: Game, winner: Side) {
  g.points[winner] += 1;
  if (winner === 0) {
    g.score += RULES.pointScore;
  }
  g.lastPoint = winner;
  g.serveTo = winner === 0 ? 1 : 0;
  g.stage = 'point';
  g.timer = RULES.pointDelay * g.tuning.time;
  g.events.push({ kind: 'point', winner });
}

const SUB = 1 / 240;

function moveBall(g: Game, dt: number, rng: () => number) {
  const b = g.ball;
  const r = RULES.ballR;
  b.vy += b.spin * dt;
  b.spin *= Math.exp(-RULES.spinDecay * dt);
  b.angle += (b.spin * 6 + b.vx * 2) * dt;
  const px = b.x;
  const py = b.y;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y - r < 0) {
    b.y = 2 * r - b.y;
    b.vy = Math.abs(b.vy);
    g.events.push({ kind: 'wall' });
  } else if (b.y + r > 1) {
    b.y = 2 * (1 - r) - b.y;
    b.vy = -Math.abs(b.vy);
    g.events.push({ kind: 'wall' });
  }
  // a bola só bate na face da raquete quando a atravessa vindo de frente
  for (const side of [0, 1] as Side[]) {
    const face = faceX(g, side);
    const coming = side === 0 ? b.vx < 0 : b.vx > 0;
    const edge = side === 0 ? -r : r;
    const before = px + edge;
    const after = b.x + edge;
    if (coming && (side === 0 ? before >= face && after < face : before <= face && after > face)) {
      const f = (face - before) / (after - before);
      const atY = py + (b.y - py) * f;
      if (Math.abs(atY - g.paddles[side].y) <= g.paddles[side].h / 2 + r) {
        bounce(g, side, atY, rng);
        return;
      }
    }
  }
  if (b.x + r < 0) {
    scorePoint(g, 1);
  } else if (b.x - r > g.aspect) {
    scorePoint(g, 0);
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const n = Math.max(1, Math.ceil(dt / SUB));
  const h = dt / n;
  for (let i = 0; i < n && g.phase === 'playing'; i++) {
    const [p0, p1] = g.paddles;
    movePaddle(p0, h, RULES.fingerSpeed, p0.target, p0.dir);
    if (g.mode === 'solo') {
      movePaddle(p1, h, guaraSpeedFor(g.points[0], g.tuning), guaraTarget(g), 0);
    } else {
      movePaddle(p1, h, RULES.fingerSpeed, p1.target, p1.dir);
    }
    switch (g.stage) {
      case 'serve':
        g.timer -= h;
        if (g.timer <= 0) {
          serve(g, rng);
        }
        break;
      case 'rally':
        moveBall(g, h, rng);
        break;
      case 'point':
        g.timer -= h;
        if (g.timer <= 0) {
          // contra o Guará não há teto para os seus pontos: acaba quando ele fizer os dele
          const winner =
            g.mode === 'duo'
              ? g.points[0] >= RULES.target
                ? 0
                : g.points[1] >= RULES.target
                  ? 1
                  : null
              : g.points[1] >= RULES.lives
                ? 1
                : null;
          if (winner !== null) {
            g.winner = winner;
            g.phase = 'over';
            g.events.push({ kind: 'over', winner });
          } else {
            arm(g);
          }
        }
        break;
    }
  }
}

// ------------------------------------------------------------------ geometria

const MARGIN = 16;

/**
 * A mesa na tela: à esquerda do mascote (que fica embaixo à direita, ao lado da raquete
 * dele) e abaixo da barra do portal (`bar`), com uma margem em volta.
 */
export function tableBox(width: number, height: number, her: Box, bar: Box): Box {
  const right = Math.min(width, her.x) - MARGIN;
  const top = bar.y + bar.height + MARGIN / 2;
  return {
    x: MARGIN,
    y: top,
    width: Math.max(100, right - MARGIN),
    height: Math.max(100, height - top - MARGIN),
  };
}

/**
 * De que lado é um dedo que encostou em (x, y) da tela: contra o Guará, qualquer lugar
 * mexe a sua raquete; a dois, a metade da mesa (fora da mesa, a metade mais perto).
 */
export function sideAt(table: Box, mode: Mode, x: number): Side {
  return mode === 'solo' || x < table.x + table.width / 2 ? 0 : 1;
}

/** Y da mesa (0 a 1) para um ponto da tela. */
export const tableY = (table: Box, y: number) => (y - table.y) / table.height;
