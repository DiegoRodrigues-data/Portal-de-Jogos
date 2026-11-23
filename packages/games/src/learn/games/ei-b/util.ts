// Ajudantes do grupo ei-b (Educação Infantil, 4 e 5 anos).
import { pick } from '../../gen';
import type { GenContext } from '../../types';

/** Escolhe da lista, preferindo o que ainda não saiu nesta partida (pela `key`). */
export function fresh<T>(rng: () => number, list: readonly T[], key: (t: T) => string, ctx: GenContext): T {
  const left = list.filter((t) => !ctx.used.has(key(t)));
  return pick(rng, left.length ? left : list);
}

/** Primeira letra maiúscula. */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
