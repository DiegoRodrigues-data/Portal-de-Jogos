// Testes do motor da Coleta Orbital. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  Box,
  createGame,
  crystalLifeAt,
  Game,
  Input,
  nearestCrystal,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';

const W = 1200;
const H = 800;
// a personagem no canto inferior direito e o placar no canto superior esquerdo
const HER: Box = { x: 900, y: 400, width: 280, height: 409 };
const HUD: Box = { x: 0, y: 0, width: 300, height: 180 };
const IDLE: Input = { left: false, right: false, thrust: false };

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function match(rng = seeded()): Game {
  const g = createGame(W, H, [HER, HUD]);
  startMatch(g, rng);
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input = IDLE, rng = seeded(7)) {
  const events: string[] = [];
  for (let t = 0; t < seconds && g.phase === 'playing'; t += 1 / 60) {
    step(g, input, 1 / 60, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

/** Põe um cristal em cima da nave, com `fraction` da vida restando. */
function crystalOnShip(g: Game, fraction = 1) {
  const life = crystalLifeAt(g.level);
  g.crystals.push({ x: g.ship.x, y: g.ship.y, ttl: life * fraction, life, spin: 0 });
}

describe('Coleta Orbital', () => {
  it('começa na tela inicial, parado', () => {
    const g = createGame(W, H, [HER, HUD]);
    assert.equal(g.phase, 'start');
    const before = { x: g.ship.x, y: g.ship.y };
    run(g, 1, { ...IDLE, thrust: true });
    assert.deepEqual({ x: g.ship.x, y: g.ship.y }, before);
  });

  it('a nave gira, acelera com inércia, desacelera sozinha e atravessa as bordas', () => {
    const g = match();
    g.mines = [];
    g.nextCrystalAt = 1e9;
    run(g, 0.25, { ...IDLE, left: true });
    assert.ok(g.ship.angle < -1 && g.ship.angle > -1.2, `ângulo ${g.ship.angle}`);
    run(g, 1.2, { ...IDLE, thrust: true });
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
    // indo para a esquerda, reaparece pela direita
    g.ship.x = 2;
    g.ship.vx = -300;
    g.ship.vy = 0;
    run(g, 0.2);
    assert.ok(g.ship.x > W / 2, `x ${g.ship.x}`);
  });

  it('minas e cristais nascem longe da nave, dela, do placar e uns dos outros', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const g = match(seeded(seed));
      g.level = 3;
      for (let i = 0; i < 12; i++) {
        step(g, IDLE, 0, seeded(seed + i));
      }
      run(g, 4, IDLE, seeded(seed));
      const inside = (p: { x: number; y: number }, b: Box) =>
        p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height;
      for (const m of g.mines) {
        assert.ok(Math.hypot(m.x - W / 2, m.y - H / 2) >= RULES.mineSafeRadius, 'mina perto do início');
        assert.ok(!inside(m, HER) && !inside(m, HUD), 'mina escondida');
      }
      assert.ok(
        g.crystals.length >= 1 && g.crystals.length <= RULES.maxCrystals,
        `${g.crystals.length} cristais`,
      );
      for (const c of g.crystals) {
        assert.ok(!inside(c, HER) && !inside(c, HUD), 'cristal escondido');
        for (const m of g.mines) {
          assert.ok(
            Math.hypot(c.x - m.x, c.y - m.y) > RULES.crystalRadius + RULES.mineRadius,
            'cristal sobre mina',
          );
        }
      }
    }
  });

  it('nunca mais de dois cristais ao mesmo tempo', () => {
    const g = match();
    let most = 0;
    for (let t = 0; t < 30 && g.phase === 'playing'; t += 1 / 30) {
      step(g, IDLE, 1 / 30, seeded(3));
      most = Math.max(most, g.crystals.length);
    }
    assert.equal(most, RULES.maxCrystals);
  });

  it('coletar rápido vale mais, e coletas seguidas somam combo', () => {
    const g = match();
    g.nextCrystalAt = 1e9;
    crystalOnShip(g, 1);
    run(g, 0.05);
    const fresh = g.score;
    // quase a vida toda restando: quase o bônus inteiro
    assert.ok(
      fresh >= RULES.crystalPoints + RULES.speedBonus - 1 && fresh <= RULES.crystalPoints + RULES.speedBonus,
      `${fresh}`,
    );
    assert.equal(g.combo, 1);
    crystalOnShip(g, 0.5);
    run(g, 0.05);
    assert.equal(g.combo, 2);
    assert.ok(g.score - fresh < fresh + RULES.comboBonus, 'cristal velho valeu demais');
    assert.ok(Number.isInteger(g.score));
    // passou a janela do combo: recomeça
    run(g, RULES.comboWindow + 0.5);
    crystalOnShip(g, 1);
    run(g, 0.05);
    assert.equal(g.combo, 1);
    assert.equal(g.bestCombo, 2);
  });

  it('a cada cinco cristais surge uma mina e os cristais duram menos', () => {
    const g = match();
    g.nextCrystalAt = 1e9;
    const mines = g.mines.length;
    const events: string[] = [];
    for (let i = 0; i < 5; i++) {
      crystalOnShip(g);
      events.push(...run(g, 0.05));
    }
    assert.ok(events.includes('levelUp'));
    assert.equal(g.level, 2);
    assert.equal(g.mines.length, mines + 1);
    assert.ok(crystalLifeAt(2) < crystalLifeAt(1));
    assert.equal(crystalLifeAt(99), RULES.crystalLife.min);
  });

  it('cristal que expira é uma perda e zera o combo; três perdas encerram a partida', () => {
    const g = match();
    g.mines = [];
    g.nextCrystalAt = 1e9;
    crystalOnShip(g);
    run(g, 0.05);
    assert.equal(g.combo, 1);
    // longe da nave, e a nave parada: expira
    g.crystals.push({ x: 60, y: H - 60, ttl: 0.2, life: 7, spin: 0 });
    const first = run(g, 0.5);
    assert.ok(first.includes('missed'));
    assert.equal(g.misses, 1);
    assert.equal(g.combo, 0);
    g.crystals.push(
      { x: 60, y: H - 60, ttl: 0.1, life: 7, spin: 0 },
      { x: 160, y: H - 60, ttl: 0.1, life: 7, spin: 0 },
    );
    const end = run(g, 0.5);
    assert.ok(end.includes('over'));
    assert.equal(g.phase, 'over');
    assert.equal(g.overReason, 'misses');
  });

  it('bater numa mina encerra a partida na hora', () => {
    const g = match();
    g.mines = [{ x: g.ship.x, y: g.ship.y - 40, phase: 0 }];
    const events = run(g, 1, { ...IDLE, thrust: true });
    assert.ok(events.includes('over'));
    assert.equal(g.overReason, 'mine');
    assert.equal(g.ship.alive, false);
  });

  it('pausado, tudo congela (nave, cristais e cronômetros) e P retoma sem perder nada', () => {
    const g = match();
    run(g, 1);
    g.ship.vx = 100;
    togglePause(g);
    const snapshot = JSON.stringify({ ship: g.ship, crystals: g.crystals, time: g.time });
    run(g, 2); // `run` para fora de 'playing'; passos manuais garantem
    for (let i = 0; i < 60; i++) {
      step(g, { ...IDLE, thrust: true }, 1 / 60);
    }
    assert.equal(JSON.stringify({ ship: g.ship, crystals: g.crystals, time: g.time }), snapshot);
    togglePause(g);
    run(g, 0.2);
    assert.ok(g.time > 1);
  });

  it('o cristal mais próximo é o que a seta aponta', () => {
    const g = match();
    g.crystals = [
      { x: g.ship.x + 400, y: g.ship.y, ttl: 5, life: 7, spin: 0 },
      { x: g.ship.x - 100, y: g.ship.y, ttl: 5, life: 7, spin: 0 },
    ];
    assert.equal(nearestCrystal(g), g.crystals[1]);
  });

  it('nova partida zera tudo', () => {
    const g = match();
    g.score = 500;
    g.misses = 2;
    g.level = 4;
    g.phase = 'over';
    startMatch(g, seeded(9));
    assert.equal(g.phase, 'playing');
    assert.deepEqual([g.score, g.misses, g.level, g.combo, g.mines.length], [0, 0, 1, 0, RULES.minesStart]);
  });
});

describe('Coleta Orbital nas telas do portal', () => {
  /** Piloto automático: corrige a velocidade para ir ao cristal mais próximo (aponta a nave para o erro e acelera). */
  function pilot(g: Game): Input {
    const c = nearestCrystal(g);
    if (!c) {
      return IDLE;
    }
    const dx = c.x - g.ship.x;
    const dy = c.y - g.ship.y;
    const dist = Math.hypot(dx, dy) || 1;
    const v = Math.min(300, dist * 1.5);
    let ex = (dx / dist) * v - g.ship.vx;
    let ey = (dy / dist) * v - g.ship.vy;
    // foge das minas próximas
    for (const m of g.mines) {
      const mx = g.ship.x - m.x;
      const my = g.ship.y - m.y;
      const d = Math.hypot(mx, my) || 1;
      if (d < 110) {
        ex += (mx / d) * 400 * (1 - d / 110) * 3;
        ey += (my / d) * 400 * (1 - d / 110) * 3;
      }
    }
    const want = Math.atan2(ex, -ey);
    const diff = Math.atan2(Math.sin(want - g.ship.angle), Math.cos(want - g.ship.angle));
    return {
      left: diff < -0.08,
      right: diff > 0.08,
      thrust: Math.abs(diff) < 0.5 && Math.hypot(ex, ey) > 25,
    };
  }

  it('em toda tela deitada, com os botões de toque, cristais e minas nascem na área livre e o piloto coleta', async () => {
    const { LANDSCAPE_SCREENS, hostLayout, touchZones } = await import('../shared/screens');
    const sizes: Record<string, [number, number]> = {
      desktop: [1920, 1050],
      notebook: [1366, 768],
      tablet: [1024, 768],
      celular: [844, 390],
    };
    for (const s of LANDSCAPE_SCREENS) {
      const [w, h] = sizes[s.name];
      const scale = hostLayout(w, h).scale;
      const hud: Box = { x: 0, y: 0, width: 300, height: 192 };
      const corner = touchZones(s.width, s.height, scale).left!;
      const g = createGame(s.width, s.height, [s.her, hud, corner]);
      const rng = seeded(5);
      startMatch(g, rng);
      let collected = 0;
      for (let t = 0; t < 40 && g.phase === 'playing'; t += 1 / 60) {
        step(g, pilot(g), 1 / 60, rng);
        for (const e of g.events) {
          if (e.kind === 'collect') {
            collected++;
          }
        }
        g.events = [];
        assert.ok(Number.isFinite(g.ship.x) && Number.isFinite(g.ship.y), `${s.name}: nave fora`);
        for (const p of [...g.crystals, ...g.mines]) {
          assert.ok(p.x > 0 && p.x < s.width && p.y > 0 && p.y < s.height, `${s.name}: fora da tela`);
          for (const b of [s.her, hud, corner]) {
            const inside = p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height;
            assert.ok(!inside, `${s.name}: nasceu embaixo de algo (${Math.round(p.x)}, ${Math.round(p.y)})`);
          }
        }
      }
      assert.ok(collected >= 3, `${s.name}: o piloto só pegou ${collected} (${g.overReason ?? 'sem fim'})`);
    }
  });

  it('o canto dos botões de toque cresce quando a tela aparece reduzida', async () => {
    const { touchZones } = await import('../shared/screens');
    const big = touchZones(1920, 1050, 1).left!;
    const phone = touchZones(1385, 640, 390 / 640).left!;
    assert.ok(phone.width > big.width && phone.height > big.height);
    assert.equal(phone.y + phone.height, 640);
  });
});
