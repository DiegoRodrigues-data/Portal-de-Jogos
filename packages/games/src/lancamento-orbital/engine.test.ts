// Testes do motor do Lançamento Orbital. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  airDensity,
  Box,
  createGame,
  Game,
  gustAt,
  Input,
  lateralX,
  levelAt,
  mass,
  RULES,
  Scene,
  screenY,
  separateStage,
  startMatch,
  step,
  togglePause,
} from './engine';

/** As telas do roteiro: ela num canto de baixo, o placar no alto do lado oposto (como `arenaLayout`). */
type Screen = { name: string; width: number; height: number; her: Box; scene: Scene };
function screen(name: string, width: number, height: number, her: Box): Screen {
  const right = her.x + her.width / 2 > width / 2;
  const free = right ? { x: 0, width: her.x } : { x: her.x + her.width, width: width - her.x - her.width };
  const hudBox = { x: right ? 0 : width - 304, y: 0, width: 304, height: 200 };
  return { name, width, height, her, scene: { free, hudBox } };
}
const SCREENS = [
  screen('1920×1050, ela à direita', 1920, 1050, { x: 1540, y: 525, width: 360, height: 525 }),
  screen('1920×1050, ela à esquerda', 1920, 1050, { x: 20, y: 525, width: 360, height: 525 }),
  screen('1440×900, ela à direita', 1440, 900, { x: 1060, y: 375, width: 360, height: 525 }),
];
const MAIN = SCREENS[0];
const W = MAIN.width;
const H = MAIN.height;
const make = (sc: Screen = MAIN) => createGame(sc.width, sc.height, sc.scene);
const laneMid = (sc: Screen) => sc.scene.free.x + sc.scene.free.width / 2;
const IDLE: Input = { left: false, right: false, thrust: false };
const THRUST: Input = { left: false, right: false, thrust: true };
const DT = 1 / 60;

/** Partida já decolando: contagem terminada, sem detritos (a não ser que o teste ponha). */
function flying(seed = 1, level = 1, sc: Screen = MAIN): Game {
  const g = make(sc);
  startMatch(g, seed, level);
  run(g, RULES.countdown + 0.1);
  g.debris = [];
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input = IDLE) {
  const events: string[] = [];
  for (let t = 0; t < seconds && (g.phase === 'playing' || g.phase === 'countdown'); t += DT) {
    step(g, input, DT);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

/** "Gravity turn": inclinação alvo (graus) por altitude — 0 até 500 m, `a` aos 4 km, `b` a `c`·alvo. */
function program(alt: number, target: number, a = 30, b = 80, c = 0.8) {
  const deg =
    alt < 500
      ? 0
      : alt < 4000
        ? (a * (alt - 500)) / 3500
        : alt < target * c
          ? a + ((b - a) * (alt - 4000)) / (target * c - 4000)
          : b + 5;
  return (deg * Math.PI) / 180;
}

/** Detrito que vai cruzar perto do foguete nos próximos `look` s: −1 à direita, +1 à esquerda, 0 nenhum. */
function threat(g: Game, look = 3) {
  const r = g.rocket;
  if (r.vy <= 50) {
    return 0;
  }
  for (const d of g.debris) {
    const dAlt = d.alt - r.alt;
    if (dAlt < -60 || dAlt / r.vy > look) {
      continue;
    }
    const period = g.width + 2 * d.radius;
    const x =
      ((((d.x + d.speed * Math.max(0, dAlt / r.vy) + d.radius) % period) + period) % period) - d.radius;
    if (Math.abs(x - r.x) < d.radius + 45) {
      return x > r.x ? -1 : 1;
    }
  }
  return 0;
}

type Pilot = { tilt: boolean; dodge?: boolean; turn?: [number, number, number] };

/** Piloto automático: propulsor sempre, inclinação programada, separa quando o 1º estágio acaba. */
function autopilot(g: Game, pilot: Pilot, limit = 600) {
  let maxVx = 0;
  for (let t = 0; t < limit && (g.phase === 'playing' || g.phase === 'countdown'); t += DT) {
    const r = g.rocket;
    const want = pilot.tilt ? program(r.alt, g.target.targetAlt, ...(pilot.turn ?? [30, 80, 0.8])) : 0;
    // para desviar de um detrito à direita, solta o propulsor um instante: a câmera alcança e ele volta ao centro
    const thrust = !(pilot.dodge && threat(g) < 0);
    if (g.phase === 'playing' && r.stage === 1 && r.fuel1 <= 0) {
      separateStage(g);
    }
    step(g, { thrust, left: r.angle > want + 0.01, right: r.angle < want - 0.01 }, DT);
    maxVx = Math.max(maxVx, Math.abs(r.vx));
  }
  return { maxVx };
}

describe('Lançamento Orbital', () => {
  it('começa na tela inicial, parado na plataforma', () => {
    const g = make();
    assert.equal(g.phase, 'start');
    for (let i = 0; i < 60; i++) {
      step(g, THRUST, DT);
    }
    assert.deepEqual([g.rocket.alt, g.rocket.vy, g.time], [0, 0, 0]);
  });

  it('contagem 3-2-1 segura o propulsor; o cronômetro só conta depois', () => {
    const g = make();
    startMatch(g, 7);
    assert.equal(g.phase, 'countdown');
    const events = run(g, RULES.countdown - 0.2, THRUST);
    assert.equal(g.phase, 'countdown');
    assert.deepEqual([g.rocket.alt, g.rocket.fuel1, g.time], [0, RULES.stage1.fuel, 0]);
    assert.ok(!events.includes('launch'));
    assert.ok(run(g, 0.4, THRUST).includes('launch'));
    assert.equal(g.phase, 'playing');
    assert.ok(g.time > 0 && g.time < 0.25, `tempo ${g.time}`);
  });

  it('decola com empuxo, queima só o tanque do estágio ativo e fica mais leve', () => {
    const g = flying();
    run(g, 2);
    assert.equal(g.rocket.alt, 0, 'sem propulsor não sai do chão');
    assert.equal(g.phase, 'playing');
    const m0 = mass(g.rocket);
    run(g, 5, THRUST);
    assert.ok(g.rocket.lifted && g.rocket.alt > 30 && g.rocket.vy > 0, `alt ${g.rocket.alt}`);
    assert.ok(Math.abs(g.rocket.fuel1 - (RULES.stage1.fuel - 5 * RULES.stage1.burn)) < 0.05);
    assert.equal(g.rocket.fuel2, RULES.stage2.fuel);
    assert.ok(mass(g.rocket) < m0);
  });

  it('o arrasto cai com a altitude', () => {
    assert.ok(airDensity(0) === 1 && airDensity(4000) < 0.35 && airDensity(20000) < 0.01);
    const slowdown = (alt: number) => {
      const g = flying();
      Object.assign(g.rocket, { alt, vx: 0, vy: 500, lifted: true });
      step(g, IDLE, 0.05);
      return 500 - g.rocket.vy - RULES.gravity * 0.05; // só o que o ar tirou
    };
    assert.ok(slowdown(500) > 10 * slowdown(12000), `${slowdown(500)} × ${slowdown(12000)}`);
    assert.ok(slowdown(30000) < 0.01);
  });

  it('separa o estágio uma vez só: o vazio cai e o 2º estágio passa a queimar', () => {
    const g = flying();
    run(g, 10, THRUST);
    assert.equal(separateStage(g), true);
    assert.equal(g.events.at(-1)?.kind, 'separate');
    assert.equal(separateStage(g), false, 'não separa duas vezes');
    assert.deepEqual([g.rocket.stage, g.rocket.fuel1], [2, 0]);
    assert.ok(g.shell);
    const shellVy = g.shell!.vy;
    run(g, 1, THRUST);
    assert.ok(g.shell!.vy < shellVy - 9, 'o estágio vazio cai');
    assert.ok(g.rocket.fuel2 < RULES.stage2.fuel);
    const paused = flying();
    togglePause(paused);
    assert.equal(separateStage(paused), false, 'pausado não separa');
  });

  it('a turbulência empurra só dentro da camada, e a mesma semente dá o mesmo lançamento', () => {
    const g = flying(3);
    const layer = g.layers[0];
    assert.ok(layer.bottom >= RULES.turbulence.from && layer.top > layer.bottom);
    assert.equal(gustAt(g, layer.bottom - 1), 0);
    assert.notEqual(gustAt(g, (layer.bottom + layer.top) / 2), 0);
    Object.assign(g.rocket, { alt: (layer.bottom + layer.top) / 2, vx: 0, vy: 0, lifted: true });
    step(g, IDLE, 0.05);
    assert.equal(Math.sign(g.rocket.vx), Math.sign(layer.push));
    // camadas sem sobreposição, detritos só no alto
    for (let i = 1; i < g.layers.length; i++) {
      assert.ok(g.layers[i].bottom > g.layers[i - 1].top);
    }
    const a = make();
    const b = make();
    startMatch(a, 42);
    startMatch(b, 42);
    assert.deepEqual([a.layers, a.debris], [b.layers, b.debris]);
    assert.ok(a.debris.every((d) => d.alt >= a.target.targetAlt * RULES.debris.from));
    startMatch(b, 43);
    assert.notDeepEqual(a.layers, b.layers);
  });

  it('detritos derivam e dão a volta pela lateral; bater num deles encerra', () => {
    const g = flying();
    // passa pela borda (por trás dela) e volta pelo outro lado
    g.debris = [{ x: W - 2, alt: 50_000, speed: 40, radius: 9, spin: 0, angle: 0 }];
    run(g, 1);
    assert.ok(g.debris[0].x < 60, `x ${g.debris[0].x}`);
    // um detrito logo acima do nariz
    Object.assign(g.rocket, { alt: 3000, vy: 200, lifted: true });
    g.debris = [
      { x: g.rocket.x, alt: 3000 + 30 / (H / RULES.view.meters), speed: 0, radius: 9, spin: 0, angle: 0 },
    ];
    assert.ok(run(g, 1, THRUST).includes('over'));
    assert.deepEqual([g.overReason, g.rocket.alive], ['debris', false]);
  });

  it('inclinar demais na atmosfera densa faz perder o controle; acima dela, não', () => {
    const g = flying();
    Object.assign(g.rocket, { alt: 2000, vy: 200, lifted: true, angle: RULES.denseAir.angle - 0.02 });
    assert.ok(run(g, 0.5, { ...THRUST, right: true }).includes('over'));
    assert.equal(g.overReason, 'tilt');
    const high = flying();
    Object.assign(high.rocket, { alt: RULES.denseAir.below + 1500, vy: 300, lifted: true, angle: 1.2 });
    run(high, 1, THRUST);
    assert.equal(high.phase, 'playing');
  });

  it('sem combustível caindo é derrota; voltar ao chão também', () => {
    const g = flying();
    Object.assign(g.rocket, { alt: 6000, vy: 50, vx: 100, lifted: true, stage: 2, fuel1: 0, fuel2: 0 });
    assert.ok(run(g, 10, THRUST).includes('over'));
    assert.equal(g.overReason, 'fuel');
    assert.ok(g.rocket.alive);
    // ainda com o 2º estágio cheio, só o 1º vazio: não acabou
    const spare = flying();
    Object.assign(spare.rocket, { alt: 6000, vy: -10, vx: 0, lifted: true, fuel1: 0 });
    run(spare, 0.2);
    assert.equal(spare.phase, 'playing');
    const crash = flying();
    Object.assign(crash.rocket, { alt: 100, vy: -80, lifted: true });
    assert.ok(run(crash, 3).includes('over'));
    assert.equal(crash.overReason, 'ground');
  });

  it('órbita: precisa da altitude e da velocidade horizontal', () => {
    const g = flying();
    const { targetAlt, minVx } = g.target;
    Object.assign(g.rocket, {
      alt: targetAlt + 10,
      vy: 100,
      vx: minVx * 0.8,
      angle: 1.4,
      lifted: true,
      stage: 2,
    });
    step(g, IDLE, DT);
    assert.equal(g.phase, 'playing', 'alto, mas devagar na horizontal');
    Object.assign(g.rocket, { vx: minVx + 5 });
    step(g, IDLE, DT);
    assert.equal(g.phase, 'won');
    assert.equal(g.events.at(-1)?.kind, 'win');
  });

  it('pausa congela tudo (foguete, detritos, cronômetros) e volta para onde estava', () => {
    const g = make();
    startMatch(g, 5);
    run(g, 1);
    togglePause(g);
    assert.equal(g.phase, 'paused');
    const frozen = JSON.stringify([g.rocket, g.debris, g.countdown, g.clock]);
    for (let i = 0; i < 120; i++) {
      step(g, THRUST, DT);
    }
    assert.equal(JSON.stringify([g.rocket, g.debris, g.countdown, g.clock]), frozen);
    togglePause(g);
    assert.equal(g.phase, 'countdown');
    run(g, 3, THRUST);
    togglePause(g);
    const flight = JSON.stringify([g.rocket, g.time]);
    step(g, THRUST, DT);
    assert.equal(JSON.stringify([g.rocket, g.time]), flight);
    togglePause(g);
    assert.equal(g.phase, 'playing');
  });

  it('cada nível sobe o alvo e corta o combustível, até os tetos; reiniciar zera tudo', () => {
    assert.ok(levelAt(2).targetAlt > levelAt(1).targetAlt && levelAt(2).fuelScale < levelAt(1).fuelScale);
    assert.equal(levelAt(99).targetAlt, RULES.level.altitude.max);
    assert.equal(levelAt(99).fuelScale, RULES.level.fuel.min);
    const g = flying(1, 3);
    assert.ok(g.debris.length === 0 && g.rocket.fuel1 < RULES.stage1.fuel);
    run(g, 5, THRUST);
    separateStage(g);
    startMatch(g, 9, 1);
    assert.equal(g.phase, 'countdown');
    assert.deepEqual(
      [g.rocket.alt, g.rocket.stage, g.rocket.fuel1, g.time, g.shell, g.overReason],
      [0, 1, RULES.stage1.fuel, 0, null, null],
    );
  });

  it('a lateral contém o foguete na faixa livre dela, sem mexer na vx', () => {
    for (const sc of SCREENS) {
      const { free } = sc.scene;
      assert.equal(lateralX(0, sc.scene), laneMid(sc), sc.name);
      for (const lag of [1e6, -1e6]) {
        const x = lateralX(lag, sc.scene);
        assert.ok(
          x >= free.x + RULES.lateral.margin - 1e-6 && x <= free.x + free.width - RULES.lateral.margin + 1e-6,
          `${sc.name}: ${x}`,
        );
      }
    }
    const g = flying();
    const mid = laneMid(MAIN);
    assert.equal(g.rocket.x, mid, 'a plataforma fica no meio da faixa livre');
    Object.assign(g.rocket, { alt: 25000, vy: 50, vx: 100, angle: 1.5, lifted: true, stage: 2 });
    run(g, 6, THRUST);
    assert.ok(g.rocket.x > mid + 40, `acelerando para a direita escorrega para a direita: ${g.rocket.x}`);
    assert.ok(g.rocket.vx > 150);
    const pushed = g.rocket.x;
    run(g, 4);
    assert.ok(g.rocket.x < pushed - 40, `soltando o propulsor volta ao centro: ${g.rocket.x}`);
  });

  it('detritos nascem na faixa livre, fora da coluna do placar; o foguete nunca vai para trás dela nem sob o placar', () => {
    for (const sc of SCREENS) {
      const { free, hudBox } = sc.scene;
      for (const seed of [1, 2, 3]) {
        const g = make(sc);
        startMatch(g, seed, 5);
        assert.ok(g.debris.length >= 4, `${sc.name}: ${g.debris.length} detritos`);
        for (const d of g.debris) {
          assert.ok(d.x > free.x && d.x < free.x + free.width, `${sc.name}: detrito atrás dela (x ${d.x})`);
          assert.ok(
            d.x - d.radius > hudBox.x + hudBox.width || d.x + d.radius < hudBox.x,
            `${sc.name}: detrito sob o placar`,
          );
          assert.ok(screenY(g, d.alt) < 0, `${sc.name}: detrito já visível no início`);
        }
        // um voo inteiro, virando para cada lado: sempre na faixa livre e abaixo do placar
        for (const turn of [1, -1]) {
          const f = make(sc);
          startMatch(f, seed, 1);
          f.debris = [];
          let inside = true;
          let underHud = false;
          for (let t = 0; t < 120 && (f.phase === 'countdown' || f.phase === 'playing'); t += DT) {
            const r = f.rocket;
            const want = turn * program(r.alt, f.target.targetAlt);
            if (f.phase === 'playing' && r.stage === 1 && r.fuel1 <= 0) {
              separateStage(f);
            }
            step(f, { thrust: true, left: r.angle > want + 0.01, right: r.angle < want - 0.01 }, DT);
            inside &&= r.x - RULES.rocket.width > free.x && r.x + RULES.rocket.width < free.x + free.width;
            underHud ||= screenY(f, r.alt) - RULES.rocket.stage2Px < hudBox.y + hudBox.height;
          }
          assert.equal(f.phase, 'won', `${sc.name}, virando para ${turn > 0 ? 'a direita' : 'a esquerda'}`);
          assert.ok(inside, `${sc.name}: o foguete saiu da faixa livre`);
          assert.ok(!underHud, `${sc.name}: o foguete passou sob o placar`);
        }
      }
    }
  });

  it('jogabilidade: em todas as telas, o piloto automático chega à órbita do nível 1 com sobra; sem inclinar, nunca', () => {
    for (const sc of SCREENS) {
      const g = flying(1, 1, sc);
      autopilot(g, { tilt: true });
      assert.equal(g.phase, 'won', `${sc.name}: terminou em ${g.phase} (${g.overReason})`);
      assert.ok(g.time > 30 && g.time < 120, `${sc.name}: tempo ${g.time}`);
      const left = g.rocket.fuel2 / RULES.stage2.fuel;
      assert.ok(left > 0.25, `${sc.name}: sobrou ${Math.round(left * 100)}% no 2º estágio`);

      const straight = flying(1, 1, sc);
      const { maxVx } = autopilot(straight, { tilt: false });
      assert.equal(straight.phase, 'over');
      assert.equal(straight.overReason, 'fuel');
      assert.ok(maxVx < straight.target.minVx / 2, `${sc.name}: vx máxima ${maxVx}`);

      // o nível mais difícil (tetos de alvo e combustível) ainda é alcançável
      const hard = flying(1, 99, sc);
      autopilot(hard, { tilt: true, turn: [15, 70, 0.9] });
      assert.equal(hard.phase, 'won', `${sc.name}, nível máximo: ${hard.overReason}`);
    }
  });

  it('jogabilidade: com detritos, quem desvia vence quase sempre, e a tela não muda muito a dificuldade', () => {
    const seeds = 40;
    const rates: number[] = [];
    for (const sc of SCREENS) {
      let plain = 0;
      let dodging = 0;
      for (let seed = 1; seed <= seeds; seed++) {
        const a = make(sc);
        startMatch(a, seed, 1);
        autopilot(a, { tilt: true });
        plain += a.phase === 'won' ? 1 : 0;
        const b = make(sc);
        startMatch(b, seed, 1);
        autopilot(b, { tilt: true, dodge: true });
        dodging += b.phase === 'won' ? 1 : 0;
      }
      assert.ok(dodging >= seeds * 0.85, `${sc.name}: desviando venceu ${dodging}/${seeds}`);
      assert.ok(dodging > plain, `${sc.name}: sem desviar ${plain}, desviando ${dodging}`);
      rates.push(plain / seeds);
    }
    assert.ok(Math.max(...rates) - Math.min(...rates) < 0.25, `sem desviar, por tela: ${rates.join(', ')}`);
  });
});

describe('Lançamento Orbital nas telas do portal', () => {
  it('em toda tela deitada, o foguete fica na faixa livre, acima dos botões de toque, e quem desvia chega à órbita', async () => {
    const { LANDSCAPE_SCREENS, hostLayout } = await import('../shared/screens');
    const { arenaLayout } = await import('../shared/layout');
    const PX: Record<string, [number, number]> = {
      desktop: [1920, 1050],
      notebook: [1366, 768],
      tablet: [1024, 768],
      celular: [844, 390],
    };
    const times: number[] = [];
    for (const s of LANDSCAPE_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const sc: Screen = {
        name: s.name,
        width: l.arena.width,
        height: l.arena.height,
        her: l.her,
        scene: { free: l.free, hudBox: l.hudBox },
      };
      // topo dos botões de toque (cantos de baixo), em px da arena
      const buttonsTop = l.arena.height - (14 + 76 + 10) / hostLayout(...PX[s.name]).scale;
      let won = 0;
      const seeds = 12;
      for (let seed = 1; seed <= seeds; seed++) {
        const g = make(sc);
        startMatch(g, seed, 1);
        // decolado, o foguete fica sempre acima da altura dos botões
        let lowest = 0;
        for (let t = 0; t < 600 && (g.phase === 'playing' || g.phase === 'countdown'); t += DT) {
          const r = g.rocket;
          const want = program(r.alt, g.target.targetAlt);
          const thrust = !(threat(g) < 0);
          if (g.phase === 'playing' && r.stage === 1 && r.fuel1 <= 0) {
            separateStage(g);
          }
          step(g, { thrust, left: r.angle > want + 0.01, right: r.angle < want - 0.01 }, DT);
          if (r.alt > 1000) {
            lowest = Math.max(lowest, screenY(g, r.alt));
          }
        }
        assert.ok(
          lowest < buttonsTop,
          `${s.name}: foguete na altura dos botões (${lowest.toFixed(0)} ≥ ${buttonsTop.toFixed(0)})`,
        );
        if (g.phase === 'won') {
          won++;
          times.push(g.time);
        }
      }
      assert.ok(won >= seeds * 0.8, `${s.name}: venceu ${won}/${seeds}`);
    }
    assert.ok(times.every((t) => t > 30 && t < 120));
  });
});
