import { LEARN_GAMES } from '@portal/shared';
import { describe, expect, it } from 'vitest';

import { seeded } from '../../gen';
import { checkGame, variety } from '../../validate';
import { F1_MUNDO_DEFS } from '.';

describe('jogos do grupo f1-mundo', () => {
  it('cada jogo tem ficha no catálogo com o mesmo id e objetivos que ele usa', () => {
    for (const def of F1_MUNDO_DEFS) {
      const meta = LEARN_GAMES.find((g) => g.id === def.id);
      expect(meta, def.id).toBeTruthy();
      if (!meta) continue;
      const used = new Set<string>();
      for (let level = 1; level <= def.levels; level++) {
        const rng = seeded(level * 31);
        for (let i = 0; i < 80; i++)
          used.add(def.generate(level, rng, { age: 7, used: new Set() }).objective);
      }
      expect([...used].sort(), def.id).toEqual([...(meta.objectives ?? [])].sort());
    }
  });

  for (const def of F1_MUNDO_DEFS) {
    describe(def.id, () => {
      it('gera itens válidos em todos os níveis', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('tem variedade em cada nível', () => {
        for (let level = 1; level <= def.levels; level++) {
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
        }
      });
      it('partidas de 6 a 8 itens, todo item com dica', () => {
        expect(def.rounds).toBeGreaterThanOrEqual(6);
        expect(def.rounds).toBeLessThanOrEqual(8);
        for (let level = 1; level <= def.levels; level++) {
          const rng = seeded(level * 101);
          for (let i = 0; i < 40; i++) {
            const item = def.generate(level, rng, { age: 7, used: new Set() });
            expect(item.hint, item.key).toBeTruthy();
            if (item.mold === 'choice') expect(item.options[item.answer]?.error, item.key).toBeUndefined();
          }
        }
      });
    });
  }
});
