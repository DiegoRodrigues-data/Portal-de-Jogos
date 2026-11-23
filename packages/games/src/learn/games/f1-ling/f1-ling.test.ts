import { GAME_BY_ID } from '@portal/shared';
import { describe, expect, it } from 'vitest';

import { seeded } from '../../gen';
import { checkGame, variety } from '../../validate';
import { ALL_FIGS, ALL_WORDS } from './data';
import { MINIMAL_PAIRS } from './escrita';
import { F1_LING_DEFS } from './index';

describe('jogos f1-ling', () => {
  it('são 13, com ficha no catálogo', () => {
    expect(F1_LING_DEFS).toHaveLength(13);
    for (const def of F1_LING_DEFS) expect(GAME_BY_ID[def.id], def.id).toBeTruthy();
  });

  it('cada palavra tem uma figura só, sem repetir', () => {
    expect(new Set(ALL_WORDS).size).toBe(ALL_WORDS.length);
    expect(new Set(ALL_FIGS).size).toBe(ALL_FIGS.length);
  });

  it('a fábrica tem pares de palavras para todos os níveis', () => {
    expect(MINIMAL_PAIRS.filter((p) => p.pos === 0).length).toBeGreaterThan(15);
    expect(MINIMAL_PAIRS.filter((p) => p.pos > 0).length).toBeGreaterThan(15);
  });

  for (const def of F1_LING_DEFS) {
    describe(def.id, () => {
      it('todo item é respondível e coerente', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('tem variedade em cada nível', () => {
        for (let level = 1; level <= def.levels; level++) {
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
        }
      });
      it('o gerador é puro (mesma semente, mesmos itens)', () => {
        for (let level = 1; level <= def.levels; level++) {
          const a = def.generate(level, seeded(level), { age: 7, used: new Set() });
          const b = def.generate(level, seeded(level), { age: 7, used: new Set() });
          expect(a).toEqual(b);
        }
      });
      it('todo item tem dica', () => {
        const rng = seeded(42);
        for (let level = 1; level <= def.levels; level++) {
          for (let i = 0; i < 20; i++) {
            const item = def.generate(level, rng, { age: 7, used: new Set(), name: 'ANA' });
            expect(item.hint, `${item.key}`).toBeTruthy();
          }
        }
      });
    });
  }
});
