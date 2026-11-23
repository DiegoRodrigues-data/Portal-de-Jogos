// Testes do motor do Estilingue de Sementes.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { LANDSCAPE_SCREENS } from '../shared/screens';
import {
  aimAt,
  aimFromPull,
  createGame,
  fieldEnd,
  Game,
  groundY,
  Input,
  launchVelocity,
  levelCount,
  maxSpeed,
  previewPoints,
  pullMove,
  pullRelease,
  pullStart,
  RULES,
  seedsFor,
  shoot,
  simulateShot,
  slingPoint,
  stageFor,
  startMatch,
  step,
  togglePause,
  unit,
} from './engine';

const DT = 1 / 60;
const IDLE: Input = { up: false, down: false, left: false, right: false };
type Screen = { name: string; width: number; height: number; her: Box };
const DESKTOP = LANDSCAPE_SCREENS[0];

function newGame(screen: Screen = DESKTOP, age?: number): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  return createGame(l.arena.width, l.arena.height, herBody(l.her), ageTuning(age));
}

/** Espera a semente cair (e a festa da fase, se houver). */
function settle(g: Game) {
  for (let i = 0; i < 2000 && (g.shot || g.between > 0) && g.phase === 'playing'; i++) {
    step(g, IDLE, DT);
  }
}

/** Ruído com cara de gaussiana (soma de uniformes), média 0 e desvio ~σ. */
const noise = (rng: () => number, sigma: number) => (rng() + rng() + rng() - 1.5) * 2 * sigma;

/**
 * Piloto: mira no buraco vazio mais perto do estilingue com a melhor mira da busca, e
 * erra um pouco (desvio `sa` graus no ângulo e `sp` na potência, em fração).
 */
function play(g: Game, seed: number, sa: number, sp: number, kinds = new Set<string>()) {
  const rng = mulberry32(seed);
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 100000) {
    if (!g.shot && g.between === 0) {
      const target = g.holes.filter((h) => !h.planted).sort((a, b) => a.x - b.x)[0];
      const aim = aimAt(g, target.x);
      shoot(g, aim.angle + noise(rng, sa), aim.power * (1 + noise(rng, sp)));
    }
    step(g, IDLE, DT);
    for (const e of g.events) {
      kinds.add(e.kind);
    }
    g.events.length = 0;
  }
  return { score: g.score, level: g.level, phase: g.phase, kinds };
}

describe('Estilingue de Sementes', () => {
  it('a 45° com a força toda a semente vai a `reach` larguras do campo (sem vento)', () => {
    const g = newGame();
    startMatch(g, 1);
    g.wind = 0;
    g.mound.height = 0;
    g.holes = [];
    const v = launchVelocity(g, 45, 1);
    assert.ok(Math.abs(Math.hypot(v.vx, v.vy) - maxSpeed(g)) < 1e-6);
    assert.ok(v.vy < 0 && v.vx > 0, 'para cima e para a frente');
    // de cima do estilingue cai um pouco além do alcance teórico; cai no chão ou bate nele
    const r = simulateShot(g, 30, 0.5);
    assert.equal(r.where, 'ground');
    const near = simulateShot(g, 45, 0.3).x;
    const far = simulateShot(g, 45, 0.5).x;
    assert.ok(far > near, 'mais força, mais longe');
  });

  it('o vento empurra para o lado dele', () => {
    const g = newGame();
    startMatch(g, 1);
    g.mound.height = 0;
    g.holes = [];
    g.wind = 0;
    const calm = simulateShot(g, 45, 0.45).x;
    g.wind = 0.1 * RULES.gravity * (fieldEnd(g) - slingPoint(g).x);
    assert.ok(simulateShot(g, 45, 0.45).x > calm);
    g.wind = -g.wind;
    assert.ok(simulateShot(g, 45, 0.45).x < calm);
  });

  it('o tiro baixo bate no cupinzeiro; o alto passa por cima', () => {
    const g = newGame();
    startMatch(g, 1);
    g.wind = 0;
    g.holes = [];
    const sling = slingPoint(g);
    g.mound = { x: sling.x + 300 * unit(g), half: 34 * unit(g), height: 200 * unit(g) };
    // tiro rasante na direção do cupinzeiro
    assert.equal(simulateShot(g, 8, 0.7).where, 'mound');
    assert.equal(simulateShot(g, 70, 0.8).where, 'ground');
  });

  it('cair no buraco planta e pontua (mais no meio); fora, perde a semente', () => {
    const g = newGame();
    startMatch(g, 1);
    g.events.length = 0;
    const [h] = g.holes;
    const aim = aimAt(g, h.x);
    assert.ok(aim.error < 2, `erro da busca ${aim.error}`);
    assert.ok(shoot(g, aim.angle, aim.power));
    assert.equal(g.seeds, seedsFor(g.stage, g.tuning) - 1);
    assert.equal(shoot(g), false, 'uma semente por vez');
    settle(g);
    assert.ok(h.planted);
    const plant = g.events.find((e) => e.kind === 'plant');
    assert.ok(plant && plant.kind === 'plant' && plant.points > RULES.plantPoints + RULES.aimBonus * 0.8);
    g.events.length = 0;
    // num buraco já plantado não planta de novo
    shoot(g, aim.angle, aim.power);
    settle(g);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['shoot', 'miss'],
    );
  });

  it('plantar todos passa de fase com bônus pelas sementes que sobraram; sem semente, acaba', () => {
    const g = newGame();
    startMatch(g, 2);
    for (const h of g.holes) {
      const a = aimAt(g, h.x);
      shoot(g, a.angle, a.power);
      for (let i = 0; i < 600 && g.shot; i++) {
        step(g, IDLE, DT);
      }
    }
    const phase = g.events.find((e) => e.kind === 'phase');
    assert.ok(phase && phase.kind === 'phase' && phase.bonus === RULES.extra * RULES.leftoverPoints);
    settle(g);
    assert.equal(g.level, 2);
    // a partida acaba quando falta semente
    g.seeds = 1;
    g.events.length = 0;
    shoot(g, 85, 0.15);
    settle(g);
    assert.equal(g.phase, 'over');
    assert.ok(g.events.some((e) => e.kind === 'over'));
  });

  it('puxar para trás e para baixo mira para a frente e para cima; puxada curta não lança', () => {
    const g = newGame();
    startMatch(g, 3);
    const k = RULES.maxPull * unit(g);
    const a = aimFromPull(g, { x: 500, y: 500 }, { x: 500 - k / Math.SQRT2, y: 500 + k / Math.SQRT2 });
    assert.ok(Math.abs(a.angle - 45) < 1e-6 && Math.abs(a.power - 1) < 1e-6);
    assert.equal(aimFromPull(g, { x: 0, y: 0 }, { x: -3 * k, y: 0 }).power, 1, 'a força tem teto');
    pullStart(g, 400, 400);
    pullMove(g, 395, 402);
    assert.equal(pullRelease(g), false, 'curta demais');
    assert.equal(g.seeds, seedsFor(g.stage, g.tuning));
    pullStart(g, 400, 400);
    pullMove(g, 400 - k * 0.5, 400 + k * 0.3);
    assert.equal(pullRelease(g), true);
    assert.ok(g.shot);
  });

  it('o teclado mexe a mira dentro dos limites', () => {
    const g = newGame();
    startMatch(g, 4);
    for (let i = 0; i < 300; i++) {
      step(g, { ...IDLE, up: true, right: true }, DT);
    }
    assert.equal(g.angle, RULES.maxAngle);
    assert.equal(g.power, 1);
    for (let i = 0; i < 300; i++) {
      step(g, { ...IDLE, down: true, left: true }, DT);
    }
    assert.equal(g.angle, RULES.minAngle);
    assert.equal(g.power, RULES.minPower);
  });

  it('a trajetória aparece nas fases fáceis e some nas difíceis, e acompanha o voo de verdade', () => {
    const g = newGame();
    startMatch(g, 5);
    g.angle = 50;
    g.power = 0.7;
    const pts = previewPoints(g);
    assert.equal(pts.length, RULES.stages[0].preview);
    // o primeiro ponto é onde a semente está depois de previewStep segundos
    shoot(g, 50, 0.7);
    let t = 0;
    while (t < RULES.previewStep - 1e-9) {
      step(g, IDLE, 1 / 600);
      t += 1 / 600;
    }
    assert.ok(Math.hypot(g.shot!.x - pts[0].x, g.shot!.y - pts[0].y) < 3, 'a prévia segue a física');
    const late = newGame();
    startMatch(late, 5);
    late.stage = stageFor(levelCount());
    assert.deepEqual(previewPoints(late), []);
  });

  it('a pausa congela a semente no ar', () => {
    const g = newGame();
    startMatch(g, 6);
    shoot(g, 45, 0.6);
    step(g, IDLE, DT);
    togglePause(g);
    const x = g.shot!.x;
    step(g, IDLE, 1);
    assert.equal(g.shot!.x, x);
  });

  it('em toda fase, em toda tela, todo buraco é alcançável, fora do cupinzeiro e do Guará', () => {
    for (const [s, seed] of LANDSCAPE_SCREENS.flatMap((s) => [1, 2, 3, 4, 5].map((k) => [s, k] as const))) {
      const g = newGame(s);
      startMatch(g, seed);
      for (let level = 1; level <= levelCount(); level++) {
        for (const h of g.holes) {
          const a = aimAt(g, h.x);
          assert.ok(
            a.error < h.width / 4,
            `${s.name}, semente ${seed}, fase ${level}: erro ${a.error.toFixed(1)}`,
          );
          assert.ok(h.x + h.width / 2 < g.her.x, 'buraco embaixo do Guará');
          assert.ok(Math.abs(h.x - g.mound.x) > g.mound.half + h.width / 2 || g.mound.height === 0);
        }
        // buracos sem encostar um no outro
        const xs = g.holes.map((h) => h.x).sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i++) {
          assert.ok(xs[i] - xs[i - 1] >= g.holes[0].width, `semente ${seed}, fase ${level}: buracos colados`);
        }
        for (const h of g.holes) {
          h.planted = true;
        }
        g.between = 1e-9;
        step(g, IDLE, DT);
        g.events.length = 0;
      }
    }
  });

  it('jogável: quem mira bem planta o canteiro todo; quem mira mal acaba antes, com menos pontos', () => {
    const kinds = new Set<string>();
    let goodSum = 0;
    let badSum = 0;
    for (const seed of [1, 2, 3, 4]) {
      const g2 = newGame();
      startMatch(g2, seed);
      const r = play(g2, seed, 0.3, 0.004, kinds);
      assert.equal(r.phase, 'won', `semente ${seed}: o bom parou na fase ${r.level}`);
      goodSum += r.score;
      const b = newGame();
      startMatch(b, seed);
      const bad = play(b, seed, 4, 0.08, kinds);
      assert.equal(bad.phase, 'over');
      badSum += bad.score;
    }
    assert.ok(badSum < goodSum / 2, `${badSum} × ${goodSum}`);
    for (const k of ['start', 'shoot', 'plant', 'miss', 'phase', 'level', 'won', 'over']) {
      assert.ok(kinds.has(k), `faltou o evento ${k}`);
    }
  });
});

describe('Estilingue de Sementes nas telas do portal', () => {
  it('em toda tela deitada o campo cabe antes do Guará, o estilingue fica na tela e o piloto planta', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const g = newGame(s);
      startMatch(g, 7);
      const sling = slingPoint(g);
      assert.ok(sling.x > 0 && sling.y > 0 && sling.y < groundY(g), s.name);
      assert.ok(groundY(g) < g.height - 20, s.name);
      assert.ok(fieldEnd(g) - sling.x > g.width * 0.45, `${s.name}: campo curto`);
      const r = play(g, 7, 0.3, 0.004);
      assert.equal(r.phase, 'won', `${s.name}: parou na fase ${r.level}`);
    }
  });

  it('o tempo de voo é parecido em toda tela (o campo escala)', () => {
    const times = LANDSCAPE_SCREENS.map((s) => {
      const g = newGame(s);
      startMatch(g, 1);
      g.holes = [];
      g.mound.height = 0;
      shoot(g, 45, 0.8);
      let t = 0;
      while (g.shot && t < 10) {
        step(g, IDLE, DT);
        t += DT;
      }
      return t;
    });
    assert.ok(Math.max(...times) / Math.min(...times) < 1.25, times.join(', '));
  });
});

describe('Estilingue de Sementes pela idade', () => {
  it('aos 4 anos os buracos são maiores, há mais trajetória, menos vento, uma semente a mais e o voo é mais lento', () => {
    for (let level = 1; level <= levelCount(); level++) {
      const adult = stageFor(level, ageTuning(undefined));
      const kid = stageFor(level, ageTuning(4));
      assert.deepEqual(adult, RULES.stages[level - 1]);
      assert.ok(kid.hole > adult.hole && kid.preview >= adult.preview && kid.wind <= adult.wind);
      assert.ok(kid.preview > 0);
    }
    assert.equal(
      seedsFor(RULES.stages[0], ageTuning(4)),
      seedsFor(RULES.stages[0], ageTuning(undefined)) + 1,
    );
    const flown = (age?: number) => {
      const g = newGame(DESKTOP, age);
      startMatch(g, 1);
      shoot(g, 45, 0.6);
      step(g, IDLE, 0.03);
      return g.shot!.t;
    };
    assert.ok(flown(4) < flown());
    const g = newGame(DESKTOP, 4);
    startMatch(g, 2);
    assert.equal(play(g, 2, 0.3, 0.004).phase, 'won');
  });
});
