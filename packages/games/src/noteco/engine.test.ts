// Testes do motor do NotEco. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout } from '../shared/layout';
import {
  boxDistance,
  Box,
  captureRadius,
  createGame,
  Game,
  generateCourse,
  Input,
  nextPoint,
  normalizeBox,
  resizeGame,
  RULES,
  segmentBoxDistance,
  segmentDistance,
  startMatch,
  step,
  togglePause,
  totalTime,
  zonesFor,
} from './engine';

// as telas do roteiro: ela num canto de baixo, à direita ou à esquerda
type Screen = { name: string; width: number; height: number; character: Box };
const SCREENS: Screen[] = [
  { name: '1920×1050, ela à direita', width: 1920, height: 1050, character: { x: 1540, y: 525, width: 360, height: 525 } },
  { name: '1920×1050, ela à esquerda', width: 1920, height: 1050, character: { x: 20, y: 525, width: 360, height: 525 } },
  { name: '1440×900', width: 1440, height: 900, character: { x: 1060, y: 375, width: 360, height: 525 } },
];
const MAIN = SCREENS[0];

/** Arena, ela e o placar de uma tela (coordenadas da arena). */
function arena(screen: Screen = MAIN) {
  const l = arenaLayout(screen.width, screen.height, screen.character);
  return { W: l.arena.width, H: l.arena.height, her: l.her, hud: l.hudBox };
}

const { W, H } = arena();
const IDLE: Input = { left: false, right: false, thrust: false, brake: false };
const DT = 1 / 60;

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Partida na semente, já depois da contagem. */
function race(seed = 42, screen: Screen = MAIN): Game {
  const a = arena(screen);
  const g = createGame(a.W, a.H, a.her, a.hud);
  startMatch(g, seed);
  run(g, RULES.countdown + 0.05);
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input | ((g: Game) => Input) = IDLE, rng = seeded(7)) {
  const events: string[] = [];
  const phase = g.phase;
  for (let t = 0; t < seconds && g.phase === phase; t += DT) {
    step(g, typeof input === 'function' ? input(g) : input, DT, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

/** Põe o foguete parado sobre um ponto e dá um passo. */
function touch(g: Game, index: number) {
  g.ship.x = g.points[index].x;
  g.ship.y = g.points[index].y;
  g.ship.vx = 0;
  g.ship.vy = 0;
  step(g, IDLE, DT);
  const kinds = g.events.map((e) => e.kind);
  g.events = [];
  return kinds;
}

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// Piloto simples: quer uma velocidade em direção ao próximo ponto (menor quando
// perto), gira para corrigir a diferença, acelera quando alinhado e freia quando
// está apontando para longe do que precisa.
function pilot(g: Game): Input {
  const target = nextPoint(g);
  if (!target) {
    return IDLE;
  }
  const s = g.ship;
  const dx = target.x - s.x;
  const dy = target.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  const want = Math.min(240, 50 + d * 1.1);
  const ex = (dx / d) * want - s.vx;
  const ey = (dy / d) * want - s.vy;
  const err = Math.hypot(ex, ey);
  const diff = wrapAngle(Math.atan2(ex, -ey) - s.angle);
  const speed = Math.hypot(s.vx, s.vy);
  return {
    left: diff < -0.08,
    right: diff > 0.08,
    thrust: err > 12 && Math.abs(diff) < 0.5,
    brake: Math.abs(diff) > 1.6 && speed > 40,
  };
}

describe('NotEco', () => {
  it('a mesma semente no mesmo layout gera o mesmo percurso; outra semente, outro', () => {
    const { W: w, H: h, her, hud } = arena();
    const zones = zonesFor(w, h, her, hud);
    const a = generateCourse(1234, zones);
    assert.deepEqual(generateCourse(1234, zonesFor(w, h, her, hud)), a);
    assert.notDeepEqual(generateCourse(1235, zones).points, a.points);
    assert.equal(a.points.length, RULES.points);
    assert.equal(a.obstacles.filter((o) => o.moving).length, RULES.movingObstacles);
    assert.ok(a.obstacles.filter((o) => !o.moving).length >= RULES.staticObstacles - 2, 'poucos obstáculos estáticos');
    assert.ok(a.obstacles.length <= RULES.maxObstacles);
  });

  it('o percurso é normalizado: a mesma arena em outro tamanho tem as mesmas proporções', () => {
    const g = race(77);
    const before = g.points.map((p) => ({ x: p.x / W, y: p.y / H }));
    // redimensionar reconverte sem gerar de novo
    const k = 0.75;
    resizeGame(g, W * k, H * k, { x: g.her.x * k, y: g.her.y * k, width: g.her.width * k, height: g.her.height * k }, g.hud);
    g.points.forEach((p, i) => {
      assert.ok(Math.abs(p.x / (W * k) - before[i].x) < 1e-9 && Math.abs(p.y / (H * k) - before[i].y) < 1e-9);
    });
    assert.equal(captureRadius(g), RULES.pointRadius * Math.min(W, H) * k);
  });

  it('pontos afastados, dentro da arena, e nenhum obstáculo sobre eles (nas três telas)', () => {
    for (const screen of SCREENS) {
      for (let seed = 1; seed <= 30; seed++) {
        const g = race(seed, screen);
        const c = g.course;
        for (let i = 0; i < c.points.length; i++) {
          const p = c.points[i];
          assert.ok(p.x >= RULES.margin && p.x <= 1 - RULES.margin && p.y >= RULES.margin && p.y <= 1 - RULES.margin);
          if (i > 0) {
            assert.ok(Math.hypot(p.x - c.points[i - 1].x, p.y - c.points[i - 1].y) >= RULES.minStep, `${screen.name} ${seed}: pontos colados`);
          }
        }
        for (const o of g.obstacles) {
          for (const p of g.points) {
            assert.ok(Math.hypot(o.px - p.x, o.py - p.y) > o.radius + captureRadius(g), `${screen.name} ${seed}: obstáculo sobre um ponto`);
          }
        }
      }
    }
  });

  it('nada nasce atrás dela nem sob o placar, e o corredor entre pontos não cruza a caixa dela', () => {
    for (const screen of SCREENS) {
      for (let seed = 1; seed <= 30; seed++) {
        const g = race(seed, screen);
        const her = normalizeBox(g.her, g.width, g.height);
        const hud = normalizeBox(g.hud, g.width, g.height);
        const tag = `${screen.name} ${seed}`;
        for (const p of g.course.points) {
          // o círculo de captura inteiro fica fora dela e do placar
          assert.ok(boxDistance(p, her) * g.unit > captureRadius(g), `${tag}: ponto atrás dela`);
          assert.ok(boxDistance(p, hud) * g.unit > captureRadius(g), `${tag}: ponto sob o placar`);
        }
        for (const o of g.course.obstacles) {
          assert.ok(boxDistance(o, her) > o.r && boxDistance(o, hud) > o.r, `${tag}: obstáculo nasceu escondido`);
        }
        for (let k = 1; k < g.course.points.length; k++) {
          const d = segmentBoxDistance(g.course.points[k - 1], g.course.points[k], her) * g.unit;
          assert.ok(d >= RULES.shipRadius * 2, `${tag}: o trecho ${k} passa por trás dela`);
        }
      }
    }
    // a largada (A) também: o foguete começa visível
    const g = race(3, SCREENS[1]);
    assert.ok(boxDistance({ x: g.ship.x, y: g.ship.y }, { x: g.her.x, y: g.her.y, w: g.her.width, h: g.her.height }) > RULES.shipRadius);
  });

  it('ela é uma parede: o foguete ricocheteia e nunca entra na caixa dela', () => {
    for (const screen of [SCREENS[0], SCREENS[1]]) {
      const g = race(5, screen);
      g.obstacles = [];
      g.reached = 1;
      const her = g.her;
      const fromRight = her.x > g.width / 2;
      // vindo de lado, na altura do meio dela, a toda
      g.ship.x = fromRight ? her.x - 60 : her.x + her.width + 60;
      g.ship.y = her.y + her.height / 2;
      g.ship.vx = fromRight ? RULES.maxSpeed : -RULES.maxSpeed;
      g.ship.vy = 0;
      for (let i = 0; i < 60; i++) {
        step(g, IDLE, DT);
        const inside = g.ship.x > her.x && g.ship.x < her.x + her.width && g.ship.y > her.y && g.ship.y < her.y + her.height;
        assert.ok(!inside, `${screen.name}: entrou atrás dela`);
      }
      assert.ok(fromRight ? g.ship.vx < 0 : g.ship.vx > 0, `${screen.name}: não ricocheteou (${g.ship.vx})`);
      assert.ok(Math.abs(g.ship.vx) <= RULES.maxSpeed * RULES.bounce + 1);
      // e de cima, caindo sobre a cabeça dela
      g.ship.x = her.x + her.width / 2;
      g.ship.y = her.y - 40;
      g.ship.vx = 0;
      g.ship.vy = 300;
      run(g, 0.5);
      assert.ok(g.ship.y <= her.y - RULES.shipRadius + 1e-6 && g.ship.vy <= 0, `${screen.name}: atravessou por cima`);
    }
  });

  it('contagem: foguete em A e obstáculos parados; o cronômetro só começa depois', () => {
    const a = arena();
    const g = createGame(a.W, a.H, a.her, a.hud);
    startMatch(g, 5);
    assert.equal(g.phase, 'countdown');
    const at = { x: g.points[0].x, y: g.points[0].y };
    const obstacles = JSON.stringify(g.obstacles);
    for (let t = 0; t < RULES.countdown - 0.1; t += DT) {
      step(g, { left: true, right: false, thrust: true, brake: false }, DT);
    }
    assert.equal(g.phase, 'countdown');
    assert.deepEqual({ x: g.ship.x, y: g.ship.y }, at);
    assert.equal(JSON.stringify(g.obstacles), obstacles);
    assert.equal(g.time, 0);
    const events = run(g, 0.5);
    assert.ok(events.includes('go'));
    assert.equal(g.phase, 'playing');
    run(g, 1);
    assert.ok(Math.abs(g.time - 1) < 0.05, `tempo ${g.time}`);
  });

  it('pausa congela cronômetro, foguete e obstáculos, e volta para onde estava', () => {
    const g = race(9);
    g.ship.vx = 120;
    run(g, 0.5);
    togglePause(g);
    const snapshot = JSON.stringify({ ship: g.ship, obstacles: g.obstacles, time: g.time });
    for (let i = 0; i < 120; i++) {
      step(g, { left: false, right: true, thrust: true, brake: false }, DT);
    }
    assert.equal(JSON.stringify({ ship: g.ship, obstacles: g.obstacles, time: g.time }), snapshot);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    // pausa durante a contagem também segura a contagem
    const a = arena();
    const c = createGame(a.W, a.H, a.her, a.hud);
    startMatch(c, 9);
    togglePause(c);
    for (let i = 0; i < 400; i++) {
      step(c, IDLE, DT);
    }
    assert.equal(c.countdown, RULES.countdown);
    togglePause(c);
    assert.equal(c.phase, 'countdown');
  });

  it('os pontos só contam em ordem', () => {
    const g = race(11);
    g.obstacles = [];
    assert.equal(g.reached, 1);
    assert.deepEqual(touch(g, 2), []); // C antes de B não vale
    assert.equal(g.reached, 1);
    assert.deepEqual(touch(g, 1), ['checkpoint']);
    assert.equal(g.reached, 2);
    assert.equal(g.splits.length, 1);
    assert.ok(g.flash?.text.startsWith('A→B'));
    assert.deepEqual(touch(g, 2), ['checkpoint']);
    assert.equal(nextPoint(g), g.points[3]);
  });

  it('colisão: volta ao último ponto, parado, com +3 s e um instante de invulnerabilidade', () => {
    const g = race(13);
    const moving = g.obstacles.filter((o) => o.moving);
    g.obstacles = [];
    touch(g, 1);
    g.ship.x = g.points[3].x;
    g.ship.y = g.points[3].y;
    g.ship.vx = 200;
    const before = g.time;
    const o = { ...moving[0], moving: false, vx: 0, vy: 0, px: g.ship.x + 5, py: g.ship.y, radius: 20 };
    g.obstacles = [o];
    step(g, IDLE, DT);
    assert.deepEqual(g.events.map((e) => e.kind), ['crash']);
    g.events = [];
    assert.deepEqual([g.ship.x, g.ship.y, g.ship.vx, g.ship.vy], [g.points[1].x, g.points[1].y, 0, 0]);
    assert.equal(g.collisions, 1);
    assert.equal(g.penalty, RULES.penalty);
    assert.ok(Math.abs(totalTime(g) - (before + DT + RULES.penalty)) < 1e-9);
    // reaparecer em cima de um obstáculo não conta de novo enquanto pisca
    o.px = g.ship.x;
    o.py = g.ship.y;
    run(g, RULES.invulnerable - 0.1);
    assert.equal(g.collisions, 1);
    run(g, 0.3);
    assert.equal(g.collisions, 2);
  });

  it('chegando à última letra a corrida acaba, com um parcial por trecho', () => {
    const g = race(17);
    g.obstacles = [];
    const kinds: string[] = [];
    for (let i = 1; i < RULES.points; i++) {
      run(g, 0.5);
      kinds.push(...touch(g, i));
    }
    assert.equal(g.phase, 'over');
    assert.equal(kinds.filter((k) => k === 'checkpoint').length, RULES.points - 2);
    assert.equal(kinds[kinds.length - 1], 'finish');
    assert.equal(g.splits.length, RULES.points - 1);
    const sum = g.splits.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - totalTime(g)) < 1e-9);
    const t = g.time;
    run(g, 2);
    assert.equal(g.time, t, 'cronômetro continuou depois da chegada');
  });

  it('o foguete ricocheteia nas bordas e o freio para sem dar ré', () => {
    const g = race(19);
    g.obstacles = [];
    g.ship.x = 30;
    g.ship.y = H / 2;
    g.ship.vx = -300;
    g.ship.vy = 0;
    run(g, 0.3);
    assert.ok(g.ship.x >= RULES.shipRadius && g.ship.vx > 0, `x ${g.ship.x}, vx ${g.ship.vx}`);
    assert.ok(g.ship.vx < 300 * RULES.bounce + 1);
    g.ship.x = W / 2;
    g.ship.vx = 250;
    g.ship.vy = -100;
    run(g, 1.5, { ...IDLE, brake: true });
    assert.equal(Math.hypot(g.ship.vx, g.ship.vy), 0);
  });

  it('obstáculos móveis derivam e voltam pela borda oposta', () => {
    const g = race(23);
    const o = g.obstacles.find((x) => x.moving)!;
    o.x = 1 + o.r - 0.001;
    o.vx = 0.05;
    o.vy = 0;
    g.ship.x = 5;
    g.invulnerable = 99;
    run(g, 0.2);
    assert.ok(o.x < 0, `x ${o.x}`);
    assert.ok(g.obstacles.filter((x) => !x.moving).every((x) => x.px === x.x * W));
  });

  it('jogável: o corredor reto entre pontos não tem obstáculo estático, e um piloto simples chega ao fim (nas três telas)', () => {
    for (const screen of SCREENS) {
      for (let seed = 1; seed <= 12; seed++) {
        const g = race(seed * 7919, screen);
        const c = g.course;
        for (const o of c.obstacles.filter((x) => !x.moving)) {
          for (let k = 1; k < c.points.length; k++) {
            assert.ok(segmentDistance(o, c.points[k - 1], c.points[k]) >= o.r + RULES.corridor, `${screen.name} ${seed}: trecho bloqueado`);
          }
        }
        run(g, 240, pilot);
        const tag = `${screen.name} ${seed}: ${g.reached}/${RULES.points}, ${g.collisions} colisões, ${totalTime(g).toFixed(1)} s`;
        assert.equal(g.phase, 'over', `piloto não chegou (${tag})`);
        assert.ok(g.collisions <= 8, tag);
        assert.ok(totalTime(g) < 120, tag);
      }
    }
  });

  it('repetir o percurso zera a corrida e recomeça igual', () => {
    const g = race(31);
    run(g, 3, pilot);
    const points = JSON.stringify(g.points);
    startMatch(g, 31);
    assert.equal(g.phase, 'countdown');
    assert.deepEqual([g.time, g.penalty, g.collisions, g.reached, g.splits.length], [0, 0, 0, 1, 0]);
    assert.equal(JSON.stringify(g.points), points);
    assert.deepEqual({ x: g.ship.x, y: g.ship.y }, g.points[0]);
  });
});

describe('NotEco nas telas do portal', () => {
  /** Os cantos de baixo com os botões de toque, como o index.tsx calcula (em pixels da arena). */
  function touchZones(width: number, height: number, scale: number, arenaX: number): Box[] {
    const size = Math.max(56, Math.min(76, Math.min(width, height) * scale * 0.17));
    const w = (14 + size * 2 + 12) / scale;
    const h = (14 + size) / scale;
    return [
      { x: -arenaX, y: height - h, width: w, height: h },
      { x: width - arenaX - w, y: height - h, width: w, height: h },
    ];
  }

  it('em toda tela deitada, com e sem os botões de toque, o piloto chega ao fim e nenhuma letra nasce sob os botões', async () => {
    const { LANDSCAPE_SCREENS, hostLayout } = await import('../shared/screens');
    const sizes: Record<string, [number, number]> = { desktop: [1920, 1050], notebook: [1366, 768], tablet: [1024, 768], celular: [844, 390] };
    for (const s of LANDSCAPE_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const scale = hostLayout(...sizes[s.name]).scale;
      for (const controls of [[], touchZones(s.width, s.height, scale, l.arena.x)]) {
        for (let seed = 1; seed <= 6; seed++) {
          const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox, controls);
          startMatch(g, seed * 104729);
          for (const p of g.points) {
            for (const c of controls) {
              assert.ok(boxDistance({ x: p.x / g.width, y: p.y / g.height }, normalizeBox(c, g.width, g.height)) > 0, `${s.name} ${seed}: letra sob os botões de toque`);
            }
          }
          run(g, RULES.countdown + 0.05);
          run(g, 240, pilot);
          const tag = `${s.name} ${seed}${controls.length ? ' (toque)' : ''}: ${g.reached}/${RULES.points}, ${g.collisions} colisões, ${totalTime(g).toFixed(1)} s`;
          assert.equal(g.phase, 'over', `piloto não chegou (${tag})`);
          assert.ok(totalTime(g) < 120, tag);
        }
      }
    }
  });
});
