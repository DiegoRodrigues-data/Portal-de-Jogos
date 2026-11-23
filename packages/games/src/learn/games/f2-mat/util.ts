// Ajudantes do grupo f2-mat: formatação em pt-BR (milhar com ponto, vírgula decimal, real)
// e opções numéricas com erros típicos.
import { choices, shuffle } from '../../gen';
import type { ChoiceItem, Option } from '../../types';

export type Wrong = { value: number; error?: string };

export const NAMES = [
  'Ana',
  'Bia',
  'Caio',
  'Davi',
  'Duda',
  'Enzo',
  'Gabi',
  'Heitor',
  'Iara',
  'Joana',
  'Kauã',
  'Lia',
  'Léo',
  'Malu',
  'Nina',
  'Otávio',
  'Pedro',
  'Rafa',
  'Sofia',
  'Théo',
  'Yara',
  'Zeca',
  'Ayla',
  'Benício',
  'Cauê',
  'Luana',
];

export const LETTERS = 'ABCDEFGHIJKL';

/** 1234 → "1.234". */
export function fmt(n: number): string {
  const s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 ? `-${s}` : s;
}

/** Centavos → "R$ 3,50". */
export function brl(cents: number): string {
  const r = Math.floor(cents / 100);
  return `R$ ${fmt(r)},${String(cents % 100).padStart(2, '0')}`;
}

/** Inteiro em décimos/centésimos → texto com vírgula, sem zeros à direita: dec(15, 1) = "1,5"; dec(120, 2) = "1,2". */
export function dec(units: number, places: number): string {
  const p = 10 ** places;
  const i = Math.floor(units / p);
  const f = String(units % p)
    .padStart(places, '0')
    .replace(/0+$/, '');
  return f ? `${fmt(i)},${f}` : fmt(i);
}

/** "sobra 1" / "sobram 3". */
export const sobra = (r: number) => (r === 1 ? 'sobra 1' : `sobram ${r}`);

/**
 * Opções numéricas: a certa + erros típicos (`extra`, na ordem de importância) + vizinhos.
 * Sem `deltas`, ±1 leva o erro "vizinho".
 */
export function numOpts(
  rng: () => number,
  answer: number,
  extra: Wrong[] = [],
  o: { total?: number; min?: number; max?: number; deltas?: number[]; show?: (n: number) => string } = {},
): Pick<ChoiceItem, 'options' | 'answer'> {
  const { total = 3, min = 0, max = Infinity, show = fmt } = o;
  const ok = (v: number) => Number.isFinite(v) && v !== answer && v >= min && v <= max;
  const wrong: Option[] = extra
    .filter((e) => ok(e.value))
    .map((e) => ({ text: show(e.value), error: e.error }));
  for (const d of shuffle(rng, o.deltas ?? [1, -1, 2, -2, 10, -10])) {
    const v = answer + d;
    if (ok(v)) wrong.push({ text: show(v), error: !o.deltas && Math.abs(d) === 1 ? 'vizinho' : undefined });
  }
  return choices(rng, { text: show(answer) }, wrong, total);
}

/** Opções de texto: a certa + erradas (com o erro típico de cada uma). */
export function textOpts(
  rng: () => number,
  right: string,
  wrong: { text: string; error?: string }[],
  total = 3,
): Pick<ChoiceItem, 'options' | 'answer'> {
  return choices(
    rng,
    { text: right },
    wrong.filter((w) => w.text !== right),
    total,
  );
}

/** Menor quantidade de moedas/cédulas para `cents` (programação dinâmica), da maior para a menor. */
export function fewestCoins(cents: number, coins: readonly number[]): number[] {
  const best: (number[] | null)[] = Array.from({ length: cents + 1 }, () => null);
  best[0] = [];
  for (let v = 5; v <= cents; v += 5) {
    for (const c of coins) {
      const prev = v - c >= 0 ? best[v - c] : null;
      if (prev && (!best[v] || prev.length + 1 < best[v]!.length)) best[v] = [...prev, c];
    }
  }
  return [...(best[cents] ?? [])].sort((a, b) => b - a);
}
