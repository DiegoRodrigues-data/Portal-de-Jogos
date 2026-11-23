// Testes do motor da Pintura de Território. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  closeTrail,
  createGame,
  enemySpeedAt,
  graceFor,
  hunterSpeedFor,
  Dir,
  DIRS,
  Game,
  idx,
  OPEN,
  RULES,
  share,
  startMatch,
  step,
  togglePause,
  TRAIL,
  VEIL,
} from './engine';

const SCREENS = [
  {
    name: '1920×1050, ela à direita',
    width: 1920,
    height: 1050,
    her: { x: 1540, y: 525, width: 360, height: 525 },
  },
  {
    name: '1920×1050, ela à esquerda',
    width: 1920,
    height: 1050,
    her: { x: 20, y: 525, width: 360, height: 525 },
  },
  { name: '1440×900', width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
function newGame(screen = SCREENS[0], seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her));
  startMatch(g, mulberry32(seed));
  return g;
}
const DT = 1 / 60;
/** Anda até `cells` células numa direção. */
function walk(g: Game, dir: Dir, cells: number, rng = mulberry32(3)) {
  const frames = Math.ceil((cells / RULES.speed) * 60);
  const target = cells;
  let moved = 0;
  for (let i = 0; i < frames + 4 && moved < target && g.phase === 'playing' && g.reveal <= 0; i++) {
    const before = g.cx + g.cy * g.cols;
    step(g, { dir }, DT, rng);
    if (g.cx + g.cy * g.cols !== before) {
      moved++;
    }
  }
}
const park = (g: Game) => {
  // inimigos parados e longe: testa só o desenho do território
  g.enemies = [{ x: (g.cols - 6) * RULES.cell, y: 6 * RULES.cell, vx: 0, vy: 0 }];
  g.hunters = [];
};

describe('Pintura de Território', () => {
  it('a borda e o corpo dela nascem abertos, e o jogador começa no aberto', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      assert.equal(g.cells[idx(g, 0, 0)], OPEN);
      assert.equal(g.cells[idx(g, g.cols - 1, g.rows - 1)], OPEN);
      assert.equal(g.cells[idx(g, g.cx, g.cy)], OPEN);
      const hx = Math.floor((g.her.x + g.her.width / 2) / RULES.cell);
      const hy = Math.floor((g.her.y + g.her.height / 2) / RULES.cell);
      assert.equal(g.cells[idx(g, hx, hy)], OPEN);
      assert.ok(g.veilTotal > 1000);
      assert.equal(share(g), 0);
      for (const e of g.enemies) {
        assert.equal(
          g.cells[idx(g, Math.floor(e.x / RULES.cell), Math.floor(e.y / RULES.cell))],
          VEIL,
          'inimigo nasce no véu',
        );
      }
    }
  });

  it('entrar no véu risca um rastro; fechar abre o lado sem inimigo', () => {
    const g = newGame();
    park(g);
    walk(g, 'left', 10);
    const startX = g.cx;
    walk(g, 'up', 8);
    assert.ok(g.trail.length >= 7);
    assert.equal(g.cells[idx(g, g.cx, g.cy)], TRAIL);
    walk(g, 'left', 8);
    walk(g, 'down', 8);
    // voltou à borda de baixo: a caixa recortada abriu
    assert.equal(g.trail.length, 0);
    assert.equal(g.cells[idx(g, startX - 4, g.rows - 4)], OPEN);
    assert.ok(g.events.some((e) => e.kind === 'claim' && e.cells > 40));
    assert.ok(g.veilLeft < g.veilTotal);
  });

  it('nunca abre a região onde há um inimigo', () => {
    const g = newGame();
    // um corte de lado a lado separa a tela em duas
    g.enemies = [
      { x: 10 * RULES.cell, y: 5 * RULES.cell, vx: 0, vy: 0 },
      { x: 10 * RULES.cell, y: (g.rows - 5) * RULES.cell, vx: 0, vy: 0 },
    ];
    g.hunters = [];
    const y = Math.floor(g.rows / 2);
    for (let x = 1; x < 20; x++) {
      g.cells[idx(g, x, y)] = TRAIL;
      g.trail.push(idx(g, x, y));
    }
    closeTrail(g);
    assert.equal(g.cells[idx(g, 10, 5)], VEIL);
    assert.equal(g.cells[idx(g, 10, g.rows - 5)], VEIL);
  });

  it('um inimigo no rastro custa uma vida, apaga o rastro e volta ao começo dele', () => {
    const g = newGame();
    park(g);
    walk(g, 'up', 5);
    const trailed = [...g.trail];
    assert.ok(trailed.length > 0);
    g.enemies = [{ x: (g.cx + 0.5) * RULES.cell, y: (g.cy + 3.5) * RULES.cell, vx: 0, vy: 0 }];
    step(g, { dir: null }, DT);
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.trail.length, 0);
    for (const i of trailed) {
      assert.equal(g.cells[i], VEIL);
    }
    assert.equal(g.cells[idx(g, g.cx, g.cy)], OPEN);
    assert.ok(g.grace > 0);
  });

  it('sem vidas, acaba; a carência impede dano em seguida', () => {
    const g = newGame();
    park(g);
    g.lives = 1;
    walk(g, 'up', 4);
    g.enemies = [{ x: (g.cx + 0.5) * RULES.cell, y: (g.cy + 2.5) * RULES.cell, vx: 0, vy: 0 }];
    step(g, { dir: null }, DT);
    assert.equal(g.phase, 'over');
    assert.ok(g.events.some((e) => e.kind === 'over'));
  });

  it('não cruza o próprio rastro', () => {
    const g = newGame();
    park(g);
    walk(g, 'up', 6);
    const y = g.cy;
    walk(g, 'down', 3);
    assert.equal(g.cy, y, 'voltar por cima do rastro não anda');
  });

  it('caçador anda só pela margem e pega o jogador no aberto', () => {
    const g = newGame();
    g.enemies = [{ x: (g.cols - 6) * RULES.cell, y: 6 * RULES.cell, vx: 0, vy: 0 }];
    g.hunters = [{ cx: 3, cy: 0, dx: 1, dy: 0, progress: 0 }];
    for (let i = 0; i < 120; i++) {
      step(g, { dir: null }, DT);
      assert.equal(g.cells[idx(g, g.hunters[0].cx, g.hunters[0].cy)], OPEN);
    }
    g.cx = g.hunters[0].cx + 1;
    g.cy = g.hunters[0].cy;
    step(g, { dir: null }, DT);
    assert.equal(g.lives, RULES.lives - 1);
  });

  it('inimigos ficam sempre no véu, por muito tempo', () => {
    const g = newGame(SCREENS[1], 8);
    for (let i = 0; i < 60 * 60; i++) {
      step(g, { dir: null }, DT);
      for (const e of g.enemies) {
        assert.notEqual(g.cells[idx(g, Math.floor(e.x / RULES.cell), Math.floor(e.y / RULES.cell))], OPEN);
      }
    }
  });

  it('a pausa congela tudo', () => {
    const g = newGame();
    const x = g.enemies[0].x;
    togglePause(g);
    step(g, { dir: 'up' }, 1);
    assert.equal(g.enemies[0].x, x);
    assert.equal(g.time, 0);
  });

  // Piloto automático: recortes em U a partir da margem, longe dos inimigos.
  function bot(g: Game, plan: Dir[]): Dir | null {
    if (plan.length > 0) {
      return plan[0];
    }
    // no rastro: volta ao aberto pelo caminho mais curto sem pisar nele
    const start = idx(g, g.cx, g.cy);
    const prev = new Map<number, number>([[start, -1]]);
    const queue = [start];
    const onTrail = g.trail.length > 0;
    let found = -1;
    const wanted = (i: number) => g.cells[i] === OPEN && i !== start;
    while (queue.length > 0 && found < 0) {
      const i = queue.shift()!;
      const cx = i % g.cols;
      const cy = Math.floor(i / g.cols);
      for (const [dx, dy] of Object.values(DIRS)) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= g.cols || y >= g.rows) {
          continue;
        }
        const n = idx(g, x, y);
        if (prev.has(n) || g.cells[n] === TRAIL || (!onTrail && g.cells[n] !== OPEN)) {
          continue;
        }
        prev.set(n, i);
        if (onTrail ? wanted(n) : canCut(g, x, y)) {
          found = n;
          break;
        }
        queue.push(n);
      }
    }
    if (found < 0) {
      return null;
    }
    const path: number[] = [];
    for (let i = found; i !== start; i = prev.get(i)!) {
      path.unshift(i);
    }
    let cur = start;
    for (const n of path) {
      const d = n - cur;
      plan.push(d === 1 ? 'right' : d === -1 ? 'left' : d === g.cols ? 'down' : 'up');
      cur = n;
    }
    if (!onTrail) {
      plan.push(...cutFrom(g, found % g.cols, Math.floor(found / g.cols)));
    }
    return plan[0] ?? null;
  }
  const veilRect = (
    g: Game,
    x0: number,
    y0: number,
    dx: number,
    dy: number,
    sx: number,
    sy: number,
    depth: number,
    width: number,
  ) => {
    for (let d = 1; d <= depth; d++) {
      for (let w = 0; w <= width; w++) {
        const x = x0 + dx * d + sx * w;
        const y = y0 + dy * d + sy * w;
        if (x <= 0 || y <= 0 || x >= g.cols - 1 || y >= g.rows - 1 || g.cells[idx(g, x, y)] !== VEIL) {
          return false;
        }
        for (const e of g.enemies) {
          if (Math.hypot(e.x / RULES.cell - x, e.y / RULES.cell - y) < 7) {
            return false;
          }
        }
      }
    }
    return true;
  };
  function cutFrom(g: Game, x: number, y: number): Dir[] {
    for (const [depth, width] of [
      [6, 22],
      [5, 14],
      [3, 10],
      [2, 6],
      [1, 3],
    ]) {
      for (const [name, [dx, dy]] of Object.entries(DIRS) as [Dir, [number, number]][]) {
        for (const [side, [sx, sy]] of Object.entries(DIRS) as [Dir, [number, number]][]) {
          if (dx * sx + dy * sy !== 0) {
            continue;
          }
          if (veilRect(g, x, y, dx, dy, sx, sy, depth, width)) {
            return [...Array<Dir>(depth).fill(name), ...Array<Dir>(width).fill(side)];
          }
        }
      }
    }
    return [];
  }
  const canCut = (g: Game, x: number, y: number) => cutFrom(g, x, y).length > 0;

  it('jogável: o piloto automático passa do nível 1 em todas as telas', () => {
    for (const s of SCREENS) {
      let best = 0;
      for (let seed = 1; seed <= 6 && best < 2; seed++) {
        const g = newGame(s, seed);
        const rng = mulberry32(seed * 7);
        const plan: Dir[] = [];
        let lastCell = -1;
        let progressFrames = 0;
        for (let frame = 0; frame < 60 * 60 * 8 && g.phase === 'playing' && g.level < 2; frame++) {
          const lives = g.lives;
          const dir = bot(g, plan);
          step(g, { dir }, DT, rng);
          const cell = idx(g, g.cx, g.cy);
          if (cell !== lastCell) {
            lastCell = cell;
            plan.shift();
            progressFrames = 0;
          } else if (++progressFrames > 20) {
            plan.length = 0;
          }
          if (g.lives !== lives) {
            plan.length = 0;
          }
        }
        best = Math.max(best, g.level);
      }
      assert.ok(best >= 2, `${s.name}: não passou do nível 1`);
    }
  });

  describe('nas telas do portal', () => {
    it('em toda tela deitada (computador, tablet, celular) a borda e o mascote nascem abertos e o piloto passa do nível 1', async () => {
      const { LANDSCAPE_SCREENS } = await import('../shared/screens');
      for (const s of LANDSCAPE_SCREENS) {
        const fresh = newGame(s, 1);
        assert.equal(fresh.cells[idx(fresh, fresh.cx, fresh.cy)], OPEN, `${s.name}: jogador fora do aberto`);
        assert.ok(fresh.cols >= 30 && fresh.rows >= 30, `${s.name}: grade ${fresh.cols}×${fresh.rows}`);
        let best = 0;
        for (let seed = 1; seed <= 6 && best < 2; seed++) {
          const g = newGame(s, seed);
          const rng = mulberry32(seed * 7);
          const plan: Dir[] = [];
          let lastCell = -1;
          let progressFrames = 0;
          for (let frame = 0; frame < 60 * 60 * 8 && g.phase === 'playing' && g.level < 2; frame++) {
            const lives = g.lives;
            const dir = bot(g, plan);
            step(g, { dir }, DT, rng);
            const cell = idx(g, g.cx, g.cy);
            if (cell !== lastCell) {
              lastCell = cell;
              plan.shift();
              progressFrames = 0;
            } else if (++progressFrames > 20) {
              plan.length = 0;
            }
            if (g.lives !== lives) {
              plan.length = 0;
            }
          }
          best = Math.max(best, g.level);
        }
        assert.ok(best >= 2, `${s.name}: não passou do nível 1`);
      }
    });
  });
});

describe('Pintura de Território pela idade', () => {
  const at = (age?: number) => {
    const s = SCREENS[0];
    const l = arenaLayout(s.width, s.height, s.her);
    const g = createGame(l.arena.width, l.arena.height, herBody(l.her), ageTuning(age));
    startMatch(g, mulberry32(1));
    return g;
  };
  const speedOf = (g: Game) => Math.hypot(g.enemies[0].vx, g.enemies[0].vy);

  it('aos 6 anos (e mais ainda aos 4) os inimigos e caçadores são mais lentos e a proteção dura mais; sem idade ou com 7+, como sempre', () => {
    const base = at();
    assert.ok(Math.abs(speedOf(base) - RULES.enemySpeed) < 1e-9);
    for (const age of [7, 10]) {
      assert.ok(Math.abs(speedOf(at(age)) - speedOf(base)) < 1e-9);
      assert.equal(graceFor(at(age).tuning), RULES.grace);
    }
    const six = at(6);
    const four = at(4);
    assert.deepEqual(six.tuning, ageTuning(6), 'a partida nova guarda o ajuste');
    assert.ok(
      speedOf(six) < speedOf(base) && speedOf(four) < speedOf(six) && speedOf(four) <= RULES.enemySpeed * 0.7,
    );
    assert.ok(enemySpeedAt(3, four.tuning) < enemySpeedAt(3));
    assert.ok(hunterSpeedFor(four.tuning) < RULES.hunterSpeed);
    assert.ok(graceFor(four.tuning) > graceFor(six.tuning) && graceFor(six.tuning) > RULES.grace);
  });
});
