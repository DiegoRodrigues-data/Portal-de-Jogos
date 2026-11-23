// Testes das medidas comuns das telas do portal (área do jogo, barra e botões de toque).
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import {
  dpadArrow,
  dpadButtonSize,
  hostLayout,
  PORTAL_CONTROLS,
  touchButtonSize,
  touchZones,
} from './screens';

describe('touchZones', () => {
  it('dois botões em cada canto, do tamanho máximo, com folga: como os jogos calculavam', () => {
    const z = touchZones(1920, 1050, 1);
    assert.deepEqual(z.left, { x: 0, y: 1050 - 100, width: 188, height: 100 });
    assert.deepEqual(z.right, { x: 1920 - 188, y: 1050 - 100, width: 188, height: 100 });
    assert.equal(z.strip, 100);
    assert.deepEqual(z.bar, {
      x: 1920 - PORTAL_CONTROLS.bar.width,
      y: 0,
      width: PORTAL_CONTROLS.bar.width,
      height: PORTAL_CONTROLS.bar.height,
    });
  });

  it('na área reduzida (celular), os botões cobrem mais pixels do jogo', () => {
    const { width, height, scale } = hostLayout(844, 390);
    const z = touchZones(width, height, scale);
    assert.ok(Math.abs(z.left!.width - 188 / scale) < 1e-9 && Math.abs(z.left!.height - 100 / scale) < 1e-9);
    assert.ok(Math.abs(z.left!.y + z.left!.height - height) < 1e-9);
  });

  it('um botão, nenhum, três (duas fileiras) e a cruz direcional', () => {
    const z = touchZones(1000, 800, 1, { left: 0, right: 1 });
    assert.equal(z.left, null);
    assert.deepEqual(z.right, { x: 1000 - 100, y: 700, width: 100, height: 100 });
    const three = touchZones(1000, 800, 1, { left: 3 }).left!;
    assert.equal(three.height, 14 + 76 * 2 + 12 + 10);
    const pad = touchZones(1000, 800, 1, { left: 'dpad', right: 0 });
    const side = 3 * dpadButtonSize(76) + 2 * PORTAL_CONTROLS.dpadGap;
    assert.deepEqual(pad.left, {
      x: 0,
      y: 800 - (14 + side + 10),
      width: 14 + side + 10,
      height: 14 + side + 10,
    });
    assert.equal(pad.right, null);
    assert.equal(pad.strip, 14 + side + 10);
  });

  it('em pixels da arena, sem folga e com o tamanho exato do botão', () => {
    const size = touchButtonSize(844, 390);
    const z = touchZones(1385, 640, 390 / 640, { size, clear: 0, at: { x: 20, y: 0 } });
    assert.equal(z.left!.x, -20);
    assert.ok(Math.abs(z.left!.width - (14 + size * 2 + 12) / (390 / 640)) < 1e-9);
  });

  it('o botão de toque e a cruz têm tamanho de dedo em qualquer tela', () => {
    assert.equal(touchButtonSize(1920, 1050), 76);
    assert.equal(touchButtonSize(320, 568), 56);
    assert.ok(dpadButtonSize(56) >= 44);
  });
});

describe('dpadArrow', () => {
  it('a seta segue a direção do dedo; no miolo, nenhuma', () => {
    assert.equal(dpadArrow(0, -30, 10), 'ArrowUp');
    assert.equal(dpadArrow(0, 30, 10), 'ArrowDown');
    assert.equal(dpadArrow(-30, 5, 10), 'ArrowLeft');
    assert.equal(dpadArrow(30, -5, 10), 'ArrowRight');
    assert.equal(dpadArrow(3, 3, 10), null);
  });
});
