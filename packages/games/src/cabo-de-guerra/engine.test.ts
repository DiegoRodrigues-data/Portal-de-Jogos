// Testes do motor do Cabo de Guerra. Rodar com `pnpm exec vitest run src/cabo-de-guerra`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, touchZones } from '../shared/screens';
import {
  createGame,
  Game,
  guaraRateAt,
  Mode,
  RULES,
  Side,
  sideAt,
  startMatch,
  step,
  tap,
  tapRate,
  togglePause,
  tugLayout,
} from './engine';

const DT = 1 / 60;
const kinds = (g: Game) => g.events.map((e) => e.kind);
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Partida começada, já puxando (depois da contagem). */
function pulling(mode: Mode = 'solo', tuning = ageTuning(undefined)) {
  const g = createGame(tuning);
  startMatch(g, mode);
  const rng = mulberry32(1);
  while (g.stage === 'ready') {
    step(g, DT, rng);
  }
  g.events.length = 0;
  return { g, rng };
}

/**
 * Piloto: toca `rate` vezes por segundo (com variação de ±30 % em cada intervalo, como uma
 * criança) pelo time 0; a dois, `rate2` pelo time 1. Joga até o fim.
 */
function pilot(rate: number, seed: number, o: { mode?: Mode; rate2?: number; age?: number } = {}) {
  const g = createGame(ageTuning(o.age));
  const rng = mulberry32(seed);
  const hand = mulberry32(seed + 1000);
  startMatch(g, o.mode ?? 'solo');
  const next = [0, 0];
  let t = 0;
  for (let i = 0; i < 500_000 && g.phase === 'playing'; i++) {
    step(g, DT, rng);
    t += DT;
    g.events.length = 0;
    for (const side of [0, 1] as Side[]) {
      const r = side === 0 ? rate : o.rate2;
      if (r === undefined) {
        continue;
      }
      if (g.stage !== 'pull') {
        next[side] = t;
      } else if (t >= next[side]) {
        tap(g, side);
        next[side] = t + (1 / r) * (1 + 0.3 * (2 * hand() - 1));
      }
    }
  }
  return g;
}

describe('Cabo de Guerra: a corda', () => {
  it('cada toque puxa a corda para o seu lado, e um toque sozinho anda impulse/drag do caminho', () => {
    const { g } = pulling('duo');
    tap(g, 0);
    assert.ok(g.vel < 0);
    for (let i = 0; i < 600; i++) {
      step(g, DT);
    }
    assert.ok(Math.abs(g.pos + RULES.impulse / RULES.drag) < 0.01, `pos ${g.pos}`);
    tap(g, 1);
    tap(g, 1);
    assert.ok(g.vel > 0);
    assert.deepEqual(g.taps, [1, 2]);
    assert.deepEqual(g.totalTaps, [1, 2]);
    assert.ok(kinds(g).filter((k) => k === 'tap').length === 3);
  });

  it('a corda anda para quem toca mais; ritmos iguais ficam perto do meio', () => {
    const run = (r0: number, r1: number) => {
      const { g } = pulling('duo');
      const every = [Math.round(60 / r0), Math.round(60 / r1)];
      for (let i = 1; i <= 120 && g.stage === 'pull'; i++) {
        if (i % every[0] === 0) tap(g, 0);
        if (i % every[1] === 0) tap(g, 1);
        step(g, DT);
      }
      return g.pos;
    };
    assert.ok(run(6, 3) < -0.2);
    assert.ok(run(3, 6) > 0.2);
    assert.ok(Math.abs(run(5, 5)) < 0.15);
  });

  it('a velocidade tem teto, mesmo com toques demais num quadro', () => {
    const { g } = pulling('duo');
    for (let i = 0; i < 50; i++) {
      tap(g, 0);
    }
    assert.equal(g.vel, -RULES.maxSpeed);
  });

  it('toques na contagem, no resultado, pausado, antes de começar ou do lado do Guará não contam', () => {
    const idle = createGame();
    tap(idle, 0);
    assert.equal(idle.totalTaps[0], 0);
    const g = createGame();
    startMatch(g, 'solo');
    assert.equal(g.stage, 'ready');
    tap(g, 0);
    assert.equal(g.vel, 0);
    while (g.stage === 'ready') {
      step(g, DT);
    }
    tap(g, 1);
    assert.equal(g.taps[1], 0, 'contra o Guará, o lado dele só ele puxa');
    togglePause(g);
    tap(g, 0);
    assert.equal(g.taps[0], 0);
    togglePause(g);
    g.pos = -0.999;
    tap(g, 0);
    step(g, DT);
    assert.equal(g.stage, 'result');
    const taps = g.totalTaps[0];
    tap(g, 0);
    assert.equal(g.totalTaps[0], taps);
  });
});

describe('Cabo de Guerra: as rodadas contra o Guará', () => {
  it('o lenço na sua bandeira ganha a rodada: 100 × a rodada, e o Guará fica mais forte', () => {
    const { g, rng } = pulling('solo');
    g.round = 3;
    g.pos = -0.99;
    g.vel = -1;
    step(g, DT, rng);
    assert.equal(g.stage, 'result');
    assert.deepEqual(g.last, { winner: 0, points: 300 });
    assert.equal(g.score, 300);
    assert.equal(g.lives, RULES.lives);
    while (g.stage === 'result') {
      step(g, DT, rng);
    }
    assert.equal(g.round, 4);
    assert.equal(g.stage, 'ready');
    assert.equal(g.pos, 0);
  });

  it('se ele puxa até a bandeira dele, você perde uma vida e a rodada não sobe', () => {
    const { g, rng } = pulling('solo');
    for (let i = 0; i < 60 * 20 && g.stage === 'pull'; i++) {
      step(g, DT, rng);
    }
    assert.equal(g.last?.winner, 1, 'sem tocar, ele ganha');
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.score, 0);
    while (g.stage === 'result') {
      step(g, DT, rng);
    }
    assert.equal(g.round, 1);
  });

  it('no fim do tempo ganha quem está com o lenço do seu lado; no meio exato, empate sem custo', () => {
    for (const [pos, winner] of [
      [-0.1, 0],
      [0.1, 1],
      [0, null],
    ] as [number, Side | null][]) {
      const { g } = pulling('duo');
      g.clock = RULES.roundTime - DT / 2;
      g.pos = pos;
      g.vel = 0;
      step(g, DT);
      assert.equal(g.last?.winner, winner);
    }
    const { g } = pulling('solo');
    g.nextGuara = 1e9;
    g.clock = RULES.roundTime - DT / 2;
    step(g, DT);
    assert.equal(g.last?.winner, null);
    assert.equal(g.lives, RULES.lives);
    assert.deepEqual(g.history, [null]);
  });

  it('sem vidas, acaba depois de mostrar o resultado', () => {
    const g = pilot(0.5, 3);
    assert.equal(g.phase, 'over');
    assert.equal(g.lives, 0);
    assert.equal(g.winner, 1);
    assert.equal(g.wins[0], 0);
    assert.ok(g.events.length === 0);
  });

  it('o ritmo dele cresce a cada rodada até o teto, e os toques sorteados dão o ritmo certo', () => {
    for (let r = 1; r < 40; r++) {
      assert.ok(guaraRateAt(r + 1) >= guaraRateAt(r));
      assert.ok(guaraRateAt(r) <= RULES.guaraMax);
    }
    const { g, rng } = pulling('solo');
    g.pos = -1e9; // a rodada não acaba por posição: só conta os toques
    let taps = 0;
    for (let i = 0; i < 60 * 10; i++) {
      g.pos = 0;
      step(g, DT, rng);
      taps += g.events.filter((e) => e.kind === 'tap' && e.side === 1).length;
      g.events.length = 0;
    }
    assert.ok(Math.abs(taps / 10 - RULES.guaraRate) < 0.3, `${taps / 10} toques/s`);
  });
});

describe('Cabo de Guerra: a dois', () => {
  it('melhor de três: acaba quando alguém ganha 2 rodadas, sem vidas', () => {
    const g = pilot(7, 5, { mode: 'duo', rate2: 4 });
    assert.equal(g.phase, 'over');
    assert.equal(g.winner, 0);
    assert.equal(g.wins[0], RULES.duoWins);
    assert.ok(g.wins[1] < RULES.duoWins);
    assert.equal(g.lives, RULES.lives);
    const h = pilot(3, 6, { mode: 'duo', rate2: 7 });
    assert.equal(h.winner, 1);
    assert.equal(h.wins[1], RULES.duoWins);
    assert.ok(h.taps[1] > 0);
  });

  it('a rodada sobe a cada rodada decidida e os dois ritmos ficam guardados', () => {
    const g = pilot(6, 7, { mode: 'duo', rate2: 5.5 });
    assert.equal(g.round, g.history.length);
    assert.ok(tapRate(g, 0)! > 5 && tapRate(g, 0)! < 7, `ritmo ${tapRate(g, 0)}`);
    assert.ok(tapRate(g, 1)! > 4.5 && tapRate(g, 1)! < 6.5);
  });

  it('recomeçar zera a partida e troca de modo', () => {
    const g = pilot(6, 8, { mode: 'duo', rate2: 3 });
    startMatch(g, 'solo');
    assert.equal(g.mode, 'solo');
    assert.deepEqual(g.wins, [0, 0]);
    assert.deepEqual(g.totalTaps, [0, 0]);
    assert.equal(g.score, 0);
    assert.equal(g.round, 1);
    assert.equal(tapRate(g), null);
  });
});

describe('Cabo de Guerra: pausa', () => {
  it('congela a corda, a contagem e os toques dele', () => {
    const { g, rng } = pulling('solo');
    tap(g, 0);
    togglePause(g);
    const snapshot = JSON.stringify({ pos: g.pos, vel: g.vel, clock: g.clock, taps: g.taps });
    for (let i = 0; i < 300; i++) {
      step(g, DT, rng);
    }
    assert.equal(JSON.stringify({ pos: g.pos, vel: g.vel, clock: g.clock, taps: g.taps }), snapshot);
    togglePause(g);
    step(g, DT, rng);
    assert.notEqual(g.clock, 0);
  });
});

describe('Cabo de Guerra: jogabilidade', () => {
  it('quem toca rápido (7 por segundo) ganha várias rodadas; a partida acaba em menos de 2 minutos e meio', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = pilot(7, seed);
      assert.equal(g.phase, 'over');
      assert.ok(g.wins[0] >= 5, `semente ${seed}: ${g.wins[0]} rodadas`);
      assert.ok(g.time < 150, `semente ${seed}: ${g.time.toFixed(0)} s`);
    }
  });

  it('quem toca devagar (1,5 por segundo) ganha pouco e acaba logo', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = pilot(1.5, seed);
      assert.ok(g.wins[0] <= 1, `semente ${seed}: ${g.wins[0]}`);
      assert.ok(g.time < 60);
    }
  });

  it('a pontuação cresce com o ritmo de toques (a métrica mede agilidade)', () => {
    const median = (rate: number, age?: number) => {
      const s = Array.from({ length: 21 }, (_, i) => pilot(rate, i + 1, { age }).score).sort((a, b) => a - b);
      return s[10];
    };
    const scores = [3, 4, 5, 6, 7, 8].map((r) => median(r));
    for (let i = 1; i < scores.length; i++) {
      assert.ok(scores[i] >= scores[i - 1], `ritmos: ${scores.join(', ')}`);
    }
    assert.ok(scores[5] > scores[0] * 3);
    // o "bom" da ficha (prior): ~3 toques/s aos 4 anos e ~6,5 aos 10
    console.log(
      `prior medido: 4 anos (3 toques/s) ${median(3, 4)} · 10 anos (6,5 toques/s) ${median(6.5, 10)}`,
    );
  });
});

describe('Cabo de Guerra nas telas do portal', () => {
  const PX: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
  };

  it('em toda tela deitada, as duas áreas de toque são grandes, iguais, separadas e longe dele e da barra', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const scale = hostLayout(...PX[s.name]).scale;
      const bar = touchZones(s.width, s.height, scale, { left: 0, right: 0 }).bar;
      for (const mode of ['solo', 'duo'] as Mode[]) {
        const l = tugLayout(s.width, s.height, s.her, bar, mode);
        const pads = l.pads.filter((p): p is Box => p !== null);
        assert.equal(pads.length, mode === 'duo' ? 2 : 1);
        for (const p of pads) {
          assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.width <= s.width && p.y + p.height <= s.height, s.name);
          assert.ok(!overlaps(p, s.her), `${s.name}: área atrás dele`);
          assert.ok(!overlaps(p, bar), `${s.name}: área sob a barra`);
          // em px da tela: pelo menos 2 palmos de criança
          assert.ok(p.width * scale > 250 && p.height * scale > 200, `${s.name}: área pequena`);
        }
        if (mode === 'duo') {
          assert.ok(!overlaps(l.pads[0], l.pads[1]!));
          assert.equal(l.pads[0].width, l.pads[1]!.width);
          assert.equal(l.pads[0].height, l.pads[1]!.height);
          // no meio de cada área, cada dedo puxa pelo seu time; fora delas, nada
          const mid = (b: Box) => [b.x + b.width / 2, b.y + b.height / 2] as const;
          assert.equal(sideAt(l, mode, ...mid(l.pads[0])), 0);
          assert.equal(sideAt(l, mode, ...mid(l.pads[1]!)), 1);
          assert.equal(sideAt(l, mode, s.her.x + s.her.width / 2, s.her.y + s.her.height / 2), null);
        } else {
          assert.equal(sideAt(l, mode, s.width / 2, s.height / 2), 0);
        }
        // as bandeiras e a corda cabem no campo, a corda acima do chão e abaixo do placar
        assert.ok(l.center - l.travel > l.ropeX0 && l.center + l.travel < l.ropeX1, s.name);
        assert.ok(l.ropeX0 > 0 && l.ropeX1 <= s.her.x + s.her.width, s.name);
        assert.ok(l.ropeY > l.score[0].y + l.score[0].height + 60 && l.ropeY < s.height - 100, s.name);
        assert.ok(l.center + l.travel + 40 < s.her.x, `${s.name}: bandeira atrás dele`);
      }
    }
  });

  it('tocando no meio de cada área, os dois jogam ao mesmo tempo e a partida acaba', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const scale = hostLayout(...PX[s.name]).scale;
      const bar = touchZones(s.width, s.height, scale, { left: 0, right: 0 }).bar;
      const l = tugLayout(s.width, s.height, s.her, bar, 'duo');
      const g = createGame();
      startMatch(g, 'duo');
      const rng = mulberry32(4);
      for (let i = 0; i < 60 * 120 && g.phase === 'playing'; i++) {
        step(g, DT, rng);
        // dois dedos no mesmo quadro: o da esquerda a cada 8 quadros, o da direita a cada 12
        for (const [side, every] of [
          [0, 8],
          [1, 12],
        ] as const) {
          const p = l.pads[side]!;
          const hit = sideAt(l, 'duo', p.x + p.width * 0.3, p.y + p.height * 0.8);
          if (i % every === 0 && hit !== null) {
            tap(g, hit);
          }
        }
      }
      assert.equal(g.phase, 'over', s.name);
      assert.equal(g.winner, 0, s.name);
    }
  });
});

describe('Cabo de Guerra pela idade', () => {
  it('aos 4 anos o Guará puxa mais devagar e a contagem é mais longa; sem idade (ou 7+), como sempre', () => {
    assert.equal(guaraRateAt(1, ageTuning(8)), guaraRateAt(1));
    assert.ok(guaraRateAt(1, ageTuning(4)) <= RULES.guaraRate * 0.7);
    assert.ok(
      guaraRateAt(1, ageTuning(6)) < guaraRateAt(1) &&
        guaraRateAt(1, ageTuning(6)) > guaraRateAt(1, ageTuning(4)),
    );
    const kid = createGame(ageTuning(4));
    startMatch(kid, 'solo');
    const adult = createGame();
    startMatch(adult, 'solo');
    assert.ok(kid.timer > adult.timer);
    assert.deepEqual(kid.tuning, ageTuning(4), 'a partida guarda o ajuste');
    // o mesmo ritmo (3 toques/s) vai mais longe aos 4 anos
    const median = (age?: number) =>
      Array.from({ length: 11 }, (_, i) => pilot(3, i + 1, { age }).wins[0]).sort((a, b) => a - b)[5];
    assert.ok(median(4) >= median() + 2, `4 anos ${median(4)} × sem idade ${median()}`);
    // a dois, a idade só mexe na contagem: os dois times puxam igual
    const duo = pilot(5, 9, { mode: 'duo', rate2: 5, age: 4 });
    assert.equal(duo.phase, 'over');
  });
});
