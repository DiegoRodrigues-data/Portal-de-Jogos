// Testes do motor do Balão Flutuante.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { LANDSCAPE_SCREENS } from '../shared/screens';
import {
  aimY,
  balloonBoxes,
  balloonHeight,
  capLevel,
  createGame,
  EngineEvent,
  Game,
  gapFor,
  Input,
  maxShift,
  meters,
  moveBalloon,
  Obstacle,
  obstacleBoxes,
  reachIn,
  resizeGame,
  RULES,
  speedFor,
  startMatch,
  step,
  togglePause,
} from './engine';

const DT = 1 / 60;
type Screen = { name: string; width: number; height: number; her: Box };
const DESKTOP: Screen = LANDSCAPE_SCREENS[0];
const UP: Input = { up: true };
const IDLE: Input = { up: false };

function newGame(screen: Screen = DESKTOP, tuning?: AgeTuning): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox, tuning);
  startMatch(g);
  g.events.length = 0;
  return g;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** O próximo obstáculo que o balão ainda precisa atravessar. */
const nextObstacle = (g: Game): Obstacle | undefined =>
  g.obstacles.find((o) => o.x + o.width > g.balloonX - RULES.radius);

/**
 * Piloto: a cada `reaction` segundos olha o próximo vão e decide segurar ou soltar (fica
 * assim até a próxima olhada), prevendo onde o balão estará daqui a `lead` s. `aimNoise`
 * erra a mira (px) em cada vão.
 */
function play(
  g: Game,
  seed: number,
  opts: { reaction?: number; lead?: number; aimNoise?: number; maxMeters?: number; maxSeconds?: number } = {},
) {
  const { reaction = 0.1, lead = 0.35, aimNoise = 0, maxMeters = 3000, maxSeconds = 1200 } = opts;
  const rng = mulberry32(seed);
  const hand = mulberry32(seed + 77);
  const noise = new Map<number, number>();
  let think = 0;
  let hold = false;
  const seen = new Set<string>();
  while (g.phase === 'playing' && meters(g) < maxMeters && g.time < maxSeconds) {
    think -= DT;
    if (think <= 0) {
      think = reaction;
      const o = nextObstacle(g);
      let target = (g.minY + g.maxY) / 2;
      if (o) {
        if (!noise.has(o.id)) {
          noise.set(o.id, (hand() * 2 - 1) * aimNoise);
        }
        target = aimY(o) + noise.get(o.id)!;
      }
      hold = g.y + g.vy * lead > target;
    }
    step(g, { up: hold }, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
  }
  return { meters: meters(g), bumps: g.bumps, seeds: g.seedsCaught, seen, level: g.level };
}

describe('Balão Flutuante', () => {
  it('começa no meio do céu, parado, com três corações', () => {
    const g = newGame();
    assert.equal(g.phase, 'playing');
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.vy, 0);
    assert.ok(g.y > g.minY && g.y < g.maxY);
    assert.equal(g.obstacles.length, 0);
  });

  it('segurar sobe acelerando aos poucos; soltar desce; a velocidade tem limite', () => {
    const g = newGame();
    g.y = (g.minY + g.maxY) / 2;
    moveBalloon(g, true, DT);
    const v1 = g.vy;
    assert.ok(v1 < 0 && v1 > -RULES.lift * DT * 1.01, 'não dá tranco: acelera aos poucos');
    for (let i = 0; i < 10; i++) {
      moveBalloon(g, true, DT);
    }
    assert.ok(g.vy < v1, 'continua acelerando para cima');
    // solto, ele freia antes de descer: inércia
    const y = g.y;
    moveBalloon(g, false, DT);
    assert.ok(g.y < y, 'ainda sobe logo depois de soltar');
    for (let i = 0; i < 120; i++) {
      moveBalloon(g, false, DT);
      g.y = (g.minY + g.maxY) / 2;
    }
    assert.ok(g.vy > 0, 'desce');
    for (let i = 0; i < 600; i++) {
      moveBalloon(g, true, DT);
      g.y = (g.minY + g.maxY) / 2;
      assert.ok(Math.abs(g.vy) <= RULES.maxSpeed);
    }
  });

  it('o céu e o chão são macios: encosta, para e não perde coração', () => {
    const g = newGame();
    for (let i = 0; i < 300; i++) {
      moveBalloon(g, true, DT);
    }
    assert.equal(g.y, g.minY);
    assert.equal(g.vy, 0);
    for (let i = 0; i < 400; i++) {
      moveBalloon(g, false, DT);
    }
    assert.equal(g.y, g.maxY);
    assert.equal(g.vy, 0);
    // a partida inteira encostado no chão, antes do primeiro obstáculo: sem dano
    const h = newGame();
    for (let t = 0; t < RULES.firstAfter - 0.5; t += DT) {
      step(h, IDLE, DT);
    }
    assert.equal(h.lives, RULES.lives);
  });

  it('bater num galho tira um coração e deixa invencível por um tempo; sem corações, fim', () => {
    const g = newGame();
    g.untilNext = 1e9;
    const wall: Obstacle = {
      id: 99,
      x: g.balloonX - 10,
      width: RULES.obstacleWidth,
      gapTop: 0,
      gapBottom: 0,
      parts: [{ dx: 0, y: 0, width: RULES.obstacleWidth, height: g.height }],
      look: 0,
      passed: false,
    };
    g.obstacles.push(wall);
    step(g, IDLE, DT);
    assert.deepEqual(
      g.events.map((e) => e.kind),
      ['bump'],
    );
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(g.hurt > 0);
    g.events.length = 0;
    // invencível: atravessa sem perder mais
    for (let t = 0; t < RULES.hurtTime - 0.1; t += DT) {
      wall.x = g.balloonX - 10;
      step(g, IDLE, DT);
    }
    assert.equal(g.lives, RULES.lives - 1);
    for (let i = 0; i < 2 * 60 * RULES.hurtTime + 10 && g.phase === 'playing'; i++) {
      wall.x = g.balloonX - 10;
      step(g, IDLE, DT);
    }
    assert.equal(g.phase, 'over');
    assert.equal(g.lives, 0);
    assert.equal(g.bumps, RULES.lives);
  });

  it('semente soma; a cada tantas, um coração (se faltar)', () => {
    const g = newGame();
    g.untilNext = 1e9;
    g.lives = 1;
    for (let i = 1; i <= RULES.seedsPerHeart; i++) {
      g.seeds.push({ id: 1000 + i, x: g.balloonX, y: g.y });
      step(g, IDLE, DT);
      assert.equal(g.seedsCaught, i);
    }
    assert.ok(g.events.some((e) => e.kind === 'heal'));
    assert.equal(g.lives, 2);
    assert.equal(g.seeds.length, 0);
  });

  it('a distância vira metros e a cada tantos metros sobe de nível e acelera, até um limite', () => {
    const g = newGame();
    g.untilNext = 1e9;
    const events: EngineEvent[] = [];
    while (meters(g) < RULES.metersPerLevel + 1) {
      g.y = g.minY;
      step(g, IDLE, DT);
      events.push(...g.events);
      g.events.length = 0;
    }
    assert.ok(events.some((e) => e.kind === 'levelUp' && e.level === 2));
    assert.ok(speedFor(2) > speedFor(1));
    assert.ok(gapFor(5) < gapFor(1));
    assert.equal(speedFor(capLevel()), RULES.speedMax);
    assert.equal(speedFor(capLevel() + 20), RULES.speedMax);
    assert.ok(gapFor(capLevel() + 20) >= RULES.gapMin * balloonHeight() - 1e-9);
  });

  it('cada vão novo fica ao alcance do anterior, com a física do balão', () => {
    const g = newGame();
    const rng = mulberry32(3);
    let prev: Obstacle | null = null;
    let checked = 0;
    for (let t = 0; t < 400; t += DT) {
      g.y = (g.minY + g.maxY) / 2; // fica parado no meio, sem bater: só olha a geração
      g.hurt = 10;
      step(g, IDLE, DT, rng);
      const last = g.obstacles[g.obstacles.length - 1];
      if (last && last !== prev) {
        if (prev) {
          const spacing = last.x - prev.x;
          const shift = Math.abs(aimY(last) - aimY(prev));
          assert.ok(shift <= maxShift(g, spacing) + 1e-6, `salto de ${shift} px`);
          checked++;
        }
        assert.ok(last.gapBottom - last.gapTop >= gapFor(g.level) - 1e-6);
        assert.ok(last.gapTop >= RULES.ceiling - 1e-6 && last.gapBottom <= g.groundY + 1e-6);
        prev = last;
      }
    }
    assert.ok(checked > 100, `só ${checked} vãos`);
    assert.ok(reachIn(1) > reachIn(0.5) && reachIn(0) === 0);
  });

  it('pausa congela tudo', () => {
    const g = newGame();
    togglePause(g);
    const y = g.y;
    step(g, UP, 0.5);
    assert.equal(g.y, y);
    assert.equal(g.traveled, 0);
    togglePause(g);
    step(g, UP, 0.1);
    assert.ok(g.y < y);
  });

  it('determinístico: a mesma semente e o mesmo piloto dão a mesma viagem', () => {
    const a = play(newGame(), 5, { reaction: 0.3, aimNoise: 30, maxMeters: 800 });
    const b = play(newGame(), 5, { reaction: 0.3, aimNoise: 30, maxMeters: 800 });
    assert.deepEqual([a.meters, a.bumps, a.seeds], [b.meters, b.bumps, b.seeds]);
  });

  it('o piloto atento viaja mais de 2500 m sem bater em nenhuma semente do sorteio', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = play(newGame(), seed, { maxMeters: 2500 });
      assert.equal(r.bumps, 0, `semente ${seed}: bateu ${r.bumps} vezes aos ${r.meters} m`);
      assert.ok(r.meters >= 2500);
      assert.ok(r.level >= capLevel(), `semente ${seed}: nível ${r.level}`);
      for (const kind of ['seed', 'levelUp']) {
        assert.ok(r.seen.has(kind), `faltou ${kind}`);
      }
    }
  });

  it('quem segura o tempo todo ou nunca segura perde logo', () => {
    for (const up of [true, false]) {
      const g = newGame();
      const rng = mulberry32(9);
      while (g.phase === 'playing' && g.time < 300) {
        step(g, { up }, DT, rng);
        g.events.length = 0;
      }
      assert.equal(g.phase, 'over', up ? 'sempre segurando' : 'nunca segurando');
      assert.ok(meters(g) < 600, `${meters(g)} m`);
    }
  });

  it('resize traz o balão para dentro', () => {
    const g = newGame();
    g.y = g.maxY;
    const s = LANDSCAPE_SCREENS[3];
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
    assert.ok(g.y <= g.maxY && g.y >= g.minY);
  });
});

describe('Balão Flutuante nas telas do portal', () => {
  it('em toda tela deitada o balão fica longe do placar e do mascote, e o piloto atento passa de 2000 m sem bater', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const g = newGame(s);
      const range = { x: g.balloonX - RULES.radius, y: 0, width: 2 * RULES.radius, height: g.height };
      assert.ok(!overlaps(range, g.hud), `${s.name}: balão no placar`);
      assert.ok(!overlaps(range, g.her), `${s.name}: balão no mascote`);
      assert.ok(g.balloonX + RULES.radius < g.width, `${s.name}: balão fora`);
      // cabe com folga no vão mais apertado
      assert.ok(gapFor(capLevel()) < g.groundY - RULES.ceiling, `${s.name}: vão maior que o céu`);
      for (const seed of [11, 12]) {
        const h = newGame(s);
        const rng = mulberry32(seed);
        while (meters(h) < 2000 && h.phase === 'playing') {
          // os obstáculos e as sementes nascem fora da tela (atrás do mascote), nunca sob o placar
          const o = nextObstacle(h);
          step(h, { up: !!o && h.y + h.vy * 0.35 > aimY(o) }, DT, rng);
          for (const seedItem of h.seeds) {
            assert.ok(seedItem.y > RULES.ceiling && seedItem.y < h.groundY, `${s.name}: semente fora do céu`);
          }
          h.events.length = 0;
        }
        assert.equal(h.bumps, 0, `${s.name}, semente ${seed}: bateu aos ${meters(h)} m`);
        for (const b of balloonBoxes(h)) {
          assert.ok(!overlaps(b, h.her) && !overlaps(b, h.hud));
        }
      }
      // nada nasce dentro da tela
      const fresh = newGame(s);
      const rng = mulberry32(1);
      for (let t = 0; t < 30; t += DT) {
        const before = fresh.obstacles.length;
        step(fresh, IDLE, DT, rng);
        fresh.hurt = 10;
        if (fresh.obstacles.length > before) {
          const o = fresh.obstacles[fresh.obstacles.length - 1];
          assert.ok(o.x >= fresh.width, `${s.name}: obstáculo nasceu na tela`);
          for (const b of obstacleBoxes(o)) {
            assert.ok(!overlaps(b, fresh.hud) || b.x >= fresh.width);
          }
        }
        fresh.events.length = 0;
      }
    }
  });
});

describe('Balão Flutuante pela idade', () => {
  it('aos 4 anos a rolagem é mais lenta e os vãos maiores; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(speedFor(1, ageTuning(undefined)), speedFor(1));
    assert.equal(gapFor(3, ageTuning(9)), gapFor(3));
    assert.ok(speedFor(1, four) < speedFor(1) * 0.7);
    assert.ok(gapFor(1, four) > gapFor(1) * 1.2);
    const kid = newGame(DESKTOP, four);
    assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
  });

  it('aos 4 anos, com a reação lenta de criança pequena, ainda dá para ir longe', () => {
    let kid = 0;
    let adult = 0;
    for (const seed of [1, 2, 3, 4]) {
      kid += play(newGame(DESKTOP, ageTuning(4)), seed, {
        reaction: 0.35,
        aimNoise: 25,
        maxMeters: 1500,
      }).meters;
      adult += play(newGame(DESKTOP), seed, { reaction: 0.35, aimNoise: 25, maxMeters: 1500 }).meters;
    }
    assert.ok(kid / 4 >= 300, `média aos 4: ${kid / 4} m`);
    assert.ok(kid >= adult, `mais fácil para os menores (${kid} × ${adult})`);
  });
});
