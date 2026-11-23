import { describe, expect, it } from 'vitest';

import { BOX_INTERVAL, LearnRun, memoryStore } from './engine';
import { seeded } from './gen';
import { BASE_DEFS, laboratorio } from './games/base';
import { LEARN_DEFS } from './games';
import { GAME_BY_ID } from '@portal/shared';
import type { LearnGameDef } from './types';
import { checkGame, variety } from './validate';

/** Jogo de teste: o item do nível n tem a resposta n. */
const fake: LearnGameDef = {
  id: 'teste',
  name: 'Teste',
  howTo: '',
  levels: 4,
  rounds: 10,
  generate: (level, rng) => ({
    mold: 'choice',
    key: `t:${level}:${Math.floor(rng() * 1e6)}`,
    objective: 'mat-contar-10',
    prompt: 'x',
    options: [{ text: 'a' }, { text: 'b' }],
    answer: 0,
  }),
};

function makeRun(def = fake, store = memoryStore(), now = { t: 1_000_000 }) {
  return {
    run: new LearnRun(def, { rng: seeded(1), store, now: () => now.t, age: 6, ages: [4, 10] }),
    store,
    now,
  };
}

describe('motor de aprendizagem', () => {
  it('sobe de nível com 3 acertos de primeira e desce com 2 erros', () => {
    const { run } = makeRun();
    const start = run.level;
    for (let i = 0; i < 3; i++) {
      run.next();
      run.answer(true);
    }
    expect(run.level).toBe(start + 1);
    for (let i = 0; i < 2; i++) {
      run.next();
      run.answer(false);
      run.answer(false);
    }
    expect(run.level).toBe(start);
  });

  it('dá nova chance no primeiro erro e revela no segundo', () => {
    const { run } = makeRun();
    run.next();
    expect(run.answer(false, 'vizinho')).toMatchObject({ done: false });
    expect(run.answer(false)).toMatchObject({ done: true, reveal: true, correct: false });
    expect(run.results[0]).toMatchObject({ correct: false, tries: 2, error: 'vizinho' });
  });

  it('acerto na segunda tentativa não conta como de primeira', () => {
    const { run } = makeRun();
    run.next();
    run.answer(false);
    expect(run.answer(true)).toMatchObject({ done: true, correct: false, reveal: false });
  });

  it('o item errado volta na mesma partida', () => {
    const { run } = makeRun();
    const first = run.next()!;
    run.answer(false);
    run.answer(false);
    const keys = [run.next()!.key, run.next()!.key, run.next()!.key];
    expect(keys).toContain(first.key);
  });

  it('revisão espaçada: o certo volta depois de 1 dia, o errado em minutos', () => {
    const { run, store, now } = makeRun();
    const a = run.next()!;
    run.answer(true);
    const b = run.next()!;
    run.answer(false);
    run.answer(false);
    run.save();
    const mem = store.load('teste')!;
    expect(mem.review.find((c) => c.item.key === a.key)!.due).toBe(now.t + BOX_INTERVAL[1]!);
    expect(mem.review.find((c) => c.item.key === b.key)!.due).toBe(now.t + BOX_INTERVAL[0]!);
  });

  it('a revisão vencida aparece na próxima partida e o nível é lembrado', () => {
    const store = memoryStore();
    const now = { t: 0 };
    const { run } = makeRun(fake, store, now);
    const seen: string[] = [];
    seen.push(run.next()!.key);
    run.answer(false);
    run.answer(false);
    for (let i = 0; i < 3; i++) {
      seen.push(run.next()!.key);
      run.answer(true);
    }
    const level = run.level;
    run.save();
    now.t += 2 * 86_400_000;
    const { run: again } = makeRun(fake, store, now);
    expect(again.level).toBe(level);
    const keys = Array.from({ length: 4 }, () => {
      const k = again.next()!.key;
      again.answer(true);
      return k;
    });
    expect(keys.some((k) => seen.includes(k))).toBe(true);
  });

  it('dica não tira ponto do acerto, mas não conta como "sem dica"', () => {
    const { run } = makeRun();
    run.next();
    expect(run.hint()).toBe(1);
    run.answer(true);
    expect(run.results[0]).toMatchObject({ correct: true, hints: 1 });
  });

  it('termina depois do número de rodadas e dá a pontuação', () => {
    const { run } = makeRun();
    for (let i = 0; i < 10; i++) {
      run.next();
      run.answer(true);
    }
    expect(run.next()).toBeNull();
    expect(run.score()).toBeGreaterThan(70);
  });
});

describe('jogos de conteúdo', () => {
  it('todo jogo registrado tem ficha no catálogo com o mesmo id', () => {
    for (const def of LEARN_DEFS) expect(GAME_BY_ID[def.id], def.id).toBeTruthy();
  });
  it.each([...BASE_DEFS, laboratorio].map((d) => [d.id, d] as const))(
    '%s gera itens válidos em todos os níveis',
    (_, def) => {
      expect(checkGame(def)).toEqual([]);
    },
  );
  it.each(BASE_DEFS.filter((d) => d.levels > 1).map((d) => [d.id, d] as const))(
    '%s tem variedade',
    (_, def) => {
      expect(variety(def, def.levels)).toBeGreaterThanOrEqual(3);
    },
  );
});
