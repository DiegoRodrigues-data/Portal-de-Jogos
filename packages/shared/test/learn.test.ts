import { describe, expect, it } from 'vitest';

import {
  ERROR_TAGS,
  GAMES,
  isNoise,
  LEARN_GAMES,
  mastery,
  OBJECTIVE_BY_ID,
  OBJECTIVES,
  SKILLS,
} from '../src';

const DAY = 86_400_000;
const at = (d: number, h = 12) => d * DAY + h * 3600_000;

describe('objetivos e catálogo de conteúdo', () => {
  it('ids únicos e campos preenchidos', () => {
    expect(new Set(OBJECTIVES.map((o) => o.id)).size).toBe(OBJECTIVES.length);
    expect(new Set(ERROR_TAGS.map((e) => e.id)).size).toBe(ERROR_TAGS.length);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    for (const o of OBJECTIVES) {
      expect(SKILLS, o.id).toContain(o.skill);
      expect(o.title.length, o.id).toBeGreaterThan(5);
      expect(o.bncc, o.id).toMatch(/^(EI0[1-3][A-Z]{2}\d{2}|EF\d{2}[A-Z]{2}\d{2})/);
      expect(o.homeTip.length && o.classTip.length, o.id).toBeTruthy();
      for (const p of o.prereqs ?? []) expect(OBJECTIVE_BY_ID[p], `${o.id} → ${p}`).toBeTruthy();
    }
  });
  it('todo jogo de conteúdo aponta para objetivos que existem', () => {
    for (const g of LEARN_GAMES) {
      expect(g.objectives?.length, g.id).toBeGreaterThan(0);
      for (const id of g.objectives ?? []) expect(OBJECTIVE_BY_ID[id], `${g.id} → ${id}`).toBeTruthy();
    }
  });
});

describe('domínio por objetivo', () => {
  it('sem respostas: ainda não começou', () => {
    expect(mastery([]).level).toBe('nao-iniciado');
  });
  it('uma criança que aprende chega a "já sabe" só depois de lembrar em outro dia', () => {
    const day1 = [false, true, false, true, false, true].map((c, i) => ({
      at: at(1) + i * 60_000,
      correct: c,
      hints: 0,
    }));
    expect(mastery(day1, at(1, 20)).level).toBe('aprendendo');
    const day2 = [true, true, true].map((c, i) => ({ at: at(2) + i * 60_000, correct: c, hints: 0 }));
    const m = mastery([...day1, ...day2], at(2, 20));
    expect(m.level).toBe('quase');
    const day3 = [true, true, true, true].map((c, i) => ({ at: at(3) + i * 60_000, correct: c, hints: 0 }));
    expect(mastery([...day1, ...day2, ...day3], at(3, 20)).level).toBe('sabe');
  });
  it('acertos com dica não contam como "já sabe"', () => {
    const all = Array.from({ length: 10 }, (_, i) => ({ at: at(i), correct: true, hints: 1 }));
    expect(mastery(all, at(11)).level).toBe('aprendendo');
  });
  it('uma criança que chuta fica em "aprendendo" e a partida é descartada como ruído', () => {
    const items = Array.from({ length: 8 }, (_, i) => ({ ms: 300, correct: i % 4 === 0 }));
    expect(isNoise(items)).toBe(true);
    const attempts = Array.from({ length: 12 }, (_, i) => ({ at: at(i), correct: i % 3 === 0, hints: 0 }));
    expect(mastery(attempts, at(13)).level).toBe('aprendendo');
  });
  it('"já sabe" não cai por um deslize, só com dois erros nas três últimas', () => {
    const base = Array.from({ length: 10 }, (_, i) => ({
      at: at(i % 3) + i * 60_000,
      correct: true,
      hints: 0,
    }));
    expect(mastery(base, at(4)).level).toBe('sabe');
    const slip = [...base, { at: at(4), correct: false, hints: 0 }];
    expect(mastery(slip, at(4, 20)).level).toBe('quase'); // sem o degrau anterior, a regra de entrada
    expect(mastery(slip, at(4, 20), 'sabe').level).toBe('sabe'); // quem já sabia tem folga
    const two = [...slip, { at: at(4) + 60_000, correct: false, hints: 0 }];
    expect(mastery(two, at(4, 20), 'sabe').level).not.toBe('sabe');
  });
  it('quem sabia e ficou 45 dias sem praticar precisa relembrar', () => {
    const all = Array.from({ length: 8 }, (_, i) => ({ at: at(i % 3), correct: true, hints: 0 }));
    expect(mastery(all, at(60)).rusty).toBe(true);
  });
});
