// Testes do motor da Guardiã. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  addMonster,
  boxDistance,
  comboMult,
  createGame,
  currentPulseRadius,
  exposure,
  firePulse,
  Game,
  Input,
  maxAlive,
  Monster,
  monsterSpeed,
  MonsterKind,
  nearestThreat,
  newKindAt,
  pulseRadius,
  resizeGame,
  RULES,
  spawnEvery,
  spawnGap,
  speedAt,
  startMatch,
  step,
  steerTo,
  togglePause,
  unit,
  waveCount,
} from './engine';

type Screen = {
  name: string;
  width: number;
  height: number;
  her: { x: number; y: number; width: number; height: number };
};
const SIZE = { width: 360, height: 525 };
const SCREENS: Screen[] = [
  { name: '1920×1050, ela à direita', width: 1920, height: 1050, her: { x: 1540, y: 525, ...SIZE } },
  { name: '1920×1050, ela à esquerda', width: 1920, height: 1050, her: { x: 20, y: 525, ...SIZE } },
  { name: '1440×900', width: 1440, height: 900, her: { x: 1060, y: 375, ...SIZE } },
];
/** Ela pode estar em qualquer lugar: no meio, em cima, colada no placar. */
const ANYWHERE: Screen[] = [
  ...SCREENS,
  { name: '1920×1050, ela no meio', width: 1920, height: 1050, her: { x: 780, y: 262, ...SIZE } },
  { name: '1440×900, ela no meio', width: 1440, height: 900, her: { x: 540, y: 187, ...SIZE } },
  { name: '1920×1050, ela em cima à direita', width: 1920, height: 1050, her: { x: 1540, y: 10, ...SIZE } },
  { name: '1920×1050, ela em cima à esquerda', width: 1920, height: 1050, her: { x: 20, y: 10, ...SIZE } },
];
const DT = 1 / 60;
const IDLE: Input = { up: false, down: false, left: false, right: false };

function newGame(screen = SCREENS[0]): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her, Infinity);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
  startMatch(g);
  return g;
}
/** Sem nascer ninguém por conta própria, e sem fechar a onda. */
function quiet(g: Game) {
  g.left = 1;
  g.spawnIn = 1e9;
  g.monsters = [];
  g.events = [];
  g.banner = 0;
}
const run = (g: Game, seconds: number, input: Input = IDLE, rng = mulberry32(5)) => {
  for (let t = 0; t < seconds - 1e-9; t += DT) {
    step(g, input, DT, rng);
  }
};
/** Um monstrinho em (x, y), andando para o centro dela. */
function put(g: Game, kind: MonsterKind, x: number, y: number): Monster {
  return addMonster(g, kind, x, y, g.her.x + g.her.width / 2, g.her.y + g.her.height / 2, mulberry32(9));
}
const moveOrbFar = (g: Game) => {
  g.x = RULES.orbRadius + 1;
  g.y = g.height - RULES.orbRadius - 1;
  g.vx = 0;
  g.vy = 0;
};

describe('Guardiã: orbe', () => {
  it('tem inércia leve: acelera até accel/drag e, solto, decai por exp(-drag·t)', () => {
    const g = newGame();
    quiet(g);
    g.x = g.width - 100;
    g.y = 100;
    run(g, 1, { ...IDLE, left: true });
    const terminal = (RULES.orbAccel * unit(g)) / RULES.orbDrag;
    assert.ok(Math.abs(Math.abs(g.vx) - terminal) < terminal * 0.05, 'chega à velocidade final');
    g.y = 100;
    const v0 = Math.abs(g.vx);
    g.x = g.width / 2;
    run(g, 0.2);
    assert.ok(Math.abs(g.vx) > 0, 'ainda desliza depois de soltar');
    assert.ok(
      Math.abs(Math.abs(g.vx) - v0 * Math.exp(-RULES.orbDrag * 0.2)) < v0 * 0.05,
      'decai pelo arrasto',
    );
    run(g, 6 / RULES.orbDrag);
    assert.ok(Math.abs(g.vx) < terminal * 0.01, 'para em pouco tempo');
  });

  it('a diagonal não é mais rápida que uma direção só', () => {
    const g = newGame();
    quiet(g);
    g.x = 800;
    g.y = 500;
    run(g, 0.3, { ...IDLE, left: true, up: true });
    const diag = Math.hypot(g.vx, g.vy);
    g.vx = 0;
    g.vy = 0;
    g.x = 800;
    g.y = 500;
    run(g, 0.3, { ...IDLE, left: true });
    assert.ok(Math.abs(diag - Math.abs(g.vx)) < 1);
  });

  it('fica na tela e nunca entra no corpo dela, deslizando em volta', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      quiet(g);
      const r = RULES.orbRadius;
      const rng = mulberry32(3);
      for (let i = 0; i < 400; i++) {
        const input: Input = { up: rng() < 0.5, down: rng() < 0.5, left: rng() < 0.5, right: rng() < 0.5 };
        run(g, 0.1, input);
        assert.ok(
          g.x >= r && g.x <= g.width - r && g.y >= r && g.y <= g.height - r,
          `${s.name}: fora da tela`,
        );
        assert.ok(boxDistance(g.x, g.y, g.her) > 0, `${s.name}: dentro dela`);
        assert.ok(
          Math.max(g.her.x - g.x, g.x - g.her.x - g.her.width, g.her.y - g.y, g.y - g.her.y - g.her.height) >=
            r - 0.01,
          `${s.name}: entrou nela`,
        );
      }
    }
  });

  it('segurar a seta contra ela desliza se houver outra tecla', () => {
    const g = newGame(ANYWHERE[3]);
    quiet(g);
    g.x = g.her.x - 100;
    g.y = g.her.y + g.her.height / 2;
    const y = g.y;
    run(g, 1, { ...IDLE, right: true, up: true });
    assert.ok(g.y < y - 100, 'subiu encostado nela');
    assert.ok(g.x <= g.her.x + g.her.width, 'não atravessou');
  });

  it('começa fora dela em qualquer posição', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      assert.ok(boxDistance(g.x, g.y, g.her) >= RULES.orbRadius - 0.01, s.name);
    }
  });
});

describe('Guardiã: monstrinhos', () => {
  it('encostar elimina e pontua', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    const m = put(g, 'walker', 500, 200);
    g.x = 500;
    g.y = 200;
    step(g, IDLE, DT);
    assert.equal(g.monsters.includes(m), false);
    assert.equal(g.kills, 1);
    assert.equal(g.score, RULES.kinds.walker.points);
    assert.ok(g.events.some((e) => e.kind === 'kill' && e.monster === 'walker' && e.streak === 1));
  });

  it('o cascudo pede dois toques: o primeiro o faz recuar, e o mesmo contato não conta duas vezes', () => {
    const g = newGame();
    quiet(g);
    const m = put(g, 'tough', 500, 200);
    m.s = 200;
    step(g, IDLE, DT);
    moveOrbFar(g);
    g.x = m.x;
    g.y = m.y;
    step(g, IDLE, DT);
    assert.equal(m.hp, RULES.kinds.tough.hp - 1);
    assert.ok(g.events.some((e) => e.kind === 'chip'));
    assert.ok(g.monsters.includes(m));
    const before = m.s;
    // parado em cima durante a imunidade: não leva outro
    for (let t = 0; t < RULES.toughImmune - 0.05; t += DT) {
      g.x = m.x;
      g.y = m.y;
      g.vx = 0;
      g.vy = 0;
      step(g, IDLE, DT);
    }
    assert.ok(g.monsters.includes(m));
    assert.ok(m.s < before, 'recuou');
    // passada a imunidade, o segundo toque elimina
    run(g, 0.1);
    g.x = m.x;
    g.y = m.y;
    step(g, IDLE, DT);
    assert.equal(g.monsters.includes(m), false);
    assert.equal(g.kills, 1);
  });

  it('o veloz muda de direção no caminho', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    const m = put(g, 'darter', 40, 200);
    const rng = mulberry32(2);
    let flips = 0;
    let last = m.side;
    let prevAngle = m.angle;
    let turned = 0;
    for (let i = 0; i < 300 && g.monsters.includes(m); i++) {
      step(g, IDLE, DT, rng);
      if (m.side !== last) {
        flips++;
        last = m.side;
      }
      if (Math.abs(m.angle - prevAngle) > 0.3) {
        turned++;
      }
      prevAngle = m.angle;
    }
    assert.ok(flips >= 3, `virou ${flips} vezes`);
    assert.ok(turned >= 2, 'o rumo muda de verdade');
  });

  it('tipos novos só aparecem nos níveis certos, e a onda de estreia começa com o tipo novo', () => {
    assert.equal(newKindAt(RULES.toughFrom), 'tough');
    assert.equal(newKindAt(RULES.darterFrom), 'darter');
    const kindsAt = (level: number) => {
      const g = newGame(SCREENS[0]);
      g.level = level;
      const rng = mulberry32(level);
      const seen: MonsterKind[] = [];
      g.left = 200;
      g.spawned = 0;
      g.spawnIn = 0;
      for (let i = 0; i < 200 * 60 && g.left > 0; i++) {
        const before = g.monsters.length;
        step(g, IDLE, DT, rng);
        seen.push(...g.monsters.slice(before).map((m) => m.kind));
        g.integrity = RULES.integrity;
        // limpa para o teto de simultâneos não travar a amostra
        g.monsters = [];
        g.phase = 'playing';
      }
      return seen;
    };
    for (let level = 1; level < RULES.toughFrom; level++) {
      assert.ok(
        kindsAt(level).every((k) => k === 'walker'),
        `nível ${level}`,
      );
    }
    const three = kindsAt(RULES.toughFrom);
    assert.equal(three[0], 'tough');
    assert.ok(three.some((k) => k === 'walker'));
    assert.ok(!three.includes('darter'));
    const five = kindsAt(RULES.darterFrom);
    assert.equal(five[0], 'darter');
    assert.ok(five.includes('tough') && five.includes('walker'));
  });

  it('a curva sobe: mais monstrinhos, mais rápidos, com menos tempo entre eles, até o teto', () => {
    for (let l = 1; l < 30; l++) {
      assert.ok(waveCount(l + 1) >= waveCount(l));
      assert.ok(speedAt(l + 1) >= speedAt(l));
      assert.ok(spawnEvery(l + 1) <= spawnEvery(l));
      assert.ok(maxAlive(l + 1) >= maxAlive(l));
    }
    assert.ok(waveCount(3) > waveCount(1));
    assert.ok(speedAt(3) > speedAt(1));
    assert.equal(waveCount(100), RULES.waveMax);
    assert.equal(speedAt(100), RULES.speed * RULES.speedCap);
    assert.equal(spawnEvery(100), RULES.spawnMin);
    assert.equal(maxAlive(100), RULES.aliveMax);
  });

  it('nascem nas bordas, longe dela e nunca sob o placar, com ela em qualquer lugar', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      const rng = mulberry32(13);
      g.level = RULES.darterFrom + 2;
      g.left = 400;
      g.spawnIn = 0;
      const need = RULES.minPath * unit(g);
      let total = 0;
      for (let i = 0; i < 400 * 60 && g.left > 0; i++) {
        const before = g.monsters.length;
        step(g, IDLE, DT, rng);
        for (const m of g.monsters.slice(before)) {
          total++;
          const onEdge = Math.min(m.sx, m.sy, g.width - m.sx, g.height - m.sy) <= m.radius + 2 + 1;
          assert.ok(onEdge, `${s.name}: nasceu fora da borda (${m.sx}, ${m.sy})`);
          assert.ok(
            m.sx >= m.radius && m.sy >= m.radius && m.sx <= g.width - m.radius && m.sy <= g.height - m.radius,
            `${s.name}: fora da tela`,
          );
          assert.ok(boxDistance(m.sx, m.sy, g.her) >= need - 1, `${s.name}: nasceu perto demais dela`);
          assert.ok(boxDistance(m.sx, m.sy, g.hud) > m.radius, `${s.name}: nasceu sob o placar`);
        }
        g.monsters = [];
        g.integrity = RULES.integrity;
      }
      assert.ok(total >= 300, `${s.name}: ${total}`);
    }
  });

  it('nenhum, nem o veloz, entra sob o placar pelo caminho inteiro', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      const rng = mulberry32(22);
      moveOrbFar(g);
      g.level = RULES.darterFrom + 6;
      g.left = 150;
      g.spawnIn = 0;
      let walked = 0;
      for (let i = 0; i < 60 * 120 && g.left + g.monsters.length > 0; i++) {
        g.integrity = RULES.integrity;
        g.herGrace = 0;
        step(g, IDLE, DT, rng);
        for (const m of g.monsters) {
          walked++;
          assert.ok(
            boxDistance(m.x, m.y, g.hud) >= m.radius,
            `${s.name}: ${m.kind} em (${m.x.toFixed(0)}, ${m.y.toFixed(0)}) sob o placar`,
          );
          assert.ok(
            m.x >= m.radius - 0.01 &&
              m.y >= m.radius - 0.01 &&
              m.x <= g.width - m.radius + 0.01 &&
              m.y <= g.height - m.radius + 0.01,
            `${s.name}: saiu da tela`,
          );
        }
      }
      assert.ok(walked > 1000, s.name);
    }
  });

  it('sempre há tempo de chegar: até no caminho mais curto o orbe cruza a tela duas vezes no nível 1', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      const travel = (RULES.minPath * unit(g)) / monsterSpeed(g, 'walker');
      const cross = Math.min(g.width, g.height) / ((RULES.orbAccel * unit(g)) / RULES.orbDrag);
      assert.ok(travel >= cross * 2, `${s.name}: ${travel.toFixed(1)} s para ${cross.toFixed(1)} s`);
    }
  });

  it('do nível dos bandos em diante, alguns nascem juntos no mesmo trecho da borda', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      const rng = mulberry32(17);
      g.level = RULES.packFrom;
      g.left = 80;
      g.spawnIn = 0;
      let packs = 0;
      for (let i = 0; i < 60 * 300 && g.left > 0; i++) {
        const before = g.monsters.length;
        step(g, IDLE, DT, rng);
        const born = g.monsters.slice(before);
        if (born.length > 1) {
          packs++;
          assert.ok(born.length <= RULES.packMax);
        }
        g.monsters = [];
      }
      assert.ok(packs > 0, `${s.name}: nenhum bando`);
      assert.equal(g.left, 0);
    }
  });

  it('com ela exposta no meio os monstrinhos vêm mais espaçados e mais devagar', () => {
    const corner = newGame(SCREENS[0]);
    const middle = newGame(ANYWHERE[3]);
    assert.ok(exposure(corner) < RULES.exposedFrom, `canto: ${exposure(corner)}`);
    assert.ok(
      exposure(middle) > RULES.exposedFrom + (1 - RULES.exposedFrom) / 2,
      `meio: ${exposure(middle)}`,
    );
    assert.equal(spawnGap(corner), spawnEvery(1));
    assert.ok(
      spawnGap(middle) > spawnEvery(1) && spawnGap(middle) <= spawnEvery(1) * (1 + RULES.exposedSpawn),
    );
    assert.equal(monsterSpeed(corner, 'walker'), speedAt(1) * unit(corner));
    assert.ok(monsterSpeed(middle, 'walker') < speedAt(1) * unit(middle));
  });

  it('o recuo do cascudo não o leva para o placar nem para fora da linha', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    const m = put(g, 'tough', 600, 400);
    m.s = 30;
    step(g, IDLE, DT);
    m.hp = 2;
    g.pulseCd = 0;
    g.x = m.x;
    g.y = m.y;
    step(g, IDLE, DT);
    moveOrbFar(g);
    run(g, 0.3);
    assert.ok(m.s >= 0);
    const dx = m.x - m.sx;
    const dy = m.y - m.sy;
    assert.ok(Math.abs(dx * m.uy - dy * m.ux) < 1e-6, 'continua na linha');
  });

  it('funciona numa janela apertada, com ela sobre o placar', () => {
    const screen = { name: 'pequena', width: 600, height: 877, her: { x: 120, y: 200, ...SIZE } };
    const g = newGame(screen);
    const rng = mulberry32(4);
    for (let i = 0; i < 60 * 60 && g.phase === 'playing'; i++) {
      step(g, IDLE, DT, rng);
      for (const m of g.monsters) {
        assert.ok(Number.isFinite(m.x) && Number.isFinite(m.y));
      }
    }
    assert.equal(g.phase, 'over', 'sem jogador, ela acaba alcançada');
  });

  it('com ela saindo da tela, quem chega ao fim da linha ainda a alcança', () => {
    const screen = { name: 'fora', width: 1920, height: 1050, her: { x: 1900, y: 600, ...SIZE } };
    const g = newGame(screen);
    quiet(g);
    moveOrbFar(g);
    const m = addMonster(g, 'walker', 1000, 300, 1890, 700);
    for (let i = 0; i < 60 * 40 && g.monsters.includes(m); i++) {
      step(g, IDLE, DT);
    }
    assert.equal(g.integrity, RULES.integrity - 1);
  });

  it('nearestThreat aponta o que chega perto dela', () => {
    const g = newGame();
    quiet(g);
    assert.equal(nearestThreat(g), null);
    const far = put(g, 'walker', 40, 40);
    assert.equal(nearestThreat(g), null);
    const near = put(g, 'walker', g.her.x - 60, g.her.y + 100);
    assert.equal(nearestThreat(g), near);
    assert.notEqual(nearestThreat(g), far);
  });
});

describe('Guardiã: ela', () => {
  it('quem a alcança tira 1 de integridade e dispara struck', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    const m = put(g, 'walker', g.her.x - 80, g.her.y + 100);
    assert.equal(g.integrity, RULES.integrity);
    for (let i = 0; i < 60 * 3 && g.monsters.includes(m); i++) {
      step(g, IDLE, DT);
    }
    assert.equal(g.integrity, RULES.integrity - 1);
    assert.ok(g.events.some((e) => e.kind === 'struck' && e.integrity === RULES.integrity - 1));
    assert.equal(g.phase, 'playing');
  });

  it('integridade 0 encerra, com um só `over` depois do último struck', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    for (let i = 0; i < RULES.integrity; i++) {
      put(g, 'walker', g.her.x - 40, g.her.y + 100);
      run(g, RULES.herGrace + 1);
    }
    assert.equal(g.integrity, 0);
    assert.equal(g.phase, 'over');
    const kinds = g.events.map((e) => e.kind);
    assert.equal(kinds.filter((k) => k === 'over').length, 1);
    assert.equal(kinds.filter((k) => k === 'struck').length, RULES.integrity);
    assert.equal(kinds[kinds.length - 1], 'over');
    const score = g.score;
    run(g, 1);
    assert.equal(g.score, score, 'depois do fim nada anda');
  });

  it('dois chegando juntos não tiram dois: o tranco afasta os vizinhos', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    const x = g.her.x - 30;
    const y = g.her.y + 100;
    const a = put(g, 'walker', x, y);
    const b = put(g, 'walker', x, y + 40);
    const c = put(g, 'walker', x - 120, y);
    const cBefore = c.s;
    run(g, RULES.herGrace * 0.8);
    assert.equal(g.integrity, RULES.integrity - 1);
    assert.ok(g.monsters.length >= 1);
    assert.ok(!g.monsters.includes(a) || !g.monsters.includes(b));
    assert.ok(c.s < cBefore + c.speed * RULES.herGrace * 0.8 - 20, 'o de perto foi empurrado');
  });
});

describe('Guardiã: pulso', () => {
  it('elimina o que está no raio e deixa o de fora', () => {
    const g = newGame();
    quiet(g);
    g.x = 700;
    g.y = 500;
    const R = pulseRadius(g);
    const near = put(g, 'walker', 700 + R * 0.7, 500);
    const far = put(g, 'walker', 700 + R + 80, 500 + 300);
    assert.equal(firePulse(g), true);
    run(g, RULES.pulseTime + 0.05);
    assert.equal(g.monsters.includes(near), false);
    assert.equal(g.monsters.includes(far), true);
    assert.equal(g.pulse, null, 'é curto');
    assert.equal(currentPulseRadius(g), 0);
  });

  it('não dispara de novo até recarregar, e avisa quando fica pronto', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    put(g, 'walker', 500, 30);
    assert.equal(firePulse(g), true);
    assert.equal(firePulse(g), false);
    assert.ok(g.events.some((e) => e.kind === 'pulseDenied'));
    run(g, RULES.pulseCooldown - 0.2);
    assert.equal(firePulse(g), false);
    run(g, 0.3);
    assert.ok(g.events.some((e) => e.kind === 'pulseReady'));
    assert.equal(g.pulseCd, 0);
    assert.equal(firePulse(g), true);
  });

  it('vale um toque só no cascudo', () => {
    const g = newGame();
    quiet(g);
    g.x = 700;
    g.y = 500;
    const m = put(g, 'tough', 700 + RULES.pulseStart * unit(g) * 0.5, 500);
    firePulse(g);
    run(g, RULES.pulseTime + 0.05);
    // o orbe está longe do cascudo depois do recuo: só o pulso o tocou
    assert.equal(m.hp, RULES.kinds.tough.hp - 1);
    assert.ok(g.monsters.includes(m));
  });

  it('não gasta a carga no respiro entre ondas, sem monstrinho na tela', () => {
    const g = newGame();
    assert.ok(g.spawnIn > 0);
    assert.equal(firePulse(g), false);
    assert.equal(g.pulseCd, 0);
  });
});

describe('Guardiã: combo e placar', () => {
  it('eliminações em sequência rápida multiplicam; a janela vencida zera', () => {
    const g = newGame();
    quiet(g);
    g.x = 700;
    g.y = 300;
    const killOne = () => {
      put(g, 'walker', g.x, g.y);
      step(g, IDLE, DT);
    };
    const base = RULES.kinds.walker.points;
    killOne();
    killOne();
    assert.equal(g.streak, 2);
    assert.equal(g.score, base * 2);
    killOne();
    assert.equal(g.streak, RULES.comboAt);
    assert.equal(g.score, base * 2 + base * comboMult(RULES.comboAt));
    assert.ok(g.events.some((e) => e.kind === 'combo' && e.streak === RULES.comboAt));
    assert.equal(comboMult(1000), RULES.comboMaxMult);
    run(g, RULES.comboWindow + 0.1);
    assert.equal(g.streak, 0);
    killOne();
    assert.equal(g.streak, 1);
    assert.equal(g.bestStreak, RULES.comboAt);
  });

  it('levar um toque zera a sequência', () => {
    const g = newGame();
    quiet(g);
    g.x = 700;
    g.y = 300;
    put(g, 'walker', g.x, g.y);
    step(g, IDLE, DT);
    assert.equal(g.streak, 1);
    moveOrbFar(g);
    put(g, 'walker', g.her.x - 20, g.her.y + 100);
    run(g, 0.4);
    assert.equal(g.streak, 0);
    assert.equal(g.comboLeft, 0);
  });

  it('limpar a onda sobe de nível, com bônus maior se ninguém a tocou', () => {
    const g = newGame();
    quiet(g);
    g.left = 0;
    g.spawnIn = 0;
    const score = g.score;
    step(g, IDLE, DT);
    assert.equal(g.level, 2);
    assert.equal(g.left, waveCount(2));
    const up = g.events.find((e) => e.kind === 'levelUp');
    assert.ok(up && up.kind === 'levelUp' && up.flawless);
    assert.equal(g.score, score + RULES.waveBonus + RULES.flawlessBonus);
    assert.ok(g.spawnIn > 0 && g.banner > 0, 'tem respiro');
    // agora com um toque
    g.left = 0;
    g.monsters = [];
    g.flawless = false;
    g.events = [];
    const before = g.score;
    step(g, IDLE, DT);
    assert.equal(g.score, before + RULES.waveBonus * 2);
  });

  it('não sobe de nível com monstrinho vivo', () => {
    const g = newGame();
    quiet(g);
    g.left = 0;
    moveOrbFar(g);
    put(g, 'walker', 500, 30);
    step(g, IDLE, DT);
    assert.equal(g.level, 1);
  });

  it('nascem até o teto de simultâneos', () => {
    const g = newGame();
    g.left = 50;
    g.spawnIn = 0;
    moveOrbFar(g);
    g.her = { x: 5000, y: 5000, width: 1, height: 1 };
    const rng = mulberry32(8);
    for (let i = 0; i < 60 * 40; i++) {
      step(g, IDLE, DT, rng);
      g.monsters.forEach((m) => {
        m.s = Math.min(m.s, 1);
      });
      assert.ok(g.monsters.length <= maxAlive(g.level));
    }
    assert.equal(g.monsters.length, maxAlive(g.level));
  });
});

describe('Guardiã: fases', () => {
  it('nada anda antes de começar, na pausa nem depois do fim', () => {
    const l = arenaLayout(1920, 1050, SCREENS[0].her, Infinity);
    const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
    assert.equal(g.phase, 'start');
    assert.equal(firePulse(g), false);
    step(g, { ...IDLE, left: true }, 1);
    assert.equal(g.time, 0);
    startMatch(g);
    assert.equal(g.phase, 'playing');
    assert.ok(g.events.some((e) => e.kind === 'start'));
    run(g, RULES.firstBreak + 2);
    const count = g.monsters.length;
    assert.ok(count > 0);
    togglePause(g);
    assert.equal(g.phase, 'paused');
    const m = g.monsters[0];
    const s = m.s;
    const t = g.time;
    step(g, { ...IDLE, left: true }, DT);
    assert.equal(firePulse(g), false);
    assert.equal(m.s, s);
    assert.equal(g.time, t);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    step(g, IDLE, DT);
    assert.ok(m.s > s);
  });

  it('um quadro enorme não faz ninguém saltar', () => {
    const g = newGame();
    quiet(g);
    moveOrbFar(g);
    const m = put(g, 'walker', 500, 40);
    step(g, IDLE, 5);
    assert.ok(m.s <= m.speed * RULES.maxDt + 1e-6);
  });

  it('recomeçar zera tudo', () => {
    const g = newGame();
    g.score = 500;
    g.level = 7;
    g.integrity = 1;
    g.kills = 12;
    g.streak = 4;
    g.bestStreak = 9;
    g.pulseCd = 3;
    put(g, 'walker', 500, 40);
    startMatch(g);
    assert.equal(g.score, 0);
    assert.equal(g.level, 1);
    assert.equal(g.integrity, RULES.integrity);
    assert.equal(g.kills, 0);
    assert.equal(g.streak, 0);
    assert.equal(g.bestStreak, 0);
    assert.equal(g.pulseCd, 0);
    assert.equal(g.monsters.length, 0);
    assert.equal(g.left, waveCount(1));
  });

  it('a janela crescendo depois de montar recoloca o orbe e o placar', () => {
    const small = arenaLayout(300, 400, { x: 0, y: 0, ...SIZE }, Infinity);
    const g = createGame(small.arena.width, small.arena.height, herBody(small.her), small.hudBox);
    const big = arenaLayout(1920, 1050, ANYWHERE[3].her, Infinity);
    resizeGame(g, big.arena.width, big.arena.height, herBody(big.her), big.hudBox);
    assert.equal(g.width, 1920);
    assert.deepEqual(g.hud, big.hudBox);
    assert.ok(boxDistance(g.x, g.y, g.her) >= RULES.orbRadius - 0.01);
    startMatch(g);
    resizeGame(g, 800, 700, herBody({ x: 300, y: 100, ...SIZE }), big.hudBox);
    assert.ok(g.x <= 800 && g.y <= 700);
    assert.ok(boxDistance(g.x, g.y, g.her) >= RULES.orbRadius - 0.01);
  });
});

describe('Guardiã: jogabilidade', () => {
  /** Piloto automático pela API do motor: joga com as mesmas teclas de uma pessoa, olhando a cada `react` s. */
  function makeBot(g: Game, react = 0, usePulse = true) {
    let wait = 0;
    let target: Monster | null = null;
    const r = RULES.orbRadius;
    const eta = (m: Monster) => boxDistance(m.x, m.y, g.her) / Math.max(1, m.speed);
    const clear = (ax: number, ay: number, bx: number, by: number) => {
      for (let k = 0.05; k <= 1; k += 0.05) {
        if (boxDistance(ax + (bx - ax) * k, ay + (by - ay) * k, g.her) < r) {
          return false;
        }
      }
      return true;
    };
    /** Caminho mais curto em volta do corpo dela (direto, por um canto ou por dois); devolve o próximo ponto. */
    const route = (tx: number, ty: number): [number, number] => {
      if (clear(g.x, g.y, tx, ty)) {
        return [tx, ty];
      }
      const pad = r + 24;
      const b = g.her;
      const corners = (
        [
          [b.x - pad, b.y - pad],
          [b.x + b.width + pad, b.y - pad],
          [b.x - pad, b.y + b.height + pad],
          [b.x + b.width + pad, b.y + b.height + pad],
        ] as [number, number][]
      ).filter(([x, y]) => x >= r && y >= r && x <= g.width - r && y <= g.height - r);
      let best: [number, number] = [tx, ty];
      let bestD = Infinity;
      const near = ([x, y]: [number, number]) => Math.hypot(x - g.x, y - g.y) < 30;
      for (const c of corners) {
        const toC = near(c) || clear(g.x, g.y, c[0], c[1]);
        if (!toC) {
          continue;
        }
        const d0 = Math.hypot(c[0] - g.x, c[1] - g.y);
        if (clear(c[0], c[1], tx, ty) && d0 + Math.hypot(tx - c[0], ty - c[1]) < bestD) {
          bestD = d0 + Math.hypot(tx - c[0], ty - c[1]);
          best = near(c) ? [tx, ty] : c;
        }
        for (const c2 of corners) {
          if (c2 !== c && clear(c[0], c[1], c2[0], c2[1]) && clear(c2[0], c2[1], tx, ty)) {
            const d = d0 + Math.hypot(c2[0] - c[0], c2[1] - c[1]) + Math.hypot(tx - c2[0], ty - c2[1]);
            if (d < bestD) {
              bestD = d;
              best = near(c) ? c2 : c;
            }
          }
        }
      }
      return best;
    };
    return (dt: number): Input => {
      wait -= dt;
      if (wait <= 0 || !target || target.dead) {
        wait = react;
        target = null;
        let score = Infinity;
        for (const m of g.monsters) {
          // o mais urgente, com um empurrão para o que está perto do orbe
          const v = eta(m) + Math.hypot(m.x - g.x, m.y - g.y) / 900;
          if (v < score) {
            score = v;
            target = m;
          }
        }
      }
      if (usePulse && g.pulseCd <= 0 && g.monsters.length > 0) {
        const R = pulseRadius(g);
        const around = g.monsters.filter((m) => Math.hypot(m.x - g.x, m.y - g.y) < R).length;
        const danger = g.monsters.some((m) => eta(m) < 0.6 && Math.hypot(m.x - g.x, m.y - g.y) < R);
        if (around >= 3 || danger) {
          firePulse(g);
        }
      }
      if (!target) {
        // sem alvo, espera ao lado dela
        const hx = g.her.x + g.her.width / 2;
        const hy = g.her.y + g.her.height / 2;
        const toCenter = Math.atan2(g.height / 2 - hy, g.width / 2 - hx);
        const [tx, ty] = route(
          hx + Math.cos(toCenter) * (g.her.width / 2 + 60),
          hy + Math.sin(toCenter) * (g.her.height / 2 + 60),
        );
        return steer(tx, ty);
      }
      // intercepta: mira um pouco à frente, no caminho dele
      const lead = Math.min(0.5, Math.hypot(target.x - g.x, target.y - g.y) / 900);
      const [tx, ty] = route(
        target.x + target.ux * target.speed * lead,
        target.y + target.uy * target.speed * lead,
      );
      return steer(tx, ty);
    };
    function steer(tx: number, ty: number): Input {
      const px = g.x + g.vx / RULES.orbDrag;
      const py = g.y + g.vy / RULES.orbDrag;
      const dead = 10;
      return { left: px > tx + dead, right: px < tx - dead, up: py > ty + dead, down: py < ty - dead };
    }
  }

  function play(s: Screen, seed: number, untilLevel: number, react = 0, usePulse = true, seconds = 60 * 12) {
    const g = newGame(s);
    const rng = mulberry32(seed * 31);
    const bot = makeBot(g, react, usePulse);
    for (let i = 0; i < seconds * 60 && g.phase === 'playing' && g.level < untilLevel; i++) {
      step(g, bot(DT), DT, rng);
    }
    return g;
  }

  it('o piloto automático passa da estreia de todos os tipos, nas três telas e com ela no meio', () => {
    const goal = RULES.darterFrom + 1;
    for (const s of ANYWHERE) {
      let best = 0;
      for (let seed = 1; seed <= 4 && best < goal; seed++) {
        best = Math.max(best, play(s, seed, goal).level);
      }
      assert.ok(best >= goal, `${s.name}: chegou só ao nível ${best}, precisava de ${goal}`);
    }
  });

  it('o primeiro nível é folgado: até um piloto lento, sem pulso, o passa sem perder muito', () => {
    for (const s of ANYWHERE) {
      const g = play(s, 3, 2, 0.35, false);
      assert.ok(g.level >= 2, `${s.name}: não passou do nível 1`);
      assert.ok(
        g.integrity >= RULES.integrity - 1,
        `${s.name}: perdeu ${RULES.integrity - g.integrity} no primeiro nível`,
      );
    }
  });

  it('sem jogador, ela cai: cada um que chega machuca, e a partida termina', () => {
    for (const s of ANYWHERE) {
      const g = newGame(s);
      moveOrbFar(g);
      const rng = mulberry32(6);
      for (let i = 0; i < 60 * 120 && g.phase === 'playing'; i++) {
        step(g, IDLE, DT, rng);
      }
      assert.equal(g.phase, 'over', s.name);
      assert.equal(g.integrity, 0);
      assert.equal(g.level, 1, `${s.name}: não dá para subir de nível sem jogar`);
    }
  });

  describe('Guardiã nas telas do portal', () => {
    it('em toda tela, o piloto automático passa da estreia de todos os tipos, e um lento passa o nível 1', async () => {
      const { LANDSCAPE_SCREENS, PORTRAIT_SCREENS } = await import('../shared/screens');
      const goal = RULES.darterFrom + 1;
      for (const s of [...LANDSCAPE_SCREENS, ...PORTRAIT_SCREENS]) {
        let best = 0;
        for (let seed = 1; seed <= 4 && best < goal; seed++) {
          best = Math.max(best, play(s, seed, goal).level);
        }
        assert.ok(best >= goal, `${s.name}: chegou só ao nível ${best}, precisava de ${goal}`);
        const slow = play(s, 3, 2, 0.35, false);
        assert.ok(
          slow.level >= 2 && slow.integrity >= RULES.integrity - 1,
          `${s.name}: o piloto lento sofreu no nível 1`,
        );
      }
    });

    it('arrastando o dedo (steerTo), o orbe chega no ponto e para perto dele', async () => {
      const { LANDSCAPE_SCREENS } = await import('../shared/screens');
      for (const s of LANDSCAPE_SCREENS) {
        const g = newGame(s);
        quiet(g);
        // do canto de cima oposto a ela até o meio da tela
        g.x = RULES.orbRadius + 40;
        g.y = g.height - RULES.orbRadius - 40;
        const tx = g.width * 0.45;
        const ty = g.height * 0.35;
        for (let t = 0; t < 3; t += DT) {
          step(g, steerTo(g, tx, ty), DT);
        }
        assert.ok(
          Math.hypot(g.x - tx, g.y - ty) < 30,
          `${s.name}: orbe em (${g.x.toFixed(0)}, ${g.y.toFixed(0)}), alvo (${tx}, ${ty})`,
        );
      }
    });
  });

  it('a dificuldade alcança até o piloto automático: a partida não dura para sempre', () => {
    for (const s of SCREENS) {
      const g = play(s, 2, 1000, 0, true, 60 * 30);
      assert.equal(g.phase, 'over', `${s.name}: sobreviveu até o nível ${g.level}`);
      assert.ok(g.level > RULES.darterFrom, `${s.name}: caiu cedo demais, no nível ${g.level}`);
    }
  });
});

describe('Guardiã pela idade', () => {
  const at = (age?: number) => {
    const s = SCREENS[0];
    const l = arenaLayout(s.width, s.height, s.her, Infinity);
    const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox, ageTuning(age));
    startMatch(g);
    return g;
  };

  it('aos 6 anos (e mais ainda aos 4) os monstrinhos andam mais devagar e nascem mais espaçados; sem idade ou com 7+, como sempre', () => {
    const base = at();
    assert.deepEqual(base.tuning, ageTuning(undefined));
    for (const age of [7, 9]) {
      assert.equal(monsterSpeed(at(age), 'walker'), monsterSpeed(base, 'walker'));
      assert.equal(spawnGap(at(age)), spawnGap(base));
    }
    const six = at(6);
    const four = at(4);
    assert.deepEqual(six.tuning, ageTuning(6), 'a partida nova guarda o ajuste');
    for (const kind of ['walker', 'tough', 'darter'] as MonsterKind[]) {
      assert.ok(monsterSpeed(six, kind) < monsterSpeed(base, kind), `${kind} aos 6`);
      assert.ok(
        monsterSpeed(four, kind) < monsterSpeed(six, kind) &&
          monsterSpeed(four, kind) <= monsterSpeed(base, kind) * 0.7,
        `${kind} aos 4`,
      );
    }
    assert.ok(spawnGap(six) > spawnGap(base) && spawnGap(four) > spawnGap(six));
    // o monstrinho criado já sai com a velocidade da idade
    const m = addMonster(four, 'walker', 0, 0, 500, 500, mulberry32(1));
    assert.equal(m.speed, monsterSpeed(four, 'walker'));
  });
});
