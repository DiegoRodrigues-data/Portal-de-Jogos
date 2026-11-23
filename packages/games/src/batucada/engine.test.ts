// Testes do motor da Batucada.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  accuracy,
  bpmFor,
  chartFor,
  createGame,
  eighth,
  Game,
  hitLane,
  laneAt,
  leadFor,
  midi,
  multiplier,
  musicFor,
  noteY,
  parseMelody,
  RULES,
  SONGS,
  stageFor,
  stageLayout,
  startMatch,
  step,
  togglePause,
  windowsFor,
} from './engine';
import { ageTuning } from '../shared/age';
import { arenaLayout, Box } from '../shared/layout';
import { PORTAL_SCREENS, touchZones } from '../shared/screens';

type Screen = (typeof PORTAL_SCREENS)[number];
const DT = 1 / 60;

function newGame(s: Screen = PORTAL_SCREENS[0], age?: number): Game {
  const l = arenaLayout(s.width, s.height, s.her);
  return createGame(l.arena.width, l.arena.height, l.her, l.hudBox, ageTuning(age));
}

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Joga a partida inteira. O piloto recebe cada nota uma vez, quando ela entra na tela,
 * e devolve o atraso (s) com que vai tocá-la, a pista errada ou null para deixá-la passar.
 */
type Pilot = (g: Game, lane: number) => { offset: number; lane: number } | null;

function play(g: Game, pilot: Pilot) {
  startMatch(g);
  const plan: { at: number; lane: number; song: number }[] = [];
  const seen = new Set<object>();
  const events: string[] = [];
  for (let k = 0; k < 60 * 400 && g.phase === 'playing'; k++) {
    for (const n of g.notes) {
      if (!seen.has(n) && n.t - g.t <= leadFor(g.tuning)) {
        seen.add(n);
        const p = pilot(g, n.lane);
        if (p) {
          plan.push({ at: n.t + p.offset, lane: p.lane, song: g.songIndex });
        }
      }
    }
    // toca no quadro mais perto do instante planejado
    for (let i = plan.length - 1; i >= 0; i--) {
      const p = plan[i];
      if (p.song === g.songIndex && g.stage === 'song' && g.t + DT / 2 >= p.at) {
        hitLane(g, p.lane);
        plan.splice(i, 1);
      }
    }
    step(g, DT);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

const perfect: Pilot = (_g, lane) => ({ offset: 0, lane });
const idle: Pilot = () => null;

/** Como uma criança: erra o tempo em até `spread` s, às vezes perde a nota ou toca a pista errada. */
function kid(spread: number, missRate: number, wrongRate: number, seed = 1): Pilot {
  const rng = seeded(seed);
  return (g, lane) => {
    if (rng() < missRate) {
      return null;
    }
    const lanes = SONGS[g.songIndex].lanes;
    const wrong = rng() < wrongRate;
    return { offset: (rng() * 2 - 1) * spread, lane: wrong ? (lane + 1) % lanes : lane };
  };
}

const totalNotes = SONGS.reduce((sum, s) => sum + chartFor(s, s.bpm).length, 0);

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

describe('Batucada', () => {
  it('as músicas são válidas: compassos de 8 colcheias, pistas que existem, melodia e baixo do tamanho certo', () => {
    assert.equal(SONGS.length, 4);
    assert.deepEqual(
      SONGS.map((s) => s.lanes),
      [2, 3, 4, 4],
      'cada música tem mais pistas ou o mesmo',
    );
    for (let i = 1; i < SONGS.length; i++) {
      assert.ok(SONGS[i].bpm > SONGS[i - 1].bpm, 'o andamento sobe a cada música');
    }
    for (const s of SONGS) {
      assert.equal(s.bass.length, s.bars.length, s.id);
      const used = new Set<number>();
      for (const bar of s.bars) {
        assert.equal(bar.length, 8, `${s.id}: "${bar}"`);
        for (const c of bar) {
          if (c !== '.') {
            assert.ok(Number(c) < s.lanes, `${s.id}: pista ${c}`);
            used.add(Number(c));
          }
        }
      }
      assert.equal(used.size, s.lanes, `${s.id}: toda pista tem nota`);
      const melody = parseMelody(s.melody);
      const end = melody[melody.length - 1];
      assert.equal(end[0] + end[1], s.bars.length * 8, `${s.id}: a melodia cobre a música`);
      // compasso a compasso: nenhuma nota atravessa a barra
      for (const [at, d] of melody) {
        assert.ok(Math.floor(at / 8) === Math.floor((at + d - 1) / 8), `${s.id}: nota em ${at}`);
      }
    }
    assert.equal(midi('C4'), 60);
    assert.equal(midi('A4'), 69);
    assert.equal(midi('Bb3'), 58);
  });

  it('as notas caem no tempo da música, e a música toca contagem, melodia, baixo e chimbal', () => {
    const s = SONGS[0];
    const notes = chartFor(s, s.bpm);
    assert.equal(notes[0].t, 0);
    assert.ok(Math.abs(notes[1].t - 2 * eighth(s.bpm)) < 1e-9);
    const music = musicFor(s, s.bpm);
    assert.equal(music.filter((m) => m.kind === 'count').length, RULES.countIn);
    assert.ok(music[0].t < 0, 'a contagem vem antes');
    assert.ok(music.some((m) => m.kind === 'melody') && music.some((m) => m.kind === 'bass'));
    for (let i = 1; i < music.length; i++) {
      assert.ok(music[i].t >= music[i - 1].t, 'em ordem');
    }
  });

  it('tocar no tempo é perfeito; um pouco fora, bom; longe, não conta (e quebra a sequência)', () => {
    const g = newGame();
    startMatch(g);
    const w = windowsFor();
    const n = g.notes[0];
    g.t = n.t - w.perfect / 2;
    assert.equal(hitLane(g, n.lane), 'perfect');
    assert.equal(g.score, RULES.points.perfect);
    const n2 = g.notes[1];
    g.t = n2.t + (w.perfect + w.good) / 2;
    assert.equal(hitLane(g, n2.lane), 'good');
    assert.equal(g.streak, 2);
    const n3 = g.notes[2];
    g.t = n3.t - w.good - 0.05;
    assert.equal(hitLane(g, n3.lane), null);
    assert.equal(g.extra, 1);
    assert.equal(g.streak, 0);
    assert.equal(n3.judged, null, 'a nota continua lá');
    // a pista errada também não acerta
    g.t = n3.t;
    assert.equal(hitLane(g, (n3.lane + 1) % 2), null);
    assert.equal(n3.judged, null);
  });

  it('a nota que passa sem toque é "errou"; o multiplicador sobe a cada 10 seguidas', () => {
    assert.equal(multiplier(0), 1);
    assert.equal(multiplier(9), 1);
    assert.equal(multiplier(10), 2);
    assert.equal(multiplier(100), RULES.maxMultiplier);
    const g = newGame();
    startMatch(g);
    const first = g.notes[0];
    while (first.judged === null) {
      step(g, DT);
    }
    assert.equal(first.judged, 'miss');
    assert.equal(g.miss, 1);
    assert.ok(g.t - first.t <= windowsFor().good + DT + 1e-9);
  });

  it('as quatro músicas tocam em sequência (nível a nível) e a partida termina', () => {
    const g = newGame();
    const events = play(g, idle);
    assert.equal(g.phase, 'over');
    assert.equal(g.level, SONGS.length);
    assert.equal(events.filter((e) => e === 'levelUp').length, SONGS.length - 1);
    assert.equal(events.filter((e) => e === 'song').length, SONGS.length);
    assert.equal(g.miss, totalNotes);
    assert.equal(g.score, 0);
    // a partida dura entre 1 e 2 minutos
    assert.ok(g.time > 60 && g.time < 120, `${g.time} s`);
  });

  it('quem toca no tempo faz tudo perfeito; uma criança faz um pouco de cada; parado, nada', () => {
    const best = newGame();
    const events = play(best, perfect);
    assert.equal(best.perfect, totalNotes);
    assert.equal(best.miss + best.good + best.extra, 0);
    assert.equal(accuracy(best), 100);
    assert.ok(events.includes('combo'));
    const child = newGame();
    play(child, kid(0.14, 0.1, 0.08));
    assert.ok(child.perfect > 0 && child.good > 0 && child.miss > 0, JSON.stringify(child));
    assert.ok(child.score < best.score * 0.7, `criança ${child.score}, no tempo ${best.score}`);
    assert.ok(accuracy(child) > 50 && accuracy(child) < 95);
  });

  it('pausado, a música e as notas param', () => {
    const g = newGame();
    startMatch(g);
    for (let i = 0; i < 120; i++) {
      step(g, DT);
    }
    const t = g.t;
    togglePause(g);
    for (let i = 0; i < 300; i++) {
      step(g, DT);
    }
    assert.equal(g.t, t);
    assert.equal(hitLane(g, 0), null);
    assert.equal(g.extra, 0, 'pausado, tocar não conta');
    togglePause(g);
    step(g, DT);
    assert.ok(g.t > t);
  });

  it('nova partida zera tudo e volta à primeira música', () => {
    const g = newGame();
    play(g, perfect);
    startMatch(g);
    assert.equal(g.score + g.perfect + g.good + g.miss + g.extra, 0);
    assert.equal(g.songIndex, 0);
    assert.equal(g.level, 1);
    assert.ok(g.t < 0);
  });
});

describe('Batucada nas telas do portal', () => {
  it('em toda tela (deitada e em pé), as pistas cabem no lado livre, longe do Guará, do placar e da barra', () => {
    for (const s of PORTAL_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const scale = s.width > s.height ? 390 / 640 : 390 / 480;
      const bar = touchZones(l.arena.width, l.arena.height, scale, { left: 0, right: 0 }).bar;
      for (const lanes of [2, 3, 4]) {
        const st = stageLayout(l.arena.width, l.arena.height, l.her, l.hudBox, lanes);
        const where = `${s.name}, ${lanes} pistas`;
        const area = { x: st.x, y: st.top, width: st.laneWidth * lanes, height: st.hitY + st.drumR - st.top };
        assert.ok(st.laneWidth >= RULES.lane.min, `${where}: pista de ${st.laneWidth} px`);
        assert.ok(area.x >= 0 && area.x + area.width <= l.arena.width, `${where}: fora da tela`);
        assert.ok(st.hitY + st.drumR <= l.arena.height, `${where}: tambor fora da tela`);
        assert.ok(!overlaps(area, l.her), `${where}: sob o Guará`);
        assert.ok(!overlaps(area, l.hudBox), `${where}: sob o placar`);
        assert.ok(!overlaps(area, bar), `${where}: sob a barra`);
        assert.ok(st.hitY - st.top >= 200, `${where}: queda de ${st.hitY - st.top} px`);
        // cada pista responde ao toque no meio dela
        for (let i = 0; i < lanes; i++) {
          assert.equal(laneAt(st, st.x + (i + 0.5) * st.laneWidth), i);
        }
        assert.equal(laneAt(st, st.x - 1), null);
      }
    }
  });

  it('em toda tela, quem toca no tempo faz tudo perfeito, e a nota está no tambor na hora dela', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s);
      play(g, perfect);
      assert.equal(g.perfect, totalNotes, s.name);
      const h = newGame(s);
      startMatch(h);
      const st = stageFor(h);
      const n = h.notes[3];
      h.t = n.t;
      assert.ok(Math.abs(noteY(h, st, n.t) - st.hitY) < 1e-9);
      h.t = n.t - leadFor();
      assert.ok(Math.abs(noteY(h, st, n.t) - st.top) < 1e-9);
    }
  });
});

describe('Batucada pela idade', () => {
  it('aos 4 anos a música é mais lenta, as notas aparecem mais cedo e a janela de acerto é maior', () => {
    const four = ageTuning(4);
    assert.ok(bpmFor(SONGS[0], four) < bpmFor(SONGS[0]));
    assert.equal(bpmFor(SONGS[2], ageTuning(9)), SONGS[2].bpm);
    assert.ok(leadFor(four) > leadFor());
    assert.ok(windowsFor(four).good > windowsFor().good);
    // uma criança que erra o tempo em até 0,18 s acerta mais com o ajuste
    const adult = newGame();
    play(adult, kid(0.18, 0, 0, 3));
    const small = newGame(PORTAL_SCREENS[0], 4);
    play(small, kid(0.18, 0, 0, 3));
    assert.deepEqual(small.tuning, four);
    assert.ok(small.miss < adult.miss, `aos 4 anos ${small.miss} erros; sem idade ${adult.miss}`);
    assert.ok(small.time > adult.time, 'a partida dos menores é mais lenta');
  });
});

describe('Batucada: valor esperado (prior do catálogo)', () => {
  const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  it('aos 4 anos (±0,16 s, perde 20%, 10% na pista errada) a mediana fica perto de 6000; aos 10, de 15000', () => {
    const runs = (age: number | undefined, spread: number, miss: number, wrong: number) =>
      median(
        Array.from({ length: 15 }, (_, i) => {
          const g = newGame(PORTAL_SCREENS[1], age);
          play(g, kid(spread, miss, wrong, i + 1));
          return g.score;
        }),
      );
    const four = runs(4, 0.16, 0.2, 0.1);
    const ten = runs(10, 0.08, 0.05, 0.03);
    assert.ok(four > 4000 && four < 9000, `4 anos: ${four}`);
    assert.ok(ten > 10000 && ten < 22000, `10 anos: ${ten}`);
  });
});
