// Motor do Campo Minado Orbital. TypeScript puro, testado com node --test; o desenho
// fica em render.ts e o teclado, o mouse e os painéis em index.tsx.
//
// A grade cobre a tela inteira e contorna ela e o placar: as células que encostam no
// corpo dela (herBody) ou na caixa do placar não existem. Não têm mina nem número, não
// entram na contagem dos vizinhos e a cascata não passa por elas, então o campo tem um
// buraco no formato dela.
//
// Regras: abra todas as células sem mina. Cada número diz quantas minas há nas vizinhas
// que existem. A primeira abertura nunca é mina e abre uma área: a célula clicada e as
// vizinhas ficam sem mina. Bandeira impede abrir a célula. Abrir um número com as
// bandeiras certas em volta abre as vizinhas (chord), e uma bandeira errada aí explode.
// O relógio só anda depois da primeira abertura; a pausa o congela, e o desenho esconde
// o campo para ninguém pensar de graça.
//
// Semente: ela sorteia uma ordem das células, e as minas são as primeiras da ordem que
// ficam fora da área segura da primeira abertura. A mesma semente no mesmo layout com a
// mesma primeira abertura dá exatamente o mesmo campo; com outra primeira abertura, só
// as minas que cairiam na área segura mudam de lugar.
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

export type SizeId = 'pequeno' | 'medio' | 'grande';
export const SIZES: SizeId[] = ['pequeno', 'medio', 'grande'];

export const RULES = {
  /** Lado da célula desejado (a grade ajusta para caber na tela) e fração de minas. */
  sizes: {
    pequeno: { cell: 100, density: 0.115 },
    medio: { cell: 68, density: 0.15 },
    grande: { cell: 48, density: 0.18 },
  } as Record<SizeId, { cell: number; density: number }>,
  /** A área segura da primeira abertura: a célula e até oito vizinhas. */
  firstArea: 9,
  /** Células abertas de uma vez para contar como abertura grande e enorme. */
  bigOpen: 10,
  hugeOpen: 30,
  /** Tecla segurada: espera antes de repetir e intervalo entre as repetições (s). */
  repeatDelay: 0.3,
  repeatRate: 0.075,
  /** Onda do desenho: atraso por anel da cascata e por célula de distância da explosão, com teto (s). */
  waveStep: 0.014,
  waveMax: 0.4,
  mineWaveStep: 0.03,
  mineWaveMax: 0.7,
  /** Tempo olhando o campo antes de o painel do fim aparecer e aceitar teclas (s). */
  overPanelDelay: 1.1,
};

export const HIDDEN = 0;
export const OPEN = 1;
export const FLAG = 2;

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'open'; count: number }
  | { kind: 'bigOpen'; count: number }
  | { kind: 'hugeOpen'; count: number }
  | { kind: 'flag' }
  | { kind: 'unflag' }
  | { kind: 'blocked' }
  | { kind: 'boom'; cell: number }
  | { kind: 'win'; time: number };

export type Input = { up: boolean; down: boolean; left: boolean; right: boolean };

export type Grid = {
  /** Lado da célula em pixels e onde a grade começa na arena. */
  cell: number;
  ox: number;
  oy: number;
  cols: number;
  rows: number;
  /** 1 = a célula existe; 0 = buraco (atrás dela ou sob o placar). */
  exists: Uint8Array;
  /** Quantas células existem e quantas minas o campo terá. */
  cells: number;
  mines: number;
};

export type Game = Grid & {
  phase: Phase;
  size: SizeId;
  seed: number;
  /** Tamanho da arena e o que o campo contorna (coordenadas da arena). */
  width: number;
  height: number;
  body: Box;
  /** O placar e outros cantos ocupados (botões do portal): a grade não passa por baixo. */
  hud: Box | Box[];
  /** Ordem das células sorteada pela semente; as minas saem dela. */
  order: number[];
  /** As minas já foram postas (a primeira abertura aconteceu). */
  placed: boolean;
  mine: Uint8Array;
  /** Minas nas vizinhas que existem. */
  count: Uint8Array;
  /** HIDDEN, OPEN ou FLAG. */
  state: Uint8Array;
  opened: number;
  flags: number;
  /** Cursor, sempre numa célula que existe. */
  cx: number;
  cy: number;
  /** Tempo até a próxima repetição da tecla segurada. */
  repeat: number;
  /** Relógio da partida (só anda depois da primeira abertura). */
  time: number;
  /** Relógio do desenho, para a onda de abertura. */
  clock: number;
  /** Quando cada célula aparece aberta (ou a mina aparece) no relógio do desenho. */
  reveal: Float32Array;
  won: boolean;
  exploded: number;
  overAt: number;
  events: EngineEvent[];
};

/**
 * Botões do portal por cima do jogo, em pixels da tela (não mudam com a escala): a barra
 * de cima à direita (pausa, som, tela cheia, sair) e, no toque, o botão 🚩 embaixo à direita.
 */
export const PORTAL_BUTTONS = { bar: { width: 10 + 4 * 46 + 3 * 8 + 8, height: 10 + 46 + 8 }, touch: 14 + 76 + 10 };

/**
 * Cantos que esses botões cobrem, em coordenadas da arena (a arena começa em `arenaX` da
 * janela de `width`×`height` px do jogo, mostrada com a escala `scale`): a grade não passa
 * por baixo deles, senão o toque iria para o botão e não para a casa.
 */
export function portalHoles(width: number, height: number, arenaX: number, scale: number, touch: boolean): Box[] {
  const k = 1 / (scale || 1);
  const { bar, touch: t } = PORTAL_BUTTONS;
  const holes: Box[] = [{ x: width - bar.width * k - arenaX, y: 0, width: bar.width * k, height: bar.height * k }];
  if (touch) {
    holes.push({ x: width - t * k - arenaX, y: height - t * k, width: t * k, height: t * k });
  }
  return holes;
}

const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Minas de um campo com `cells` células: sempre sobra lugar fora da área segura. */
export function mineCount(cells: number, size: SizeId): number {
  return Math.max(0, Math.min(Math.round(cells * RULES.sizes[size].density), cells - RULES.firstArea));
}

/**
 * A grade de um tamanho nesse layout: células quadradas, centrada, sem as células sob ela,
 * o placar e os outros cantos ocupados (`hud` pode ser uma lista de caixas).
 */
export function gridFor(size: SizeId, width: number, height: number, body: Box, hud: Box | Box[]): Grid {
  const holes = Array.isArray(hud) ? hud : [hud];
  const base = RULES.sizes[size].cell;
  const cols = Math.max(1, Math.floor(width / base));
  const rows = Math.max(1, Math.floor(height / base));
  const cell = Math.max(1, Math.floor(Math.min(width / cols, height / rows)));
  const ox = (width - cols * cell) / 2;
  const oy = (height - rows * cell) / 2;
  const exists = new Uint8Array(cols * rows);
  let cells = 0;
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const box = { x: ox + cx * cell, y: oy + cy * cell, width: cell, height: cell };
      if (!overlaps(box, body) && !holes.some((h) => overlaps(box, h))) {
        exists[cy * cols + cx] = 1;
        cells++;
      }
    }
  }
  return { cell, ox, oy, cols, rows, exists, cells, mines: mineCount(cells, size) };
}

/** As vizinhas que existem. */
export function neighbours(g: Pick<Grid, 'cols' | 'rows' | 'exists'>, i: number): number[] {
  const cx = i % g.cols;
  const cy = Math.floor(i / g.cols);
  const out: number[] = [];
  for (let y = Math.max(0, cy - 1); y <= Math.min(g.rows - 1, cy + 1); y++) {
    for (let x = Math.max(0, cx - 1); x <= Math.min(g.cols - 1, cx + 1); x++) {
      const n = y * g.cols + x;
      if (n !== i && g.exists[n]) {
        out.push(n);
      }
    }
  }
  return out;
}

/** Caixa da célula em coordenadas da arena. */
export function cellBox(g: Grid, i: number): Box {
  return { x: g.ox + (i % g.cols) * g.cell, y: g.oy + Math.floor(i / g.cols) * g.cell, width: g.cell, height: g.cell };
}

/** A célula que existe nesse ponto da arena, ou -1. */
export function cellAt(g: Grid, x: number, y: number): number {
  const cx = Math.floor((x - g.ox) / g.cell);
  const cy = Math.floor((y - g.oy) / g.cell);
  if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows) {
    return -1;
  }
  const i = cy * g.cols + cx;
  return g.exists[i] ? i : -1;
}

/** Monta a grade do layout atual, zerada, com a ordem da semente; o cursor começa no meio do lado livre. */
function buildField(g: Game) {
  Object.assign(g, gridFor(g.size, g.width, g.height, g.body, g.hud));
  const n = g.cols * g.rows;
  g.mine = new Uint8Array(n);
  g.count = new Uint8Array(n);
  g.state = new Uint8Array(n);
  g.reveal = new Float32Array(n);
  g.placed = false;
  g.opened = 0;
  g.flags = 0;
  g.exploded = -1;
  g.won = false;
  const order: number[] = [];
  for (let i = 0; i < n; i++) {
    if (g.exists[i]) {
      order.push(i);
    }
  }
  const rng = mulberry32(g.seed);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  g.order = order;
  const herRight = g.body.x + g.body.width / 2 > g.width / 2;
  const fx = g.width * (herRight ? 0.3 : 0.7);
  const fy = g.height / 2;
  let best = Infinity;
  for (const i of order) {
    const b = cellBox(g, i);
    const d = Math.hypot(b.x + b.width / 2 - fx, b.y + b.height / 2 - fy);
    if (d < best) {
      best = d;
      g.cx = i % g.cols;
      g.cy = Math.floor(i / g.cols);
    }
  }
}

export function createGame(width: number, height: number, body: Box, hud: Box | Box[], size: SizeId = 'pequeno'): Game {
  const g = {
    phase: 'start',
    size,
    seed: 1,
    width,
    height,
    body,
    hud,
    cx: 0,
    cy: 0,
    repeat: RULES.repeatDelay,
    time: 0,
    clock: 0,
    overAt: 0,
    events: [],
  } as unknown as Game;
  buildField(g);
  return g;
}

/**
 * A janela cresce depois de o jogo montar. Enquanto não há minas postas a grade é
 * refeita para o layout novo; com um campo em jogo ele é mantido e só reescala para
 * continuar dentro da tela.
 */
export function resizeGame(g: Game, width: number, height: number, body: Box, hud: Box | Box[]) {
  g.width = width;
  g.height = height;
  g.body = body;
  g.hud = hud;
  if (g.phase === 'start' || !g.placed) {
    buildField(g);
    return;
  }
  g.cell = Math.max(1, Math.floor(Math.min(width / g.cols, height / g.rows)));
  g.ox = (width - g.cols * g.cell) / 2;
  g.oy = (height - g.rows * g.cell) / 2;
}

/** No painel de início, a grade de fundo mostra o tamanho escolhido. */
export function selectSize(g: Game, size: SizeId) {
  if (g.phase === 'start') {
    g.size = size;
    buildField(g);
  }
}

/** Começa uma partida: a mesma semente e o mesmo tamanho repetem o campo. */
export function startMatch(g: Game, seed: number, size: SizeId = g.size) {
  g.seed = seed;
  g.size = size;
  buildField(g);
  g.phase = 'playing';
  g.time = 0;
  g.repeat = RULES.repeatDelay;
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Põe as minas nessas células e calcula os números. */
export function setMines(g: Game, cells: number[]) {
  g.mine.fill(0);
  for (const i of cells) {
    g.mine[i] = 1;
  }
  g.mines = cells.length;
  g.placed = true;
  for (let i = 0; i < g.count.length; i++) {
    g.count[i] = g.exists[i] ? neighbours(g, i).filter((n) => g.mine[n]).length : 0;
  }
}

/** A primeira abertura: as primeiras células da ordem fora da área segura viram minas. */
function placeMines(g: Game, first: number) {
  const safe = new Set([first, ...neighbours(g, first)]);
  setMines(g, g.order.filter((i) => !safe.has(i)).slice(0, g.mines));
}

function finish(g: Game, won: boolean) {
  g.phase = 'over';
  g.won = won;
  g.overAt = g.clock;
}

function explode(g: Game, i: number) {
  g.state[i] = OPEN;
  g.exploded = i;
  const cx = i % g.cols;
  const cy = Math.floor(i / g.cols);
  for (let m = 0; m < g.mine.length; m++) {
    if (g.mine[m]) {
      const d = Math.max(Math.abs(m % g.cols - cx), Math.abs(Math.floor(m / g.cols) - cy));
      g.reveal[m] = g.clock + Math.min(RULES.mineWaveMax, d * RULES.mineWaveStep);
    }
  }
  finish(g, false);
  g.events.push({ kind: 'boom', cell: i });
}

/** Abre as células dadas e o que a cascata alcançar; bandeiras e o buraco a seguram. */
function flood(g: Game, from: number[]) {
  const queue: number[] = [];
  const depth: number[] = [];
  const push = (i: number, d: number) => {
    if (g.state[i] === HIDDEN) {
      g.state[i] = OPEN;
      g.reveal[i] = g.clock + Math.min(RULES.waveMax, d * RULES.waveStep);
      queue.push(i);
      depth.push(d);
    }
  };
  from.forEach((i) => push(i, 0));
  for (let head = 0; head < queue.length; head++) {
    if (g.count[queue[head]] === 0) {
      for (const n of neighbours(g, queue[head])) {
        push(n, depth[head] + 1);
      }
    }
  }
  const count = queue.length;
  if (count === 0) {
    return;
  }
  g.opened += count;
  g.events.push({ kind: count >= RULES.hugeOpen ? 'hugeOpen' : count >= RULES.bigOpen ? 'bigOpen' : 'open', count });
  if (g.opened >= g.cells - g.mines) {
    // as minas que sobraram ficam marcadas, e o contador termina em zero
    for (let i = 0; i < g.mine.length; i++) {
      if (g.mine[i]) {
        g.state[i] = FLAG;
      }
    }
    g.flags = g.mines;
    finish(g, true);
    g.events.push({ kind: 'win', time: g.time });
  }
}

/** Abre uma célula; sobre um número com as bandeiras certas, abre as vizinhas. */
export function open(g: Game, i: number) {
  if (g.phase !== 'playing' || !g.exists[i]) {
    return;
  }
  if (g.state[i] === FLAG) {
    g.events.push({ kind: 'blocked' });
    return;
  }
  if (g.state[i] === OPEN) {
    chord(g, i);
    return;
  }
  if (!g.placed) {
    placeMines(g, i);
  }
  if (g.mine[i]) {
    explode(g, i);
    return;
  }
  flood(g, [i]);
}

function chord(g: Game, i: number) {
  if (g.count[i] === 0) {
    return;
  }
  const around = neighbours(g, i);
  const targets = around.filter((n) => g.state[n] === HIDDEN);
  if (targets.length === 0) {
    return;
  }
  if (around.filter((n) => g.state[n] === FLAG).length !== g.count[i]) {
    g.events.push({ kind: 'blocked' });
    return;
  }
  const mine = targets.find((n) => g.mine[n]);
  if (mine !== undefined) {
    explode(g, mine);
    return;
  }
  flood(g, targets);
}

/** Põe ou tira a bandeira de uma célula fechada. */
export function toggleFlag(g: Game, i: number) {
  if (g.phase !== 'playing' || !g.exists[i] || g.state[i] === OPEN) {
    return;
  }
  const flagged = g.state[i] === FLAG;
  g.state[i] = flagged ? HIDDEN : FLAG;
  g.flags += flagged ? -1 : 1;
  g.events.push({ kind: flagged ? 'unflag' : 'flag' });
}

export const cursorCell = (g: Game) => g.cy * g.cols + g.cx;

/** Anda uma célula, saltando o buraco; sem célula adiante, fica onde está. */
export function moveCursor(g: Game, dx: number, dy: number) {
  if (g.phase !== 'playing' || (dx === 0 && dy === 0)) {
    return;
  }
  let x = g.cx + dx;
  let y = g.cy + dy;
  while (x >= 0 && y >= 0 && x < g.cols && y < g.rows) {
    if (g.exists[y * g.cols + x]) {
      g.cx = x;
      g.cy = y;
      return;
    }
    x += dx;
    y += dy;
  }
}

/** A tecla acabou de descer: anda já, e a repetição espera. */
export function nudge(g: Game, dx: number, dy: number) {
  moveCursor(g, dx, dy);
  g.repeat = RULES.repeatDelay;
}

/** O cursor segue o mouse; sobre o buraco, fica onde está. */
export function pointCursor(g: Game, i: number) {
  if (g.phase === 'playing' && g.exists[i]) {
    g.cx = i % g.cols;
    g.cy = Math.floor(i / g.cols);
  }
}

/** Minas que faltam marcar; fica negativo com bandeiras demais. */
export const minesLeft = (g: Game) => g.mines - g.flags;

/** Fração aberta do que é seguro. */
export const progress = (g: Game) => (g.cells > g.mines ? g.opened / (g.cells - g.mines) : 0);

/** O painel do fim espera um pouco, para ver o campo e não pegar uma tecla apertada a mais. */
export const panelReady = (g: Game) => g.phase === 'over' && g.clock - g.overAt >= RULES.overPanelDelay;

export function step(g: Game, input: Input, dt: number) {
  if (g.phase === 'paused') {
    return;
  }
  g.clock += dt;
  if (g.phase !== 'playing') {
    return;
  }
  if (g.placed) {
    g.time += dt;
  }
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx === 0 && dy === 0) {
    g.repeat = RULES.repeatDelay;
    return;
  }
  g.repeat -= dt;
  if (g.repeat <= 0) {
    moveCursor(g, dx, dy);
    g.repeat = RULES.repeatRate;
  }
}
