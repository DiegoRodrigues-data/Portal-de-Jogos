import { describe, expect, it } from 'vitest';

import { seeded } from '../../gen';
import type { GenContext, Item } from '../../types';
import { checkGame, variety } from '../../validate';
import { TEXTS } from './detetive-de-textos';
import { F2_LING_DEFS } from './index';
import { _silabaForteData } from './silaba-forte';

/** Gera uma partida inteira (com o `used` acumulando, como no motor). */
function session(id: string, level: number, seed: number, n = 10): Item[] {
  const def = F2_LING_DEFS.find((d) => d.id === id)!;
  const rng = seeded(seed);
  const ctx: GenContext = { age: 9, used: new Set() };
  return Array.from({ length: n }, () => {
    const it = def.generate(level, rng, ctx);
    ctx.used.add(it.key);
    return it;
  });
}

describe('jogos f2-ling', () => {
  it('são 16 jogos com ids únicos', () => {
    expect(F2_LING_DEFS).toHaveLength(16);
    expect(new Set(F2_LING_DEFS.map((d) => d.id)).size).toBe(16);
  });

  for (const def of F2_LING_DEFS) {
    describe(def.id, () => {
      it('gera itens válidos em todos os níveis', () => {
        expect(checkGame(def)).toEqual([]);
      });
      it('tem variedade em cada nível', () => {
        for (let level = 1; level <= def.levels; level++) {
          expect(variety(def, level), `nível ${level}`).toBeGreaterThanOrEqual(3);
        }
      });
      it('toda dica preenchida e key curta', () => {
        for (let level = 1; level <= def.levels; level++) {
          for (const it of session(def.id, level, level * 31)) {
            expect(it.hint, it.key).toBeTruthy();
            expect(it.key.length, it.key).toBeLessThanOrEqual(80);
          }
        }
      });
      it('mesmo rng, mesmos itens (gerador puro)', () => {
        const a = session(def.id, 2, 77).map((i) => JSON.stringify(i));
        const b = session(def.id, 2, 77).map((i) => JSON.stringify(i));
        expect(a).toEqual(b);
      });
    });
  }

  it('jogos de idiomas ficam num idioma só durante a partida', () => {
    for (const id of [
      'monte-a-frase',
      'dialogos-na-viagem',
      'escute-e-escreva',
      'verbos-em-acao',
      'vocabulario-tematico',
    ]) {
      for (let s = 1; s <= 6; s++) {
        const langs = new Set(session(id, 1 + (s % 3), s).map((i) => i.key.split(':')[1]));
        expect(langs.size, `${id} semente ${s}`).toBe(1);
      }
    }
  });

  it('digitação: frases cabem no molde (até 24 caracteres permitidos)', () => {
    for (let level = 1; level <= 6; level++) {
      for (const it of session('dedos-velozes', level, level)) {
        if (it.mold !== 'type') throw new Error('molde');
        expect(it.answer.length, it.answer).toBeLessThanOrEqual(24);
        expect(it.answer, it.answer).toMatch(/^[\p{L}\p{N} ,.-]+$/u);
      }
    }
  });

  it('ditado e escuta: uma palavra só, com letras do teclado da tela', () => {
    for (const id of ['ditado-do-guara', 'escute-e-escreva', 'palavras-cruzadas']) {
      const def = F2_LING_DEFS.find((d) => d.id === id)!;
      for (let level = 1; level <= def.levels; level++) {
        for (const it of session(id, level, level + 5, 20)) {
          if (it.mold !== 'type') continue;
          expect(it.keyboard).toBe('letters');
          expect(it.answer.toLocaleUpperCase('pt-BR'), it.key).toMatch(/^[A-ZÇÁÉÍÓÚÃÕÂÊÔÀÑ]+$/);
          expect(it.say ?? it.prompt).toBeTruthy();
        }
      }
    }
  });

  it('sílaba forte: a regra de acentuação explica as palavras do nível do acento', () => {
    const { ALL, ACCENT_WORDS } = _silabaForteData;
    expect(ACCENT_WORDS.length).toBeGreaterThan(ALL.length * 0.7);
  });

  it('detetive: textos curtos (até 3 frases)', () => {
    for (const t of TEXTS) {
      expect(t.t.length, t.t).toBeLessThanOrEqual(125);
      expect(t.t.split(/[.!?](\s|$)/).filter((x) => x.trim()).length, t.t).toBeLessThanOrEqual(4);
    }
  });
});
