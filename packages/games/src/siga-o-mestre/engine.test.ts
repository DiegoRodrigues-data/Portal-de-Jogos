// Testes do motor do Siga o Mestre. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import { ageTuning } from '../shared/age';
import {
  createGame,
  Game,
  Pad,
  padAt,
  padBoxes,
  padSpan,
  PADS,
  press,
  RULES,
  startMatch,
  step,
  stepTimeAt,
  togglePause,
} from './engine';

const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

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

describe('Siga o Mestre nas telas do portal', () => {
  it('em toda tela (deitada e em pé) os quatro botões cabem, ficam fora dela e são grandes para o dedo', () => {
    for (const s of PORTAL_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const span = padSpan(l.arena.width, s.height, l.her, l.free);
      const boxes = padBoxes(span, s.height);
      for (const b of Object.values(boxes)) {
        assert.ok(
          b.x >= 0 && b.y >= 0 && b.x + b.width <= l.arena.width && b.y + b.height <= s.height,
          `${s.name}: botão fora da tela`,
        );
        assert.ok(!overlaps(b, l.her), `${s.name}: botão atrás dela`);
        assert.ok(b.width >= 80, `${s.name}: botão pequeno (${b.width})`);
      }
      // o progresso e a barra de tempo também ficam fora dela
      const below = { x: span.x, y: boxes.down.y + boxes.down.height, width: span.width, height: 60 };
      assert.ok(
        !overlaps(below, l.her) && below.y + below.height <= s.height,
        `${s.name}: progresso atrás dela`,
      );
    }
  });

  it('o toque no meio de cada botão aperta ele, e o vão entre dois não aperta os dois', () => {
    for (const s of PORTAL_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const boxes = padBoxes(padSpan(l.arena.width, s.height, l.her, l.free), s.height);
      for (const p of PADS) {
        const b = boxes[p];
        assert.equal(padAt(boxes, b.x + b.width / 2, b.y + b.height / 2), p);
        assert.equal(
          padAt(boxes, b.x - 1, b.y + b.height / 2) === p ||
            padAt(boxes, b.x - 1, b.y + b.height / 2) === null,
          true,
        );
      }
      assert.equal(padAt(boxes, -100, -100), null);
    }
  });

  it('jogável por toque: tocando nos botões na ordem certa, a partida avança sem perder vida', () => {
    for (const s of PORTAL_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const boxes = padBoxes(padSpan(l.arena.width, s.height, l.her, l.free), s.height);
      const g = createGame();
      const rng = mulberry32(11);
      startMatch(g, rng);
      for (let round = 0; round < 9; round++) {
        untilInput(g);
        for (const pad of [...g.sequence]) {
          const b = boxes[pad];
          const at = padAt(boxes, b.x + b.width * 0.9, b.y + b.height * 0.1);
          assert.ok(at, `${s.name}: toque não pegou o botão`);
          press(g, at!, rng);
        }
      }
      assert.equal(g.rounds, 9, s.name);
      assert.equal(g.lives, RULES.lives, s.name);
    }
  });
});

describe('Siga o Mestre pela idade', () => {
  it('aos 4 anos cada gesto fica mais tempo na tela e sobra mais tempo para responder; sem idade, como sempre', () => {
    const adult = createGame();
    const kid = createGame(ageTuning(4));
    startMatch(adult, mulberry32(1));
    startMatch(kid, mulberry32(1));
    assert.deepEqual(adult.tuning, ageTuning(undefined));
    assert.deepEqual(kid.tuning, ageTuning(4), 'a partida nova guarda o ajuste');
    assert.equal(stepTimeAt(1), RULES.stepTime);
    assert.ok(stepTimeAt(1, kid.tuning) >= RULES.stepTime * 1.4);
    // o mesmo gesto, mais tempo aceso para quem tem 4 anos
    for (const g of [adult, kid]) {
      while (g.stage === 'lead') {
        step(g, 0.05);
      }
    }
    assert.ok(kid.lit!.ttl > adult.lit!.ttl * 1.4, `${kid.lit!.ttl} × ${adult.lit!.ttl}`);
    assert.ok(
      stepTimeAt(1, ageTuning(6)) > stepTimeAt(1) &&
        stepTimeAt(1, ageTuning(6)) < stepTimeAt(1, ageTuning(4)),
    );
    assert.equal(stepTimeAt(3, ageTuning(8)), stepTimeAt(3));
  });
});
