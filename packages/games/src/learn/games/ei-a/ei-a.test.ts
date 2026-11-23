import { describe, expect, it } from 'vitest';

import { seeded } from '../../gen';
import { checkGame, variety } from '../../validate';
import { RHYMES, word, WORDS } from './data';
import { EI_A_DEFS } from './index';
import { meuNome } from './lin';

describe('jogos do grupo ei-a', () => {
  it('são 13, com ids únicos', () => {
    expect(EI_A_DEFS).toHaveLength(13);
    expect(new Set(EI_A_DEFS.map((d) => d.id)).size).toBe(13);
  });

  for (const def of EI_A_DEFS) {
    describe(def.id, () => {
      it('gera itens válidos em todos os níveis', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('tem variedade em cada nível', () => {
        for (let level = 1; level <= def.levels; level++) {
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
        }
      });
      it('partidas curtas e sem relógio (4–5 anos)', () => {
        expect(def.rounds).toBeGreaterThanOrEqual(5);
        expect(def.rounds).toBeLessThanOrEqual(6);
        expect(def.timed).toBeFalsy();
      });
    });
  }

  it('vocabulário: sílabas formam a palavra e toda rima existe', () => {
    for (const w of WORDS) expect(w.s.join(''), w.e).toBe(w.w);
    expect(new Set(WORDS.map((w) => w.w)).size).toBe(WORDS.length);
    expect(new Set(WORDS.map((w) => w.e)).size).toBe(WORDS.length);
    for (const g of RHYMES) {
      expect(g.words.length, g.end).toBeGreaterThanOrEqual(2);
      for (const w of g.words) expect(word(w).w.toLowerCase().endsWith(g.end), w).toBe(true);
    }
  });

  it('Meu Nome usa o nome da criança e depois varia', () => {
    const ctx = { age: 5, used: new Set<string>(), name: 'HELOÍSA' };
    const rng = seeded(3);
    const first = meuNome.generate(2, rng, ctx);
    expect(first.key).toBe('nome:2:HELOÍSA');
    expect(first.mold === 'build' && first.target.join('')).toBe('HELOÍSA');
    ctx.used.add(first.key);
    expect(meuNome.generate(2, rng, ctx).key).not.toBe(first.key);
  });
});
