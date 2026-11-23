// Ajudantes do grupo f1-mat: opções numéricas com erros típicos e cenas montadas em grade.
import { choices, shuffle } from '../../gen';
import type { Option, Visual } from '../../types';

export type Extra = { v: number; error?: string };

/**
 * Opções de número: a certa, os distratores pedidos (com o erro típico que revelam) e,
 * para completar, vizinhos (±1, ±2). `fmt` escreve o número (ex.: "R$ 5").
 */
export function numOpts(
  rng: () => number,
  answer: number,
  extras: Extra[],
  total = 3,
  opts: { fmt?: (n: number) => string; min?: number; max?: number } = {},
) {
  const { fmt = String, min = 0, max = Infinity } = opts;
  const ok = (v: number) => Number.isInteger(v) && v >= min && v <= max && v !== answer;
  const wrong: Option[] = [];
  for (const e of extras) {
    if (ok(e.v)) wrong.push(e.error ? { text: fmt(e.v), error: e.error } : { text: fmt(e.v) });
  }
  for (const d of shuffle(rng, [1, -1, 2, -2])) {
    if (ok(answer + d)) {
      wrong.push(Math.abs(d) === 1 ? { text: fmt(answer + d), error: 'vizinho' } : { text: fmt(answer + d) });
    }
  }
  return choices(rng, { text: fmt(answer) }, wrong, total);
}

type SceneItem = Extract<Visual, { kind: 'scene' }>['items'][number];

/** `n` figuras iguais arrumadas em grade dentro de uma caixa da cena (x, y em 0..100). */
export function cluster(
  e: string,
  n: number,
  box: { x0: number; x1: number; y0: number; y1: number },
  opts: { s?: number; cols?: number; flip?: boolean } = {},
): SceneItem[] {
  if (n <= 0) return [];
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const cols = Math.max(1, Math.min(n, opts.cols ?? Math.ceil(Math.sqrt((n * w * 1.6) / Math.max(1, h)))));
  const rows = Math.ceil(n / cols);
  const out: SceneItem[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const item: SceneItem = {
      e,
      x: Math.round((box.x0 + ((c + 0.5) * w) / cols) * 10) / 10,
      y: Math.round((box.y0 + ((r + 0.5) * h) / rows) * 10) / 10,
    };
    if (opts.s !== undefined) item.s = opts.s;
    if (opts.flip) item.flip = true;
    out.push(item);
  }
  return out;
}

/** "1 hora", "2 horas"... */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Embaralha e devolve `n` índices diferentes de 0..len-1. */
export const indices = (rng: () => number, len: number, n: number) =>
  shuffle(
    rng,
    Array.from({ length: len }, (_, i) => i),
  ).slice(0, n);
