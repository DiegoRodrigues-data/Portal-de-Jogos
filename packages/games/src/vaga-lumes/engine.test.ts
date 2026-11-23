// Testes do motor dos Vaga-lumes.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS } from '../shared/screens';
import {
  countOf,
  createGame,
  fireflyAt,
  Game,
  moveFocus,
  portalBar,
  radiusOf,
  RULES,
  startMatch,
  statusBox,
  step,
  tap,
  togglePause,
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
  const holes = [herBody(l.her), l.hudBox, statusBox(l.free), portalBar(s.width, s.height, l.arena.x, scale)];
  return { scale, l, holes };
}

function newGame(s: Screen = DESKTOP, tuning?: AgeTuning, seed = 1): Game {
  const { l, holes } = setup(s);
  const rng = mulberry32(seed);
  const g = createGame(l.arena.width, l.arena.height, holes, tuning, rng);
  startMatch(g, rng);
  g.events.length = 0;
  return g;
}

const run = (g: Game, seconds: number, rng = mulberry32(5)) => {
  for (let t = 0; t < seconds; t += DT) {
    step(g, DT, rng);
  }
};

/** Espera a vez da criança, guardando o que piscou. */
function watch(g: Game, rng = mulberry32(5)): number[] {
  const shown: number[] = [];
  let guard = 0;
  while (g.phase === 'playing' && g.stage !== 'input' && guard++ < 10000) {
    step(g, DT, rng);
    for (const e of g.events) {
      if (e.kind === 'show') {
        shown.push(e.index);
      }
    }
    g.events.length = 0;
  }
  return shown;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

type Pilot = {
  /** Quantas piscadas consegue guardar. */
  span: number;
  /** Segundos entre um toque e o próximo. */
  reaction: number;
  random?: boolean;
};
const GOOD: Pilot = { span: 7, reaction: 0.5 };
const LITTLE: Pilot = { span: 4, reaction: 1.2 };
const RANDOM: Pilot = { span: 0, reaction: 0.6, random: true };

/** Joga uma partida: lembra até `span` piscadas; além disso, chuta. */
function play(s: Screen, seed: number, pilot: Pilot, tuning?: AgeTuning) {
  const g = newGame(s, tuning, seed);
  const rng = mulberry32(seed + 1);
  const mind = mulberry32(seed + 2);
  const seen = new Set<string>();
  let think = pilot.reaction;
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 200000) {
    if (g.stage === 'input') {
      think -= DT;
      if (think <= 0) {
        think = pilot.reaction;
        const expected = g.sequence[g.index];
        const remembers = !pilot.random && g.sequence.length <= pilot.span;
        let pick = expected;
        if (!remembers) {
          pick = Math.floor(mind() * g.fireflies.length);
        }
        // pelo ponto, como um dedo, com folga
        const f = g.fireflies[pick];
        const at = fireflyAt(g, f.x + f.r * 0.5, f.y - f.r * 0.4, RULES.touchSlack);
        assert.equal(at, pick, 'o toque perto do vaga-lume pega ele');
        tap(g, at);
      }
    } else {
      think = pilot.reaction;
    }
    step(g, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
  }
  return { g, seen };
}

describe('Vaga-lumes', () => {
  it('mostra a sequência piscando um por um, e depois é a vez da criança', () => {
    const g = newGame();
    const shown = watch(g);
    assert.deepEqual(shown, g.sequence);
    assert.equal(g.sequence.length, RULES.startLength);
    assert.equal(g.stage, 'input');
  });

  it('tocar na ordem certa pontua e a sequência cresce uma no fim, sem mudar o começo', () => {
    const g = newGame();
    watch(g);
    const before = [...g.sequence];
    for (const i of before) {
      assert.equal(tap(g, i), true);
    }
    assert.ok(g.events.some((e) => e.kind === 'round'));
    assert.equal(g.longest, before.length);
    assert.equal(g.score, RULES.stepPoints * before.length + RULES.roundPoints * before.length);
    const shown = watch(g);
    assert.deepEqual(g.sequence.slice(0, before.length), before);
    assert.equal(g.sequence.length, before.length + 1);
    assert.deepEqual(shown, g.sequence);
  });

  it('nunca pisca o mesmo duas vezes seguidas', () => {
    for (let seed = 1; seed < 20; seed++) {
      const g = newGame(DESKTOP, undefined, seed);
      g.sequence.length = 0;
      const rng = mulberry32(seed);
      // a sequência cresce por acertos: simula vários
      for (let n = 0; n < 8; n++) {
        watch(g, rng);
        for (const i of [...g.sequence]) {
          tap(g, i);
        }
      }
      for (let i = 1; i < g.sequence.length; i++) {
        assert.notEqual(g.sequence[i], g.sequence[i - 1]);
      }
    }
  });

  it('errar não tira nada: o certo pisca, e a mesma sequência é mostrada de novo', () => {
    const g = newGame();
    watch(g);
    const seq = [...g.sequence];
    const wrong = (seq[0] + 1) % g.fireflies.length;
    assert.equal(tap(g, wrong), false);
    assert.equal(g.score, 0);
    assert.equal(g.mistakes, 1);
    assert.deepEqual(g.lit && { index: g.lit.index, hint: g.lit.hint }, { index: seq[0], hint: true });
    assert.ok(g.events.some((e) => e.kind === 'wrong'));
    const shown = watch(g);
    assert.deepEqual(shown, seq);
  });

  it('dois erros seguidos encurtam a sequência (nunca abaixo do começo)', () => {
    const g = newGame();
    // cresce até 4
    for (let n = 0; n < 2; n++) {
      watch(g);
      for (const i of [...g.sequence]) {
        tap(g, i);
      }
    }
    watch(g);
    assert.equal(g.sequence.length, 4);
    for (let n = 0; n < RULES.shrinkAfter; n++) {
      watch(g);
      tap(g, (g.sequence[0] + 1) % g.fireflies.length);
    }
    watch(g);
    assert.equal(g.sequence.length, 3);
  });

  it('tocar fora da vez (enquanto pisca) não conta', () => {
    const g = newGame();
    assert.equal(g.stage, 'lead');
    assert.equal(tap(g, 0), null);
    assert.equal(g.mistakes, 0);
  });

  it('parado demais, a sequência é mostrada de novo, sem erro', () => {
    const g = newGame();
    watch(g);
    run(g, RULES.inputTime + 0.1);
    assert.notEqual(g.stage, 'input');
    assert.equal(g.mistakes, 0);
    assert.equal(g.round, 0);
  });

  it('a partida acaba depois das tentativas, sempre com festa', () => {
    const g = newGame();
    for (let n = 0; n < RULES.rounds; n++) {
      watch(g);
      tap(g, (g.sequence[0] + 1) % g.fireflies.length);
    }
    run(g, RULES.afterBad + 0.1);
    assert.equal(g.phase, 'over');
    assert.equal(g.round, RULES.rounds);
  });

  it('a pausa congela a piscada', () => {
    const g = newGame();
    run(g, RULES.lead + 0.05);
    const before = { stage: g.stage, index: g.index, timer: g.timer };
    togglePause(g);
    run(g, 3);
    assert.deepEqual({ stage: g.stage, index: g.index, timer: g.timer }, before);
  });

  it('as setas levam o foco ao vaga-lume mais perto naquela direção', () => {
    const g = newGame();
    g.fireflies = [
      { x: 100, y: 300, r: 40, phase: 0 },
      { x: 300, y: 320, r: 40, phase: 0 },
      { x: 120, y: 500, r: 40, phase: 0 },
      { x: 500, y: 100, r: 40, phase: 0 },
    ];
    g.focus = 0;
    moveFocus(g, 'right');
    assert.equal(g.focus, 1);
    moveFocus(g, 'left');
    assert.equal(g.focus, 0);
    moveFocus(g, 'down');
    assert.equal(g.focus, 2);
    moveFocus(g, 'down');
    assert.equal(g.focus, 2, 'sem ninguém embaixo, fica');
  });

  it('jogável: quem lembra faz sequências longas e pontua muito mais que quem chuta', () => {
    for (const seed of [3, 4, 5]) {
      const good = play(DESKTOP, seed, GOOD);
      const random = play(DESKTOP, seed, RANDOM);
      assert.equal(good.g.phase, 'over');
      assert.ok(good.g.longest >= GOOD.span, `maior ${good.g.longest}`);
      assert.ok(good.g.score >= 3 * random.g.score, `${good.g.score} contra ${random.g.score}`);
      for (const kind of ['show', 'tap', 'round', 'wrong', 'levelUp', 'over']) {
        assert.ok(good.seen.has(kind), `faltou ${kind}`);
      }
    }
  });
});

describe('Vaga-lumes nas telas do portal', () => {
  it('em toda tela (deitada e em pé) os vaga-lumes ficam longe do Guará, do placar e da barra, grandes para o dedo', () => {
    for (const s of PORTAL_SCREENS) {
      const { scale, holes } = setup(s);
      for (const tuning of [ageTuning(undefined), ageTuning(4)]) {
        for (let seed = 1; seed <= 5; seed++) {
          const g = newGame(s, tuning, seed);
          assert.equal(g.fireflies.length, countOf(tuning));
          for (const f of g.fireflies) {
            const box = { x: f.x - f.r, y: f.y - f.r, width: 2 * f.r, height: 2 * f.r };
            for (const h of holes) {
              assert.ok(!overlaps(box, h), `${s.name}: vaga-lume em área proibida`);
            }
            assert.ok(f.x - f.r >= 0 && f.x + f.r <= g.width && f.y - f.r >= 0 && f.y + f.r <= g.height);
          }
          for (let i = 0; i < g.fireflies.length; i++) {
            for (let j = i + 1; j < g.fireflies.length; j++) {
              const a = g.fireflies[i];
              const b = g.fireflies[j];
              assert.ok(
                Math.hypot(a.x - b.x, a.y - b.y) > 2 * (a.r + RULES.touchSlack),
                `${s.name}: colados`,
              );
            }
          }
        }
      }
      assert.ok(
        2 * RULES.radius * scale >= 48,
        `${s.name}: alvo de ${(2 * RULES.radius * scale).toFixed(0)} px`,
      );
      const r = play(s, 7, GOOD);
      assert.ok(r.g.longest >= GOOD.span, `${s.name}: maior ${r.g.longest}`);
    }
  });
});

describe('Vaga-lumes pela idade', () => {
  it('aos 4 anos: menos vaga-lumes, maiores, piscando mais devagar; sem idade, como sempre', () => {
    assert.equal(countOf(ageTuning(undefined)), RULES.fireflies);
    assert.ok(countOf(ageTuning(4)) < RULES.fireflies);
    assert.ok(radiusOf(ageTuning(4)) > RULES.radius);
    const timeShow = (tuning?: AgeTuning) => {
      const g = newGame(DESKTOP, tuning);
      let t = 0;
      while (g.stage !== 'input') {
        step(g, DT);
        t += DT;
      }
      return t;
    };
    assert.ok(timeShow(ageTuning(4)) > timeShow() * 1.2);
  });

  it('uma criança pequena (guarda 4) também chega longe e a partida termina', () => {
    for (const s of PORTAL_SCREENS) {
      const r = play(s, 9, LITTLE, ageTuning(4));
      assert.equal(r.g.phase, 'over');
      assert.ok(r.g.longest >= LITTLE.span, `${s.name}: maior ${r.g.longest}`);
      assert.ok(r.g.wins >= 4);
    }
  });

  it('prior: o que é bom aos 4 e aos 10 anos (medido pelos pilotos)', () => {
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
    const at4 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, LITTLE, ageTuning(4)).g.score));
    const at10 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, GOOD).g.score));
    console.log(`vaga-lumes prior medido: 4 anos ${at4.toFixed(0)}, 10 anos ${at10.toFixed(0)}`);
    assert.ok(at10 > at4);
  });
});
