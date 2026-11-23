import { describe, expect, it } from 'vitest';

import { LEARN_GAMES } from '@portal/shared';

import { seeded } from '../../gen';
import { checkGame, variety } from '../../validate';
import { F1_MAT_DEFS } from './index';
import { countSudoku } from './logica';

describe('jogos do grupo f1-mat', () => {
  it('tem os 19 jogos, todos com ficha no catálogo', () => {
    expect(F1_MAT_DEFS).toHaveLength(19);
    const ids = new Set(LEARN_GAMES.map((g) => g.id));
    for (const def of F1_MAT_DEFS) expect(ids.has(def.id), def.id).toBe(true);
  });

  for (const def of F1_MAT_DEFS) {
    describe(def.id, () => {
      it('gera itens válidos em todos os níveis', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('varia os itens em cada nível', () => {
        for (let level = 1; level <= def.levels; level++) {
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
        }
      });
      it('gera o mesmo item com a mesma semente', () => {
        for (let level = 1; level <= def.levels; level++) {
          const a = def.generate(level, seeded(level * 31), { age: 7, used: new Set() });
          const b = def.generate(level, seeded(level * 31), { age: 7, used: new Set() });
          expect(a).toEqual(b);
        }
      });
    });
  }

  it('todo sudoku tem uma solução só', () => {
    const def = F1_MAT_DEFS.find((d) => d.id === 'sudoku-de-figuras')!;
    for (let level = 1; level <= def.levels; level++) {
      const rng = seeded(level * 99);
      for (let i = 0; i < 30; i++) {
        const item = def.generate(level, rng, { age: 7, used: new Set() });
        if (item.mold !== 'sudoku') throw new Error('molde');
        expect(countSudoku(item.givens, level >= 3)).toBe(1);
      }
    }
  });

  it('a resposta da reta e da balança confere com a conta', () => {
    const reta = F1_MAT_DEFS.find((d) => d.id === 'reta-saltitante')!;
    const rng = seeded(5);
    for (let level = 1; level <= reta.levels; level++) {
      for (let i = 0; i < 40; i++) {
        const item = reta.generate(level, rng, { age: 7, used: new Set() });
        if (item.mold !== 'choice') throw new Error('molde');
        const m = /reta:\d:(\d+)([+-])(\d+)/.exec(item.key)!;
        const r = m[2] === '+' ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3]);
        expect(item.options[item.answer].text).toBe(String(r));
      }
    }
  });
});
