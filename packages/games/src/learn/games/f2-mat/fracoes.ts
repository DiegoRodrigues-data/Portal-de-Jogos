// Frações e números com vírgula: Pizzaria das Frações e Reta das Frações.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import { NAMES, textOpts } from './util';

const ORD: Record<number, [string, string]> = {
  2: ['meio', 'meios'],
  3: ['terço', 'terços'],
  4: ['quarto', 'quartos'],
  5: ['quinto', 'quintos'],
  6: ['sexto', 'sextos'],
  8: ['oitavo', 'oitavos'],
  10: ['décimo', 'décimos'],
  12: ['doze avos', 'doze avos'],
};
const NUM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze'];

/** "três quartos", "um meio". */
export function fracName(n: number, d: number): string {
  const [one, many] = ORD[d] ?? [`${d} avos`, `${d} avos`];
  return `${NUM[n] ?? n} ${n === 1 ? one : many}`;
}
const fr = (n: number, d: number) => `${n}/${d}`;
const pie = (n: number, d: number): Visual => ({
  kind: 'fraction',
  num: n,
  den: d,
  shape: 'pie',
  color: '#f59f00',
});

/** Compara a/b com c/d: 1 maior, -1 menor, 0 igual. */
const cmp = (a: number, b: number, c: number, d: number) => Math.sign(a * d - c * b);

// ------------------------------------------------------------------ Pizzaria das Frações

const EQUIV_BASE: [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [1, 5],
  [2, 5],
  [1, 6],
];

export const pizzariaDasFracoes: LearnGameDef = {
  id: 'pizzaria-das-fracoes',
  name: 'Pizzaria das Frações',
  howTo: 'Monte os pedidos da pizzaria: frações, frações iguais e quem comeu mais.',
  levels: 5,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const d = pick(rng, [2, 3, 4, 5, 6, 8]);
      const n = int(rng, 1, d - 1);
      const wrong = [
        { text: fr(d - n, d), error: 'f2-mat-fracao-parte-que-falta' },
        { text: fr(n, d - n), error: 'f2-mat-fracao-parte-pela-parte' },
        { text: fr(d, n), error: 'f2-mat-fracao-invertida' },
      ];
      return {
        mold: 'choice',
        key: `pizza:qual:${n}/${d}`,
        objective: 'mat-f2-fracao-parte-todo',
        prompt: 'Que fração da pizza está pintada?',
        visual: pie(n, d),
        hint: 'Embaixo: em quantas partes iguais a pizza foi cortada. Em cima: quantas estão pintadas.',
        explain: `A pizza tem ${d} pedaços iguais e ${n} pintado${n > 1 ? 's' : ''}: ${fr(n, d)} (${fracName(n, d)}).`,
        ...textOpts(rng, fr(n, d), shuffle(rng, wrong), 3),
      };
    }
    if (level === 2) {
      const d = pick(rng, [3, 4, 5, 6, 8]);
      const n = int(rng, 1, d - 1);
      const other = pick(
        rng,
        [3, 4, 5, 6, 8, 10, 12].filter((x) => x !== d && x > n),
      );
      const wrong: Option[] = [{ visual: pie(n, other), error: 'f2-mat-fracao-so-numerador' }];
      if (d - n !== n) wrong.push({ visual: pie(d - n, d), error: 'f2-mat-fracao-parte-que-falta' });
      if (n + 1 < d) wrong.push({ visual: pie(n + 1, d), error: 'vizinho' });
      return {
        mold: 'choice',
        key: `pizza:monta:${n}/${d}`,
        objective: 'mat-f2-fracao-parte-todo',
        prompt: `Pedido: ${fr(n, d)} de pizza (${fracName(n, d)}). Qual pizza é?`,
        hint: `Procure a pizza cortada em ${d} pedaços iguais, com ${n} pintado${n > 1 ? 's' : ''}.`,
        explain: `${fr(n, d)}: ${d} pedaços iguais, ${n} pintado${n > 1 ? 's' : ''}.`,
        ...choices(rng, { visual: pie(n, d) }, shuffle(rng, wrong), 3),
      };
    }
    if (level === 3) {
      const [n, d] = pick(rng, EQUIV_BASE);
      const m = int(rng, 2, Math.floor(12 / d));
      const visualOpts = rng() < 0.5;
      const right: [number, number] = [n * m, d * m];
      const cands: { f: [number, number]; error: string }[] = [
        { f: [n + 1, d + 1], error: 'f2-mat-fracao-somou' },
        { f: [n * m, d], error: 'f2-mat-fracao-so-numerador' },
        { f: [n + m, d + m], error: 'f2-mat-fracao-somou' },
        { f: [n, d * m], error: 'f2-mat-fracao-so-numerador' },
      ];
      const wrong = cands.filter((w) => w.f[1] <= 12 && w.f[0] < w.f[1] && cmp(w.f[0], w.f[1], n, d) !== 0);
      const toOpt = (f: [number, number], error?: string): Option =>
        visualOpts ? { visual: pie(f[0], f[1]), error } : { text: fr(f[0], f[1]), error };
      return {
        mold: 'choice',
        key: `pizza:igual:${n}/${d}=${right[0]}/${right[1]}`,
        objective: 'mat-f2-fracao-equivalente',
        prompt: `Qual fração é igual a ${fr(n, d)} da pizza?`,
        visual: pie(n, d),
        hint: `Corte cada pedaço em ${m}: em cima e embaixo, vezes ${m}.`,
        explain: `${fr(n, d)} = ${fr(right[0], right[1])}: com cada pedaço cortado em ${m}, a quantidade de pizza é a mesma.`,
        ...choices(
          rng,
          toOpt(right),
          shuffle(rng, wrong).map((w) => toOpt(w.f, w.error)),
          3,
        ),
      };
    }
    // níveis 4 e 5: quem comeu mais?
    const [A, B] = sample(rng, NAMES, 2);
    const kinds = level === 4 ? ['unit', 'same'] : ['unit', 'same', 'equal', 'half'];
    const kind = pick(rng, kinds);
    let f1: [number, number];
    let f2: [number, number];
    if (kind === 'unit') {
      const [x, y] = sample(rng, [2, 3, 4, 5, 6, 8], 2);
      f1 = [1, x];
      f2 = [1, y];
    } else if (kind === 'same') {
      const d = pick(rng, [4, 5, 6, 8]);
      const [x, y] = sample(
        rng,
        Array.from({ length: d - 1 }, (_, i) => i + 1),
        2,
      );
      f1 = [x, d];
      f2 = [y, d];
    } else if (kind === 'equal') {
      const [n, d] = pick(
        rng,
        EQUIV_BASE.filter(([, dd]) => dd <= 4),
      );
      const m = int(rng, 2, Math.floor(8 / d));
      f1 = [n, d];
      f2 = [n * m, d * m];
    } else {
      const d = pick(rng, [6, 8, 10]);
      let x: number;
      do x = int(rng, 1, d - 1);
      while (x * 2 === d);
      f1 = [1, 2];
      f2 = [x, d];
    }
    if (rng() < 0.5) [f1, f2] = [f2, f1];
    const c = cmp(f1[0], f1[1], f2[0], f2[1]);
    const right = c > 0 ? 0 : c < 0 ? 1 : 2;
    const bigger = (f: [number, number]) => f[0] + f[1];
    const errorFor = (i: number): string | undefined => {
      if (i === right || i === 2) return undefined;
      if (kind === 'unit') return 'f2-mat-denominador-maior';
      if (kind === 'equal') return 'f2-mat-fracao-numeros-maiores';
      if (i < 2 && bigger(i === 0 ? f1 : f2) > bigger(i === 0 ? f2 : f1))
        return 'f2-mat-fracao-numeros-maiores';
      return undefined;
    };
    const labels = [A, B, 'Comeram igual'];
    const hint =
      kind === 'unit'
        ? 'Quanto mais pedaços a pizza tem, menor é cada pedaço.'
        : kind === 'same'
          ? 'Os pedaços são do mesmo tamanho: quem comeu mais pedaços?'
          : kind === 'equal'
            ? 'Desenhe as duas pizzas: as partes pintadas ocupam o mesmo espaço?'
            : 'Compare com a metade da pizza: é mais ou menos que a metade?';
    const sign = c > 0 ? '>' : c < 0 ? '<' : '=';
    return {
      mold: 'choice',
      key: `pizza:quem:${fr(...f1)}:${fr(...f2)}`,
      objective: 'mat-f2-fracao-comparar',
      prompt: `${A} comeu ${fr(...f1)} de uma pizza e ${B} comeu ${fr(...f2)} de outra pizza igual. Quem comeu mais?`,
      visual: level === 4 ? { kind: 'row', items: [pie(...f1), pie(...f2)], sep: ['ou'] } : undefined,
      hint,
      explain: `${fr(...f1)} ${sign} ${fr(...f2)}: ${c === 0 ? 'os dois comeram a mesma quantidade' : `${c > 0 ? A : B} comeu mais`}.`,
      options: labels.map((text, i) => ({ text, error: errorFor(i) })),
      answer: right,
    };
  },
};

// ------------------------------------------------------------------ Reta das Frações

/** Alvos do nível 5: o texto pedido e a posição (em centésimos). */
const SPOTS: { label: string; eq: string; at: number; misread?: number; error?: string }[] = [
  { label: '1/2', eq: '0,5', at: 50, misread: 12, error: 'f2-mat-fracao-decimal' },
  { label: '1/4', eq: '0,25', at: 25, misread: 14, error: 'f2-mat-fracao-decimal' },
  { label: '3/4', eq: '0,75', at: 75, misread: 34, error: 'f2-mat-fracao-decimal' },
  { label: '1/5', eq: '0,2', at: 20, misread: 15, error: 'f2-mat-fracao-decimal' },
  { label: '2/5', eq: '0,4', at: 40, misread: 25, error: 'f2-mat-fracao-decimal' },
  { label: '3/5', eq: '0,6', at: 60, misread: 35, error: 'f2-mat-fracao-decimal' },
  { label: '4/5', eq: '0,8', at: 80, misread: 45, error: 'f2-mat-fracao-decimal' },
  { label: '1/10', eq: '0,1', at: 10 },
  { label: '3/10', eq: '0,3', at: 30 },
  { label: '7/10', eq: '0,7', at: 70 },
  { label: '9/10', eq: '0,9', at: 90 },
  { label: '0,5', eq: '1/2', at: 50, misread: 5, error: 'f2-mat-virgula' },
  { label: '0,25', eq: '1/4', at: 25 },
  { label: '0,75', eq: '3/4', at: 75 },
  { label: '0,2', eq: '2/10', at: 20, misread: 2, error: 'f2-mat-virgula' },
  { label: '0,4', eq: '4/10', at: 40, misread: 4, error: 'f2-mat-virgula' },
  { label: '0,6', eq: '6/10', at: 60, misread: 6, error: 'f2-mat-virgula' },
  { label: '0,8', eq: '8/10', at: 80, misread: 8, error: 'f2-mat-virgula' },
  { label: '0,1', eq: '1/10', at: 10 },
  { label: '0,9', eq: '9/10', at: 90 },
];

export const retaDasFracoes: LearnGameDef = {
  id: 'reta-das-fracoes',
  name: 'Reta das Frações',
  howTo: 'Descubra que fração ou número com vírgula mora em cada ponto da reta.',
  levels: 5,
  rounds: 8,
  scene: 'ceu',
  generate(level, rng) {
    if (level === 1) {
      const d = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
      const k = int(rng, 1, d - 1);
      const wrong = [{ text: fr(k, d + 1), error: 'f2-mat-contou-tracinhos' }];
      for (const j of shuffle(rng, [k - 1, k + 1]))
        if (j >= 1 && j < d) wrong.push({ text: fr(j, d), error: 'vizinho' });
      wrong.push({ text: fr(d, k), error: 'f2-mat-fracao-invertida' });
      return {
        mold: 'choice',
        key: `reta:${k}/${d}`,
        objective: 'mat-f2-reta-fracoes',
        prompt: 'Que fração está no ponto "?"',
        visual: { kind: 'numberline', min: 0, max: 1, step: 1 / d, labels: [0, 1], point: k / d },
        hint: 'Conte os espaços (não os tracinhos) entre o 0 e o 1: esse é o número de baixo.',
        explain: `De 0 a 1 há ${d} espaços iguais; o ponto está no ${k}º: ${fr(k, d)}.`,
        ...textOpts(rng, fr(k, d), wrong, 3),
      };
    }
    if (level === 2) {
      const d = pick(rng, [2, 3, 4]);
      const max = pick(rng, [2, 3]);
      let k: number;
      do k = int(rng, d + 1, max * d - 1);
      while (k % d === 0);
      const wrong = [{ text: fr(k, max * d), error: 'f2-mat-reta-todo-errado' }];
      for (const j of shuffle(rng, [k - 1, k + 1]))
        if (j % d !== 0) wrong.push({ text: fr(j, d), error: 'vizinho' });
      wrong.push({ text: fr(d, k), error: 'f2-mat-fracao-invertida' });
      return {
        mold: 'choice',
        key: `reta:${k}/${d}:${max}`,
        objective: 'mat-f2-reta-fracoes',
        prompt: 'Que fração está no ponto "?"',
        visual: {
          kind: 'numberline',
          min: 0,
          max,
          step: 1 / d,
          labels: Array.from({ length: max + 1 }, (_, i) => i),
          point: k / d,
        },
        hint: `Cada inteiro (de 0 a 1, de 1 a 2) está cortado em ${d}. Conte quantos pedaços desde o 0.`,
        explain: `Cada inteiro tem ${d} pedaços; do 0 até o ponto são ${k}: ${fr(k, d)}. É mais que um inteiro!`,
        ...textOpts(rng, fr(k, d), wrong, 3),
      };
    }
    if (level <= 4) {
      const w = level === 3 ? 0 : int(rng, 1, 4);
      const t = int(rng, 1, 9);
      const show = (i: number, x: string) => `${i},${x}`;
      const wrong = [{ text: show(w, `0${t}`), error: 'f2-mat-virgula' }];
      if (level === 3) wrong.push({ text: String(t), error: 'f2-mat-virgula' });
      else wrong.push({ text: show(0, String(t)), error: 'f2-mat-esqueceu-inteiro' });
      for (const j of shuffle(rng, [t - 1, t + 1]))
        if (j >= 1 && j <= 9) wrong.push({ text: show(w, String(j)), error: 'vizinho' });
      return {
        mold: 'choice',
        key: `reta:${w}.${t}`,
        objective: 'mat-f2-reta-decimais',
        prompt: 'Que número está no ponto "?"',
        visual: {
          kind: 'numberline',
          min: w,
          max: w + 1,
          step: 0.1,
          labels: level === 3 ? [0, 0.5, 1] : [w, w + 1],
          point: w + t / 10,
        },
        hint: `De ${w} a ${w + 1} há 10 espaços: cada um é um décimo (0,1).`,
        explain: `${w} inteiro${w === 1 ? '' : 's'} e ${t} décimo${t > 1 ? 's' : ''}: ${show(w, String(t))}.`,
        ...textOpts(rng, show(w, String(t)), [...wrong.slice(0, 1), ...shuffle(rng, wrong.slice(1))], 4),
      };
    }
    // nível 5: qual letra marca o número?
    const spot = pick(rng, SPOTS);
    const used = [spot.at];
    const marks: { at: number; error?: string }[] = [{ at: spot.at }];
    if (spot.misread !== undefined && Math.abs(spot.misread - spot.at) >= 8) {
      marks.push({ at: spot.misread, error: spot.error });
      used.push(spot.misread);
    }
    const free = shuffle(
      rng,
      Array.from({ length: 19 }, (_, i) => (i + 1) * 5),
    );
    for (const at of free) {
      if (marks.length >= 3) break;
      if (used.every((u) => Math.abs(u - at) >= 10)) {
        marks.push({ at });
        used.push(at);
      }
    }
    const sorted = [...marks].sort((a, b) => a.at - b.at);
    const letter = (m: { at: number }) => 'ABC'[sorted.indexOf(m)];
    const options: Option[] = sorted.map((m) => ({
      text: letter(m),
      error: m.at === spot.at ? undefined : m.error,
    }));
    return {
      mold: 'choice',
      key: `reta:onde:${spot.label}:${sorted.map((m) => m.at).join('.')}`,
      objective: 'mat-f2-fracao-decimal',
      prompt: `Qual letra marca ${spot.label}?`,
      visual: {
        kind: 'numberline',
        min: 0,
        max: 1,
        step: 0.05,
        labels: [0, 1],
        marks: sorted.map((m) => ({ at: m.at / 100, label: letter(m) })),
      },
      hint: 'Ache primeiro a metade (1/2 = 0,5). O número pedido fica antes ou depois dela?',
      explain: `${spot.label} = ${spot.eq}: fica na letra ${letter(marks[0])}.`,
      options,
      answer: sorted.indexOf(marks[0]),
    };
  },
};
