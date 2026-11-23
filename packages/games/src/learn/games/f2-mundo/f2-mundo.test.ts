import { describe, expect, it } from 'vitest';

import { seeded } from '../../gen';
import { checkGame, variety } from '../../validate';
import { F2_MUNDO_DEFS } from '.';
import { minBlocks } from './logica';
import { type Board, isMate, legalMoves, MATE_FALLBACK, mateItem, play, san } from './xadrez';

describe('jogos f2-mundo', () => {
  for (const def of F2_MUNDO_DEFS) {
    describe(def.id, () => {
      it('todo item é válido', () => {
        expect(checkGame(def)).toEqual([]);
      });
      for (let level = 1; level <= def.levels; level++) {
        it(`nível ${level} tem variedade`, () => {
          expect(variety(def, level)).toBeGreaterThanOrEqual(3);
        });
      }
    });
  }
});

const board = (rows: string[]): Board => rows.map((r) => [...r]);

describe('mini-xadrez: o lance certo é mate de verdade', () => {
  it('posição fixa (mate do corredor)', () => {
    const it0 = MATE_FALLBACK();
    if (it0.visual?.kind !== 'chess') throw new Error('sem tabuleiro');
    const b = board(it0.visual.rows);
    const moves = legalMoves(b, 'w');
    const byName = (n: string) => moves.find((m) => san(b, m) === n)!;
    expect(isMate(play(b, byName('Ta8')), 'b')).toBe(true);
    expect(isMate(play(b, byName('Ta7')), 'b')).toBe(false);
  });
  it('posições geradas: só a resposta dá mate', () => {
    const rng = seeded(42);
    for (let i = 0; i < 25; i++) {
      const item = mateItem(rng);
      if (item.visual?.kind !== 'chess') throw new Error('sem tabuleiro');
      const b = board(item.visual.rows);
      const moves = legalMoves(b, 'w');
      item.options.forEach((o, k) => {
        const m = moves.find((x) => san(b, x) === o.text);
        expect(m, `${item.key} ${o.text}`).toBeTruthy();
        expect(isMate(play(b, m!), 'b'), `${item.key} ${o.text}`).toBe(k === item.answer);
      });
    }
  });
});

describe('robô 2: o limite de blocos sempre dá para cumprir', () => {
  it('maxBlocks ≥ menor programa', () => {
    const def = F2_MUNDO_DEFS.find((d) => d.id === 'robo-guara-2')!;
    for (const level of [4, 6]) {
      const rng = seeded(level);
      for (let i = 0; i < 30; i++) {
        const it = def.generate(level, rng, { age: 9, used: new Set() });
        if (it.mold !== 'robot') throw new Error('esperava robô');
        const g = { cols: it.cols, rows: it.rows, walls: new Set(it.walls.map((w) => `${w[0]},${w[1]}`)) };
        expect(minBlocks(g, it.start, it.facing ?? 0, it.goal)).toBeLessThanOrEqual(it.maxBlocks ?? 14);
      }
    }
  });
});
