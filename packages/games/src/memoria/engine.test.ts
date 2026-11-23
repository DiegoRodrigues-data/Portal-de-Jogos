// Testes do motor da Memória. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import { ageTuning } from '../shared/age';
import {
  bestCardArea,
  cardAt,
  cardBox,
  createGame,
  FACES,
  flip,
  Game,
  mismatchTimeFor,
  moveCursor,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';

const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
  // telas do portal: computador, notebook, tablet e celular, deitados e em pé
  ...PORTAL_SCREENS,
];
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function newGame(screen = SCREENS[0], seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(bestCardArea(l.arena.width, screen.height, l.her, l.free));
  startMatch(g, mulberry32(seed));
  return g;
}
const run = (g: Game, seconds: number, rng = mulberry32(5)) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(g, 1 / 60, rng);
  }
};
const pairOf = (g: Game, i: number) => g.cards.findIndex((c, j) => j !== i && c.face === g.cards[i].face);

describe('Memória', () => {
  it('toda carta tem exatamente um par e o nível 1 tem o número certo', () => {
    const g = newGame();
    assert.equal(g.cards.length, RULES.levels[0] * 2);
    for (const c of g.cards) {
      assert.equal(g.cards.filter((o) => o.face === c.face).length, 2);
    }
  });

  it('há expressões suficientes para o maior nível', () => {
    assert.ok(FACES.length >= Math.max(...RULES.levels));
    assert.equal(new Set(FACES).size, FACES.length);
  });

  it('a mesma semente dá a mesma mesa; outra semente, outra', () => {
    const a = newGame(SCREENS[0], 7).cards.map((c) => c.face);
    const b = newGame(SCREENS[0], 7).cards.map((c) => c.face);
    const c = newGame(SCREENS[0], 8).cards.map((x) => x.face);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
  });

  it('par certo fica na mesa e pontua; seguidos valem mais', () => {
    const g = newGame();
    const i = 0;
    flip(g, i);
    flip(g, pairOf(g, i));
    assert.equal(g.cards[i].state, 'matched');
    assert.equal(g.score, RULES.pairPoints);
    const j = g.cards.findIndex((c) => c.state === 'down');
    flip(g, j);
    flip(g, pairOf(g, j));
    assert.equal(g.score, RULES.pairPoints * 2 + RULES.streakBonus);
  });

  it('par errado volta depois da pausa e zera a sequência', () => {
    const g = newGame();
    const other = g.cards.findIndex((c, j) => j !== 0 && c.face !== g.cards[0].face);
    flip(g, 0);
    flip(g, other);
    assert.equal(g.misses, 1);
    const third = g.cards.findIndex((c) => c.state === 'down');
    flip(g, third);
    assert.equal(g.cards[third].state, 'down', 'com duas abertas, não vira uma terceira');
    run(g, RULES.mismatchTime + 0.1);
    assert.equal(g.cards[0].state, 'down');
    assert.equal(g.open.length, 0);
    assert.equal(g.streak, 0);
  });

  it('não vira carta já aberta nem conta a mesma duas vezes', () => {
    const g = newGame();
    flip(g, 0);
    flip(g, 0);
    assert.equal(g.open.length, 1);
    assert.equal(g.moves, 0);
  });

  it('a pausa congela o relógio', () => {
    const g = newGame();
    togglePause(g);
    run(g, 5);
    assert.equal(g.time, 0);
  });

  it('o cursor anda pela grade e para nas bordas', () => {
    const g = newGame();
    moveCursor(g, -1, -1);
    assert.equal(g.cursor, 0);
    moveCursor(g, 1, 0);
    assert.equal(g.cursor, 1);
    moveCursor(g, 0, 1);
    assert.equal(g.cursor, 1 + g.cols);
    for (let i = 0; i < 40; i++) {
      moveCursor(g, 1, 1);
    }
    assert.ok(g.cursor < g.cards.length);
  });

  it('as cartas de todos os níveis cabem, não se tocam e não ficam atrás dela', () => {
    for (const s of SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const g = newGame(s);
      for (const pairs of RULES.levels) {
        g.cards = Array.from({ length: pairs * 2 }, () => ({ face: 0, state: 'down' as const, flip: 0 }));
        const boxes = g.cards.map((_, i) => cardBox(g, i));
        for (const [i, b] of boxes.entries()) {
          assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= s.width && b.y + b.height <= s.height);
          assert.ok(!overlaps(b, l.her), 'atrás dela');
          // em pé, no celular, a carta é menor (a área aparece reduzida, mas ainda dá ~60 px de dedo)
          assert.ok(b.width >= (s.height > s.width ? 70 : 90), `carta pequena demais: ${b.width}`);
          assert.equal(cardAt(g, b.x + b.width / 2, b.y + b.height / 2), i);
          for (const o of boxes.slice(i + 1)) {
            assert.ok(!overlaps(b, o));
          }
        }
      }
    }
  });

  it('jogável: quem lembra tudo termina os quatro níveis sem erro, em qualquer tela', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      const rng = mulberry32(11);
      for (let guard = 0; guard < 200000 && g.phase === 'playing'; guard++) {
        if (g.open.length === 0 && g.nextLevel <= 0) {
          const i = g.cards.findIndex((c) => c.state === 'down');
          if (i >= 0) {
            flip(g, i);
            flip(g, pairOf(g, i));
          }
        }
        step(g, 1 / 60, rng);
      }
      assert.equal(g.phase, 'over');
      assert.equal(g.level, RULES.levels.length);
      assert.equal(g.misses, 0);
      assert.ok(g.events.some((e) => e.kind === 'win'));
    }
  });

  it('jogável: quem chuta ao acaso também termina', () => {
    const g = newGame();
    const rng = mulberry32(21);
    for (let guard = 0; guard < 3000000 && g.phase === 'playing'; guard++) {
      if (g.open.length < 2 && g.nextLevel <= 0) {
        const down = g.cards.map((c, i) => (c.state === 'down' ? i : -1)).filter((i) => i >= 0);
        if (down.length > 0) {
          flip(g, down[Math.floor(rng() * down.length)]);
        }
      }
      step(g, 1 / 60, rng);
    }
    assert.equal(g.phase, 'over');
  });
});

describe('Memória pela idade', () => {
  it('aos 4 anos o par errado fica mais tempo de frente; sem idade, como sempre', () => {
    const l = arenaLayout(1920, 1050, SCREENS[0].her);
    const area = bestCardArea(l.arena.width, 1050, l.her, l.free);
    const missAfter = (g: Game) => {
      startMatch(g, mulberry32(3));
      const other = g.cards.findIndex((c) => c.face !== g.cards[0].face);
      flip(g, 0);
      flip(g, other);
      return g.mismatch;
    };
    const adult = createGame(area);
    const kid = createGame(area, ageTuning(4));
    assert.equal(missAfter(adult), RULES.mismatchTime);
    assert.equal(missAfter(kid), mismatchTimeFor(ageTuning(4)));
    assert.ok(
      kid.tuning.time > 1 && mismatchTimeFor(kid.tuning) >= RULES.mismatchTime * 1.4,
      'a partida nova guarda o ajuste',
    );
    assert.equal(mismatchTimeFor(ageTuning(9)), RULES.mismatchTime);
  });
});
