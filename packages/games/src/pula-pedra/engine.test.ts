// Testes do motor do Pula-Pedra.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS } from '../shared/screens';
import {
  beatsPerHop,
  chanceTime,
  createGame,
  Game,
  guaraPoint,
  HUD_BOX,
  hopEvery,
  jump,
  partying,
  portalBar,
  RULES,
  startMatch,
  step,
  tapAt,
  togglePause,
  windowOf,
} from './engine';

const DT = 1 / 120;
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
  return { scale, l, holes: [HUD_BOX, portalBar(s.width, s.height, l.arena.x, scale)] };
}

function newGame(s: Screen = DESKTOP, tuning?: AgeTuning, seed = 1): Game {
  const { l, holes } = setup(s);
  const g = createGame(l.arena.width, l.arena.height, holes, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Avança o relógio até `t` (segundos de partida). */
function until(g: Game, t: number, rng = mulberry32(2)) {
  while (g.phase === 'playing' && g.clock < t - 1e-9) {
    step(g, Math.min(DT, t - g.clock), rng);
  }
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

type Pilot = {
  /** Erro de tempo do toque: uniforme em ±jitter, mais um atraso fixo. */
  jitter: number;
  late: number;
  /** Chance de tentar em cada batida. */
  eager: number;
  /** Toca ao acaso, sem ouvir a música (toques por segundo). */
  random?: number;
};
const GOOD: Pilot = { jitter: 0.07, late: 0.01, eager: 1 };
const LITTLE: Pilot = { jitter: 0.22, late: 0.05, eager: 0.75 };
const RANDOM: Pilot = { jitter: 0, late: 0, eager: 0, random: 2 };

/** Joga uma partida tocando na próxima pedra perto de cada chance. */
function play(s: Screen, seed: number, pilot: Pilot, tuning?: AgeTuning) {
  const g = newGame(s, tuning, seed);
  const rng = mulberry32(seed + 1);
  const hand = mulberry32(seed + 2);
  const seen = new Set<string>();
  let j = 0;
  let tapAtTime = Infinity;
  const plan = () => {
    tapAtTime =
      hand() < pilot.eager ? chanceTime(g, j) + pilot.late + (hand() * 2 - 1) * pilot.jitter : Infinity;
  };
  plan();
  let nextRandom = 0;
  while (g.phase === 'playing') {
    if (pilot.random) {
      if (g.clock >= nextRandom) {
        nextRandom = g.clock + hand() * (2 / pilot.random);
        const p = g.path[g.at + 1] ?? g.path[g.at];
        tapAt(g, p.x, p.y, RULES.touchSlack);
      }
    } else {
      if (g.clock >= tapAtTime) {
        const p = g.path[g.at + 1];
        if (p) {
          // perto da pedra, como um dedo
          tapAt(g, p.x + g.stoneRadius * 0.6, p.y + g.stoneRadius * 0.5, RULES.touchSlack);
        }
        tapAtTime = Infinity;
      }
      if (g.clock > chanceTime(g, j) + hopEvery(g) / 2) {
        j += 1;
        plan();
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

describe('Pula-Pedra', () => {
  it('tocar na batida faz o Guará pular para a próxima pedra; bem na batida vale mais', () => {
    const g = newGame();
    until(g, chanceTime(g, 0));
    assert.equal(jump(g), 'hop');
    assert.equal(g.at, 1);
    assert.equal(g.score, RULES.hopPoints + RULES.perfectBonus);
    until(g, chanceTime(g, 1) + RULES.window * 0.8);
    assert.equal(jump(g), 'hop');
    assert.equal(g.score, 2 * RULES.hopPoints + RULES.perfectBonus);
    assert.equal(g.hops, 2);
  });

  it('tocar fora da batida só faz esperar: ninguém cai, e a batida seguinte vale', () => {
    const g = newGame();
    // cedo para a primeira batida: espera ela passar e pula na seguinte
    until(g, chanceTime(g, 0) - RULES.window * 2);
    assert.equal(jump(g), 'wait');
    assert.equal(g.at, 0);
    assert.equal(g.score, 0);
    assert.equal(g.waits, 1);
    assert.equal(g.phase, 'playing');
    until(g, chanceTime(g, 0));
    assert.equal(jump(g), 'wait', 'esta batida ele está esperando');
    until(g, chanceTime(g, 1));
    assert.equal(jump(g), 'hop');
    // tarde para uma batida: a seguinte é de espera, e a outra vale
    until(g, chanceTime(g, 2) + RULES.window * 2);
    assert.equal(jump(g), 'wait');
    until(g, chanceTime(g, 3));
    assert.equal(jump(g), 'wait');
    until(g, chanceTime(g, 4));
    assert.equal(jump(g), 'hop');
  });

  it('tocar sem parar não funciona: cada toque cedo faz esperar a batida', () => {
    const g = newGame();
    const rng = mulberry32(1);
    let next = 0;
    while (g.clock < 20) {
      if (g.clock >= next) {
        jump(g);
        next += 0.1;
      }
      step(g, DT, rng);
    }
    assert.ok(g.hops <= 2, `pulou ${g.hops} vezes tocando sem parar`);
  });

  it('dois toques na mesma batida: o segundo não pula de novo nem pune', () => {
    const g = newGame();
    until(g, chanceTime(g, 0));
    jump(g);
    until(g, chanceTime(g, 0) + 0.05);
    assert.equal(jump(g), null);
    assert.equal(g.at, 1);
    assert.equal(g.waits, 0);
  });

  it('só a próxima pedra pede o pulo; tocar em outra não conta nada', () => {
    const g = newGame();
    until(g, chanceTime(g, 0));
    const far = g.path[3];
    assert.equal(tapAt(g, far.x, far.y), null);
    assert.equal(g.waits, 0);
    const next = g.path[1];
    assert.equal(tapAt(g, next.x + g.stoneRadius, next.y, RULES.touchSlack), 'hop');
  });

  it('do outro lado tem festa e um riacho novo com mais pedras', () => {
    const g = newGame();
    const stones = g.path.length - 2;
    let j = 0;
    while (g.at < g.path.length - 1) {
      until(g, chanceTime(g, j));
      jump(g);
      j += 1;
    }
    assert.equal(g.crossings, 1);
    assert.equal(g.level, 2);
    assert.equal(g.score, (stones + 1) * (RULES.hopPoints + RULES.perfectBonus) + RULES.crossPoints);
    assert.ok(partying(g));
    assert.equal(jump(g), null, 'na festa os toques não contam');
    until(g, g.partyUntil + 0.01);
    assert.equal(g.at, 0);
    assert.equal(g.path.length - 2, stones + RULES.moreStones);
  });

  it('o pulo é um arco que sai de uma pedra e chega na outra', () => {
    const g = newGame();
    until(g, chanceTime(g, 0));
    const a = g.path[0];
    const b = g.path[1];
    jump(g);
    until(g, g.clock + RULES.hopTime / 2);
    const mid = guaraPoint(g);
    assert.ok(mid.air > 0.9);
    assert.ok(mid.y < (a.y + b.y) / 2 - g.stoneRadius);
    until(g, g.clock + RULES.hopTime);
    assert.deepEqual({ x: guaraPoint(g).x, y: guaraPoint(g).y }, b);
  });

  it('o tempo acaba a partida; a pausa congela o relógio', () => {
    const g = newGame();
    until(g, 3);
    togglePause(g);
    const clock = g.clock;
    for (let i = 0; i < 300; i++) {
      step(g, DT);
    }
    assert.equal(g.clock, clock);
    togglePause(g);
    until(g, RULES.duration + 1);
    assert.equal(g.phase, 'over');
    assert.equal(jump(g), null);
  });

  it('as chances de pulo caem nas batidas da música, depois da contagem', () => {
    const g = newGame();
    assert.equal(chanceTime(g, 0), RULES.musicLead + RULES.countIn * RULES.beat);
    for (let j = 1; j < 10; j++) {
      const beats = (chanceTime(g, j) - RULES.musicLead) / RULES.beat;
      assert.ok(Math.abs(beats - Math.round(beats)) < 1e-9);
    }
  });

  it('jogável: quem segue a música atravessa muitas vezes e pontua muito mais que quem toca ao acaso', () => {
    for (const seed of [1, 2, 3]) {
      const good = play(DESKTOP, seed, GOOD);
      const random = play(DESKTOP, seed, RANDOM);
      assert.ok(good.g.crossings >= 10, `${good.g.crossings} travessias`);
      assert.ok(good.g.score >= 2.5 * random.g.score, `${good.g.score} contra ${random.g.score}`);
      assert.ok(good.g.waits <= 2);
      for (const kind of ['beat', 'hop', 'cross', 'levelUp', 'timeUp']) {
        assert.ok(good.seen.has(kind), `faltou ${kind}`);
      }
    }
  });
});

describe('Pula-Pedra nas telas do portal', () => {
  it('em toda tela (deitada e em pé) as pedras ficam na tela, fora do placar e da barra, grandes para o dedo', () => {
    for (const s of PORTAL_SCREENS) {
      const { scale, holes } = setup(s);
      for (const tuning of [ageTuning(undefined), ageTuning(4)]) {
        const g = newGame(s, tuning);
        assert.ok(
          2 * g.stoneRadius * scale >= 48,
          `${s.name}: pedra de ${(2 * g.stoneRadius * scale).toFixed(0)} px`,
        );
        // do primeiro riacho ao mais comprido
        for (let c = 0; c < 6; c++) {
          let j = Math.ceil((g.clock - chanceTime(g, 0)) / hopEvery(g)) + 1;
          while (g.at < g.path.length - 1) {
            until(g, chanceTime(g, j));
            jump(g);
            j += 1;
          }
          const r = g.stoneRadius;
          for (const p of g.path) {
            const stone = { x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r };
            // o Guará de pé na pedra (ou na margem)
            const guara = {
              x: p.x - g.guaraHeight * 0.35,
              y: p.y - g.guaraHeight,
              width: g.guaraHeight * 0.7,
              height: g.guaraHeight,
            };
            for (const h of holes) {
              assert.ok(
                !overlaps(stone, h) && !overlaps(guara, h),
                `${s.name}: pedra ou Guará sob o placar/barra`,
              );
            }
            assert.ok(
              stone.x >= 0 && stone.x + stone.width <= g.width && stone.y + stone.height <= g.height,
              `${s.name}: fora da tela`,
            );
          }
          for (let i = 1; i < g.path.length; i++) {
            const a = g.path[i - 1];
            const b = g.path[i];
            assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * r + 8, `${s.name}: pedras coladas`);
          }
          until(g, g.partyUntil + 0.01);
        }
      }
      const r = play(s, 4, GOOD);
      assert.ok(r.g.crossings >= 8, `${s.name}: ${r.g.crossings} travessias`);
    }
  });
});

describe('Pula-Pedra pela idade', () => {
  it('aos 4 e 5 anos: um pulo a cada duas batidas, janela maior, pedras maiores; 6+ como sempre', () => {
    assert.equal(beatsPerHop(ageTuning(4)), 2);
    assert.equal(beatsPerHop(ageTuning(5)), 2);
    assert.equal(beatsPerHop(ageTuning(6)), 1);
    assert.equal(beatsPerHop(ageTuning(undefined)), 1);
    const kid = newGame(DESKTOP, ageTuning(4));
    const adult = newGame(DESKTOP);
    assert.equal(hopEvery(kid), 2 * RULES.beat);
    assert.ok(windowOf(kid) > windowOf(adult));
    assert.ok(kid.stoneRadius > adult.stoneRadius);
    // um toque um pouco fora da janela de quem tem 7: para os 4 anos ainda pula
    const off = RULES.window * 1.2;
    until(kid, chanceTime(kid, 0) + off);
    until(adult, chanceTime(adult, 0) + off);
    assert.equal(jump(kid), 'hop');
    assert.equal(jump(adult), 'wait');
  });

  it('uma criança pequena (tempo solto, às vezes distraída) também atravessa várias vezes', () => {
    for (const s of PORTAL_SCREENS) {
      const r = play(s, 5, LITTLE, ageTuning(4));
      assert.ok(r.g.crossings >= 3, `${s.name}: ${r.g.crossings} travessias`);
      assert.ok(r.g.hops >= 20, `${s.name}: ${r.g.hops} pulos`);
    }
  });

  it('prior: o que é bom aos 4 e aos 10 anos (medido pelos pilotos)', () => {
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
    const at4 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, LITTLE, ageTuning(4)).g.score));
    const at10 = mean([1, 2, 3, 4].map((seed) => play(DESKTOP, seed, GOOD).g.score));
    console.log(`pula-pedra prior medido: 4 anos ${at4.toFixed(0)}, 10 anos ${at10.toFixed(0)}`);
    assert.ok(at10 > at4);
  });
});
