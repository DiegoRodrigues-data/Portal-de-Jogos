// Testes do motor da Chuva de Frutas.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS } from '../shared/screens';
import {
  addFruit,
  basketWidthOf,
  catchY,
  createGame,
  Fruit,
  fruitRadiusOf,
  Game,
  Input,
  kindsOf,
  KINDS,
  RULES,
  startMatch,
  steer,
  step,
  togglePause,
} from './engine';

const DT = 1 / 60;
const IDLE: Input = { left: false, right: false };
const SIZES_PX: Record<string, [number, number]> = {
  desktop: [1920, 1050],
  notebook: [1366, 768],
  tablet: [1024, 768],
  celular: [844, 390],
  'celular-retrato': [390, 844],
  'tablet-retrato': [768, 1024],
};
type Screen = (typeof PORTAL_SCREENS)[number];
const DESKTOP = PORTAL_SCREENS[0];

function setup(s: Screen) {
  const [w, h] = SIZES_PX[s.name];
  const scale = hostLayout(w, h).scale;
  const l = arenaLayout(s.width, s.height, s.her);
  return { scale, l, body: herBody(l.her) };
}

function newGame(s: Screen = DESKTOP, tuning?: AgeTuning, seed = 1): Game {
  const { l, body } = setup(s);
  const g = createGame(l.arena.width, l.arena.height, body, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Sem frutas nascendo sozinhas. */
function emptyGame(s: Screen = DESKTOP): Game {
  const g = newGame(s);
  g.spawnIn = 1e9;
  return g;
}

const run = (g: Game, seconds: number, input = IDLE, rng = mulberry32(5)) => {
  for (let t = 0; t < seconds; t += DT) {
    step(g, input, DT, rng);
  }
};

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Segundos até a fruta chegar à borda da cesta. */
const landIn = (g: Game, f: Fruit) => (catchY(g) - f.y) / f.vy;

type Pilot = {
  reaction: number;
  /** Chance de se distrair e ir atrás de uma fruta qualquer. */
  lapse: number;
  /** Quanto o dedo erra a posição, em px. */
  miss: number;
  random?: boolean;
};
const GOOD: Pilot = { reaction: 0.3, lapse: 0, miss: 6 };
const LITTLE: Pilot = { reaction: 0.9, lapse: 0.2, miss: 25 };
const RANDOM: Pilot = { reaction: 0.8, lapse: 0, miss: 0, random: true };

/**
 * Arrasta a cesta para baixo da próxima fruta pedida, escolhendo uma posição em que
 * nenhuma fruta errada caia antes dela.
 */
function plan(g: Game, pilot: Pilot, hand: () => number): number | null {
  if (pilot.random) {
    return g.span.x0 + hand() * (g.span.x1 - g.span.x0);
  }
  const falling = g.fruits.filter((f) => f.y < catchY(g));
  const lapse = hand() < pilot.lapse;
  const wanted = falling
    .filter((f) => (lapse ? true : f.kind === g.wanted))
    .sort((a, b) => landIn(g, a) - landIn(g, b))[0];
  if (!wanted) {
    return null;
  }
  const reach = basketWidthOf(g) / 2 + wanted.r * 0.4;
  const t = landIn(g, wanted);
  const bad = falling.filter((f) => f.kind !== g.wanted && landIn(g, f) <= t + 0.05);
  for (let k = 0; k <= 8; k++) {
    for (const side of [1, -1]) {
      const x = wanted.x + side * (k / 8) * reach * 0.9;
      if (bad.every((f) => Math.abs(f.x - x) > basketWidthOf(g) / 2 + f.r * 0.4 + 2)) {
        return x + (hand() * 2 - 1) * pilot.miss;
      }
    }
  }
  return wanted.x;
}

function play(s: Screen, seed: number, pilot: Pilot, tuning?: AgeTuning) {
  const g = newGame(s, tuning, seed);
  const rng = mulberry32(seed + 1);
  const hand = mulberry32(seed + 2);
  const seen = new Set<string>();
  let think = 0;
  while (g.phase === 'playing') {
    think -= DT;
    if (think <= 0) {
      think = pilot.reaction;
      const x = plan(g, pilot, hand);
      if (x !== null) {
        steer(g, x);
      }
    }
    step(g, IDLE, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
  }
  return { g, seen };
}

describe('Chuva de Frutas', () => {
  it('a fruta pedida que cai na cesta pontua', () => {
    const g = emptyGame();
    const f = addFruit(g, g.wanted, g.basketX, catchY(g) - 50, 200);
    run(g, 0.5);
    assert.ok(!g.fruits.includes(f));
    assert.equal(g.score, RULES.points);
    assert.equal(g.caught, 1);
    assert.ok(g.events.some((e) => e.kind === 'catch'));
  });

  it('pegar outra fruta não tira ponto: ela pula para fora e conta como engano', () => {
    const g = emptyGame();
    const other = (g.wanted + 1) % kindsOf(g);
    addFruit(g, other, g.basketX, catchY(g) - 50, 200);
    run(g, 0.5);
    assert.equal(g.score, 0);
    assert.equal(g.wrong, 1);
    assert.ok(g.fx.some((e) => e.kind === 'out'));
    assert.ok(g.events.some((e) => e.kind === 'wrong'));
  });

  it('logo depois de um pedido novo, a fruta do pedido antigo não conta como engano', () => {
    const g = emptyGame();
    const old = g.wanted;
    for (let i = 0; i < RULES.askEvery; i++) {
      addFruit(g, g.wanted, g.basketX, catchY(g) - 10, 200);
      run(g, 0.2);
    }
    assert.notEqual(g.wanted, old);
    addFruit(g, old, g.basketX, catchY(g) - 10, 200);
    run(g, 0.2);
    assert.equal(g.wrong, 0);
    run(g, RULES.askGrace);
    addFruit(g, old, g.basketX, catchY(g) - 10, 200);
    run(g, 0.2);
    assert.equal(g.wrong, 1);
  });

  it('fruta fora da cesta cai no chão; a pedida só se perde, sem punição', () => {
    const g = emptyGame();
    const x = g.basketX + basketWidthOf(g);
    addFruit(g, g.wanted, x, catchY(g) - 50, 300);
    run(g, 2);
    assert.equal(g.fruits.length, 0);
    assert.equal(g.dropped, 1);
    assert.equal(g.score, 0);
    assert.equal(g.phase, 'playing');
  });

  it('a cesta segue o dedo sem sair da faixa livre, e as setas também a levam', () => {
    const g = emptyGame();
    steer(g, -500);
    run(g, 2);
    assert.equal(g.basketX, g.span.x0 + basketWidthOf(g) / 2);
    steer(g, 1e6);
    run(g, 3);
    assert.equal(g.basketX, g.span.x1 - basketWidthOf(g) / 2);
    assert.ok(g.basketX + basketWidthOf(g) / 2 <= g.her.x, 'nunca entra no Guará');
    const x = g.basketX;
    run(g, 0.2, { left: true, right: false });
    assert.ok(g.basketX < x);
    assert.equal(g.target, null, 'as setas tomam o lugar do dedo');
  });

  it('o Guará pede outra fruta depois de algumas certas, e o nível sobe', () => {
    const g = emptyGame();
    const first = g.wanted;
    for (let i = 0; i < RULES.askEvery; i++) {
      addFruit(g, g.wanted, g.basketX, catchY(g) - 10, 200);
      run(g, 0.2);
    }
    assert.notEqual(g.wanted, first);
    assert.ok(g.events.filter((e) => e.kind === 'ask').length === 1);
    for (let i = RULES.askEvery; i < RULES.levelEvery; i++) {
      addFruit(g, g.wanted, g.basketX, catchY(g) - 10, 200);
      run(g, 0.2);
    }
    assert.equal(g.level, 2);
    assert.equal(kindsOf(g), RULES.kindsStart + RULES.kindsPerLevel);
    g.level = 99;
    assert.equal(kindsOf(g), KINDS);
  });

  it('a pedida não some por muito tempo: nunca mais que maxWithout frutas seguidas sem ela', () => {
    const g = newGame();
    const rng = mulberry32(8);
    const order: boolean[] = [];
    const seen = new Set<number>();
    for (let t = 0; t < 60; t += DT) {
      step(g, IDLE, DT, rng);
      for (const f of g.fruits) {
        if (!seen.has(f.id)) {
          seen.add(f.id);
          order.push(f.kind === g.wanted);
        }
      }
    }
    let run = 0;
    for (const ok of order) {
      run = ok ? 0 : run + 1;
      assert.ok(run <= RULES.maxWithout);
    }
    assert.ok(order.length > 40);
  });

  it('o tempo acaba a partida; a pausa congela tudo', () => {
    const g = newGame();
    run(g, 5);
    togglePause(g);
    const ys = g.fruits.map((f) => f.y);
    const left = g.timeLeft;
    run(g, 3);
    assert.deepEqual(
      g.fruits.map((f) => f.y),
      ys,
    );
    assert.equal(g.timeLeft, left);
    togglePause(g);
    run(g, RULES.duration);
    assert.equal(g.phase, 'over');
    assert.ok(g.events.some((e) => e.kind === 'timeUp'));
  });

  it('jogável: quem segue a pedida pega quase todas e pontua muito mais que quem mexe ao acaso', () => {
    for (const seed of [1, 2, 3]) {
      const good = play(DESKTOP, seed, GOOD);
      const random = play(DESKTOP, seed, RANDOM);
      assert.ok(good.g.caught >= 20, `${good.g.caught} certas`);
      assert.ok(good.g.dropped <= 3, `${good.g.dropped} caíram`);
      assert.ok(good.g.wrong <= 4, `${good.g.wrong} erradas`);
      assert.ok(good.g.score >= 3 * random.g.score, `${good.g.score} contra ${random.g.score}`);
      for (const kind of ['ask', 'catch', 'levelUp', 'timeUp']) {
        assert.ok(good.seen.has(kind), `faltou ${kind}`);
      }
    }
  });
});

describe('Chuva de Frutas nas telas do portal', () => {
  it('em toda tela (deitada e em pé) frutas e cesta ficam fora do Guará, grandes para o dedo, e dá para pegar quase tudo', () => {
    for (const s of PORTAL_SCREENS) {
      const { scale, body } = setup(s);
      for (const tuning of [ageTuning(undefined), ageTuning(4)]) {
        const g = newGame(s, tuning);
        assert.ok(
          g.span.x1 - g.span.x0 >= RULES.narrow * basketWidthOf(g),
          `${s.name}: faixa livre estreita`,
        );
        assert.ok(
          2 * fruitRadiusOf(g) * scale >= 36,
          `${s.name}: fruta de ${(2 * fruitRadiusOf(g) * scale).toFixed(0)} px`,
        );
        const rng = mulberry32(3);
        const hand = mulberry32(4);
        for (let t = 0; t < 30; t += DT) {
          if (Math.floor(t / 0.5) !== Math.floor((t + DT) / 0.5)) {
            steer(g, g.span.x0 + hand() * (g.span.x1 - g.span.x0));
          }
          step(g, IDLE, DT, rng);
          const w = basketWidthOf(g);
          const basket = { x: g.basketX - w / 2, y: catchY(g), width: w, height: RULES.basketHeight };
          assert.ok(!overlaps(basket, body), `${s.name}: cesta no Guará`);
          for (const f of g.fruits) {
            const box = { x: f.x - f.r, y: f.y - f.r, width: 2 * f.r, height: 2 * f.r };
            assert.ok(!overlaps(box, body), `${s.name}: fruta no Guará`);
          }
        }
      }
      const r = play(s, 6, GOOD);
      assert.ok(r.g.caught >= 20, `${s.name}: ${r.g.caught} certas`);
    }
  });
});

describe('Chuva de Frutas pela idade', () => {
  it('aos 4 anos: frutas e cesta maiores, caindo mais devagar; sem idade, como sempre', () => {
    const adult = newGame();
    const kid = newGame(DESKTOP, ageTuning(4));
    assert.ok(basketWidthOf(kid) > basketWidthOf(adult));
    assert.ok(fruitRadiusOf(kid) > fruitRadiusOf(adult));
    const rng = mulberry32(2);
    run(adult, 10, IDLE, rng);
    run(kid, 10, IDLE, mulberry32(2));
    assert.ok(adult.fruits.every((f) => f.vy >= RULES.minFall - 1e-9));
    assert.ok(kid.fruits.every((f) => f.vy <= RULES.maxFall * ageTuning(4).pace + 1e-9));
    assert.equal(basketWidthOf(newGame(DESKTOP, ageTuning(undefined))), RULES.basketWidth);
  });

  it('uma criança pequena (lenta, às vezes distraída) também pega bastante', () => {
    for (const s of PORTAL_SCREENS) {
      const r = play(s, 7, LITTLE, ageTuning(4));
      assert.ok(r.g.caught >= 12, `${s.name}: ${r.g.caught} certas`);
    }
  });

  it('prior: o que é bom aos 4 e aos 10 anos (medido pelos pilotos)', () => {
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
    const at4 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, LITTLE, ageTuning(4)).g.score));
    const at10 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, GOOD).g.score));
    console.log(`chuva-de-frutas prior medido: 4 anos ${at4.toFixed(0)}, 10 anos ${at10.toFixed(0)}`);
    assert.ok(at10 > at4);
  });
});
