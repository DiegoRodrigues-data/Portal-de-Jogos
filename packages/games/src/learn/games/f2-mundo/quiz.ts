// Ajudantes dos jogos f2-mundo: perguntas de fatos (choice) a partir de listas, sem
// repetir item na mesma partida. Tudo puro: só usa o `rng` recebido.
import { choices, pick, sample, shuffle } from '../../gen';
import type { ChoiceItem, GenContext, Option, Visual } from '../../types';

/** Distrator: texto, ou [texto, erro típico que revela]. */
export type Wrong = string | [string, string];

/** Uma pergunta de fato: enunciado, resposta, distratores, dica e explicação. */
export type Fact = {
  /** Parte final da key (curta, estável). */
  k: string;
  q: string;
  a: string;
  w: Wrong[];
  hint: string;
  ex?: string;
  v?: Visual;
  /** Objetivo próprio (quando a lista mistura objetivos). */
  o?: string;
};

/** Escolhe da lista um elemento ainda não usado nesta partida (se todos já saíram, qualquer um). */
export function fresh<T>(rng: () => number, list: readonly T[], ctx: GenContext, key: (t: T) => string): T {
  const unused = list.filter((t) => !ctx.used.has(key(t)));
  return pick(rng, unused.length ? unused : list);
}

export const toOption = (w: Wrong): Option =>
  typeof w === 'string' ? { text: w } : { text: w[0], error: w[1] };

/** Distratores: primeiro os que revelam um erro típico, depois os outros, embaralhados. */
export function orderWrongs(rng: () => number, ws: Wrong[]): Option[] {
  const tagged = shuffle(
    rng,
    ws.filter((w) => typeof w !== 'string'),
  );
  const plain = shuffle(
    rng,
    ws.filter((w) => typeof w === 'string'),
  );
  return [...tagged, ...plain].map(toOption);
}

/** Item de escolha a partir de uma lista de fatos. */
export function quiz(
  rng: () => number,
  ctx: GenContext,
  list: readonly Fact[],
  o: { objective: string; prefix: string; total?: number; visual?: Visual },
): ChoiceItem {
  const f = fresh(rng, list, ctx, (x) => `${o.prefix}:${x.k}`);
  const { options, answer } = choices(rng, { text: f.a }, orderWrongs(rng, f.w), o.total ?? 3);
  return {
    mold: 'choice',
    key: `${o.prefix}:${f.k}`,
    objective: f.o ?? o.objective,
    prompt: f.q,
    visual: f.v ?? o.visual,
    hint: f.hint,
    explain: f.ex,
    options,
    answer,
  };
}

/** `n` elementos em ordem (mantém a ordem original da lista): bom para cadeias e sequências. */
export function sampleInOrder<T>(rng: () => number, list: readonly T[], n: number): T[] {
  const idx = sample(
    rng,
    list.map((_, i) => i),
    Math.min(n, list.length),
  ).sort((a, b) => a - b);
  return idx.map((i) => list[i]);
}
