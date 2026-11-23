// Ajudantes para os geradores de itens (todos puros, recebem o `rng`).
import type { ChoiceItem, Option } from './types';

/** Gerador pseudoaleatório com semente (mulberry32). */
export function seeded(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Inteiro entre `min` e `max` (inclusive). */
export const int = (rng: () => number, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T>(rng: () => number, list: readonly T[]): T => list[Math.floor(rng() * list.length)];

export function shuffle<T>(rng: () => number, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `n` elementos diferentes da lista. */
export const sample = <T>(rng: () => number, list: readonly T[], n: number): T[] =>
  shuffle(rng, list).slice(0, n);

/**
 * Monta as opções de um item de escolha: a certa + distratores (sem repetir), embaralhadas.
 * Distrator pode vir com o erro típico que revela.
 */
export function choices(
  rng: () => number,
  right: Option,
  wrong: Option[],
  total = 3,
): Pick<ChoiceItem, 'options' | 'answer'> {
  const id = (o: Option) =>
    `${o.text ?? ''}|${o.emoji ?? ''}|${o.color ?? ''}|${o.visual ? JSON.stringify(o.visual) : ''}`;
  const same = (a: Option, b: Option) => id(a) === id(b);
  const unique: Option[] = [];
  for (const w of wrong) {
    if (!same(w, right) && !unique.some((u) => same(u, w))) {
      unique.push(w);
    }
  }
  const options = shuffle(rng, [right, ...unique.slice(0, total - 1)]);
  return { options, answer: options.indexOf(right) };
}

/** Distratores numéricos típicos para uma resposta: vizinhos (erro "vizinho") e outros próximos. */
export function numberChoices(
  rng: () => number,
  answer: number,
  opts: { total?: number; min?: number; max?: number; extra?: { value: number; error: string }[] } = {},
) {
  const { total = 3, min = 0, max = Infinity } = opts;
  const wrong: Option[] = [...(opts.extra ?? []).map((e) => ({ text: String(e.value), error: e.error }))];
  for (const d of shuffle(rng, [1, -1, 2, -2, 10, -10])) {
    const v = answer + d;
    if (v >= min && v <= max) {
      wrong.push({ text: String(v), error: Math.abs(d) === 1 ? 'vizinho' : undefined });
    }
  }
  return choices(
    rng,
    { text: String(answer) },
    wrong.filter((w) => Number(w.text) >= min && Number(w.text) <= max),
    total,
  );
}
