// Testes do motor do Dominó de Pedras.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { LANDSCAPE_SCREENS } from '../shared/screens';
import {
  Board,
  canPlace,
  choose,
  createGame,
  freeSlots,
  Game,
  generateBoard,
  groundY,
  levelCount,
  looseAt,
  looseBox,
  moveCursor,
  place,
  portalBlocks,
  push,
  pushButton,
  RULES,
  simulate,
  slotAt,
  slotX,
  solve,
  stageFor,
  starsFor,
  startMatch,
  step,
  toggleAtCursor,
  togglePause,
} from './engine';

const DT = 1 / 60;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

type Screen = { name: string; width: number; height: number; her: Box };
const DESKTOP = LANDSCAPE_SCREENS[0];

function newGame(screen: Screen = DESKTOP, age?: number): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const avoid = portalBlocks(screen.width, screen.height, 390 / 640).map((b) => ({
    ...b,
    x: b.x - l.arena.x,
  }));
  return createGame(l.arena.width, l.arena.height, herBody(l.her), avoid, ageTuning(age));
}

/** Trilha à mão: sino na casa 6; a pedra de 2 em 0 alcança 1 e 2. */
function handBoard(): Board {
  return {
    slots: 6,
    fixed: [
      { pos: 0, h: 2 },
      { pos: 4, h: 2 },
    ],
    tray: [2, 3],
    mud: new Uint8Array(6),
    solution: [2, null],
  };
}

/** Corre até a corrente (e a festa) terminar. */
function settle(g: Game) {
  for (let i = 0; i < 3000 && (g.run || g.solved > 0); i++) {
    step(g, DT);
  }
}

/** Piloto: `arrange` arruma as pedras antes de cada empurrão. */
function play(g: Game, arrange: (g: Game) => void, kinds = new Set<string>()) {
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 100000) {
    if (!g.run && g.solved === 0) {
      arrange(g);
      push(g);
    }
    step(g, DT);
    for (const e of g.events) {
      kinds.add(e.kind);
    }
    g.events.length = 0;
  }
  return kinds;
}

const smart = (g: Game) => {
  const s = solve(g.board)!;
  // tira tudo e põe na ordem da solução
  g.placed.forEach((_, i) => place(g, i, null));
  s.forEach((pos, i) => place(g, i, pos));
};

/** Arruma ao acaso; a cada erro, acerta mais uma pedra (como quem aprende tentando). */
const clumsy = (rng: () => number) => (g: Game) => {
  const s = solve(g.board)!;
  const right = Math.min(g.tries, s.length);
  g.placed.forEach((_, i) => place(g, i, null));
  s.forEach((pos, i) => {
    if (i < right) {
      place(g, i, pos);
    }
  });
  for (let i = right; i < s.length; i++) {
    const free = freeSlots(g.board).filter((k) => canPlace(g, i, k));
    if (free.length && rng() < 0.8) {
      place(g, i, free[Math.floor(rng() * free.length)]);
    }
  }
};

describe('Dominó de Pedras', () => {
  it('a pedra derruba a primeira ao alcance; sem ninguém ao alcance, a corrente para', () => {
    const b = handBoard();
    assert.deepEqual(
      simulate(b, [null, null]),
      { bell: false, fallen: 1 },
      'de 0 (alcance 2) não chega em 4',
    );
    assert.deepEqual(simulate(b, [2, null]), { bell: true, fallen: 3 }, '0 → 2 → 4 → sino');
    assert.deepEqual(simulate(b, [1, null]), { bell: false, fallen: 2 }, 'a de 2 na casa 1 alcança só a 3');
  });

  it('pedra pesada demais (mais de 1 acima) segura a corrente', () => {
    const b = handBoard();
    b.fixed[0].h = 1;
    // 0 (1) → 1 (3): 3 > 1 + 1, para
    assert.equal(simulate(b, [null, 1]).bell, false);
    b.fixed[0].h = 2;
    assert.equal(simulate(b, [null, 2]).bell, true, '0 (2) → 2 (3) → 4 (2) → sino');
  });

  it('o sino toca quando está ao alcance da última', () => {
    const b: Board = { slots: 3, fixed: [{ pos: 0, h: 3 }], tray: [], mud: new Uint8Array(3), solution: [] };
    assert.equal(simulate(b, []).bell, true);
    b.slots = 4;
    assert.equal(simulate(b, []).bell, false);
  });

  it('a busca acha uma arrumação que vence, e diz quando não há', () => {
    const b = handBoard();
    const s = solve(b)!;
    assert.ok(simulate(b, s).bell);
    b.mud[1] = 1;
    b.mud[2] = 1;
    b.mud[3] = 1;
    assert.equal(solve(b), null, 'com lama em 1, 2 e 3 não há onde pôr');
  });

  it('toda fase gerada tem solução e não vence sem pôr pedra', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const stage = stageFor(level);
      for (let seed = 1; seed <= 25; seed++) {
        const b = generateBoard(stage, mulberry32(seed * 29 + level));
        const where = `fase ${level}, semente ${seed}`;
        assert.equal(
          simulate(
            b,
            b.tray.map(() => null),
          ).bell,
          false,
          `${where}: vence sem pôr pedra`,
        );
        assert.ok(simulate(b, b.solution).bell, `${where}: a solução não vence`);
        assert.ok(solve(b), where);
        assert.equal(b.tray.length, stage.loose + stage.decoys, where);
        assert.equal(b.fixed[0].pos, 0, where);
        assert.ok(
          b.slots >= stage.length && b.slots <= stage.length + 2 * RULES.maxHeight,
          `${where}: ${b.slots} casas`,
        );
        // a solução usa casas livres
        for (const pos of b.solution) {
          assert.ok(pos === null || (!b.mud[pos] && !b.fixed.some((r) => r.pos === pos)), where);
        }
      }
    }
  });

  it('pôr e tirar respeita lama, pedra fixa e casa ocupada', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = handBoard();
    g.board.mud[3] = 1;
    g.placed = [null, null];
    g.events.length = 0;
    assert.equal(place(g, 0, 3), false, 'lama');
    assert.equal(place(g, 0, 4), false, 'fixa');
    assert.equal(place(g, 0, 0), false, 'a casa do empurrão');
    assert.equal(place(g, 0, 2), true);
    assert.equal(place(g, 1, 2), false, 'ocupada');
    assert.equal(place(g, 0, 1), true, 'muda de casa');
    assert.equal(place(g, 0, null), true);
    assert.deepEqual(g.placed, [null, null]);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['place', 'place', 'lift'],
    );
  });

  it('o teclado escolhe a pedra, anda o cursor, põe e tira', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = handBoard();
    g.placed = [null, null];
    choose(g, 1);
    assert.equal(g.pick, 1);
    choose(g, 1);
    assert.equal(g.pick, 0);
    g.cursor = 1;
    moveCursor(g, 1);
    toggleAtCursor(g);
    assert.deepEqual(g.placed, [2, null]);
    toggleAtCursor(g);
    assert.deepEqual(g.placed, [null, null]);
    moveCursor(g, -10);
    assert.equal(g.cursor, 1);
    moveCursor(g, 99);
    assert.equal(g.cursor, 5);
  });

  it('empurrar anima a corrente: cada pedra cai e derruba a próxima; o sino toca e a fase acaba', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = handBoard();
    g.placed = [2, null];
    g.events.length = 0;
    push(g);
    assert.ok(g.run);
    assert.equal(place(g, 1, 1), false, 'durante a corrente não se mexe');
    const kinds: string[] = [];
    let t = 0;
    while (g.run && g.solved === 0 && t < 10) {
      step(g, DT);
      t += DT;
      kinds.push(...g.events.map((e) => e.kind));
      g.events.length = 0;
    }
    assert.deepEqual(
      kinds.filter((k) => k !== 'solved'),
      ['push', 'topple', 'topple', 'topple', 'ring'],
    );
    assert.ok(t > RULES.fallTime, 'leva tempo para ver');
    assert.deepEqual(g.stars, [3]);
    settle(g);
    assert.equal(g.level, 2);
  });

  it('se a corrente para, as pedras voltam a ficar em pé e dá para tentar de novo (menos estrelas)', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = handBoard();
    g.placed = [null, null];
    push(g);
    settle(g);
    assert.equal(g.run, null);
    assert.equal(g.tries, 1);
    assert.ok(g.events.some((e) => e.kind === 'fail'));
    place(g, 0, 2);
    push(g);
    settle(g);
    assert.deepEqual(g.stars, [2]);
  });

  it('a pedra pesada avisa e para a corrente', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = {
      ...handBoard(),
      fixed: [
        { pos: 0, h: 1 },
        { pos: 4, h: 2 },
      ],
    };
    g.placed = [null, 1];
    g.events.length = 0;
    push(g);
    settle(g);
    const kinds = g.events.map((e) => e.kind);
    assert.ok(kinds.includes('heavy') && kinds.includes('fail'));
  });

  it('estrelas pelas tentativas e a pausa congela a corrente', () => {
    assert.deepEqual([1, 2, 3, 9].map(starsFor), [3, 2, 1, 1]);
    const g = newGame();
    startMatch(g, 2);
    push(g);
    step(g, 0.05);
    const a = g.run!.stones[0].angle;
    togglePause(g);
    step(g, 1);
    assert.equal(g.run!.stones[0].angle, a);
  });

  it('jogável: quem planeja vence tudo de primeira; quem tenta ao acaso também termina, com menos', () => {
    const kinds = new Set<string>();
    for (const seed of [1, 2, 3]) {
      const good = newGame();
      startMatch(good, seed);
      play(good, smart, kinds);
      assert.equal(good.phase, 'won');
      assert.deepEqual(good.stars, new Array(levelCount()).fill(3));
      const bad = newGame();
      startMatch(bad, seed);
      play(bad, clumsy(mulberry32(seed)), kinds);
      assert.equal(bad.phase, 'won');
      assert.ok(bad.score < good.score, `${bad.score} × ${good.score}`);
    }
    for (const k of ['start', 'place', 'push', 'topple', 'ring', 'fail', 'solved', 'level', 'won']) {
      assert.ok(kinds.has(k), `faltou o evento ${k}`);
    }
  });
});

describe('Dominó de Pedras nas telas do portal', () => {
  it('em toda tela deitada a cena cabe fora do Guará, do placar e da barra, e as pedras se arrastam pelo ponto da tela', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const g = newGame(s);
      startMatch(g, 31);
      for (let level = 1; level <= levelCount(); level++) {
        const where = `${s.name}, fase ${level}`;
        const area: Box = {
          x: g.ox,
          y: g.oy,
          width: (g.board.slots + 2) * g.cell,
          height: RULES.sceneRows * g.cell,
        };
        assert.ok(g.cell >= RULES.minCell, `${where}: célula de ${g.cell.toFixed(1)} px`);
        assert.ok(area.x >= 0 && area.y >= 0, where);
        assert.ok(area.x + area.width <= g.width + 1e-6 && area.y + area.height <= g.height + 1e-6, where);
        for (const block of [g.her, g.hud, ...g.avoid]) {
          assert.ok(!overlaps(area, block), `${where}: a cena cobre ${JSON.stringify(block)}`);
        }
        assert.ok(!overlaps(pushButton(g), g.avoid[0]), `${where}: botão sob a barra`);
        // as pedras do cesto ficam dentro da cena e não se sobrepõem
        const boxes = g.board.tray.map((_, i) => looseBox(g, i));
        for (const b of boxes) {
          assert.ok(
            b.x >= area.x - 1 &&
              b.x + b.width <= area.x + area.width + 1 &&
              b.y + b.height <= area.y + area.height + 1,
            where,
          );
        }
        // arrastar: pega no cesto e solta sobre a casa da solução
        const sol = solve(g.board)!;
        sol.forEach((pos, i) => {
          const b = looseBox(g, i);
          assert.equal(looseAt(g, b.x + b.width / 2, b.y + b.height / 2), i, where);
          if (pos !== null) {
            const slot = slotAt(g, slotX(g, pos) + g.cell * 0.3, groundY(g) - g.cell);
            assert.equal(slot, pos, where);
            assert.ok(place(g, i, slot), where);
          }
        });
        push(g);
        while (g.level === level && g.phase === 'playing') {
          step(g, DT);
        }
      }
      assert.equal(g.phase, 'won', s.name);
      assert.equal(g.score, levelCount() * 3 * RULES.starPoints, s.name);
    }
  });
});

describe('Dominó de Pedras pela idade', () => {
  it('aos 4 anos as trilhas são mais curtas, com menos pedras para pôr, e caem mais devagar', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const adult = stageFor(level, ageTuning(undefined));
      const kid = stageFor(level, ageTuning(4));
      assert.deepEqual(adult, RULES.stages[level - 1]);
      assert.ok(kid.length <= adult.length && kid.loose <= adult.loose && kid.loose >= 1);
    }
    const angleAfter = (age?: number) => {
      const g = newGame(DESKTOP, age);
      startMatch(g, 3);
      push(g);
      step(g, 0.05);
      return g.run!.stones[0].angle;
    };
    assert.ok(angleAfter(4) < angleAfter());
    const g = newGame(DESKTOP, 4);
    startMatch(g, 3);
    play(g, smart);
    assert.equal(g.phase, 'won');
  });
});
