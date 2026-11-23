// Testes do motor das Bolhas do Riacho.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS } from '../shared/screens';
import {
  addBubble,
  Bubble,
  bubbleAt,
  createGame,
  EMPTY,
  Game,
  Input,
  portalBar,
  press,
  release,
  RULES,
  setCursor,
  startMatch,
  step,
  targetCount,
  togglePause,
} from './engine';

const DT = 1 / 60;
const IDLE: Input = { up: false, down: false, left: false, right: false };
/** Tamanho em px (CSS) de cada tela do portal, para a escala com que a área aparece. */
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
  return { scale, l, body: herBody(l.her), bar: portalBar(s.width, s.height, l.arena.x, scale) };
}

function newGame(s: Screen = DESKTOP, tuning?: AgeTuning): Game {
  const { l, body, bar } = setup(s);
  const g = createGame(l.arena.width, l.arena.height, body, bar, tuning);
  startMatch(g);
  g.events.length = 0;
  return g;
}

/** Sem nada nascendo sozinho, para montar a cena à mão. */
function emptyGame(s: Screen = DESKTOP): Game {
  const g = newGame(s);
  g.spawnIn = 1e9;
  return g;
}

const run = (g: Game, seconds: number, rng = mulberry32(5), input = IDLE) => {
  for (let t = 0; t < seconds; t += DT) {
    step(g, input, DT, rng);
  }
};

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const boxOf = (b: Bubble): Box => ({ x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r });

type Pilot = {
  /** Segundos entre ver a bolha e tocar. */
  reaction: number;
  /** Chance de tocar rápido demais numa bolha com bichinho (solta antes da hora). */
  hasty: number;
  /** Quanto o dedo erra, em frações do raio. */
  miss: number;
  /** Toca em lugares quaisquer em vez de mirar. */
  random?: boolean;
};

const GOOD: Pilot = { reaction: 0.45, hasty: 0, miss: 0.5 };
/** Uma criança pequena que joga bem: mais lenta, às vezes apressada. */
const LITTLE: Pilot = { reaction: 1.1, hasty: 0.25, miss: 0.8 };
const RANDOM: Pilot = { reaction: 0.45, hasty: 0, miss: 0, random: true };

/** Piloto de toque: a cada tempo de reação, toca a bolha mais alta (a que vai sumir primeiro). */
function play(s: Screen, seed: number, pilot: Pilot, tuning?: AgeTuning) {
  const g = newGame(s, tuning);
  const rng = mulberry32(seed);
  const hand = mulberry32(seed + 77);
  let think = pilot.reaction;
  let holdFor = 0;
  let taps = 0;
  const seen = new Set<string>();
  while (g.phase === 'playing') {
    if (g.holding) {
      holdFor -= DT;
      if (holdFor <= 0) {
        release(g);
        think = pilot.reaction;
      }
    } else {
      think -= DT;
      if (think <= 0) {
        if (pilot.random) {
          setCursor(g, hand() * g.width, hand() * g.height);
        } else {
          const target = g.bubbles.filter((b) => b.age > 0.2).sort((a, b) => a.y - b.y)[0];
          if (target) {
            const a = hand() * Math.PI * 2;
            const off = hand() * target.r * pilot.miss;
            setCursor(g, target.x + Math.cos(a) * off, target.y + Math.sin(a) * off);
          }
        }
        if (!pilot.random && !bubbleAt(g, g.cx, g.cy, RULES.touchSlack)) {
          think = DT; // espera uma bolha
        } else {
          taps += 1;
          const r = press(g, RULES.touchSlack);
          if (r === 'hold') {
            holdFor = hand() < pilot.hasty ? RULES.hold * 0.4 : RULES.hold + 0.1;
          } else {
            think = pilot.reaction;
          }
        }
      }
    }
    step(g, IDLE, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
  }
  return { g, taps, seen };
}

describe('Bolhas do Riacho', () => {
  it('tocar uma bolha comum estoura na hora e dá pontos', () => {
    const g = emptyGame();
    const b = addBubble(g, 400, 500);
    setCursor(g, b.x + 5, b.y);
    assert.equal(press(g), 'pop');
    assert.equal(g.bubbles.length, 0);
    assert.equal(g.score, RULES.bubblePoints);
    assert.equal(g.popped, 1);
    assert.ok(g.events.some((e) => e.kind === 'pop'));
  });

  it('a bolha com bichinho só solta segurando um instante, e vale mais', () => {
    const g = emptyGame();
    const b = addBubble(g, 400, 500, 2, { rise: 50 });
    setCursor(g, b.x, b.y);
    assert.equal(press(g), 'hold');
    run(g, RULES.hold * 0.5);
    assert.ok(g.bubbles.includes(b), 'ainda não soltou');
    assert.equal(b.y, 500, 'enquanto o dedo segura, a bolha para');
    run(g, RULES.hold * 0.5 + 2 * DT);
    assert.ok(!g.bubbles.includes(b));
    assert.equal(g.freed, 1);
    assert.equal(g.score, RULES.critterPoints);
    assert.ok(g.events.some((e) => e.kind === 'free' && e.critter === 2));
  });

  it('soltar antes da hora só faz a bolha balançar: o bichinho continua lá, sem perder ponto', () => {
    const g = emptyGame();
    const b = addBubble(g, 400, 500, 0);
    setCursor(g, b.x, b.y);
    press(g);
    run(g, RULES.hold / 3);
    release(g);
    assert.ok(g.bubbles.includes(b));
    assert.equal(b.held, 0);
    assert.ok(b.wobble > 0);
    assert.equal(g.score, 0);
    assert.equal(g.early, 1);
    assert.ok(g.events.some((e) => e.kind === 'early'));
    // de novo, com calma, solta
    press(g);
    run(g, RULES.hold + 2 * DT);
    assert.equal(g.freed, 1);
  });

  it('o dedo que escorrega para longe da bolha conta como soltar', () => {
    const g = emptyGame();
    const b = addBubble(g, 400, 500, 1);
    setCursor(g, b.x, b.y);
    press(g);
    setCursor(g, b.x + b.r + RULES.holdSlack / 2, b.y);
    assert.equal(g.holding, b, 'um pouco de folga');
    setCursor(g, b.x + b.r + RULES.holdSlack + 5, b.y);
    assert.equal(g.holding, null);
    assert.equal(g.early, 1);
  });

  it('tocar no vazio não pune', () => {
    const g = emptyGame();
    addBubble(g, 400, 500);
    setCursor(g, 900, 200);
    assert.equal(press(g), 'whiff');
    assert.equal(g.score, 0);
    assert.equal(g.whiffs, 1);
    assert.equal(g.timeLeft, RULES.duration);
  });

  it('as bolhas sobem e, lá em cima, só somem', () => {
    const g = emptyGame();
    const b = addBubble(g, 400, 300, EMPTY, { rise: 100 });
    run(g, 1);
    assert.ok(b.y < 300);
    run(g, 5);
    assert.ok(!g.bubbles.includes(b));
    assert.equal(g.score, 0);
    assert.equal(g.phase, 'playing');
  });

  it('as primeiras bolhas são comuns; depois vêm bichinhos', () => {
    const g = newGame();
    const rng = mulberry32(9);
    const ids = new Map<number, Bubble>();
    for (let t = 0; t < 40; t += DT) {
      step(g, IDLE, DT, rng);
      for (const b of g.bubbles) {
        ids.set(b.id, b);
      }
      g.bubbles = []; // como se a criança estourasse todas
    }
    const all = [...ids.values()].sort((a, b) => a.id - b.id);
    assert.ok(all.slice(0, RULES.plainFirst).every((b) => b.critter === EMPTY));
    const critters = all.filter((b) => b.critter !== EMPTY).length;
    assert.ok(critters >= 3, `${critters} bichinhos`);
  });

  it('nunca há mais bolhas que a conta do nível, e o nível sobe com os pontos', () => {
    const g = newGame();
    const rng = mulberry32(3);
    for (let t = 0; t < 30; t += DT) {
      step(g, IDLE, DT, rng);
      assert.ok(g.bubbles.length <= targetCount(g));
    }
    assert.equal(g.bubbles.length, targetCount(g), 'sem tocar, a tela enche até a conta');
    g.score = RULES.levelEvery - RULES.bubblePoints;
    const b = addBubble(g, 300, 600);
    setCursor(g, b.x, b.y);
    press(g);
    assert.equal(g.level, 2);
    assert.ok(g.events.some((e) => e.kind === 'levelUp'));
    assert.ok(targetCount(g) > RULES.startCount);
    g.level = 99;
    assert.equal(targetCount(g), RULES.maxCount);
  });

  it('o tempo encerra a partida; depois nada mais conta', () => {
    const g = newGame();
    run(g, RULES.duration + 1);
    assert.equal(g.phase, 'over');
    assert.ok(g.events.some((e) => e.kind === 'timeUp'));
    setCursor(g, 300, 300);
    assert.equal(press(g), null);
  });

  it('a pausa congela tudo e solta o que estava seguro', () => {
    const g = emptyGame();
    const b = addBubble(g, 400, 500, 3, { rise: 60 });
    setCursor(g, b.x, b.y);
    press(g);
    togglePause(g);
    assert.equal(g.holding, null);
    const before = { y: b.y, t: g.timeLeft };
    run(g, 2);
    assert.equal(b.y, before.y);
    assert.equal(g.timeLeft, before.t);
    togglePause(g);
    run(g, 0.5);
    assert.ok(b.y < before.y);
  });

  it('as setas levam o cursor e o Espaço segura como o dedo', () => {
    const g = emptyGame();
    const b = addBubble(g, g.cx + 200, g.cy, 4);
    while (g.cx < b.x) {
      step(g, { ...IDLE, right: true }, DT);
    }
    assert.ok(g.cx - b.x < 20);
    assert.equal(press(g), 'hold');
    run(g, RULES.hold + 2 * DT);
    assert.equal(g.freed, 1);
  });

  it('jogável: quem mira pontua muito mais que quem toca ao acaso, e solta bichinhos', () => {
    for (const seed of [11, 12, 13]) {
      const good = play(DESKTOP, seed, GOOD);
      const random = play(DESKTOP, seed, RANDOM);
      assert.ok(good.g.score >= 3 * random.g.score + 100, `${good.g.score} contra ${random.g.score}`);
      assert.ok(good.g.freed >= 8, `soltou ${good.g.freed}`);
      assert.ok(good.g.level >= 5, `nível ${good.g.level}`);
      assert.equal(good.g.early, 0);
      for (const kind of ['pop', 'holdStart', 'free', 'levelUp', 'timeUp']) {
        assert.ok(good.seen.has(kind), `faltou ${kind}`);
      }
    }
  });
});

describe('Bolhas do Riacho nas telas do portal', () => {
  it('em toda tela (deitada e em pé) as bolhas ficam fora do Guará e da barra, e o toque pontua bem', () => {
    for (const s of PORTAL_SCREENS) {
      const { scale, bar } = setup(s);
      const g = newGame(s);
      assert.ok(g.span.x1 - g.span.x0 >= 2 * RULES.radius * 1.5, `${s.name}: faixa livre estreita`);
      assert.ok(
        RULES.radius * 2 * scale >= 48,
        `${s.name}: bolha de ${(RULES.radius * 2 * scale).toFixed(0)} px`,
      );
      const rng = mulberry32(21);
      for (let t = 0; t < 40; t += DT) {
        step(g, IDLE, DT, rng);
        for (const b of g.bubbles) {
          assert.ok(!overlaps(boxOf(b), g.her), `${s.name}: bolha no Guará`);
          assert.ok(!overlaps(boxOf(b), bar), `${s.name}: bolha sob a barra do portal`);
          assert.ok(b.x - b.r >= -1e-6 && b.x + b.r <= g.width + 1e-6, `${s.name}: fora da tela`);
        }
      }
      const r = play(s, 31, GOOD);
      assert.ok(r.g.score >= 900, `${s.name}: ${r.g.score} pontos`);
      assert.ok(r.g.freed >= 6, `${s.name}: soltou ${r.g.freed}`);
    }
  });
});

describe('Bolhas do Riacho pela idade', () => {
  it('aos 4 anos as bolhas são maiores e mais lentas; sem idade, como sempre', () => {
    const adult = newGame(DESKTOP);
    const kid = newGame(DESKTOP, ageTuning(4));
    for (const g of [adult, kid]) {
      const rng = mulberry32(4);
      for (let t = 0; t < 20; t += DT) {
        step(g, IDLE, DT, rng);
        for (const b of g.bubbles) {
          const ok =
            g === adult
              ? b.r === RULES.radius && b.rise >= RULES.minRise - 1e-9
              : b.r > RULES.radius && b.rise <= RULES.maxRise * ageTuning(4).pace + 1e-9;
          assert.ok(ok, g === adult ? 'adulto' : '4 anos');
        }
        g.bubbles = [];
      }
    }
    assert.ok(kid.spawned < adult.spawned, 'chegam com mais calma');
    assert.deepEqual(newGame(DESKTOP, ageTuning(undefined)).tuning, ageTuning(7));
  });

  it('uma criança pequena (lenta, às vezes apressada) também se diverte e solta bichinhos', () => {
    for (const s of PORTAL_SCREENS) {
      const r = play(s, 41, LITTLE, ageTuning(4));
      assert.ok(r.g.score >= 400, `${s.name}: ${r.g.score} pontos`);
      assert.ok(r.g.freed >= 3, `${s.name}: soltou ${r.g.freed}`);
      assert.ok(r.g.early >= 1, 'às vezes solta cedo, sem perder nada');
    }
  });

  it('prior: o que é bom aos 4 e aos 10 anos (medido pelos pilotos)', () => {
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
    const at4 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, LITTLE, ageTuning(4)).g.score));
    const at10 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, GOOD).g.score));
    // a ficha (catalog-arcade/pequenos.ts) usa estes números arredondados
    console.log(`bolhas-do-riacho prior medido: 4 anos ${at4.toFixed(0)}, 10 anos ${at10.toFixed(0)}`);
    assert.ok(at10 > at4);
  });
});
