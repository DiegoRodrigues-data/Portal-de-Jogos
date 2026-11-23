// Dinheiro e educação financeira: Mercadinho, Troco Certo e Mesada Esperta.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import { brl, fewestCoins, fmt, numOpts, textOpts } from './util';

const COINS = [100, 50, 25, 10, 5];
const MONEY = [10000, 5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5];

const PRODUCTS = [
  { e: '🍌', n: 'banana' },
  { e: '🥛', n: 'leite' },
  { e: '🍞', n: 'pão' },
  { e: '🧃', n: 'suco' },
  { e: '🍪', n: 'biscoito' },
  { e: '🧀', n: 'queijo' },
  { e: '🍎', n: 'maçã' },
  { e: '🥚', n: 'ovos' },
  { e: '🍫', n: 'chocolate' },
  { e: '🧼', n: 'sabonete' },
  { e: '📓', n: 'caderno' },
  { e: '✏️', n: 'lápis' },
  { e: '🍉', n: 'melancia' },
  { e: '🥕', n: 'cenoura' },
];

const priceTag = (p: { e: string }, cents: number): Visual => ({ kind: 'big', text: `${p.e} ${brl(cents)}` });

// ------------------------------------------------------------------ Mercadinho

/** Valores a comparar no nível 4: pacotes em kg com 1 ou 2 casas depois da vírgula. */
function weightSet(rng: () => number): { hundredths: number; text: string; naive: number }[] {
  const w = int(rng, 1, 3);
  const twoPlaces = () => {
    let h: number;
    do h = int(rng, 11, 99);
    while (h % 10 === 0);
    return h;
  };
  for (;;) {
    const a = int(rng, 1, 9);
    const b = twoPlaces();
    const c = rng() < 0.4 ? int(rng, 1, 9) : twoPlaces();
    const vals = [
      { hundredths: w * 100 + a * 10, text: `${w},${a} kg`, naive: a },
      { hundredths: w * 100 + b, text: `${w},${b} kg`, naive: b },
      { hundredths: w * 100 + c, text: `${w},${String(c).padStart(2, '0')} kg`, naive: c },
    ];
    if (new Set(vals.map((v) => v.hundredths)).size === 3) return vals;
  }
}

/** "1,5 kg" → "1,50 kg" (mesmo número de casas para comparar). */
const twoDigits = (h: number) => `${Math.floor(h / 100)},${String(h % 100).padStart(2, '0')} kg`;

export const mercadinho: LearnGameDef = {
  id: 'mercadinho',
  name: 'Mercadinho',
  howTo: 'Conte o dinheiro, some as compras, confira o troco e ache o mais barato.',
  levels: 5,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const n = int(rng, 3, 6);
      const cents = Array.from({ length: n }, () => pick(rng, [500, 200, 100, 100, 50, 50, 25, 10])).sort(
        (a, b) => b - a,
      );
      const total = cents.reduce((s, c) => s + c, 0);
      const small = cents.filter((c) => c < 500);
      const some = pick(rng, small.length ? small : cents);
      return {
        mold: 'choice',
        key: `merc:conta:${cents.join('.')}`,
        objective: 'mat-f2-dinheiro-decimal',
        prompt: 'Quanto dinheiro tem aqui?',
        visual: { kind: 'coins', cents },
        hint: 'Comece pelas cédulas e moedas de maior valor e vá somando.',
        explain: `${cents.map(brl).join(' + ')} = ${brl(total)}.`,
        ...numOpts(
          rng,
          total,
          [
            { value: n * 100, error: 'f2-mat-contou-moedas' },
            { value: total + some, error: 'contou-a-mais' },
            { value: total - some, error: 'contou-a-menos' },
          ],
          { total: 4, min: 5, show: brl, deltas: [50, -50, 100, -100] },
        ),
      };
    }
    if (level === 2) {
      const [p1, p2] = sample(rng, PRODUCTS, 2);
      const c1 = int(rng, 1, 8) * 100 + int(rng, 1, 19) * 5;
      const c2 = int(rng, 1, 6) * 100 + int(rng, 1, 19) * 5;
      const carry = (c1 % 100) + (c2 % 100) >= 100;
      return {
        mold: 'choice',
        key: `merc:soma:${c1}+${c2}`,
        objective: 'mat-f2-dinheiro-decimal',
        prompt: `Quanto custam juntos ${p1.n} e ${p2.n}?`,
        visual: { kind: 'row', items: [priceTag(p1, c1), priceTag(p2, c2)], sep: ['+'] },
        hint: 'Some os reais com os reais e os centavos com os centavos. 100 centavos = 1 real.',
        explain: `${brl(c1)} + ${brl(c2)} = ${brl(c1 + c2)}.${carry ? ' Os centavos passaram de 100: viraram mais 1 real.' : ''}`,
        ...numOpts(rng, c1 + c2, carry ? [{ value: c1 + c2 - 100, error: 'f2-mat-esqueceu-reserva' }] : [], {
          total: 3,
          min: 5,
          show: brl,
          deltas: [10, -10, 100, -100, 50],
        }),
      };
    }
    if (level === 3) {
      const p = pick(rng, PRODUCTS);
      const price = int(rng, 1, 18) * 100 + int(rng, 1, 19) * 5;
      const paid = [500, 1000, 2000].find((x) => x > price) ?? 2000;
      const t = paid - price;
      return {
        mold: 'choice',
        key: `merc:troco:${price}:${paid}`,
        objective: 'fin-f2-troco',
        prompt: `${p.e} custa ${brl(price)}. Pagou com ${brl(paid)}. Qual é o troco?`,
        visual: { kind: 'row', items: [priceTag(p, price), { kind: 'coins', cents: [paid] }], sep: ['💵'] },
        hint: `Conte do preço até ${brl(paid)}: primeiro até o próximo real, depois o resto.`,
        explain: `${brl(paid)} − ${brl(price)} = ${brl(t)}. Confira: ${brl(price)} + ${brl(t)} = ${brl(paid)}.`,
        ...numOpts(
          rng,
          t,
          [
            { value: t + 100, error: 'f2-mat-esqueceu-reserva' },
            { value: paid + price, error: 'f2-mat-troco-somou' },
          ],
          { total: 4, min: 5, show: brl, deltas: [10, -10, 50, -50] },
        ),
      };
    }
    if (level === 4) {
      const vals = weightSet(rng);
      const heavy = rng() < 0.5;
      const pickBy = (f: (v: (typeof vals)[number]) => number) =>
        vals.reduce((a, b) => (heavy ? (f(b) > f(a) ? b : a) : f(b) < f(a) ? b : a));
      const right = pickBy((v) => v.hundredths);
      const naive = pickBy((v) => v.naive);
      const p = pick(rng, [
        { e: '🍚', n: 'arroz' },
        { e: '🫘', n: 'feijão' },
        { e: '🧀', n: 'queijo' },
        { e: '🍇', n: 'uva' },
        { e: '🥩', n: 'carne' },
        { e: '🍬', n: 'bala' },
      ]);
      const opts: Option[] = shuffle(rng, vals).map((v) => ({
        text: v.text,
        error: v === right ? undefined : v === naive ? 'f2-mat-decimal-comprido' : undefined,
      }));
      return {
        mold: 'choice',
        key: `merc:peso:${heavy ? 'max' : 'min'}:${vals.map((v) => v.hundredths).join('.')}`,
        objective: 'mat-f2-comparar-decimais',
        prompt: `Qual pacote de ${p.n} ${p.e} é o mais ${heavy ? 'pesado' : 'leve'}?`,
        hint: 'Compare primeiro os inteiros, depois os décimos (o 1º número depois da vírgula), depois os centésimos.',
        explain: `Com duas casas depois da vírgula: ${vals.map((v) => twoDigits(v.hundredths)).join(', ')}. O mais ${heavy ? 'pesado' : 'leve'} é ${right.text}.`,
        options: opts,
        answer: opts.findIndex((o) => o.text === right.text),
      };
    }
    // nível 5: preço de cada um
    const item = pick(rng, [
      { e: '🧃', one: 'suco', many: 'sucos' },
      { e: '🥖', one: 'pão', many: 'pães' },
      { e: '✏️', one: 'lápis', many: 'lápis' },
      { e: '📓', one: 'caderno', many: 'cadernos' },
      { e: '🧼', one: 'sabonete', many: 'sabonetes' },
      { e: '🍦', one: 'picolé', many: 'picolés' },
    ]);
    let q1: number;
    let q2: number;
    let u1: number;
    let u2: number;
    do {
      q2 = int(rng, 1, 2);
      q1 = int(rng, q2 + 1, 6);
      u2 = int(rng, 8, 20) * 25;
      u1 = u2 - int(rng, 1, 4) * 25;
    } while (q1 * u1 <= q2 * u2);
    const a = `${q1} ${item.many} por ${brl(q1 * u1)}`;
    const b = `${q2} ${q2 === 1 ? item.one : item.many} por ${brl(q2 * u2)}`;
    const right: Option = { text: a };
    return {
      mold: 'choice',
      key: `merc:cada:${q1}x${u1}:${q2}x${u2}`,
      objective: 'fin-f2-preco-unidade',
      prompt: `Em qual oferta cada ${item.one} ${item.e} sai mais barato?`,
      hint: 'Descubra quanto custa UM em cada oferta: divida o preço pela quantidade.',
      explain: `${brl(q1 * u1)} ÷ ${q1} = ${brl(u1)} cada; ${brl(q2 * u2)} ÷ ${q2} = ${brl(u2)} cada.`,
      ...choices(rng, right, [{ text: b, error: 'f2-mat-preco-total' }, { text: 'Sai igual nas duas' }], 3),
    };
  },
};

// ------------------------------------------------------------------ Troco Certo

export const trocoCerto: LearnGameDef = {
  id: 'troco-certo',
  name: 'Troco Certo',
  howTo: 'Seja o caixa da loja: calcule o troco e dê com o menor número de moedas e cédulas.',
  levels: 4,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    if (level <= 2) {
      const p = pick(rng, PRODUCTS);
      const price = level === 1 ? int(rng, 1, 19) * 100 : int(rng, 1, 19) * 100 + int(rng, 1, 19) * 5;
      const paid = [500, 1000, 2000, 5000].filter((x) => x > price)[level === 1 ? int(rng, 0, 1) : 0];
      const t = paid - price;
      const up = Math.ceil(price / 100) * 100;
      return {
        mold: 'choice',
        key: `troco:${price}:${paid}`,
        objective: 'fin-f2-troco',
        prompt: `Custa ${brl(price)}. O cliente pagou com ${brl(paid)}. Qual é o troco?`,
        visual: { kind: 'row', items: [priceTag(p, price), { kind: 'coins', cents: [paid] }], sep: ['💵'] },
        hint:
          level === 1
            ? `Conte do ${brl(price)} até ${brl(paid)}.`
            : `Complete até o real inteiro (${brl(up)}) e depois até ${brl(paid)}.`,
        explain:
          level === 1 || up === price
            ? `${brl(paid)} − ${brl(price)} = ${brl(t)}.`
            : `${brl(price)} + ${brl(up - price)} = ${brl(up)}; ${brl(up)} + ${brl(paid - up)} = ${brl(paid)}. Troco: ${brl(t)}.`,
        ...numOpts(
          rng,
          t,
          [
            { value: t + 100, error: level === 2 ? 'f2-mat-esqueceu-reserva' : undefined },
            { value: paid + price, error: 'f2-mat-troco-somou' },
          ],
          { total: 3, min: 5, show: brl, deltas: level === 1 ? [100, -100, 200] : [10, -10, 50, -50] },
        ),
      };
    }
    if (level === 3) {
      let v: number;
      let best: number[];
      do {
        v = int(rng, 3, 39) * 5;
        best = fewestCoins(v, COINS);
      } while (best.length < 2);
      // jeito com mais moedas: troca uma moeda por menores
      const split: Record<number, number[]> = { 100: [50, 50], 50: [25, 25], 25: [10, 10, 5], 10: [5, 5] };
      const i = best.findIndex((c) => split[c]);
      const more = [...best.slice(0, i), ...split[best[i]], ...best.slice(i + 1)].sort((a, b) => b - a);
      // jeito que não dá o valor: troca uma moeda por outra
      const j = int(rng, 0, best.length - 1);
      const swap = best[j] === 5 ? 10 : best[j] === 10 ? 25 : best[j] === 25 ? 10 : best[j] === 50 ? 25 : 50;
      const off = [...best.slice(0, j), swap, ...best.slice(j + 1)].sort((a, b) => b - a);
      return {
        mold: 'choice',
        key: `troco:moedas:${v}`,
        objective: 'fin-f2-menos-moedas',
        prompt: `Dê ${brl(v)} de troco com o MENOR número de moedas.`,
        hint: 'Comece pela moeda de maior valor que cabe no troco e vá completando.',
        explain: `${best.map(brl).join(' + ')} = ${brl(v)}: só ${best.length} moedas.`,
        ...choices(
          rng,
          { visual: { kind: 'coins', cents: best } },
          shuffle(rng, [
            { visual: { kind: 'coins', cents: more }, error: 'f2-mat-mais-moedas' } as Option,
            { visual: { kind: 'coins', cents: off }, error: 'f2-mat-valor-errado' } as Option,
          ]),
          3,
        ),
      };
    }
    // nível 4: qual troco está certo (cédulas e moedas)
    const price = int(rng, 2, 45) * 100 + int(rng, 0, 19) * 5;
    const paid = [1000, 2000, 5000, 10000].find((x) => x > price + 100) ?? 10000;
    const t = paid - price;
    const wrongs: { v: number; error: string }[] = shuffle(rng, [
      { v: t + 100, error: 'f2-mat-esqueceu-reserva' },
      { v: t - 100, error: 'f2-mat-valor-errado' },
      { v: t + 50, error: 'f2-mat-valor-errado' },
      { v: t - 25, error: 'f2-mat-valor-errado' },
    ]).filter((w) => w.v > 0);
    return {
      mold: 'choice',
      key: `troco:certo:${price}:${paid}`,
      objective: 'fin-f2-troco',
      prompt: `A conta deu ${brl(price)} e o cliente pagou com ${brl(paid)}. Qual troco está certo?`,
      hint: 'Some o preço com o troco: tem que dar exatamente o que o cliente pagou.',
      explain: `${brl(paid)} − ${brl(price)} = ${brl(t)}. Confira: ${brl(price)} + ${brl(t)} = ${brl(paid)}.`,
      ...choices(
        rng,
        { visual: { kind: 'coins', cents: fewestCoins(t, MONEY) } },
        wrongs.map(
          (w) => ({ visual: { kind: 'coins', cents: fewestCoins(w.v, MONEY) }, error: w.error }) as Option,
        ),
        3,
      ),
    };
  },
};

// ------------------------------------------------------------------ Mesada Esperta

const NEEDS = [
  { emoji: '🍚', text: 'Arroz e feijão' },
  { emoji: '🪥', text: 'Escova de dentes' },
  { emoji: '💊', text: 'Remédio' },
  { emoji: '📓', text: 'Caderno da escola' },
  { emoji: '🧥', text: 'Casaco para o frio' },
  { emoji: '🧼', text: 'Sabonete' },
  { emoji: '💧', text: 'Água' },
  { emoji: '🥛', text: 'Leite' },
  { emoji: '✏️', text: 'Lápis da escola' },
  { emoji: '🧻', text: 'Papel higiênico' },
  { emoji: '🍞', text: 'Pão' },
  { emoji: '👟', text: 'Tênis que serve no pé' },
];
const WANTS = [
  { emoji: '🧸', text: 'Ursinho novo' },
  { emoji: '🎮', text: 'Videogame' },
  { emoji: '🍭', text: 'Pirulito' },
  { emoji: '🍦', text: 'Sorvete' },
  { emoji: '🛴', text: 'Patinete' },
  { emoji: '🎈', text: 'Balões' },
  { emoji: '🪀', text: 'Ioiô' },
  { emoji: '🧩', text: 'Quebra-cabeça novo' },
  { emoji: '🍫', text: 'Chocolate' },
  { emoji: '🪁', text: 'Pipa' },
  { emoji: '🃏', text: 'Figurinhas' },
  { emoji: '🥤', text: 'Refrigerante' },
];
const GOALS = [
  { e: '🪁', n: 'uma pipa' },
  { e: '⚽', n: 'uma bola' },
  { e: '📚', n: 'um livro' },
  { e: '🧩', n: 'um quebra-cabeça' },
  { e: '🛹', n: 'um skate' },
  { e: '🎨', n: 'um estojo de pintura' },
  { e: '🚲', n: 'uma bicicleta' },
  { e: '🎒', n: 'uma mochila nova' },
];

const reais = (r: number) => `R$ ${fmt(r)},00`;

export const mesadaEsperta: LearnGameDef = {
  id: 'mesada-esperta',
  name: 'Mesada Esperta',
  howTo: 'Separe o que precisa do que quer, planeje a mesada e junte dinheiro para um sonho.',
  levels: 5,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const nNeed = level === 1 ? 2 : int(rng, 2, 4);
      const nWant = level === 1 ? 2 : 6 - nNeed;
      const need = sample(rng, NEEDS, nNeed);
      const want = sample(rng, WANTS, nWant);
      const things = shuffle(rng, [
        ...need.map((t) => ({ ...t, bin: 0 })),
        ...want.map((t) => ({ ...t, bin: 1 })),
      ]);
      return {
        mold: 'sort',
        key: `mesada:pq:${[...need, ...want]
          .map((t) => t.emoji)
          .sort()
          .join('')}`,
        objective: 'fin-f2-precisar-querer',
        prompt: 'Separe: o que a gente precisa e o que a gente quer.',
        hint: 'Precisar é o que faz falta para viver bem: comer, saúde, higiene, escola. Querer é bom, mas pode esperar.',
        explain: `Precisa: ${need.map((t) => t.text.toLowerCase()).join(', ')}. Quer: ${want.map((t) => t.text.toLowerCase()).join(', ')}.`,
        bins: [
          { emoji: '🏠', text: 'Precisa' },
          { emoji: '💭', text: 'Quer' },
        ],
        things,
      };
    }
    const goal = pick(rng, GOALS);
    if (level === 3 || (level === 4 && rng() < 0.5)) {
      const s = pick(rng, [2, 3, 4, 5, 10]);
      const exact = level === 3;
      const w = int(rng, 3, 10);
      const g = exact ? s * w : s * (w - 1) + int(rng, 1, s - 1);
      const weeks = Math.ceil(g / s);
      return {
        mold: 'choice',
        key: `mesada:semanas:${s}:${g}`,
        objective: 'fin-f2-poupar',
        prompt: `Você guarda ${reais(s)} por semana. Em quantas semanas junta ${reais(g)} para ${goal.n} ${goal.e}?`,
        hint: exact
          ? `Conte de ${s} em ${s} até chegar a ${g}, ou divida ${g} por ${s}.`
          : `Conte de ${s} em ${s}. Se não der exato, precisa de mais uma semana!`,
        explain: exact
          ? `${g} ÷ ${s} = ${weeks} semanas.`
          : `Em ${weeks - 1} semanas junta ${reais(s * (weeks - 1))}: ainda falta. Em ${weeks} semanas junta ${reais(s * weeks)}.`,
        ...numOpts(
          rng,
          weeks,
          [
            exact
              ? { value: g - s, error: 'f2-mat-trocou-operacao' }
              : { value: weeks - 1, error: 'f2-mat-resto-sentido' },
            { value: g * s, error: 'f2-mat-trocou-operacao' },
          ],
          { total: 3, min: 1 },
        ),
      };
    }
    if (level === 4) {
      const have = int(rng, 4, 20) * 100;
      const [p1, p2] = sample(rng, PRODUCTS, 2);
      let c1: number;
      let c2: number;
      do {
        c1 = int(rng, 1, 9) * 100 + pick(rng, [0, 50, 25, 75]);
        c2 = int(rng, 1, 9) * 100 + pick(rng, [0, 50, 25, 75]);
      } while (c1 + c2 === have || Math.abs(c1 + c2 - have) > 500);
      const diff = Math.abs(have - c1 - c2);
      const fits = c1 + c2 < have;
      const yes = (v: number) => `Dá, e sobram ${brl(v)}`;
      const no = (v: number) => `Não dá: faltam ${brl(v)}`;
      return {
        mold: 'choice',
        key: `mesada:da:${have}:${c1}+${c2}`,
        objective: 'fin-f2-orcamento',
        prompt: `Você tem ${brl(have)}. Dá para comprar ${p1.n} e ${p2.n}?`,
        visual: { kind: 'row', items: [priceTag(p1, c1), priceTag(p2, c2)], sep: ['+'] },
        hint: 'Some os dois preços e compare com o dinheiro que você tem.',
        explain: `${brl(c1)} + ${brl(c2)} = ${brl(c1 + c2)}. ${fits ? `Sobram ${brl(diff)}.` : `Faltam ${brl(diff)}.`}`,
        ...textOpts(
          rng,
          fits ? yes(diff) : no(diff),
          [
            { text: fits ? no(diff) : yes(diff), error: 'f2-mat-nao-conferiu' },
            { text: fits ? yes(diff + 100) : no(diff + 100) },
          ],
          3,
        ),
      };
    }
    // nível 5: planejar em duas etapas (digitar)
    const kind = int(rng, 0, 2);
    let prompt: string;
    let ans: number;
    let explain: string;
    if (kind === 0) {
      const m = pick(rng, [10, 20, 30, 40]);
      const half = m / 2;
      ans = int(rng, 2, 8);
      prompt = `Sua mesada é de ${reais(m)} por mês e você guarda a metade. Em quantos meses junta ${reais(half * ans)} para ${goal.n}?`;
      explain = `A metade de ${m} é ${half}; ${half * ans} ÷ ${half} = ${ans} meses.`;
    } else if (kind === 1) {
      const m = int(rng, 8, 20);
      const s = int(rng, 2, m - 4);
      const w = int(rng, 3, 8);
      ans = (m - s) * w;
      prompt = `Você ganha ${reais(m)} por semana e gasta ${reais(s)} no lanche. Quantos reais junta em ${w} semanas?`;
      explain = `Sobram ${m} − ${s} = ${m - s} por semana; ${m - s} × ${w} = ${ans} reais.`;
    } else {
      const price = int(rng, 6, 20) * 10;
      const have = int(rng, 1, price / 10 - 2) * 10;
      const s = pick(rng, [5, 10]);
      ans = Math.ceil((price - have) / s);
      prompt = `${goal.n[0].toUpperCase()}${goal.n.slice(1)} custa ${reais(price)}. Você já tem ${reais(have)} e guarda ${reais(s)} por semana. Em quantas semanas consegue?`;
      explain = `Faltam ${price} − ${have} = ${price - have}; ${price - have} ÷ ${s} = ${(price - have) / s}${(price - have) % s ? `, então ${ans} semanas` : ' semanas'}.`;
    }
    return {
      mold: 'type',
      key: `mesada:plano:${kind}:${prompt.replace(/\D+/g, '.')}`.slice(0, 80),
      objective: 'fin-f2-poupar',
      prompt,
      visual: { kind: 'big', text: goal.e },
      hint: 'Este plano tem duas contas. Descubra primeiro quanto você junta (ou quanto falta).',
      explain,
      answer: String(ans),
      keyboard: 'numbers',
    };
  },
};
