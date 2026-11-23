// Testes do motor do Sinal Verde.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  accuracy,
  Board,
  boardLayout,
  Box,
  createGame,
  figureSize,
  Game,
  makeBlock,
  meanReaction,
  nextRule,
  press,
  RULES,
  sameRule,
  startMatch,
  step,
  togglePause,
  windowFor,
} from './engine';
import { ageTuning } from '../shared/age';
import { arenaLayout } from '../shared/layout';
import { PORTAL_SCREENS, touchZones } from '../shared/screens';

type Screen = (typeof PORTAL_SCREENS)[number];

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function board(s: Screen): { board: Board; her: Box; hud: Box; bar: Box; width: number; height: number } {
  const l = arenaLayout(s.width, s.height, s.her);
  // a barra do portal no pior caso: a área reduzida do celular
  const scale = s.width > s.height ? 390 / 640 : 390 / 480;
  const bar = touchZones(l.arena.width, l.arena.height, scale).bar;
  return {
    board: boardLayout(l.arena.width, l.arena.height, l.her, l.hudBox, bar),
    her: l.her,
    hud: l.hudBox,
    bar,
    width: l.arena.width,
    height: l.arena.height,
  };
}

function newGame(s: Screen = PORTAL_SCREENS[0], age?: number): Game {
  return createGame(board(s).board, ageTuning(age));
}

/** Avança `seconds` em quadros de 1/60 s (o passo do motor tem teto). */
function advance(g: Game, seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(g, 1 / 60);
  }
}

type Pilot = (g: Game, rng: () => number) => boolean;

/** Joga a partida inteira com um piloto que decide, a cada quadro, se toca. */
function play(g: Game, pilot: Pilot, seed = 1) {
  const rng = seeded(seed);
  const decide = seeded(seed + 100);
  startMatch(g, rng);
  const events: string[] = [];
  for (let t = 0; t < 600 && g.phase === 'playing'; t += 1 / 60) {
    if (pilot(g, decide)) {
      press(g);
    }
    step(g, 1 / 60, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

const waiting = (g: Game) => g.stage === 'show' && g.figure !== null && g.figure.answer === null;

/** Joga bem: toca a certa depois de 0,35 s e deixa as erradas passarem. */
const good: Pilot = (g) => waiting(g) && g.figure!.target && g.figure!.age >= 0.35;
/** Impulsivo: toca tudo o que aparece. */
const impulsive: Pilot = (g) => waiting(g) && g.figure!.age >= 0.3;
/** Parado: nunca toca. */
const passive: Pilot = () => false;

/** Como uma criança: demora `reaction` s, às vezes não vê a certa e às vezes toca a errada. */
function kid(reaction: number, missRate: number, impulseRate: number): Pilot {
  const decided = new WeakMap<object, boolean>();
  return (g, rng) => {
    if (!waiting(g)) {
      return false;
    }
    const f = g.figure!;
    if (!decided.has(f)) {
      decided.set(f, f.target ? rng() >= missRate : rng() < impulseRate);
    }
    return decided.get(f)! && f.age >= reaction;
  };
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const inside = (a: Box, w: number, h: number) =>
  a.x >= 0 && a.y >= 0 && a.x + a.width <= w && a.y + a.height <= h;

describe('Sinal Verde', () => {
  it('começa parado; a partida abre com o aviso da regra (círculo verde), sem figuras', () => {
    const g = newGame();
    assert.equal(g.phase, 'start');
    advance(g, 1);
    assert.equal(g.time, 0);
    startMatch(g, seeded(1));
    assert.equal(g.phase, 'playing');
    assert.equal(g.stage, 'announce');
    assert.deepEqual(g.rule, RULES.first);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['start', 'rule'],
    );
    assert.equal(press(g), null, 'tocar no aviso não conta');
    advance(g, RULES.firstAnnounce + 0.02);
    assert.equal(g.stage, 'show');
    assert.ok(g.figure?.target, 'a primeira figura é uma certa, para mostrar como é');
  });

  it('cada bloco tem as certas, distratoras que repetem só a cor ou só a forma, e a regra antiga', () => {
    const rng = seeded(4);
    let rule = RULES.first;
    let prev: typeof rule | null = null;
    for (let b = 0; b < 40; b++) {
      const block = makeBlock(rule, prev, rng);
      assert.equal(block.length, RULES.perRule);
      const targets = block.filter((l) => l.target);
      assert.equal(targets.length, RULES.targets);
      for (const l of block) {
        assert.equal(l.target, sameRule(l, rule), 'certa é exatamente a da regra');
      }
      const distractors = block.filter((l) => !l.target);
      assert.ok(distractors.filter((l) => l.color === rule.color).length >= 2, 'mesma cor, outra forma');
      assert.ok(distractors.filter((l) => l.shape === rule.shape).length >= 2, 'mesma forma, outra cor');
      if (prev) {
        assert.ok(
          block.some((l) => sameRule(l, prev!)),
          'a regra antiga aparece como distratora',
        );
      } else {
        assert.ok(block[0].target);
      }
      const next = nextRule(rule, rng);
      assert.ok(!sameRule(next, rule), 'a regra nova é diferente');
      prev = rule;
      rule = next;
    }
  });

  it('tocar a certa é acerto (com o tempo de reação); tocar a errada é falso alarme', () => {
    const g = newGame();
    startMatch(g, seeded(1));
    advance(g, RULES.firstAnnounce + 0.02);
    for (let i = 0; i < 30; i++) {
      step(g, 1 / 60);
    }
    assert.equal(press(g), 'hit');
    assert.equal(g.hits, 1);
    assert.ok(meanReaction(g) >= 480 && meanReaction(g) <= 540, `${meanReaction(g)} ms`);
    assert.ok(g.score > RULES.points.hit);
    assert.equal(press(g), null, 'a figura já respondida não conta de novo');
    // uma errada: tocar é falso alarme e zera a sequência
    g.figure = { ...g.figure!, target: false, answer: null, age: 0.2, leave: Infinity };
    const score = g.score;
    assert.equal(press(g), 'falseAlarm');
    assert.equal(g.falseAlarms, 1);
    assert.equal(g.score, score, 'errar não tira pontos');
    assert.equal(g.streak, 0);
  });

  it('deixar a certa passar é omissão; deixar a errada passar é a espera certa', () => {
    const g = newGame();
    startMatch(g, seeded(1));
    const events = play(g, passive);
    assert.equal(g.phase, 'over');
    assert.equal(g.omissions, RULES.rules * RULES.targets);
    assert.equal(g.rejects, RULES.rules * (RULES.perRule - RULES.targets));
    assert.equal(g.hits + g.falseAlarms, 0);
    assert.equal(events.filter((e) => e === 'omission').length, g.omissions);
  });

  it('a regra muda a cada bloco, com aviso e pausa sem figuras, e o tempo de resposta encurta', () => {
    const g = newGame();
    const rng = seeded(3);
    startMatch(g, rng);
    const rules = [g.rule];
    let announceTime = 0;
    for (let t = 0; t < 600 && g.phase === 'playing'; t += 1 / 60) {
      if (g.stage === 'announce') {
        assert.equal(g.figure, null);
        announceTime += 1 / 60;
      }
      if (waiting(g)) {
        assert.ok(Math.abs(g.figure!.window - windowFor(g.level)) < 1e-9);
      }
      step(g, 1 / 60, rng);
      for (const e of g.events) {
        if (e.kind === 'rule') {
          rules.push(e.rule);
        }
      }
      g.events = [];
    }
    assert.equal(g.level, RULES.rules);
    assert.equal(rules.length, RULES.rules + 1); // a primeira entra duas vezes (startMatch)
    for (let i = 2; i < rules.length; i++) {
      assert.ok(!sameRule(rules[i], rules[i - 1]));
    }
    assert.ok(announceTime >= RULES.firstAnnounce + (RULES.rules - 1) * RULES.announce - 0.1);
    assert.ok(windowFor(RULES.rules) < windowFor(1));
    assert.equal(g.shown, RULES.rules * RULES.perRule);
  });

  it('pausado, nada anda; a figura espera', () => {
    const g = newGame();
    startMatch(g, seeded(1));
    advance(g, RULES.firstAnnounce + 0.02);
    const age = g.figure!.age;
    togglePause(g);
    for (let i = 0; i < 300; i++) {
      step(g, 1 / 60);
    }
    assert.equal(g.figure!.age, age);
    assert.equal(press(g), null, 'pausado, tocar não conta');
    togglePause(g);
    advance(g, 0.1);
    assert.ok(g.figure!.age > age);
  });

  it('quem joga bem acerta todas, sem nenhum erro; o impulsivo junta falsos alarmes', () => {
    const best = newGame();
    const events = play(best, good);
    assert.equal(best.phase, 'over');
    assert.equal(best.hits, RULES.rules * RULES.targets);
    assert.equal(best.falseAlarms + best.omissions, 0);
    assert.equal(accuracy(best), 100);
    assert.equal(best.bestStreak, RULES.rules * RULES.perRule);
    assert.ok(events.includes('streak'));
    const rash = newGame();
    play(rash, impulsive);
    assert.equal(rash.falseAlarms, RULES.rules * (RULES.perRule - RULES.targets));
    assert.equal(rash.hits, best.hits);
    assert.ok(rash.score < best.score * 0.8, `impulsivo ${rash.score}, bem ${best.score}`);
    const idle = newGame();
    play(idle, passive);
    assert.ok(idle.score < best.score * 0.3);
  });

  it('nova partida zera tudo', () => {
    const g = newGame();
    play(g, impulsive);
    startMatch(g, seeded(2));
    assert.equal(g.score + g.hits + g.falseAlarms + g.omissions + g.rejects + g.shown, 0);
    assert.equal(g.level, 1);
  });
});

describe('Sinal Verde nas telas do portal', () => {
  it('em toda tela (deitada e em pé), placa e palco cabem e não ficam sob o Guará, o placar ou a barra', () => {
    for (const s of PORTAL_SCREENS) {
      const b = board(s);
      const { card, stage } = b.board;
      for (const [name, box] of [
        ['placa', card],
        ['palco', stage],
      ] as const) {
        assert.ok(inside(box, b.width, b.height), `${s.name}: ${name} fora da tela`);
        assert.ok(!overlaps(box, b.her), `${s.name}: ${name} sob o Guará`);
        assert.ok(!overlaps(box, b.bar), `${s.name}: ${name} sob a barra`);
      }
      assert.ok(!overlaps(stage, b.hud), `${s.name}: palco sob o placar`);
      assert.ok(!overlaps(card, stage), `${s.name}: placa no palco`);
      // a figura (do tamanho dos 4 anos) cabe no palco
      for (const age of [undefined, 4]) {
        assert.ok(
          Math.min(stage.width, stage.height) * 0.9 >= figureSize(ageTuning(age)),
          `${s.name}: palco de ${Math.round(stage.width)}×${Math.round(stage.height)}`,
        );
      }
    }
  });

  it('em toda tela, quem joga bem vence sem erros, e as figuras nascem dentro do palco', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s);
      const rng = seeded(5);
      const decide = seeded(6);
      startMatch(g, rng);
      for (let t = 0; t < 600 && g.phase === 'playing'; t += 1 / 60) {
        const f = g.figure;
        if (f && f.age === 0) {
          const box = { x: f.x - f.size / 2, y: f.y - f.size / 2, width: f.size, height: f.size };
          const st = g.board.stage;
          assert.ok(
            box.x >= st.x - 1e-6 && box.y >= st.y - 1e-6 && box.x + box.width <= st.x + st.width + 1e-6,
            `${s.name}: figura fora do palco`,
          );
          assert.ok(box.y + box.height <= st.y + st.height + 1e-6);
        }
        if (good(g, decide)) {
          press(g);
        }
        step(g, 1 / 60, rng);
        g.events = [];
      }
      assert.equal(g.phase, 'over', s.name);
      assert.equal(g.hits, RULES.rules * RULES.targets, s.name);
      assert.equal(g.falseAlarms + g.omissions, 0, s.name);
    }
  });
});

describe('Sinal Verde pela idade', () => {
  it('aos 4 anos a figura espera mais, é maior e o aviso dura mais; sem idade (ou 7+), como sempre', () => {
    const four = ageTuning(4);
    assert.ok(windowFor(1, four) > windowFor(1));
    assert.equal(windowFor(2, ageTuning(8)), windowFor(2));
    assert.ok(figureSize(four) > figureSize());
    // uma criança lenta (reage em 1,6 s) perde as certas sem ajuste e acerta com ele
    const slow = kid(1.6, 0, 0);
    const adult = newGame();
    play(adult, slow);
    const small = newGame(PORTAL_SCREENS[0], 4);
    play(small, slow);
    assert.deepEqual(small.tuning, four);
    assert.ok(small.hits > adult.hits, `aos 4 anos ${small.hits}, sem idade ${adult.hits}`);
    assert.equal(small.omissions, 0);
  });
});

describe('Sinal Verde: valor esperado (prior do catálogo)', () => {
  const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  it('aos 4 anos (reage em 0,95 s, perde 15%, toca 25% das erradas) a mediana fica perto de 1800; aos 10, de 2500', () => {
    const runs = (age: number | undefined, pilot: () => Pilot) =>
      median(
        Array.from({ length: 21 }, (_, i) => {
          const g = newGame(PORTAL_SCREENS[1], age);
          play(g, pilot(), i + 1);
          return g.score;
        }),
      );
    const four = runs(4, () => kid(0.95, 0.15, 0.25));
    const ten = runs(10, () => kid(0.5, 0.04, 0.08));
    assert.ok(four > 1500 && four < 2300, `4 anos: ${four}`);
    assert.ok(ten > 2200 && ten < 2800, `10 anos: ${ten}`);
    assert.ok(ten > four);
  });
});
