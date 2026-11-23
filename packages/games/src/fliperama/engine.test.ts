// Testes do motor do Fliperama. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  bodyContact,
  bumpersAt,
  createGame,
  EngineEvent,
  Flipper,
  flipperTip,
  Game,
  Input,
  launchSpeed,
  paceAt,
  rampYAt,
  resizeGame,
  RULES,
  segmentDistance,
  startMatch,
  step,
  targetsAt,
  togglePause,
} from './engine';

const SCREENS = [
  {
    name: '1920×1050, ela à direita',
    width: 1920,
    height: 1050,
    her: { x: 1540, y: 525, width: 360, height: 525 },
  },
  {
    name: '1920×1050, ela à esquerda',
    width: 1920,
    height: 1050,
    her: { x: 20, y: 525, width: 360, height: 525 },
  },
  { name: '1440×900', width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
  {
    name: '1920×1050, ela no tamanho padrão',
    width: 1920,
    height: 1050,
    her: { x: 1620, y: 641, width: 280, height: 409 },
  },
];
const H = 1 / RULES.substepHz;
const IDLE: Input = { left: false, right: false, launch: false };

function newGame(screen = SCREENS[0], seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox, mulberry32(seed));
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Tira a bola da mola e a põe em (x, y) na mesa. */
function put(g: Game, x: number, y: number, vx = 0, vy = 0) {
  const b = g.ball;
  b.onPlunger = false;
  b.inLane = false;
  b.x = x;
  b.y = y;
  b.vx = vx;
  b.vy = vy;
  g.stillX = x;
  g.stillY = y;
  g.stillFor = 0;
}

function run(g: Game, input: Input, seconds: number, rng = mulberry32(7)) {
  const n = Math.round(seconds * RULES.substepHz);
  for (let i = 0; i < n && g.phase === 'playing'; i++) {
    step(g, input, H, rng);
  }
}

/** Ponto em cima do flipper, a `t` (0 a 1) do pivô, encostado na superfície. */
function onFlipper(g: Game, f: Flipper, t: number) {
  const tip = flipperTip(f);
  const cx = f.px + (tip.x - f.px) * t;
  const cy = f.py + (tip.y - f.py) * t;
  const contact = g.ball.radius + f.pivotRadius + t * (f.tipRadius - f.pivotRadius);
  const nx = f.side * Math.sin(f.angle);
  const ny = -Math.cos(f.angle);
  return { x: cx + nx * contact, y: cy + ny * contact };
}

/** Distância do centro da bola ao eixo do flipper, menos o raio de contato ali. */
function flipperGap(g: Game, f: Flipper) {
  const tip = flipperTip(f);
  const dx = tip.x - f.px;
  const dy = tip.y - f.py;
  const t = Math.max(0, Math.min(1, ((g.ball.x - f.px) * dx + (g.ball.y - f.py) * dy) / (dx * dx + dy * dy)));
  const d = Math.hypot(g.ball.x - (f.px + t * dx), g.ball.y - (f.py + t * dy));
  return d - (g.ball.radius + f.pivotRadius + t * (f.tipRadius - f.pivotRadius));
}

/** Altura ao lado do corpo dela, acima da rampa (que numa personagem baixa vai até a quina). */
const besideHer = (g: Game) => g.body.y + g.body.radius * 0.6;

const EPS = 1.5;

/** O que nunca pode acontecer com a bola, em qualquer sub-passo. */
function checkBall(g: Game, label: string) {
  const b = g.ball;
  const r = b.radius;
  assert.ok(b.x >= r - EPS && b.x <= g.width - r + EPS, `${label}: fora pelos lados (${b.x})`);
  assert.ok(b.y >= r - EPS, `${label}: fora por cima (${b.y})`);
  assert.ok(bodyContact(g.body, b.x, b.y).distance >= r - EPS, `${label}: entrou nela`);
  for (const k of g.bumpers) {
    assert.ok(Math.hypot(b.x - k.x, b.y - k.y) >= r + k.radius - EPS, `${label}: entrou num bumper`);
  }
  for (const k of g.targets) {
    assert.ok(segmentDistance(k, b.x, b.y) >= r - EPS, `${label}: atravessou um alvo`);
  }
  for (const f of g.flippers) {
    assert.ok(flipperGap(g, f) >= -EPS, `${label}: entrou no flipper`);
  }
  // embaixo das rampas é fechado
  const ramp = rampYAt(g, b.x);
  if (ramp !== null) {
    assert.ok(b.y <= ramp, `${label}: passou para baixo da rampa em (${b.x}, ${b.y})`);
  }
  if (!b.inLane) {
    const inLane = g.herRight ? b.x < g.laneWallX : b.x > g.laneWallX;
    if (inLane) {
      assert.ok(b.y < g.lid.ay, `${label}: voltou para a canaleta`);
    }
  }
  assert.ok(
    Math.hypot(b.vx, b.vy) <= RULES.maxSpeed * g.scale + 1e-6,
    `${label}: passou do teto de velocidade`,
  );
  if (b.y - r > g.height) {
    const [l, right] = g.flippers;
    assert.ok(b.x > l.px && b.x < right.px, `${label}: saiu pela base fora do ralo`);
  }
}

/** O piloto automático: aciona o flipper do lado da bola quando ela está chegando nele. */
function makePilot() {
  const hold = [0, 0];
  const rest = [0, 0];
  return (g: Game): Input => {
    const b = g.ball;
    const input: Input = { left: false, right: false, launch: false };
    if (b.onPlunger) {
      input.launch = g.pull < 0.9;
      return input;
    }
    const side = b.x < g.centerX ? 0 : 1;
    const f = g.flippers[side];
    const dist = flipperGap(g, f);
    const near = dist < Math.max(0, b.vy) * 0.04 + 2 * g.scale;
    if (near && b.vy > -50 * g.scale && hold[side] <= 0 && rest[side] <= 0) {
      hold[side] = 0.14;
    }
    for (const i of [0, 1]) {
      if (hold[i] > 0) {
        hold[i] -= H;
        if (hold[i] <= 0) {
          rest[i] = 0.1;
        }
      } else if (rest[i] > 0) {
        rest[i] -= H;
      }
    }
    input.left = hold[0] > 0;
    input.right = hold[1] > 0;
    return input;
  };
}

type Tally = {
  score: number;
  level: number;
  flips: number;
  balls: number;
  time: number;
  bumps: number;
  herHits: number;
  dropped: number;
};

function tally(g: Game, events: { flips: number }): Tally {
  return {
    score: g.score,
    level: g.level,
    flips: events.flips,
    balls: RULES.lives - g.lives,
    time: g.time,
    bumps: g.bumps,
    herHits: g.herHits,
    dropped: g.dropped,
  };
}

/** Joga uma partida inteira (ou até `limit` s) com o piloto, conferindo a bola a cada sub-passo. */
function playPilot(screen: (typeof SCREENS)[number], seed: number, limit: number) {
  const g = newGame(screen, seed);
  const rng = mulberry32(seed * 31 + 1);
  const pilot = makePilot();
  const count = { flips: 0 };
  const steps = Math.round(limit * RULES.substepHz);
  for (let i = 0; i < steps && g.phase === 'playing'; i++) {
    step(g, pilot(g), H, rng);
    checkBall(g, screen.name);
    for (const e of g.events) {
      if (e.kind === 'flipper') {
        count.flips += 1;
      }
    }
    g.events.length = 0;
  }
  return tally(g, count);
}

/** Lança com tudo e não toca mais em nada. */
function playIdle(screen: (typeof SCREENS)[number], seed: number, limit: number) {
  const g = newGame(screen, seed);
  const rng = mulberry32(seed * 31 + 1);
  const steps = Math.round(limit * RULES.substepHz);
  for (let i = 0; i < steps && g.phase === 'playing'; i++) {
    step(g, { ...IDLE, launch: g.ball.onPlunger && g.pull < 1 }, H, rng);
    checkBall(g, screen.name);
    g.events.length = 0;
  }
  return g;
}

describe('Fliperama', () => {
  describe('geometria', () => {
    it('os sub-passos garantem que nada é atravessado', () => {
      const s = RULES.flipper;
      assert.ok(
        RULES.maxSpeed / RULES.substepHz < RULES.ball.radius,
        'a bola anda menos que o raio por sub-passo',
      );
      const tip = s.length * s.upSpeed * RULES.pace.max;
      assert.ok(
        (RULES.maxSpeed + tip) / RULES.substepHz < RULES.ball.radius + s.tipRadius,
        'nem somada à ponta do flipper',
      );
      // no meio do giro os dois flippers ficam na horizontal, com as pontas mais perto: a bola passa
      const closest = s.gap - 2 * s.length * (1 - Math.cos(s.rest)) - 2 * s.tipRadius;
      assert.ok(closest > 2 * RULES.ball.radius, 'a bola não fica espremida entre as pontas');
    });

    it('flippers no centro do espaço livre, com o ralo entre eles e a canaleta na borda mais longe', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const [l, r] = g.flippers;
        const middle = g.free.x + g.free.width / 2;
        assert.ok(Math.abs(g.centerX - middle) <= RULES.lane.width * g.scale, 'centro do espaço livre');
        assert.ok(Math.abs((l.px + r.px) / 2 - g.centerX) < 1e-6);
        const gap = flipperTip(r).x - flipperTip(l).x - l.tipRadius - r.tipRadius;
        assert.ok(gap > g.ball.radius * 2.5, 'a bola passa pelo ralo');
        assert.ok(gap < g.ball.radius * 2 * 3, 'mas o ralo não é uma avenida');
        // a canaleta fica do lado oposto ao dela
        if (g.herRight) {
          assert.ok(g.laneX < g.free.x + g.free.width / 2);
          assert.equal(g.laneX, (RULES.lane.width * g.scale) / 2);
        } else {
          assert.ok(g.laneX > g.free.x + g.free.width / 2);
          assert.equal(g.laneX, g.width - (RULES.lane.width * g.scale) / 2);
        }
      }
    });

    it('as rampas descem das laterais até os flippers', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const [left, right] = g.ramps;
        assert.ok(left.ay < left.by, 'a da esquerda desce para o centro');
        assert.ok(right.by < right.ay, 'a da direita também');
        assert.ok(Math.abs(left.bx - g.flippers[0].px) < g.flippers[0].pivotRadius);
        assert.ok(Math.abs(right.ax - g.flippers[1].px) < g.flippers[1].pivotRadius);
        // de uma lateral à outra, sem fresta
        assert.ok(
          g.herRight ? left.ax <= g.laneWallX + 1e-6 : left.ax <= g.free.x + 1e-6,
          'a esquerda encosta na parede',
        );
        assert.ok(
          g.herRight ? right.bx >= g.free.x + g.free.width : right.bx >= g.laneWallX - 1e-6,
          'a direita encosta na parede',
        );
      }
    });

    it('a mesa fica no espaço livre, nunca atrás dela nem sob o placar, em todos os níveis', () => {
      for (const screen of SCREENS) {
        for (let seed = 1; seed <= 6; seed++) {
          const g = newGame(screen, seed);
          const rng = mulberry32(seed * 3);
          for (let level = 1; level <= 12; level++) {
            const D = g.ball.radius * 2;
            const boxes = [g.hud, g.her];
            const touchesBox = (x: number, y: number, rad: number) =>
              boxes.some(
                (k) =>
                  Math.hypot(
                    x - Math.max(k.x, Math.min(x, k.x + k.width)),
                    y - Math.max(k.y, Math.min(y, k.y + k.height)),
                  ) < rad,
              );
            assert.ok(
              g.bumpers.length >= Math.min(bumpersAt(level), 4),
              `${screen.name}: poucos bumpers (${g.bumpers.length})`,
            );
            assert.equal(g.targets.length, g.targetsTotal);
            assert.ok(
              g.targets.length >= targetsAt(level) - 1,
              `${screen.name}: poucos alvos (${g.targets.length})`,
            );
            for (const k of g.bumpers) {
              assert.ok(!touchesBox(k.x, k.y, k.radius), `${screen.name}: bumper atrás dela ou do placar`);
              assert.ok(k.x - k.radius > g.free.x && k.x + k.radius < g.free.x + g.free.width);
              assert.ok(k.y - k.radius > D, 'bumper colado no teto');
              const ramp = rampYAt(g, k.x);
              assert.ok(ramp === null || k.y + k.radius + D < ramp, 'bumper na rampa');
            }
            for (const k of g.targets) {
              assert.ok(
                !touchesBox(k.ax, k.ay, k.radius) &&
                  !touchesBox(k.bx, k.by, k.radius) &&
                  !touchesBox(k.x, k.y, k.radius),
                `${screen.name}: alvo atrás dela ou do placar`,
              );
              assert.ok(Math.min(k.ax, k.bx) > g.free.x && Math.max(k.ax, k.bx) < g.free.x + g.free.width);
              assert.ok(Math.min(k.ay, k.by) > 0);
            }
            // a bola sempre passa entre dois elementos
            const items = [
              ...g.bumpers.map((k) => ({ x: k.x, y: k.y, rad: k.radius })),
              ...g.targets.map((k) => ({
                x: k.x,
                y: k.y,
                rad: (RULES.target.length * g.scale) / 2 + k.radius,
              })),
            ];
            for (let i = 0; i < items.length; i++) {
              for (let j = i + 1; j < items.length; j++) {
                assert.ok(
                  Math.hypot(items[i].x - items[j].x, items[i].y - items[j].y) -
                    items[i].rad -
                    items[j].rad >=
                    D * 1.5,
                  'elementos colados',
                );
              }
            }
            // as paredes e os flippers também ficam fora do placar e dela
            for (const s of [...g.walls, g.lid]) {
              const inX = (x: number) => x >= g.hud.x && x <= g.hud.x + g.hud.width;
              assert.ok(
                !(inX(s.ax) && s.ay < g.hud.height) && !(inX(s.bx) && s.by < g.hud.height),
                'parede sob o placar',
              );
            }
            for (const f of g.flippers) {
              assert.ok(
                f.px > g.free.x && f.px < g.free.x + g.free.width && !touchesBox(f.px, f.py, f.length),
                `${screen.name}: flipper atrás dela`,
              );
            }
            // próximo nível
            g.targets.splice(1);
            const t = g.targets[0];
            put(g, t.x, t.y - g.ball.radius - t.radius - 1, 0, 200 * g.scale);
            for (let i = 0; i < 24 && g.level === level; i++) {
              step(g, IDLE, H, rng);
            }
            assert.equal(g.level, level + 1);
          }
        }
      }
    });
  });

  describe('flippers', () => {
    it('A/← e D/→ levantam cada um o seu, segurar mantém e soltar devolve', () => {
      const g = newGame();
      const [l, r] = g.flippers;
      assert.equal(l.angle, RULES.flipper.rest);
      run(g, { ...IDLE, left: true }, 0.3);
      assert.equal(l.angle, RULES.flipper.up);
      assert.equal(r.angle, RULES.flipper.rest);
      run(g, { ...IDLE, right: true }, 0.3);
      assert.equal(l.angle, RULES.flipper.rest);
      assert.equal(r.angle, RULES.flipper.up);
      run(g, IDLE, 0.3);
      assert.equal(r.angle, RULES.flipper.rest);
      assert.ok(g.events.filter((e) => e.kind === 'flip').length === 2);
    });

    it('o flipper levantando transfere a velocidade do giro à bola, e mais na ponta', () => {
      for (const screen of SCREENS) {
        for (const index of [0, 1]) {
          const kickAt = (t: number) => {
            const g = newGame(screen);
            const f = g.flippers[index];
            const p = onFlipper(g, f, t);
            put(g, p.x, p.y);
            const input = index === 0 ? { ...IDLE, left: true } : { ...IDLE, right: true };
            let best = 0;
            for (let i = 0; i < 40; i++) {
              step(g, input, H, mulberry32(1));
              best = Math.max(best, -g.ball.vy);
            }
            assert.ok(
              g.events.some((e) => e.kind === 'flipper'),
              'evento do chute',
            );
            return { best, g };
          };
          const tip = kickAt(0.85);
          const near = kickAt(0.35);
          const armSpeed = (t: number, g: Game) => RULES.flipper.upSpeed * g.pace * t * g.flippers[0].length;
          assert.ok(tip.best >= armSpeed(0.85, tip.g) * 0.9, `chute na ponta: ${tip.best}`);
          assert.ok(near.best >= armSpeed(0.35, near.g) * 0.9, `chute perto do pivô: ${near.best}`);
          assert.ok(tip.best > near.best * 1.3, 'a ponta chuta mais forte');
          // o chute da ponta alcança o alto da tela
          const needed = Math.sqrt(
            2 * RULES.gravity * tip.g.scale * (tip.g.flippers[0].py - 150 * tip.g.scale),
          );
          assert.ok(tip.best > needed, `chute alcança o alto: ${tip.best} × ${needed}`);
        }
      }
    });

    it('o flipper parado devolve a bola sem chutar; descendo não prende', () => {
      const g = newGame();
      const f = g.flippers[0];
      const p = onFlipper(g, f, 0.6);
      put(g, p.x, p.y - 2 * g.scale, 0, 700 * g.scale);
      run(g, IDLE, 0.03);
      assert.ok(g.ball.vy < 700 * g.scale * RULES.flipper.restitution * 1.3);
      assert.ok(!g.events.some((e) => e.kind === 'flipper'), 'parado não é chute');
    });

    it('a bola nunca fica presa no flipper, nem atravessa, com qualquer ritmo de teclas', () => {
      for (const screen of SCREENS) {
        for (const index of [0, 1]) {
          for (let t = 0.05; t <= 1; t += 0.15) {
            for (const pattern of ['tap', 'hold', 'mash', 'late']) {
              const g = newGame(screen, 3);
              const f = g.flippers[index];
              const p = onFlipper(g, f, t);
              put(g, p.x, p.y - 1, 0, 100 * g.scale);
              const rng = mulberry32(11);
              let lastAnchor = { x: g.ball.x, y: g.ball.y };
              let quiet = 0;
              for (let i = 0; i < 3 * RULES.substepHz && g.phase === 'playing' && !g.ball.onPlunger; i++) {
                const time = i * H;
                const held =
                  pattern === 'hold'
                    ? true
                    : pattern === 'tap'
                      ? time < 0.1
                      : pattern === 'mash'
                        ? Math.floor(time / 0.09) % 2 === 0
                        : time > 0.15;
                step(g, { ...IDLE, left: index === 0 && held, right: index === 1 && held }, H, rng);
                checkBall(g, `${screen.name} ${pattern} t=${t.toFixed(2)}`);
                if (
                  Math.hypot(g.ball.x - lastAnchor.x, g.ball.y - lastAnchor.y) >
                  RULES.still.radius * g.scale
                ) {
                  lastAnchor = { x: g.ball.x, y: g.ball.y };
                  quiet = 0;
                } else {
                  quiet += H;
                }
                assert.ok(
                  quiet < RULES.still.time + 0.2,
                  `${screen.name} ${pattern} t=${t.toFixed(2)}: bola presa`,
                );
              }
            }
          }
        }
      }
    });

    it('segurar o flipper aninha a bola, mas ela leva um empurrão e sai', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const f = g.flippers[0];
        // levanta antes, depois deixa cair sobre o flipper parado: ela escorre até o berço
        run(g, { ...IDLE, left: true }, 0.2);
        const q = onFlipper(g, f, 0.4);
        put(g, q.x, q.y - 2);
        const rng = mulberry32(2);
        let nudged = false;
        // numa rampa suave ela ainda balança um pouco antes de sossegar
        for (let i = 0; i < 12 * RULES.substepHz && g.phase === 'playing' && !nudged; i++) {
          step(g, { ...IDLE, left: true }, H, rng);
          checkBall(g, 'berço');
          nudged ||= g.events.some((e) => e.kind === 'nudge');
          g.events.length = 0;
        }
        assert.ok(nudged, `${screen.name}: sem empurrão`);
        // o empurrão a tira dali, para cima
        assert.ok(g.ball.vy < 0);
        const from = { x: g.ball.x, y: g.ball.y };
        run(g, { ...IDLE, left: true }, 0.25);
        assert.ok(
          Math.hypot(g.ball.x - from.x, g.ball.y - from.y) > g.ball.radius * 2,
          `${screen.name}: não saiu do berço`,
        );
      }
    });
  });

  describe('lançador', () => {
    it('a bola espera na mola; segurar puxa e soltar lança', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const b = g.ball;
        assert.ok(b.onPlunger);
        assert.equal(b.x, g.laneX);
        run(g, IDLE, 1);
        assert.ok(b.onPlunger && b.vy === 0, 'sem nada, ela espera');
        assert.equal(g.lives, RULES.lives);
        run(g, { ...IDLE, launch: true }, RULES.lane.pullTime / 2);
        assert.ok(Math.abs(g.pull - 0.5) < 0.02);
        assert.ok(b.y > g.plungerY - b.radius, 'a mola desce com a bola');
        run(g, { ...IDLE, launch: true }, RULES.lane.pullTime);
        assert.equal(g.pull, 1);
        const expected = launchSpeed(g, 1);
        step(g, IDLE, H);
        assert.ok(!b.onPlunger);
        assert.ok(Math.abs(b.vy + expected) < expected * 0.02);
        assert.ok(g.events.some((e) => e.kind === 'launch'));
      }
    });

    it('um toque de leve não dispara', () => {
      const g = newGame();
      run(g, { ...IDLE, launch: true }, RULES.lane.minPull * RULES.lane.pullTime * 0.4);
      run(g, IDLE, 0.05);
      assert.ok(g.ball.onPlunger);
      assert.equal(g.pull, 0);
    });

    it('lançamento fraco volta para a mola sem custar bola', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        run(g, { ...IDLE, launch: true }, RULES.lane.pullTime * 0.3);
        run(g, IDLE, 0.05);
        assert.ok(!g.ball.onPlunger);
        run(g, IDLE, 3);
        assert.ok(g.ball.onPlunger, 'voltou');
        assert.equal(g.lives, RULES.lives);
      }
    });

    it('com tudo, a bola entra na mesa e a tampa fecha a canaleta', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        run(g, { ...IDLE, launch: true }, RULES.lane.pullTime + 0.05);
        const rng = mulberry32(4);
        for (let i = 0; i < 2 * RULES.substepHz && g.ball.inLane; i++) {
          step(g, IDLE, H, rng);
          checkBall(g, screen.name);
        }
        assert.ok(!g.ball.inLane, `${screen.name}: não saiu da canaleta`);
        // a cunha manda para a mesa
        for (let i = 0; i < RULES.substepHz / 2 && g.lives === RULES.lives; i++) {
          step(g, IDLE, H, rng);
          checkBall(g, screen.name);
        }
        assert.ok(
          g.herRight ? g.ball.x > g.laneWallX : g.ball.x < g.laneWallX,
          `${screen.name}: a cunha manda para a mesa`,
        );
        // a mola não pega mais a bola: ela só volta quando cair no ralo
        for (let i = 0; i < 4 * RULES.substepHz && g.lives === RULES.lives; i++) {
          step(g, IDLE, H, rng);
          checkBall(g, screen.name);
          assert.ok(!g.ball.onPlunger || g.lives < RULES.lives || g.level > 1);
        }
      }
    });

    it('bola que cai em cima da tampa ou da cunha escorre de volta para a mesa', () => {
      for (const screen of SCREENS) {
        for (const from of ['lid', 'wedge'] as const) {
          const g = newGame(screen);
          const X = (u: number) => (g.herRight ? u : g.width - u);
          const y = from === 'lid' ? g.lid.by - 2 * g.ball.radius : g.hud.y + g.hud.height;
          put(g, X(from === 'lid' ? g.ball.radius + 2 : g.ball.radius + 10), y);
          run(g, IDLE, 1.5);
          const inside = g.herRight ? g.ball.x > g.laneWallX : g.ball.x < g.laneWallX;
          assert.ok(inside || g.lives < RULES.lives, `${screen.name} ${from}: ficou no canto`);
        }
      }
    });
  });

  describe('bumpers, alvos e nível', () => {
    it('bumper empurra e pontua', () => {
      const g = newGame();
      const k = g.bumpers[0];
      put(g, k.x, k.y - k.radius - g.ball.radius - 1, 0, 50 * g.scale);
      const before = g.score;
      run(g, IDLE, 0.02);
      assert.ok(g.score >= before + RULES.bumper.points);
      assert.ok(g.events.some((e) => e.kind === 'bumper'));
      assert.ok(Math.hypot(g.ball.vx, g.ball.vy) >= RULES.bumper.kick * g.scale * 0.9, 'saiu empurrada');
      assert.ok(g.ball.vy < 0, 'para fora');
      assert.ok(k.flash > 0);
    });

    it('alvo some ao bater e pontua', () => {
      const g = newGame();
      const total = g.targets.length;
      const k = g.targets[0];
      put(g, k.x, k.y - k.radius - g.ball.radius - 40 * g.scale, 0, 400 * g.scale);
      const before = g.score;
      run(g, IDLE, 0.2);
      assert.equal(g.targets.length, total - 1);
      assert.ok(!g.targets.includes(k));
      assert.ok(g.score >= before + RULES.target.points);
      assert.ok(g.events.some((e) => e.kind === 'target'));
    });

    it('todos os alvos no chão: bônus, nível novo, outro arranjo e bola mais rápida', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const positions = JSON.stringify(g.bumpers.map((k) => [Math.round(k.x), Math.round(k.y)]));
        g.targets.splice(1);
        const k = g.targets[0];
        put(g, k.x, k.y - k.radius - g.ball.radius - 4 * g.scale, 0, 300 * g.scale);
        const before = g.score;
        run(g, IDLE, 0.1);
        assert.equal(g.level, 2);
        assert.ok(g.score >= before + RULES.target.points + RULES.clearBonus);
        assert.equal(g.targets.length, targetsAt(2));
        assert.notEqual(JSON.stringify(g.bumpers.map((b) => [Math.round(b.x), Math.round(b.y)])), positions);
        assert.ok(g.ball.onPlunger, 'a bola volta para a mola');
        assert.ok(g.pace > 1);
        assert.equal(g.pace, paceAt(2));
        assert.ok(launchSpeed(g, 1) > RULES.lane.launchMax * g.scale, 'mais rápida');
        assert.ok(g.events.some((e) => e.kind === 'levelUp'));
      }
    });

    it('o ritmo sobe até o teto', () => {
      assert.equal(paceAt(1), 1);
      assert.ok(paceAt(2) > paceAt(1));
      assert.equal(paceAt(100), RULES.pace.max);
    });
  });

  describe('ela, o rebatedor gigante', () => {
    it('devolve a bola com impulso extra, pontos e hit, sem sair do lugar', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const her = { ...g.her };
        const body = { ...g.body };
        const edge = g.herRight ? g.body.x : g.body.x + g.body.width;
        const y = besideHer(g);
        const dir = g.herRight ? 1 : -1;
        const speed = 300 * g.scale;
        put(g, edge - dir * (g.ball.radius + 3), y, dir * speed, 0);
        const before = g.score;
        run(g, IDLE, 0.05);
        assert.ok(
          g.events.some((e) => e.kind === 'hit'),
          `${screen.name}: sem hit`,
        );
        assert.ok(g.score >= before + RULES.her.points);
        assert.ok(-dir * g.ball.vx > speed, 'volta com mais força do que veio');
        assert.ok(Math.hypot(g.ball.vx, g.ball.vy) >= RULES.her.kick * g.scale * 0.95, 'com o impulso dela');
        assert.deepEqual(g.her, her);
        assert.deepEqual(g.body, body);
      }
    });

    it('o toque seguido não pontua de novo (espera)', () => {
      const g = newGame();
      const edge = g.body.x;
      const y = besideHer(g);
      put(g, edge - g.ball.radius - 2, y, 300 * g.scale, 0);
      run(g, IDLE, 0.02);
      const first = g.events.filter((e) => e.kind === 'hit').length;
      assert.equal(first, 1);
      put(g, edge - g.ball.radius - 2, y, 300 * g.scale, 0);
      run(g, IDLE, 0.02);
      assert.equal(g.events.filter((e) => e.kind === 'hit').length, 1);
    });

    it('quem cai na cabeça dela vai para o lado livre, não quica ali para sempre', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        const dir = g.herRight ? -1 : 1;
        const cx =
          g.body.x +
          (g.herRight ? g.body.radius + 30 * g.scale : g.body.width - g.body.radius - 30 * g.scale);
        put(g, cx, g.body.y - g.ball.radius - 30 * g.scale, 0, 200 * g.scale);
        run(g, IDLE, 0.12);
        assert.ok(g.ball.vy < 0, 'subiu');
        assert.ok(dir * g.ball.vx > 0, 'para o lado livre');
      }
    });

    it('a bola não fica atrás dela: o corpo vai até a borda e até a base', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen);
        if (g.herRight) {
          assert.ok(g.body.x + g.body.width >= g.width + g.body.radius - 1e-6);
        } else {
          assert.ok(g.body.x <= -g.body.radius + 1e-6);
        }
        assert.ok(g.body.y + g.body.height >= g.height + g.body.radius - 1e-6);
      }
    });

    it('com ela solta no meio da tela, a mesa continua fechada', () => {
      const places = [
        { name: 'ela no alto', width: 1920, height: 1050, her: { x: 1300, y: 40, width: 240, height: 350 } },
        {
          name: 'ela colada no teto',
          width: 1920,
          height: 1050,
          her: { x: 200, y: 0, width: 280, height: 409 },
        },
        { name: 'ela no meio', width: 1920, height: 1050, her: { x: 830, y: 641, width: 280, height: 409 } },
        {
          name: 'ela pequena e baixa',
          width: 1920,
          height: 1050,
          her: { x: 1700, y: 900, width: 100, height: 150 },
        },
      ];
      for (const screen of places) {
        const g = newGame(screen);
        assert.ok(g.body.y + g.body.height >= g.height);
        assert.ok(
          g.bumpers.length >= 4 && g.targets.length >= targetsAt(1) - 1,
          `${screen.name}: mesa vazia`,
        );
        const stats = playPilot(screen, 5, 120); // confere a bola a cada sub-passo
        assert.ok(stats.flips > 0, `${screen.name}: sem jogo`);
      }
    });
  });

  describe('fluxo', () => {
    it('ralo: perde a bola e volta para a mola; três bolas e acabou', () => {
      const g = newGame();
      const kinds: EngineEvent['kind'][] = [];
      for (let ball = RULES.lives; ball >= 1; ball--) {
        assert.equal(g.lives, ball);
        put(g, g.centerX, g.height - g.ball.radius, 0, 400 * g.scale);
        step(g, IDLE, 0.02, mulberry32(1));
        for (let i = 0; i < 60 && g.lives === ball; i++) {
          step(g, IDLE, H, mulberry32(1));
        }
        kinds.push(...g.events.map((e) => e.kind));
        g.events.length = 0;
      }
      assert.deepEqual(kinds.filter((k) => k === 'lifeLost').length, RULES.lives - 1);
      assert.equal(kinds[kinds.length - 1], 'over');
      assert.equal(g.phase, 'over');
      const score = g.score;
      run(g, { ...IDLE, launch: true }, 1);
      assert.equal(g.score, score, 'depois do fim nada anda');
    });

    it('pausa congela a mesa', () => {
      const g = newGame();
      put(g, g.centerX, 200 * g.scale, 80 * g.scale, 0);
      run(g, IDLE, 0.1);
      togglePause(g);
      const before = JSON.stringify([g.ball.x, g.ball.y, g.time, g.flippers[0].angle]);
      run(g, { left: true, right: true, launch: true }, 0.5);
      for (let i = 0; i < 10; i++) {
        step(g, { left: true, right: true, launch: true }, 1 / 60);
      }
      assert.equal(JSON.stringify([g.ball.x, g.ball.y, g.time, g.flippers[0].angle]), before);
      togglePause(g);
      step(g, IDLE, 1 / 60);
      assert.notEqual(JSON.stringify([g.ball.x, g.ball.y]), JSON.stringify(before));
    });

    it('recomeçar zera tudo', () => {
      const g = newGame();
      g.score = 999;
      g.lives = 1;
      g.level = 5;
      g.pace = paceAt(5);
      startMatch(g, mulberry32(9));
      assert.equal(g.score, 0);
      assert.equal(g.lives, RULES.lives);
      assert.equal(g.level, 1);
      assert.equal(g.pace, 1);
      assert.ok(g.ball.onPlunger);
      assert.equal(g.phase, 'playing');
      assert.equal(g.targets.length, g.targetsTotal);
    });

    it('o resultado não depende do tamanho dos quadros', () => {
      const play = (dt: number) => {
        const g = newGame();
        put(g, g.centerX + 200 * g.scale, 300 * g.scale, 100 * g.scale, 0);
        const rng = mulberry32(5);
        for (let t = 0; t < 1.5 - 1e-9; t += dt) {
          step(g, IDLE, dt, rng);
        }
        return g.ball;
      };
      const a = play(1 / 60);
      const b = play(1 / 120);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 3);
    });

    it('um quadro longo não faz a bola pular', () => {
      const g = newGame();
      put(g, g.centerX, 200 * g.scale);
      step(g, IDLE, 5);
      assert.ok(g.time <= 0.05 + 1e-9);
    });

    it('a janela cresce depois de montar: a mesa é refeita e a bola volta à mola', () => {
      const small = arenaLayout(800, 600, { x: 560, y: 250, width: 240, height: 350 });
      const g = createGame(small.arena.width, small.arena.height, small.her, small.hudBox, mulberry32(1));
      assert.ok(g.bumpers.length > 0, 'cabe até numa janela pequena');
      for (const screen of SCREENS) {
        const l = arenaLayout(screen.width, screen.height, screen.her);
        resizeGame(g, l.arena.width, l.arena.height, l.her, l.hudBox, mulberry32(2));
        assert.equal(g.width, l.arena.width);
        assert.equal(g.scale, l.arena.height / RULES.refHeight);
        assert.ok(g.ball.onPlunger);
        assert.equal(g.ball.x, g.laneX);
        assert.ok(g.bumpers.every((k) => k.x < g.free.x + g.free.width && k.x > g.free.x));
      }
      const before = g.bumpers.map((k) => k.x);
      const last = SCREENS[SCREENS.length - 1];
      const l = arenaLayout(last.width, last.height, last.her);
      resizeGame(g, l.arena.width, l.arena.height, l.her, l.hudBox, mulberry32(3));
      assert.deepEqual(
        g.bumpers.map((k) => k.x),
        before,
        'no mesmo tamanho, nada muda',
      );
      resizeGame(g, 0, 0, l.her, l.hudBox);
      assert.equal(g.width, l.arena.width);
    });
  });

  describe('jogabilidade', () => {
    it('quem só lança e não aciona nada perde as três bolas', () => {
      for (const screen of SCREENS) {
        for (const seed of [1, 2, 3]) {
          const g = playIdle(screen, seed, 180);
          assert.equal(
            g.phase,
            'over',
            `${screen.name}: partida não acabou (${g.lives} bolas, ${g.time.toFixed(0)} s)`,
          );
        }
      }
    });

    it('10 minutos de teclas a esmo: bola nunca presa, nunca fora da mesa', () => {
      for (const screen of SCREENS) {
        const g = newGame(screen, 12);
        const rng = mulberry32(99);
        const keys = mulberry32(100);
        let input: Input = { ...IDLE };
        let change = 0;
        let anchor = { x: g.ball.x, y: g.ball.y };
        let quiet = 0;
        let idleBall = 0;
        let longest = 0;
        const steps = 600 * RULES.substepHz;
        for (let i = 0; i < steps; i++) {
          change -= H;
          if (change <= 0) {
            change = 0.05 + keys() * 0.5;
            input = { left: keys() < 0.4, right: keys() < 0.4, launch: false };
          }
          if (g.phase !== 'playing') {
            startMatch(g, rng);
          }
          const fromX = g.ball.x;
          const balls = g.lives;
          step(g, { ...input, launch: g.ball.onPlunger && g.pull < 0.95 }, H, rng);
          checkBall(g, screen.name);
          if (g.lives < balls) {
            assert.ok(
              fromX > g.flippers[0].px && fromX < g.flippers[1].px,
              `${screen.name}: perdeu a bola fora do ralo, em x = ${fromX}`,
            );
          }
          const b = g.ball;
          if (Math.hypot(b.x - anchor.x, b.y - anchor.y) > RULES.still.radius * g.scale || b.inLane) {
            anchor = { x: b.x, y: b.y };
            quiet = 0;
          } else {
            quiet += H;
          }
          assert.ok(
            quiet <= RULES.still.time + 0.1,
            `${screen.name}: parada por ${quiet} s em (${b.x}, ${b.y})`,
          );
          // nada de ficar para sempre lá em cima: de tempos em tempos desce até os flippers ou o ralo
          if (b.inLane || b.y > g.flippers[0].py - g.flippers[0].length * 1.5) {
            longest = Math.max(longest, idleBall);
            idleBall = 0;
          } else {
            idleBall += H;
          }
          g.events.length = 0;
        }
        assert.ok(longest < 60, `${screen.name}: ${longest.toFixed(1)} s sem descer`);
      }
    });

    it('o piloto automático mantém a bola e pontua muito mais, nas três telas', () => {
      for (const screen of SCREENS) {
        const pilot = [1, 2, 3, 4].map((seed) => playPilot(screen, seed, 300));
        const idle = [1, 2, 3, 4].map((seed) => playIdle(screen, seed, 180));
        const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
        const pilotScore = mean(pilot.map((p) => p.score));
        const idleScore = mean(idle.map((g) => g.score));
        const pilotTime = mean(pilot.map((p) => p.time));
        const idleTime = mean(idle.map((g) => g.time));
        const flips = mean(pilot.map((p) => p.flips));
        assert.ok(pilotScore > idleScore * 4, `${screen.name}: piloto ${pilotScore} × parado ${idleScore}`);
        assert.ok(pilotTime > idleTime * 3, `${screen.name}: piloto ${pilotTime} s × parado ${idleTime} s`);
        assert.ok(flips > 30, `${screen.name}: poucos chutes (${flips})`);
        // passa de nível: o bônus e o ritmo novo fazem parte do jogo
        assert.ok(
          mean(pilot.map((p) => p.level)) >= 2,
          `${screen.name}: não passou de nível (${pilot.map((p) => p.level)})`,
        );
        assert.ok(mean(pilot.map((p) => p.dropped)) >= targetsAt(1));
      }
    });
  });
});

describe('Fliperama nas telas do portal', () => {
  it('em toda tela deitada o piloto automático mantém a bola, pontua e passa de nível', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    for (const screen of LANDSCAPE_SCREENS) {
      const pilot = [1, 2, 3].map((seed) => playPilot(screen, seed, 300));
      const idle = [1, 2].map((seed) => playIdle(screen, seed, 180));
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      assert.ok(
        mean(pilot.map((p) => p.score)) > mean(idle.map((g) => g.score)) * 3,
        `${screen.name}: piloto não pontua mais que parado`,
      );
      assert.ok(mean(pilot.map((p) => p.flips)) > 30, `${screen.name}: poucos chutes`);
      assert.ok(
        mean(pilot.map((p) => p.level)) >= 2,
        `${screen.name}: não passou de nível (${pilot.map((p) => p.level)})`,
      );
    }
  });

  it('os flippers e o ralo ficam fora dos botões de toque (cantos de baixo, até 76 px de tela)', async () => {
    const { LANDSCAPE_SCREENS, hostLayout } = await import('../shared/screens');
    const sizes: Record<string, [number, number]> = {
      desktop: [1920, 1050],
      notebook: [1366, 768],
      tablet: [1024, 768],
      celular: [844, 390],
    };
    for (const screen of LANDSCAPE_SCREENS) {
      const [w, h] = sizes[screen.name];
      const scale = hostLayout(w, h).scale;
      const l = arenaLayout(screen.width, screen.height, screen.her);
      const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
      // um botão à esquerda; dois à direita, por cima dela
      const leftEdge = (14 + 76 + 10) / scale - l.arena.x;
      const rightEdge = screen.width - (14 + 76 * 2 + 12 + 10) / scale - l.arena.x;
      const [fl, fr] = g.flippers;
      assert.ok(fl.px - fl.length > leftEdge, `${screen.name}: botão da esquerda em cima do flipper`);
      assert.ok(fr.px + fr.length < rightEdge, `${screen.name}: botões da direita em cima do flipper`);
    }
  });
});
