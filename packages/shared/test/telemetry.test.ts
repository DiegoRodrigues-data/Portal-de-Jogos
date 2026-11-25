import { describe, expect, it } from 'vitest';

import {
  accuracy,
  ageAt,
  GAMES,
  gamesForAge,
  gamesForSkill,
  needs,
  parseResult,
  percentilePerformance,
  priorPerformance,
  sessionPerformance,
  SKILLS,
  skillProfile,
  strengths,
  type EventCounts,
} from '../src';

const NO_EVENTS: EventCounts = { hit: 0, combo: 0, missed: 0, lifeLost: 0, struck: 0, levelUp: 0, record: 0 };
const DAY = 86_400_000;

describe('catálogo', () => {
  it('ids únicos, idades dentro de 4..10, pesos 0..1 com uma habilidade principal', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    for (const g of GAMES) {
      expect(g.ages[0]).toBeGreaterThanOrEqual(4);
      expect(g.ages[1]).toBeLessThanOrEqual(10);
      expect(g.ages[0]).toBeLessThanOrEqual(g.ages[1]);
      const weights = Object.values(g.skills);
      expect(weights.every((w) => w! > 0 && w! <= 1)).toBe(true);
      expect(weights).toContain(1);
      for (const s of Object.keys(g.skills)) {
        expect(SKILLS).toContain(s);
      }
      expect(g.prior.every((v) => v > 0)).toBe(true);
    }
  });

  it('toda idade tem jogos, e os de 4 anos são os mais simples', () => {
    for (let a = 4; a <= 10; a++) {
      expect(gamesForAge(a).length).toBeGreaterThanOrEqual(5);
    }
    expect(gamesForAge(4).some((g) => g.id === 'astro-defensor')).toBe(false);
    const at10 = new Set(gamesForAge(10).map((g) => g.id));
    expect(GAMES.filter((g) => !g.objectives && g.ages[1] === 10).every((g) => at10.has(g.id))).toBe(true);
  });
});

describe('desempenho de uma partida', () => {
  const base = {
    gameId: 'pega-presente',
    result: 'over' as const,
    durationMs: 60_000,
    score: 0,
    value: null,
    events: NO_EVENTS,
  };

  it('atingir o esperado para a idade dá 0,7; mais é melhor, com teto', () => {
    const g = GAMES.find((x) => x.id === 'pega-presente')!;
    expect(priorPerformance(g, g.prior[0], 4)).toBeCloseTo(0.7, 1);
    expect(priorPerformance(g, g.prior[1], 10)).toBeCloseTo(0.7, 1);
    expect(priorPerformance(g, g.prior[1] * 3, 10)).toBeGreaterThan(0.95);
    expect(priorPerformance(g, 0, 10)).toBe(0);
    // o mesmo placar vale mais para quem é mais novo
    expect(priorPerformance(g, 800, 5)).toBeGreaterThan(priorPerformance(g, 800, 9));
  });

  it('tempo: menor é melhor e só conta se completou', () => {
    const mem = { ...base, gameId: 'memoria', result: 'win' as const };
    const fast = sessionPerformance({ ...mem, value: 120 }, 8)!;
    const slow = sessionPerformance({ ...mem, value: 400 }, 8)!;
    expect(fast).toBeGreaterThan(slow);
    expect(sessionPerformance({ ...mem, result: 'quit', value: null }, 8)).toBe(0.15);
  });

  it('abandonar logo no começo não conta; jogo desconhecido também não', () => {
    expect(sessionPerformance({ ...base, result: 'quit', durationMs: 5_000 }, 6)).toBeNull();
    expect(sessionPerformance({ ...base, gameId: 'nao-existe' }, 6)).toBeNull();
  });

  it('a precisão entra quando há eventos suficientes', () => {
    expect(accuracy({ ...NO_EVENTS, hit: 2 })).toBeNull();
    expect(accuracy({ ...NO_EVENTS, hit: 8, missed: 2 })).toBeCloseTo(0.8);
    const good = sessionPerformance({ ...base, score: 1000, events: { ...NO_EVENTS, hit: 20 } }, 6)!;
    const bad = sessionPerformance(
      { ...base, score: 1000, events: { ...NO_EVENTS, hit: 2, missed: 18 } },
      6,
    )!;
    expect(good).toBeGreaterThan(bad);
  });

  it('com população, usa os percentis reais', () => {
    const deciles = { count: 50, p: [10, 20, 30, 40, 50, 60, 70, 80, 90] };
    expect(percentilePerformance(50, deciles, false)).toBeCloseTo(0.5);
    expect(percentilePerformance(5, deciles, false)).toBe(0.05);
    expect(percentilePerformance(500, deciles, false)).toBe(0.95);
    expect(percentilePerformance(20, deciles, true)).toBeCloseTo(0.8);
    // empates: valor igual a vários percentis fica no meio da faixa empatada
    const flat = { count: 50, p: [100, 100, 100, 100, 100, 100, 100, 100, 100] };
    expect(percentilePerformance(100, flat, false)).toBeCloseTo(0.5);
    const low = { count: 50, p: [65, 65, 65, 70, 75, 80, 85, 90, 95] };
    expect(percentilePerformance(65, low, false)).toBeCloseTo(0.2);
    const s = sessionPerformance({ ...base, score: 85 }, 6, deciles)!;
    expect(s).toBeCloseTo(0.85);
    // população pequena: volta para a estimativa
    expect(sessionPerformance({ ...base, score: 85 }, 6, { count: 5, p: deciles.p })).not.toBeCloseTo(0.85);
  });
});

describe('perfil de habilidades', () => {
  const now = Date.UTC(2026, 10, 23);
  const at = (days: number) => now - days * DAY;

  it('sem partidas, tudo sem dados', () => {
    const p = skillProfile([], now);
    expect(p).toHaveLength(SKILLS.length);
    expect(p.every((s) => s.score === null && s.confidence === 'sem-dados')).toBe(true);
  });

  it('pontos fortes e a melhorar saem das partidas certas', () => {
    const sessions = [
      ...Array.from({ length: 6 }, (_, i) => ({
        gameId: 'memoria',
        startedAt: at(i),
        performance: 0.9,
        durationMs: 60_000,
      })),
      ...Array.from({ length: 6 }, (_, i) => ({
        gameId: 'pega-presente',
        startedAt: at(i),
        performance: 0.2,
        durationMs: 60_000,
      })),
    ];
    const p = skillProfile(sessions, now);
    const by = Object.fromEntries(p.map((s) => [s.skill, s]));
    expect(by.memoria!.score).toBe(90);
    expect(by.coordenacao!.score).toBe(20);
    expect(by.matematica!.score).toBeNull();
    expect(strengths(p).map((s) => s.skill)).toContain('memoria');
    expect(needs(p).map((s) => s.skill)).toContain('coordenacao');
  });

  it('as partidas recentes pesam mais e a tendência aparece', () => {
    const sessions = [
      ...Array.from({ length: 4 }, (_, i) => ({
        gameId: 'memoria',
        startedAt: at(30 + i),
        performance: 0.3,
        durationMs: 60_000,
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        gameId: 'memoria',
        startedAt: at(i),
        performance: 0.8,
        durationMs: 60_000,
      })),
    ];
    const mem = skillProfile(sessions, now).find((s) => s.skill === 'memoria')!;
    expect(mem.score!).toBeGreaterThan(55);
    expect(mem.trend!).toBeGreaterThan(30);
  });

  it('recomenda jogos da idade para a habilidade', () => {
    expect(gamesForSkill('coordenacao', 4).every((g) => g.ages[0] <= 4)).toBe(true);
    expect(gamesForSkill('idiomas', 9).map((g) => g.id)).toContain('forca-ingles');
    expect(gamesForSkill('idiomas', 5)).toHaveLength(0);
  });
});

describe('utilidades', () => {
  it('idade pelo mês de nascimento', () => {
    expect(ageAt('2019-11', Date.UTC(2026, 10, 23))).toBe(7);
    expect(ageAt('2019-12', Date.UTC(2026, 10, 23))).toBe(6);
  });

  it('lê tempo e distância formatados', () => {
    expect(parseResult('01:23.45')).toEqual({ kind: 'time', value: 83.45 });
    expect(parseResult('1234 m')).toEqual({ kind: 'distance', value: 1234 });
    expect(parseResult('1.234 m')).toEqual({ kind: 'distance', value: 1234 });
    expect(parseResult('120 pontos')).toBeNull();
  });
});
