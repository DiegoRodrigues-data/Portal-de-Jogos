// Testes do motor do Esconde no Ipê.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS } from '../shared/screens';
import {
  answer,
  choiceAt,
  createGame,
  firstCount,
  Game,
  lookTime,
  moveFocus,
  portalBar,
  RULES,
  startMatch,
  step,
  togglePause,
  visible,
} from './engine';

const DT = 1 / 60;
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
  return {
    scale,
    l,
    body: herBody(l.her),
    holes: [l.hudBox, portalBar(s.width, s.height, l.arena.x, scale)],
  };
}

function newGame(s: Screen = DESKTOP, tuning?: AgeTuning, seed = 1): Game {
  const { l, body, holes } = setup(s);
  const g = createGame(l.arena.width, l.arena.height, body, holes, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Espera as flores abrirem. */
function untilAnswer(g: Game, rng = mulberry32(3)) {
  let guard = 0;
  while (g.phase === 'playing' && g.stage !== 'answer' && guard++ < 100000) {
    step(g, DT, rng);
  }
}

const missingOption = (g: Game) => g.options.indexOf(g.animals[g.gone].animal);
const wrongOption = (g: Game) => g.options.findIndex((o) => o !== g.animals[g.gone].animal);
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

type Pilot = { capacity: number; reaction: number; random?: boolean };
const GOOD: Pilot = { capacity: 6, reaction: 0.8 };
const LITTLE: Pilot = { capacity: 3, reaction: 1.6 };
const RANDOM: Pilot = { capacity: 0, reaction: 0.8, random: true };

/** Lembra de todos se forem até `capacity` bichos; senão, chuta entre as figuras. */
function play(s: Screen, seed: number, pilot: Pilot, tuning?: AgeTuning) {
  const g = newGame(s, tuning, seed);
  const rng = mulberry32(seed + 1);
  const mind = mulberry32(seed + 2);
  const seen = new Set<string>();
  let think = pilot.reaction;
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 200000) {
    if (g.stage === 'answer') {
      think -= DT;
      if (think <= 0) {
        think = pilot.reaction;
        const knows = !pilot.random && g.count <= pilot.capacity;
        const pick = knows ? missingOption(g) : Math.floor(mind() * g.options.length);
        // pelo ponto, como um dedo: perto da borda da figura
        const c = g.scene.choices[pick];
        assert.equal(choiceAt(g, c.x + c.width * 0.9, c.y + c.height * 0.1), pick);
        answer(g, pick);
      }
    }
    step(g, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
  }
  return { g, seen };
}

describe('Esconde no Ipê', () => {
  it('a rodada: olhar, as flores fecham e um some, depois escolher', () => {
    const g = newGame();
    assert.equal(g.stage, 'look');
    assert.equal(g.animals.length, RULES.startAnimals);
    assert.ok(g.animals.every((_, i) => visible(g, i)));
    for (let t = 0; t < lookTime(g) + DT; t += DT) {
      step(g, DT);
    }
    assert.equal(g.stage, 'hide');
    assert.ok(
      g.animals.every((_, i) => !visible(g, i)),
      'as flores cobrem todos',
    );
    untilAnswer(g);
    assert.equal(visible(g, g.gone), false, 'o que saiu não está mais lá');
    assert.ok(g.animals.every((_, i) => i === g.gone || visible(g, i)));
  });

  it('os bichos são todos diferentes, em lugares diferentes, e a resposta está entre as figuras', () => {
    for (let seed = 1; seed < 30; seed++) {
      const g = newGame(DESKTOP, undefined, seed);
      const kinds = new Set(g.animals.map((a) => a.animal));
      const spots = new Set(g.animals.map((a) => a.spot));
      assert.equal(kinds.size, g.animals.length);
      assert.equal(spots.size, g.animals.length);
      assert.equal(g.options.length, RULES.choices);
      assert.equal(new Set(g.options).size, RULES.choices);
      assert.ok(missingOption(g) >= 0);
      // as outras figuras são bichos que ainda estão lá (a confusão de verdade)
      const present = g.animals.filter((_, i) => i !== g.gone).map((a) => a.animal);
      const others = g.options.filter((o) => o !== g.animals[g.gone].animal);
      assert.ok(others.every((o) => present.includes(o)));
    }
  });

  it('acertar pontua pelo número de bichos; escolher antes das flores abrirem não conta', () => {
    const g = newGame();
    assert.equal(answer(g, 0), null);
    untilAnswer(g);
    assert.equal(answer(g, missingOption(g)), true);
    assert.equal(g.score, RULES.pointsPerAnimal * RULES.startAnimals);
    assert.equal(g.stage, 'feedback');
    assert.ok(visible(g, g.gone), 'o que saiu volta para comemorar');
    assert.equal(answer(g, 0), null, 'uma resposta por rodada');
  });

  it('errar não tira nada e mostra quem saiu', () => {
    const g = newGame();
    untilAnswer(g);
    assert.equal(answer(g, wrongOption(g)), false);
    assert.equal(g.score, 0);
    assert.equal(g.wrong, 1);
    assert.ok(visible(g, g.gone));
    assert.ok(g.events.some((e) => e.kind === 'wrong'));
  });

  it('dois acertos seguidos põem mais um bicho; dois erros tiram um (nunca abaixo do mínimo)', () => {
    const g = newGame();
    for (let n = 0; n < RULES.streak; n++) {
      untilAnswer(g);
      answer(g, missingOption(g));
    }
    untilAnswer(g);
    assert.equal(g.count, RULES.startAnimals + 1);
    assert.ok(g.most === RULES.startAnimals + 1);
    for (let n = 0; n < RULES.streak; n++) {
      answer(g, wrongOption(g));
      untilAnswer(g);
    }
    assert.equal(g.count, RULES.startAnimals);
    for (let n = 0; n < 6; n++) {
      answer(g, wrongOption(g));
      untilAnswer(g);
    }
    assert.equal(g.count, RULES.minAnimals);
  });

  it('a partida termina depois das rodadas, sempre com festa', () => {
    const g = newGame();
    for (let n = 0; n < RULES.rounds; n++) {
      untilAnswer(g);
      answer(g, wrongOption(g));
    }
    for (let t = 0; t < RULES.afterBad + 0.1; t += DT) {
      step(g, DT);
    }
    assert.equal(g.phase, 'over');
    assert.ok(g.events.some((e) => e.kind === 'over'));
  });

  it('sem pressa: as flores abertas esperam a resposta', () => {
    const g = newGame();
    untilAnswer(g);
    for (let t = 0; t < 60; t += DT) {
      step(g, DT);
    }
    assert.equal(g.stage, 'answer');
  });

  it('a pausa congela a rodada', () => {
    const g = newGame();
    togglePause(g);
    for (let t = 0; t < 20; t += DT) {
      step(g, DT);
    }
    assert.equal(g.stage, 'look');
    togglePause(g);
    untilAnswer(g);
    assert.equal(g.stage, 'answer');
  });

  it('o teclado passa pelas figuras em roda', () => {
    const g = newGame();
    moveFocus(g, -1);
    assert.equal(g.focus, RULES.choices - 1);
    moveFocus(g, 1);
    assert.equal(g.focus, 0);
  });

  it('jogável: quem lembra acerta quase tudo, com mais bichos, e pontua muito mais que quem chuta', () => {
    for (const seed of [5, 6, 7]) {
      const good = play(DESKTOP, seed, GOOD);
      const random = play(DESKTOP, seed, RANDOM);
      assert.equal(good.g.phase, 'over');
      assert.ok(good.g.right >= 9, `${good.g.right} acertos`);
      assert.ok(good.g.most >= 6, `chegou a ${good.g.most} bichos`);
      assert.ok(good.g.score >= 2.5 * random.g.score, `${good.g.score} contra ${random.g.score}`);
      for (const kind of ['look', 'hide', 'reveal', 'right', 'levelUp', 'over']) {
        assert.ok(good.seen.has(kind), `faltou ${kind}`);
      }
    }
  });
});

describe('Esconde no Ipê nas telas do portal', () => {
  it('em toda tela (deitada e em pé) a copa e as figuras ficam fora do Guará, do placar e da barra, grandes para o dedo', () => {
    for (const s of PORTAL_SCREENS) {
      const { scale, body, holes } = setup(s);
      for (const tuning of [ageTuning(undefined), ageTuning(4)]) {
        const g = newGame(s, tuning);
        const sc = g.scene;
        assert.equal(sc.spots.length, RULES.spots, `${s.name}: ${sc.spots.length} lugares na copa`);
        assert.ok(
          sc.spotRadius * 2 * scale >= 44,
          `${s.name}: bicho de ${(sc.spotRadius * 2 * scale).toFixed(0)} px`,
        );
        const boxes = [
          ...sc.spots.map((p) => ({
            x: p.x - sc.spotRadius,
            y: p.y - sc.spotRadius,
            width: 2 * sc.spotRadius,
            height: 2 * sc.spotRadius,
          })),
          ...sc.choices,
        ];
        for (const b of boxes) {
          for (const h of [body, ...holes]) {
            assert.ok(!overlaps(b, h), `${s.name}: algo embaixo de uma área proibida`);
          }
          assert.ok(
            b.x >= 0 && b.y >= 0 && b.x + b.width <= g.width && b.y + b.height <= g.height,
            `${s.name}: fora da tela`,
          );
        }
        for (const c of sc.choices) {
          assert.ok(c.width * scale >= 56, `${s.name}: figura de ${(c.width * scale).toFixed(0)} px`);
          for (const p of sc.spots) {
            assert.ok(p.y + sc.spotRadius < c.y, `${s.name}: a copa desce nas figuras`);
          }
        }
      }
      const r = play(s, 8, GOOD);
      assert.ok(r.g.right >= 8, `${s.name}: ${r.g.right} acertos`);
    }
  });
});

describe('Esconde no Ipê pela idade', () => {
  it('aos 4 anos: começa com menos bichos, olha por mais tempo e as figuras são maiores', () => {
    const adult = newGame();
    const kid = newGame(DESKTOP, ageTuning(4));
    assert.equal(firstCount(ageTuning(4)), RULES.startAnimals - 1);
    assert.equal(kid.animals.length, RULES.startAnimals - 1);
    assert.ok(lookTime(kid) > lookTime(adult));
    assert.ok(kid.scene.choices[0].width > adult.scene.choices[0].width);
    assert.equal(firstCount(ageTuning(undefined)), RULES.startAnimals);
  });

  it('uma criança pequena (lembra de 3) acerta bastante e a partida termina', () => {
    for (const s of PORTAL_SCREENS) {
      const r = play(s, 9, LITTLE, ageTuning(4));
      assert.equal(r.g.phase, 'over');
      assert.ok(r.g.right >= 6, `${s.name}: ${r.g.right} acertos`);
    }
  });

  it('prior: o que é bom aos 4 e aos 10 anos (medido pelos pilotos)', () => {
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
    const at4 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, LITTLE, ageTuning(4)).g.score));
    const at10 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, GOOD).g.score));
    console.log(`esconde-no-ipe prior medido: 4 anos ${at4.toFixed(0)}, 10 anos ${at10.toFixed(0)}`);
    assert.ok(at10 > at4);
  });
});
