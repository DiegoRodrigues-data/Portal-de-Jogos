// Motor do Dominó de Pedras: pedras em pé numa trilha de casas; empurrada a primeira,
// cada pedra que cai derruba a próxima ao alcance dela, até o sino ao lado do Guará.
// Falta pedra em alguns lugares: arraste as pedras soltas para as casas livres e aperte
// "Empurrar". TypeScript puro; o desenho fica em render.ts.
//
// Regras: a pedra de altura h (1 a 3 casas) alcança as h casas à frente e derruba a
// primeira pedra em pé que estiver ali — se ela não for pesada demais (altura até h + 1).
// Sem pedra ao alcance, ela cai deitada; se o sino estiver ao alcance, ele toca e a fase
// está vencida. As casas de lama não aceitam pedra. Cada fase é gerada com a semente da
// partida a partir de uma corrente que funciona (então sempre há solução, conferida por
// busca); a corrente inicial, só com as pedras fixas, nunca chega ao sino. Estrelas pelas
// tentativas: acertar no primeiro empurrão, 3; no segundo, 2; depois, 1.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { touchZones } from '../shared/screens';
import { fitBoard } from './board';

export type Phase = 'start' | 'playing' | 'paused' | 'won';

export type Stage = {
  /** Comprimento aproximado da trilha (casas). */
  length: number;
  /** Pedras da corrente que ficam soltas (para pôr) e pedras soltas a mais, que não fazem falta. */
  loose: number;
  decoys: number;
  /** Casas de lama. */
  mud: number;
};

export const RULES = {
  stages: [
    { length: 7, loose: 1, decoys: 0, mud: 0 },
    { length: 8, loose: 1, decoys: 1, mud: 1 },
    { length: 10, loose: 2, decoys: 0, mud: 2 },
    { length: 11, loose: 2, decoys: 1, mud: 2 },
    { length: 12, loose: 3, decoys: 0, mud: 3 },
    { length: 13, loose: 3, decoys: 1, mud: 3 },
    { length: 15, loose: 3, decoys: 1, mud: 4 },
    { length: 16, loose: 4, decoys: 1, mud: 4 },
  ] as Stage[],
  maxHeight: 3,
  tries: 300,
  /** Segundos para uma pedra ir de em pé a deitada. */
  fallTime: 0.42,
  /** Depois que a corrente para: tempo de ver o resultado. */
  afterRun: 1.1,
  solvedPause: 1.2,
  starPoints: 100,
  /** A cena em células: trilha + 2 de largura; 6 de altura (céu, pedras, chão e o cesto). */
  sceneRows: 6,
  /** Chão a tantas células do alto da cena; o cesto das pedras soltas fica embaixo dele. */
  ground: 3.7,
  trayY: 1.35,
  maxCell: 72,
  minCell: 30,
  margin: 8,
  hud: { width: 230, height: 168 },
  button: { width: 150, height: 50 },
  herGap: 12,
  maxDt: 0.05,
};

/** Pedra fixa da trilha (a primeira, em 0, é a que o Guará empurra). */
export type Rock = { pos: number; h: number };

export type Board = {
  /** Casas 0..slots-1; o sino fica na casa `slots`. */
  slots: number;
  fixed: Rock[];
  /** Alturas das pedras soltas. */
  tray: number[];
  /** 1 = lama. */
  mud: Uint8Array;
  /** Uma solução: casa de cada pedra solta (null: fica no cesto). */
  solution: (number | null)[];
};

/** Pedra durante a corrente: ângulo (0 em pé, 90° deitada) e o que está acontecendo. */
export type RunStone = Rock & {
  angle: number;
  state: 'up' | 'falling' | 'leaning' | 'down';
  /** Ângulo em que ela encosta no que vem à frente (ou 90°). */
  stopAt: number;
  /** O que ela vai derrubar: índice da pedra, 'bell' ou null (cai deitada). */
  target: number | 'bell' | null;
  /** O alvo é pesado demais: ela encosta e a corrente para. */
  blocked: boolean;
};

export type Run = {
  stones: RunStone[];
  /** O sino tocou. */
  bell: boolean;
  /** Tempo depois que a corrente parou (null: ainda andando). */
  ended: number | null;
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'place' }
  | { kind: 'lift' }
  | { kind: 'push' }
  | { kind: 'topple'; pos: number }
  | { kind: 'heavy' }
  | { kind: 'ring' }
  | { kind: 'fail' }
  | { kind: 'solved'; stars: number; tries: number }
  | { kind: 'level'; level: number }
  | { kind: 'won' };

export type Game = {
  phase: Phase;
  width: number;
  height: number;
  her: Box;
  hud: Box;
  avoid: Box[];
  seed: number;
  level: number;
  board: Board;
  /** Casa de cada pedra solta (null: no cesto). */
  placed: (number | null)[];
  /** Pedra solta escolhida pelo teclado e a casa do cursor. */
  pick: number;
  cursor: number;
  run: Run | null;
  tries: number;
  triesTotal: number;
  stars: number[];
  score: number;
  solved: number;
  time: number;
  levelTime: number;
  /** A cena: lado da célula (uma casa) e canto de cima à esquerda (px da arena). */
  cell: number;
  ox: number;
  oy: number;
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const levelCount = () => RULES.stages.length;

/** A fase ajustada pela idade: para os menores, trilhas mais curtas e menos pedras para pôr. */
export function stageFor(level: number, tuning: AgeTuning = NO_TUNING): Stage {
  const s = RULES.stages[Math.max(0, Math.min(RULES.stages.length - 1, level - 1))];
  if (tuning.size <= 1) {
    return s;
  }
  const k = tuning.size;
  return {
    length: Math.max(6, Math.round(s.length / k)),
    loose: Math.max(1, Math.round(s.loose / k)),
    decoys: Math.floor(s.decoys / k),
    mud: Math.round(s.mud / k),
  };
}

/** As pedras em pé (fixas e as soltas que foram postas), em ordem na trilha. */
export function standing(b: Board, placed: (number | null)[]): Rock[] {
  const list = [...b.fixed];
  placed.forEach((pos, i) => {
    if (pos !== null) {
      list.push({ pos, h: b.tray[i] });
    }
  });
  return list.sort((a, c) => a.pos - c.pos);
}

/** O que a pedra `i` derruba: a primeira ao alcance (ou o sino), e se é pesada demais. */
function targetOf(
  b: Board,
  rocks: Rock[],
  i: number,
): { target: number | 'bell' | null; d: number; blocked: boolean } {
  const r = rocks[i];
  const next = i + 1 < rocks.length && rocks[i + 1].pos - r.pos <= r.h ? i + 1 : -1;
  if (next >= 0) {
    return { target: next, d: rocks[next].pos - r.pos, blocked: rocks[next].h > r.h + 1 };
  }
  if (b.slots - r.pos <= r.h) {
    return { target: 'bell', d: b.slots - r.pos, blocked: false };
  }
  return { target: null, d: r.h, blocked: false };
}

/** A corrente com as pedras soltas em `placed`: chega ao sino? E quantas caem. */
export function simulate(b: Board, placed: (number | null)[]): { bell: boolean; fallen: number } {
  const rocks = standing(b, placed);
  let i = 0;
  let fallen = 1;
  for (;;) {
    const t = targetOf(b, rocks, i);
    if (t.target === 'bell') {
      return { bell: true, fallen };
    }
    if (t.target === null || t.blocked) {
      return { bell: false, fallen };
    }
    i = t.target;
    fallen += 1;
  }
}

/** Casas onde cabe uma pedra solta: sem lama e sem pedra fixa (a casa 0 é do empurrão). */
export function freeSlots(b: Board): number[] {
  const taken = new Set(b.fixed.map((r) => r.pos));
  return Array.from({ length: b.slots }, (_, i) => i).filter((i) => i > 0 && !b.mud[i] && !taken.has(i));
}

/** Busca uma arrumação que vence (cada pedra solta numa casa livre ou no cesto); null se não há. */
export function solve(b: Board): (number | null)[] | null {
  const slots = freeSlots(b);
  const placed: (number | null)[] = b.tray.map(() => null);
  const used = new Set<number>();
  const go = (k: number): boolean => {
    if (k === b.tray.length) {
      return simulate(b, placed).bell;
    }
    for (const s of [null, ...slots]) {
      if (s !== null && used.has(s)) {
        continue;
      }
      placed[k] = s;
      if (s !== null) {
        used.add(s);
      }
      if (go(k + 1)) {
        return true;
      }
      if (s !== null) {
        used.delete(s);
      }
    }
    placed[k] = null;
    return false;
  };
  return go(0) ? [...placed] : null;
}

const randInt = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

function shuffle<T>(list: T[], rng: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Gera a trilha de uma fase: uma corrente que chega ao sino (cada pedra alcança a
 * seguinte e não é mais leve que ela menos 1), da qual saem `loose` pedras para o cesto.
 */
export function generateBoard(stage: Stage, rng: () => number): Board {
  let last: Board | null = null;
  for (let tries = 0; tries < RULES.tries; tries++) {
    const chain: Rock[] = [{ pos: 0, h: randInt(rng, 1, 2) }];
    for (;;) {
      const p = chain[chain.length - 1];
      if (p.pos + p.h >= stage.length && chain.length > stage.loose + 1) {
        break;
      }
      const h = randInt(rng, 1, Math.min(RULES.maxHeight, p.h + 1));
      const d = randInt(rng, Math.max(1, p.h - 1), p.h);
      chain.push({ pos: p.pos + d, h });
    }
    const end = chain[chain.length - 1];
    // o sino ao alcance da última, e a trilha com pelo menos o comprimento da fase
    const slots = end.pos + randInt(rng, Math.max(1, Math.min(end.h, stage.length - end.pos)), end.h);
    // as soltas: pedras do meio da corrente (nunca a primeira)
    const looseIdx = new Set(shuffle([...chain.keys()].slice(1), rng).slice(0, stage.loose));
    const fixed = chain.filter((_, i) => !looseIdx.has(i));
    const loose = chain.filter((_, i) => looseIdx.has(i));
    const decoys = Array.from({ length: stage.decoys }, () => randInt(rng, 1, RULES.maxHeight));
    const order = shuffle(
      [
        ...loose.map((r) => ({ h: r.h, pos: r.pos as number | null })),
        ...decoys.map((h) => ({ h, pos: null })),
      ],
      rng,
    );
    const mud = new Uint8Array(slots);
    const chainPos = new Set(chain.map((r) => r.pos));
    const empty = shuffle(
      Array.from({ length: slots }, (_, i) => i).filter((i) => i > 0 && !chainPos.has(i)),
      rng,
    );
    for (const i of empty.slice(0, stage.mud)) {
      mud[i] = 1;
    }
    const b: Board = { slots, fixed, tray: order.map((o) => o.h), mud, solution: order.map((o) => o.pos) };
    last = b;
    // só com as fixas a corrente não pode chegar; e a solução tem de funcionar
    if (
      !simulate(
        b,
        b.tray.map(() => null),
      ).bell &&
      simulate(b, b.solution).bell
    ) {
      return b;
    }
  }
  return last!;
}

/** Estrelas pelas tentativas (empurrões). */
export function starsFor(tries: number): number {
  return tries <= 1 ? 3 : tries === 2 ? 2 : 1;
}

/** Só a barra de cima do portal (o jogo se toca direto). */
export function portalBlocks(width: number, height: number, scale: number): Box[] {
  return [touchZones(width, height, scale, { left: 0, right: 0 }).bar];
}

function blocks(g: Game): Box[] {
  const m = RULES.herGap;
  return [
    { x: g.her.x - m, y: g.her.y - m, width: g.her.width + 2 * m, height: g.her.height + 2 * m },
    g.hud,
    ...g.avoid,
  ];
}

/** Põe a cena (trilha, sino e cesto) no maior espaço livre. */
export function placeScene(g: Game) {
  const f = fitBoard(
    g.width,
    g.height,
    blocks(g),
    g.board.slots + 2,
    RULES.sceneRows,
    RULES.margin,
    RULES.maxCell,
  );
  g.cell = f.cell;
  g.ox = f.ox;
  g.oy = f.oy;
}

/** Linha do chão (px da arena). */
export const groundY = (g: Game) => g.oy + RULES.ground * g.cell;
/** Centro da casa `i` (o sino é a casa `slots`). */
export const slotX = (g: Game, i: number) => g.ox + (i + 1.5) * g.cell;

/** Centro da pedra solta `i` no cesto, onde ela fica deitada (px da arena). */
export function trayPoint(g: Game, i: number): { x: number; y: number } {
  const n = g.board.tray.length;
  const span = Math.min(2.1, g.board.slots / Math.max(1, n));
  const x = g.ox + (g.board.slots + 2) * g.cell * 0.5 + (i - (n - 1) / 2) * span * g.cell;
  return { x, y: groundY(g) + RULES.trayY * g.cell };
}

/** Escala das pedras deitadas no cesto. */
export const TRAY_SCALE = 0.6;
/** Espessura de uma pedra, em casas. */
export const THICK = 0.34;

/** Caixa da pedra solta `i` onde ela está (cesto ou trilha), para pegar com o dedo. */
export function looseBox(g: Game, i: number): Box {
  const h = g.board.tray[i];
  const pos = g.placed[i];
  if (pos === null) {
    const p = trayPoint(g, i);
    const w = Math.max(g.cell, h * g.cell * 0.96 * TRAY_SCALE);
    const hh = g.cell * 0.9;
    return { x: p.x - w / 2, y: p.y - hh / 2, width: w, height: hh };
  }
  const w = g.cell * 0.9;
  const hh = h * g.cell;
  return { x: slotX(g, pos) - w / 2, y: groundY(g) - hh, width: w, height: hh + g.cell * 0.2 };
}

/** A pedra solta sob o ponto (px da arena), ou -1. */
export function looseAt(g: Game, px: number, py: number): number {
  for (let i = 0; i < g.board.tray.length; i++) {
    const b = looseBox(g, i);
    if (px >= b.x && px <= b.x + b.width && py >= b.y && py <= b.y + b.height) {
      return i;
    }
  }
  return -1;
}

/** A casa livre mais perto do ponto, se ele estiver sobre a trilha (null fora dela). */
export function slotAt(g: Game, px: number, py: number): number | null {
  const gy = groundY(g);
  if (py < gy - (RULES.maxHeight + 0.4) * g.cell || py > gy + 0.6 * g.cell) {
    return null;
  }
  const i = Math.round((px - g.ox) / g.cell - 1.5);
  return i >= 1 && i < g.board.slots ? i : null;
}

/** Botão Empurrar, no placar. */
export function pushButton(g: Game): Box {
  const { width, height } = RULES.button;
  return { x: g.hud.x + 20, y: g.hud.y + g.hud.height - height - 10, width, height };
}

function hudFor(width: number, her: Box): Box {
  const herRight = her.x + her.width / 2 > width / 2;
  const w = Math.min(RULES.hud.width, width / 2);
  return { x: herRight ? 0 : width - w, y: 0, width: w, height: RULES.hud.height };
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  avoid: Box[] = [],
  tuning: AgeTuning = NO_TUNING,
): Game {
  const g = {
    phase: 'start',
    width,
    height,
    her,
    hud: hudFor(width, her),
    avoid,
    seed: 1,
    level: 1,
    pick: 0,
    cursor: 1,
    run: null,
    tries: 0,
    triesTotal: 0,
    stars: [],
    score: 0,
    solved: 0,
    time: 0,
    levelTime: 0,
    cell: 0,
    ox: 0,
    oy: 0,
    tuning,
    events: [],
  } as unknown as Game;
  loadLevel(g, 1);
  g.events.length = 0;
  return g;
}

export function resizeGame(g: Game, width: number, height: number, her: Box, avoid: Box[] = []) {
  Object.assign(g, { width, height, her, avoid, hud: hudFor(width, her) });
  placeScene(g);
}

function loadLevel(g: Game, level: number) {
  g.level = level;
  g.board = generateBoard(stageFor(level, g.tuning), mulberry32(g.seed * 41 + level * 15485863));
  g.placed = g.board.tray.map(() => null);
  g.pick = 0;
  g.cursor = 1;
  g.run = null;
  g.tries = 0;
  g.solved = 0;
  g.levelTime = 0;
  placeScene(g);
}

export function startMatch(g: Game, seed: number) {
  g.seed = seed;
  g.phase = 'playing';
  g.stars = [];
  g.score = 0;
  g.time = 0;
  g.triesTotal = 0;
  g.events = [{ kind: 'start' }];
  loadLevel(g, 1);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

const canArrange = (g: Game) => g.phase === 'playing' && !g.run && g.solved === 0;

/** A casa está livre para a pedra solta `i`? */
export function canPlace(g: Game, i: number, slot: number): boolean {
  if (slot < 1 || slot >= g.board.slots || g.board.mud[slot]) {
    return false;
  }
  if (g.board.fixed.some((r) => r.pos === slot)) {
    return false;
  }
  return g.placed.every((p, k) => k === i || p !== slot);
}

/** Põe a pedra solta `i` na casa `slot` (null: volta para o cesto). Devolve se pôs. */
export function place(g: Game, i: number, slot: number | null): boolean {
  if (!canArrange(g) || i < 0 || i >= g.placed.length) {
    return false;
  }
  if (slot === null) {
    if (g.placed[i] !== null) {
      g.placed[i] = null;
      g.events.push({ kind: 'lift' });
    }
    return true;
  }
  if (!canPlace(g, i, slot)) {
    return false;
  }
  g.placed[i] = slot;
  g.events.push({ kind: 'place' });
  return true;
}

/** Teclado: escolhe a pedra solta (±1). */
export function choose(g: Game, delta: number) {
  const n = g.board.tray.length;
  if (n > 0) {
    g.pick = (g.pick + delta + n) % n;
  }
}

/** Teclado: anda o cursor pelas casas. */
export function moveCursor(g: Game, delta: number) {
  g.cursor = Math.max(1, Math.min(g.board.slots - 1, g.cursor + delta));
}

/** Teclado (espaço): põe a escolhida no cursor, ou devolve ao cesto a que estiver ali. */
export function toggleAtCursor(g: Game) {
  const there = g.placed.findIndex((p) => p === g.cursor);
  if (there >= 0) {
    place(g, there, null);
    g.pick = there;
  } else {
    place(g, g.pick, g.cursor);
  }
}

function runStone(r: Rock): RunStone {
  return { ...r, angle: 0, state: 'up', stopAt: 90, target: null, blocked: false };
}

/** Empurrar: a primeira pedra começa a cair. */
export function push(g: Game) {
  if (!canArrange(g)) {
    return;
  }
  g.tries += 1;
  g.triesTotal += 1;
  const rocks = standing(g.board, g.placed);
  const stones = rocks.map(runStone);
  g.run = { stones, bell: false, ended: null };
  g.events.push({ kind: 'push' });
  topple(g, 0);
}

function topple(g: Game, i: number) {
  const run = g.run!;
  const s = run.stones[i];
  const t = targetOf(g.board, run.stones, i);
  s.state = 'falling';
  s.target = t.target;
  s.blocked = t.blocked;
  s.stopAt = t.target === null ? 90 : (Math.asin(Math.min(1, t.d / s.h)) * 180) / Math.PI;
  g.events.push({ kind: 'topple', pos: s.pos });
}

function endRun(g: Game, bell: boolean) {
  const run = g.run!;
  run.ended = 0;
  run.bell = bell;
  g.events.push({ kind: bell ? 'ring' : 'fail' });
}

/** A pedra que está caindo agora (a frente da corrente), para o olhar dele. */
export function frontPoint(g: Game): { x: number; y: number } | null {
  const run = g.run;
  if (!run) {
    return null;
  }
  const s = [...run.stones].reverse().find((k) => k.state !== 'up') ?? run.stones[0];
  return { x: slotX(g, s.pos), y: groundY(g) - s.h * g.cell * 0.5 };
}

export function step(g: Game, frame: number) {
  if (g.phase !== 'playing') {
    return;
  }
  const dt = Math.min(frame, RULES.maxDt);
  g.time += dt;
  g.levelTime += dt;
  if (g.solved > 0) {
    // festa com as pedras caídas e o sino tocando
    g.solved = Math.max(0, g.solved - dt);
    if (g.solved === 0) {
      if (g.level >= levelCount()) {
        g.phase = 'won';
        g.events.push({ kind: 'won' });
      } else {
        loadLevel(g, g.level + 1);
        g.events.push({ kind: 'level', level: g.level });
      }
    }
    return;
  }
  const run = g.run;
  if (run) {
    if (run.ended === null) {
      const speed = (90 / RULES.fallTime) * g.tuning.pace;
      for (let i = 0; i < run.stones.length; i++) {
        const s = run.stones[i];
        if (s.state !== 'falling') {
          continue;
        }
        s.angle = Math.min(s.stopAt, s.angle + speed * dt);
        if (s.angle < s.stopAt) {
          continue;
        }
        s.state = s.stopAt >= 90 ? 'down' : 'leaning';
        if (s.target === 'bell') {
          endRun(g, true);
        } else if (s.target === null) {
          endRun(g, false);
        } else if (s.blocked) {
          g.events.push({ kind: 'heavy' });
          endRun(g, false);
        } else {
          topple(g, s.target);
        }
      }
    } else {
      run.ended += dt;
      if (run.ended >= RULES.afterRun) {
        if (run.bell) {
          const stars = starsFor(g.tries);
          g.stars.push(stars);
          g.score += stars * RULES.starPoints;
          g.solved = RULES.solvedPause;
          g.events.push({ kind: 'solved', stars, tries: g.tries });
        } else {
          // as pedras voltam a ficar em pé, no mesmo lugar: arrume e tente de novo
          g.run = null;
        }
      }
    }
  }
}
