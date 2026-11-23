// Testes do motor do Desvio Infinito. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  corridorFor,
  createGame,
  densityAt,
  Game,
  gapWidthAt,
  Input,
  levelAt,
  meters,
  reachIn,
  resizeGame,
  RULES,
  spacingAt,
  spawnRow,
  speedAt,
  startMatch,
  step,
  togglePause,
  transitTime,
} from './engine';

// as telas do roteiro: ela num canto de baixo; o placar no canto de cima oposto
type Screen = { name: string; width: number; height: number; character: Box };
const SCREENS: Screen[] = [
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
  { name: '1440×900', width: 1440, height: 900, character: { x: 1060, y: 375, width: 360, height: 525 } },
];
// janela pequena (navegador), ela ocupando quase tudo: o corredor usa a largura toda
const SMALL: Screen = {
  name: '600×877',
  width: 600,
  height: 877,
  character: { x: 120, y: 352, width: 360, height: 525 },
};
const IDLE: Input = { left: false, right: false };
const DT = 1 / 60;

function create(screen: Screen = SCREENS[0]): Game {
  const { arena, her, hudBox } = arenaLayout(screen.width, screen.height, screen.character);
  return createGame(arena.width, arena.height, her, hudBox);
}

function match(screen: Screen = SCREENS[0]): Game {
  const g = create(screen);
  startMatch(g);
  g.events = [];
  return g;
}

function intersects(a: Box, b: Box) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function run(g: Game, seconds: number, input: Input | ((g: Game) => Input) = IDLE, rng = mulberry32(7)) {
  const events: string[] = [];
  for (let t = 0; t < seconds && g.phase === 'playing'; t += DT) {
    step(g, typeof input === 'function' ? input(g) : input, DT, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

/**
 * Piloto automático: mira o centro da passagem da fileira mais baixa que ainda
 * não passou pela nave, acelerando e freando a tempo (perfil de velocidade com freio).
 */
function pilot(g: Game): Input {
  const u = g.unit;
  const s = g.ship;
  const bottom = s.y + RULES.ship.hitHalfHeight * u;
  let next: Game['rows'][number] | null = null;
  for (const r of g.rows) {
    if (r.y < bottom && (!next || r.y > next.y)) {
      next = r;
    }
  }
  const d = (next ? next.gapX : s.x) - s.x;
  const brake = (RULES.ship.accel + RULES.ship.brake) * u;
  const want = Math.sign(d) * Math.min(RULES.ship.maxSpeed * u, Math.sqrt(2 * brake * Math.abs(d)) * 0.95);
  if (Math.abs(d) < u && Math.abs(s.vx) < 40 * u) {
    return IDLE;
  }
  return { left: s.vx > want + 5 * u, right: s.vx < want - 5 * u };
}

/** Nave prevista depois das entradas que ainda estão na fila (mesma física do motor). */
function predict(g: Game, queue: Input[]) {
  const u = g.unit;
  const S = RULES.ship;
  const half = S.halfWidth * u;
  let x = g.ship.x;
  let vx = g.ship.vx;
  for (const inp of queue) {
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir !== 0) {
      vx += dir * (S.accel + (vx * dir < 0 ? S.brake : 0)) * u * DT;
    } else {
      const dv = S.coast * u * DT;
      vx = Math.abs(vx) <= dv ? 0 : vx - Math.sign(vx) * dv;
    }
    vx = Math.max(-S.maxSpeed * u, Math.min(S.maxSpeed * u, vx));
    x += vx * DT;
    if (x < g.left + half || x > g.left + g.cw - half) {
      x = Math.max(g.left + half, Math.min(g.left + g.cw - half, x));
      vx = 0;
    }
  }
  return { x, vx, ahead: g.speed * u * DT * queue.length };
}

/**
 * Piloto "humano": decide com atraso (as entradas entram numa fila), prevendo onde a
 * nave e as fileiras estarão quando o comando valer, e mira o ponto seguro mais
 * próximo da passagem, não o centro.
 */
function latePilot(g: Game, queue: Input[]): Input {
  const u = g.unit;
  const p = predict(g, queue);
  const bottom = g.ship.y + RULES.ship.hitHalfHeight * u;
  let next: Game['rows'][number] | null = null;
  for (const r of g.rows) {
    if (r.y + p.ahead < bottom && (!next || r.y > next.y)) {
      next = r;
    }
  }
  let tx = p.x;
  if (next) {
    const inset = (RULES.ship.hitHalfWidth + 3) * u;
    tx = Math.min(Math.max(p.x, next.gapX - next.gapW / 2 + inset), next.gapX + next.gapW / 2 - inset);
  }
  const d = tx - p.x;
  const brake = (RULES.ship.accel + RULES.ship.brake) * u;
  const want = Math.sign(d) * Math.min(RULES.ship.maxSpeed * u, Math.sqrt(2 * brake * Math.abs(d)) * 0.95);
  if (Math.abs(d) < u && Math.abs(p.vx) < 40 * u) {
    return IDLE;
  }
  return { left: p.vx > want + 5 * u, right: p.vx < want - 5 * u };
}

describe('Desvio Infinito', () => {
  it('o corredor e as paredes de blocos ficam fora dela e do placar, com a mesma altura em u em todas as telas', () => {
    for (const screen of SCREENS) {
      const { her, hudBox } = arenaLayout(screen.width, screen.height, screen.character);
      const g = create(screen);
      const wall = RULES.corridor.wall * g.unit;
      const column: Box = { x: g.left - wall, y: 0, width: g.cw + 2 * wall, height: g.height };
      assert.ok(!intersects(column, her), `${screen.name}: corredor atrás dela`);
      assert.ok(!intersects(column, hudBox), `${screen.name}: corredor sob o placar`);
      assert.ok(column.x >= 0 && column.x + column.width <= g.width, `${screen.name}: fora da tela`);
      assert.ok(
        Math.abs(g.height / g.unit - RULES.refWidth / RULES.corridor.aspect) < 1,
        `${screen.name}: ${g.height / g.unit}u de altura`,
      );
      // do lado oposto ao dela
      assert.equal(g.left + g.cw / 2 < her.x + her.width / 2, her.x > screen.width / 2, screen.name);
    }
    // espremido, o corredor fica mais estreito (e mais alto em u), nunca atrás dela
    const narrow = corridorFor(
      900,
      1000,
      { x: 600, y: 475, width: 300, height: 525 },
      { x: 0, y: 0, width: 304, height: 200 },
    );
    assert.ok(
      narrow.left >= 304 && narrow.left + narrow.cw <= 600 && narrow.cw < 1000 * RULES.corridor.aspect,
    );
  });

  it('nada nasce nem passa atrás dela ou sob o placar: fileiras, passagens e bônus ficam no corredor', () => {
    for (const screen of SCREENS) {
      const { her, hudBox } = arenaLayout(screen.width, screen.height, screen.character);
      const g = match(screen);
      let bonuses = 0;
      run(g, 60, (g) => {
        for (const r of g.rows) {
          assert.ok(
            r.gapX - r.gapW / 2 >= g.left - 1e-6 && r.gapX + r.gapW / 2 <= g.left + g.cw + 1e-6,
            `${screen.name}: passagem fora`,
          );
          for (const b of r.blocks) {
            const box = { x: b.x, y: r.y, width: b.w, height: r.h };
            assert.ok(
              b.x >= g.left - 1e-6 && b.x + b.w <= g.left + g.cw + 1e-6,
              `${screen.name}: bloco fora do corredor`,
            );
            assert.ok(!intersects(box, her) && !intersects(box, hudBox), `${screen.name}: bloco escondido`);
          }
        }
        for (const b of g.bonuses) {
          const box = { x: b.x, y: b.y, width: b.w, height: b.h };
          assert.ok(
            !intersects(box, her) &&
              !intersects(box, hudBox) &&
              b.x >= g.left - 1e-6 &&
              b.x + b.w <= g.left + g.cw + 1e-6,
          );
        }
        bonuses = Math.max(bonuses, g.bonuses.length);
        const ship = {
          x: g.ship.x - 11 * g.unit,
          y: g.ship.y - 16 * g.unit,
          width: 22 * g.unit,
          height: 28 * g.unit,
        };
        assert.ok(!intersects(ship, her) && !intersects(ship, hudBox), `${screen.name}: nave escondida`);
        return pilot(g);
      });
      assert.equal(g.phase, 'playing', screen.name);
      assert.ok(bonuses > 0, `${screen.name}: nenhum bônus`);
    }
  });

  it('mudar o tamanho da tela no meio da partida leva tudo junto para o corredor novo', () => {
    const g = match(SCREENS[2]);
    run(g, 5, pilot);
    const { arena, her, hudBox } = arenaLayout(1920, 1050, SCREENS[1].character);
    resizeGame(g, arena.width, arena.height, her, hudBox);
    assert.ok(g.ship.x >= g.left && g.ship.x <= g.left + g.cw);
    for (const r of g.rows) {
      for (const b of r.blocks) {
        assert.ok(b.x >= g.left - 1e-6 && b.x + b.w <= g.left + g.cw + 1e-6);
      }
    }
    run(g, 10, pilot);
    assert.equal(g.phase, 'playing');
  });

  it('começa na tela inicial, parado', () => {
    const g = create();
    assert.equal(g.phase, 'start');
    run(g, 1, { left: true, right: false });
    g.phase = 'start';
    for (let i = 0; i < 60; i++) {
      step(g, { left: true, right: false }, DT);
    }
    assert.equal(g.ship.x, g.left + g.cw / 2);
    assert.equal(g.rows.length, 0);
    assert.equal(g.distance, 0);
  });

  it('a nave acelera de lado até o teto, desliza ao soltar, freia ao inverter e para nas paredes', () => {
    const g = match();
    g.untilRow = 1e9; // corredor vazio
    run(g, 3, { left: true, right: false }); // parte da parede esquerda, com o corredor todo pela frente
    run(g, 0.05, { left: false, right: true });
    const early = g.ship.vx;
    assert.ok(early > 0 && early < RULES.ship.maxSpeed * g.unit, `vx ${early}`);
    run(g, 0.15, { left: false, right: true });
    assert.equal(g.ship.vx, RULES.ship.maxSpeed * g.unit);
    run(g, 0.2);
    const coasting = g.ship.vx;
    assert.ok(
      coasting > 0 && coasting < RULES.ship.maxSpeed * g.unit,
      `soltou: segue embalada, perdendo velocidade (vx ${coasting})`,
    );
    run(g, 0.7);
    assert.equal(g.ship.vx, 0, 'e para em menos de um segundo');
    run(g, 0.2, { left: false, right: true });
    run(g, 0.1, { left: true, right: false });
    assert.ok(g.ship.vx <= 0, `segurar o lado oposto freia na hora (vx ${g.ship.vx})`);
    run(g, 3, { left: false, right: true });
    assert.equal(g.ship.x, g.left + g.cw - RULES.ship.halfWidth * g.unit);
    run(g, 3, { left: true, right: false });
    assert.equal(g.ship.x, g.left + RULES.ship.halfWidth * g.unit);
    assert.equal(g.ship.y, g.height - RULES.ship.bottom * g.unit, 'a nave não sai da base');
  });

  it('as fileiras descem, somem pela base e nunca passam do limite', () => {
    const g = match();
    let most = 0;
    let spawned = 0;
    run(g, 30, (g) => {
      most = Math.max(most, g.rows.length);
      spawned = g.rowsSpawned;
      for (const r of g.rows) {
        assert.ok(r.y <= g.height, 'fileira abaixo da base');
      }
      return pilot(g);
    });
    assert.equal(g.phase, 'playing');
    assert.ok(most > 2 && most <= RULES.maxRows, `${most} fileiras`);
    assert.ok(spawned > most + 10, 'as antigas saíram e outras nasceram');
  });

  it('toda fileira tem passagem larga e alcançável a partir da anterior (várias sementes)', () => {
    const shipW = 2 * RULES.ship.halfWidth;
    const clearance = 20; // folga mínima de cada lado da nave, em u
    assert.ok(RULES.gapWidth.min >= shipW + 2 * clearance);
    for (let seed = 1; seed <= 40; seed++) {
      const rng = mulberry32(seed);
      const g = match(SCREENS[seed % SCREENS.length]);
      let prev = g.lastGap;
      let prevSpacing = g.lastSpacing;
      for (let i = 0; i < 400; i++) {
        g.level = 1 + Math.min(RULES.maxLevel - 1, Math.floor(i / 30));
        const r = spawnRow(g, 0, rng);
        const u = g.unit;
        assert.ok(
          r.gapW >= gapWidthAt(g.level) * u - 1e-6 && r.gapW >= (shipW + 2 * clearance) * u,
          `semente ${seed}: passagem ${r.gapW / u}u`,
        );
        const left = r.gapX - r.gapW / 2;
        const right = r.gapX + r.gapW / 2;
        assert.ok(left >= g.left - 1e-6 && right <= g.left + g.cw + 1e-6, 'passagem fora do corredor');
        for (const b of r.blocks) {
          assert.ok(b.x + b.w <= left + 1e-6 || b.x >= right - 1e-6, `semente ${seed}: bloco na passagem`);
        }
        const speed = speedAt(Math.min(RULES.maxLevel, g.level + 1));
        const reach = reachIn(transitTime(prevSpacing, speed)) * u;
        assert.ok(
          Math.abs(r.gapX - prev) <= reach + 1e-6,
          `semente ${seed}: passagem andou ${Math.abs(r.gapX - prev) / u}u > ${reach / u}u`,
        );
        prev = r.gapX;
        prevSpacing = g.lastSpacing;
        g.rows.length = 0;
        g.bonuses.length = 0;
      }
    }
  });

  it('jogabilidade: o piloto automático que segue a passagem passa de 3000 m em todas as telas, com várias sementes', () => {
    for (const screen of [...SCREENS, SMALL]) {
      for (let seed = 1; seed <= 6; seed++) {
        const g = match(screen);
        const rng = mulberry32(seed);
        for (let t = 0; t < 400 && g.phase === 'playing' && g.distance < 3000; t += DT) {
          step(g, pilot(g), DT, rng);
          g.events = [];
        }
        assert.equal(
          g.phase,
          'playing',
          `${screen.name}, semente ${seed}: bateu aos ${meters(g)} m (nível ${g.level})`,
        );
        assert.ok(g.distance >= 3000);
        assert.equal(g.level, RULES.maxLevel);
      }
    }
  });

  it('folga: um piloto com 200 ms de atraso de reação também passa de 3000 m nas três telas', () => {
    const delay = Math.round(0.2 / DT);
    for (const screen of SCREENS) {
      for (let seed = 1; seed <= 4; seed++) {
        const g = match(screen);
        const rng = mulberry32(seed);
        const queue: Input[] = [];
        for (let t = 0; t < 400 && g.phase === 'playing' && g.distance < 3000; t += DT) {
          queue.push(latePilot(g, queue));
          step(g, queue.length > delay ? queue.shift()! : IDLE, DT, rng);
          g.events = [];
        }
        assert.equal(g.phase, 'playing', `${screen.name}, semente ${seed}: bateu aos ${meters(g)} m`);
      }
    }
  });

  it('ficar parado não basta: sem desviar, bate em poucos segundos', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const g = match();
      run(g, 30, IDLE, mulberry32(seed));
      assert.equal(g.phase, 'over', `semente ${seed}`);
      assert.ok(g.time > 2, 'a primeira fileira dá tempo de reagir');
    }
  });

  it('a distância cresce com o tempo e com a velocidade, em metros inteiros no placar', () => {
    const g = match();
    g.untilRow = 1e9;
    run(g, 1);
    const first = g.distance;
    assert.ok(
      Math.abs(first - RULES.speed.start * RULES.metersPerUnit) < 0.5,
      `${first} m no primeiro segundo`,
    );
    g.level = RULES.maxLevel;
    g.speed = speedAt(g.level);
    run(g, 1);
    assert.ok(g.distance - first > first * 2, 'mais rápido percorre mais');
    assert.ok(Number.isInteger(meters(g)));
  });

  it('a dificuldade sobe com a distância até o teto, avisando a cada nível', () => {
    const g = match();
    g.untilRow = 1e9;
    g.distance = RULES.levelEvery - 0.1;
    const events = run(g, 0.1);
    assert.ok(events.includes('levelUp'));
    assert.equal(g.level, 2);
    assert.ok(g.notice > 0);
    run(g, 1);
    assert.equal(g.speed, speedAt(2));
    assert.ok(
      speedAt(2) > speedAt(1) &&
        spacingAt(2) < spacingAt(1) &&
        gapWidthAt(2) < gapWidthAt(1) &&
        densityAt(2) > densityAt(1),
    );
    assert.equal(levelAt(1e9), RULES.maxLevel);
    assert.equal(speedAt(RULES.maxLevel), RULES.speed.max);
    assert.equal(spacingAt(RULES.maxLevel), RULES.spacing.min);
    assert.equal(gapWidthAt(RULES.maxLevel), RULES.gapWidth.min);
    assert.ok(levelAt(20) === 1, 'começo justo: nível 1');
  });

  it('atravessar uma faixa de bônus soma metros e acende o brilho', () => {
    const g = match();
    g.untilRow = 1e9;
    const u = g.unit;
    g.bonuses.push({ x: g.ship.x - 35 * u, y: g.ship.y - 60 * u, w: 70 * u, h: 12 * u, phase: 0 });
    const before = g.distance;
    const events = run(g, 0.5);
    assert.ok(events.includes('bonus'));
    assert.equal(g.bonuses.length, 0);
    assert.equal(g.bonusesTaken, 1);
    assert.ok(g.distance - before >= RULES.bonus.meters);
    assert.ok(g.popups.some((p) => p.text === `+${RULES.bonus.meters} m`));
  });

  it('tocar um bloco encerra a partida', () => {
    const g = match();
    g.untilRow = 1e9;
    const u = g.unit;
    g.rows.push({
      y: g.ship.y - 100 * u,
      h: 24 * u,
      gapX: 40 * u,
      gapW: 70 * u,
      blocks: [{ x: g.ship.x - 30 * u, w: 60 * u }],
    });
    const events = run(g, 1);
    assert.deepEqual(events, ['over']);
    assert.equal(g.phase, 'over');
    assert.equal(g.ship.alive, false);
  });

  it('pausado, tudo congela (nave, fileiras e cronômetros) e P retoma sem perder nada', () => {
    const g = match();
    run(g, 2, pilot);
    g.ship.vx = 100;
    togglePause(g);
    const snapshot = JSON.stringify({
      ship: g.ship,
      rows: g.rows,
      d: g.distance,
      time: g.time,
      sparks: g.sparks,
    });
    for (let i = 0; i < 120; i++) {
      step(g, { left: true, right: false }, DT);
    }
    assert.equal(
      JSON.stringify({ ship: g.ship, rows: g.rows, d: g.distance, time: g.time, sparks: g.sparks }),
      snapshot,
    );
    togglePause(g);
    run(g, 0.2, pilot);
    assert.ok(g.time > 2);
  });

  it('nova partida zera tudo', () => {
    const g = match();
    run(g, 20, pilot);
    g.phase = 'over';
    startMatch(g);
    assert.equal(g.phase, 'playing');
    assert.deepEqual(
      [g.distance, g.level, g.rows.length, g.bonuses.length, g.bonusesTaken, g.speed, g.ship.x],
      [0, 1, 0, 0, 0, RULES.speed.start, g.left + g.cw / 2],
    );
  });
});

describe('Desvio Infinito nas telas do portal', () => {
  const portal = async () => {
    const { LANDSCAPE_SCREENS, hostLayout } = await import('../shared/screens');
    const sizes: Record<string, [number, number]> = {
      desktop: [1920, 1050],
      notebook: [1366, 768],
      tablet: [1024, 768],
      celular: [844, 390],
    };
    return LANDSCAPE_SCREENS.map((s) => ({
      name: s.name,
      width: s.width,
      height: s.height,
      character: s.her,
      scale: hostLayout(...sizes[s.name]).scale,
    }));
  };

  it('o corredor e a nave ficam fora dos botões de toque (◀ num canto de baixo, ▶ no outro)', async () => {
    for (const s of await portal()) {
      const l = arenaLayout(s.width, s.height, s.character);
      const g = match(s);
      // um botão por canto, de 56 a 76 px da tela, a 14 px da borda (host/TouchControls)
      const size = Math.max(56, Math.min(76, Math.min(s.width, s.height) * s.scale * 0.17));
      const side = (14 + size) / s.scale;
      const wall = RULES.corridor.wall * g.unit;
      const corridor: Box = { x: l.arena.x + g.left - wall, y: 0, width: g.cw + 2 * wall, height: s.height };
      for (const button of [
        { x: 0, y: s.height - side, width: side, height: side },
        { x: s.width - side, y: s.height - side, width: side, height: side },
      ]) {
        assert.ok(!intersects(corridor, button), `${s.name}: corredor sob um botão de toque`);
      }
    }
  });

  it('o piloto (e um com 250 ms de atraso, como um dedo no botão) passa de 3000 m em toda tela deitada', async () => {
    for (const s of await portal()) {
      for (let seed = 1; seed <= 4; seed++) {
        const g = match(s);
        const rng = mulberry32(seed);
        for (let t = 0; t < 400 && g.phase === 'playing' && g.distance < 3000; t += DT) {
          step(g, pilot(g), DT, rng);
          g.events = [];
        }
        assert.equal(g.phase, 'playing', `${s.name}, semente ${seed}: bateu aos ${meters(g)} m`);
        const late = match(s);
        const lateRng = mulberry32(seed);
        const delay = Math.round(0.25 / DT);
        const queue: Input[] = [];
        for (let t = 0; t < 400 && late.phase === 'playing' && late.distance < 3000; t += DT) {
          queue.push(latePilot(late, queue));
          step(late, queue.length > delay ? queue.shift()! : IDLE, DT, lateRng);
          late.events = [];
        }
        assert.equal(
          late.phase,
          'playing',
          `${s.name}, semente ${seed}, com atraso: bateu aos ${meters(late)} m`,
        );
      }
    }
  });
});

describe('Desvio Infinito pela idade', () => {
  const at = (age?: number) => {
    const { arena, her, hudBox } = arenaLayout(SCREENS[0].width, SCREENS[0].height, SCREENS[0].character);
    const g = createGame(arena.width, arena.height, her, hudBox, ageTuning(age));
    startMatch(g);
    return g;
  };

  it('aos 6 anos (e mais ainda aos 4) a descida é mais lenta e as passagens mais largas; sem idade ou com 7+, como sempre', () => {
    const base = at();
    assert.equal(base.speed, RULES.speed.start);
    for (const age of [7, 10]) {
      const g = at(age);
      assert.equal(g.speed, base.speed);
      assert.equal(speedAt(5, g.tuning), speedAt(5));
      assert.equal(gapWidthAt(5, g.tuning), gapWidthAt(5));
    }
    const six = at(6);
    const four = at(4);
    assert.deepEqual(four.tuning, ageTuning(4), 'a partida nova guarda o ajuste');
    assert.ok(six.speed < base.speed && four.speed < six.speed && four.speed <= RULES.speed.start * 0.7);
    assert.ok(speedAt(RULES.maxLevel, four.tuning) < RULES.speed.max);
    assert.ok(
      gapWidthAt(1, six.tuning) > gapWidthAt(1) && gapWidthAt(1, four.tuning) > gapWidthAt(1, six.tuning),
    );
    // na partida: em 5 s a fileira desce menos, e o piloto automático segue passando
    run(base, 5, pilot);
    run(four, 5, pilot);
    assert.ok(four.scroll < base.scroll * 0.75, `${four.scroll.toFixed(0)} × ${base.scroll.toFixed(0)} px`);
    assert.equal(four.phase, 'playing');
  });
});
