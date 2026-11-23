// Testes do motor do Astro Defensor. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { createGame, Game, Input, Rock, RULES, startMatch, step, togglePause, wrap } from './engine';

const W = 1200;
const H = 800;
// personagem no canto inferior direito, como quando a janela dela está ali
const HER = { x: 900, y: 400, width: 280, height: 409 };
const IDLE: Input = { left: false, right: false, thrust: false, fire: false };

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function match(mode: 'classic' | 'defend', rng = seeded()): Game {
  const g = createGame(W, H, HER, rng);
  g.mode = mode;
  startMatch(g, rng);
  g.events = [];
  return g;
}

/** Um asteroide parado num canto, longe de tudo: a tela não fica vazia (o que traria outra onda). */
function parked(): Rock {
  return {
    x: 60,
    y: 60,
    vx: 0,
    vy: 0,
    r: 15,
    size: 1,
    angle: 0,
    spin: 0,
    shape: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  };
}

function run(g: Game, seconds: number, input: Input = IDLE, rng = seeded(7)) {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(g, input, 1 / 60, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

describe('Astro Defensor', () => {
  it('começa na tela inicial, parado, com um dos dois modos', () => {
    const g = createGame(W, H, HER, seeded());
    assert.equal(g.phase, 'start');
    assert.ok(g.mode === 'classic' || g.mode === 'defend');
    const before = { ...g.ship };
    run(g, 1, { ...IDLE, thrust: true });
    assert.deepEqual({ x: g.ship.x, y: g.ship.y }, { x: before.x, y: before.y });
  });

  it('a nave gira, acelera com inércia e desacelera sozinha', () => {
    const g = match('classic');
    g.rocks = [parked()];
    g.nextSpawnAt = 1e9;
    run(g, 0.25, { ...IDLE, right: true });
    assert.ok(g.ship.angle > 1 && g.ship.angle < 1.2, `ângulo ${g.ship.angle}`);
    run(g, 1, { ...IDLE, thrust: true });
    const fast = Math.hypot(g.ship.vx, g.ship.vy);
    assert.ok(fast > 200 && fast <= RULES.maxSpeed + 1e-6, `velocidade ${fast}`);
    run(g, 2);
    const coasting = Math.hypot(g.ship.vx, g.ship.vy);
    // sem propulsor só o atrito age: perde velocidade aos poucos, sem parar de vez
    const expected = fast * Math.exp(-RULES.drag * 2);
    assert.ok(
      Math.abs(coasting - expected) < fast * 0.02 && coasting > fast * 0.25,
      `depois de soltar: ${coasting} (esperado ${expected})`,
    );
  });

  it('tudo que sai por uma borda volta pela oposta', () => {
    assert.equal(wrap(-11, 100, 10), 109);
    assert.equal(wrap(111, 100, 10), -9);
    assert.equal(wrap(50, 100, 10), 50);
  });

  it('respeita o intervalo mínimo entre tiros e o limite de tiros na tela', () => {
    const g = match('classic');
    g.rocks = [parked()];
    g.nextSpawnAt = 1e9;
    run(g, 0.5, { ...IDLE, fire: true });
    // 0,5 s a cada 0,2 s: o primeiro na hora, mais dois
    assert.equal(g.shots.length, 3);
    run(g, 3, { ...IDLE, fire: true });
    assert.ok(g.shots.length <= RULES.maxShots);
  });

  it('acertar um asteroide grande pontua e o quebra em dois menores', () => {
    const g = match('classic');
    g.nextSpawnAt = 1e9;
    g.rocks = [
      {
        x: g.ship.x,
        y: g.ship.y - 120,
        vx: 0,
        vy: 0,
        r: 48,
        size: 3,
        angle: 0,
        spin: 0,
        shape: [1, 1, 1, 1, 1, 1, 1, 1, 1],
      },
    ];
    const events = [...run(g, 0.05, { ...IDLE, fire: true }), ...run(g, 0.3)];
    assert.ok(events.includes('hit'));
    assert.equal(g.score, RULES.rockScore[3]);
    assert.ok(
      g.rocks.length >= 1 && g.rocks.every((r) => r.size === 2),
      g.rocks.map((r) => r.size).join(','),
    );
  });

  it('limpar a tela no modo clássico sobe de nível com uma onda maior', () => {
    const g = match('classic');
    g.rocks = [];
    const events = run(g, 0.1);
    assert.ok(events.includes('levelUp'));
    assert.equal(g.level, 2);
    assert.equal(g.rocks.length, 5);
  });

  it('bater num asteroide custa uma vida; sem vidas, fim de jogo', () => {
    const g = match('classic');
    g.nextSpawnAt = 1e9;
    g.ship.invulnerableUntil = 0;
    const rock = () => ({
      x: g.ship.x,
      y: g.ship.y,
      vx: 0,
      vy: 0,
      r: 48,
      size: 3 as const,
      angle: 0,
      spin: 0,
      shape: [1, 1, 1, 1, 1, 1, 1, 1, 1],
    });
    g.rocks = [rock()];
    const events = run(g, 0.1);
    assert.ok(events.includes('lifeLost'));
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.ship.alive, false);
    g.lives = 1;
    run(g, 6); // renasce e passa a imunidade
    assert.equal(g.ship.alive, true);
    g.ship.invulnerableUntil = 0;
    g.rocks.push(rock());
    const end = run(g, 0.1);
    assert.ok(end.includes('over'));
    assert.equal(g.phase, 'over');
  });

  it('no modo defesa os asteroides vão até ela e cada impacto gasta o escudo', () => {
    const g = match('defend');
    // a nave longe e imune, para só ela levar os golpes
    g.ship.invulnerableUntil = 1e9;
    const events = run(g, 90);
    assert.ok(
      events.filter((e) => e === 'struck').length >= RULES.shield,
      events.filter((e) => e !== 'hit').join(','),
    );
    assert.equal(g.shield, 0);
    assert.equal(g.phase, 'over');
    assert.ok(events.includes('levelUp'));
  });

  it('com ela num canto, os asteroides nascem longe e dá tempo de defender', () => {
    const corner = { x: W - 280, y: H - 409, width: 280, height: 409 };
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = seeded(seed);
      const g = createGame(W, H, corner, rng);
      g.mode = 'defend';
      startMatch(g, rng);
      g.ship.invulnerableUntil = 1e9;
      let first = Infinity;
      for (let t = 0; t < 30 && first === Infinity; t += 1 / 60) {
        step(g, IDLE, 1 / 60, rng);
        if (g.events.some((e) => e.kind === 'struck')) {
          first = g.time;
        }
        g.events = [];
      }
      assert.ok(first > 5, `semente ${seed}: primeiro impacto aos ${first.toFixed(1)} s`);
    }
  });

  it('nunca passa do teto de asteroides', () => {
    const g = match('defend');
    g.ship.invulnerableUntil = 1e9;
    g.shield = 1e9;
    let most = 0;
    for (let t = 0; t < 240; t += 1 / 30) {
      step(g, IDLE, 1 / 30, seeded(3));
      most = Math.max(most, g.rocks.length);
    }
    assert.ok(most <= RULES.maxRocks, `${most} asteroides`);
  });

  it('pausado, nada se mexe; P de novo retoma', () => {
    const g = match('classic');
    togglePause(g);
    const rock = { ...g.rocks[0] };
    run(g, 1);
    assert.deepEqual({ x: g.rocks[0].x, y: g.rocks[0].y }, { x: rock.x, y: rock.y });
    togglePause(g);
    run(g, 0.2);
    assert.notDeepEqual({ x: g.rocks[0].x, y: g.rocks[0].y }, { x: rock.x, y: rock.y });
  });

  it('reiniciar zera a partida e sorteia o modo de novo', () => {
    const g = match('classic');
    g.score = 999;
    g.lives = 0;
    g.phase = 'over';
    const modes = new Set<string>();
    const rng = seeded(11);
    for (let i = 0; i < 20; i++) {
      startMatch(g, rng, true);
      modes.add(g.mode);
    }
    assert.equal(g.score, 0);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.phase, 'playing');
    assert.deepEqual([...modes].sort(), ['classic', 'defend']);
  });
});

describe('Astro Defensor nas telas do portal', () => {
  it('em toda tela deitada (computador, tablet, celular) a partida começa e roda sem sair da tela', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      for (const mode of ['classic', 'defend'] as const) {
        const rng = seeded(3);
        const g = createGame(s.width, s.height, s.her, rng);
        g.mode = mode;
        startMatch(g, rng);
        const input: Input = { left: false, right: true, thrust: true, fire: true };
        for (let t = 0; t < 20 && g.phase === 'playing'; t += 1 / 60) {
          step(g, input, 1 / 60, rng);
          assert.ok(Number.isFinite(g.ship.x) && Number.isFinite(g.ship.y), `${s.name}: nave fora`);
          assert.ok(
            g.ship.x >= -1 && g.ship.x <= s.width + 1 && g.ship.y >= -1 && g.ship.y <= s.height + 1,
            `${s.name}: nave fora da tela`,
          );
        }
        assert.ok(g.rocks.length > 0 || g.level > 1, `${s.name}: sem asteroides`);
      }
    }
  });
});
