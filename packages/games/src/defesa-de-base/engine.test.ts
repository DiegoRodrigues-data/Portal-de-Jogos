// Testes do motor da Defesa de Base. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  aimAngle,
  aimAt,
  baseTop,
  createGame,
  Game,
  inBox,
  Input,
  maxAliveAt,
  missileSpeedAt,
  mostDangerous,
  resizeGame,
  RULES,
  segmentCrossesBox,
  spawnEveryAt,
  startMatch,
  step,
  timeToImpact,
  togglePause,
  waveSizeAt,
} from './engine';

// as três telas do roteiro: 1920×1050 com ela à direita e à esquerda, e 1440×900
const SCREENS = {
  'larga, ela à direita': { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  'larga, ela à esquerda': { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  '1440×900': { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
};
type Screen = (typeof SCREENS)[keyof typeof SCREENS];
const MAIN = SCREENS['larga, ela à direita'];
const IDLE: Input = { left: false, right: false, fire: false };

function scene(s: Screen = MAIN) {
  const l = arenaLayout(s.width, s.height, s.her);
  return { width: l.arena.width, height: l.arena.height, her: l.her, hudBox: l.hudBox };
}

function fresh(s: Screen = MAIN): Game {
  const a = scene(s);
  return createGame(a.width, a.height, a.her, a.hudBox);
}

function match(s: Screen = MAIN): Game {
  const g = fresh(s);
  startMatch(g);
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input = IDLE, rng = mulberry32(7)) {
  const events: string[] = [];
  for (let t = 0; t < seconds && g.phase === 'playing'; t += 1 / 60) {
    step(g, input, 1 / 60, rng);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

/** Um míssil em (x, y) descendo a `vy` px/s (parado com 0), mirando a base logo abaixo. */
function missileAt(g: Game, x: number, y: number, vy = 0) {
  g.missiles.push({ x, y, vx: 0, vy, sx: x, sy: 0, tx: x, ty: baseTop(g), atHer: false });
}

/** Sem novas ondas nem mísseis sorteados atrapalhando. */
function quiet(g: Game) {
  g.waveActive = true;
  g.waveSize = 1e9;
  g.nextSpawnAt = 1e9;
}

// Atirador automático simples: mira no míssil mais perigoso que o cano alcança, com
// antecipação (onde ele vai estar quando o tiro chegar), e atira quando está mirado.
function autoGunner(g: Game): Input {
  const byDanger = [...g.missiles].sort((a, b) => timeToImpact(a) - timeToImpact(b));
  const v = RULES.shellSpeed * g.height;
  for (const m of byDanger) {
    let x = m.x;
    let y = m.y;
    for (let k = 0; k < 3; k++) {
      const t = Math.hypot(x - g.cannon.x, y - g.cannon.y) / v;
      x = m.x + m.vx * t;
      y = m.y + m.vy * t;
    }
    const a = aimAngle(g, x, y);
    if (Math.abs(a) > RULES.maxAngle - 0.02 || y > g.cannon.y - 20) {
      continue;
    }
    const err = a - g.cannon.angle;
    return { left: err < -0.015, right: err > 0.015, fire: Math.abs(err) < 0.03 };
  }
  return IDLE;
}

describe('Defesa de Base', () => {
  it('começa na tela inicial, parado, com a base e o canhão na faixa livre dela', () => {
    for (const s of Object.values(SCREENS)) {
      const g = fresh(s);
      assert.equal(g.phase, 'start');
      run(g, 1, { left: true, right: false, fire: true });
      assert.equal(g.cannon.angle, 0);
      assert.equal(g.shells.length, 0);
      assert.equal(g.cannon.y, baseTop(g));
      assert.equal(g.cannon.x, (g.baseLeft + g.baseRight) / 2);
      // a base vai até ela, sem entrar embaixo dela
      const herLeft = g.her.x;
      const herRight = g.her.x + g.her.width;
      assert.ok(g.baseRight <= herLeft || g.baseLeft >= herRight, `base ${g.baseLeft}..${g.baseRight}`);
      assert.ok(g.baseRight - g.baseLeft > g.width * 0.6);
    }
  });

  it('o canhão gira devagar no começo, acelera e para no limite angular (que alcança os cantos de cima)', () => {
    const g = match();
    quiet(g);
    run(g, 0.1, { left: false, right: true, fire: false });
    const slow = g.cannon.angle;
    assert.ok(slow > 0 && slow < RULES.turnSpeed.max * 0.1, `ângulo ${slow}`);
    run(g, 3, { left: false, right: true, fire: false });
    assert.equal(g.cannon.angle, RULES.maxAngle);
    run(g, 3, { left: true, right: false, fire: false });
    assert.equal(g.cannon.angle, -RULES.maxAngle);
    for (const s of Object.values(SCREENS)) {
      const h = fresh(s);
      assert.ok(
        Math.abs(aimAngle(h, 0, 0)) < RULES.maxAngle && Math.abs(aimAngle(h, h.width, 0)) < RULES.maxAngle,
      );
    }
  });

  it('segurar espaço dispara em sequência, no intervalo mínimo, na direção do cano; o tiro some ao sair', () => {
    const g = match();
    quiet(g);
    g.cannon.angle = 0.5;
    run(g, 1, { left: false, right: false, fire: true });
    assert.equal(g.shots, Math.ceil(1 / RULES.fireEvery));
    for (const s of g.shells) {
      assert.ok(Math.abs(Math.atan2(s.vx, -s.vy) - 0.5) < 1e-9, 'tiro fora da direção do cano');
    }
    run(g, 3);
    assert.equal(g.shells.length, 0);
  });

  it('o tiro que toca um míssil vira explosão, e a explosão destrói em cadeia (pontos crescentes e combo)', () => {
    const g = match();
    quiet(g);
    const x = g.cannon.x;
    // um míssil na linha do tiro, mais três encadeados acima dele
    missileAt(g, x, 600);
    missileAt(g, x + 45, 580);
    missileAt(g, x + 85, 550);
    missileAt(g, x + 125, 520);
    missileAt(g, x - 400, 100); // longe: sobrevive
    const events = run(g, 0.02, { left: false, right: false, fire: true });
    events.push(...run(g, 0.6));
    assert.equal(g.shots, 1);
    assert.equal(g.shotHits, 1);
    events.push(...run(g, 1.5));
    assert.equal(g.kills, 4);
    assert.equal(g.bestChain, 4);
    assert.equal(g.score, RULES.missilePoints * (1 + 2 + 3 + 4));
    assert.ok(Number.isInteger(g.score));
    assert.equal(events.filter((e) => e === 'hit').length, 4);
    assert.equal(events.filter((e) => e === 'combo').length, 1);
    assert.equal(g.missiles.length, 1);
    assert.equal(g.explosions.length, 0, 'a explosão some');
  });

  it('o tiro rápido não atravessa o míssil entre dois quadros', () => {
    const g = match();
    quiet(g);
    missileAt(g, g.cannon.x, 300);
    for (let i = 0; i < 40 && g.shotHits === 0; i++) {
      step(g, { left: false, right: false, fire: true }, 0.05, mulberry32(1));
    }
    assert.equal(g.shotHits, 1);
  });

  it('o tiro que passa raspando explode ali (espoleta) e a explosão pega o míssil; longe demais, passa direto', () => {
    const g = match();
    quiet(g);
    missileAt(g, g.cannon.x + RULES.missileRadius + RULES.shellRadius + 12, 500);
    missileAt(g, g.cannon.x - RULES.fuse - 30, 300);
    run(g, 0.02, { left: false, right: false, fire: true });
    run(g, 1.5);
    assert.equal(g.kills, 1);
    assert.equal(g.missiles.length, 1);
    assert.ok(g.missiles[0].x < g.cannon.x, 'o míssil longe sobreviveu');
  });

  it('míssil na base tira 20 (lifeLost), míssil nela tira 25 (struck); integridade zero encerra a partida', () => {
    const g = match();
    quiet(g);
    missileAt(g, g.baseLeft + 50, baseTop(g) - 5, 200);
    const base = run(g, 0.5);
    assert.ok(base.includes('lifeLost') && !base.includes('struck'));
    assert.equal(g.integrity, RULES.integrity - RULES.baseDamage);
    assert.equal(g.segmentHits[0], 1);
    const b = g.body;
    g.missiles.push({
      x: b.x + b.width / 2,
      y: b.y - 10,
      vx: 0,
      vy: 200,
      sx: 0,
      sy: 0,
      tx: b.x + b.width / 2,
      ty: b.y + 100,
      atHer: true,
    });
    const her = run(g, 0.5);
    assert.ok(her.includes('struck') && !her.includes('lifeLost'));
    assert.equal(g.integrity, RULES.integrity - RULES.baseDamage - RULES.herDamage);
    assert.deepEqual([g.baseHits, g.herHits], [1, 1]);
    for (let i = 0; i < 3; i++) {
      missileAt(g, g.baseLeft + 100 + i * 120, baseTop(g) - 5, 200);
    }
    const end = run(g, 0.5);
    assert.ok(end.includes('over'));
    assert.equal(g.phase, 'over');
    assert.equal(g.integrity, 0);
  });

  it('nada nasce sob o placar; os mísseis da base não passam atrás dela, e os outros miram nela', () => {
    for (const [name, s] of Object.entries(SCREENS)) {
      let atHer = 0;
      let atBase = 0;
      for (const seed of [1, 2, 3, 4]) {
        const g = match(s);
        g.wave = 4;
        const rng = mulberry32(seed);
        let most = 0;
        for (let t = 0; t < 40 && g.phase === 'playing'; t += 1 / 60) {
          const before = g.missiles.length;
          step(g, IDLE, 1 / 60, rng);
          if (g.missiles.length > before) {
            const m = g.missiles[g.missiles.length - 1];
            assert.ok(
              m.sy < 0 && m.sx >= RULES.spawnMargin && m.sx <= g.width - RULES.spawnMargin,
              `${name}: nasceu fora do topo`,
            );
            assert.ok(!segmentCrossesBox(m.sx, m.sy, m.tx, m.ty, g.hudBox), `${name}: passa sob o placar`);
            if (m.atHer) {
              atHer += 1;
              assert.ok(inBox(m.tx, m.ty, g.body), `${name}: míssil dela mirando fora dela`);
            } else {
              atBase += 1;
              assert.ok(
                m.tx >= g.baseLeft && m.tx <= g.baseRight && m.ty === baseTop(g),
                `${name}: alvo fora da base`,
              );
              assert.ok(!segmentCrossesBox(m.sx, m.sy, m.tx, m.ty, g.her), `${name}: passa atrás dela`);
            }
          }
          most = Math.max(most, g.missiles.length);
        }
        assert.ok(most >= 2 && most <= maxAliveAt(4, g.density), `${name}: ${most} ao mesmo tempo`);
      }
      // uns 30% nela, o resto na base
      assert.ok(atHer > 0 && atBase > atHer, `${name}: ${atHer} nela, ${atBase} na base`);
    }
  });

  it('cada onda tem mais mísseis e mais rápidos, com teto, e a densidade acompanha a largura da tela', () => {
    assert.ok(waveSizeAt(2) > waveSizeAt(1) && missileSpeedAt(2) > missileSpeedAt(1));
    assert.ok(maxAliveAt(3) > maxAliveAt(1) && spawnEveryAt(3) < spawnEveryAt(1));
    assert.equal(waveSizeAt(999), Math.round(RULES.waveSize.max));
    assert.equal(missileSpeedAt(999), RULES.missileSpeed.max);
    assert.equal(maxAliveAt(999), RULES.maxAlive.max);
    // tela mais larga: mais mísseis por onda, mais juntos; por pixel de base, parecido (um pouco
    // menos na larga, que o canhão é um só: RULES.density.power)
    const wide = fresh(SCREENS['larga, ela à direita']);
    const small = fresh(SCREENS['1440×900']);
    assert.ok(wide.density > small.density);
    assert.ok(waveSizeAt(3, wide.density) > waveSizeAt(3, small.density));
    const perWidth = (g: Game) => waveSizeAt(3, g.density) / (g.baseRight - g.baseLeft);
    const ratio = perWidth(wide) / perWidth(small);
    assert.ok(ratio > 0.8 && ratio <= 1, `densidade muito diferente: ${ratio}`);
    assert.ok(spawnEveryAt(3, wide.density) < spawnEveryAt(3, small.density));
    // primeiros segundos justos: nada nasce antes do fim do intervalo inicial, e um míssil da onda 1 leva mais de 10 s para cair
    const g = match();
    run(g, RULES.firstBreak - 0.1);
    assert.equal(g.missiles.length, 0);
    assert.ok(1 / (missileSpeedAt(1) * (1 + RULES.missileSpeed.spread)) > 10);
  });

  it('limpar a onda dá bônus, abre o intervalo com a faixa e sobe de onda', () => {
    const g = match();
    g.waveActive = true;
    g.waveSize = 1;
    g.spawned = 1;
    const events = run(g, 0.05);
    assert.ok(events.includes('levelUp'));
    assert.equal(g.wave, 2);
    assert.equal(g.score, RULES.waveBonus);
    assert.equal(g.waveActive, false);
    run(g, RULES.waveBreak + 0.1);
    assert.equal(g.waveActive, true);
    assert.equal(g.waveSize, waveSizeAt(2, g.density));
  });

  it('pausado, tudo congela (canhão, mísseis, tiros, explosões e cronômetros) e retoma sem perder nada', () => {
    const g = match();
    run(g, 4, { left: false, right: true, fire: true });
    togglePause(g);
    const snapshot = JSON.stringify(g);
    for (let i = 0; i < 60; i++) {
      step(g, { left: true, right: false, fire: true }, 1 / 60);
    }
    assert.equal(JSON.stringify(g), snapshot);
    togglePause(g);
    run(g, 0.2);
    assert.ok(g.time > 4);
  });

  it('o míssil mais perigoso é o que chega primeiro ao alvo', () => {
    const g = match();
    missileAt(g, 300, 200, 80);
    missileAt(g, 500, 700, 40); // mais baixo, mas lento
    missileAt(g, 700, 800, 200);
    assert.equal(mostDangerous(g), g.missiles[2]);
  });

  it('redimensionar mantém tudo na mesma proporção e recoloca a base e o canhão', () => {
    const g = match();
    missileAt(g, 960, 300, 50);
    const small = scene(SCREENS['1440×900']);
    resizeGame(g, small.width, small.height, small.her, small.hudBox);
    assert.equal(g.missiles[0].x, 960 * (1440 / 1920));
    assert.ok(g.baseRight <= small.her.x);
    assert.equal(g.cannon.x, (g.baseLeft + g.baseRight) / 2);
    assert.equal(g.cannon.y, 900 - RULES.baseHeight);
  });

  it('jogabilidade: um atirador automático simples passa das três primeiras ondas nas três telas; sem atirar, cai', () => {
    for (const [name, s] of Object.entries(SCREENS)) {
      for (const seed of [1, 2, 3, 4]) {
        const g = match(s);
        const rng = mulberry32(seed);
        for (let t = 0; t < 300 && g.phase === 'playing' && g.wave < 4; t += 1 / 60) {
          step(g, autoGunner(g), 1 / 60, rng);
        }
        assert.ok(
          g.wave >= 4,
          `${name}, semente ${seed}: parou na onda ${g.wave}, integridade ${g.integrity}`,
        );
        assert.ok(g.integrity >= 60, `${name}, semente ${seed}: integridade ${g.integrity}`);
      }
      let herHits = 0;
      let baseHits = 0;
      for (const seed of [1, 2, 3]) {
        const lazy = match(s);
        run(lazy, 120, IDLE, mulberry32(seed));
        assert.equal(lazy.phase, 'over', name);
        assert.equal(lazy.integrity, 0);
        assert.ok(lazy.wave <= 2, `${name}: sem atirar chegou à onda ${lazy.wave}`);
        herHits += lazy.herHits;
        baseHits += lazy.baseHits;
      }
      assert.ok(herHits > 0 && baseHits > 0, `${name}: acertos nela ${herHits}, na base ${baseHits}`);
    }
  });

  it('nova partida zera tudo', () => {
    const g = match();
    g.score = 500;
    g.integrity = 20;
    g.wave = 4;
    g.segmentHits[2] = 3;
    missileAt(g, 10, 10);
    g.phase = 'over';
    startMatch(g);
    assert.equal(g.phase, 'playing');
    assert.deepEqual(
      [g.score, g.integrity, g.wave, g.missiles.length, g.kills, g.segmentHits[2]],
      [0, RULES.integrity, 1, 0, 0, 0],
    );
  });
});

describe('Defesa de Base nas telas do portal', () => {
  it('em toda tela deitada o atirador automático passa das três primeiras ondas', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      for (const seed of [1, 2, 3]) {
        const g = match(s);
        const rng = mulberry32(seed);
        for (let t = 0; t < 300 && g.phase === 'playing' && g.wave < 4; t += 1 / 60) {
          step(g, autoGunner(g), 1 / 60, rng);
          assert.ok(g.cannon.x > 0 && g.cannon.x < g.width, `${s.name}: canhão fora`);
        }
        assert.ok(
          g.wave >= 4,
          `${s.name}, semente ${seed}: parou na onda ${g.wave}, integridade ${g.integrity}`,
        );
      }
    }
  });

  it('tocar no céu: o canhão gira até o ponto na velocidade de sempre e atira; fora do alcance, vai ao limite', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      const g = match(s);
      quiet(g);
      const target = { x: g.cannon.x + g.height * 0.4, y: g.cannon.y - g.height * 0.5 };
      let shots = 0;
      let frames = 0;
      for (; frames < 240 && shots === 0; frames++) {
        step(g, aimAt(g, target.x, target.y), 1 / 60, mulberry32(1));
        shots += g.events.filter((e) => e.kind === 'shot').length;
        g.events = [];
      }
      assert.ok(shots > 0, `${s.name}: não atirou`);
      assert.ok(Math.abs(aimAngle(g, target.x, target.y) - g.cannon.angle) < 0.05, `${s.name}: não mirou`);
      // levou o tempo de girar com as setas (nada de mira instantânea)
      assert.ok(frames > 10, `${s.name}: girou rápido demais (${frames} quadros)`);
      // ponto rente ao chão, bem ao lado: para no limite do cano
      for (let i = 0; i < 240; i++) {
        step(g, aimAt(g, g.width * 2, g.cannon.y - 1), 1 / 60, mulberry32(1));
      }
      assert.ok(Math.abs(g.cannon.angle - RULES.maxAngle) < 1e-9);
    }
  });
});
