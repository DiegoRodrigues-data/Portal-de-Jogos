// Motor da Pintura de Território: um véu cobre a figura escondida e você o recorta,
// riscando fora da parte já aberta (estilo Qix). O que fica fechado sem inimigos dentro
// se abre e a figura (o cenário do portal) aparece. TypeScript puro, testado com node --test.
//
// Regras: a tela é uma grade. A borda e o corpo dela já começam abertos. Você anda livre
// no aberto; ao entrar no véu deixa um rastro, e ao voltar para o aberto a parte sem
// inimigos se abre. Um inimigo que toca o rastro ou você (no rastro) custa uma vida: o
// rastro some e você volta ao começo dele. Caçadores (do nível 2 em diante) correm pela
// margem do véu e pegam você também no aberto. Abrindo `target` do véu, sobe de nível.
import { type AgeTuning, NO_TUNING } from '../shared/age';
import type { Box } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Dir = 'up' | 'down' | 'left' | 'right';

export const VEIL = 0;
export const OPEN = 1;
export const TRAIL = 2;

export const RULES = {
  cell: 18,
  lives: 3,
  /** Fração do véu a abrir em cada nível. */
  target: 0.75,
  /** Células por segundo do jogador. */
  speed: 13,
  enemySpeed: 150,
  enemySpeedPerLevel: 16,
  enemyRadius: 11,
  /** Inimigos no nível 1; +1 a cada nível, até o teto. */
  enemies: 2,
  maxEnemies: 7,
  hunterSpeed: 7,
  /** Caçadores: um a cada `levelsPerHunter` níveis, a partir do nível 2. */
  levelsPerHunter: 2,
  maxHunters: 3,
  /** Segundos sem levar dano depois de perder uma vida. */
  grace: 1.8,
  /** Quanto tempo a tela fica aberta entre um nível e outro. */
  revealTime: 1.8,
  /** Fração do véu aberta de uma vez para contar como combo. */
  comboShare: 0.12,
  pointsPerCell: 1,
  levelBonus: 500,
};

export const DIRS: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export type Enemy = { x: number; y: number; vx: number; vy: number };
export type Hunter = { cx: number; cy: number; dx: number; dy: number; progress: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'claim'; cells: number; share: number }
  | { kind: 'hit' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Input = { dir: Dir | null };

export type Game = {
  phase: Phase;
  /** Tamanho da arena e da grade. */
  width: number;
  height: number;
  cols: number;
  rows: number;
  /** Células, por linha: VEIL, OPEN ou TRAIL. */
  cells: Uint8Array;
  /** O corpo dela e o que nasce fora do véu, para refazer a grade em cada nível. */
  her: Box;
  cx: number;
  cy: number;
  /** Fração de célula já andada. */
  progress: number;
  trail: number[];
  /** Onde o rastro começou, para voltar ao levar dano. */
  trailStart: number;
  enemies: Enemy[];
  hunters: Hunter[];
  veilTotal: number;
  veilLeft: number;
  lives: number;
  level: number;
  score: number;
  time: number;
  grace: number;
  /** Tela aberta entre dois níveis. */
  reveal: number;
  /** Ajuste pela idade de quem joga (shared/age): para os menores, inimigos mais lentos e mais tempo protegido. */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const idx = (g: Game, cx: number, cy: number) => cy * g.cols + cx;
export const share = (g: Game) => (g.veilTotal > 0 ? 1 - g.veilLeft / g.veilTotal : 0);

function layoutCells(g: Game) {
  g.cols = Math.max(8, Math.floor(g.width / RULES.cell));
  g.rows = Math.max(8, Math.floor(g.height / RULES.cell));
  g.cells = new Uint8Array(g.cols * g.rows);
  let left = 0;
  for (let cy = 0; cy < g.rows; cy++) {
    for (let cx = 0; cx < g.cols; cx++) {
      const px = cx * RULES.cell;
      const py = cy * RULES.cell;
      const border = cx === 0 || cy === 0 || cx === g.cols - 1 || cy === g.rows - 1;
      const onHer =
        px + RULES.cell > g.her.x &&
        px < g.her.x + g.her.width &&
        py + RULES.cell > g.her.y &&
        py < g.her.y + g.her.height;
      if (border || onHer) {
        g.cells[idx(g, cx, cy)] = OPEN;
      } else {
        left++;
      }
    }
  }
  g.veilTotal = left;
  g.veilLeft = left;
}

/** Velocidade dos inimigos no nível, em px/s (× `tuning.pace`: mais lentos para os menores). */
export const enemySpeedAt = (level: number, tuning: AgeTuning = NO_TUNING) =>
  (RULES.enemySpeed + (level - 1) * RULES.enemySpeedPerLevel) * tuning.pace;

/** Células por segundo dos caçadores (que correm pela borda). */
export const hunterSpeedFor = (tuning: AgeTuning = NO_TUNING) => RULES.hunterSpeed * tuning.pace;

/** Segundos protegido depois de perder uma vida. */
export const graceFor = (tuning: AgeTuning = NO_TUNING) => RULES.grace * tuning.time;

function spawnEnemies(g: Game, rng: () => number) {
  const count = Math.min(RULES.maxEnemies, RULES.enemies + g.level - 1);
  const speed = enemySpeedAt(g.level, g.tuning);
  g.enemies = [];
  for (let i = 0; i < count; i++) {
    // nasce no véu, longe do jogador
    let cx = 0;
    let cy = 0;
    for (let tries = 0; tries < 200; tries++) {
      cx = 1 + Math.floor(rng() * (g.cols - 2));
      cy = 1 + Math.floor(rng() * (g.rows - 2));
      if (g.cells[idx(g, cx, cy)] === VEIL && Math.hypot(cx - g.cx, cy - g.cy) > 14) {
        break;
      }
    }
    const a = Math.PI / 6 + (Math.floor(rng() * 4) * Math.PI) / 2 + rng() * 0.5;
    g.enemies.push({
      x: (cx + 0.5) * RULES.cell,
      y: (cy + 0.5) * RULES.cell,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
    });
  }
  const hunters = Math.min(RULES.maxHunters, Math.floor(g.level / RULES.levelsPerHunter));
  g.hunters = [];
  for (let i = 0; i < hunters; i++) {
    g.hunters.push({ cx: i % 2 === 0 ? 0 : g.cols - 1, cy: 0, dx: i % 2 === 0 ? 1 : -1, dy: 0, progress: 0 });
  }
}

function resetField(g: Game, rng: () => number) {
  layoutCells(g);
  g.trail = [];
  g.cx = Math.floor(g.cols / 2);
  g.cy = g.rows - 1;
  g.progress = 0;
  g.trailStart = idx(g, g.cx, g.cy);
  spawnEnemies(g, rng);
}

export function createGame(width: number, height: number, her: Box, tuning: AgeTuning = NO_TUNING): Game {
  const g: Game = {
    phase: 'start',
    width,
    height,
    cols: 0,
    rows: 0,
    cells: new Uint8Array(0),
    her,
    cx: 0,
    cy: 0,
    progress: 0,
    trail: [],
    trailStart: 0,
    enemies: [],
    hunters: [],
    veilTotal: 0,
    veilLeft: 0,
    lives: RULES.lives,
    level: 1,
    score: 0,
    time: 0,
    grace: 0,
    reveal: 0,
    tuning,
    events: [],
  };
  resetField(g, () => 0.37);
  return g;
}

/** A janela cresce depois de o jogo montar. Só refaz a grade antes da partida. */
export function resizeGame(g: Game, width: number, height: number, her: Box) {
  g.width = width;
  g.height = height;
  g.her = her;
  if (g.phase === 'start') {
    resetField(g, () => 0.37);
  }
}

export function startMatch(g: Game, rng: () => number = Math.random) {
  Object.assign(g, {
    phase: 'playing',
    lives: RULES.lives,
    level: 1,
    score: 0,
    time: 0,
    grace: 0,
    reveal: 0,
    events: [{ kind: 'start' }],
  });
  resetField(g, rng);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function loseLife(g: Game) {
  for (const i of g.trail) {
    g.cells[i] = VEIL;
  }
  g.trail = [];
  g.cx = g.trailStart % g.cols;
  g.cy = Math.floor(g.trailStart / g.cols);
  g.progress = 0;
  g.lives -= 1;
  g.grace = graceFor(g.tuning);
  g.events.push({ kind: 'hit' });
  if (g.lives <= 0) {
    g.phase = 'over';
    g.events.push({ kind: 'over' });
  }
}

/** O rastro chegou ao aberto: vira aberto, e tudo que nenhum inimigo alcança também. */
export function closeTrail(g: Game) {
  for (const i of g.trail) {
    g.cells[i] = OPEN;
  }
  const trailCells = g.trail.length;
  g.trail = [];
  const seen = new Uint8Array(g.cells.length);
  const stack: number[] = [];
  for (const e of g.enemies) {
    const i = idx(g, Math.floor(e.x / RULES.cell), Math.floor(e.y / RULES.cell));
    if (g.cells[i] === VEIL && !seen[i]) {
      seen[i] = 1;
      stack.push(i);
    }
  }
  while (stack.length > 0) {
    const i = stack.pop()!;
    for (const n of [i - 1, i + 1, i - g.cols, i + g.cols]) {
      if (n >= 0 && n < g.cells.length && g.cells[n] === VEIL && !seen[n]) {
        seen[n] = 1;
        stack.push(n);
      }
    }
  }
  let claimed = trailCells;
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] === VEIL && !seen[i]) {
      g.cells[i] = OPEN;
      claimed++;
    }
  }
  g.veilLeft = Math.max(0, g.veilLeft - claimed);
  g.score += claimed * RULES.pointsPerCell;
  g.events.push({ kind: 'claim', cells: claimed, share: g.veilTotal > 0 ? claimed / g.veilTotal : 0 });
  if (share(g) >= RULES.target) {
    g.score += RULES.levelBonus;
    g.reveal = RULES.revealTime;
    g.events.push({ kind: 'levelUp', level: g.level + 1 });
  }
}

function movePlayer(g: Game, input: Input, dt: number) {
  if (!input.dir) {
    g.progress = 0;
    return;
  }
  const [dx, dy] = DIRS[input.dir];
  g.progress += RULES.speed * dt;
  while (g.progress >= 1) {
    g.progress -= 1;
    const nx = g.cx + dx;
    const ny = g.cy + dy;
    if (nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows) {
      g.progress = 0;
      return;
    }
    const i = idx(g, nx, ny);
    const cell = g.cells[i];
    if (cell === TRAIL) {
      g.progress = 0;
      return; // não cruza o próprio rastro
    }
    if (cell === VEIL) {
      if (g.trail.length === 0) {
        g.trailStart = idx(g, g.cx, g.cy);
      }
      g.cells[i] = TRAIL;
      g.trail.push(i);
    }
    g.cx = nx;
    g.cy = ny;
    if (cell === OPEN && g.trail.length > 0) {
      closeTrail(g);
      if (g.reveal > 0) {
        return;
      }
    }
  }
}

function moveEnemy(g: Game, e: Enemy, dt: number) {
  const blocked = (x: number, y: number) => {
    const cx = Math.floor(x / RULES.cell);
    const cy = Math.floor(y / RULES.cell);
    if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows) {
      return true;
    }
    return g.cells[idx(g, cx, cy)] === OPEN;
  };
  const nx = e.x + e.vx * dt;
  if (blocked(nx, e.y)) {
    e.vx = -e.vx;
  } else {
    e.x = nx;
  }
  const ny = e.y + e.vy * dt;
  if (blocked(e.x, ny)) {
    e.vy = -e.vy;
  } else {
    e.y = ny;
  }
}

/** A margem: célula aberta com véu ou rastro ao lado (ou na diagonal). */
function isEdge(g: Game, cx: number, cy: number) {
  if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows || g.cells[idx(g, cx, cy)] !== OPEN) {
    return false;
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x >= 0 && y >= 0 && x < g.cols && y < g.rows && g.cells[idx(g, x, y)] !== OPEN) {
        return true;
      }
    }
  }
  return false;
}

function moveHunter(g: Game, h: Hunter, dt: number) {
  h.progress += hunterSpeedFor(g.tuning) * dt;
  while (h.progress >= 1) {
    h.progress -= 1;
    // segue em frente pela margem; senão vira, e só volta em último caso
    const options: [number, number][] = [
      [h.dx, h.dy],
      [h.dy, -h.dx],
      [-h.dy, h.dx],
      [-h.dx, -h.dy],
    ];
    const next = options.find(([dx, dy]) => isEdge(g, h.cx + dx, h.cy + dy));
    if (next) {
      h.dx = next[0];
      h.dy = next[1];
      h.cx += next[0];
      h.cy += next[1];
    } else {
      // a margem dele foi fechada: pula para a margem mais próxima
      let best = -1;
      let bestD = Infinity;
      for (let cy = 0; cy < g.rows; cy++) {
        for (let cx = 0; cx < g.cols; cx++) {
          const d = Math.abs(cx - h.cx) + Math.abs(cy - h.cy);
          if (d < bestD && isEdge(g, cx, cy)) {
            bestD = d;
            best = idx(g, cx, cy);
          }
        }
      }
      if (best >= 0) {
        h.cx = best % g.cols;
        h.cy = Math.floor(best / g.cols);
      }
    }
  }
}

export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.reveal > 0) {
    g.reveal -= dt;
    if (g.reveal <= 0) {
      g.reveal = 0;
      g.level += 1;
      resetField(g, rng);
      g.grace = graceFor(g.tuning);
    }
    return;
  }
  g.grace = Math.max(0, g.grace - dt);
  movePlayer(g, input, dt);
  if (g.reveal > 0) {
    return;
  }
  const px = (g.cx + 0.5) * RULES.cell;
  const py = (g.cy + 0.5) * RULES.cell;
  const inTrail = g.trail.length > 0;
  for (const e of g.enemies) {
    moveEnemy(g, e, dt);
    if (g.grace > 0) {
      continue;
    }
    const cell = g.cells[idx(g, Math.floor(e.x / RULES.cell), Math.floor(e.y / RULES.cell))];
    if (
      cell === TRAIL ||
      (inTrail && Math.hypot(e.x - px, e.y - py) < RULES.enemyRadius + RULES.cell * 0.5)
    ) {
      loseLife(g);
      return;
    }
  }
  for (const h of g.hunters) {
    moveHunter(g, h, dt);
    if (g.grace <= 0 && Math.abs(h.cx - g.cx) + Math.abs(h.cy - g.cy) <= 1) {
      loseLife(g);
      return;
    }
  }
}
