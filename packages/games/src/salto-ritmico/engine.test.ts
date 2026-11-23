// Testes do motor do Salto Rítmico. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  aboveButtons,
  createGame,
  FULL_JUMP,
  Game,
  Input,
  jumpReach,
  maxBlockWidth,
  meters,
  minGap,
  Obstacle,
  RULES,
  runnerHeight,
  spawnObstacle,
  speedAt,
  startMatch,
  step,
  TAP_JUMP,
  timeAbove,
  toArenaX,
  toArenaY,
  togglePause,
  TOUCH_CORNERS,
} from './engine';
import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';

// as três telas do roteiro: 1920×1050 com ela à direita e à esquerda, e 1440×900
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
];
type Screen = (typeof SCREENS)[number];

function arena(screen: Screen) {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  return { ...l, body: herBody(l.her) };
}

function newGame(screen: Screen = SCREENS[0]): Game {
  const l = arena(screen);
  return createGame(l.arena.width, l.arena.height, l.body, l.hudBox);
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Caixa (px da arena) de algo da pista: x0..x1 em u, y de topo e base em u. */
function arenaBox(g: Game, x0: number, x1: number, top: number, bottom: number): Box {
  const a = toArenaX(g, x0);
  const b = toArenaX(g, x1);
  return {
    x: Math.min(a, b),
    y: toArenaY(g, top),
    width: Math.abs(b - a),
    height: toArenaY(g, bottom) - toArenaY(g, top),
  };
}

function obstacleBox(g: Game, o: Obstacle): Box {
  const bottom = o.kind === 'air' ? GROUND - RULES.air.clearance : GROUND;
  return arenaBox(g, o.x, o.x + o.width, bottom - o.height, bottom);
}
const IDLE: Input = { jump: false, crouch: false };
const GROUND = RULES.groundY;
const FRONT = RULES.runnerX + RULES.runner.width;

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Partida começada e sem obstáculos (o próximo nasceria longe). */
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
  return { kind, x, width, height, passed: false, closest: Infinity };
}

/** Altura máxima (acima do chão) de um pulo: `holdFrames` quadros segurando o botão. */
function jumpApex(holdFrames: number) {
  const g = match();
  let top: number = GROUND;
  for (let i = 0; i < 90; i++) {
    step(g, { jump: i < holdFrames, crouch: false }, 1 / 60);
    top = Math.min(top, g.runner.y);
  }
  assert.equal(g.runner.onGround, true, 'não voltou ao chão');
  return GROUND - top;
}

// Jogador automático: olha o primeiro obstáculo que ainda não passou. Bloco: pula
// (segurando) quando faltam 0,12 s para encostar; buraco: pula na beira; aéreo:
// agacha quando faltam 0,35 s e segue agachado até passar.
function autopilot(g: Game): Input {
  for (const o of g.obstacles) {
    if (o.x + o.width < RULES.runnerX) {
      continue;
    }
    const ahead = o.x - FRONT;
    if (o.kind === 'air') {
      return { jump: false, crouch: ahead < g.speed * 0.35 };
    }
    if (o.kind === 'block') {
      return { jump: ahead < g.speed * 0.12, crouch: false };
    }
    return { jump: ahead < g.speed * 0.05, crouch: false };
  }
  return IDLE;
}

describe('Salto Rítmico', () => {
  it('começa na tela inicial, parado e sem obstáculos', () => {
    const g = newGame();
    assert.equal(g.phase, 'start');
    run(g, 1, { jump: true, crouch: false });
    for (let i = 0; i < 60; i++) {
      step(g, { jump: true, crouch: false }, 1 / 60);
    }
    assert.deepEqual([g.distance, g.obstacles.length, g.runner.y], [0, 0, GROUND]);
    // a primeira partida só gera obstáculos à direita do campo, com folga de tempo
    startMatch(g);
    while (g.obstacles.length === 0) {
      step(g, IDLE, 1 / 60, seeded(2));
    }
    assert.ok(g.obstacles[0].x > g.width, 'nasceu fora de trás dela');
    assert.ok(g.time + (g.obstacles[0].x - FRONT) / g.speed > 2.5, 'primeiro obstáculo cedo demais');
  });

  it('pulo variável: segurar sobe mais, soltar cedo corta a subida', () => {
    const tap = jumpApex(1);
    const half = jumpApex(6);
    const full = jumpApex(30);
    assert.ok(tap > 40 && tap < 70, `toque ${tap}`);
    assert.ok(half > tap + 20 && full > half + 20, `toque ${tap}, meio ${half}, cheio ${full}`);
    // segurar além de maxHold não sobe mais
    assert.ok(Math.abs(jumpApex(60) - full) < 1, 'segurar mais que maxHold mudou o pulo');
    // os perfis usados no espaçamento batem com o motor (o de toque é o pior caso: solto antes do 1º quadro)
    assert.ok(
      Math.abs(full - FULL_JUMP.apex) < 6 && tap >= TAP_JUMP.apex - 1 && tap < TAP_JUMP.apex + 10,
      'perfil simulado não bate com o motor',
    );
  });

  it('tolerância de pulo (coyote): na beira do buraco ainda dá para pular por 0,1 s', () => {
    const lost = (g: Game) => {
      g.obstacles = [obstacle('pit', RULES.runnerX + 2, 100)];
      while (g.runner.onGround) {
        step(g, IDLE, 1 / 60);
      }
    };
    const late = match();
    lost(late);
    run(late, 0.05);
    const events = run(late, 1.5, (g) => ({ jump: g.time < 0.15, crouch: false }));
    assert.ok(late.jumps === 1 && !events.includes('over'), 'o pulo dentro da tolerância falhou');
    assert.equal(late.runner.onGround, true);

    const tooLate = match();
    lost(tooLate);
    const fell = run(tooLate, RULES.coyoteTime + 0.02);
    const end = run(tooLate, 1, { jump: true, crouch: false });
    assert.equal(tooLate.jumps, 0);
    assert.ok([...fell, ...end].includes('over'));
    assert.equal(tooLate.overReason, 'pit');
  });

  it('buffer de pulo: apertar logo antes de tocar o chão pula ao tocar', () => {
    const falling = (h: number) => {
      const g = match();
      Object.assign(g.runner, { onGround: false, y: GROUND - h, vy: 0, coyote: 0 });
      step(g, { jump: true, crouch: false }, 1 / 60); // toque rápido, ainda no ar
      run(g, 0.6);
      return g;
    };
    // cai ~0,08 s: o pedido espera e sai na hora do pouso
    const soon = falling(0.5 * RULES.gravity * 0.08 ** 2);
    assert.equal(soon.jumps, 1);
    // cai ~0,3 s: cedo demais, o pedido vence e ela só pousa
    const early = falling(0.5 * RULES.gravity * 0.3 ** 2);
    assert.equal(early.jumps, 0);
    assert.equal(early.runner.onGround, true);
    // e no ar, sem chão nem coyote, o aperto não faz pulo duplo
    const air = match();
    run(air, 0.1, { jump: true, crouch: false });
    run(air, 0.05);
    run(air, 0.05, { jump: true, crouch: false });
    assert.equal(air.jumps, 1);
  });

  it('agachar reduz a caixa e passa por baixo do aéreo; de pé, bate', () => {
    const g = match();
    g.obstacles = [obstacle('air', FRONT + 20, 60, 30)];
    const crouched = run(g, 1.2, { jump: false, crouch: true });
    assert.equal(runnerHeight(g.runner), RULES.runner.crouchHeight);
    assert.ok(
      RULES.runner.crouchHeight - RULES.hitInset < RULES.air.clearance &&
        RULES.runner.height - RULES.hitInset > RULES.air.clearance,
    );
    assert.ok(!crouched.includes('over'));
    assert.equal(g.cleared, 1);
    run(g, 0.1);
    assert.equal(runnerHeight(g.runner), RULES.runner.height);

    const standing = match();
    standing.obstacles = [obstacle('air', FRONT + 20, 60, 30)];
    assert.ok(run(standing, 1.2).includes('over'));
    assert.equal(standing.overReason, 'air');

    // no ar, agachar desce mais rápido
    const airTime = (crouch: boolean) => {
      const a = match();
      run(a, 0.25, { jump: true, crouch: false });
      let t = 0;
      while (!a.runner.onGround && t < 2) {
        step(a, { jump: false, crouch }, 1 / 60);
        t += 1 / 60;
      }
      return t;
    };
    assert.ok(airTime(true) < airTime(false) * 0.8);
  });

  it('o espaço entre obstáculos nunca é menor que o alcance do pulo, e todo obstáculo é transponível', () => {
    for (let level = 1; level <= RULES.speed.maxLevel; level++) {
      const g = match();
      g.level = level;
      g.speed = speedAt(level);
      g.spawned = RULES.easyStart;
      g.spawnAt = 0;
      const rng = seeded(level * 31);
      for (let i = 0; i < 300; i++) {
        spawnObstacle(g, rng);
      }
      const v = g.speed;
      // a velocidade pode subir até o próximo degrau enquanto o obstáculo atravessa o campo
      const arrival = speedAt(level + 1);
      const kinds = new Set<string>();
      for (let i = 0; i < g.obstacles.length; i++) {
        const o = g.obstacles[i];
        kinds.add(o.kind);
        if (i > 0) {
          const p = g.obstacles[i - 1];
          const gap = o.x - (p.x + p.width);
          assert.ok(
            gap >= minGap(arrival) && minGap(arrival) > jumpReach(arrival),
            `nível ${level}: espaço ${gap}`,
          );
        }
        if (o.kind === 'block') {
          assert.ok(o.width <= maxBlockWidth(v, o.height), `nível ${level}: bloco largo demais`);
          assert.ok(
            o.width + RULES.runner.width + RULES.clearMargin <= v * timeAbove(o.height) + 1,
            `nível ${level}: bloco intransponível`,
          );
        } else if (o.kind === 'pit') {
          assert.ok(
            o.width > RULES.runner.width && o.width + RULES.clearMargin <= v * TAP_JUMP.airTime + 1,
            `nível ${level}: buraco`,
          );
        }
      }
      if (level >= RULES.pit.fromLevel) {
        assert.deepEqual([...kinds].sort(), ['air', 'block', 'pit']);
      }
    }
  });

  it('a velocidade sobe um degrau a cada trecho, avisa e para no teto', () => {
    const g = match();
    g.distance = RULES.metersPerLevel * RULES.unitsPerMeter - 1;
    const events = run(g, 0.1);
    assert.ok(events.includes('levelUp'));
    assert.equal(g.level, 2);
    assert.ok(g.notice !== null);
    run(g, 3);
    assert.equal(g.speed, speedAt(2));
    g.distance = 1e6;
    const more = run(g, 15);
    assert.equal(more.filter((e) => e === 'levelUp').length, 1);
    assert.equal(g.level, RULES.speed.maxLevel);
    assert.equal(g.speed, speedAt(RULES.speed.maxLevel));
    assert.equal(speedAt(99), speedAt(RULES.speed.maxLevel));
  });

  it('a distância é em metros inteiros, com um marco a cada 100 m', () => {
    const g = match();
    const events = run(g, 10);
    const m = meters(g);
    assert.ok(Number.isInteger(m) && m > 100 && m < 200, `${m} m`);
    assert.equal(m, Math.floor(g.distance / RULES.unitsPerMeter));
    assert.deepEqual(
      events.filter((e) => e === 'milestone'),
      ['milestone'],
    );
  });

  it('bater num bloco encerra a partida na hora', () => {
    const g = match();
    g.obstacles = [obstacle('block', FRONT + 30, 40, 50)];
    const events = run(g, 1);
    assert.ok(events.includes('over'));
    assert.equal(g.phase, 'over');
    assert.equal(g.overReason, 'block');
    assert.equal(g.runner.alive, false);
    const d = g.distance;
    run(g, 1);
    assert.equal(g.distance, d);
  });

  it('pausado, tudo congela (corredor, obstáculos e distância) e P retoma sem perder nada', () => {
    const g = match();
    g.spawnAt = 900;
    run(g, 0.5, { jump: true, crouch: false });
    togglePause(g);
    const snapshot = JSON.stringify({ r: g.runner, o: g.obstacles, d: g.distance, t: g.time, s: g.speed });
    for (let i = 0; i < 120; i++) {
      step(g, { jump: i % 2 === 0, crouch: true }, 1 / 60);
    }
    assert.equal(
      JSON.stringify({ r: g.runner, o: g.obstacles, d: g.distance, t: g.time, s: g.speed }),
      snapshot,
    );
    togglePause(g);
    run(g, 0.2);
    assert.ok(g.time > 0.5);
  });

  it('nova partida zera tudo', () => {
    const g = match();
    run(g, 3);
    g.cleared = 9;
    g.level = 5;
    g.phase = 'over';
    g.runner.alive = false;
    startMatch(g);
    assert.equal(g.phase, 'playing');
    assert.deepEqual(
      [g.distance, g.cleared, g.level, g.speed, g.obstacles.length, g.runner.alive, g.runner.y],
      [0, 0, 1, RULES.speed.start, 0, true, GROUND],
    );
  });

  it('a pista cabe em qualquer tela: ela na ponta, o corredor na outra, o pulo abaixo do placar', () => {
    for (const screen of SCREENS) {
      const l = arena(screen);
      const g = newGame(screen);
      const t = g.track;
      assert.equal(t.herRight, screen.her.x > screen.width / 2, screen.name);
      // entre a saída dos obstáculos (o corpo dela) e a frente do corredor cabem pelo menos minVisible u
      assert.ok(g.width - FRONT >= RULES.minVisible - 1e-6, `${screen.name}: pista de ${g.width - FRONT} u`);
      assert.ok(
        Math.abs(toArenaX(g, g.width) - (t.herRight ? l.body.x : l.body.x + l.body.width)) < 1e-6,
        `${screen.name}: saída fora da borda dela`,
      );
      // o chão fica um pouco acima da base dela, dentro da tela
      assert.ok(
        t.groundPx < l.her.y + l.her.height && t.groundPx > l.her.y + l.her.height * 0.8,
        `${screen.name}: chão em ${t.groundPx}`,
      );
      // o corredor (no topo do pulo mais alto) não fica atrás dela nem sob o placar, e corre na direção dela
      const top = GROUND - FULL_JUMP.apex - RULES.runner.height;
      const runner = arenaBox(g, RULES.runnerX, FRONT, top, GROUND);
      assert.ok(
        !overlaps(runner, l.her) && !overlaps(runner, l.hudBox),
        `${screen.name}: corredor escondido`,
      );
      assert.ok(runner.x >= 0 && runner.x + runner.width <= l.arena.width);
      assert.equal(Math.sign(toArenaX(g, FRONT) - toArenaX(g, RULES.runnerX)), t.herRight ? 1 : -1);
    }
  });

  it('os obstáculos saem de trás dela e correm até o corredor, nunca sob o placar', () => {
    for (const screen of SCREENS) {
      const l = arena(screen);
      const g = newGame(screen);
      startMatch(g);
      const rng = seeded(4);
      let spawned = 0;
      const lastX = new Map<Obstacle, number>();
      for (let t = 0; t < 60 && g.phase === 'playing'; t += 1 / 60) {
        step(g, autopilot(g), 1 / 60, rng);
        for (const o of g.obstacles) {
          const box = obstacleBox(g, o);
          assert.ok(!overlaps(box, l.hudBox), `${screen.name}: obstáculo sob o placar`);
          const x = toArenaX(g, o.x);
          const prev = lastX.get(o);
          if (prev === undefined) {
            // recém-nascido: a borda da frente ainda está atrás dela (a caixa inteira esconde)
            spawned += 1;
            assert.ok(o.x >= g.width - g.speed / 60 - 1e-6, `${screen.name}: nasceu no meio da pista`);
            assert.ok(x >= l.her.x && x <= l.her.x + l.her.width, `${screen.name}: nasceu à vista`);
          } else {
            assert.ok(
              (x - prev) * (g.track.herRight ? 1 : -1) < 0,
              `${screen.name}: obstáculo andando para o lado errado`,
            );
          }
          lastX.set(o, x);
        }
      }
      assert.ok(spawned >= 20, `${screen.name}: só ${spawned} obstáculos`);
    }
  });

  it('jogabilidade: um jogador automático simples passa da velocidade máxima nas três telas', () => {
    for (const screen of SCREENS) {
      const l = arena(screen);
      for (const seed of [1, 2, 3, 4, 5]) {
        const g = newGame(screen);
        startMatch(g);
        const rng = seeded(seed);
        const seen = new Set<string>();
        for (let t = 0; t < 240 && g.phase === 'playing' && meters(g) < 1600; t += 1 / 60) {
          step(g, autopilot(g), 1 / 60, rng);
          g.events = [];
          assert.ok(g.obstacles.length <= RULES.maxObstacles);
          const r = g.runner;
          assert.ok(
            !overlaps(arenaBox(g, RULES.runnerX, FRONT, r.y - runnerHeight(r), r.y), l.hudBox),
            'corredor sob o placar',
          );
          for (let i = 0; i < g.obstacles.length; i++) {
            const o = g.obstacles[i];
            seen.add(o.kind);
            assert.ok(o.x + o.width >= -20 - g.speed / 60, 'obstáculo esquecido fora da tela');
            if (i > 0) {
              const p = g.obstacles[i - 1];
              assert.ok(
                o.x - (p.x + p.width) >= minGap(g.speed) - 1e-6,
                'espaço menor que o alcance na velocidade atual',
              );
            }
          }
        }
        assert.ok(
          meters(g) >= 1600,
          `${screen.name}, semente ${seed}: parou em ${meters(g)} m (${g.overReason})`,
        );
        assert.equal(g.level, RULES.speed.maxLevel);
        assert.deepEqual([...seen].sort(), ['air', 'block', 'pit']);
      }
    }
  });
});

describe('Salto Rítmico nas telas do portal', () => {
  it('em toda tela deitada (com e sem os botões de toque), a pista cabe e o jogador automático passa da velocidade máxima', async () => {
    const { LANDSCAPE_SCREENS, touchZones } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      const l = arena(s);
      // botões do tamanho máximo com a área reduzida do celular deitado (o pior caso)
      const lift = touchZones(s.width, s.height, 390 / 640, TOUCH_CORNERS).strip;
      for (const body of [l.body, aboveButtons(l.body, lift)]) {
        const touch = body !== l.body;
        const where = `${s.name}${touch ? ' com botões' : ''}`;
        const g = createGame(l.arena.width, l.arena.height, body, l.hudBox);
        assert.ok(g.width - FRONT >= RULES.minVisible - 1e-6, `${where}: pista de ${g.width - FRONT} u`);
        const top = GROUND - FULL_JUMP.apex - RULES.runner.height;
        const runner = arenaBox(g, RULES.runnerX, FRONT, top, GROUND);
        assert.ok(!overlaps(runner, l.hudBox) && runner.y >= 0, `${where}: corredor sob o placar`);
        if (touch) {
          // o corredor fica acima da faixa dos botões
          assert.ok(g.track.groundPx <= l.arena.height - lift, `${where}: chão em ${g.track.groundPx}`);
        }
        for (const seed of [1, 2, 3]) {
          const m = createGame(l.arena.width, l.arena.height, body, l.hudBox);
          startMatch(m);
          const rng = seeded(seed);
          for (let t = 0; t < 240 && m.phase === 'playing' && meters(m) < 1600; t += 1 / 60) {
            step(m, autopilot(m), 1 / 60, rng);
            m.events = [];
          }
          assert.ok(
            meters(m) >= 1600,
            `${where}, semente ${seed}: parou em ${meters(m)} m (${m.overReason})`,
          );
        }
      }
    }
  });
});

describe('Salto Rítmico pela idade', () => {
  it('aos 4 anos a pista corre mais devagar e o espaço conta uma reação mais lenta; o pulo é o mesmo; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(speedAt(1), RULES.speed.start);
    assert.equal(speedAt(3, ageTuning(7)), speedAt(3));
    assert.ok(Math.abs(speedAt(1, four) - RULES.speed.start * 0.65) < 1e-9);
    assert.ok(speedAt(RULES.speed.maxLevel, four) < speedAt(RULES.speed.maxLevel));
    assert.ok(speedAt(1, ageTuning(6)) > speedAt(1, four) && speedAt(1, ageTuning(6)) < speedAt(1));
    // o espaço mínimo (em segundos de corrida) cresce com a reação mais lenta
    const v = speedAt(1, four);
    assert.ok(minGap(v, four) / v > minGap(v) / v);
    const l = arena(SCREENS[0]);
    const adult = createGame(l.arena.width, l.arena.height, l.body, l.hudBox);
    const kid = createGame(l.arena.width, l.arena.height, l.body, l.hudBox, four);
    for (const g of [adult, kid]) {
      startMatch(g);
      const rng = seeded(1);
      for (let t = 0; t < 10 && g.phase === 'playing'; t += 1 / 60) {
        step(g, autopilot(g), 1 / 60, rng);
        g.events = [];
      }
    }
    assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
    assert.equal(adult.phase, 'playing');
    assert.equal(kid.phase, 'playing');
    assert.ok(
      kid.distance < adult.distance * 0.75,
      `aos 4 anos andou ${kid.distance} u; sem idade, ${adult.distance} u`,
    );
  });
});
