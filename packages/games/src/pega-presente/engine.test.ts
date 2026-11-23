// Testes do motor do Pega-Presente. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box, herBody } from '../shared/layout';
import { ageTuning } from '../shared/age';
import { mulberry32 } from '../shared/random';
import {
  ballistics,
  bombClearance,
  capLevel,
  createGame,
  EngineEvent,
  Game,
  gapFor,
  gravityFor,
  hopLimit,
  Input,
  Item,
  ItemKind,
  moveBasket,
  multiplier,
  reachIn,
  resizeGame,
  RULES,
  startMatch,
  steerTo,
  step,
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
];
const DT = 1 / 60;
const IDLE: Input = { left: false, right: false };

function layoutOf(screen: { width: number; height: number; her: Box }) {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  return { width: l.arena.width, height: l.arena.height, body: herBody(l.her), hud: l.hudBox };
}
function newGame(screen: { width: number; height: number; her: Box } = SCREENS[0], seed = 1): Game {
  const l = layoutOf(screen);
  const g = createGame(l.width, l.height, l.body, l.hud);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}
/** Item prestes a cruzar a boca da cesta em `x`. Sem arremessos novos enquanto testa. */
function dropAt(g: Game, kind: ItemKind, x: number): Item {
  g.plan = null;
  const it: Item = {
    id: g.nextId++,
    kind,
    x,
    y: g.catchY - 1,
    vx: 0,
    vy: 300,
    gravity: 0,
    tx: x,
    landAt: g.time,
    passed: false,
    born: g.time,
    spin: 0,
  };
  g.items.push(it);
  return it;
}
function runUntilGone(g: Game, it: Item) {
  for (let i = 0; i < 120 && g.items.includes(it) && g.phase === 'playing'; i++) {
    step(g, IDLE, DT);
  }
}
const eventsOf = (g: Game, kind: EngineEvent['kind']) => g.events.filter((e) => e.kind === kind);

/** Percorre uma partida sem morrer nem pontuar, no nível dado, entregando cada arremesso novo. */
function eachThrow(
  g: Game,
  level: number,
  frames: number,
  seed: number,
  visit: (it: Item, frame: number) => void,
  each?: (it: Item) => void,
) {
  const rng = mulberry32(seed);
  g.level = level;
  let seen = 0;
  for (let f = 0; f < frames; f++) {
    g.lives = RULES.maxLives - (f % 200 < 100 ? 0 : 1); // às vezes falta vida, para sair coração
    g.level = level;
    g.levelCaught = 0;
    step(g, IDLE, DT, rng);
    assert.equal(g.phase, 'playing');
    for (const it of g.items) {
      if (it.id > seen) {
        seen = it.id;
        visit(it, f);
      }
      each?.(it);
    }
    g.events.length = 0;
  }
}

// Piloto automático que joga pelas teclas e só enxerga cada item depois do tempo de reação.
function pilot(g: Game, dodge = true): Input {
  return pilotKeys(g, goalOf(g, dodge));
}

/** Para onde o piloto quer levar a cesta: o próximo item bom, esperando a bomba passar. */
function goalOf(g: Game, dodge = true): number {
  const seen = g.items
    .filter((it) => !it.passed && g.time - it.born >= RULES.reaction)
    .sort((a, b) => a.landAt - b.landAt);
  const next = seen.find((it) => it.kind !== 'bomb');
  let goal = next ? next.tx : g.basketX;
  const zone = RULES.basketHalf + RULES.bombPad + 14;
  for (const b of seen) {
    if (!dodge || b.kind !== 'bomb' || (next && b.landAt > next.landAt)) {
      continue;
    }
    const lo = Math.min(g.basketX, goal) - zone;
    const hi = Math.max(g.basketX, goal) + zone;
    if (b.tx >= lo && b.tx <= hi) {
      // espera do lado de cá até a bomba passar
      const side = Math.sign(g.basketX - b.tx) || 1;
      const near = b.tx + side * zone;
      goal = near < g.laneMin || near > g.laneMax ? b.tx - side * zone : near;
    }
  }
  return goal;
}

function pilotKeys(g: Game, goal: number): Input {
  const dist = goal - g.basketX;
  if (Math.abs(dist) < 10) {
    return IDLE;
  }
  const toward = g.basketV * dist > 0;
  if (toward && (g.basketV * g.basketV) / (2 * RULES.basketBrake) >= Math.abs(dist)) {
    return IDLE;
  }
  return { left: dist < 0, right: dist > 0 };
}

describe('Pega-Presente', () => {
  it('a cesta nasce no vão livre, fora do corpo dela e da tela', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      const { body, width } = layoutOf(s);
      assert.ok(g.laneMin - RULES.basketHalf >= 0);
      assert.ok(g.laneMax + RULES.basketHalf <= width);
      assert.ok(g.basketX >= g.laneMin && g.basketX <= g.laneMax);
      if (g.herRight) {
        assert.ok(g.laneMax + RULES.basketHalf <= body.x);
      } else {
        assert.ok(g.laneMin - RULES.basketHalf >= body.x + body.width);
      }
    }
  });

  it('o item sai das mãos dela, no topo do corpo', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      const { body } = layoutOf(s);
      let first: Item | null = null;
      const rng = mulberry32(5);
      for (let i = 0; i < 600 && !first; i++) {
        step(g, IDLE, DT, rng);
        first = g.items[0] ?? null;
      }
      assert.ok(first, 'nenhum arremesso');
      assert.ok(first!.y >= body.y && first!.y <= body.y + body.height * 0.3, `saiu de y=${first!.y}`);
      const edge = g.herRight ? body.x : body.x + body.width;
      assert.ok(
        Math.abs(first!.x - edge) <= RULES.itemRadius + 40,
        `saiu de x=${first!.x}, o corpo termina em ${edge}`,
      );
    }
  });

  it('o arco é balístico: chega à boca da cesta no ponto e na hora marcados, para qualquer item', () => {
    for (const s of SCREENS) {
      const g = newGame(s, 3);
      const rng = mulberry32(9);
      const checked = new Set<number>();
      const landed = new Map<number, { x: number; time: number; tx: number; landAt: number }>();
      for (let f = 0; f < 60 * 40; f++) {
        g.lives = RULES.maxLives;
        g.basketX = -1000; // nada é pego: todos passam pela boca
        step(g, IDLE, DT, rng);
        for (const it of g.items) {
          if (it.passed && !checked.has(it.id)) {
            checked.add(it.id);
            landed.set(it.id, { x: it.x, time: g.time, tx: it.tx, landAt: it.landAt });
          }
        }
      }
      assert.ok(landed.size > 10);
      for (const v of landed.values()) {
        assert.ok(Math.abs(v.time - v.landAt) <= 2 * DT, `chegou em ${v.time}, marcado ${v.landAt}`);
        assert.ok(Math.abs(v.x - v.tx) <= 40, `chegou em x=${v.x}, marcado ${v.tx}`);
      }
    }
  });

  it('geometria: nada sai da tela, passa atrás dela ou sobe até o placar', () => {
    for (const s of SCREENS) {
      for (const level of [1, 6, capLevel()]) {
        const g = newGame(s, level);
        const { body, width, height, hud } = layoutOf(s);
        const r = RULES.itemRadius;
        let count = 0;
        eachThrow(
          g,
          level,
          60 * 60,
          11 + level,
          () => count++,
          (it) => {
            assert.ok(it.x - r >= -0.01 && it.x + r <= width + 0.01, `x=${it.x} fora da tela`);
            assert.ok(it.y - r >= 0, `y=${it.y} acima da tela`);
            assert.ok(it.y <= height, `y=${it.y} abaixo da tela`);
            assert.ok(it.tx >= g.laneMin && it.tx <= g.laneMax, `cai em ${it.tx}, fora do vão`);
            if (g.herRight) {
              assert.ok(it.x + r <= body.x + 0.01, `x=${it.x} atrás dela`);
            } else {
              assert.ok(it.x - r >= body.x + body.width - 0.01, `x=${it.x} atrás dela`);
            }
            assert.ok(it.y - r >= hud.y + hud.height, `y=${it.y} sob o placar`);
          },
        );
        assert.ok(count > 15, `poucos arremessos (${count})`);
      }
    }
  });

  it('ela no alto da tela: os arcos continuam dentro, sem subir além do topo', () => {
    const s = { width: 1920, height: 1050, her: { x: 1540, y: 0, width: 360, height: 525 } };
    const g = newGame(s, 4);
    let count = 0;
    eachThrow(
      g,
      1,
      60 * 30,
      2,
      () => count++,
      (it) => {
        assert.ok(it.y - RULES.itemRadius >= 0, `y=${it.y}`);
        assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
      },
    );
    assert.ok(count > 5);
  });

  it('sem vão livre (ela ocupa a tela): não quebra e nada vira NaN', () => {
    const s = { width: 400, height: 500, her: { x: 10, y: 0, width: 380, height: 500 } };
    const g = newGame(s, 2);
    const rng = mulberry32(2);
    for (let f = 0; f < 60 * 20 && g.phase === 'playing'; f++) {
      step(g, { left: f % 2 === 0, right: f % 2 === 1 }, DT, rng);
      assert.ok(Number.isFinite(g.basketX));
      for (const it of g.items) {
        assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
      }
    }
  });

  it('a janela que cresce depois de montar refaz a geometria e centra a cesta', () => {
    const l = layoutOf(SCREENS[0]);
    const g = createGame(
      400,
      600,
      { x: 40, y: 0, width: 310, height: 498 },
      { x: 96, y: 0, width: 304, height: 200 },
    );
    resizeGame(g, l.width, l.height, l.body, l.hud);
    assert.equal(g.catchY, l.height - RULES.basketRim);
    assert.equal(g.basketX, (g.laneMin + g.laneMax) / 2);
    startMatch(g, mulberry32(1));
    // na partida, encolher só traz a cesta para dentro
    g.basketX = g.laneMax;
    resizeGame(
      g,
      800,
      700,
      { x: 500, y: 200, width: 280, height: 500 },
      { x: 0, y: 0, width: 304, height: 200 },
    );
    assert.ok(g.basketX <= g.laneMax);
    assert.equal(g.phase, 'playing');
  });

  it('a cesta acelera de leve, tem teto de velocidade e freia ao soltar', () => {
    const g = newGame();
    g.plan = null;
    g.basketX = g.laneMax;
    moveBasket(g, { left: true, right: false }, DT);
    assert.ok(Math.abs(g.basketV + RULES.basketAccel * DT) < 1e-6, 'não sai em velocidade máxima');
    for (let i = 0; i < 60; i++) {
      moveBasket(g, { left: true, right: false }, DT);
      assert.ok(Math.abs(g.basketV) <= RULES.basketSpeed);
    }
    assert.equal(g.basketV, -RULES.basketSpeed);
    const before = g.basketX;
    let frames = 0;
    while (g.basketV !== 0 && frames < 120) {
      moveBasket(g, IDLE, DT);
      frames++;
    }
    assert.ok(frames <= Math.ceil((RULES.basketSpeed / RULES.basketBrake) * 60) + 1, 'demorou para parar');
    assert.ok(
      before - g.basketX <= (RULES.basketSpeed ** 2 / (2 * RULES.basketBrake)) * 1.2,
      'patinou demais',
    );
  });

  it('a cesta para nas pontas do vão, nos dois lados', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      g.plan = null;
      for (let i = 0; i < 300; i++) {
        moveBasket(g, { left: true, right: false }, DT);
      }
      assert.equal(g.basketX, g.laneMin);
      assert.equal(g.basketV, 0);
      for (let i = 0; i < 300; i++) {
        moveBasket(g, { left: false, right: true }, DT);
      }
      assert.equal(g.basketX, g.laneMax);
      assert.equal(g.basketV, 0);
    }
  });

  it('reachIn descreve a cesta real', () => {
    for (const t of [0.1, 0.25, 0.5, 1]) {
      const g = newGame(SCREENS[0]);
      g.plan = null;
      g.basketX = g.laneMax;
      const from = g.basketX;
      for (let i = 0; i < Math.round(t * 240); i++) {
        moveBasket(g, { left: true, right: false }, 1 / 240);
      }
      assert.ok(
        Math.abs(from - g.basketX - reachIn(t)) <= 12,
        `t=${t}: andou ${from - g.basketX}, reachIn ${reachIn(t)}`,
      );
    }
    assert.equal(reachIn(0), 0);
    assert.equal(reachIn(-1), 0);
  });

  it('pegar presente e estrela pontua; a estrela vale mais', () => {
    const g = newGame();
    runUntilGone(g, dropAt(g, 'gift', g.basketX));
    assert.equal(g.score, RULES.giftPoints);
    assert.equal(g.combo, 1);
    assert.equal(g.items.length, 0);
    runUntilGone(g, dropAt(g, 'star', g.basketX));
    assert.equal(g.score, RULES.giftPoints + RULES.starPoints);
    assert.equal(g.combo, 2);
    assert.ok(RULES.starPoints > RULES.giftPoints);
    assert.equal(g.lives, RULES.lives);
    assert.equal(eventsOf(g, 'catch').length, 2);
  });

  it('o combo multiplica os pontos e anuncia cada degrau', () => {
    const g = newGame();
    let expected = 0;
    for (let i = 1; i <= RULES.comboStep * (RULES.comboMax + 1); i++) {
      runUntilGone(g, dropAt(g, 'gift', g.basketX));
      expected += RULES.giftPoints * multiplier(i);
      g.level = 1;
    }
    const bonus = eventsOf(g, 'levelUp').reduce(
      (sum, e) => sum + RULES.levelBonus * (e as { level: number }).level,
      0,
    );
    assert.equal(g.score, expected + bonus);
    assert.equal(multiplier(RULES.comboStep), 2);
    assert.equal(multiplier(10000), RULES.comboMax);
    assert.equal(eventsOf(g, 'comboUp').length, RULES.comboMax + 1);
    assert.equal(g.bestCombo, RULES.comboStep * (RULES.comboMax + 1));
  });

  it('presente que cai custa uma vida e quebra o combo', () => {
    const g = newGame();
    g.combo = 7;
    const it = dropAt(g, 'gift', g.basketX > g.laneMin + 300 ? g.basketX - 300 : g.basketX + 300);
    runUntilGone(g, it);
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.combo, 0);
    assert.equal(g.score, 0);
    assert.deepEqual(eventsOf(g, 'dropped'), [{ kind: 'dropped', item: 'gift', costLife: true }]);
    assert.ok(g.hurt > 0);
  });

  it('estrela que cai não custa vida, mas quebra o combo', () => {
    const g = newGame();
    g.combo = 7;
    runUntilGone(g, dropAt(g, 'star', g.basketX + 300));
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.combo, 0);
    assert.deepEqual(eventsOf(g, 'dropped'), [{ kind: 'dropped', item: 'star', costLife: false }]);
  });

  it('pegar bomba custa uma vida; bomba que chega ao chão não custa nada', () => {
    const g = newGame();
    g.combo = 4;
    runUntilGone(g, dropAt(g, 'bomb', g.basketX + 300));
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.combo, 4, 'desviar não quebra o combo');
    assert.equal(eventsOf(g, 'fizzle').length, 1);
    runUntilGone(g, dropAt(g, 'bomb', g.basketX));
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.combo, 0);
    assert.equal(g.score, 0);
    assert.equal(eventsOf(g, 'bomb').length, 1);
  });

  it('coração devolve uma vida, sem passar do teto; cheio, vira bônus', () => {
    const g = newGame();
    g.lives = 1;
    runUntilGone(g, dropAt(g, 'heart', g.basketX));
    assert.equal(g.lives, 2);
    assert.equal(eventsOf(g, 'heal').length, 1);
    assert.equal(g.score, RULES.heartPoints);
    g.lives = RULES.maxLives;
    g.combo = 0;
    const before = g.score;
    runUntilGone(g, dropAt(g, 'heart', g.basketX));
    assert.equal(g.lives, RULES.maxLives);
    assert.equal(g.score - before, RULES.heartPoints + RULES.heartBonus);
  });

  it('coração que cai não custa vida', () => {
    const g = newGame();
    g.lives = 2;
    runUntilGone(g, dropAt(g, 'heart', g.basketX + 300));
    assert.equal(g.lives, 2);
  });

  it('coração é raro e só vem quando falta vida', () => {
    for (const lives of [RULES.maxLives, RULES.maxLives - 1]) {
      const g = newGame(SCREENS[0], 21);
      const rng = mulberry32(22);
      let total = 0;
      let hearts = 0;
      let lastHeart = -Infinity;
      let seen = 0;
      for (let f = 0; f < 60 * 400; f++) {
        g.lives = lives;
        g.level = 4;
        g.levelCaught = 0;
        step(g, IDLE, DT, rng);
        for (const it of g.items) {
          if (it.id > seen) {
            seen = it.id;
            total++;
            if (it.kind === 'heart') {
              hearts++;
              assert.ok(total - lastHeart > RULES.heartEvery, 'corações em seguida');
              lastHeart = total;
            }
          }
        }
        g.events.length = 0;
      }
      assert.ok(total > 100);
      if (lives === RULES.maxLives) {
        assert.equal(hearts, 0, 'coração com as vidas cheias');
      } else {
        assert.ok(hearts > 0, 'nenhum coração');
        assert.ok(hearts / total < 0.1, `coração demais: ${hearts}/${total}`);
      }
    }
  });

  it('fim de jogo: sem vidas acaba, avisa uma vez e congela a partida; recomeçar zera tudo', () => {
    const g = newGame();
    g.lives = 1;
    g.score = 123;
    runUntilGone(g, dropAt(g, 'bomb', g.basketX));
    assert.equal(g.phase, 'over');
    assert.equal(g.lives, 0);
    assert.equal(eventsOf(g, 'over').length, 1);
    const time = g.time;
    step(g, { left: true, right: false }, DT);
    assert.equal(g.time, time);
    assert.equal(g.score, 123);
    startMatch(g, mulberry32(2));
    assert.equal(g.phase, 'playing');
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.score, 0);
    assert.equal(g.level, 1);
    assert.equal(g.combo, 0);
    assert.equal(g.items.length, 0);
    assert.equal(g.time, 0);
  });

  it('a pausa congela tudo; tirar a pausa continua', () => {
    const g = newGame();
    const rng = mulberry32(6);
    for (let i = 0; i < 200; i++) {
      step(g, IDLE, DT, rng);
    }
    const it = g.items[0];
    assert.ok(it, 'sem item no ar');
    const y = it.y;
    const x = g.basketX;
    const time = g.time;
    togglePause(g);
    assert.equal(g.phase, 'paused');
    step(g, { left: true, right: false }, 1, rng);
    assert.equal(it.y, y);
    assert.equal(g.basketX, x);
    assert.equal(g.time, time);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    step(g, IDLE, DT, rng);
    assert.notEqual(it.y, y);
  });

  it('no início da tela nada anda', () => {
    const l = layoutOf(SCREENS[0]);
    const g = createGame(l.width, l.height, l.body, l.hud);
    step(g, { left: true, right: false }, 1);
    assert.equal(g.time, 0);
    assert.equal(g.items.length, 0);
    assert.equal(g.basketX, (g.laneMin + g.laneMax) / 2);
    togglePause(g);
    assert.equal(g.phase, 'start', 'não pausa antes de começar');
  });

  it('um quadro longo não atravessa a cesta', () => {
    const g = newGame();
    g.plan = null;
    const it = dropAt(g, 'gift', g.basketX);
    it.y = g.catchY - 4;
    it.vy = 20000;
    step(g, IDLE, 5);
    assert.ok(g.time <= RULES.maxDt);
    assert.equal(g.score, RULES.giftPoints);
    assert.equal(g.items.length, 0);
  });

  it('a estrela é mais rápida que o presente, e o coração mais lento, em todo nível', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      for (const level of [1, 5, capLevel()]) {
        const lift = RULES.liftShare * g.height;
        const gift = ballistics(g, gravityFor(level, 'gift', g.height), lift).flight;
        const star = ballistics(g, gravityFor(level, 'star', g.height), lift * RULES.starLift).flight;
        const heart = ballistics(g, gravityFor(level, 'heart', g.height), lift).flight;
        assert.ok(
          star < gift && gift < heart,
          `nível ${level}: estrela ${star}, presente ${gift}, coração ${heart}`,
        );
        assert.ok(star > RULES.reaction * 3, 'a estrela precisa dar tempo de ver');
      }
    }
  });

  it('a cadência e a queda sobem por nível, até um teto', () => {
    const cap = capLevel();
    for (let level = 1; level < cap; level++) {
      assert.ok(gapFor(level + 1) <= gapFor(level));
      assert.ok(gravityFor(level + 1, 'gift', 1000) >= gravityFor(level, 'gift', 1000));
    }
    assert.ok(gapFor(cap) < gapFor(1));
    assert.ok(gravityFor(cap, 'gift', 1000) > gravityFor(1, 'gift', 1000));
    assert.equal(gapFor(cap + 50), RULES.gapMin);
    assert.equal(gravityFor(cap + 50, 'gift', 1000), gravityFor(cap, 'gift', 1000));
  });

  it('sobe de nível a cada `perLevel` pegas, com bônus', () => {
    const g = newGame();
    for (let i = 0; i < RULES.perLevel; i++) {
      assert.equal(g.level, 1);
      runUntilGone(g, dropAt(g, 'gift', g.basketX));
    }
    assert.equal(g.level, 2);
    assert.equal(eventsOf(g, 'levelUp').length, 1);
    assert.ok(g.breath > 0, 'um respiro depois de subir');
  });

  it('sem bomba nos primeiros arremessos', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = newGame(SCREENS[seed % 3], seed);
      const kinds: ItemKind[] = [];
      eachThrow(g, 1, 60 * 12, seed, (it) => kinds.push(it.kind));
      assert.ok(kinds.length >= RULES.bombFromThrow);
      assert.ok(
        !kinds.slice(0, RULES.bombFromThrow).includes('bomb'),
        `semente ${seed}: ${kinds.slice(0, RULES.bombFromThrow)}`,
      );
    }
  });

  it('bombas seguidas têm limite, e há bombas de verdade no jogo', () => {
    const g = newGame(SCREENS[0], 31);
    let run = 0;
    let bombs = 0;
    eachThrow(g, capLevel(), 60 * 240, 32, (it) => {
      run = it.kind === 'bomb' ? run + 1 : 0;
      bombs += it.kind === 'bomb' ? 1 : 0;
      assert.ok(run <= RULES.maxBombRun, `${run} bombas seguidas`);
    });
    assert.ok(bombs > 10);
  });

  it('o próximo item é sempre alcançável: a cadeia cabe em hopLimit, sem chegadas fora de ordem', () => {
    for (const s of SCREENS) {
      for (const level of [1, 3, 6, capLevel(), capLevel() + 5]) {
        const g = newGame(s, level + 40);
        let lastX = g.basketX;
        let lastT = 0;
        let count = 0;
        eachThrow(g, level, 60 * 90, level, (it) => {
          const dt = it.landAt - lastT;
          assert.ok(
            dt >= RULES.gapMin * (1 - RULES.gapJitter) - 1e-6,
            `${s.name} nível ${level}: chegadas a ${dt}s`,
          );
          if (it.kind === 'bomb') {
            assert.ok(Math.abs(it.tx - lastX) >= bombClearance() - 1e-6, 'bomba em cima do último ponto');
          } else {
            const hop = Math.abs(it.tx - lastX);
            assert.ok(hop <= hopLimit(dt) + 1e-6, `${s.name} nível ${level}: salto de ${hop} em ${dt}s`);
            lastX = it.tx;
          }
          lastT = it.landAt;
          count++;
        });
        assert.ok(count > 30, `poucos arremessos (${count})`);
      }
    }
  });

  it('hopLimit é a física de verdade: a cesta chega a tempo mesmo vindo embalada ao contrário', () => {
    const catchWidth = RULES.basketHalf + RULES.catchPad;
    const shortest = RULES.gapMin * (1 - RULES.gapJitter);
    // uma tela bem larga, para o salto inteiro caber sem bater na ponta do vão
    const wide = { width: 6000, height: 1050, her: { x: 5600, y: 525, width: 360, height: 525 } };
    for (const dt of [shortest, RULES.gapMin, 0.8, 1, gapFor(1), gapFor(1) * 1.2]) {
      const g = newGame(wide);
      g.plan = null;
      const hop = hopLimit(dt);
      g.basketX = g.laneMax - 300;
      g.basketV = RULES.basketSpeed;
      const target = g.basketX - hop;
      assert.ok(target >= g.laneMin);
      for (let i = 0; i < Math.round(dt / DT); i++) {
        // no tempo de reação solta a tecla e ainda desliza para o lado errado; depois volta
        moveBasket(g, { left: i * DT >= RULES.reaction, right: false }, DT);
      }
      // passar do alvo vale: bastava ter soltado a tecla antes
      assert.ok(
        g.basketX - target <= catchWidth,
        `dt=${dt}: faltaram ${g.basketX - target} para o alvo de ${hop}`,
      );
    }
  });

  it('com o intervalo mais curto ainda dá para andar um bom pedaço', () => {
    const dt = RULES.gapMin * (1 - RULES.gapJitter);
    assert.ok(hopLimit(dt) >= RULES.minHop, `${hopLimit(dt)}`);
    for (const s of SCREENS) {
      const g = newGame(s);
      const half = (g.laneMax - g.laneMin) / 2;
      assert.ok(
        hopLimit(gapFor(1)) >= half,
        `no nível 1 os saltos precisam cobrir o vão: ${hopLimit(gapFor(1))} contra ${half}`,
      );
    }
  });

  it('a bomba nunca pega quem acabou de apanhar o item anterior e ficou parado', () => {
    const reach = RULES.basketHalf + RULES.catchPad; // o mais longe que a cesta pode estar do ponto
    assert.ok(bombClearance() - reach > RULES.basketHalf + RULES.bombPad);
    for (const s of SCREENS) {
      const g = newGame(s, 50);
      let lastX = g.basketX;
      eachThrow(g, capLevel(), 60 * 90, 51, (it) => {
        if (it.kind === 'bomb') {
          for (const off of [-reach, 0, reach]) {
            assert.ok(Math.abs(it.tx - (lastX + off)) > RULES.basketHalf + RULES.bombPad);
          }
        } else {
          lastX = it.tx;
        }
      });
    }
  });

  it('o gesto de arremessar é espaçado: no máximo um a cada `gestureGap` s', () => {
    for (const s of SCREENS) {
      const g = newGame(s, 60);
      const rng = mulberry32(61);
      const times: number[] = [];
      let tossesAt = 0;
      for (let f = 0; f < 60 * 120; f++) {
        g.lives = RULES.maxLives;
        g.level = capLevel();
        g.levelCaught = 0;
        step(g, IDLE, DT, rng);
        for (const e of g.events) {
          if (e.kind === 'toss') {
            times.push(g.time);
            tossesAt++;
          }
        }
        g.events.length = 0;
      }
      assert.ok(tossesAt >= 120 / (RULES.gestureGap * 2), `gestos demais ou de menos: ${tossesAt}`);
      for (let i = 1; i < times.length; i++) {
        assert.ok(times[i] - times[i - 1] >= RULES.gestureGap - 1e-6, `gestos a ${times[i] - times[i - 1]}s`);
      }
    }
  });

  it('sem jogar, as vidas acabam: não dá para ganhar parado', () => {
    for (const s of SCREENS) {
      const g = newGame(s, 70);
      const rng = mulberry32(71);
      for (let f = 0; f < 60 * 120 && g.phase === 'playing'; f++) {
        step(g, IDLE, DT, rng);
      }
      assert.equal(g.phase, 'over', `${s.name}: sobreviveu parada`);
    }
  });

  it('jogável: o piloto chega ao nível máximo em todas as telas e segue vivo', () => {
    const cap = capLevel();
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 5; seed++) {
        const g = newGame(s, seed * 11);
        const rng = mulberry32(seed * 13);
        const minutes = 10;
        let cleanFrames = 0;
        for (let f = 0; f < 60 * 60 * minutes && g.phase === 'playing' && cleanFrames < 60 * 30; f++) {
          step(g, pilot(g), DT, rng);
          g.events.length = 0;
          if (g.level >= cap) {
            cleanFrames++; // meio minuto no ritmo máximo
          }
        }
        assert.equal(
          g.phase,
          'playing',
          `${s.name}, semente ${seed}: perdeu no nível ${g.level} com ${g.score} pontos`,
        );
        assert.ok(g.level >= cap, `${s.name}, semente ${seed}: parou no nível ${g.level}`);
        assert.ok(g.lives >= 1);
        assert.ok(g.bestCombo >= RULES.perLevel, `combo ${g.bestCombo}`);
      }
    }
  });

  it('steerTo leva a cesta até o dedo e para lá, sem passar do vão', () => {
    const g = newGame(SCREENS[2]);
    g.plan = null;
    for (const x of [g.laneMin + 40, g.laneMax - 40, -500, 1e5]) {
      for (let f = 0; f < 120; f++) {
        moveBasket(g, steerTo(g, x), DT);
      }
      const goal = Math.max(g.laneMin, Math.min(g.laneMax, x));
      assert.ok(Math.abs(g.basketX - goal) <= 12, `parou em ${g.basketX}, alvo ${goal}`);
      assert.equal(g.basketV, 0);
    }
  });

  it('as bombas ameaçam de verdade: quem só corre atrás dos itens acaba pegando alguma', () => {
    for (const s of SCREENS) {
      const g = newGame(s, 80);
      const rng = mulberry32(81);
      let bombs = 0;
      for (let f = 0; f < 60 * 60 * 3; f++) {
        g.lives = RULES.maxLives;
        g.level = capLevel();
        g.levelCaught = 0;
        step(g, pilot(g, false), DT, rng);
        bombs += eventsOf(g, 'bomb').length;
        g.events.length = 0;
      }
      assert.ok(bombs >= 3, `${s.name}: pegou só ${bombs} bombas sem desviar`);
    }
  });
});

describe('Pega-Presente nas telas do portal', () => {
  // o mesmo piloto, mas levando a cesta pelo dedo (steerTo), como no toque
  const touchPilot = (g: Game) => steerTo(g, goalOf(g));

  it('em toda tela deitada (computador, tablet, celular) a cesta cabe e o piloto pelo toque chega ao nível máximo', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    const cap = capLevel();
    for (const s of LANDSCAPE_SCREENS) {
      const { body, width } = layoutOf(s);
      for (let seed = 1; seed <= 3; seed++) {
        const g = newGame(s, seed * 17);
        assert.ok(
          g.laneMin - RULES.basketHalf >= 0 && g.laneMax + RULES.basketHalf <= width,
          `${s.name}: cesta fora da tela`,
        );
        assert.ok(
          g.herRight
            ? g.laneMax + RULES.basketHalf <= body.x
            : g.laneMin - RULES.basketHalf >= body.x + body.width,
          `${s.name}: cesta atrás dela`,
        );
        const rng = mulberry32(seed * 19);
        let cleanFrames = 0;
        for (let f = 0; f < 60 * 60 * 10 && g.phase === 'playing' && cleanFrames < 60 * 30; f++) {
          step(g, touchPilot(g), DT, rng);
          for (const it of g.items) {
            assert.ok(it.x >= 0 && it.x <= width && it.y <= s.height + 1, `${s.name}: item fora da tela`);
          }
          g.events.length = 0;
          if (g.level >= cap) {
            cleanFrames++;
          }
        }
        assert.equal(g.phase, 'playing', `${s.name}, semente ${seed}: perdeu no nível ${g.level}`);
        assert.ok(g.level >= cap, `${s.name}, semente ${seed}: parou no nível ${g.level}`);
      }
    }
  });
});

describe('Pega-Presente pela idade', () => {
  it('aos 4 anos os itens caem mais devagar e mais espaçados; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(gapFor(1, ageTuning(undefined)), gapFor(1));
    assert.equal(gravityFor(1, 'gift', 1000, ageTuning(8)), gravityFor(1, 'gift', 1000));
    assert.ok(gapFor(1, four) >= gapFor(1) * 1.4);
    const g = newGame();
    const lift = RULES.liftShare * g.height;
    const adult = ballistics(g, gravityFor(1, 'gift', g.height), lift).flight;
    const kid = ballistics(g, gravityFor(1, 'gift', g.height, four), lift).flight;
    assert.ok(Math.abs(kid - adult / four.pace) < 1e-9, `voo de ${kid} contra ${adult}`);
  });

  it('aos 4 anos a cadeia de arremessos continua ao alcance da cesta', () => {
    for (const s of SCREENS) {
      const l = layoutOf(s);
      const g = createGame(l.width, l.height, l.body, l.hud, ageTuning(4));
      startMatch(g, mulberry32(7));
      assert.deepEqual(g.tuning, ageTuning(4), 'a partida guarda o ajuste');
      let lastX = g.basketX;
      let lastT = 0;
      let count = 0;
      eachThrow(g, 1, 60 * 60, 7, (it) => {
        const dt = it.landAt - lastT;
        assert.ok(
          dt >= RULES.gapMin * ageTuning(4).time * (1 - RULES.gapJitter) - 1e-6,
          `${s.name}: chegadas a ${dt}s`,
        );
        if (it.kind !== 'bomb') {
          assert.ok(Math.abs(it.tx - lastX) <= hopLimit(dt) + 1e-6, `${s.name}: salto fora do alcance`);
          lastX = it.tx;
        }
        lastT = it.landAt;
        count++;
      });
      assert.ok(count > 15, `poucos arremessos (${count})`);
    }
  });
});
