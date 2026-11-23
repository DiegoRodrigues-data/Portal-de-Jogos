// Testes do motor da Corrida da Seriema.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  AIR_TIME,
  APEX,
  createGame,
  Game,
  Input,
  maxHoleWidth,
  maxMoundWidth,
  meters,
  minGap,
  Obstacle,
  RULES,
  runnerHeight,
  spawnObstacle,
  speedAt,
  startMatch,
  step,
  timeAbove,
  toArenaX,
  toArenaY,
  togglePause,
} from './engine';
import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { LANDSCAPE_SCREENS } from '../shared/screens';

type Screen = (typeof LANDSCAPE_SCREENS)[number];
const DESKTOP = LANDSCAPE_SCREENS[0];
const FRONT = RULES.runnerX + RULES.runner.width;
const IDLE: Input = { jump: false, duck: false };

function arena(screen: Screen) {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  return { ...l, body: herBody(l.her) };
}

function newGame(screen: Screen = DESKTOP, age?: number): Game {
  const l = arena(screen);
  return createGame(l.arena.width, l.arena.height, l.body, l.hudBox, ageTuning(age));
}

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Corrida começada e sem obstáculos (o próximo nasceria longe). */
function match(): Game {
  const g = newGame();
  startMatch(g);
  g.events = [];
  g.spawnAt = 1e9;
  return g;
}

function run(g: Game, seconds: number, input: Input | ((g: Game) => Input) = IDLE, rng = seeded(7)) {
  const events: string[] = [];
  for (let t = 0; t < seconds && g.phase === 'playing'; t += 1 / 60) {
    step(g, typeof input === 'function' ? input(g) : input, 1 / 60, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

function obstacle(kind: Obstacle['kind'], x: number, width: number, height = 0): Obstacle {
  return { kind, x, width, height, passed: false, hit: false, look: 0 };
}

// Jogador automático que joga bem: olha o primeiro obstáculo que ainda não passou.
// Cupinzeiro e buraco: pula quando o meio do pulo cai no meio do obstáculo. Galho:
// abaixa um pouco antes e segue abaixada até ele passar.
function autopilot(g: Game): Input {
  const r = g.runner;
  for (const o of g.obstacles) {
    if (o.hit || o.x + o.width < RULES.runnerX) {
      continue;
    }
    if (o.kind === 'galho') {
      return { jump: false, duck: o.x - FRONT < g.speed * 0.25 };
    }
    const center = o.x + o.width / 2 - (RULES.runnerX + RULES.runner.width / 2);
    return { jump: r.onGround && center <= (g.speed * AIR_TIME) / 2, duck: false };
  }
  return IDLE;
}

/** Joga até `limit` metros ou o fim; devolve os metros. */
function play(g: Game, pilot: (g: Game) => Input, seed: number, limit = 1500, seconds = 400) {
  const rng = seeded(seed);
  for (let t = 0; t < seconds && g.phase === 'playing' && meters(g) < limit; t += 1 / 60) {
    step(g, pilot(g), 1 / 60, rng);
    g.events = [];
  }
  return meters(g);
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

describe('Corrida da Seriema', () => {
  it('começa na tela inicial, parada, com 3 penas e sem obstáculos', () => {
    const g = newGame();
    assert.equal(g.phase, 'start');
    step(g, { jump: true, duck: false }, 1 / 60);
    assert.equal(g.distance, 0);
    assert.equal(g.runner.h, 0);
    startMatch(g);
    assert.equal(g.phase, 'playing');
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.obstacles.length, 0);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['start'],
    );
  });

  it('o pulo tem altura fixa: sobe até o APEX e volta ao chão em AIR_TIME', () => {
    const g = match();
    let top = 0;
    let frames = 0;
    step(g, { jump: true, duck: false }, 1 / 60);
    while (!g.runner.onGround && frames < 120) {
      step(g, { jump: true, duck: false }, 1 / 60); // segurar não muda nada
      top = Math.max(top, g.runner.h);
      frames++;
    }
    assert.ok(Math.abs(top - APEX) < 6, `altura ${top}, esperado ${APEX}`);
    assert.ok(Math.abs((frames + 1) / 60 - AIR_TIME) < 0.05, `${(frames + 1) / 60} s no ar`);
    assert.equal(g.jumps, 1);
    // segurar o botão não pula de novo; soltar e apertar, sim
    run(g, 0.3, { jump: true, duck: false });
    assert.equal(g.jumps, 1);
    run(g, 1 / 60, IDLE);
    run(g, 1 / 60, { jump: true, duck: false });
    assert.equal(g.jumps, 2);
  });

  it('um toque rápido entre dois quadros também pula, e o pedido espera o chão por um instante', () => {
    const g = match();
    step(g, { jump: false, duck: false, jumpPress: true }, 1 / 60);
    assert.equal(g.jumps, 1);
    // no ar, perto de pousar: o pedido fica guardado e sai ao tocar o chão
    run(g, AIR_TIME - 0.1, IDLE);
    assert.equal(g.runner.onGround, false);
    step(g, { jump: false, duck: false, jumpPress: true }, 1 / 60);
    run(g, 0.12, IDLE);
    assert.equal(g.jumps, 2);
  });

  it('abaixada passa sob o galho; em pé, bate e perde uma pena (e o galho para de contar)', () => {
    const ducked = match();
    ducked.obstacles.push(obstacle('galho', FRONT + 30, 100, 26));
    run(ducked, 1.2, { jump: false, duck: true });
    assert.equal(ducked.lives, RULES.lives);
    assert.equal(ducked.cleared, 1);
    assert.equal(runnerHeight(ducked.runner), RULES.runner.duckHeight);

    const standing = match();
    standing.obstacles.push(obstacle('galho', FRONT + 30, 100, 26));
    const events = run(standing, 1.2);
    assert.equal(standing.lives, RULES.lives - 1);
    assert.equal(standing.crashes, 1);
    assert.equal(events.filter((e) => e === 'crash').length, 1, 'bate uma vez só');
    assert.equal(standing.cleared, 0);
    assert.equal(standing.phase, 'playing');
  });

  it('o cupinzeiro pede pulo; parada, ela bate', () => {
    const g = match();
    g.obstacles.push(obstacle('cupinzeiro', FRONT + 200, 40, 50));
    run(g, 1.5, autopilot);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.cleared, 1);
    const h = match();
    h.obstacles.push(obstacle('cupinzeiro', FRONT + 200, 40, 50));
    run(h, 1.5);
    assert.equal(h.lives, RULES.lives - 1);
  });

  it('pisar no buraco custa uma pena e ele ganha pinguela; pulando, passa', () => {
    const g = match();
    g.obstacles.push(obstacle('buraco', FRONT + 100, 80));
    run(g, 0.7);
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(g.obstacles[0].hit);
    assert.equal(g.runner.h, 0, 'continua no chão, sem cair');
    const h = match();
    h.obstacles.push(obstacle('buraco', FRONT + 100, 80));
    run(h, 1.5, autopilot);
    assert.equal(h.lives, RULES.lives);
    assert.equal(h.cleared, 1);
  });

  it('três batidas e a corrida acaba', () => {
    const g = newGame();
    startMatch(g);
    const events = run(g, 120, IDLE, seeded(3));
    assert.equal(g.phase, 'over');
    assert.equal(g.lives, 0);
    assert.equal(g.crashes, RULES.lives);
    assert.equal(events.filter((e) => e === 'over').length, 1);
  });

  it('o espaço entre obstáculos nunca é menor que o alcance do pulo, e todo obstáculo é transponível', () => {
    for (const age of [undefined, 4, 6]) {
      const g = newGame(DESKTOP, age);
      startMatch(g);
      const rng = seeded(11);
      for (let level = 1; level <= RULES.speed.maxLevel; level++) {
        g.level = level;
        g.speed = speedAt(level, g.tuning);
        g.obstacles = [];
        for (let i = 0; i < 300; i++) {
          spawnObstacle(g, rng);
        }
        const v = g.speed;
        const plan = Math.max(v, speedAt(level + 1, g.tuning));
        for (let i = 0; i < g.obstacles.length; i++) {
          const o = g.obstacles[i];
          if (o.kind === 'cupinzeiro') {
            assert.ok(o.width <= Math.max(RULES.cupinzeiro.minWidth, maxMoundWidth(v, o.height)) + 1e-6);
            // o pulo passa por cima com folga
            assert.ok(
              v * timeAbove(o.height) >= o.width + RULES.runner.width,
              `cupinzeiro ${o.width}×${o.height}`,
            );
          } else if (o.kind === 'buraco') {
            assert.ok(o.width <= maxHoleWidth(v) + 1e-6);
            assert.ok(v * AIR_TIME >= o.width + RULES.clearMargin - 1e-6);
          } else {
            assert.ok(RULES.galho.clearance > RULES.runner.duckHeight, 'abaixada cabe sob o galho');
          }
          if (i > 0) {
            const prev = g.obstacles[i - 1];
            const gap = o.x - (prev.x + prev.width);
            assert.ok(gap >= minGap(plan, g.tuning) - 1e-6, `nível ${level}: espaço ${gap}`);
          }
        }
        assert.ok(new Set(g.obstacles.map((o) => o.kind)).size === (level >= 3 ? 3 : level >= 2 ? 2 : 1));
      }
    }
  });

  it('os primeiros obstáculos são cupinzeiros baixos', () => {
    const g = newGame();
    startMatch(g);
    g.level = RULES.speed.maxLevel;
    const rng = seeded(5);
    for (let i = 0; i < RULES.easyStart; i++) {
      spawnObstacle(g, rng);
    }
    for (const o of g.obstacles) {
      assert.equal(o.kind, 'cupinzeiro');
      assert.ok(o.height <= RULES.cupinzeiro.easyHeight);
    }
  });

  it('a velocidade sobe um degrau a cada trecho, avisa e para no teto', () => {
    const g = match();
    const events = run(g, 400, (m) => {
      m.lives = RULES.lives; // sem obstáculos, ninguém bate
      return IDLE;
    });
    assert.equal(g.phase, 'playing');
    assert.equal(g.level, RULES.speed.maxLevel);
    assert.ok(Math.abs(g.speed - speedAt(RULES.speed.maxLevel)) < 1e-6);
    assert.equal(events.filter((e) => e === 'levelUp').length, RULES.speed.maxLevel - 1);
    assert.ok(events.includes('milestone'));
    assert.equal(g.milestone % RULES.milestoneMeters, 0);
  });

  it('pausado, tudo congela; P retoma sem perder nada', () => {
    const g = match();
    run(g, 1);
    const d = g.distance;
    togglePause(g);
    assert.equal(g.phase, 'paused');
    for (let i = 0; i < 60; i++) {
      step(g, { jump: true, duck: false }, 1 / 60);
    }
    assert.equal(g.distance, d);
    assert.equal(g.jumps, 0);
    togglePause(g);
    run(g, 0.5);
    assert.ok(g.distance > d);
  });

  it('nova corrida zera tudo', () => {
    const g = newGame();
    startMatch(g);
    run(g, 60, IDLE, seeded(2));
    startMatch(g);
    assert.equal(g.distance, 0);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.crashes + g.cleared + g.jumps, 0);
    assert.equal(g.obstacles.length, 0);
  });
});

describe('Corrida da Seriema nas telas do portal', () => {
  it('em toda tela deitada a pista cabe, o pulo fica abaixo do placar e os obstáculos nascem atrás do Guará', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const l = arena(s);
      const g = createGame(l.arena.width, l.arena.height, l.body, l.hudBox);
      assert.ok(g.width - FRONT >= RULES.minVisible - 1e-6, `${s.name}: pista de ${g.width - FRONT} u`);
      const top = toArenaY(g, APEX + RULES.runner.height);
      const x0 = toArenaX(g, RULES.runnerX);
      const x1 = toArenaX(g, FRONT);
      const runner = {
        x: Math.min(x0, x1),
        y: top,
        width: Math.abs(x1 - x0),
        height: g.track.groundPx - top,
      };
      assert.ok(!overlaps(runner, l.hudBox) && runner.y >= 0, `${s.name}: seriema sob o placar`);
      assert.ok(g.track.groundPx <= l.arena.height, `${s.name}: chão fora da tela`);
      // o ponto de nascer fica atrás do corpo do Guará
      const spawn = toArenaX(g, g.width + 1);
      assert.ok(
        spawn >= l.body.x - 1 && spawn <= l.body.x + l.body.width + 1,
        `${s.name}: nasce em ${spawn}`,
      );
    }
  });

  it('em toda tela, o jogador automático passa de 1500 m sem bater (três sementes)', () => {
    for (const s of LANDSCAPE_SCREENS) {
      for (const seed of [1, 2, 3]) {
        const g = newGame(s);
        startMatch(g);
        const m = play(g, autopilot, seed);
        assert.ok(m >= 1500, `${s.name}, semente ${seed}: parou em ${m} m`);
        assert.equal(g.crashes, 0, `${s.name}, semente ${seed}: bateu ${g.crashes} vezes`);
        assert.equal(g.level, RULES.speed.maxLevel);
      }
    }
  });

  it('quem joga mal (nunca pula nem abaixa) termina cedo, com as três penas perdidas', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const g = newGame(s);
      startMatch(g);
      const m = play(g, () => IDLE, 4);
      assert.equal(g.phase, 'over');
      assert.ok(m < 150, `${s.name}: ${m} m sem jogar`);
    }
  });
});

describe('Corrida da Seriema pela idade', () => {
  it('aos 4 anos a pista corre mais devagar e o espaço conta uma reação mais lenta; o pulo é o mesmo', () => {
    const four = ageTuning(4);
    assert.equal(speedAt(1), RULES.speed.start);
    assert.equal(speedAt(3, ageTuning(7)), speedAt(3));
    assert.ok(Math.abs(speedAt(1, four) - RULES.speed.start * four.pace) < 1e-9);
    assert.ok(speedAt(1, ageTuning(6)) > speedAt(1, four) && speedAt(1, ageTuning(6)) < speedAt(1));
    const v = speedAt(1, four);
    assert.ok(minGap(v, four) / v > minGap(v) / v);
    const adult = newGame();
    const kid = newGame(DESKTOP, 4);
    for (const g of [adult, kid]) {
      startMatch(g);
      play(g, autopilot, 1, 1e9, 10);
    }
    assert.deepEqual(kid.tuning, four, 'a corrida guarda o ajuste');
    assert.equal(kid.phase, 'playing');
    assert.ok(
      kid.distance < adult.distance * 0.75,
      `aos 4 anos ${kid.distance} u; sem idade ${adult.distance} u`,
    );
    // o jogador automático também vence aos 4 anos, em todas as telas
    for (const s of LANDSCAPE_SCREENS) {
      const g = newGame(s, 4);
      startMatch(g);
      assert.ok(play(g, autopilot, 2) >= 1500, `${s.name}: aos 4 anos parou em ${meters(g)} m`);
      assert.equal(g.crashes, 0);
    }
  });
});

describe('Corrida da Seriema: valor esperado (prior do catálogo)', () => {
  // Como uma criança: pula um pouco cedo ou tarde (até `spread` s) e às vezes não vê o obstáculo.
  function kid(spread: number, forget: number, seed: number) {
    const d = seeded(seed + 50);
    const plan = new Map<Obstacle, { off: number; skip: boolean }>();
    return (g: Game): Input => {
      for (const o of g.obstacles) {
        if (o.hit || o.x + o.width < RULES.runnerX) {
          continue;
        }
        if (!plan.has(o)) {
          plan.set(o, { off: (d() * 2 - 1) * spread, skip: d() < forget });
        }
        const p = plan.get(o)!;
        if (p.skip) {
          return IDLE;
        }
        if (o.kind === 'galho') {
          return { jump: false, duck: o.x - FRONT < g.speed * (0.25 + p.off) };
        }
        const center = o.x + o.width / 2 - (RULES.runnerX + RULES.runner.width / 2);
        return { jump: g.runner.onGround && center <= g.speed * (AIR_TIME / 2 + p.off), duck: false };
      }
      return IDLE;
    };
  }
  const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

  it('aos 4 anos (±0,12 s, perde 15%) a mediana fica perto de 250 m; aos 10 (±0,08 s, perde 5%), de 1100 m', () => {
    const screen = LANDSCAPE_SCREENS[1];
    const runs = (age: number, spread: number, forget: number) =>
      median(
        Array.from({ length: 25 }, (_, i) => {
          const g = newGame(screen, age);
          startMatch(g);
          return play(g, kid(spread, forget, i + 1), i + 1, 1e9, 900);
        }),
      );
    const four = runs(4, 0.12, 0.15);
    const ten = runs(10, 0.08, 0.05);
    assert.ok(four > 120 && four < 400, `4 anos: ${four} m`);
    assert.ok(ten > 600 && ten < 2000, `10 anos: ${ten} m`);
  });
});
