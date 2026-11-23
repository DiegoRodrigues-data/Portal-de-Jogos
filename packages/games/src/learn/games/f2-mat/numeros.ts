// Números e operações (3º ao 5º ano): tabuada, multiplicação como área, divisão com resto,
// atalhos de cálculo mental e estimativa.
import { int, pick, shuffle } from '../../gen';
import type { LearnGameDef, Visual } from '../../types';
import { brl, fmt, numOpts, sobra, textOpts, type Wrong } from './util';

// ------------------------------------------------------------------ Corrida da Tabuada

const GROUP_EMOJI = ['🍎', '⭐', '🐞', '🌸', '🍓', '🐟', '🎈', '🍪'];

function multHint(x: number, y: number): string {
  if (y === 1 || x === 1) return 'Qualquer número vezes 1 dá ele mesmo.';
  if (y === 10 || x === 10) return 'Vezes 10: ponha um zero no fim do número.';
  if (y === 2 || x === 2) return 'Vezes 2 é o dobro: some o número com ele mesmo.';
  if (y === 5 || x === 5) return 'Vezes 5 é a metade de vezes 10.';
  if (y === 9) return `Vezes 9 é vezes 10 menos uma vez: ${x} × 10 − ${x}.`;
  return `Use um fato que você já sabe: ${x} × ${y - 1} = ${x * (y - 1)}, mais ${x}.`;
}

export const corridaDaTabuada: LearnGameDef = {
  id: 'corrida-da-tabuada',
  name: 'Corrida da Tabuada',
  howTo: 'Responda as contas de vezes e de dividir o mais rápido que conseguir.',
  levels: 5,
  rounds: 10,
  timed: true,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const g = int(rng, 2, 5);
      const s = pick(rng, [2, 3, 4, 5, 10]);
      const e = pick(rng, GROUP_EMOJI);
      const group: Visual = { kind: 'emojis', emoji: e, count: s, layout: 'grid' };
      return {
        mold: 'choice',
        key: `tab:${g}x${s}`,
        objective: 'mat-f2-tabuada',
        prompt: `${g} grupos de ${s}: quanto é ${g} × ${s}?`,
        visual: { kind: 'row', items: Array.from({ length: g }, () => group), sep: Array(g - 1).fill('+') },
        hint: 'Conte de grupo em grupo: some o mesmo número várias vezes.',
        explain: `${g} × ${s} = ${g * s}: são ${g} grupos de ${s}.`,
        ...numOpts(rng, g * s, [
          { value: g + s, error: 'f2-mat-somou-em-vez-de-multiplicar' },
          { value: g * (s + 1), error: 'f2-mat-vizinho-tabuada' },
          { value: (g - 1) * s, error: 'f2-mat-vizinho-tabuada' },
        ]),
      };
    }
    const tables = level === 2 ? [2, 3, 4, 5, 6, 10] : [2, 3, 4, 5, 6, 7, 8, 9];
    const a = pick(rng, tables);
    const b = int(rng, 2, 10);
    const division = level === 4 ? rng() < 0.5 : level === 5 ? rng() < 0.5 : false;
    const typed = level === 5;
    if (division) {
      const c = a * b;
      const base = {
        key: `tab:${c}/${a}`,
        objective: 'mat-f2-divisao-fatos',
        prompt: 'Quanto dá a divisão?',
        visual: { kind: 'big', text: `${c} ÷ ${a} = ?` } as Visual,
        hint: `Pense na tabuada do ${a}: ${a} vezes quanto dá ${c}?`,
        explain: `${c} ÷ ${a} = ${b}, porque ${a} × ${b} = ${c}.`,
      };
      if (typed) return { ...base, mold: 'type', answer: String(b), keyboard: 'numbers' };
      return {
        ...base,
        mold: 'choice',
        ...numOpts(
          rng,
          b,
          [
            { value: b + 1, error: 'f2-mat-vizinho-tabuada' },
            { value: b - 1, error: 'f2-mat-vizinho-tabuada' },
            { value: c - a, error: 'f2-mat-trocou-operacao' },
          ],
          { total: 4, min: 1 },
        ),
      };
    }
    const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
    const p = x * y;
    const base = {
      key: `tab:${x}x${y}`,
      objective: 'mat-f2-tabuada',
      prompt: 'Quanto dá a conta de vezes?',
      visual: { kind: 'big', text: `${x} × ${y} = ?` } as Visual,
      hint: multHint(x, y),
      explain: `${x} × ${y} = ${p}: são ${x} grupos de ${y}.`,
    };
    if (typed) return { ...base, mold: 'type', answer: String(p), keyboard: 'numbers' };
    const extra: Wrong[] = [
      { value: x + y, error: 'f2-mat-somou-em-vez-de-multiplicar' },
      { value: x * (y + 1), error: 'f2-mat-vizinho-tabuada' },
      { value: x * (y - 1), error: 'f2-mat-vizinho-tabuada' },
      { value: (x + 1) * y, error: 'f2-mat-vizinho-tabuada' },
    ];
    return {
      ...base,
      mold: 'choice',
      ...numOpts(rng, p, [extra[0], ...shuffle(rng, extra.slice(1))], { total: level >= 3 ? 4 : 3, min: 1 }),
    };
  },
};

// ------------------------------------------------------------------ Fábrica de Retângulos

function grid(cols: number, rows: number, split = cols): Visual {
  const marks: { c: number; r: number; text: string }[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) marks.push({ c, r, text: c < split ? '🟦' : '🟧' });
  return { kind: 'coords', cols, rows, marks };
}

export const fabricaDeRetangulos: LearnGameDef = {
  id: 'fabrica-de-retangulos',
  name: 'Fábrica de Retângulos',
  howTo: 'Descubra quantos quadradinhos tem cada retângulo usando a multiplicação.',
  levels: 5,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const r = int(rng, level === 1 ? 2 : 3, level === 1 ? 5 : 6);
      const c = int(rng, level === 1 ? 2 : 3, level === 1 ? 6 : 8);
      const explain = `${r} fileiras de ${c}: ${r} × ${c} = ${r * c}.`;
      if (level === 1)
        return {
          mold: 'choice',
          key: `ret:area:${r}x${c}`,
          objective: 'mat-f2-multiplicacao-retangular',
          prompt: 'Quantos quadradinhos tem o retângulo?',
          visual: grid(c, r),
          hint: 'Conte quantos tem em uma fileira e quantas fileiras são.',
          explain,
          ...numOpts(rng, r * c, [
            { value: r + c, error: 'f2-mat-somou-em-vez-de-multiplicar' },
            { value: (r + 1) * c, error: 'contou-a-mais' },
            { value: (r - 1) * c, error: 'contou-a-menos' },
          ]),
        };
      const wrong = [
        { text: `${r} + ${c}`, error: 'f2-mat-somou-em-vez-de-multiplicar', v: r + c },
        { text: `${r} × ${c + 1}`, error: 'contou-a-mais', v: r * (c + 1) },
        { text: `${r - 1} × ${c}`, error: 'contou-a-menos', v: (r - 1) * c },
        { text: `${r + 1} × ${c}`, error: 'contou-a-mais', v: (r + 1) * c },
      ]
        .filter((w) => w.v !== r * c)
        .map(({ text, error }) => ({ text, error }));
      return {
        mold: 'choice',
        key: `ret:conta:${r}x${c}`,
        objective: 'mat-f2-multiplicacao-retangular',
        prompt: 'Qual conta dá o total de quadradinhos?',
        visual: grid(c, r),
        hint: 'Quantas fileiras? Quantos em cada fileira? Junte com "vezes".',
        explain,
        ...textOpts(rng, `${r} × ${c}`, [wrong[0], ...shuffle(rng, wrong.slice(1))], 3),
      };
    }
    if (level <= 4) {
      const r = int(rng, 3, 7);
      const c = int(rng, 6, 9);
      const k = pick(rng, c - 5 >= 2 ? [5, 4] : [5, 4, 3]);
      const rest = c - k;
      const explain = `${r} × ${k} = ${r * k} e ${r} × ${rest} = ${r * rest}; ${r * k} + ${r * rest} = ${r * c}.`;
      if (level === 3)
        return {
          mold: 'choice',
          key: `ret:parte:${r}x${c}:${k}`,
          objective: 'mat-f2-multiplicacao-repartir',
          prompt: 'O retângulo foi repartido em duas cores. Qual conta mostra isso?',
          visual: grid(c, r, k),
          hint: 'Faça uma conta de vezes para o azul e outra para o laranja.',
          explain,
          ...textOpts(
            rng,
            `${r} × ${k} + ${r} × ${rest}`,
            shuffle(rng, [
              { text: `${r} × ${k} + ${rest}`, error: 'f2-mat-distributiva-incompleta' },
              { text: `${r} × ${k} + ${r} × ${rest + 1}`, error: 'contou-a-mais' },
              { text: `${r} + ${k} + ${r} + ${rest}`, error: 'f2-mat-somou-em-vez-de-multiplicar' },
            ]),
            3,
          ),
        };
      return {
        mold: 'choice',
        key: `ret:total:${r}x${c}:${k}`,
        objective: 'mat-f2-multiplicacao-repartir',
        prompt: `Use as duas partes: quanto é ${r} × ${c}?`,
        visual: grid(c, r, k),
        hint: `Azul: ${r} × ${k}. Laranja: ${r} × ${rest}. Depois some as duas partes.`,
        explain,
        ...numOpts(
          rng,
          r * c,
          [
            { value: r * k + rest, error: 'f2-mat-distributiva-incompleta' },
            { value: r * k, error: 'f2-mat-distributiva-incompleta' },
            { value: r * (c + 1), error: 'f2-mat-vizinho-tabuada' },
            { value: r * (c - 1), error: 'f2-mat-vizinho-tabuada' },
          ],
          { total: 4 },
        ),
      };
    }
    const r = int(rng, 3, 9);
    const c = int(rng, 11, 19);
    const u = c - 10;
    return {
      mold: 'type',
      key: `ret:grande:${r}x${c}`,
      objective: 'mat-f2-multiplicacao-repartir',
      prompt: 'Reparta em pedaços fáceis e calcule.',
      visual: { kind: 'big', text: `${r} × ${c} = ?` },
      hint: `Reparta o ${c} em 10 + ${u}: ${r} × 10 e ${r} × ${u}.`,
      explain: `${r} × 10 = ${r * 10} e ${r} × ${u} = ${r * u}; ${r * 10} + ${r * u} = ${r * c}.`,
      answer: String(r * c),
      keyboard: 'numbers',
    };
  },
};

// ------------------------------------------------------------------ Divide a Colheita

const CROPS = [
  { e: '🍊', n: 'laranjas' },
  { e: '🍎', n: 'maçãs' },
  { e: '🥕', n: 'cenouras' },
  { e: '🌽', n: 'espigas de milho' },
  { e: '🍋', n: 'limões' },
  { e: '🥭', n: 'mangas' },
  { e: '🍅', n: 'tomates' },
  { e: '🍓', n: 'morangos' },
  { e: '🥔', n: 'batatas' },
  { e: '🍐', n: 'peras' },
  { e: '🥥', n: 'cocos' },
  { e: '🍌', n: 'bananas' },
];

/** Problemas em que o resto muda a resposta: arredondar para cima (`up`) ou para baixo. */
const REST_CONTEXTS: { id: string; up: boolean; k: number[]; text: (n: number, k: number) => string }[] = [
  {
    id: 'barco',
    up: true,
    k: [4, 5, 6],
    text: (n, k) =>
      `${n} crianças vão passear de barco. Cabem ${k} em cada barco. Quantos barcos são precisos?`,
  },
  {
    id: 'mesa',
    up: true,
    k: [4, 6, 8],
    text: (n, k) => `Na festa há ${n} convidados e cada mesa tem ${k} lugares. Quantas mesas são precisas?`,
  },
  {
    id: 'carro',
    up: true,
    k: [3, 4],
    text: (n, k) => `${n} pessoas vão ao jogo, ${k} em cada carro. Quantos carros são precisos?`,
  },
  {
    id: 'viagem',
    up: true,
    k: [5, 6, 8],
    text: (n, k) => `O elevador leva ${k} pessoas por vez. Quantas viagens para levar ${n} pessoas?`,
  },
  {
    id: 'ovos',
    up: false,
    k: [6],
    text: (n, k) => `Com ${n} ovos, quantas caixas de ${k} ovos ficam cheias?`,
  },
  {
    id: 'colar',
    up: false,
    k: [7, 8, 9],
    text: (n, k) => `Cada colar leva ${k} contas. Com ${n} contas, quantos colares ficam prontos?`,
  },
  {
    id: 'pacote',
    up: false,
    k: [4, 5],
    text: (n, k) => `${n} figurinhas, ${k} em cada pacote. Quantos pacotes completos?`,
  },
  {
    id: 'equipe',
    up: false,
    k: [5, 6],
    text: (n, k) => `${n} crianças formam times de ${k}. Quantos times completos?`,
  },
];

export const divideAColheita: LearnGameDef = {
  id: 'divide-a-colheita',
  name: 'Divide a Colheita',
  howTo: 'Reparta a colheita em partes iguais e veja quanto sobra.',
  levels: 5,
  rounds: 8,
  scene: 'cerrado',
  generate(level, rng) {
    const crop = pick(rng, CROPS);
    if (level <= 2) {
      const k = int(rng, 2, 5);
      const q = int(rng, 2, 5);
      const r = level === 1 ? 0 : int(rng, 1, k - 1);
      const n = k * q + r;
      const visual: Visual = {
        kind: 'row',
        items: [
          { kind: 'emojis', emoji: crop.e, count: n, layout: 'grid' },
          { kind: 'emojis', emoji: '🧺', count: k, layout: 'row' },
        ],
        sep: ['➜'],
      };
      if (level === 1)
        return {
          mold: 'choice',
          key: `colheita:${n}/${k}`,
          objective: 'mat-f2-divisao-resto',
          prompt: `Reparta ${n} ${crop.n} em ${k} cestas iguais. Quantas em cada?`,
          visual,
          hint: 'Ponha uma em cada cesta, de novo e de novo, até acabar.',
          explain: `${n} ÷ ${k} = ${q}: ${k} cestas com ${q} em cada.`,
          ...numOpts(rng, q, [{ value: n - k, error: 'f2-mat-trocou-operacao' }], { min: 1 }),
        };
      const wrong = [
        { text: `${q} em cada, sem sobrar nada`, error: 'f2-mat-esqueceu-resto' },
        { text: `${q} em cada, ${sobra(r + 1)}`, error: 'contou-a-mais' },
      ];
      if (q > 1) wrong.push({ text: `${q - 1} em cada, ${sobra(r + k)}`, error: 'f2-mat-resto-grande' });
      return {
        mold: 'choice',
        key: `colheita:${n}/${k}`,
        objective: 'mat-f2-divisao-resto',
        prompt: `${n} ${crop.n} em ${k} cestas iguais. Quantas em cada? Sobra alguma?`,
        visual,
        hint: 'Reparta de uma em uma. Quando não der para dar mais uma para cada cesta, o que fica é a sobra.',
        explain: `${k} × ${q} = ${k * q}; ${n} − ${k * q} = ${r}. Ficam ${q} em cada e ${sobra(r)}.`,
        ...textOpts(rng, `${q} em cada, ${sobra(r)}`, shuffle(rng, wrong), 3),
      };
    }
    if (level === 3) {
      const k = int(rng, 3, 9);
      const q = int(rng, 3, 9);
      const r = int(rng, 1, k - 1);
      const n = k * q + r;
      return {
        mold: 'choice',
        key: `colheita:r:${n}/${k}`,
        objective: 'mat-f2-divisao-resto',
        prompt: `${n} ${crop.n} em caixas de ${k}. Quantas sobram fora das caixas?`,
        visual: { kind: 'big', text: `${n} ÷ ${k}` },
        hint: `Qual é o número da tabuada do ${k} mais perto de ${n}, sem passar?`,
        explain: `${k} × ${q} = ${k * q}; ${n} − ${k * q} = ${r}. Enchem ${q} caixas e ${sobra(r)}.`,
        ...numOpts(
          rng,
          r,
          [
            { value: q, error: 'f2-mat-trocou-quociente-resto' },
            { value: r + k, error: 'f2-mat-resto-grande' },
            { value: 0, error: 'f2-mat-esqueceu-resto' },
          ],
          { total: 4 },
        ),
      };
    }
    if (level === 4) {
      const ctx = pick(rng, REST_CONTEXTS);
      const k = pick(rng, ctx.k);
      const q = int(rng, 3, 9);
      const r = int(rng, 1, k - 1);
      const n = k * q + r;
      const ans = ctx.up ? q + 1 : q;
      return {
        mold: 'choice',
        key: `colheita:${ctx.id}:${n}/${k}`,
        objective: 'mat-f2-divisao-problemas',
        prompt: ctx.text(n, k),
        hint: ctx.up
          ? 'Faça a divisão e pense: quem sobrou também precisa ir!'
          : 'Faça a divisão e pense: o que sobrou dá para completar mais um?',
        explain: ctx.up
          ? `${n} ÷ ${k} = ${q} e ${sobra(r)}. Quem sobrou precisa de mais um: ${q + 1}.`
          : `${n} ÷ ${k} = ${q} e ${sobra(r)}. O que sobrou não completa outro: ${q}.`,
        ...numOpts(
          rng,
          ans,
          [
            { value: ctx.up ? q : q + 1, error: 'f2-mat-resto-sentido' },
            { value: r, error: 'f2-mat-trocou-quociente-resto' },
          ],
          { min: 1 },
        ),
      };
    }
    const k = int(rng, 2, 9);
    const q = int(rng, 11, 25);
    const n = k * q;
    return {
      mold: 'type',
      key: `colheita:${n}/${k}`,
      objective: 'mat-f2-divisao-problemas',
      prompt: `${n} ${crop.n} em ${k} caixas iguais. Quantas em cada caixa?`,
      visual: { kind: 'big', text: `${n} ÷ ${k}` },
      hint: `Comece com 10 em cada caixa: ${k} × 10 = ${k * 10}. Quanto falta repartir?`,
      explain: `${n} ÷ ${k} = ${q}, porque ${k} × ${q} = ${n}.`,
      answer: String(q),
      keyboard: 'numbers',
    };
  },
};

// ------------------------------------------------------------------ Atalhos de Cálculo

export const atalhosDeCalculo: LearnGameDef = {
  id: 'atalhos-de-calculo',
  name: 'Atalhos de Cálculo',
  howTo: 'Aprenda truques para fazer contas de cabeça: repartir, arredondar e acertar.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      // decompor: dezenas com dezenas, unidades com unidades
      let a: number;
      let b: number;
      do {
        a = int(rng, 12, 68);
        b = int(rng, 12, 39);
      } while (level === 1 ? (a % 10) + (b % 10) > 9 : (a % 10) + (b % 10) < 10);
      const d = a - (a % 10) + b - (b % 10);
      const u = (a % 10) + (b % 10);
      if (level === 1)
        return {
          mold: 'choice',
          key: `atalho:${a}+${b}`,
          objective: 'mat-f2-decompor-somar',
          prompt: 'Some as dezenas, depois as unidades. Quanto dá?',
          visual: {
            kind: 'big',
            text: `${a} + ${b} = ${a - (a % 10)} + ${b - (b % 10)} + ${a % 10} + ${b % 10}`,
          },
          hint: `Dezenas: ${a - (a % 10)} + ${b - (b % 10)} = ${d}. Agora junte as unidades.`,
          explain: `${d} + ${u} = ${a + b}.`,
          ...numOpts(rng, a + b),
        };
      return {
        mold: 'choice',
        key: `atalho:${a}+${b}`,
        objective: 'mat-f2-decompor-somar',
        prompt: 'Faça de cabeça: quanto dá?',
        visual: { kind: 'big', text: `${a} + ${b}` },
        hint: 'Some as dezenas e depois as unidades. Unidades passaram de 10? Vira mais uma dezena.',
        explain: `${d} + ${u} = ${a + b}.`,
        ...numOpts(rng, a + b, [{ value: a + b - 10, error: 'f2-mat-esqueceu-reserva' }], { total: 4 }),
      };
    }
    if (level <= 4) {
      const add = level === 3;
      const k = pick(rng, [1, 2]);
      const round = int(rng, 2, 6) * 10;
      const b = round - k; // termina em 8 ou 9
      const a = add ? int(rng, 21, 75) : int(rng, round + 3, Math.min(99, round + 60));
      if (add)
        return {
          mold: 'choice',
          key: `atalho:${a}+${b}`,
          objective: 'mat-f2-arredondar-compensar',
          prompt: `Arredonde e acerte: some ${round} e tire ${k}.`,
          visual: { kind: 'big', text: `${a} + ${b} = ${a} + ${round} − ${k}` },
          hint: `${a} + ${round} é fácil. Depois tire ${k}, porque somou ${k} a mais.`,
          explain: `${a} + ${round} = ${a + round}; ${a + round} − ${k} = ${a + b}.`,
          ...numOpts(
            rng,
            a + b,
            [
              { value: a + round + k, error: 'f2-mat-compensou-ao-contrario' },
              { value: a + round, error: 'f2-mat-esqueceu-compensar' },
            ],
            { total: 4 },
          ),
        };
      const wrong: Wrong[] = [
        { value: a - round - k, error: 'f2-mat-compensou-ao-contrario' },
        { value: a - round, error: 'f2-mat-esqueceu-compensar' },
      ];
      if (a % 10 < b % 10) {
        const t = Math.floor(a / 10) - Math.floor(b / 10);
        wrong.push({ value: t * 10 + (b % 10) - (a % 10), error: 'f2-mat-menor-do-maior' });
      }
      return {
        mold: 'choice',
        key: `atalho:${a}-${b}`,
        objective: 'mat-f2-arredondar-compensar',
        prompt: 'Faça de cabeça, com um atalho: quanto dá?',
        visual: { kind: 'big', text: `${a} − ${b}` },
        hint: `Tire ${round}, que é fácil. Você tirou ${k} a mais: devolva ${k}.`,
        explain: `${a} − ${round} = ${a - round}; ${a - round} + ${k} = ${a - b}.`,
        ...numOpts(rng, a - b, wrong, { total: 4 }),
      };
    }
    const kind = pick(rng, ['x5', 'x9', 'x4', 'x11'] as const);
    let n: number;
    let m: number;
    let hint: string;
    let explain: string;
    if (kind === 'x5') {
      n = int(rng, 6, 49) * 2;
      m = 5;
      hint = 'Vezes 5 é vezes 10 e depois a metade.';
      explain = `${n} × 10 = ${n * 10}; a metade é ${n * 5}.`;
    } else if (kind === 'x9') {
      n = int(rng, 11, 30);
      m = 9;
      hint = 'Vezes 9 é vezes 10 menos uma vez.';
      explain = `${n} × 10 = ${n * 10}; ${n * 10} − ${n} = ${n * 9}.`;
    } else if (kind === 'x4') {
      n = int(rng, 13, 49);
      m = 4;
      hint = 'Vezes 4 é o dobro do dobro.';
      explain = `O dobro de ${n} é ${n * 2}; o dobro de ${n * 2} é ${n * 4}.`;
    } else {
      n = int(rng, 12, 45);
      m = 11;
      hint = 'Vezes 11 é vezes 10 mais uma vez.';
      explain = `${n} × 10 = ${n * 10}; ${n * 10} + ${n} = ${n * 11}.`;
    }
    return {
      mold: 'type',
      key: `atalho:${n}x${m}`,
      objective: 'mat-f2-multiplicar-de-cabeca',
      prompt: 'Use um atalho e calcule de cabeça.',
      visual: { kind: 'big', text: `${n} × ${m} = ?` },
      hint,
      explain,
      answer: String(n * m),
      keyboard: 'numbers',
    };
  },
};

// ------------------------------------------------------------------ Estimativa Relâmpago

const r10 = (n: number) => Math.round(n / 10) * 10;
const r100 = (n: number) => Math.round(n / 100) * 100;
const band = (v: number, cuts: [number, number]) => (v < cuts[0] ? 0 : v < cuts[1] ? 1 : 2);
/** A estimativa fica na mesma faixa do valor exato (e não em cima de um limite). */
const sameBand = (exact: number, est: number, cuts: [number, number]) =>
  band(exact, cuts) === band(est, cuts) && !cuts.includes(est);

function bandItem(
  key: string,
  expr: string,
  value: number,
  cuts: [number, number],
  hint: string,
  explain: string,
) {
  const labels = [
    `Menos de ${fmt(cuts[0])}`,
    `Entre ${fmt(cuts[0])} e ${fmt(cuts[1])}`,
    `Mais de ${fmt(cuts[1])}`,
  ];
  const right = band(value, cuts);
  return {
    mold: 'choice' as const,
    key,
    objective: 'mat-f2-estimar',
    prompt: 'Sem fazer a conta toda: o resultado fica...',
    visual: { kind: 'big', text: expr } as Visual,
    hint,
    explain,
    options: labels.map((text, i) => (i === right ? { text } : { text, error: 'f2-mat-estimou-longe' })),
    answer: right,
  };
}

export const estimativaRelampago: LearnGameDef = {
  id: 'estimativa-relampago',
  name: 'Estimativa Relâmpago',
  howTo: 'Arredonde os números e escolha a resposta mais perto, antes de fazer a conta.',
  levels: 4,
  rounds: 10,
  timed: true,
  scene: 'ceu',
  generate(level, rng) {
    if (level === 1) {
      let a: number;
      let b: number;
      do {
        a = int(rng, 12, 79);
        b = int(rng, 12, 69);
        // a estimativa (arredondada) cai na mesma faixa da conta exata
      } while (
        Math.abs(a + b - 50) < 6 ||
        Math.abs(a + b - 100) < 6 ||
        !sameBand(a + b, r10(a) + r10(b), [50, 100])
      );
      const ra = r10(a);
      const rb = r10(b);
      return bandItem(
        `estima:${a}+${b}`,
        `${a} + ${b}`,
        a + b,
        [50, 100],
        'Arredonde para a dezena mais perto e some de cabeça.',
        `${a} é perto de ${ra} e ${b} é perto de ${rb}: dá uns ${ra + rb} (a conta exata é ${a + b}).`,
      );
    }
    if (level === 2) {
      const minus = rng() < 0.4;
      let a: number;
      let b: number;
      let v: number;
      const cuts: [number, number] = minus ? [100, 300] : [500, 1000];
      do {
        a = int(rng, minus ? 250 : 120, minus ? 899 : 780);
        b = int(rng, minus ? 110 : 120, minus ? a - 20 : 690);
        v = minus ? a - b : a + b;
      } while (
        v <= 0 ||
        Math.abs(v - cuts[0]) < 25 ||
        Math.abs(v - cuts[1]) < 25 ||
        !sameBand(v, minus ? r100(a) - r100(b) : r100(a) + r100(b), cuts)
      );
      const ra = r100(a);
      const rb = r100(b);
      const sign = minus ? '−' : '+';
      return bandItem(
        `estima:${a}${minus ? '-' : '+'}${b}`,
        `${a} ${sign} ${b}`,
        v,
        cuts,
        'Arredonde para a centena mais perto (100, 200, 300...) e faça de cabeça.',
        `${a} é perto de ${ra} e ${b} é perto de ${rb}: dá uns ${fmt(minus ? ra - rb : ra + rb)} (a conta exata é ${fmt(v)}).`,
      );
    }
    if (level === 3) {
      let a: number;
      let b: number;
      let right: number;
      do {
        a = int(rng, 21, 98);
        b = int(rng, 3, 9);
        right = Math.round((a * b) / 100) * 100;
      } while (a * b < 150 || Math.abs(a * b - right) > 30);
      const ra = Math.round(a / 10) * 10;
      return {
        mold: 'choice',
        key: `estima:${a}x${b}`,
        objective: 'mat-f2-estimar',
        prompt: 'O resultado fica mais perto de qual?',
        visual: { kind: 'big', text: `${a} × ${b}` },
        hint: `Arredonde ${a} para ${ra} e multiplique por ${b}.`,
        explain: `${ra} × ${b} = ${ra * b}, perto de ${fmt(right)} (a conta exata é ${fmt(a * b)}).`,
        ...numOpts(
          rng,
          right,
          [
            { value: right * 10, error: 'f2-mat-ordem-de-grandeza' },
            { value: right + 100, error: 'f2-mat-estimou-longe' },
            { value: right - 100, error: 'f2-mat-estimou-longe' },
          ],
          { total: 4, min: 100, deltas: [200, -200] },
        ),
      };
    }
    // preços
    const ITEMS = ['📓', '✏️', '🧃', '🍪', '🧸', '🎨', '🪀', '📚', '🧢', '🍫'];
    let prices: number[];
    let total: number;
    let right: number;
    do {
      prices = Array.from({ length: 3 }, () => int(rng, 1, 18) * 100 + pick(rng, [90, 95, 99, 50, 10, 5]));
      total = prices.reduce((s, p) => s + p, 0);
      right = Math.round(total / 500) * 500;
    } while (Math.abs(total - right) > 150 || right < 1000);
    const items = shuffle(rng, ITEMS).slice(0, 3);
    const reais = (c: number) => `uns R$ ${fmt(c / 100)}`;
    return {
      mold: 'choice',
      key: `estima:rs:${prices.join('+')}`,
      objective: 'mat-f2-estimar',
      prompt: 'A conta vai dar mais ou menos quanto?',
      visual: {
        kind: 'row',
        items: prices.map((p, i) => ({ kind: 'big', text: `${items[i]} ${brl(p)}` }) as Visual),
        sep: ['+', '+'],
      },
      hint: 'Arredonde cada preço para o real mais perto e some.',
      explain: `Arredondando: ${prices.map((p) => `R$ ${Math.round(p / 100)}`).join(' + ')} = R$ ${prices.reduce((s, p) => s + Math.round(p / 100), 0)}. A conta exata dá ${brl(total)}.`,
      ...numOpts(
        rng,
        right,
        [
          { value: right + 500, error: 'f2-mat-estimou-longe' },
          { value: right - 500, error: 'f2-mat-estimou-longe' },
          { value: right * 10, error: 'f2-mat-ordem-de-grandeza' },
        ],
        { total: 3, min: 500, show: reais, deltas: [1000, -1000] },
      ),
    };
  },
};
