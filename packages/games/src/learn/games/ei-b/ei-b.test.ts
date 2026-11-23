import { describe, expect, it } from 'vitest';

import { LEARN_GAMES } from '@portal/shared';

import { seeded } from '../../gen';
import { checkGame, variety } from '../../validate';
import { EI_B_DEFS } from '.';
import { MISTURAS } from './movimento';

describe('jogos do grupo ei-b (4 e 5 anos)', () => {
  for (const def of EI_B_DEFS) {
    describe(def.id, () => {
      it('gera itens válidos em todos os níveis', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('tem variedade em cada nível', () => {
        for (let level = 1; level <= def.levels; level++) {
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
        }
      });
      it('tem ficha no catálogo, partidas curtas e dica em todo item', () => {
        const meta = LEARN_GAMES.find((g) => g.id === def.id);
        expect(meta, def.id).toBeTruthy();
        expect(meta!.ages[0]).toBe(4);
        expect(def.rounds).toBeLessThanOrEqual(6);
        const rng = seeded(7);
        for (let level = 1; level <= def.levels; level++) {
          for (let i = 0; i < 20; i++) {
            const item = def.generate(level, rng, { age: 4, used: new Set() });
            expect(item.hint, item.key).toBeTruthy();
            expect(meta!.objectives).toContain(item.objective);
            if (meta!.needsVoice) expect(item.say, item.key).toBeTruthy();
          }
        }
      });
    });
  }

  it('as misturas de tinta são as da tinta (subtrativas)', () => {
    const get = (a: string, b: string) =>
      MISTURAS.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2];
    expect(get('vermelho', 'amarelo')).toBe('laranja');
    expect(get('azul', 'amarelo')).toBe('verde');
    expect(get('vermelho', 'azul')).toBe('roxo');
    expect(get('branco', 'vermelho')).toBe('rosa');
  });

  it('opções das crianças de 4 e 5 anos são figuras (emoji ou visual), não só texto', () => {
    const rng = seeded(3);
    for (const def of EI_B_DEFS) {
      for (let level = 1; level <= def.levels; level++) {
        for (let i = 0; i < 20; i++) {
          const item = def.generate(level, rng, { age: 5, used: new Set() });
          const opts =
            item.mold === 'choice'
              ? item.options
              : item.mold === 'order'
                ? item.pieces
                : item.mold === 'sort'
                  ? [...item.bins, ...item.things]
                  : [];
          for (const o of opts) expect(!!(o.emoji || o.visual || o.color), `${item.key}`).toBe(true);
        }
      }
    }
  });
});
