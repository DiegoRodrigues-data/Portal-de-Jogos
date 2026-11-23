// Testes do motor do Siga o Mestre. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { createGame, Game, Pad, padBoxes, PADS, press, RULES, startMatch, step, stepTimeAt, togglePause } from './engine';

const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

const run = (g: Game, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(g, 1 / 60);
  }
};
const untilInput = (g: Game) => {
  for (let i = 0; i < 6000 && g.phase === 'playing' && g.stage !== 'input'; i++) {
    step(g, 1 / 60);
  }
};

describe('Siga o Mestre', () => {
  it('mostra a sequência inteira, um gesto por vez, antes da sua vez', () => {
    const g = createGame();
    startMatch(g, mulberry32(1));
    const seq = [...g.sequence];
    untilInput(g);
    const shown = g.events.filter((e) => e.kind === 'show').map((e) => (e as { pad: Pad }).pad);
    assert.deepEqual(shown, seq);
    assert.equal(g.stage, 'input');
    assert.equal(g.index, 0);
  });

  it('ignora teclas enquanto ela mostra', () => {
    const g = createGame();
    startMatch(g, mulberry32(2));
    press(g, g.sequence[0]);
    assert.equal(g.score, 0);
    assert.equal(g.lives, RULES.lives);
  });

  it('um acerto completo faz a sequência crescer sem mudar o começo', () => {
    const g = createGame();
    startMatch(g, mulberry32(3));
    const before = [...g.sequence];
    untilInput(g);
    for (const pad of before) {
      press(g, pad, mulberry32(9));
    }
    assert.equal(g.sequence.length, before.length + 1);
    assert.deepEqual(g.sequence.slice(0, before.length), before);
    assert.equal(g.rounds, 1);
    assert.equal(g.stage, 'feedback');
  });

  it('errar custa uma vida e repete a mesma sequência; sem vidas, acaba', () => {
    const g = createGame();
    startMatch(g, mulberry32(4));
    const seq = [...g.sequence];
    for (let life = RULES.lives; life > 0; life--) {
      untilInput(g);
      assert.deepEqual(g.sequence, seq);
      const wrong = PADS.find((p) => p !== g.sequence[0])!;
      press(g, wrong);
      assert.equal(g.lives, life - 1);
    }
    assert.equal(g.phase, 'over');
    assert.ok(g.events.some((e) => e.kind === 'over'));
  });

  it('deixar o tempo acabar também custa uma vida', () => {
    const g = createGame();
    startMatch(g, mulberry32(5));
    untilInput(g);
    run(g, RULES.inputTime + 0.1);
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(g.events.some((e) => e.kind === 'wrong' && e.timeout));
  });

  it('a pausa congela o tempo', () => {
    const g = createGame();
    startMatch(g, mulberry32(6));
    untilInput(g);
    togglePause(g);
    run(g, RULES.inputTime * 3);
    assert.equal(g.lives, RULES.lives);
    togglePause(g);
    assert.equal(g.phase, 'playing');
  });

  it('jogável: quem repete certo sobe de nível e o passo nunca passa do mínimo', () => {
    const g = createGame();
    const rng = mulberry32(7);
    startMatch(g, rng);
    for (let round = 0; round < 24; round++) {
      untilInput(g);
      for (const pad of [...g.sequence]) {
        press(g, pad, rng);
      }
    }
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.rounds, 24);
    assert.equal(g.level, 1 + Math.floor(24 / RULES.roundsPerLevel));
    assert.ok(stepTimeAt(100) >= RULES.minStepTime);
    assert.ok(RULES.minStepTime >= 0.5, 'o passo mínimo ainda dá para ver');
  });

  it('os botões cabem na tela e não ficam atrás dela', () => {
    for (const s of SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const boxes = Object.values(padBoxes(l.free, s.height));
      for (const b of boxes) {
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= s.width && b.y + b.height <= s.height);
        assert.ok(!overlaps(b, l.her));
        assert.ok(b.width >= 80, 'grande o bastante para ler');
      }
    }
  });
});
