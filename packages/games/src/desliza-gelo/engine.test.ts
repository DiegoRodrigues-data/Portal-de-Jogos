// Testes do motor do Desliza-Gelo.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import {
  askHint,
  Board,
  bestMove,
  cellAt,
  cellBox,
  createGame,
  Dir,
  distances,
  EngineEvent,
  Game,
  generateBoard,
  levelCount,
  move,
  portalBlocks,
  restart,
  RULES,
  slideFrom,
  stageFor,
  starsFor,
  startMatch,
  step,
  togglePause,
} from './engine';

const DT = 1 / 60;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

type Screen = { name: string; width: number; height: number; her: Box };
const DESKTOP = PORTAL_SCREENS[0];
/** A menor escala de cada orientação (celular): os controles do portal cobrem mais do jogo. */
const worstScale = (s: Screen) => (s.height > s.width ? 390 / 480 : 390 / 640);

function newGame(screen: Screen = DESKTOP, touch = false, age?: number): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const avoid = portalBlocks(screen.width, screen.height, worstScale(screen), touch).map((b) => ({
    ...b,
    x: b.x - l.arena.x,
  }));
  return createGame(l.arena.width, l.arena.height, herBody(l.her), avoid, ageTuning(age));
}

/** Lagoa feita à mão: '#' pedra, '.' gelo; a saída e o início dados. */
function board(rows: string[], exit: Board['exit'], start = { x: 0, y: 0 }): Board {
  const cols = rows[0].length;
  const rocks = new Uint8Array(cols * rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => (rocks[y * cols + x] = c === '#' ? 1 : 0)));
  const b: Board = { cols, rows: rows.length, rocks, start, exit, best: 0 };
  b.best = distances(b)[start.y * cols + start.x];
  return b;
}

/** Joga até o escorregão (e a festa, se saiu) terminar. */
function settle(g: Game) {
  for (let i = 0; i < 2000 && (g.slide || g.solved > 0); i++) {
    step(g, DT);
  }
}

/** Piloto: `pick` escolhe o movimento; recomeça quando fica preso ou se perde demais. */
function play(g: Game, pick: (g: Game) => Dir | null, rng: () => number, kinds: Set<string>) {
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 20000) {
    if (!g.slide && g.solved === 0) {
      const d = pick(g);
      if (d === null || g.stuck || g.moves > g.board.best * 4 + 6) {
        if (g.moves > 0) {
          restart(g);
        } else {
          move(g, Math.floor(rng() * 4) as Dir);
        }
      } else {
        move(g, d);
      }
    }
    step(g, DT);
    for (const e of g.events) {
      kinds.add(e.kind);
    }
    g.events.length = 0;
  }
  return g;
}

const smart = (g: Game) => bestMove(g.board, g.pos);
/** Joga mal: metade das vezes um movimento ao acaso, e pede dica quando se perde. */
const clumsy = (rng: () => number) => (g: Game) => {
  if (g.moves > g.board.best + 3 && g.hints === 0) {
    askHint(g);
    return g.hint;
  }
  return rng() < 0.6 ? (Math.floor(rng() * 4) as Dir) : bestMove(g.board, g.pos);
};

describe('Desliza-Gelo', () => {
  const lake = board(['......', '..#...', '......', '#....#', '......'], { x: 5, y: 2, dir: 1 });

  it('escorrega até a célula antes da pedra ou da beira', () => {
    assert.deepEqual(slideFrom(lake, 2, 4, 0), { to: { x: 2, y: 2 }, length: 2, exits: false });
    assert.deepEqual(slideFrom(lake, 0, 0, 1), { to: { x: 5, y: 0 }, length: 5, exits: false });
    assert.deepEqual(slideFrom(lake, 1, 3, 3), { to: { x: 1, y: 3 }, length: 0, exits: false });
  });

  it('só sai pelo vão, escorregando na direção dele', () => {
    assert.deepEqual(slideFrom(lake, 0, 2, 1), { to: { x: 5, y: 2 }, length: 6, exits: true });
    // passar pela célula da saída ao longo da beira não sai
    assert.equal(slideFrom(lake, 5, 0, 2).exits, false);
    assert.equal(slideFrom(lake, 5, 4, 0).exits, false);
  });

  it('a BFS dá o menor número de movimentos, e seguir a melhor jogada sai nesse número', () => {
    const dist = distances(lake);
    assert.equal(dist[2 * 6 + 0], 1);
    assert.equal(dist[0], 2, 'de (0, 0): desce até (0, 2) e sai para a direita');
    for (let i = 0; i < dist.length; i++) {
      if (lake.rocks[i] || dist[i] === Infinity) {
        continue;
      }
      let at = { x: i % 6, y: Math.floor(i / 6) };
      let n = 0;
      for (;;) {
        const d = bestMove(lake, at)!;
        n += 1;
        const s = slideFrom(lake, at.x, at.y, d);
        if (s.exits) {
          break;
        }
        at = s.to;
      }
      assert.equal(n, dist[i]);
    }
  });

  it('célula sem saída tem distância infinita e nenhuma melhor jogada', () => {
    const trap = board(['#.#.', '#.#.', '##..', '....'], { x: 3, y: 1, dir: 1 }, { x: 1, y: 0 });
    assert.equal(trap.best, Infinity);
    assert.equal(bestMove(trap, { x: 1, y: 0 }), null);
  });

  it('toda fase gerada tem saída, o mínimo pedido e o início fora das pedras', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const stage = stageFor(level);
      for (let seed = 1; seed <= 25; seed++) {
        const b = generateBoard(stage, mulberry32(seed * 101 + level));
        const where = `fase ${level}, semente ${seed}`;
        assert.ok(b.best >= stage.moves[0] && b.best <= stage.moves[1], `${where}: mínimo ${b.best}`);
        assert.equal(b.rocks[b.start.y * b.cols + b.start.x], 0, where);
        assert.equal(b.rocks[b.exit.y * b.cols + b.exit.x], 0, where);
        const corner =
          (b.exit.x === 0 || b.exit.x === b.cols - 1) && (b.exit.y === 0 || b.exit.y === b.rows - 1);
        assert.ok(!corner, `${where}: saída no canto`);
        assert.equal(distances(b)[b.start.y * b.cols + b.start.x], b.best);
      }
    }
  });

  it('a mesma semente dá as mesmas fases', () => {
    const a = newGame();
    const b = newGame();
    startMatch(a, 42);
    startMatch(b, 42);
    assert.deepEqual(a.board, b.board);
  });

  it('o movimento anda pela animação, conta e para na pedra; bater parado não conta', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = lake;
    g.pos = { x: 2, y: 4 };
    g.events.length = 0;
    move(g, 0);
    assert.ok(g.slide);
    assert.equal(g.moves, 1);
    // pedido no meio do escorregão fica na fila e sai depois: de (2, 2) para a direita, pelo vão
    move(g, 1);
    for (let i = 0; i < 600 && g.slide; i++) {
      step(g, DT);
    }
    assert.deepEqual(g.pos, { x: 5, y: 2 });
    assert.equal(g.moves, 2);
    assert.ok(g.solved > 0, 'saiu: começa a festa');
    settle(g);
    assert.deepEqual(g.stars, [starsFor(2, lake.best, false)]);
    assert.equal(g.level, 2, 'a fase seguinte entra depois da festa');
    const kinds = g.events.map((e) => e.kind);
    assert.ok(kinds.includes('slide') && kinds.includes('stop') && kinds.includes('solved'));
    g.events.length = 0;
    // bater numa pedra colada não conta movimento
    g.board = lake;
    g.solved = 0;
    g.pos = { x: 1, y: 3 };
    const before = g.moves;
    move(g, 3);
    assert.equal(g.moves, before);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['bump'],
    );
  });

  it('estrelas pelos movimentos; com dica, no máximo 2', () => {
    assert.equal(starsFor(4, 4, false), 3);
    assert.equal(starsFor(5, 4, false), 2);
    assert.equal(starsFor(6, 4, false), 2);
    assert.equal(starsFor(7, 4, false), 1);
    assert.equal(starsFor(4, 4, true), 2);
  });

  it('recomeçar volta ao início e zera os movimentos; a dica mostra o melhor movimento ou avisa que está preso', () => {
    const g = newGame();
    startMatch(g, 3);
    const start = { ...g.pos };
    askHint(g);
    assert.equal(g.hint, bestMove(g.board, g.pos));
    const d = ([0, 1, 2, 3] as Dir[]).find(
      (k) => slideFrom(g.board, g.pos.x, g.pos.y, k).length > 0 && k !== g.hint,
    )!;
    move(g, d);
    assert.equal(g.hint, null, 'a dica some ao mexer');
    settle(g);
    restart(g);
    assert.deepEqual(g.pos, start);
    assert.equal(g.moves, 0);
    assert.equal(g.restarts, 1);
    // preso
    g.board = board(['#.#.', '#.#.', '##..', '....'], { x: 3, y: 1, dir: 1 }, { x: 1, y: 3 });
    g.pos = { x: 1, y: 0 };
    askHint(g);
    assert.equal(g.hint, null);
    assert.ok(g.stuck);
  });

  it('a pausa congela o escorregão', () => {
    const g = newGame();
    startMatch(g, 5);
    const d = ([0, 1, 2, 3] as Dir[]).find((k) => slideFrom(g.board, g.pos.x, g.pos.y, k).length > 0)!;
    move(g, d);
    togglePause(g);
    const t = g.slide!.t;
    step(g, 1);
    assert.equal(g.slide!.t, t);
    move(g, d);
    assert.equal(g.moves, 1, 'pausado não anda');
    togglePause(g);
    step(g, DT);
    assert.ok(g.slide!.t > t);
  });

  it('jogável: o piloto que segue a BFS vence todas as fases com 3 estrelas; o desastrado também termina, com menos', () => {
    const kinds = new Set<string>();
    for (const seed of [1, 2, 3]) {
      const good = newGame();
      startMatch(good, seed);
      play(good, smart, mulberry32(seed), kinds);
      assert.equal(good.phase, 'won');
      assert.deepEqual(good.stars, new Array(levelCount()).fill(3));
      assert.equal(good.score, levelCount() * 3 * RULES.starPoints);
      const bad = newGame();
      startMatch(bad, seed);
      const rng = mulberry32(seed + 9);
      play(bad, clumsy(rng), rng, kinds);
      assert.equal(bad.phase, 'won', `semente ${seed}: o desastrado não terminou`);
      assert.ok(bad.score < good.score, `desastrado ${bad.score} × ${good.score}`);
    }
    for (const k of ['start', 'slide', 'stop', 'bump', 'solved', 'level', 'won', 'restart', 'hint']) {
      assert.ok(kinds.has(k), `faltou o evento ${k}`);
    }
  });
});

describe('Desliza-Gelo nas telas do portal', () => {
  it('em toda tela (deitada e em pé, com e sem a cruz direcional) a lagoa cabe fora do Guará, do placar e dos controles', () => {
    for (const s of PORTAL_SCREENS) {
      for (const touch of [false, true]) {
        const g = newGame(s, touch);
        startMatch(g, 11);
        for (let level = 1; level <= levelCount(); level++) {
          const where = `${s.name}${touch ? ' (toque)' : ''}, fase ${level}`;
          g.events.length = 0;
          const b = g.board;
          const area: Box = { x: g.ox, y: g.oy, width: b.cols * g.cell, height: b.rows * g.cell };
          assert.ok(g.cell >= RULES.minCell, `${where}: célula de ${g.cell.toFixed(1)} px`);
          assert.ok(area.x >= 0 && area.y >= 0, where);
          assert.ok(area.x + area.width <= g.width + 1e-6 && area.y + area.height <= g.height + 1e-6, where);
          for (const block of [g.her, g.hud, ...g.avoid]) {
            assert.ok(!overlaps(area, block), `${where}: a lagoa cobre ${JSON.stringify(block)}`);
          }
          // o toque numa célula acha a célula
          const c = cellBox(g, b.start.x, b.start.y);
          assert.deepEqual(cellAt(g, c.x + c.width / 2, c.y + c.height / 2), b.start);
          // vence a fase seguindo a BFS
          while (g.level === level && g.phase === 'playing') {
            if (!g.slide && g.solved === 0) {
              move(g, bestMove(g.board, g.pos)!);
            }
            step(g, DT);
          }
        }
        assert.equal(g.phase, 'won', s.name);
        assert.equal(g.score, levelCount() * 3 * RULES.starPoints);
      }
    }
  });

  it('os botões Recomeçar e Dica ficam dentro do placar e fora da barra do portal', async () => {
    const { hudButtons } = await import('./engine');
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s, true);
      const { restart: r, hint: h } = hudButtons(g);
      for (const b of [r, h]) {
        assert.ok(b.x >= g.hud.x && b.x + b.width <= g.hud.x + g.hud.width + 1e-6, s.name);
        assert.ok(b.y >= g.hud.y && b.y + b.height <= g.hud.y + g.hud.height, s.name);
        assert.ok(!overlaps(b, g.avoid[0]), `${s.name}: botão sob a barra`);
      }
    }
  });
});

describe('Desliza-Gelo pela idade', () => {
  it('aos 4 anos a lagoa é menor, o caminho mais curto e ele escorrega mais devagar; sem idade, como sempre', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const adult = stageFor(level, ageTuning(undefined));
      const kid = stageFor(level, ageTuning(4));
      assert.deepEqual(adult, RULES.stages[level - 1]);
      assert.ok(kid.cols * kid.rows <= adult.cols * adult.rows);
      assert.ok(kid.moves[1] <= adult.moves[1] && kid.moves[0] <= kid.moves[1]);
    }
    assert.ok(stageFor(levelCount(), ageTuning(4)).moves[1] < RULES.stages[levelCount() - 1].moves[1]);
    const slideAfter = (age?: number) => {
      const g = newGame(DESKTOP, false, age);
      startMatch(g, 7);
      const d = ([0, 1, 2, 3] as Dir[]).find((k) => slideFrom(g.board, g.pos.x, g.pos.y, k).length > 1)!;
      move(g, d);
      step(g, 0.05);
      return g.slide?.t ?? Infinity;
    };
    assert.ok(slideAfter(4) < slideAfter());
    // e o piloto da BFS vence a partida dos menores
    const g = newGame(DESKTOP, false, 4);
    startMatch(g, 5);
    play(g, smart, mulberry32(1), new Set());
    assert.equal(g.phase, 'won');
  });

  it('uma partida inteira manda os eventos na ordem: start, fases, won', () => {
    const g = newGame();
    startMatch(g, 8);
    const seen: EngineEvent['kind'][] = [];
    let guard = 0;
    while (g.phase === 'playing' && guard++ < 50000) {
      if (!g.slide && g.solved === 0) {
        move(g, bestMove(g.board, g.pos)!);
      }
      step(g, DT);
      seen.push(...g.events.map((e) => e.kind));
      g.events.length = 0;
    }
    const big = seen.filter((k) => k === 'start' || k === 'level' || k === 'won' || k === 'solved');
    assert.equal(big[0], 'start');
    assert.equal(big.filter((k) => k === 'solved').length, levelCount());
    assert.equal(big.filter((k) => k === 'level').length, levelCount() - 1);
    assert.equal(big.at(-1), 'won');
  });
});
