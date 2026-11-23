// Testes do motor do Pouso Lunar. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  altitude,
  Box,
  createGame,
  freeStrip,
  fuelAt,
  Game,
  generate,
  groundY,
  Input,
  levelAfter,
  nextLevel,
  padWidthAt,
  padZoneOf,
  resizeGame,
  RULES,
  Scene,
  startMatch,
  step,
  togglePause,
  ZONES,
} from './engine';
import { arenaLayout, herBody } from '../shared/layout';

// As três telas do roteiro: 1920 × 1050 com ela à direita e à esquerda, e 1440 × 900.
type Screen = { name: string; width: number; height: number; scene: Scene };
function screen(name: string, width: number, height: number, her: Box): Screen {
  const layout = arenaLayout(width, height, her);
  return { name, width, height, scene: { her: layout.her, body: herBody(layout.her), hud: layout.hudBox } };
}
const SCREENS = [
  screen('1920×1050, ela à direita', 1920, 1050, { x: 1540, y: 525, width: 360, height: 525 }),
  screen('1920×1050, ela à esquerda', 1920, 1050, { x: 20, y: 525, width: 360, height: 525 }),
  screen('1440×900', 1440, 900, { x: 1060, y: 375, width: 360, height: 525 }),
];
const [MAIN] = SCREENS;
const W = MAIN.width;
const H = MAIN.height;
const IDLE: Input = { left: false, right: false, thrust: false };
const SEEDS = Array.from({ length: 30 }, (_, i) => 1000 + i * 7919);

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function match(seed = 42, level = 1, sc: Screen = MAIN): Game {
  const g = createGame(sc.width, sc.height, sc.scene);
  startMatch(g, seed, level);
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input | ((g: Game) => Input) = IDLE) {
  const events: string[] = [];
  for (let t = 0; t < seconds && g.phase === 'playing'; t += 1 / 60) {
    step(g, typeof input === 'function' ? input(g) : input, 1 / 60, seeded(3));
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

/** Põe a cápsula com as patas logo acima de (x, plataforma), com essas velocidades (m/s) e inclinação (graus). */
function above(g: Game, x: number, vx: number, vy: number, tiltDeg = 0) {
  const c = g.capsule;
  c.angle = (tiltDeg * Math.PI) / 180;
  c.x = x;
  c.y =
    g.terrain.pad.y -
    1.3 * g.ppm * Math.cos(c.angle) -
    1.6 * g.ppm * Math.abs(Math.sin(c.angle)) -
    0.05 * g.ppm;
  c.vx = vx * g.ppm;
  c.vy = vy * g.ppm;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Piloto automático simples (controladores proporcionais): segura a altitude acima do
 * relevo mais alto no caminho, alinha-se sobre a plataforma, desce freando e endireita
 * perto do chão. Só usa as mesmas teclas que uma pessoa (girar e propulsor).
 */
function autopilot() {
  let duty = 0;
  return (g: Game): Input => {
    const c = g.capsule;
    const ppm = g.ppm;
    const x = c.x / ppm;
    const vx = c.vx / ppm;
    const vy = c.vy / ppm;
    const foot = c.y / ppm + 1.3;
    const pad = g.terrain.pad;
    const target = (pad.x0 + pad.x1) / 2 / ppm;
    const dx = target - x;
    const aligned = Math.abs(dx) < Math.max(0.5, (pad.x1 - pad.x0) / ppm / 2 - 2);
    let peak = Infinity;
    for (let px = Math.min(x, target) - 3; px <= Math.max(x, target) + 3; px += 1) {
      peak = Math.min(peak, groundY(g.terrain, px * ppm) / ppm);
    }
    const height = pad.y / ppm - foot;
    const vyWanted =
      aligned && Math.abs(vx) < 1.2
        ? Math.min(6, 0.8 + 0.2 * height)
        : clamp(0.5 * (peak - 12 - foot), -3, 3);
    const vxWanted = clamp(0.35 * dx, -7, 7);
    const ax = 1.2 * (vxWanted - vx);
    const up = Math.max(0.3, RULES.gravity - 1.5 * (vyWanted - vy));
    const limit = altitude(g) < 5 ? 0.08 : 0.6;
    const angle = clamp(Math.atan2(ax, up), -limit, limit);
    // modulação: liga o propulsor numa fração dos quadros proporcional ao empuxo pedido
    duty += clamp(Math.hypot(ax, up) / RULES.thrust, 0, 1);
    const thrust = duty >= 1;
    if (thrust) {
      duty -= 1;
    }
    return { left: angle - c.angle < -0.02, right: angle - c.angle > 0.02, thrust };
  };
}

describe('Pouso Lunar', () => {
  it('começa na tela inicial, parado, sem relevo gerado', () => {
    const g = createGame(W, H, MAIN.scene);
    assert.equal(g.phase, 'start');
    const before = JSON.stringify(g.capsule);
    run(g, 1, { ...IDLE, thrust: true });
    step(g, { ...IDLE, thrust: true }, 0.5);
    assert.equal(JSON.stringify(g.capsule), before);
    assert.equal(g.fuel, fuelAt(1));
  });

  it('o relevo é reproduzível pela semente e atravessa a tela; plataforma e começo na faixa livre dela, longe um do outro', () => {
    const inside = (p: { x: number; y: number }, b: Box, pad = 0) =>
      p.x > b.x - pad && p.x < b.x + b.width + pad && p.y > b.y - pad && p.y < b.y + b.height + pad;
    for (const sc of SCREENS) {
      const { width, height, scene } = sc;
      const ppm = height / RULES.worldHeight;
      const strip = freeStrip(width, ppm, scene.her);
      for (const seed of SEEDS) {
        const a = generate(width, height, scene, seed, 1);
        assert.deepEqual(generate(width, height, scene, seed, 1), a, 'mesma semente, mesmo relevo');
        const { pad, plateau, points } = a.terrain;
        const where = `${sc.name}, semente ${seed}`;
        assert.ok(Math.abs((pad.x1 - pad.x0) / ppm - padWidthAt(1)) < 1e-9, 'largura da plataforma');
        assert.equal(groundY(a.terrain, (pad.x0 + pad.x1) / 2), pad.y, 'plataforma plana');
        // nunca atrás dela nem sob o placar
        assert.ok(pad.x0 >= strip.x0 && pad.x1 <= strip.x1, `plataforma fora da faixa livre (${where})`);
        assert.ok(
          pad.x1 < scene.her.x - 6 * ppm || pad.x0 > scene.her.x + scene.her.width + 6 * ppm,
          `plataforma atrás dela (${where})`,
        );
        assert.ok(
          !inside({ x: pad.x0, y: pad.y }, scene.hud) && !inside({ x: pad.x1, y: pad.y }, scene.hud),
          'plataforma sob o placar',
        );
        // terço da faixa contado da borda para o lado dela
        const u = ((pad.x0 + pad.x1) / 2 - strip.x0) / (strip.x1 - strip.x0);
        const zone = padZoneOf(seed);
        assert.ok(
          Math.abs((strip.herRight ? u : 1 - u) - (zone + 0.5) / ZONES) < 0.12,
          `plataforma no terço ${zone} (${where})`,
        );
        // ela de pé no platô, na base da caixa
        assert.ok(
          plateau.x0 <= scene.her.x && plateau.x1 >= scene.her.x + scene.her.width,
          'platô debaixo dela',
        );
        assert.ok(
          Math.abs(plateau.y - (scene.her.y + scene.her.height)) <= ppm,
          'platô na base da caixa dela',
        );
        for (const x of [
          scene.body.x,
          scene.body.x + scene.body.width / 2,
          scene.body.x + scene.body.width,
        ]) {
          assert.equal(groundY(a.terrain, x), plateau.y, 'platô plano');
        }
        // começo: no alto, fora dela e do placar, a uma distância limitada da plataforma
        assert.ok(
          !inside(a.start, scene.her, 4 * ppm) && !inside(a.start, scene.hud, 2 * ppm),
          `começo escondido (${where})`,
        );
        assert.ok(a.start.x > strip.x0 && a.start.x < strip.x1, 'começo na faixa livre');
        const d = Math.abs(a.start.x - (pad.x0 + pad.x1) / 2) / ppm;
        assert.ok(
          d >= RULES.start.dMin - 1e-6 && d <= RULES.start.dMax + 1e-6,
          `distância ${d.toFixed(1)} m (${where})`,
        );
        assert.ok(a.start.y < height * RULES.terrain.top - 20 * ppm, 'começa bem acima dos picos');
        for (let i = 1; i < points.length; i++) {
          assert.ok(points[i].x >= points[i - 1].x, 'poligonal da esquerda para a direita');
        }
        assert.ok(points[0].x === 0 && points[points.length - 1].x === width, 'cobre a tela toda');
        assert.ok(
          Math.min(...points.map((p) => p.y)) >= height * RULES.terrain.top - 1e-9,
          'nenhum pico perto do topo',
        );
        const v = Math.abs(a.vx) / ppm;
        assert.ok(v >= RULES.start.vxMin && v <= RULES.start.vxMax, 'começa deslizando devagar');
      }
    }
    // nível acima: o mesmo relevo, plataforma mais estreita
    const narrow = generate(W, H, MAIN.scene, SEEDS[0], 3);
    const wide = generate(W, H, MAIN.scene, SEEDS[0], 1);
    assert.ok(narrow.terrain.pad.x1 - narrow.terrain.pad.x0 < wide.terrain.pad.x1 - wide.terrain.pad.x0);
    assert.equal(narrow.terrain.pad.y, wide.terrain.pad.y);
  });

  it('encostar nela é queda ("bateu nela"), com fagulhas; por cima da cabeça dela passa', () => {
    for (const sc of SCREENS) {
      const g = match(42, 1, sc);
      const b = sc.scene.body;
      // relevo plano (os picos ao lado dela podem ser mais altos que o peito dela)
      g.terrain.points = [
        { x: 0, y: g.terrain.plateau.y },
        { x: sc.width, y: g.terrain.plateau.y },
      ];
      // voando de lado na direção dela, na altura do peito
      g.capsule.x =
        sc.scene.her.x +
        sc.scene.her.width / 2 +
        (b.x + b.width / 2 < W / 2 ? 1 : -1) * (b.width / 2 + 4 * g.ppm);
      g.capsule.y = b.y + b.height * 0.3;
      g.capsule.vx = (b.x + b.width / 2 > g.capsule.x ? 1 : -1) * 6 * g.ppm;
      g.capsule.vy = 0;
      const events = run(g, 2, { ...IDLE, thrust: true });
      assert.ok(events.includes('crash'), sc.name);
      assert.equal(g.outcome, 'her');
      assert.ok(g.sparks.length > 0);
    }
    const g = match();
    const b = MAIN.scene.body;
    g.capsule.x = b.x + b.width / 2;
    g.capsule.y = b.y - 4 * g.ppm;
    g.capsule.vy = 0;
    run(g, 0.5, { ...IDLE, thrust: true });
    assert.equal(g.phase, 'playing');
  });

  it('sem propulsor, a cápsula cai e se arrebenta (com fagulhas)', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const g = match(seed);
      const events = run(g, 30);
      assert.equal(g.phase, 'over');
      assert.ok(events.includes('crash'));
      assert.notEqual(g.outcome, 'landed');
      assert.equal(g.capsule.alive, false);
      assert.ok(g.sparks.length > 0 && g.sparks.length <= RULES.maxSparks);
      assert.ok(g.touch!.vy > RULES.landing.vy, `queda livre de 90 m chega rápido (${g.touch!.vy})`);
    }
  });

  it('a gravidade puxa, o propulsor empurra na direção do nariz e só gasta combustível ligado', () => {
    const g = match();
    g.capsule.vx = 0;
    run(g, 1);
    assert.ok(Math.abs(g.capsule.vy / g.ppm - RULES.gravity) < 0.05, 'cai a 1,62 m/s²');
    assert.equal(g.fuel, fuelAt(1), 'desligado não gasta');
    g.capsule.vy = 0;
    run(g, 1, { ...IDLE, thrust: true });
    assert.ok(
      Math.abs(-g.capsule.vy / g.ppm - (RULES.thrust - RULES.gravity)) < 0.05,
      'sobe com o empuxo menos a gravidade',
    );
    assert.ok(Math.abs(g.fuel - (fuelAt(1) - 1)) < 0.02, `um segundo de combustível (${g.fuel})`);
    // girada para a direita, empurra para a direita; não passa de deitada
    g.capsule.vx = 0;
    run(g, 0.3, { ...IDLE, right: true });
    run(g, 0.5, { ...IDLE, thrust: true });
    assert.ok(g.capsule.vx > 0);
    run(g, 2, { ...IDLE, left: true });
    assert.equal(g.capsule.angle, -RULES.maxTilt);
  });

  it('acabou o combustível: o propulsor morre e ela cai; a queda conta como "sem combustível"', () => {
    const g = match();
    g.fuel = 0.5;
    const events = run(g, 30, { ...IDLE, thrust: true });
    assert.ok(events.includes('fuelOut'));
    assert.equal(g.fuel, 0);
    assert.equal(g.phase, 'over');
    assert.equal(g.outcome, 'fuel');
  });

  it('as laterais e o topo seguram a cápsula', () => {
    const g = match();
    g.capsule.x = 20;
    g.capsule.vx = -200;
    run(g, 0.2);
    assert.ok(g.capsule.x > 0 && g.capsule.vx === 0, `x ${g.capsule.x}`);
    g.capsule.x = W - 20;
    g.capsule.vx = 200;
    run(g, 0.2);
    assert.ok(g.capsule.x < W && g.capsule.vx === 0);
    g.capsule.vy = -150;
    run(g, 0.5);
    assert.ok(g.capsule.y > 0 && g.capsule.vy >= 0, `y ${g.capsule.y}`);
  });

  it('pouso bom na plataforma; duro, de lado, torto ou fora dela é queda', () => {
    const cases: [number, number, number, number, string][] = [
      // [deslocamento do centro (m), vx, vy, inclinação, resultado]
      [0, 0.5, 2, 5, 'landed'],
      [0, 0, RULES.landing.vy + 1, 0, 'hard'],
      [0, RULES.landing.vx + 0.8, 1, 0, 'drift'],
      [0, 0, 1, RULES.landing.tilt + 6, 'tilt'],
    ];
    for (const [off, vx, vy, tilt, outcome] of cases) {
      const g = match();
      const pad = g.terrain.pad;
      above(g, (pad.x0 + pad.x1) / 2 + off * g.ppm, vx, vy, tilt);
      const events = run(g, 1);
      assert.equal(g.outcome, outcome, `vx ${vx} vy ${vy} inclinação ${tilt}`);
      assert.ok(events.includes(outcome === 'landed' ? 'landed' : 'crash'));
    }
    // uma pata fora da plataforma
    const g = match();
    above(g, g.terrain.pad.x1 - 0.5 * g.ppm, 0, 1);
    run(g, 2);
    assert.equal(g.outcome, 'terrain');
    // pousada: parada, com as patas na plataforma, e o cronômetro para
    const ok = match();
    above(ok, (ok.terrain.pad.x0 + ok.terrain.pad.x1) / 2, 0, 1);
    run(ok, 1);
    const time = ok.time;
    run(ok, 1);
    step(ok, IDLE, 0.5);
    assert.deepEqual([ok.capsule.landed, ok.capsule.vx, ok.capsule.vy, ok.time], [true, 0, 0, time]);
  });

  it('cada pouso leva a um nível com plataforma mais estreita, menos combustível e noutro terço; queda volta ao 1', () => {
    const g = match(SEEDS[0]);
    above(g, (g.terrain.pad.x0 + g.terrain.pad.x1) / 2, 0, 1);
    run(g, 1);
    assert.equal(levelAfter(g), 1);
    const zone = padZoneOf(g.seed);
    const widths: number[] = [];
    for (let level = 2; level <= 12; level++) {
      nextLevel(g, seeded(level));
      assert.equal(g.level, level);
      assert.deepEqual(
        g.events.map((e) => e.kind),
        ['levelUp'],
      );
      g.events = [];
      if (level === 2) {
        assert.notEqual(padZoneOf(g.seed), zone, 'a plataforma muda de lugar');
        assert.ok(g.fuelMax < fuelAt(1));
      }
      widths.push((g.terrain.pad.x1 - g.terrain.pad.x0) / g.ppm);
      above(g, (g.terrain.pad.x0 + g.terrain.pad.x1) / 2, 0, 1);
      run(g, 1);
      assert.equal(g.outcome, 'landed');
    }
    assert.ok(
      widths[0] < padWidthAt(1) && widths[widths.length - 1] === RULES.pad.min,
      'estreita até o teto',
    );
    assert.equal(fuelAt(99), RULES.fuel.min);
    assert.ok(RULES.pad.min > 2 * 1.6 + 2, 'a plataforma mais estreita ainda cabe as patas com folga');
    // uma queda: próxima partida no nível 1, e nada de levelUp
    above(g, 4 * g.ppm, 0, 1);
    nextLevel(g, seeded(1));
    above(g, (g.terrain.pad.x0 + g.terrain.pad.x1) / 2, 0, 9);
    run(g, 1);
    assert.equal(g.outcome, 'hard');
    assert.equal(levelAfter(g), 1);
    g.events = [];
    startMatch(g, g.seed, levelAfter(g));
    assert.deepEqual([g.level, g.events[0].kind, g.fuel], [1, 'start', fuelAt(1)]);
  });

  it('pausado, tudo congela (cápsula, combustível, cronômetro, fagulhas) e retoma sem perder nada', () => {
    const g = match();
    run(g, 1, { ...IDLE, thrust: true, right: true });
    togglePause(g);
    const snapshot = JSON.stringify(g);
    for (let i = 0; i < 60; i++) {
      step(g, { ...IDLE, thrust: true, left: true }, 1 / 60);
    }
    assert.equal(JSON.stringify(g), snapshot);
    togglePause(g);
    run(g, 0.2);
    assert.ok(g.time > 1.15);
  });

  it('Repetir refaz exatamente a mesma descida; a arena pode mudar de tamanho no meio', () => {
    const fly = (g: Game) => {
      run(g, 3, { ...IDLE, thrust: true });
      run(g, 2, { ...IDLE, left: true });
      return run(g, 60);
    };
    const a = match(777);
    fly(a);
    const b = match(777);
    fly(b);
    assert.deepEqual([b.time, b.capsule.x, b.outcome], [a.time, a.capsule.x, a.outcome]);
    assert.ok(a.time > 3, 'voou um pouco');
    // a mesma arena, o dobro do tamanho: posições escalam, a física em metros é a mesma
    const c = match(777);
    const twice = (b: Box) => ({ x: b.x * 2, y: b.y * 2, width: b.width * 2, height: b.height * 2 });
    const sc = MAIN.scene;
    resizeGame(c, W * 2, H * 2, { her: twice(sc.her), body: twice(sc.body), hud: twice(sc.hud) });
    assert.equal(c.ppm, (H * 2) / RULES.worldHeight);
    fly(c);
    assert.equal(c.outcome, a.outcome);
    assert.ok(Math.abs(c.time - a.time) < 0.05, `${c.time} × ${a.time}`);
  });

  // tempo médio e combustível que sobra, por tela, para comparar entre elas
  const stats: Record<string, { time: number; fuel: number }> = {};

  for (const sc of SCREENS) {
    it(`jogabilidade (${sc.name}): um piloto automático simples pousa no nível 1 em 15–40 s, com folga de combustível`, () => {
      const times: number[] = [];
      let fuel = 0;
      for (const seed of SEEDS) {
        const g = match(seed, 1, sc);
        run(g, 90, autopilot());
        assert.equal(g.outcome, 'landed', `semente ${seed}: ${g.outcome} (${JSON.stringify(g.touch)})`);
        assert.ok(
          g.fuel > 0.3 * g.fuelMax,
          `semente ${seed}: sobrou pouco combustível (${g.fuel.toFixed(1)} s)`,
        );
        times.push(g.time);
        fuel += g.fuel / g.fuelMax;
      }
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      stats[sc.name] = { time: avg, fuel: fuel / SEEDS.length };
      assert.ok(
        avg > 15 && avg < 40 && Math.max(...times) < 45,
        `tempos ${times.map((t) => t.toFixed(1)).join(' ')}`,
      );
    });

    it(`jogabilidade (${sc.name}): no nível mais difícil (plataforma e combustível no teto) ainda dá para pousar`, () => {
      const { pad, fuel } = RULES;
      const level =
        1 + Math.ceil(Math.max((pad.start - pad.min) / pad.step, (fuel.start - fuel.min) / fuel.step));
      let landed = 0;
      for (const seed of SEEDS) {
        const g = match(seed, level, sc);
        assert.equal(g.fuelMax, RULES.fuel.min);
        run(g, 90, autopilot());
        landed += g.outcome === 'landed' ? 1 : 0;
      }
      assert.ok(landed >= SEEDS.length * 0.9, `pousou ${landed} de ${SEEDS.length}`);
    });
  }

  it('o desafio é parecido nas três telas (tempo médio e combustível que sobra)', () => {
    const all = Object.values(stats);
    assert.equal(all.length, SCREENS.length);
    const times = all.map((s) => s.time);
    const fuels = all.map((s) => s.fuel);
    const summary = JSON.stringify(stats, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v));
    assert.ok(Math.max(...times) / Math.min(...times) < 1.2, `tempos: ${summary}`);
    assert.ok(Math.max(...fuels) - Math.min(...fuels) < 0.1, `combustível: ${summary}`);
  });
});

describe('Pouso Lunar nas telas do portal', () => {
  const PX: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
  };

  it('em toda tela deitada, com os botões de toque, a plataforma fica fora deles e o piloto automático pousa', async () => {
    const { LANDSCAPE_SCREENS, hostLayout, touchZones } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const controls = touchZones(s.width, l.arena.height, hostLayout(...PX[s.name]).scale, {
        at: { x: l.arena.x, y: 0 },
      }).left!;
      const sc: Screen = {
        name: s.name,
        width: l.arena.width,
        height: l.arena.height,
        scene: { her: l.her, body: herBody(l.her), hud: l.hudBox, controls },
      };
      let landed = 0;
      const seeds = SEEDS.slice(0, 15);
      for (const seed of seeds) {
        const g = match(seed, 1, sc);
        const pad = g.terrain.pad;
        assert.ok(
          pad.x0 >= controls.x + controls.width,
          `${s.name}, semente ${seed}: plataforma sob os botões (${pad.x0.toFixed(0)})`,
        );
        assert.ok(pad.x1 <= l.her.x, `${s.name}: plataforma atrás dela`);
        run(g, 90, autopilot());
        landed += g.outcome === 'landed' ? 1 : 0;
      }
      assert.ok(landed >= seeds.length * 0.9, `${s.name}: pousou ${landed} de ${seeds.length}`);
    }
  });
});
