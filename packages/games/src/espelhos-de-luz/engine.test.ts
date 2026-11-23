// Testes do motor do Espelhos de Luz.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import {
  allLit,
  Board,
  cellBox,
  createGame,
  cursorPoint,
  EngineEvent,
  Game,
  generateBoard,
  levelCount,
  mirrorAtPoint,
  moveCursor,
  portalBlocks,
  reflect,
  rotate,
  RULES,
  solve,
  stageFor,
  starsFor,
  startMatch,
  step,
  togglePause,
  traceBeam,
} from './engine';

const DT = 1 / 60;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

type Screen = { name: string; width: number; height: number; her: Box };
const DESKTOP = PORTAL_SCREENS[0];
const worstScale = (s: Screen) => (s.height > s.width ? 390 / 480 : 390 / 640);

function newGame(screen: Screen = DESKTOP, age?: number): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const avoid = portalBlocks(screen.width, screen.height, worstScale(screen)).map((b) => ({
    ...b,
    x: b.x - l.arena.x,
  }));
  return createGame(l.arena.width, l.arena.height, herBody(l.her), avoid, ageTuning(age));
}

/** Canteiro à mão: 5×5, sol entrando pela esquerda na linha 2. */
function handBoard(): Board {
  return {
    cols: 5,
    rows: 5,
    rocks: new Uint8Array(25),
    flowers: [{ x: 3, y: 0 }],
    mirrors: [{ x: 3, y: 2, state: 1, fixed: false, spin: 0 }],
    sun: { x: 0, y: 2, dir: 1 },
    best: 1,
  };
}

/** Joga até a fase acabar de festejar. */
function settle(g: Game) {
  for (let i = 0; i < 1000 && g.solved > 0; i++) {
    step(g, DT);
  }
}

/** Piloto: `pick` diz qual espelho tocar; joga a partida inteira. */
function play(g: Game, pick: (g: Game) => number, kinds = new Set<string>()) {
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 50000) {
    if (g.solved === 0) {
      rotate(g, pick(g));
    }
    step(g, DT);
    for (const e of g.events) {
      kinds.add(e.kind);
    }
    g.events.length = 0;
  }
  return kinds;
}

/** Toca só nos espelhos que a solução mais perto pede. */
const smart = (g: Game) => {
  const { solution } = solve(g.board);
  return g.board.mirrors.findIndex((m, i) => !m.fixed && solution![i] !== m.state);
};
/** Toca num espelho girável ao acaso (às vezes acerta de cara, quase sempre dá voltas). */
const random = (rng: () => number) => (g: Game) => {
  const free = g.board.mirrors.map((m, i) => (m.fixed ? -1 : i)).filter((i) => i >= 0);
  return rng() < 0.5 ? smart(g) : free[Math.floor(rng() * free.length)];
};

describe('Espelhos de Luz', () => {
  it('o espelho "/" e o "\\" refletem 90° para os lados certos', () => {
    assert.equal(reflect(1, 0), 0, '/: indo para a direita, sobe');
    assert.equal(reflect(1, 1), 2, '\\: indo para a direita, desce');
    assert.equal(reflect(0, 0), 1);
    assert.equal(reflect(3, 1), 0);
  });

  it('o raio reflete, acende a flor que cruza, para na pedra e sai pela beira', () => {
    const b = handBoard();
    // "\" manda para baixo: a flor de cima fica apagada
    assert.equal(allLit(traceBeam(b)), false);
    b.mirrors[0].state = 0;
    const beam = traceBeam(b);
    assert.ok(allLit(beam));
    assert.deepEqual(beam.points.at(-1), { x: 3.5, y: 0 }, 'sai pela beira de cima');
    b.rocks[1 * 5 + 3] = 1;
    const blocked = traceBeam(b);
    assert.equal(allLit(blocked), false);
    assert.deepEqual(blocked.points.at(-1), { x: 3.5, y: 2 }, 'para na face de baixo da pedra');
  });

  it('a busca acha os toques mínimos e a solução', () => {
    const b = handBoard();
    assert.deepEqual(solve(b), { best: 1, solution: [0] });
    b.mirrors[0].state = 0;
    assert.equal(solve(b).best, 0);
    b.mirrors[0].fixed = true;
    b.mirrors[0].state = 1;
    assert.equal(solve(b).best, Infinity, 'fixo no lado errado: sem solução');
  });

  it('toda fase gerada tem solução, começa apagada e pede os toques da faixa', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const stage = stageFor(level);
      for (let seed = 1; seed <= 20; seed++) {
        const b = generateBoard(stage, mulberry32(seed * 53 + level));
        const where = `fase ${level}, semente ${seed}`;
        const { best, solution } = solve(b);
        assert.equal(best, b.best, where);
        assert.ok(best >= stage.taps[0] && best <= stage.taps[1], `${where}: ${best} toques`);
        assert.ok(!allLit(traceBeam(b)), `${where}: já começa resolvida`);
        assert.ok(allLit(traceBeam(b, solution!)), where);
        assert.equal(b.flowers.length, stage.flowers, where);
        assert.equal(b.mirrors.filter((m) => m.fixed).length, stage.fixed, where);
        assert.equal(b.mirrors.length, stage.turns + stage.decoys, where);
        // nada empilhado: flor, espelho e pedra em células diferentes
        const used = [...b.flowers, ...b.mirrors].map((c) => c.y * b.cols + c.x);
        assert.equal(new Set(used).size, used.length, where);
        assert.ok(
          used.every((i) => b.rocks[i] === 0),
          where,
        );
      }
    }
  });

  it('girar conta o toque, avisa quando acende ou apaga e resolve a fase', () => {
    const g = newGame();
    startMatch(g, 1);
    g.board = handBoard();
    g.beam = traceBeam(g.board);
    g.events.length = 0;
    rotate(g, 0);
    assert.equal(g.taps, 1);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['spin', 'lit', 'solved'],
    );
    assert.deepEqual(g.stars, [3]);
    assert.equal(g.score, 3 * RULES.starPoints);
    // resolvida, não gira mais até a fase seguinte
    rotate(g, 0);
    assert.equal(g.taps, 1);
    settle(g);
    assert.equal(g.level, 2);
    assert.equal(g.taps, 0);
  });

  it('apagar uma flor acesa manda "dark"', () => {
    const g = newGame();
    startMatch(g, 1);
    const b = handBoard();
    b.flowers.push({ x: 1, y: 2 }, { x: 4, y: 4 });
    b.mirrors[0].state = 0;
    g.board = b;
    g.beam = traceBeam(b);
    g.events.length = 0;
    rotate(g, 0);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['spin', 'dark'],
    );
  });

  it('estrelas pelos toques', () => {
    assert.equal(starsFor(3, 3), 3);
    assert.equal(starsFor(5, 3), 2);
    assert.equal(starsFor(6, 3), 1);
  });

  it('o cursor das setas pula entre os espelhos giráveis, e a pausa trava os toques', () => {
    const g = newGame();
    startMatch(g, 4);
    g.board = {
      ...handBoard(),
      mirrors: [
        { x: 1, y: 1, state: 0, fixed: false, spin: 0 },
        { x: 4, y: 1, state: 0, fixed: false, spin: 0 },
        { x: 4, y: 3, state: 0, fixed: true, spin: 0 },
        { x: 1, y: 4, state: 0, fixed: false, spin: 0 },
      ],
    };
    g.cursor = 0;
    moveCursor(g, 1);
    assert.equal(g.cursor, 1);
    moveCursor(g, 2);
    assert.equal(g.cursor, 3, 'pula o fixo');
    moveCursor(g, 0);
    assert.equal(g.cursor, 0);
    togglePause(g);
    rotate(g, 0);
    assert.equal(g.taps, 0);
    togglePause(g);
    const p = cursorPoint(g);
    assert.equal(mirrorAtPoint(g, p.x, p.y), 0);
    const fixed = cellBox(g, 4, 3);
    assert.equal(mirrorAtPoint(g, fixed.x + 2, fixed.y + 2), -1, 'o fixo não se toca');
  });

  it('jogável: quem pensa vence com 3 estrelas em todas; quem chuta também termina, com menos', () => {
    const kinds = new Set<string>();
    for (const seed of [1, 2, 3]) {
      const good = newGame();
      startMatch(good, seed);
      play(good, smart, kinds);
      assert.equal(good.phase, 'won');
      assert.deepEqual(good.stars, new Array(levelCount()).fill(3));
      const bad = newGame();
      startMatch(bad, seed);
      play(bad, random(mulberry32(seed)), kinds);
      assert.equal(bad.phase, 'won');
      assert.ok(bad.score < good.score, `chutando ${bad.score} × ${good.score}`);
    }
    for (const k of ['start', 'spin', 'lit', 'dark', 'solved', 'level', 'won']) {
      assert.ok(kinds.has(k), `faltou o evento ${k}`);
    }
  });

  it('uma partida manda start, as fases e won, nessa ordem', () => {
    const g = newGame();
    startMatch(g, 9);
    const seen: EngineEvent['kind'][] = [];
    let guard = 0;
    while (g.phase === 'playing' && guard++ < 50000) {
      if (g.solved === 0) {
        rotate(g, smart(g));
      }
      step(g, DT);
      seen.push(...g.events.map((e) => e.kind));
      g.events.length = 0;
    }
    const big = seen.filter((k) => k === 'start' || k === 'level' || k === 'won' || k === 'solved');
    assert.equal(big[0], 'start');
    assert.equal(big.filter((k) => k === 'solved').length, levelCount());
    assert.equal(big.at(-1), 'won');
  });
});

describe('Espelhos de Luz nas telas do portal', () => {
  it('em toda tela (deitada e em pé) o canteiro e o sol cabem fora do Guará, do placar e da barra, e dá para tocar', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s);
      startMatch(g, 21);
      for (let level = 1; level <= levelCount(); level++) {
        const where = `${s.name}, fase ${level}`;
        const b = g.board;
        // com a meia célula de beira do sol
        const area: Box = {
          x: g.ox - g.cell / 2,
          y: g.oy - g.cell / 2,
          width: (b.cols + 1) * g.cell,
          height: (b.rows + 1) * g.cell,
        };
        assert.ok(g.cell >= RULES.minCell, `${where}: célula de ${g.cell.toFixed(1)} px`);
        assert.ok(area.x >= 0 && area.y >= 0, where);
        assert.ok(area.x + area.width <= g.width + 1e-6 && area.y + area.height <= g.height + 1e-6, where);
        for (const block of [g.her, g.hud, ...g.avoid]) {
          assert.ok(!overlaps(area, block), `${where}: o canteiro cobre ${JSON.stringify(block)}`);
        }
        // tocar no meio de cada espelho girável acha o espelho
        b.mirrors.forEach((m, i) => {
          const c = cellBox(g, m.x, m.y);
          assert.equal(mirrorAtPoint(g, c.x + c.width / 2, c.y + c.height / 2), m.fixed ? -1 : i, where);
        });
        // e resolve tocando pelo ponto da tela
        while (g.level === level && g.phase === 'playing') {
          if (g.solved === 0) {
            const m = g.board.mirrors[smart(g)];
            const c = cellBox(g, m.x, m.y);
            rotate(g, mirrorAtPoint(g, c.x + c.width / 2, c.y + c.height / 2));
          }
          step(g, DT);
        }
      }
      assert.equal(g.phase, 'won', s.name);
      assert.equal(g.score, levelCount() * 3 * RULES.starPoints, s.name);
    }
  });
});

describe('Espelhos de Luz pela idade', () => {
  it('aos 4 anos o canteiro é menor, com menos espelhos e flores; sem idade, como sempre', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const adult = stageFor(level, ageTuning(undefined));
      const kid = stageFor(level, ageTuning(4));
      assert.deepEqual(adult, RULES.stages[level - 1]);
      assert.ok(kid.cols * kid.rows <= adult.cols * adult.rows);
      assert.ok(kid.turns <= adult.turns && kid.flowers <= adult.flowers);
      assert.ok(kid.taps[0] <= kid.taps[1] && kid.taps[1] <= kid.turns);
    }
    const g = newGame(DESKTOP, 4);
    assert.deepEqual(g.tuning, ageTuning(4));
    startMatch(g, 3);
    play(g, smart);
    assert.equal(g.phase, 'won');
    const adult = newGame();
    startMatch(adult, 3);
    let kidMirrors = 0;
    let adultMirrors = 0;
    const kid = newGame(DESKTOP, 4);
    startMatch(kid, 3);
    for (let level = 1; level <= levelCount(); level++) {
      kidMirrors += kid.board.mirrors.length;
      adultMirrors += adult.board.mirrors.length;
      for (const x of [kid, adult]) {
        while (x.level === level && x.phase === 'playing') {
          if (x.solved === 0) {
            rotate(x, smart(x));
          }
          step(x, DT);
        }
      }
    }
    assert.ok(kidMirrors < adultMirrors, `${kidMirrors} × ${adultMirrors} espelhos`);
  });
});
