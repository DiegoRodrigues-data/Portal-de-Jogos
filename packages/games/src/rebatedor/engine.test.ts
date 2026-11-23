// Testes do motor do Rebatedor. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  ballSpeedAt,
  Box,
  Brick,
  colsFor,
  createGame,
  Game,
  Input,
  paddleRange,
  rowsAt,
  RULES,
  startMatch,
  step,
  steerTo,
  togglePause,
} from './engine';

/** As telas do roteiro: ela num canto de baixo, o placar no alto do lado oposto (como `arenaLayout`). */
const SCREENS = [
  {
    name: '1920×1050, ela à direita',
    width: 1920,
    height: 1050,
    character: { x: 1540, y: 525, width: 360, height: 525 },
  },
  {
    name: '1920×1050, ela à esquerda',
    width: 1920,
    height: 1050,
    character: { x: 20, y: 525, width: 360, height: 525 },
  },
  {
    name: '1440×900, ela à direita',
    width: 1440,
    height: 900,
    character: { x: 1060, y: 375, width: 360, height: 525 },
  },
];
const IDLE: Input = { left: false, right: false, launch: false };
const DT = 1 / 60;

function match(screen = SCREENS[0], seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.character);
  const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
  startMatch(g, mulberry32(seed));
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input = IDLE, rng = mulberry32(7), dt = DT) {
  const events: string[] = [];
  for (let t = 0; t < seconds && g.phase === 'playing'; t += dt) {
    step(g, input, dt, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

function brick(x: number, y: number, hp = 1, points = 10, width = 90, height = 27): Brick {
  return { col: 0, row: 0, tier: 0, x, y, width, height, hp, maxHp: hp, points, flash: 0 };
}

/** Solta a bola num ponto com uma velocidade; sem `bricks`, fica só um bloco no canto (a fase não acaba). */
function freeBall(g: Game, x: number, y: number, vx: number, vy: number, bricks: Brick[] = [brick(400, 60)]) {
  g.bricks = bricks;
  Object.assign(g.ball, { x, y, vx, vy, stuck: false });
}

const speedOf = (g: Game) => Math.hypot(g.ball.vx, g.ball.vy);
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/**
 * Raquete automática, só com as teclas (sem teleporte): lança, segue a bola e,
 * a cada descida, mira um bloco sorteado (o ponto de contato vira o ângulo).
 */
function bot(rng: () => number) {
  let target: Brick | null = null;
  let lastVy = 0;
  let tick = 0;
  return (g: Game): Input => {
    const b = g.ball;
    const p = g.paddle;
    tick += 1;
    if (b.stuck) {
      return { left: false, right: false, launch: tick % 2 === 0 };
    }
    if ((lastVy < 0 && b.vy > 0) || !target || !g.bricks.includes(target)) {
      target = g.bricks[Math.floor(rng() * g.bricks.length)] ?? null;
    }
    lastVy = b.vy;
    let aim = 0;
    if (target) {
      const a = Math.atan2(target.x + target.width / 2 - b.x, p.y - (target.y + target.height / 2));
      aim = Math.max(-1, Math.min(1, a / RULES.maxBounce)) * (p.width / 2) * 0.9;
    }
    const [lo, hi] = paddleRange(g);
    const want = Math.min(hi, Math.max(lo, b.x - aim));
    return { left: want < p.x - 3, right: want > p.x + 3, launch: false };
  };
}

describe('Rebatedor', () => {
  it('começa na tela inicial, parado, e a partida gera a fase com a bola presa', () => {
    const l = arenaLayout(1920, 1050, SCREENS[0].character);
    const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
    assert.equal(g.phase, 'start');
    assert.equal(g.bricks.length, 0);
    const x = g.paddle.x;
    run(g, 1, { left: true, right: false, launch: true });
    assert.equal(g.paddle.x, x);
    startMatch(g, mulberry32(1));
    assert.ok(g.ball.stuck);
    assert.equal(g.cols, colsFor(1920, g.scale));
    assert.ok(g.bricks.length > 30, `${g.bricks.length} blocos`);
  });

  it('nenhum bloco atrás dela nem sob o placar; a grade vai de lado a lado, acima da cabeça dela', () => {
    for (const screen of SCREENS) {
      const l = arenaLayout(screen.width, screen.height, screen.character);
      for (let level = 1; level <= 8; level++) {
        const g = match(screen, level);
        // limpa e avança até a fase pedida
        for (let i = 1; i < level; i++) {
          freeBall(g, g.width / 2, 400, 0, -300, []);
          run(g, DT);
        }
        assert.equal(g.level, level);
        for (const b of g.bricks) {
          assert.ok(!overlaps(b, l.her), `${screen.name}: bloco atrás dela`);
          assert.ok(!overlaps(b, l.hudBox), `${screen.name}: bloco sob o placar`);
          assert.ok(b.y + b.height < l.her.y, `${screen.name}: bloco abaixo da cabeça dela`);
          assert.ok(b.y + b.height < g.paddle.y - 300, `${screen.name}: bloco perto da raquete`);
        }
        // há blocos acima dela até a borda da tela do lado dela, e do outro lado até perto do placar
        const herX = l.her.x + l.her.width / 2;
        const edge = 60 * g.scale;
        const reach = 2 * (RULES.bricks.width + RULES.bricks.gap + RULES.bricks.clear) * g.scale;
        assert.ok(
          g.bricks.some((b) => b.x < herX + 40 && b.x + b.width > herX - 40),
          `${screen.name}: nada acima dela`,
        );
        if (g.herRight) {
          assert.ok(
            g.bricks.some((b) => b.x + b.width > g.width - edge),
            `${screen.name}: não chega à borda`,
          );
          assert.ok(
            g.bricks.some((b) => b.x < l.hudBox.x + l.hudBox.width + reach),
            `${screen.name}: longe do placar`,
          );
        } else {
          assert.ok(
            g.bricks.some((b) => b.x < edge),
            `${screen.name}: não chega à borda`,
          );
          assert.ok(
            g.bricks.some((b) => b.x + b.width > l.hudBox.x - reach),
            `${screen.name}: longe do placar`,
          );
        }
      }
    }
  });

  it('a raquete acelera rápido, respeita a velocidade máxima e para no corpo dela (não passa por trás)', () => {
    for (const screen of SCREENS) {
      const g = match(screen);
      const max = RULES.paddle.maxSpeed * g.scale;
      g.paddle.x = g.free.x + g.free.width / 2;
      run(g, 0.05, { ...IDLE, right: true });
      assert.ok(g.paddle.vx > 0 && g.paddle.vx < max, `vx ${g.paddle.vx}`);
      run(g, 0.2, { ...IDLE, right: true });
      assert.ok(Math.abs(g.paddle.vx - max) < 1e-6, `vx ${g.paddle.vx}`);
      run(g, 3, { ...IDLE, right: true });
      const right = g.paddle.x + g.paddle.width / 2;
      run(g, 3, { ...IDLE, left: true });
      const left = g.paddle.x - g.paddle.width / 2;
      const body = g.body;
      if (g.herRight) {
        assert.ok(
          Math.abs(right - body.x) < 1e-6 && Math.abs(left) < 1e-6,
          `${screen.name}: ${left}..${right}`,
        );
      } else {
        assert.ok(
          Math.abs(left - (body.x + body.width)) < 1e-6 && Math.abs(right - g.width) < 1e-6,
          `${screen.name}: ${left}..${right}`,
        );
      }
      // soltar freia
      g.paddle.x = g.free.x + g.free.width / 2;
      run(g, 0.3, { ...IDLE, right: true });
      run(g, 0.2);
      assert.equal(g.paddle.vx, 0);
    }
  });

  it('a bola presa segue a raquete, sai com espaço e segurar não relança sozinho', () => {
    const g = match();
    // espaço já seguro desde o início: precisa soltar e apertar
    const held = run(g, 0.5, { ...IDLE, launch: true });
    assert.ok(g.ball.stuck && !held.includes('launch'));
    const x = g.paddle.x;
    run(g, 0.3, { ...IDLE, left: true });
    assert.ok(g.paddle.x < x);
    assert.equal(g.ball.x, g.paddle.x);
    const events = run(g, DT, { ...IDLE, launch: true });
    assert.ok(events.includes('launch') && !g.ball.stuck);
    assert.ok(g.ball.vy < 0);
    assert.ok(Math.abs(speedOf(g) - ballSpeedAt(1) * g.scale) < 1e-9);
  });

  it('a bola reflete nas laterais e no topo da tela sem mudar o módulo', () => {
    const g = match();
    freeBall(g, 20, 400, -300, -100);
    run(g, 0.1);
    assert.ok(g.ball.vx > 0 && g.ball.x >= g.ball.radius, 'lateral esquerda');
    freeBall(g, g.width - 20, 300, 300, -100); // acima da cabeça dela
    run(g, 0.1);
    assert.ok(g.ball.vx < 0 && g.ball.x <= g.width - g.ball.radius, 'lateral direita');
    freeBall(g, 800, 20, 100, -300);
    run(g, 0.1);
    assert.ok(g.ball.vy > 0 && g.ball.y >= g.ball.radius, 'topo');
    assert.ok(Math.abs(speedOf(g) - Math.hypot(100, 300)) < 1e-9);
  });

  it('o ângulo de saída depende do ponto de contato na raquete e nunca fica quase horizontal', () => {
    const angles: number[] = [];
    for (const t of [-1.1, -1, -0.5, 0, 0.5, 1]) {
      const g = match();
      const p = g.paddle;
      freeBall(g, p.x + (t * p.width) / 2, p.y - 30, 0, 300);
      const events = run(g, 0.3);
      assert.ok(events.includes('paddle'), `rebateu em ${t}`);
      assert.ok(g.ball.vy < 0);
      assert.ok(Math.abs(speedOf(g) - ballSpeedAt(1) * g.scale) < 1e-9, 'módulo da fase');
      angles.push(Math.atan2(g.ball.vx, -g.ball.vy));
    }
    // centro sobe reto, pontas abrem até o limite, e o ângulo cresce com o ponto de contato
    assert.ok(Math.abs(angles[3]) < 1e-9);
    assert.ok(Math.abs(angles[0] + RULES.maxBounce) < 1e-9 && Math.abs(angles[1] + RULES.maxBounce) < 1e-9);
    assert.ok(Math.abs(angles[5] - RULES.maxBounce) < 1e-9);
    assert.ok(Math.abs(angles[4] - RULES.maxBounce / 2) < 1e-9);
    for (let i = 1; i < angles.length; i++) {
      assert.ok(angles[i] >= angles[i - 1]);
    }
    // a raquete sempre alcança a bola, mesmo na velocidade máxima
    assert.ok(RULES.paddle.maxSpeed > RULES.ball.speed.max * Math.sin(RULES.maxBounce));
  });

  it('bloco comum quebra num toque; o resistente racha no primeiro e quebra no segundo', () => {
    const g = match();
    const tough = brick(800, 300, 2, 40);
    const far = brick(400, 60);
    freeBall(g, 845, 400, 0, -300, [tough, far]);
    const first = run(g, 0.4);
    assert.ok(first.includes('crack') && !first.includes('hit'));
    assert.equal(g.bricks.length, 2);
    assert.equal(tough.hp, 1);
    assert.equal(g.score, 0);
    assert.ok(g.ball.vy > 0, 'refletiu para baixo');
    freeBall(g, 845, 400, 0, -300, g.bricks);
    const second = run(g, 0.4);
    assert.ok(second.includes('hit'));
    assert.deepEqual(g.bricks, [far]);
    assert.equal(g.score, 40);
    // não há resistentes na fase 1
    assert.ok(match(SCREENS[0], 3).bricks.every((b) => b.maxHp === 1));
  });

  it('não atravessa blocos nem com quadros longos e a bola rápida', () => {
    const g = match();
    const v = RULES.ball.speed.max * g.scale;
    // sem subpassos, saltos de v × 0,05 s pulariam o bloco fino: a bola começa três saltos
    // acima de um ponto de onde o salto seguinte cai do outro lado da faixa de contato
    const thin = brick(800, 300, 1, 10, 90, 6);
    const r = g.ball.radius;
    const jump = v * 0.05;
    assert.ok(jump > 6 + 2 * r);
    freeBall(g, 845, 306 + r + (jump - 2 * r - 6) / 2 + 3 * jump, 0, -v, [thin, brick(400, 60)]);
    const events = run(g, 1, IDLE, mulberry32(7), 0.2); // dt é limitado a 0,05 e dividido em subpassos
    assert.ok(events.includes('hit'));
    assert.ok(g.ball.y > 306 && g.ball.vy > 0, `bola em ${g.ball.y}`);
  });

  it('blocos seguidos sem tocar a raquete dão bônus e um combo a cada quatro', () => {
    const g = match();
    const events: string[] = [];
    for (let i = 0; i < RULES.comboEvery; i++) {
      freeBall(g, 845, 400, 0, -300, [brick(800, 300), brick(400, 60)]);
      events.push(...run(g, 0.3));
    }
    assert.equal(g.chain, RULES.comboEvery);
    assert.ok(events.includes('combo'));
    assert.equal(g.score, 10 * RULES.comboEvery + RULES.comboBonus * (0 + 1 + 2 + 3));
    // tocar a raquete zera a sequência
    freeBall(g, g.paddle.x, g.paddle.y - 30, 0, 300);
    run(g, 0.2);
    assert.equal(g.chain, 0);
  });

  it('a bola caindo pela base custa uma vida e volta presa; sem vidas, fim de jogo', () => {
    const g = match();
    for (let i = 0; i < RULES.lives; i++) {
      g.paddle.x = paddleRange(g)[1];
      freeBall(g, 30, g.height - 20, 0, 400);
      const events = run(g, 0.5);
      if (i < RULES.lives - 1) {
        assert.ok(events.includes('lifeLost'));
        assert.equal(g.lives, RULES.lives - 1 - i);
        assert.ok(g.ball.stuck);
        assert.equal(g.ball.x, g.paddle.x);
        assert.equal(g.phase, 'playing');
      } else {
        assert.ok(events.includes('over') && !events.includes('lifeLost'));
      }
    }
    assert.equal(g.lives, 0);
    assert.equal(g.phase, 'over');
  });

  it('ela é um obstáculo: a bola quica no corpo e na cabeça sem mudar o módulo', () => {
    const g = match();
    const body = g.body;
    // pela lateral, vindo do lado livre
    freeBall(g, body.x - 40, 800, 300, 0.0001);
    const side = run(g, 0.3);
    assert.ok(side.includes('bounceHer'));
    assert.ok(g.ball.vx < 0 && g.ball.x < body.x, 'voltou para o lado livre');
    assert.ok(Math.abs(speedOf(g) - Math.hypot(300, 0.0001)) < 1e-9);
    // na cabeça, inclinada: reflexão normal
    freeBall(g, body.x + 100, body.y - 60, 150, 300);
    run(g, 0.2);
    assert.ok(g.ball.vy < 0 && g.ball.vx > 0 && g.ball.y < body.y);
    assert.ok(Math.abs(speedOf(g) - Math.hypot(150, 300)) < 1e-9);
    // na cabeça, quase vertical: sai inclinada para o lado livre (não fica entre ela e o teto)
    freeBall(g, body.x + 150, body.y - 60, 0, 400);
    run(g, 0.2);
    const a = Math.atan2(g.ball.vx, -g.ball.vy);
    assert.ok(g.ball.vx < 0 && Math.abs(Math.abs(a) - RULES.headBounce) < 1e-9, `ângulo ${a}`);
    assert.ok(Math.abs(speedOf(g) - 400) < 1e-9);
    // a fresta entre ela e a borda da tela faz parte dela: a bola não cai ali
    freeBall(g, g.width - 12, body.y - 60, 0, 400);
    const gap = run(g, 0.3);
    assert.ok(!gap.includes('lifeLost') && g.ball.vy < 0);
    // ela à esquerda: espelhado
    const h = match(SCREENS[1]);
    freeBall(h, h.body.x + h.body.width + 40, 800, -300, 0.0001);
    run(h, 0.3);
    assert.ok(h.ball.vx > 0 && h.ball.x > h.body.x + h.body.width);
  });

  it("bater nela gera 'struck' no máximo a cada RULES.struckCooldown s", () => {
    const g = match();
    const hitHer = () => {
      freeBall(g, g.body.x + 100, g.body.y - 40, 100, 300);
      const events = run(g, 0.3);
      assert.ok(events.includes('bounceHer'));
      return events.filter((e) => e === 'struck').length;
    };
    let struck = 0;
    for (let i = 0; i < 12; i++) {
      struck += hitHer();
    }
    assert.equal(struck, 1, 'doze quiques seguidos, um só struck');
    g.time += RULES.struckCooldown;
    assert.equal(hitHer(), 1, 'passado o intervalo, de novo');
  });

  it('se ela não está encostada na base, a bola que passa por baixo dela e cai é vida perdida', () => {
    const l = arenaLayout(1920, 1050, { x: 1540, y: 300, width: 360, height: 525 });
    const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
    startMatch(g, mulberry32(1));
    freeBall(g, 1700, 950, 0, 400);
    assert.ok(run(g, 0.5).includes('lifeLost'));
  });

  it('fase limpa dá bônus e avança: bola mais rápida, mais fileiras, bola presa, com tetos', () => {
    const g = match();
    const rows1 = new Set(g.bricks.map((b) => b.row)).size;
    freeBall(g, 845, 400, 0, -300, [brick(800, 300)]);
    const events = run(g, 0.5);
    assert.ok(events.includes('hit') && events.includes('levelUp'));
    assert.equal(g.level, 2);
    assert.equal(g.score, 10 + RULES.clearBonus);
    assert.equal(new Set(g.bricks.map((b) => b.row)).size, rows1 + 1);
    assert.equal(g.bricksTotal, g.bricks.length);
    assert.ok(rowsAt(2) > rowsAt(1) && ballSpeedAt(2) > ballSpeedAt(1));
    assert.ok(g.ball.stuck);
    assert.ok(
      g.bricks.some((b) => b.maxHp === 2),
      'resistentes na fase 2',
    );
    assert.equal(rowsAt(50), RULES.bricks.rows.max);
    assert.equal(ballSpeedAt(50), RULES.ball.speed.max);
  });

  it('pausado, tudo congela e P retoma sem perder nada', () => {
    const g = match();
    freeBall(g, 600, 400, 120, -200);
    g.paddle.vx = 300;
    togglePause(g);
    const snapshot = JSON.stringify({ ball: g.ball, paddle: g.paddle, time: g.time, bricks: g.bricks });
    for (let i = 0; i < 60; i++) {
      step(g, { left: true, right: false, launch: true }, DT);
    }
    assert.equal(
      JSON.stringify({ ball: g.ball, paddle: g.paddle, time: g.time, bricks: g.bricks }),
      snapshot,
    );
    togglePause(g);
    run(g, 0.1);
    assert.ok(g.time > 0 && g.ball.x !== 600);
  });

  it('nova partida zera tudo', () => {
    const g = match();
    const total = g.bricks.length;
    Object.assign(g, { score: 900, lives: 1, level: 4, chain: 3, phase: 'over' });
    startMatch(g, mulberry32(9));
    assert.equal(g.phase, 'playing');
    assert.deepEqual([g.score, g.lives, g.level, g.chain, g.bricks.length], [0, RULES.lives, 1, 0, total]);
    assert.ok(g.ball.stuck);
  });

  for (const screen of SCREENS) {
    it(`jogável (${screen.name}): a raquete automática limpa a fase 1 em 1–3,5 min, perdendo no máximo 1 vida`, () => {
      for (const seed of [1, 2, 3, 4]) {
        const g = match(screen, seed);
        const rng = mulberry32(seed * 31);
        const play = bot(mulberry32(seed + 100));
        let cleared = false;
        for (let t = 0; t < 210 && g.phase === 'playing' && !cleared; t += DT) {
          step(g, play(g), DT, rng);
          cleared = g.events.some((e) => e.kind === 'levelUp');
          g.events = [];
          if (!g.ball.stuck) {
            assert.ok(Math.abs(speedOf(g) - ballSpeedAt(g.level) * g.scale) < 1e-6, `módulo ${speedOf(g)}`);
          }
        }
        assert.ok(
          cleared,
          `semente ${seed}: ${g.bricks.length} blocos restando, ${g.lives} vidas, ${g.time.toFixed(0)} s`,
        );
        assert.ok(g.time > 50, `semente ${seed}: fase 1 rápida demais (${g.time.toFixed(0)} s)`);
        assert.ok(g.lives >= RULES.lives - 1, `semente ${seed}: ${g.lives} vidas`);
      }
    });
  }
});

describe('Rebatedor nas telas do portal', () => {
  /** Dedo automático: fica onde a raquete deve receber a bola (mirando um bloco, como o `bot`) e encosta para lançar. */
  function finger(rng: () => number) {
    let target: Brick | null = null;
    let lastVy = 0;
    let down = false;
    return (g: Game): Input => {
      const b = g.ball;
      const p = g.paddle;
      if (b.stuck) {
        // tira e põe o dedo: encostar lança
        down = !down;
        return { left: false, right: false, launch: down };
      }
      if ((lastVy < 0 && b.vy > 0) || !target || !g.bricks.includes(target)) {
        target = g.bricks[Math.floor(rng() * g.bricks.length)] ?? null;
      }
      lastVy = b.vy;
      let aim = 0;
      if (target) {
        const a = Math.atan2(target.x + target.width / 2 - b.x, p.y - (target.y + target.height / 2));
        aim = Math.max(-1, Math.min(1, a / RULES.maxBounce)) * (p.width / 2) * 0.9;
      }
      return { ...steerTo(g, b.x - aim), launch: true };
    };
  }

  it('em toda tela deitada, arrastando o dedo, a fase 1 é limpa perdendo no máximo 1 vida', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      let clears = 0;
      for (const seed of [1, 2, 3, 4]) {
        const l = arenaLayout(s.width, s.height, s.her);
        const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
        startMatch(g, mulberry32(seed));
        const rng = mulberry32(seed * 31);
        const play = finger(mulberry32(seed + 100));
        let cleared = false;
        for (let t = 0; t < 240 && g.phase === 'playing' && !cleared; t += DT) {
          step(g, play(g), DT, rng);
          cleared = g.events.some((e) => e.kind === 'levelUp');
          g.events = [];
        }
        clears += cleared ? 1 : 0;
        assert.ok(g.lives >= RULES.lives - 1, `${s.name}, semente ${seed}: ${g.lives} vidas`);
        assert.ok(
          cleared || g.bricks.length <= 2,
          `${s.name}, semente ${seed}: ${g.bricks.length} blocos restando`,
        );
      }
      // a mira do dedo automático às vezes fica rondando o último bloco (a bola não cai: é só demora)
      assert.ok(clears >= 3, `${s.name}: limpou só ${clears} de 4`);
    }
  });

  it('steerTo leva a raquete até o dedo e para nele, sem passar da faixa livre', () => {
    const g = match();
    const [lo, hi] = paddleRange(g);
    for (const x of [lo + 100, hi - 50, -1000, 1e5]) {
      for (let t = 0; t < 2; t += DT) {
        step(g, { ...steerTo(g, x), launch: false }, DT);
      }
      const want = Math.min(hi, Math.max(lo, x));
      assert.ok(
        Math.abs(g.paddle.x - want) <= 6 * g.scale,
        `raquete em ${g.paddle.x.toFixed(1)}, dedo em ${want}`,
      );
      assert.ok(Math.abs(g.paddle.vx) < 1e-6, 'não parou');
    }
  });
});

describe('Rebatedor pela idade', () => {
  const at = (age?: number) => {
    const l = arenaLayout(1920, 1050, { x: 1540, y: 525, width: 360, height: 525 });
    const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox, ageTuning(age));
    startMatch(g, mulberry32(1));
    return g;
  };
  const launched = (g: Game) => {
    step(g, { left: false, right: false, launch: false }, 0.01);
    for (let t = 0; t < 1 && g.ball.stuck; t += 0.05) {
      step(g, { left: false, right: false, launch: true }, 0.05);
    }
    return Math.hypot(g.ball.vx, g.ball.vy);
  };

  it('aos 6 anos (e mais ainda aos 4) a bola sai mais devagar e a raquete é maior; sem idade ou com 7+, como sempre', () => {
    const base = at();
    assert.equal(ballSpeedAt(1), RULES.ball.speed.start);
    for (const age of [7, 10]) {
      const g = at(age);
      assert.equal(g.paddle.width, base.paddle.width);
      assert.equal(ballSpeedAt(3, g.tuning), ballSpeedAt(3));
    }
    const six = at(6);
    const four = at(4);
    assert.deepEqual(four.tuning, ageTuning(4), 'a partida nova guarda o ajuste');
    assert.ok(six.paddle.width > base.paddle.width && four.paddle.width > six.paddle.width);
    assert.ok(
      ballSpeedAt(1, six.tuning) < ballSpeedAt(1) && ballSpeedAt(1, four.tuning) <= ballSpeedAt(1) * 0.7,
    );
    const v = launched(base);
    const v4 = launched(four);
    assert.ok(v4 < v * 0.7, `bola lançada a ${v4.toFixed(0)} × ${v.toFixed(0)} px/s`);
    // a raquete maior ainda cabe na faixa livre
    const [lo, hi] = paddleRange(four);
    assert.ok(lo <= hi);
  });
});
