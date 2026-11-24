// Testes do motor da Pipa no Vento.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, touchZones } from '../shared/screens';
import {
  capLevel,
  changeFor,
  createGame,
  EngineEvent,
  flowerRadius,
  flowerSpotOk,
  Game,
  Input,
  pullOf,
  resizeGame,
  RULES,
  setTarget,
  startMatch,
  step,
  togglePause,
  warnFor,
  windFor,
} from './engine';

const DT = 1 / 60;
const IDLE: Input = { up: false, down: false, left: false, right: false };

/** Telas do portal em pixels da tela (a escala sai de hostLayout, como no GameHost). */
const RAW: [string, number, number][] = [
  ['desktop', 1920, 1050],
  ['notebook', 1366, 768],
  ['tablet', 1024, 768],
  ['celular', 844, 390],
];

function setup(w: number, h: number) {
  const host = hostLayout(w, h);
  const l = arenaLayout(host.width, host.height, host.mascot);
  const bar = touchZones(host.width, host.height, host.scale, { at: { x: l.arena.x, y: 0 } }).bar;
  return { width: l.arena.width, height: l.arena.height, her: herBody(l.her), hud: l.hudBox, bar };
}

function newGame(raw = RAW[1], tuning?: AgeTuning, seed = 1): Game {
  const s = setup(raw[1], raw[2]);
  const g = createGame(s.width, s.height, s.her, s.hud, s.bar, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Sem mudanças de vento nem flores: para montar a cena à mão. */
function calm(g: Game, wind = { x: 0, y: 0 }) {
  g.wind = { ...wind };
  g.windTo = { ...wind };
  g.rampLeft = 0;
  g.changeAt = g.warnAt = 1e9;
  g.next = null;
  g.flowerIn = 1e9;
  g.flowers = [];
}

function run(g: Game, seconds: number, rng = mulberry32(5), each?: (g: Game) => void): EngineEvent[] {
  const seen: EngineEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    each?.(g);
    step(g, IDLE, DT, rng);
    seen.push(...g.events);
    g.events.length = 0;
  }
  return seen;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const inBox = (p: { x: number; y: number }, b: Box) =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/**
 * Piloto que antecipa: escolhe um ponto seguro (a flor mais perto, dentro de uma margem; senão
 * o meio do céu), puxa contra o vento que sopra e, quando a seta avisa, vai trocando para o
 * vento que vem; corrige pelo lugar onde a pipa vai estar daqui a pouco.
 */
function smart(g: Game, lead = 1) {
  const m = 160;
  let d = { ...g.spawn };
  let best = Infinity;
  for (const f of g.flowers) {
    const dist = Math.hypot(f.x - g.kite.x, f.y - g.kite.y);
    if (dist < best) {
      best = dist;
      d = { x: f.x, y: f.y };
    }
  }
  const right = g.herRight ? g.her.x : g.width;
  const left = g.herRight ? 0 : g.her.x + g.her.width;
  d.x = Math.max(left + m, Math.min(right - m, d.x));
  d.y = Math.max(m, Math.min(g.dangerY - m, d.y));
  let w = g.wind;
  if (g.next && g.changeAt - g.time < lead) {
    const f = 1 - (g.changeAt - g.time) / lead;
    w = { x: g.wind.x + (g.next.x - g.wind.x) * f, y: g.wind.y + (g.next.y - g.wind.y) * f };
  }
  const s = RULES.stiffness;
  const px = g.kite.x + g.vel.x * 0.8;
  const py = g.kite.y + g.vel.y * 0.8;
  setTarget(g, d.x - w.x / s + (d.x - px) * 0.5, d.y - (w.y + RULES.gravity * g.unit) / s + (d.y - py) * 0.5);
}

function play(g: Game, seconds: number, seed: number, pilot: ((g: Game) => void) | null) {
  const rng = mulberry32(seed);
  let firstFall = -1;
  const seen = new Set<string>();
  for (let t = 0; t < seconds && g.phase === 'playing'; t += DT) {
    pilot?.(g);
    step(g, IDLE, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
    if (firstFall < 0 && g.falls > 0) {
      firstFall = g.time;
    }
  }
  return { score: g.score, falls: g.falls, flowers: g.flowersCaught, firstFall, seen };
}

describe('Pipa no Vento', () => {
  it('começa com a pipa no céu, a linha saindo da mão do Guará e três corações', () => {
    const g = newGame();
    assert.equal(g.phase, 'playing');
    assert.equal(g.lives, RULES.lives);
    assert.ok(inBox(g.hand, g.her), 'a mão está no corpo dele');
    assert.deepEqual(g.kite, g.spawn);
    assert.deepEqual(g.target, g.spawn);
    assert.ok(g.spawn.y < g.dangerY - 100 && g.spawn.x < g.her.x);
    assert.ok(Math.hypot(g.spawn.x - g.hand.x, g.spawn.y - g.hand.y) < g.line);
    assert.ok(g.guard > 0, 'começa protegida');
  });

  it('o vento empurra a pipa para o lado dele', () => {
    const g = newGame();
    calm(g, { x: 300 * g.unit, y: 0 });
    const x = g.kite.x;
    run(g, 0.5, undefined, (gg) => {
      gg.target = { ...gg.kite }; // sem puxar
      gg.guard = 1e9;
    });
    assert.ok(g.kite.x > x + 10, `andou ${g.kite.x - x}`);
  });

  it('sem vento e sem puxar, a pipa desce', () => {
    const g = newGame();
    calm(g);
    const y = g.kite.y;
    run(g, 0.5, undefined, (gg) => {
      gg.target = { ...gg.kite };
      gg.guard = 1e9;
    });
    assert.ok(g.kite.y > y + 5);
  });

  it('a puxada é limitada, mas vence o vento mais forte e leva a pipa até o alvo', () => {
    const g = newGame();
    setTarget(g, 0, 0);
    const p = pullOf(g);
    assert.ok(Math.hypot(p.x, p.y) <= RULES.maxPull * g.unit + 1e-9);
    // mais forte que vento máximo + gravidade
    assert.ok(RULES.maxPull > RULES.windCap + RULES.gravity);
    // contra o vento máximo, com o alvo do lado de onde ele vem, a pipa para no ponto
    const wind = { x: -RULES.windCap * g.unit, y: 0 };
    calm(g, wind);
    const goal = { x: g.spawn.x - 100, y: g.spawn.y };
    run(g, 12, undefined, (gg) => {
      gg.guard = 1e9;
      setTarget(gg, goal.x - wind.x / RULES.stiffness, goal.y - (RULES.gravity * gg.unit) / RULES.stiffness);
    });
    assert.ok(Math.hypot(g.kite.x - goal.x, g.kite.y - goal.y) < 15, `parou a ${g.kite.x - goal.x}`);
  });

  it('a linha não estica além do comprimento', () => {
    const g = newGame();
    calm(g, { x: -RULES.windCap * g.unit, y: -100 });
    let worst = 0;
    run(g, 10, undefined, (gg) => {
      gg.guard = 1e9;
      setTarget(gg, 0, 0);
      worst = Math.max(worst, Math.hypot(gg.kite.x - gg.hand.x, gg.kite.y - gg.hand.y) - gg.line);
    });
    assert.ok(worst <= 1e-6, `passou ${worst}`);
  });

  it('as setas levam o alvo, sem sair da tela', () => {
    const g = newGame();
    calm(g);
    const x = g.target.x;
    step(g, { ...IDLE, left: true }, 0.5);
    assert.ok(Math.abs(g.target.x - (x - RULES.targetSpeed * RULES.maxDt)) < 1e-6);
    for (let i = 0; i < 200; i++) {
      step(g, { ...IDLE, left: true, up: true }, DT);
    }
    assert.ok(g.target.x === 0 && g.target.y === 0);
  });

  it('toda mudança de vento é avisada antes, com o vento que vem', () => {
    const g = newGame();
    let warned: EngineEvent | null = null;
    let warnTime = 0;
    let gusts = 0;
    const h = g;
    const rng = mulberry32(9);
    for (let t = 0; t < 120; t += DT) {
      h.guard = 1e9;
      step(h, IDLE, DT, rng);
      for (const e of h.events) {
        if (e.kind === 'warn') {
          assert.equal(warned, null, 'dois avisos seguidos');
          warned = e;
          warnTime = h.time;
          assert.ok(Math.abs(e.in - warnFor()) < 2 * DT);
        }
        if (e.kind === 'gust') {
          assert.ok(warned && warned.kind === 'warn', 'mudou sem aviso');
          assert.deepEqual(e.wind, warned.wind);
          assert.ok(h.time - warnTime >= warnFor() - 2 * DT);
          warned = null;
          gusts++;
        }
      }
      h.events.length = 0;
    }
    assert.ok(gusts >= 15, `${gusts} mudanças`);
  });

  it('o vento novo nunca passa da força do nível', () => {
    const g = newGame();
    for (let level = 1; level <= capLevel() + 2; level++) {
      g.level = level;
      const rng = mulberry32(level);
      for (let i = 0; i < 50; i++) {
        g.next = null;
        g.warnAt = g.time;
        g.changeAt = 1e9;
        step(g, IDLE, 0, rng);
        g.events.length = 0;
        const w = g.next!;
        assert.ok(Math.hypot(w.x, w.y) <= windFor(level) * g.unit + 1e-6);
        assert.ok(Math.hypot(w.x, w.y) >= windFor(level) * g.unit * RULES.windMinShare - 1e-6);
      }
    }
  });

  it('encostar no chão derruba a pipa: perde um coração, ela volta perto da mão dele e fica protegida', () => {
    const g = newGame();
    calm(g);
    g.guard = 0;
    g.kite = { x: g.spawn.x, y: g.dangerY - RULES.kiteRadius - 1 };
    g.vel = { x: 0, y: 200 };
    g.target = { x: g.spawn.x, y: g.height };
    const ev = run(g, 0.2);
    assert.ok(ev.some((e) => e.kind === 'fall' && e.reason === 'ground'));
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(g.falling > 0);
    const after = run(g, RULES.fallTime);
    assert.ok(after.some((e) => e.kind === 'respawn'));
    assert.deepEqual(g.target, g.spawn);
    assert.ok(g.guard > 0);
    // protegida: empurrar para o chão não derruba
    g.target = { x: g.spawn.x, y: g.height };
    const guarded = run(g, RULES.guardTime * 0.9);
    assert.ok(!guarded.some((e) => e.kind === 'fall'));
    assert.ok(g.kite.y + RULES.kiteRadius <= g.dangerY + 1e-6);
  });

  it('sair pela borda ou bater no Guará também derruba', () => {
    const g = newGame();
    calm(g);
    g.guard = 0;
    g.kite = { x: RULES.kiteRadius - 1, y: g.spawn.y };
    g.target = { ...g.kite };
    assert.ok(run(g, DT).some((e) => e.kind === 'fall' && e.reason === 'edge'));
    const h = newGame();
    calm(h);
    h.guard = 0;
    h.kite = { x: h.her.x + h.her.width / 2, y: h.her.y + 20 };
    h.target = { ...h.kite };
    assert.ok(run(h, DT).some((e) => e.kind === 'fall' && e.reason === 'her'));
  });

  it('sem corações, fim de jogo', () => {
    const g = newGame();
    calm(g);
    for (let i = 0; i < RULES.lives; i++) {
      g.guard = 0;
      g.falling = 0;
      g.kite = { x: g.spawn.x, y: g.dangerY };
      run(g, DT);
    }
    assert.equal(g.phase, 'over');
    assert.equal(g.lives, 0);
    const score = g.score;
    run(g, 2);
    assert.equal(g.score, score, 'parado depois do fim');
  });

  it('pegar uma flor soma pontos; o tempo no ar soma um ponto por segundo', () => {
    const g = newGame();
    calm(g);
    g.flowers.push({ id: 99, x: g.kite.x + 5, y: g.kite.y, r: flowerRadius(), ttl: 5, born: 0 });
    const ev = run(g, DT, undefined, (gg) => {
      gg.guard = 1e9;
    });
    assert.ok(ev.some((e) => e.kind === 'flower'));
    assert.equal(g.flowersCaught, 1);
    assert.equal(g.score, RULES.flowerPoints);
    run(g, 3.05, undefined, (gg) => {
      gg.guard = 1e9;
      gg.target = { ...gg.spawn };
    });
    assert.equal(g.score, RULES.flowerPoints + 3);
  });

  it('as flores nascem só em lugar bom, somem com o tempo e não passam de três', () => {
    const g = newGame();
    let most = 0;
    run(g, 60, mulberry32(3), (gg) => {
      gg.guard = 1e9;
      most = Math.max(most, gg.flowers.length);
      for (const f of gg.flowers) {
        assert.ok(flowerSpotOk(gg, f.x, f.y, f.r));
      }
    });
    assert.ok(most >= 2 && most <= RULES.maxFlowers);
  });

  it('sobe de nível a cada 30 s: vento mais forte e mudanças mais frequentes, até um limite', () => {
    const g = newGame();
    const ev = run(g, RULES.levelEvery + 0.1, mulberry32(2), (gg) => {
      gg.guard = 1e9;
    });
    assert.ok(ev.some((e) => e.kind === 'levelUp' && e.level === 2));
    assert.ok(windFor(2) > windFor(1));
    assert.ok(changeFor(2) < changeFor(1));
    assert.equal(windFor(capLevel()), RULES.windCap);
    assert.equal(windFor(capLevel() + 5), RULES.windCap);
    assert.equal(changeFor(capLevel() + 5), RULES.changeMin);
    assert.ok(changeFor(capLevel()) >= warnFor() + 1, 'sempre dá tempo de ver o aviso');
  });

  it('pausa congela tudo', () => {
    const g = newGame();
    togglePause(g);
    const kite = { ...g.kite };
    step(g, IDLE, 0.5);
    assert.deepEqual(g.kite, kite);
    togglePause(g);
    step(g, IDLE, 0.1);
    assert.notDeepEqual(g.kite, kite);
  });

  it('determinístico: a mesma semente e o mesmo piloto dão a mesma partida', () => {
    const a = play(newGame(RAW[1], undefined, 4), 90, 8, smart);
    const b = play(newGame(RAW[1], undefined, 4), 90, 8, smart);
    assert.deepEqual([a.score, a.falls, a.flowers], [b.score, b.falls, b.flowers]);
  });

  it('o vento leva a mão: o alvo parado anda com o vento (e não durante a queda)', () => {
    const g = newGame();
    calm(g, { x: 200, y: 0 });
    const x = g.target.x;
    step(g, IDLE, 0.05);
    assert.ok(Math.abs(g.target.x - (x + 200 * RULES.slack * 0.05)) < 1e-6);
    g.falling = 0.5;
    const t = { ...g.target };
    step(g, IDLE, 0.05);
    assert.deepEqual(g.target, t);
  });

  it('o piloto que antecipa fica minutos no ar sem cair; quem não mexe o dedo cai logo e faz menos que o "bom"', () => {
    for (const seed of [1, 2, 3]) {
      const good = play(newGame(RAW[1], undefined, seed), 300, seed, smart);
      assert.equal(good.falls, 0, `semente ${seed}: o bom piloto caiu`);
      assert.ok(good.flowers >= 15, `semente ${seed}: ${good.flowers} flores`);
      for (const kind of ['warn', 'gust', 'flower', 'levelUp']) {
        assert.ok(good.seen.has(kind), `faltou ${kind}`);
      }
      const still = play(newGame(RAW[1], undefined, seed), 300, seed, null);
      assert.ok(
        still.firstFall > 0 && still.firstFall < 90,
        `semente ${seed}: parado caiu em ${still.firstFall}`,
      );
      assert.ok(still.score < good.score / 2);
      assert.ok(still.score < 200, `semente ${seed}: parado fez ${still.score} (o "bom" aos 4 anos é 200)`);
    }
  });

  it('resize traz a pipa e o alvo para dentro', () => {
    const g = newGame(RAW[0]);
    g.kite = { x: 1500, y: 800 };
    const s = setup(RAW[3][1], RAW[3][2]);
    resizeGame(g, s.width, s.height, s.her, s.hud, s.bar);
    assert.ok(g.kite.x <= g.width && g.kite.y <= g.dangerY);
    assert.ok(g.target.x <= g.width && g.target.y <= g.height);
  });
});

describe('Pipa no Vento nas telas do portal', () => {
  it('as telas do teste são as do portal', () => {
    for (const [i, [, w, h]] of RAW.entries()) {
      const host = hostLayout(w, h);
      assert.equal(host.width, LANDSCAPE_SCREENS[i].width);
      assert.equal(host.height, LANDSCAPE_SCREENS[i].height);
    }
  });

  it('em toda tela deitada o céu cabe, a linha sai da mão do Guará e a pipa volta longe do placar', () => {
    for (const raw of RAW) {
      const g = newGame(raw);
      assert.ok(inBox(g.hand, g.her), `${raw[0]}: a mão fora do corpo`);
      assert.ok(g.dangerY > 400, `${raw[0]}: céu baixo (${g.dangerY})`);
      const r = RULES.kiteRadius;
      const kiteBox = { x: g.spawn.x - r, y: g.spawn.y - r, width: 2 * r, height: 2 * r };
      assert.ok(!overlaps(kiteBox, g.hud), `${raw[0]}: a pipa volta no placar`);
      assert.ok(
        !overlaps(kiteBox, g.her) && !overlaps(kiteBox, g.bar),
        `${raw[0]}: a pipa volta atrás de algo`,
      );
      assert.ok(g.spawn.y + r < g.dangerY - 100, `${raw[0]}: volta perto do chão`);
    }
  });

  it('em toda tela as flores não nascem sob o placar, a barra ou o Guará', () => {
    for (const raw of RAW) {
      const g = newGame(raw);
      let born = 0;
      const seen = new Set<number>();
      run(g, 90, mulberry32(4), (gg) => {
        gg.guard = 1e9;
        for (const f of gg.flowers) {
          if (!seen.has(f.id)) {
            seen.add(f.id);
            born++;
          }
          const box = { x: f.x - f.r, y: f.y - f.r, width: 2 * f.r, height: 2 * f.r };
          for (const what of [gg.hud, gg.bar, gg.her]) {
            assert.ok(!overlaps(box, what), `${raw[0]}: flor sob o placar, a barra ou o Guará`);
          }
          assert.ok(f.y + f.r < gg.dangerY && f.x - f.r > 0 && f.x + f.r < gg.width);
        }
      });
      assert.ok(born >= 20, `${raw[0]}: ${born} flores`);
    }
  });

  it('em toda tela deitada o piloto que antecipa fica 4 minutos no ar sem cair', () => {
    for (const raw of RAW) {
      for (const seed of [11, 12]) {
        const r = play(newGame(raw, undefined, seed), 240, seed, smart);
        assert.equal(r.falls, 0, `${raw[0]}, semente ${seed}: caiu`);
        assert.ok(r.flowers >= 10, `${raw[0]}: ${r.flowers} flores`);
      }
    }
  });
});

describe('Pipa no Vento pela idade', () => {
  it('aos 4 anos o vento é mais fraco, o aviso mais longo e as flores maiores; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(windFor(3, ageTuning(undefined)), windFor(3));
    assert.equal(warnFor(ageTuning(8)), warnFor());
    assert.equal(flowerRadius(ageTuning(7)), flowerRadius());
    assert.ok(windFor(1, four) < windFor(1));
    assert.ok(windFor(capLevel(), four) < RULES.windCap);
    assert.ok(warnFor(four) > warnFor());
    assert.ok(changeFor(1, four) > changeFor(1));
    assert.ok(flowerRadius(four) > flowerRadius());
    const g = newGame(RAW[1], four);
    assert.deepEqual(g.tuning, four, 'a partida guarda o ajuste');
    assert.ok(Math.abs(g.wind.x) <= windFor(1, four) * g.unit * RULES.firstWind + 1e-9);
  });

  it('aos 4 anos quem não mexe o dedo demora mais para cair', () => {
    let kid = 0;
    let adult = 0;
    for (const seed of [1, 2, 3, 4]) {
      kid += play(newGame(RAW[1], ageTuning(4), seed), 600, seed, null).score;
      adult += play(newGame(RAW[1], undefined, seed), 600, seed, null).score;
    }
    assert.ok(kid > adult, `${kid} × ${adult}`);
  });
});
