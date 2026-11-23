import { describe, expect, it } from 'vitest';

import { GAMES } from '@portal/shared';

import { seeded } from '../../gen';
import type { Item } from '../../types';
import { checkGame, variety } from '../../validate';
import { F2_MAT_DEFS } from './index';
import { fewestCoins } from './util';

const all = (level: number, gen: (l: number, r: () => number) => Item, n = 300) => {
  const rng = seeded(level * 31 + 7);
  return Array.from({ length: n }, () => gen(level, rng));
};

describe('jogos f2-mat', () => {
  for (const def of F2_MAT_DEFS) {
    describe(def.id, () => {
      it('gera itens válidos em todos os níveis', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('tem variedade em cada nível', () => {
        for (let level = 1; level <= def.levels; level++)
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
      });
      it('tem ficha no catálogo com os objetivos dos itens', () => {
        const meta = GAMES.find((g) => g.id === def.id);
        expect(meta, def.id).toBeTruthy();
        for (let level = 1; level <= def.levels; level++)
          for (const item of all(level, (l, r) => def.generate(l, r, { age: 9, used: new Set() }), 60))
            expect(meta!.objectives, `${def.id} ${item.key}`).toContain(item.objective);
      });
      it('todo item tem dica', () => {
        for (let level = 1; level <= def.levels; level++)
          for (const item of all(level, (l, r) => def.generate(l, r, { age: 9, used: new Set() }), 60))
            expect(item.hint, item.key).toBeTruthy();
      });
    });
  }
});

describe('contas certas', () => {
  it('o menor número de moedas está certo', () => {
    expect(fewestCoins(185, [100, 50, 25, 10, 5])).toEqual([100, 50, 25, 10]);
    expect(fewestCoins(40, [100, 50, 25, 10, 5])).toEqual([25, 10, 5]);
    expect(fewestCoins(800, [500, 200, 100])).toEqual([500, 200, 100]);
  });
  it('a resposta das contas digitadas confere com o enunciado', () => {
    const def = F2_MAT_DEFS.find((d) => d.id === 'corrida-da-tabuada')!;
    for (const item of all(5, (l, r) => def.generate(l, r, { age: 9, used: new Set() }))) {
      if (item.mold !== 'type' || item.visual?.kind !== 'big') continue;
      const m = /^(\d+) ([×÷]) (\d+) = \?$/.exec(item.visual.text)!;
      const [a, b] = [Number(m[1]), Number(m[3])];
      expect(Number(item.answer)).toBe(m[2] === '×' ? a * b : a / b);
    }
  });
  it('o troco certo soma com o preço o valor pago', () => {
    const def = F2_MAT_DEFS.find((d) => d.id === 'troco-certo')!;
    for (const item of all(4, (l, r) => def.generate(l, r, { age: 9, used: new Set() }), 100)) {
      if (item.mold !== 'choice') continue;
      const [, price, paid] = /troco:certo:(\d+):(\d+)/.exec(item.key)!.map(Number);
      const right = item.options[item.answer].visual;
      expect(right?.kind).toBe('coins');
      if (right?.kind === 'coins') expect(right.cents.reduce((s, c) => s + c, 0)).toBe(paid - price);
    }
  });
});
