// Motor do Labirinto Cronometrado: labirinto perfeito gerado com semente que cobre a
// área de trabalho inteira, um marcador que anda célula a célula, a chave e a porta
// de saída. TypeScript puro (sem React nem desenho), testado com node --test. O
// estado é mutado no lugar e a única aleatoriedade (o labirinto) vem de
// mulberry32(seed).
//
// Regras: depois da contagem 3-2-1, ande da entrada até a chave (a célula mais
// distante da entrada) e dela até a saída. A porta só abre com a chave: sem ela, a
// célula da saída é só mais uma célula. Não há derrota (um limite de tempo opcional
// fica em RULES, desligado); o resultado é o tempo.
//
// Tela inteira: o nível define o número de linhas (9, 11, 13... até `RULES.rows.max`);
// a célula é quadrada, com a altura da tela dividida pelas linhas, e as colunas são as
// que cabem na largura. O labirinto contorna ela e o placar: as células sob a caixa
// dela (com `herPad` células de folga) e sob o placar não existem, e o contorno delas
// é parede (ela vira um bloco fechado dentro do labirinto). No toque, os cantos de baixo
// com os botões (`avoid`) também ficam fora. O labirinto é gerado só
// sobre as células que sobram (a maior região conexa delas; ilhas soltas, que só
// apareceriam numa janela muito estreita, ficam de fora).
//
// Entrada e saída: a entrada é o canto livre da grade mais longe dela (com ela embaixo
// à direita e o placar em cima à esquerda, o canto de baixo à esquerda); a saída é o
// canto livre mais longe da entrada (o de cima, do lado dela: ela torce ao lado da
// porta). Sem canto livre, vale a célula livre mais longe. A semente reproduz o mesmo
// labirinto no mesmo layout (tamanho da tela, lugar dela e nível); com ela noutro
// lugar, "Repetir" dá outro labirinto. Por isso o recorde é por número de linhas, e
// telas de proporções diferentes têm um pouco mais ou menos colunas.
//
// Movimento: o lógico é instantâneo (a célula muda no passo) e só o desenho interpola
// entre as células; segurar a tecla dá um passo a cada `stepTime`, e o primeiro passo
// sai na hora em que a tecla desce (`nudge`), mesmo num toque rápido que solte antes
// do próximo quadro.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import { mulberry32 } from '../shared/random';
import { touchZones } from '../shared/screens';

export type Phase = 'start' | 'countdown' | 'playing' | 'paused' | 'won' | 'over';

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };

/** Direções: 0 cima, 1 direita, 2 baixo, 3 esquerda. Bit `1 << d` aberto = passagem. */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;

export type Input = { up: boolean; down: boolean; left: boolean; right: boolean };

export type Cell = { x: number; y: number };

export type Player = {
  /** Célula lógica (é ela que conta para chave, saída e paredes). */
  x: number;
  y: number;
  /** De onde o desenho está vindo e quanto do deslize já andou (0..1). */
  fromX: number;
  fromY: number;
  slide: number;
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'go' }
  | { kind: 'step' }
  | { kind: 'key' }
  | { kind: 'locked' }
  | { kind: 'win'; time: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  /** Fase para onde a pausa volta (contagem ou jogo). */
  resume: 'countdown' | 'playing';
  /** Tamanho da arena (a tela inteira) em pixels. */
  width: number;
  height: number;
  /** Ela e o placar, em coordenadas da arena: o labirinto passa em volta. */
  her: Box;
  hud: Box;
  /** Outros cantos que o labirinto contorna (os botões de toque, no celular e no tablet). */
  avoid: Box[];
  /** Lado da célula em pixels e onde a grade começa na arena. */
  cell: number;
  ox: number;
  oy: number;
  cols: number;
  rows: number;
  seed: number;
  /** 1 = a célula existe no labirinto; 0 = atrás dela, sob o placar ou ilha solta. */
  allowed: Uint8Array;
  /** Quantas células existem. */
  cells: number;
  /** Passagens de cada célula (bits de `Dir`), linha a linha. */
  open: Uint8Array;
  /** Células por onde o marcador já passou (rastro). */
  visited: Uint8Array;
  entry: Cell;
  exit: Cell;
  /** Borda da saída onde a porta fica (a de fora da grade), ou null se a saída não estiver na borda. */
  doorSide: Dir | null;
  key: Cell;
  hasKey: boolean;
  player: Player;
  /** Segundos de partida (só conta jogando; a contagem e a pausa não entram). */
  time: number;
  /** Segundos que faltam da contagem 3-2-1. */
  countdown: number;
  /** Até o próximo passo com a tecla segurada; 0 = a próxima tecla anda na hora. */
  stepWait: number;
  /** Última direção apertada: tem preferência quando há mais de uma segurada. */
  lastDir: Dir | null;
  moves: number;
  /** Ajuste pela idade de quem joga (shared/age): para os menores o marcador anda mais devagar com a tecla segurada (não passa do ponto) e o tempo-limite, se houver, cresce. */
  tuning: AgeTuning;
  /** Menor número de passos da entrada à chave e dela à saída. */
  shortest: number;
  /** Segundos desde que algo aconteceu, para os efeitos do desenho. */
  keyAt: number;
  lockedAt: number;
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo. */
export const RULES = {
  /** Linhas da grade: o nível 1 tem `start`, cada "Próximo nível" soma `step`, até `max`. */
  rows: { start: 9, step: 2, max: 25 },
  edge: 10, // px livres em volta da grade, para a parede da borda aparecer
  herPad: 1, // células de folga em volta da caixa dela
  minShare: 0.25, // se sobrar menos que isso da grade (janela minúscula), ignora ela e o placar
  stepTime: 0.11, // s entre passos com a tecla segurada
  slideTime: 0.09, // s do deslize visual de uma célula para a outra (menor que stepTime)
  countdown: 3, // s da contagem 3-2-1
  timeLimit: 0, // s; 0 desliga (sem derrota)
} as const;

export const idx = (g: { cols: number }, x: number, y: number) => y * g.cols + x;

/**
 * Labirinto perfeito por backtracking (busca em profundidade com pilha explícita),
 * só sobre as células `allowed` (que precisam ser conexas): todas ligadas, sem ciclos,
 * logo (células − 1) passagens. Sem `allowed`, usa a grade toda.
 */
export function generateMaze(
  cols: number,
  rows: number,
  rng: () => number,
  allowed?: Uint8Array,
): Uint8Array {
  const n = cols * rows;
  const ok = allowed ?? new Uint8Array(n).fill(1);
  const open = new Uint8Array(n);
  const seen = new Uint8Array(n);
  const stack = new Int32Array(n);
  const options = [0, 0, 0, 0];
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += ok[i];
  }
  if (total === 0) {
    return open;
  }
  // começa numa célula permitida sorteada
  let first = Math.floor(rng() * total);
  let start = 0;
  for (; start < n; start++) {
    if (ok[start] && first-- === 0) {
      break;
    }
  }
  let top = 0;
  stack[top++] = start;
  seen[start] = 1;
  while (top > 0) {
    const c = stack[top - 1];
    const x = c % cols;
    const y = (c - x) / cols;
    let k = 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && ok[ny * cols + nx] && !seen[ny * cols + nx]) {
        options[k++] = d;
      }
    }
    if (k === 0) {
      top--;
      continue;
    }
    const d = options[Math.floor(rng() * k)];
    const next = (y + DY[d]) * cols + x + DX[d];
    open[c] |= 1 << d;
    open[next] |= 1 << ((d + 2) % 4);
    seen[next] = 1;
    stack[top++] = next;
  }
  return open;
}

/** Distância (em passos) de `from` a cada célula; -1 onde não se chega. */
export function distances(open: Uint8Array, cols: number, rows: number, from: Cell): Int32Array {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = new Int32Array(cols * rows);
  let head = 0;
  let tail = 0;
  const start = from.y * cols + from.x;
  dist[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const c = queue[head++];
    const x = c % cols;
    const y = (c - x) / cols;
    for (let d = 0; d < 4; d++) {
      if (open[c] & (1 << d)) {
        const n = (y + DY[d]) * cols + x + DX[d];
        if (dist[n] < 0) {
          dist[n] = dist[c] + 1;
          queue[tail++] = n;
        }
      }
    }
  }
  return dist;
}

/** Segundos entre passos com a tecla segurada: `stepTime` dividido pelo ritmo da idade. */
export const stepTimeFor = (tuning: AgeTuning = NO_TUNING) => RULES.stepTime / tuning.pace;
/** Deslize visual de uma célula para a outra, no mesmo ritmo (continua menor que o passo). */
export const slideTimeFor = (tuning: AgeTuning = NO_TUNING) => RULES.slideTime / tuning.pace;
/** Tempo-limite (0 = sem derrota), alongado para os menores. */
export const timeLimitFor = (tuning: AgeTuning = NO_TUNING) => RULES.timeLimit * tuning.time;

/** Linhas do próximo nível, até o teto. */
export function nextRows(rows: number) {
  return Math.min(RULES.rows.max, rows + RULES.rows.step);
}

export const atMaxRows = (rows: number) => rows >= RULES.rows.max;
export const levelOf = (rows: number) => Math.round((rows - RULES.rows.start) / RULES.rows.step) + 1;

function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Os botões de toque do Labirinto (a cruz direcional embaixo à esquerda), para `touchZones`. */
export const TOUCH_CORNERS = { left: 'dpad', right: 0 } as const;

/**
 * Cantos de baixo que os botões de toque do portal cobrem (`touchZones`), em pixels do
 * jogo, até metade da área em cada direção. `scale` é a redução com que o portal mostra
 * a área (os botões não encolhem com ela).
 */
export function touchCorners(width: number, height: number, scale: number): Box[] {
  const z = touchZones(width, height, scale, TOUCH_CORNERS);
  return [z.left, z.right]
    .filter((b): b is Box => b !== null)
    .map((b) => {
      const w = Math.min(width / 2, b.width);
      const h = Math.min(height / 2, b.height);
      return { x: b.x === 0 ? 0 : width - w, y: height - h, width: w, height: h };
    });
}

/**
 * Grade para a arena: célula quadrada pela altura, colunas pela largura, e quais
 * células existem (fora dela, com folga, e fora do placar; só a maior região conexa).
 */
export function buildGrid(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  rows: number,
  avoid: Box[] = [],
) {
  const cell = Math.max(4, (height - 2 * RULES.edge) / rows);
  const cols = Math.max(2, Math.floor((width - 2 * RULES.edge) / cell));
  const ox = (width - cols * cell) / 2;
  const oy = (height - rows * cell) / 2;
  const n = cols * rows;
  const pad = RULES.herPad * cell;
  const herZone = {
    x: her.x - pad,
    y: her.y - pad,
    width: her.width + 2 * pad,
    height: her.height + 2 * pad,
  };
  const free = new Uint8Array(n);
  const box = { x: 0, y: 0, width: cell, height: cell };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      box.x = ox + x * cell;
      box.y = oy + y * cell;
      free[y * cols + x] =
        overlaps(box, herZone) || overlaps(box, hud) || avoid.some((a) => overlaps(box, a)) ? 0 : 1;
    }
  }
  // maior região conexa das células livres
  const region = new Int32Array(n).fill(-1);
  const queue = new Int32Array(n);
  let bestRegion = -1;
  let bestSize = 0;
  for (let s = 0, id = 0; s < n; s++) {
    if (!free[s] || region[s] >= 0) {
      continue;
    }
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    region[s] = id;
    while (head < tail) {
      const c = queue[head++];
      const x = c % cols;
      const y = (c - x) / cols;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d];
        const ny = y + DY[d];
        const m = ny * cols + nx;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && free[m] && region[m] < 0) {
          region[m] = id;
          queue[tail++] = m;
        }
      }
    }
    if (tail > bestSize) {
      bestSize = tail;
      bestRegion = id;
    }
    id++;
  }
  const allowed = new Uint8Array(n);
  if (bestSize < n * RULES.minShare) {
    // ela e o placar tomam quase tudo (janela pequena): o labirinto usa a grade toda
    allowed.fill(1);
    return { cell, cols, ox, oy, allowed, cells: n };
  }
  for (let i = 0; i < n; i++) {
    allowed[i] = region[i] === bestRegion ? 1 : 0;
  }
  return { cell, cols, ox, oy, allowed, cells: bestSize };
}

// Célula permitida, entre os cantos da grade (ou, sem canto livre, entre todas), mais
// longe do ponto (x, y) em pixels; `except` fica de fora. Um canto de baixo sob os
// botões de toque vale pela primeira célula acima deles.
function farthestFrom(g: Game, px: number, py: number, except: Cell | null): Cell {
  const underButtons = (x: number, y: number) =>
    !g.allowed[idx(g, x, y)] &&
    g.avoid.some((a) =>
      overlaps({ x: g.ox + x * g.cell, y: g.oy + y * g.cell, width: g.cell, height: g.cell }, a),
    );
  const lift = (x: number) => {
    let y = g.rows - 1;
    while (y > 0 && underButtons(x, y)) {
      y--;
    }
    return { x, y };
  };
  const corners: Cell[] = [{ x: 0, y: 0 }, { x: g.cols - 1, y: 0 }, lift(0), lift(g.cols - 1)];
  const score = (c: Cell) => Math.hypot(g.ox + (c.x + 0.5) * g.cell - px, g.oy + (c.y + 0.5) * g.cell - py);
  const usable = (c: Cell) =>
    g.allowed[idx(g, c.x, c.y)] === 1 && !(except && c.x === except.x && c.y === except.y);
  let best: Cell | null = null;
  for (const c of corners) {
    if (usable(c) && (!best || score(c) > score(best))) {
      best = c;
    }
  }
  if (best) {
    return best;
  }
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      const c = { x, y };
      if (usable(c) && (!best || score(c) > score(best))) {
        best = c;
      }
    }
  }
  return best ?? { x: 0, y: 0 };
}

/** Jogo na tela inicial. O labirinto só é gerado em `startMatch` (a janela ainda vai crescer). */
export function createGame(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  rows: number = RULES.rows.start,
  avoid: Box[] = [],
  tuning: AgeTuning = NO_TUNING,
): Game {
  return {
    phase: 'start',
    resume: 'playing',
    width,
    height,
    her,
    hud,
    avoid,
    cell: 1,
    ox: 0,
    oy: 0,
    cols: 0,
    rows,
    seed: 0,
    allowed: new Uint8Array(0),
    cells: 0,
    open: new Uint8Array(0),
    visited: new Uint8Array(0),
    entry: { x: 0, y: 0 },
    exit: { x: 0, y: 0 },
    doorSide: null,
    key: { x: 0, y: 0 },
    hasKey: false,
    player: { x: 0, y: 0, fromX: 0, fromY: 0, slide: 1 },
    time: 0,
    countdown: 0,
    stepWait: 0,
    lastDir: null,
    moves: 0,
    shortest: 0,
    keyAt: Infinity,
    lockedAt: Infinity,
    tuning,
    events: [],
  };
}

/**
 * A janela (ou ela) mudou. Antes da partida só guarda; no meio de uma, mantém o
 * labirinto e só reajusta a célula para a grade caber na tela nova.
 */
export function resizeGame(
  g: Game,
  width: number,
  height: number,
  her: Box,
  hud: Box,
  avoid: Box[] = g.avoid,
) {
  g.width = width;
  g.height = height;
  g.her = her;
  g.hud = hud;
  g.avoid = avoid;
  if (g.cols > 0) {
    g.cell = Math.max(4, Math.min((width - 2 * RULES.edge) / g.cols, (height - 2 * RULES.edge) / g.rows));
    g.ox = (width - g.cols * g.cell) / 2;
    g.oy = (height - g.rows * g.cell) / 2;
  }
}

function sideOf(g: Game, c: Cell): Dir | null {
  return c.x === g.cols - 1 ? 1 : c.x === 0 ? 3 : c.y === 0 ? 0 : c.y === g.rows - 1 ? 2 : null;
}

/**
 * Começa (ou recomeça) uma partida com o labirinto da `seed`, com `rows` linhas:
 * grade sobre a arena, entrada no canto livre mais longe dela, saída no canto livre
 * mais longe da entrada, chave na célula mais distante da entrada pelo labirinto
 * (nunca a entrada nem a saída). Vai para a contagem regressiva.
 */
export function startMatch(g: Game, seed: number, rows: number = g.rows) {
  const rng = mulberry32(seed);
  g.seed = seed;
  g.rows = rows;
  const grid = buildGrid(g.width, g.height, g.her, g.hud, rows, g.avoid);
  g.cell = grid.cell;
  g.cols = grid.cols;
  g.ox = grid.ox;
  g.oy = grid.oy;
  g.allowed = grid.allowed;
  g.cells = grid.cells;
  const cols = g.cols;
  g.open = generateMaze(cols, rows, rng, g.allowed);
  g.visited = new Uint8Array(cols * rows);
  g.entry = farthestFrom(g, g.her.x + g.her.width / 2, g.her.y + g.her.height / 2, null);
  g.exit = farthestFrom(g, g.ox + (g.entry.x + 0.5) * g.cell, g.oy + (g.entry.y + 0.5) * g.cell, g.entry);
  g.doorSide = sideOf(g, g.exit);
  const fromEntry = distances(g.open, cols, rows, g.entry);
  const exitIdx = idx(g, g.exit.x, g.exit.y);
  let keyIdx = -1;
  for (let i = 0; i < fromEntry.length; i++) {
    if (i !== exitIdx && fromEntry[i] > 0 && (keyIdx < 0 || fromEntry[i] > fromEntry[keyIdx])) {
      keyIdx = i;
    }
  }
  g.key = { x: keyIdx % cols, y: Math.floor(keyIdx / cols) };
  g.shortest = fromEntry[keyIdx] + distances(g.open, cols, rows, g.key)[exitIdx];
  g.hasKey = false;
  g.player = { x: g.entry.x, y: g.entry.y, fromX: g.entry.x, fromY: g.entry.y, slide: 1 };
  g.visited[idx(g, g.entry.x, g.entry.y)] = 1;
  g.time = 0;
  g.countdown = RULES.countdown;
  g.stepWait = 0;
  g.lastDir = null;
  g.moves = 0;
  g.keyAt = Infinity;
  g.lockedAt = Infinity;
  g.phase = 'countdown';
  g.resume = 'countdown';
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing' || g.phase === 'countdown') {
    g.resume = g.phase;
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = g.resume;
  }
}

/** Há passagem saindo de (x, y) na direção `d`? A borda da grade e as células que não existem são parede. */
export function canMove(g: Game, x: number, y: number, d: Dir) {
  return (g.open[idx(g, x, y)] & (1 << d)) !== 0;
}

// Anda uma célula, se não houver parede; confere chave e saída na chegada.
function move(g: Game, d: Dir): boolean {
  const p = g.player;
  if (!canMove(g, p.x, p.y, d)) {
    return false;
  }
  // o deslize parte de onde o desenho está agora, para não dar tranco
  const t = Math.min(1, p.slide);
  p.fromX = p.fromX + (p.x - p.fromX) * t;
  p.fromY = p.fromY + (p.y - p.fromY) * t;
  p.x += DX[d];
  p.y += DY[d];
  p.slide = 0;
  g.moves += 1;
  g.visited[idx(g, p.x, p.y)] = 1;
  g.events.push({ kind: 'step' });
  if (!g.hasKey && p.x === g.key.x && p.y === g.key.y) {
    g.hasKey = true;
    g.keyAt = 0;
    g.events.push({ kind: 'key' });
  }
  if (p.x === g.exit.x && p.y === g.exit.y) {
    if (g.hasKey) {
      g.phase = 'won';
      g.events.push({ kind: 'win', time: g.time });
    } else {
      g.lockedAt = 0;
      g.events.push({ kind: 'locked' });
    }
  }
  return true;
}

/** A tecla da direção `d` acabou de descer: o primeiro passo sai na hora. */
export function nudge(g: Game, d: Dir) {
  g.lastDir = d;
  if (g.phase === 'playing' && move(g, d)) {
    g.stepWait = stepTimeFor(g.tuning);
  }
}

const HELD_ORDER: Dir[] = [0, 1, 2, 3];

function held(input: Input, d: Dir) {
  return d === 0 ? input.up : d === 1 ? input.right : d === 2 ? input.down : input.left;
}

/** Ponto (em pixels da arena) onde o desenho do marcador está, já interpolado. */
export function playerPoint(g: Game) {
  const p = g.player;
  const t = Math.min(1, p.slide);
  const e = t * (2 - t); // desacelera ao chegar
  const cx = p.fromX + (p.x - p.fromX) * e;
  const cy = p.fromY + (p.y - p.fromY) * e;
  return { x: g.ox + (cx + 0.5) * g.cell, y: g.oy + (cy + 0.5) * g.cell };
}

/** Avança `dt` segundos. Pausado, nada se mexe; na contagem, só ela corre. */
export function step(g: Game, input: Input, dt: number) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  if (g.phase === 'paused' || g.phase === 'start') {
    return;
  }
  // efeitos: o deslize termina e os brilhos envelhecem, também depois da vitória
  g.player.slide += dt / slideTimeFor(g.tuning);
  g.keyAt += dt;
  g.lockedAt += dt;
  if (g.phase === 'countdown') {
    g.countdown -= dt;
    if (g.countdown <= 0) {
      g.countdown = 0;
      g.phase = 'playing';
      g.events.push({ kind: 'go' });
    }
    return;
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const limit = timeLimitFor(g.tuning);
  if (limit > 0 && g.time >= limit) {
    g.time = limit;
    g.phase = 'over';
    g.events.push({ kind: 'over' });
    return;
  }

  // --- tecla segurada: um passo a cada stepTime; a última apertada tem preferência, e se
  // ela der na parede tenta outra segurada (segurar ↑ e → dobra a esquina sozinho)
  const any = input.up || input.down || input.left || input.right;
  if (!any) {
    g.stepWait = 0;
    return;
  }
  g.stepWait -= dt;
  if (g.stepWait > 0) {
    return;
  }
  let moved = g.lastDir !== null && held(input, g.lastDir) && move(g, g.lastDir);
  for (let i = 0; i < 4 && !moved; i++) {
    const d = HELD_ORDER[i];
    if (d !== g.lastDir && held(input, d)) {
      moved = move(g, d);
    }
  }
  // a sobra do quadro passa para o próximo passo (ritmo certo a qualquer fps); parado na
  // parede, a próxima tecla anda na hora
  g.stepWait = moved ? g.stepWait + stepTimeFor(g.tuning) : 0;
}
