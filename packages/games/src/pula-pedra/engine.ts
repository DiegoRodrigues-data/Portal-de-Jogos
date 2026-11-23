// Motor do Pula-Pedra: o Guará atravessa o riacho pulando de pedra em pedra, e a criança
// toca a próxima pedra no tempo da música. TypeScript puro (sem React nem desenho).
//
// Regras: a música ("gravidade", 96 batidas por minuto) marca a hora de pular: um anel
// fecha sobre a próxima pedra e encosta nela na batida. Tocar perto da batida (dentro da
// `window`) faz o Guará pular (mais pontos se foi bem na batida); tocar fora dela só faz
// o Guará esperar a batida seguinte — ninguém cai na água, não dá para perder. Ficar
// parado também só espera. Do outro lado, festa, e vem um riacho novo com mais pedras.
// A partida tem `duration` segundos. Para os menores, pula-se a cada duas batidas e a
// janela é maior.
//
// O tempo do motor conta do começo da partida e pára na pausa, como a música.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { touchZones } from '../shared/screens';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Point = { x: number; y: number };

export const RULES = {
  duration: 90,
  /** Uma batida da música, em segundos (96 por minuto), e o atraso com que ela começa a tocar. */
  beat: 60 / 96,
  musicLead: 0.05,
  /** Batidas de contagem antes da primeira chance de pular. */
  countIn: 2,
  /** Meia janela em volta da batida, em segundos (× `time`), e a de "bem na batida". */
  window: 0.12,
  perfect: 0.05,
  /** Duração do pulo (desenho). */
  hopTime: 0.32,
  /** Festa na outra margem, em batidas. */
  partyBeats: 4,
  /** Pedras no primeiro riacho, a mais por travessia e o teto (a tela pode pedir menos). */
  startStones: 4,
  moreStones: 1,
  maxStones: 7,
  /** Raio das pedras (× `size`) e folga do toque. */
  stoneRadius: 42,
  aimSlack: 14,
  touchSlack: 34,
  hopPoints: 10,
  perfectBonus: 5,
  crossPoints: 30,
  margin: 16,
  /** Altura do Guará desenhado, em frações da altura da tela (entre os limites). */
  guara: 0.16,
  minGuara: 90,
  maxGuara: 150,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'beat'; index: number }
  | { kind: 'hop'; perfect: boolean; offset: number }
  /** Tocou fora da batida: o Guará espera. */
  | { kind: 'wait'; offset: number }
  | { kind: 'cross'; crossings: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'timeUp' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  /** O que fica por cima do jogo (placar, barra do portal). */
  holes: Box[];
  /** Margem de baixo, a pedra a pedra e a margem de cima; o Guará está em `path[at]`. */
  path: Point[];
  at: number;
  /** Pulo em andamento: de onde e quanto falta. */
  hop: { from: number; t: number } | null;
  stoneRadius: number;
  guaraHeight: number;
  /** Faixa do riacho (entre as margens). */
  river: { top: number; bottom: number };
  clock: number;
  timeLeft: number;
  /** Última batida anunciada (para o efeito e o pulsar das pedras). */
  beatIndex: number;
  /** Última chance de pulo já usada, e até que chance o Guará está esperando. */
  used: number;
  waitUntil: number;
  /** Festa na margem de cima: até quando (relógio). */
  partyUntil: number;
  /** O Guará balançando depois de um toque fora da batida. */
  wobble: number;
  score: number;
  crossings: number;
  hops: number;
  perfects: number;
  waits: number;
  /** Soma dos erros de tempo dos pulos (s), para a média. */
  offsetSum: number;
  level: number;
  tuning: AgeTuning;
  events: EngineEvent[];
};

/** A barra do portal (em cima à direita), em coordenadas da arena que começa em `arenaX`. */
export function portalBar(width: number, height: number, arenaX: number, scale: number): Box {
  return touchZones(width, height, scale, { left: 0, right: 0, at: { x: arenaX, y: 0 } }).bar;
}

/** Onde o placar (curto, com figuras) é desenhado: no canto de cima à esquerda. */
export const HUD_BOX: Box = { x: 0, y: 0, width: 160, height: 120 };

/** Para os menores (4 e 5 anos), uma chance de pulo a cada duas batidas. */
export const beatsPerHop = (tuning: AgeTuning) => (tuning.pace < 0.8 ? 2 : 1);
/** Segundos entre duas chances de pulo. */
export const hopEvery = (g: Game) => RULES.beat * beatsPerHop(g.tuning);
export const windowOf = (g: Game) => RULES.window * g.tuning.time;

/** Hora (relógio do motor) da chance de pulo `j`. */
export function chanceTime(g: Game, j: number): number {
  return RULES.musicLead + RULES.countIn * RULES.beat + j * hopEvery(g);
}

/** A chance de pulo mais perto do relógio. */
export function nearestChance(g: Game, clock = g.clock): number {
  return Math.max(0, Math.round((clock - chanceTime(g, 0)) / hopEvery(g)));
}

/** Afastamento das pedras para os lados do meio do riacho. */
const swing = (g: Game) =>
  Math.min(g.width / 2 - g.stoneRadius - RULES.margin, Math.max(110, g.width * 0.16));

/**
 * Quantas pedras este riacho pode ter nesta tela: entre duas vizinhas (e entre a margem e
 * a primeira) fica sempre um vão, mesmo com o menor afastamento para o lado.
 */
function stonesFor(g: Game, wanted: number): number {
  const room = g.river.bottom - g.river.top;
  const dx = 0.55 * swing(g);
  const need = 2 * g.stoneRadius + 12;
  const dy = Math.sqrt(Math.max(0, need * need - dx * dx));
  const fit = Math.floor(room / Math.max(dy, g.stoneRadius)) - 1;
  return Math.max(2, Math.min(wanted, RULES.maxStones, fit));
}

function measure(g: Game) {
  g.stoneRadius = RULES.stoneRadius * g.tuning.size;
  g.guaraHeight = Math.max(RULES.minGuara, Math.min(RULES.maxGuara, g.height * RULES.guara));
  const top = Math.max(...g.holes.filter((h) => h.y <= 0).map((h) => h.y + h.height), 0);
  // o Guará de pé na margem de cima não passa pelo placar nem pela barra
  g.river = {
    top: top + g.guaraHeight * 0.9 + RULES.margin,
    bottom: g.height - RULES.margin - g.stoneRadius,
  };
}

/** Um riacho novo: a margem de baixo, `n` pedras em zigue-zague e a margem de cima. */
export function buildPath(g: Game, wanted: number, rng: () => number): Point[] {
  const n = stonesFor(g, wanted);
  const { top, bottom } = g.river;
  const cx = g.width / 2;
  const amp = swing(g);
  const path: Point[] = [{ x: cx, y: bottom }];
  for (let i = 1; i <= n; i++) {
    const side = i % 2 === 1 ? -1 : 1;
    path.push({ x: cx + side * amp * (0.55 + 0.45 * rng()), y: bottom - ((bottom - top) * i) / (n + 1) });
  }
  path.push({ x: cx, y: top });
  return path;
}

export function createGame(width: number, height: number, holes: Box[], tuning: AgeTuning = NO_TUNING): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    holes,
    path: [],
    at: 0,
    hop: null,
    stoneRadius: 0,
    guaraHeight: 0,
    river: { top: 0, bottom: 0 },
    clock: 0,
    timeLeft: RULES.duration,
    beatIndex: -1,
    used: -1,
    waitUntil: -1,
    partyUntil: -1,
    wobble: 0,
    score: 0,
    crossings: 0,
    hops: 0,
    perfects: 0,
    waits: 0,
    offsetSum: 0,
    level: 1,
    tuning,
    events: [],
  };
  measure(g);
  g.path = buildPath(g, RULES.startStones, () => 0.5);
  return g;
}

/** A tela mudou: o riacho é refeito com o mesmo número de pedras, e o Guará volta ao começo dele. */
export function resizeGame(
  g: Game,
  width: number,
  height: number,
  holes: Box[],
  rng: () => number = Math.random,
) {
  Object.assign(g, { width, height, holes });
  measure(g);
  g.path = buildPath(g, g.path.length - 2, rng);
  g.at = 0;
  g.hop = null;
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  measure(g);
  Object.assign(g, {
    phase: 'playing',
    at: 0,
    hop: null,
    clock: 0,
    timeLeft: RULES.duration,
    beatIndex: -1,
    used: -1,
    waitUntil: -1,
    partyUntil: -1,
    wobble: 0,
    score: 0,
    crossings: 0,
    hops: 0,
    perfects: 0,
    waits: 0,
    offsetSum: 0,
    level: 1,
    events: [{ kind: 'start' }],
  });
  g.path = buildPath(g, RULES.startStones, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
    // a música volta de onde parou com o mesmo atraso do começo: o relógio acompanha
    g.clock -= RULES.musicLead;
  }
}

/** O índice de `path` sob o ponto (pedra ou margem), ou -1. */
export function stoneAt(g: Game, x: number, y: number, slack: number = RULES.aimSlack): number {
  let best = -1;
  let bestD = Infinity;
  g.path.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= g.stoneRadius + slack && d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/** Está em festa na outra margem (os toques não contam). */
export const partying = (g: Game) => g.clock < g.partyUntil;

/**
 * Toque na próxima pedra (ou Espaço): pula se estiver perto da batida; fora dela, o
 * Guará espera a chance seguinte. Devolve o que aconteceu (null: não era hora de tocar).
 */
export function jump(g: Game): 'hop' | 'wait' | null {
  if (g.phase !== 'playing' || g.timeLeft <= 0 || partying(g) || g.at >= g.path.length - 1) {
    return null;
  }
  const j = nearestChance(g);
  const offset = g.clock - chanceTime(g, j);
  if (j <= g.used) {
    // essa batida já foi usada: o segundo toque não pula de novo, mas também não pune
    return null;
  }
  const inWindow = Math.abs(offset) <= windowOf(g);
  if (j <= g.waitUntil || !inWindow) {
    g.waits += 1;
    g.wobble = 0.5;
    if (!inWindow) {
      // espera: a próxima batida não vale (a que vem, se tocou cedo; a seguinte, se tocou tarde)
      g.waitUntil = Math.max(g.waitUntil, offset < 0 ? j : j + 1);
    }
    g.events.push({ kind: 'wait', offset });
    return 'wait';
  }
  g.used = j;
  const perfect = Math.abs(offset) <= RULES.perfect;
  g.hop = { from: g.at, t: 0 };
  g.at += 1;
  g.hops += 1;
  g.offsetSum += Math.abs(offset);
  g.score += RULES.hopPoints + (perfect ? RULES.perfectBonus : 0);
  if (perfect) {
    g.perfects += 1;
  }
  g.events.push({ kind: 'hop', perfect, offset });
  if (g.at === g.path.length - 1) {
    g.crossings += 1;
    g.score += RULES.crossPoints;
    g.partyUntil = chanceTime(g, j) + RULES.partyBeats * RULES.beat;
    g.events.push({ kind: 'cross', crossings: g.crossings });
    g.level += 1;
    g.events.push({ kind: 'levelUp', level: g.level });
  }
  return 'hop';
}

/** Tocar no ponto: só a próxima pedra (com folga) conta como pedido de pulo. */
export function tapAt(g: Game, x: number, y: number, slack: number = RULES.aimSlack): 'hop' | 'wait' | null {
  const next = g.at + 1;
  const p = g.path[next];
  if (!p || Math.hypot(p.x - x, p.y - y) > g.stoneRadius + slack) {
    return null;
  }
  return jump(g);
}

/** Onde o Guará está agora (no meio do pulo, num arco). */
export function guaraPoint(g: Game): Point & { air: number } {
  const to = g.path[g.at];
  if (!g.hop) {
    return { ...to, air: 0 };
  }
  const from = g.path[g.hop.from];
  const k = Math.min(1, g.hop.t / RULES.hopTime);
  const air = Math.sin(k * Math.PI);
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k - air * g.stoneRadius * 1.6,
    air,
  };
}

export function step(g: Game, frame: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, 0.05);
  g.clock += dt;
  g.timeLeft = Math.max(0, g.timeLeft - dt);
  g.wobble = Math.max(0, g.wobble - dt);
  if (g.hop) {
    g.hop.t += dt;
    if (g.hop.t >= RULES.hopTime) {
      g.hop = null;
    }
  }
  const beat = Math.floor((g.clock - RULES.musicLead) / RULES.beat);
  if (beat > g.beatIndex) {
    g.beatIndex = beat;
    g.events.push({ kind: 'beat', index: beat });
  }
  if (g.at === g.path.length - 1 && !g.hop && !partying(g)) {
    // a festa acabou: riacho novo, com mais pedras
    g.path = buildPath(g, RULES.startStones + RULES.moreStones * g.crossings, rng);
    g.at = 0;
  }
  if (g.timeLeft <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'timeUp' });
  }
}
