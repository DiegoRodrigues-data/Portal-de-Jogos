// Dinheiro, tempo, formas, medidas, gráficos e simetria (1º e 2º ano): Cofrinho, Que Horas
// São?, Formas pela Cidade, Medir com o Guará, Gráfico dos Bichos e Espelho Mágico.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { ChoiceItem, Item, LearnGameDef, Option, ShapeName, Visual } from '../../types';
import { numOpts, plural } from './util';

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ------------------------------------------------------------------ Cofrinho

const COIN_CENTS = [5, 10, 25, 50];
const REAIS = [100, 200, 500, 1000, 2000, 5000, 10000];
/** "50 centavos", "1 real", "20 reais". */
const moneyName = (c: number) => (c < 100 ? `${c} centavos` : c === 100 ? '1 real' : `${c / 100} reais`);
const reais = (n: number) => `R$ ${n}`;
const coins = (cents: number[]): Visual => ({ kind: 'coins', cents: [...cents].sort((a, b) => b - a) });

/** Um jeito de pagar `total` reais com notas e moedas (no máximo 5 peças). */
function payWith(rng: () => number, total: number): number[] | null {
  for (let t = 0; t < 20; t++) {
    const out: number[] = [];
    let left = total;
    while (left > 0 && out.length < 5) {
      const fit = [10, 5, 2, 1].filter((v) => v <= left);
      const v = t === 19 || rng() < 0.65 ? fit[0] : pick(rng, fit);
      out.push(v * 100);
      left -= v;
    }
    if (left === 0) return out;
  }
  return null;
}

const EQUIV: { unit: number; total: number }[] = [
  { unit: 50, total: 100 },
  { unit: 25, total: 100 },
  { unit: 10, total: 100 },
  { unit: 10, total: 50 },
  { unit: 5, total: 25 },
  { unit: 25, total: 50 },
  { unit: 100, total: 500 },
  { unit: 200, total: 1000 },
  { unit: 500, total: 1000 },
  { unit: 500, total: 2000 },
  { unit: 1000, total: 5000 },
  { unit: 2000, total: 10000 },
  { unit: 5000, total: 10000 },
  { unit: 1000, total: 2000 },
];
const PRICES = ['🍦', '🧃', '🍫', '🎈', '🪀', '🍿', '🥤', '🧸'];
const unitName = (c: number) =>
  c < 100 ? `moedas de ${c} centavos` : c === 100 ? 'moedas de 1 real' : `notas de ${c / 100} reais`;

export const cofrinho: LearnGameDef = {
  id: 'cofrinho',
  name: 'Cofrinho',
  howTo: 'Descubra quanto vale cada moeda e cada nota e junte o dinheiro certo.',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng): Item {
    if (level === 1) {
      const all = [...COIN_CENTS, ...REAIS];
      const c = pick(rng, all);
      const swapped = c < 100 ? c * 100 : c / 100;
      const wrong: Option[] = [];
      if (swapped >= 1 && swapped !== c) {
        wrong.push({
          text: c < 100 ? `${c} reais` : `${c / 100} ${c === 100 ? 'centavo' : 'centavos'}`,
          error: 'f1-mat-real-centavo',
        });
      }
      for (const o of shuffle(
        rng,
        all.filter((x) => x !== c),
      ))
        wrong.push({ text: moneyName(o) });
      const { options, answer } = choices(rng, { text: moneyName(c) }, wrong, 3);
      return {
        mold: 'choice',
        key: `din:valor:${c}`,
        objective: 'mat-f1-dinheiro',
        prompt: c < 200 ? 'Quanto vale esta moeda?' : 'Quanto vale esta nota?',
        visual: coins([c]),
        hint: 'Olhe o número escrito. Tem "R$" na frente? Então é real. Tem "¢"? Então é centavo.',
        explain: `Vale ${moneyName(c)}.`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const n = int(rng, 2, 4);
      const cents = Array.from({ length: n }, () => pick(rng, [100, 200, 500, 1000]));
      const total = cents.reduce((a, b) => a + b, 0) / 100;
      const { options, answer } = numOpts(
        rng,
        total,
        [{ v: n, error: 'f1-mat-contou-moedas' }, { v: total + 5 }],
        4,
        { fmt: reais, min: 1 },
      );
      return {
        mold: 'choice',
        key: `din:somar:${[...cents].sort((a, b) => b - a).join('+')}`,
        objective: 'mat-f1-juntar-dinheiro',
        prompt: 'Quanto dinheiro tem aqui?',
        visual: coins(cents),
        hint: 'Comece pela nota que vale mais e vá somando o valor de cada uma.',
        explain: `${[...cents]
          .sort((a, b) => b - a)
          .map((c) => c / 100)
          .join(' + ')} = ${total} reais`,
        options,
        answer,
      };
    }
    if (level === 3) {
      const total = int(rng, 3, 20);
      const right = payWith(rng, total) ?? [total * 100];
      const wrong: Option[] = [];
      for (const d of shuffle(rng, [1, -1, 2, -2, 5, -5])) {
        const w = total + d > 0 ? payWith(rng, total + d) : null;
        if (w) wrong.push({ visual: coins(w) });
      }
      const { options, answer } = choices(rng, { visual: coins(right) }, wrong, 3);
      return {
        mold: 'choice',
        key: `din:pagar:${total}:${[...right].sort((a, b) => b - a).join('+')}`,
        objective: 'mat-f1-juntar-dinheiro',
        prompt: `Qual grupo dá ${reais(total)} certinho?`,
        hint: 'Some o valor de cada grupo, nota por nota.',
        explain: `${[...right]
          .sort((a, b) => b - a)
          .map((c) => c / 100)
          .join(' + ')} = ${total} reais`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const n = int(rng, 2, 5);
      let cents: number[] = [];
      for (let t = 0; t < 20; t++) {
        cents = Array.from({ length: n }, () => pick(rng, COIN_CENTS));
        if (cents.reduce((a, b) => a + b, 0) <= 100) break;
      }
      const total = cents.reduce((a, b) => a + b, 0);
      const fmt = (v: number) => `${v} centavos`;
      const { options, answer } = numOpts(
        rng,
        total,
        [{ v: n, error: 'f1-mat-contou-moedas' }, { v: total + 5 }, { v: total - 5 }, { v: total + 10 }],
        4,
        { fmt, min: 1, max: 200 },
      );
      return {
        mold: 'choice',
        key: `din:centavos:${[...cents].sort((a, b) => b - a).join('+')}`,
        objective: 'mat-f1-juntar-dinheiro',
        prompt: 'Quantos centavos tem aqui?',
        visual: coins(cents),
        hint: 'Comece pela moeda maior e conte para a frente: 50, 75, 85...',
        explain: `${[...cents].sort((a, b) => b - a).join(' + ')} = ${total} centavos${total === 100 ? ' = 1 real' : ''}`,
        options,
        answer,
      };
    }
    // nível 5: trocar dinheiro ou calcular o troco
    if (rng() < 0.5) {
      const eq = pick(rng, EQUIV);
      const r = eq.total / eq.unit;
      const { options, answer } = numOpts(rng, r, [{ v: r * 2 }, { v: r + 5 }], 4, { min: 1 });
      return {
        mold: 'choice',
        key: `din:trocar:${eq.unit}:${eq.total}`,
        objective: 'mat-f1-juntar-dinheiro',
        prompt: `Quantas ${unitName(eq.unit)} valem ${moneyName(eq.total)}?`,
        visual: { kind: 'row', items: [coins([eq.unit]), coins([eq.total])], sep: ['→'] },
        hint: `Vá juntando ${moneyName(eq.unit)} de cada vez até chegar em ${moneyName(eq.total)}.`,
        explain: `${r} × ${moneyName(eq.unit)} = ${moneyName(eq.total)}`,
        options,
        answer,
      };
    }
    const price = int(rng, 2, 9);
    const thing = pick(rng, PRICES);
    const { options, answer } = numOpts(
      rng,
      10 - price,
      [
        { v: price, error: 'f1-mat-respondeu-o-total' },
        { v: 10 + price, error: 'f1-mat-operacao-errada' },
      ],
      4,
      { fmt: reais, min: 1 },
    );
    return {
      mold: 'choice',
      key: `din:troco:${price}:${thing}`,
      objective: 'mat-f1-juntar-dinheiro',
      prompt: `O ${thing} custa ${reais(price)}. Paguei com ${reais(10)}. Quanto é o troco?`,
      visual: { kind: 'row', items: [{ kind: 'big', text: thing }, coins([1000])] },
      hint: `Conte do ${price} até o 10: quanto falta?`,
      explain: `10 − ${price} = ${10 - price}: o troco é ${reais(10 - price)}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Que Horas São?

const DAY: Option[] = [
  { emoji: '⏰', text: 'Acordar' },
  { emoji: '🥣', text: 'Café da manhã' },
  { emoji: '🍽️', text: 'Almoço' },
  { emoji: '🍪', text: 'Lanche da tarde' },
  { emoji: '🍲', text: 'Jantar' },
  { emoji: '😴', text: 'Dormir' },
];
const WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const hourName = (h: number) => (h === 1 ? '1 hora' : `${h} horas`);
const halfName = (h: number) => `${h} e meia`;
const next = (h: number, d = 1) => ((h - 1 + d + 120) % 12) + 1;
const clock = (h: number, m: number): Option => ({ visual: { kind: 'clock', h, m } });
const timeName = (h: number, m: number) => (m === 30 ? halfName(h) : hourName(h));

export const queHorasSao: LearnGameDef = {
  id: 'que-horas-sao',
  name: 'Que Horas São?',
  howTo: 'Ponha o dia em ordem e leia as horas no relógio de ponteiros.',
  levels: 6,
  rounds: 7,
  scene: 'sala',
  generate(level, rng): Item {
    if (level === 1) {
      if (rng() < 0.6) {
        const idx = sample(rng, [0, 1, 2, 3, 4, 5], int(rng, 3, 4)).sort((a, b) => a - b);
        return {
          mold: 'order',
          key: `dia:${idx.join('')}`,
          objective: 'mat-f1-rotina',
          prompt: 'O que vem primeiro no dia? Ponha em ordem.',
          hint: 'Pense no seu dia: o que você faz assim que acorda?',
          explain: idx.map((i) => DAY[i].text).join(' → '),
          pieces: idx.map((i) => DAY[i]),
        };
      }
      const len = int(rng, 3, 4);
      const start = int(rng, 0, 7 - len);
      const days = WEEK.slice(start, start + len);
      return {
        mold: 'order',
        key: `semana:${start}:${len}`,
        objective: 'mat-f1-rotina',
        prompt: 'Ponha os dias da semana em ordem.',
        hint: 'A semana começa no domingo. Depois vem segunda, terça...',
        explain: days.join(' → '),
        pieces: days.map((d) => ({ emoji: '📅', text: d })),
      };
    }
    if (level === 2 || level === 4) {
      const half = level === 4;
      const h = int(rng, 1, 12);
      const right: Option = { text: timeName(h, half ? 30 : 0) };
      const wrong: Option[] = half
        ? [
            { text: halfName(next(h)), error: 'f1-mat-hora-seguinte' },
            { text: hourName(h) },
            { text: halfName(next(h, -1)), error: 'vizinho' },
          ]
        : [
            ...(h !== 12 ? [{ text: hourName(12), error: 'f1-mat-trocou-ponteiros' }] : []),
            { text: hourName(next(h)), error: 'vizinho' },
            { text: hourName(next(h, -1)), error: 'vizinho' },
          ];
      const { options, answer } = choices(rng, right, wrong, 3);
      return {
        mold: 'choice',
        key: `hora:ler:${h}:${half ? 30 : 0}`,
        objective: 'mat-f1-horas',
        prompt: 'Que horas são?',
        visual: { kind: 'clock', h, m: half ? 30 : 0 },
        hint: half
          ? 'O ponteiro grande no 6 é "e meia". O pequeno já passou de qual número?'
          : 'O ponteiro pequeno mostra a hora. O grande no 12 quer dizer "em ponto".',
        explain: half
          ? `O ponteiro pequeno passou do ${h} e o grande está no 6: ${halfName(h)}.`
          : `O ponteiro pequeno está no ${h} e o grande no 12: ${hourName(h)}.`,
        options,
        answer,
      };
    }
    if (level === 3 || level === 5) {
      const m = level === 3 ? 0 : pick(rng, [0, 30, 30]);
      const h = int(rng, 1, 12);
      const wrong: Option[] = [];
      if (m === 0 && h !== 12) wrong.push({ ...clock(12, (h * 5) % 60), error: 'f1-mat-trocou-ponteiros' });
      if (m === 30) {
        wrong.push({ ...clock(next(h, -1), 30), error: 'f1-mat-hora-seguinte' });
        if (h !== 6) wrong.push({ ...clock(6, (h * 5) % 60), error: 'f1-mat-trocou-ponteiros' });
      }
      wrong.push({ ...clock(next(h), m), error: 'vizinho' });
      wrong.push(clock(h, m === 0 ? 30 : 0));
      const { options, answer } = choices(rng, clock(h, m), wrong, 3);
      return {
        mold: 'choice',
        key: `hora:achar:${h}:${m}`,
        objective: 'mat-f1-horas',
        prompt: `Qual relógio marca ${timeName(h, m)}?`,
        hint: 'Procure primeiro o ponteiro pequeno (as horas). Depois veja onde está o grande.',
        explain:
          m === 30
            ? `${halfName(h)}: o pequeno entre o ${h} e o ${next(h)}, o grande no 6.`
            : `${hourName(h)}: o pequeno no ${h}, o grande no 12.`,
        options,
        answer,
      };
    }
    // nível 6: quanto tempo depois
    const h = int(rng, 1, 12);
    const m = pick(rng, [0, 30]);
    const add = pick(rng, [30, 60, 120]);
    const total = h * 60 + m + add;
    const rh = ((Math.floor(total / 60) - 1) % 12) + 1;
    const rm = total % 60;
    const addName = add === 30 ? 'meia hora' : add === 60 ? '1 hora' : '2 horas';
    const right: Option = { text: timeName(rh, rm) };
    const wrong: Option[] = [
      { text: timeName(next(rh), rm), error: 'vizinho' },
      { text: timeName(next(rh, -1), rm), error: 'vizinho' },
      { text: timeName(rh, rm === 0 ? 30 : 0) },
    ];
    const { options, answer } = choices(rng, right, wrong, 3);
    return {
      mold: 'choice',
      key: `hora:depois:${h}:${m}:${add}`,
      objective: 'mat-f1-horas',
      prompt: `Agora são ${timeName(h, m)}. Que horas serão daqui a ${addName}?`,
      visual: { kind: 'clock', h, m },
      hint:
        add === 30
          ? 'Meia hora: o ponteiro grande dá meia volta.'
          : 'Cada hora, o ponteiro pequeno anda um número.',
      explain: `${timeName(h, m)} + ${addName} = ${timeName(rh, rm)}`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Formas pela Cidade

type Solid = 'esfera' | 'cubo' | 'cilindro' | 'cone' | 'bloco';
const SOLIDS: Record<Solid, { name: string; like: string; flat: string; objs: { e: string; n: string }[] }> =
  {
    esfera: {
      name: 'Esfera',
      like: 'redonda como uma bola',
      flat: 'Círculo',
      objs: [
        { e: '⚽', n: 'a bola' },
        { e: '🏀', n: 'a bola de basquete' },
        { e: '🏐', n: 'a bola de vôlei' },
        { e: '🌍', n: 'o globo' },
        { e: '🍊', n: 'a laranja' },
        { e: '🔮', n: 'a bola de cristal' },
      ],
    },
    cubo: {
      name: 'Cubo',
      like: 'como um dado',
      flat: 'Quadrado',
      objs: [
        { e: '🎲', n: 'o dado' },
        { e: '🧊', n: 'o cubo de gelo' },
      ],
    },
    cilindro: {
      name: 'Cilindro',
      like: 'como uma lata',
      flat: 'Retângulo',
      objs: [
        { e: '🥫', n: 'a lata' },
        { e: '🪵', n: 'o tronco' },
        { e: '🔋', n: 'a pilha' },
        { e: '🧻', n: 'o rolo de papel' },
        { e: '🕯️', n: 'a vela' },
        { e: '🥁', n: 'o tambor' },
      ],
    },
    cone: {
      name: 'Cone',
      like: 'com ponta e base redonda',
      flat: 'Triângulo',
      objs: [
        { e: '🍦', n: 'a casquinha' },
        { e: '🎉', n: 'o cone de festa' },
      ],
    },
    bloco: {
      name: 'Bloco',
      like: 'como uma caixa',
      flat: 'Retângulo',
      objs: [
        { e: '📦', n: 'a caixa' },
        { e: '🧱', n: 'o tijolo' },
        { e: '🧃', n: 'a caixinha de suco' },
        { e: '📕', n: 'o livro' },
        { e: '🧈', n: 'a manteiga' },
      ],
    },
  };
const SOLID_IDS = Object.keys(SOLIDS) as Solid[];
/** Faces carimbadas: objeto → figura plana que aparece no papel. */
const STAMPS: { e: string; n: string; shape: ShapeName }[] = [
  { e: '🥫', n: 'a lata', shape: 'circle' },
  { e: '🪵', n: 'o tronco', shape: 'circle' },
  { e: '🕯️', n: 'a vela', shape: 'circle' },
  { e: '🔋', n: 'a pilha', shape: 'circle' },
  { e: '🎲', n: 'o dado', shape: 'square' },
  { e: '🧊', n: 'o cubo de gelo', shape: 'square' },
  { e: '🧱', n: 'o tijolo', shape: 'rectangle' },
  { e: '📕', n: 'o livro', shape: 'rectangle' },
];
const PLANE: { shape: ShapeName; name: string; sides: number }[] = [
  { shape: 'circle', name: 'Círculo', sides: 0 },
  { shape: 'square', name: 'Quadrado', sides: 4 },
  { shape: 'triangle', name: 'Triângulo', sides: 3 },
  { shape: 'rectangle', name: 'Retângulo', sides: 4 },
];
const POLY: { shape: ShapeName; name: string; sides: number }[] = [
  { shape: 'triangle', name: 'triângulo', sides: 3 },
  { shape: 'square', name: 'quadrado', sides: 4 },
  { shape: 'rectangle', name: 'retângulo', sides: 4 },
  { shape: 'diamond', name: 'losango', sides: 4 },
  { shape: 'pentagon', name: 'pentágono', sides: 5 },
  { shape: 'hexagon', name: 'hexágono', sides: 6 },
];
const COLORS = ['#e03131', '#1c7ed6', '#f59f00', '#2f9e44', '#ae3ec9', '#f76707', '#0ca678'];

export const formasPelaCidade: LearnGameDef = {
  id: 'formas-pela-cidade',
  name: 'Formas pela Cidade',
  howTo: 'Descubra a forma das coisas: esferas, cubos, cilindros, triângulos...',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng): Item {
    if (level === 1) {
      const target = pick(rng, SOLID_IDS);
      const sol = SOLIDS[target];
      if (rng() < 0.5) {
        // qual objeto tem esta forma?
        const right = pick(rng, sol.objs);
        const others = sample(
          rng,
          SOLID_IDS.filter((s) => s !== target),
          2,
        ).map((s) => pick(rng, SOLIDS[s].objs));
        const { options, answer } = choices(
          rng,
          { emoji: right.e },
          others.map((o) => ({ emoji: o.e })),
          3,
        );
        return {
          mold: 'choice',
          key: `forma:qual:${target}:${right.e}`,
          objective: 'mat-f1-solidos',
          prompt: `Qual destes tem forma de ${sol.name.toLowerCase()} (${sol.like})?`,
          hint: `Procure o que é ${sol.like}.`,
          explain: `${cap(right.n)} tem forma de ${sol.name.toLowerCase()}.`,
          options,
          answer,
        };
      }
      const obj = pick(rng, sol.objs);
      const otherSolid = pick(
        rng,
        SOLID_IDS.filter((s) => s !== target),
      );
      const { options, answer } = choices(
        rng,
        { text: sol.name },
        [{ text: sol.flat, error: 'f1-mat-plana-e-solida' }, { text: SOLIDS[otherSolid].name }],
        3,
      );
      return {
        mold: 'choice',
        key: `forma:nome:${obj.e}`,
        objective: 'mat-f1-solidos',
        prompt: `Que forma tem ${obj.n}?`,
        visual: { kind: 'big', text: obj.e },
        hint: `Dá para pegar e girar na mão: é um sólido, não um desenho no papel.`,
        explain: `${cap(obj.n)} tem forma de ${sol.name.toLowerCase()}.`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const f = pick(rng, PLANE);
      const rotate =
        f.shape === 'circle'
          ? 0
          : f.shape === 'square'
            ? pick(rng, [0, 20, 45])
            : pick(rng, [0, 30, 90, 180]);
      const { options, answer } = choices(
        rng,
        { text: f.name },
        shuffle(
          rng,
          PLANE.filter((p) => p !== f),
        ).map((p) => ({ text: p.name })),
        3,
      );
      return {
        mold: 'choice',
        key: `forma:plana:${f.shape}:${rotate}`,
        objective: 'mat-f1-figuras-planas',
        prompt: 'Que figura é esta?',
        visual: { kind: 'shape', shape: f.shape, color: pick(rng, COLORS), rotate },
        hint:
          f.sides === 0
            ? 'Ela tem pontas? Tem lados retos?'
            : 'Conte os lados. Se forem 4, veja se são todos do mesmo tamanho.',
        explain:
          f.sides === 0
            ? 'É um círculo: redondo, sem pontas.'
            : `É um ${f.name.toLowerCase()}${rotate ? ', só que girado' : ''}.`,
        options,
        answer,
      };
    }
    if (level === 3) {
      const s = pick(rng, STAMPS);
      const opt = (shape: ShapeName): Option => ({ visual: { kind: 'shape', shape, color: '#868e96' } });
      const { options, answer } = choices(
        rng,
        opt(s.shape),
        shuffle(
          rng,
          (['circle', 'square', 'triangle', 'rectangle'] as ShapeName[]).filter((x) => x !== s.shape),
        ).map(opt),
        3,
      );
      return {
        mold: 'choice',
        key: `forma:carimbo:${s.e}`,
        objective: 'mat-f1-solidos',
        prompt: `Carimbando ${s.n} ${s.e} na tinta, que figura fica no papel?`,
        visual: { kind: 'big', text: s.e },
        hint: 'Imagine a parte de baixo encostando no papel.',
        explain: `A face ${s.n.startsWith('o ') ? 'do' : 'da'} ${s.n.slice(2)} é um ${PLANE.find((p) => p.shape === s.shape)!.name.toLowerCase()}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const f = pick(rng, POLY);
      const ask = pick(rng, ['lados', 'pontas'] as const);
      const { options, answer } = numOpts(rng, f.sides, [], 3, { min: 3, max: 8 });
      return {
        mold: 'choice',
        key: `forma:contar:${f.shape}:${ask}`,
        objective: 'mat-f1-figuras-planas',
        prompt: ask === 'lados' ? 'Quantos lados tem esta figura?' : 'Quantas pontas tem esta figura?',
        visual: { kind: 'shape', shape: f.shape, color: pick(rng, COLORS), rotate: pick(rng, [0, 15, 90]) },
        hint:
          ask === 'lados'
            ? 'Passe o dedo em cada lado e conte. Comece num lado marcado na cabeça.'
            : 'Toque em cada ponta e conte.',
        explain: `O ${f.name} tem ${f.sides} lados e ${f.sides} pontas.`,
        options,
        answer,
      };
    }
    // nível 5: qual figura tem N lados / qual não tem pontas
    if (rng() < 0.25) {
      const opt = (shape: ShapeName): Option => ({
        visual: { kind: 'shape', shape, color: pick(rng, COLORS) },
      });
      const round = pick(rng, ['circle', 'oval'] as ShapeName[]);
      const { options, answer } = choices(
        rng,
        opt(round),
        sample(rng, POLY, 3).map((p) => opt(p.shape)),
        3,
      );
      return {
        mold: 'choice',
        key: `forma:sem-pontas:${round}`,
        objective: 'mat-f1-figuras-planas',
        prompt: 'Qual figura não tem nenhuma ponta?',
        hint: 'Procure a figura toda redonda, sem cantos.',
        explain: 'Círculos e ovais não têm lados retos nem pontas.',
        options,
        answer,
      };
    }
    const f = pick(
      rng,
      POLY.filter((p) => p.shape !== 'rectangle' && p.shape !== 'diamond'),
    );
    const others = POLY.filter((p) => p.sides !== f.sides);
    const { options, answer } = choices(
      rng,
      { visual: { kind: 'shape', shape: f.shape, color: pick(rng, COLORS), rotate: pick(rng, [0, 20]) } },
      sample(rng, others, 3).map((p) => ({
        visual: { kind: 'shape', shape: p.shape, color: pick(rng, COLORS) },
        error: Math.abs(p.sides - f.sides) === 1 ? 'vizinho' : undefined,
      })),
      3,
    );
    return {
      mold: 'choice',
      key: `forma:lados:${f.sides}`,
      objective: 'mat-f1-figuras-planas',
      prompt: `Qual figura tem ${f.sides} lados?`,
      hint: 'Conte os lados de cada figura com o dedo.',
      explain: `O ${f.name} tem ${f.sides} lados.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Medir com o Guará

type Ranked = { e: string; n: string };
/** Do maior para o menor, com diferenças bem claras. */
const CHAINS: { more: string; less: string; list: Ranked[] }[] = [
  {
    more: 'mais alto',
    less: 'mais baixo',
    list: [
      { e: '🦒', n: 'girafa' },
      { e: '🐘', n: 'elefante' },
      { e: '🐴', n: 'cavalo' },
      { e: '🐕', n: 'cachorro' },
      { e: '🐈', n: 'gato' },
      { e: '🐭', n: 'rato' },
      { e: '🐜', n: 'formiga' },
    ],
  },
  {
    more: 'mais comprido',
    less: 'mais curto',
    list: [
      { e: '🚂', n: 'trem' },
      { e: '🚌', n: 'ônibus' },
      { e: '🚗', n: 'carro' },
      { e: '🚲', n: 'bicicleta' },
      { e: '✏️', n: 'lápis' },
      { e: '📎', n: 'clipe' },
    ],
  },
  {
    more: 'mais pesado',
    less: 'mais leve',
    list: [
      { e: '🐘', n: 'elefante' },
      { e: '🐄', n: 'vaca' },
      { e: '🐕', n: 'cachorro' },
      { e: '🐈', n: 'gato' },
      { e: '🐭', n: 'rato' },
      { e: '🪶', n: 'pena' },
    ],
  },
];
const HEAVY: Ranked[] = [
  { e: '🍉', n: 'melancia' },
  { e: '🍍', n: 'abacaxi' },
  { e: '🍎', n: 'maçã' },
  { e: '🍓', n: 'morango' },
];
const MYSTERY: [string, string][] = [
  ['🎁', '📦'],
  ['🧸', '🪀'],
  ['🎒', '👜'],
  ['🧺', '🪣'],
];
/** Com artigo: "o lápis", "a colher". */
const LONG_THINGS: Ranked[] = [
  { e: '✏️', n: 'o lápis' },
  { e: '🖍️', n: 'o giz de cera' },
  { e: '🖌️', n: 'o pincel' },
  { e: '🥄', n: 'a colher' },
  { e: '🔑', n: 'a chave' },
  { e: '🪥', n: 'a escova' },
];
const UNITS: { big: string; small: string; e: string }[] = [
  { big: 'palmos do adulto', small: 'palmos da criança', e: '🖐️' },
  { big: 'passos grandes', small: 'passos pequenos', e: '👣' },
  { big: 'clipes grandes', small: 'clipes pequenos', e: '📎' },
  { big: 'lápis', small: 'borrachas', e: '✏️' },
];
const MEASURED = ['A mesa', 'O tapete', 'A cama', 'O sofá', 'A lousa', 'A porta', 'O corredor'];

export const medirComOGuara: LearnGameDef = {
  id: 'medir-com-o-guara',
  name: 'Medir com o Guará',
  howTo: 'Compare tamanhos e pesos e meça com clipes, palmos e régua.',
  levels: 6,
  rounds: 7,
  scene: 'sala',
  generate(level, rng): Item {
    if (level === 1) {
      const ci = int(rng, 0, CHAINS.length - 1);
      const ch = CHAINS[ci];
      const idx = sample(
        rng,
        ch.list.map((_, i) => i),
        3,
      ).sort((a, b) => a - b);
      const more = rng() < 0.5;
      const ri = more ? idx[0] : idx[2];
      const oi = more ? idx[2] : idx[0];
      const opt = (i: number): Option => ({ emoji: ch.list[i].e, text: ch.list[i].n });
      const { options, answer } = choices(
        rng,
        opt(ri),
        [{ ...opt(oi), error: 'f1-mat-trocou-maior-menor' }, opt(idx[1])],
        3,
      );
      const word = more ? ch.more : ch.less;
      return {
        mold: 'choice',
        key: `medir:comparar:${ci}:${idx.join('')}:${more ? 'M' : 'm'}`,
        objective: 'mat-f1-comparar-medidas',
        prompt: `Qual é o ${word}?`,
        hint: 'Imagine os três lado a lado.',
        explain: `${cap(word)}: ${ch.list[ri].e} ${ch.list[ri].n}.`,
        options,
        answer,
      };
    }
    if (level === 2) {
      let a: Ranked;
      let b: Ranked;
      let heavyA: boolean;
      let key: string;
      if (rng() < 0.5) {
        const pair = pick(rng, MYSTERY);
        a = { e: pair[0], n: '' };
        b = { e: pair[1], n: '' };
        heavyA = rng() < 0.5;
        key = `medir:balanca:${pair.join('')}:${heavyA ? 'E' : 'D'}`;
      } else {
        const list = rng() < 0.5 ? HEAVY : CHAINS[2].list;
        const [i, j] = sample(
          rng,
          list.map((_, k) => k),
          2,
        );
        const flip = rng() < 0.5;
        a = list[flip ? j : i];
        b = list[flip ? i : j];
        heavyA = list.indexOf(a) < list.indexOf(b);
        key = `medir:balanca:${a.e}${b.e}`;
      }
      const askHeavy = rng() < 0.6;
      const right = askHeavy === heavyA ? a : b;
      const wrong = right === a ? b : a;
      const { options, answer } = choices(
        rng,
        { emoji: right.e },
        [{ emoji: wrong.e, error: 'f1-mat-balanca-ao-contrario' }],
        2,
      );
      return {
        mold: 'choice',
        key: `${key}:${askHeavy ? 'P' : 'L'}`,
        objective: 'mat-f1-comparar-medidas',
        prompt: askHeavy ? 'Olhe a balança. Qual é mais pesado?' : 'Olhe a balança. Qual é mais leve?',
        visual: { kind: 'balance', left: a.e, right: b.e, tilt: heavyA ? -1 : 1 },
        hint: 'O prato mais pesado desce; o mais leve sobe.',
        explain: `O prato com ${heavyA ? a.e : b.e} desceu: é o mais pesado.`,
        options,
        answer,
      };
    }
    if (level === 3) {
      const n = int(rng, 2, 3);
      const things = sample(rng, LONG_THINGS, n);
      const vals = sample(rng, [2, 3, 4, 5, 6, 7, 8], n);
      const bars = things.map((t, i) => ({ label: t.e, value: vals[i] }));
      if (rng() < 0.5) {
        const k = int(rng, 0, n - 1);
        const { options, answer } = numOpts(rng, vals[k], [], 3, { min: 1 });
        return {
          mold: 'choice',
          key: `medir:clipes:${things[k].e}:${vals.join('.')}`,
          objective: 'mat-f1-medir',
          prompt: `Medimos com clipes 📎. Quantos clipes mede ${things[k].e}?`,
          visual: { kind: 'bars', bars, pictogram: '📎' },
          hint: `Conte os clipes da coluna de ${things[k].e}, de baixo para cima.`,
          explain: `${cap(things[k].n)} mede ${plural(vals[k], 'clipe', 'clipes')}.`,
          options,
          answer,
        };
      }
      const more = rng() < 0.5;
      const best = vals.indexOf(more ? Math.max(...vals) : Math.min(...vals));
      const worst = vals.indexOf(more ? Math.min(...vals) : Math.max(...vals));
      const { options, answer } = choices(
        rng,
        { emoji: things[best].e },
        things.flatMap((t, i): Option[] =>
          i === best ? [] : [{ emoji: t.e, error: i === worst ? 'f1-mat-trocou-maior-menor' : undefined }],
        ),
        n,
      );
      return {
        mold: 'choice',
        key: `medir:clipes-cmp:${things.map((t) => t.e).join('')}:${vals.join('.')}:${more ? 'M' : 'm'}`,
        objective: 'mat-f1-medir',
        prompt: `Medimos com clipes 📎. Qual é o ${more ? 'mais comprido' : 'mais curto'}?`,
        visual: { kind: 'bars', bars, pictogram: '📎' },
        hint: more ? 'Mais clipes = mais comprido.' : 'Menos clipes = mais curto.',
        explain: `${cap(things[best].n)} mede ${plural(vals[best], 'clipe', 'clipes')}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const u = pick(rng, UNITS);
      const obj = pick(rng, MEASURED);
      const n = int(rng, 3, 9);
      const bigFirst = rng() < 0.5;
      const first = bigFirst ? u.big : u.small;
      const second = bigFirst ? u.small : u.big;
      const right: Option = { text: bigFirst ? `Mais de ${n}` : `Menos de ${n}` };
      const { options, answer } = choices(
        rng,
        right,
        [
          { text: bigFirst ? `Menos de ${n}` : `Mais de ${n}`, error: 'f1-mat-unidade-maior-mais' },
          { text: `Os mesmos ${n}` },
        ],
        3,
      );
      return {
        mold: 'choice',
        key: `medir:unidade:${UNITS.indexOf(u)}:${MEASURED.indexOf(obj)}:${n}:${bigFirst ? 'G' : 'P'}`,
        objective: 'mat-f1-medir',
        prompt: `${obj} mede ${n} ${first}. Medindo com ${second}, quanto dá?`,
        visual: { kind: 'big', text: u.e },
        hint: bigFirst
          ? 'Com uma coisa menor, precisa de mais vezes para cobrir o mesmo tamanho.'
          : 'Com uma coisa maior, precisa de menos vezes para cobrir o mesmo tamanho.',
        explain: bigFirst
          ? `Com ${second}, que são menores, cabem mais vezes: dá mais de ${n}.`
          : `Com ${second}, que são maiores, cabem menos vezes: dá menos de ${n}.`,
        options,
        answer,
      };
    }
    // níveis 5 e 6: régua (centímetros)
    const thing = pick(rng, LONG_THINGS);
    const len = int(rng, 3, level === 5 ? 12 : 9);
    const start = level === 5 ? 0 : int(rng, 1, 12 - len);
    const end = start + len;
    const jumps = Array.from({ length: len }, (_, i) => ({ from: start + i, to: start + i + 1 }));
    const { options, answer } = numOpts(
      rng,
      len,
      [
        ...(start > 0 ? [{ v: end, error: 'f1-mat-nao-comecou-do-zero' }] : []),
        { v: len + 1, error: 'f1-mat-contou-a-saida' },
      ],
      level === 5 ? 3 : 4,
      { min: 1 },
    );
    return {
      mold: 'choice',
      key: `medir:regua:${thing.e}:${start}:${end}`,
      objective: 'mat-f1-medir',
      prompt:
        start === 0
          ? `${cap(thing.n)} ${thing.e} começa no zero da régua. Quantos centímetros mede?`
          : `${cap(thing.n)} ${thing.e} vai do ${start} ao ${end} na régua. Quantos centímetros mede?`,
      visual: { kind: 'numberline', min: 0, max: 12, jumps, marks: [{ at: start, label: thing.e }] },
      hint:
        start === 0
          ? 'Conte os espaços (os pulinhos), não os tracinhos.'
          : `Não começou no zero! Conte os pulinhos do ${start} até o ${end}.`,
      explain: start === 0 ? `Do 0 ao ${end}: ${len} cm.` : `${end} − ${start} = ${len}: ${len} cm.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Gráfico dos Bichos

const THEMES: { what: string; labels: string[] }[] = [
  { what: 'no bicho preferido', labels: ['🐶', '🐱', '🐰', '🐢', '🐦', '🐟', '🐹', '🐴'] },
  { what: 'na fruta preferida', labels: ['🍎', '🍌', '🍇', '🍓', '🍉', '🍍'] },
  { what: 'no brinquedo preferido', labels: ['⚽', '🪁', '🧸', '🚲', '🪀', '🧩'] },
];

export const graficoDosBichos: LearnGameDef = {
  id: 'grafico-dos-bichos',
  name: 'Gráfico dos Bichos',
  howTo: 'A turma votou! Leia o gráfico e responda.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng): ChoiceItem {
    const ti = int(rng, 0, THEMES.length - 1);
    const theme = THEMES[ti];
    const n = level === 1 ? 3 : level === 5 ? 3 : int(rng, 3, 4);
    const top = level <= 3 ? 7 : level === 4 ? 12 : 10;
    const labels = sample(rng, theme.labels, n);
    const vals = sample(
      rng,
      Array.from({ length: top }, (_, i) => i + 1),
      n,
    );
    const bars = labels.map((label, i) => ({ label, value: vals[i] }));
    const visual: Visual =
      level <= 3 ? { kind: 'bars', bars, pictogram: '✋' } : { kind: 'bars', bars, max: top };
    const ctx = `A turma votou ${theme.what}.`;
    const base = `graf:${level}:${ti}:${labels.map((l) => theme.labels.indexOf(l)).join('')}:${vals.join('.')}`;
    const maxI = vals.indexOf(Math.max(...vals));
    const minI = vals.indexOf(Math.min(...vals));
    type Q = 'mais' | 'menos' | 'quantos' | 'a-mais' | 'a-menos' | 'juntos' | 'total';
    const q: Q =
      level === 1
        ? pick(rng, ['mais', 'menos'] as Q[])
        : level === 2
          ? pick(rng, ['quantos', 'quantos', 'mais', 'menos'] as Q[])
          : level === 3
            ? 'a-mais'
            : level === 4
              ? pick(rng, ['a-mais', 'a-menos', 'juntos', 'quantos'] as Q[])
              : pick(rng, ['total', 'a-mais', 'juntos'] as Q[]);
    const objective = q === 'a-mais' || q === 'a-menos' ? 'mat-f1-quantos-a-mais' : 'mat-f1-graficos';
    const hint =
      level <= 3
        ? 'Conte as mãozinhas ✋ de cada coluna.'
        : 'Corra o dedo do desenho até o topo da coluna e leia o número.';
    if (q === 'mais' || q === 'menos') {
      const ri = q === 'mais' ? maxI : minI;
      const oi = q === 'mais' ? minI : maxI;
      const { options, answer } = choices(
        rng,
        { emoji: labels[ri] },
        labels.flatMap((l, i): Option[] =>
          i === ri ? [] : [{ emoji: l, error: i === oi ? 'f1-mat-trocou-maior-menor' : undefined }],
        ),
        n,
      );
      return {
        mold: 'choice',
        key: `${base}:${q}`,
        objective,
        prompt: `${ctx} ${q === 'mais' ? 'Qual ganhou (teve mais votos)?' : 'Qual teve menos votos?'}`,
        visual,
        hint: q === 'mais' ? 'A coluna mais alta tem mais votos.' : 'A coluna mais baixa tem menos votos.',
        explain: `${labels[ri]} teve ${plural(vals[ri], 'voto', 'votos')}.`,
        options,
        answer,
      };
    }
    const [i, j] = sample(
      rng,
      labels.map((_, k) => k),
      2,
    );
    const hi = vals[i] > vals[j] ? i : j;
    const lo = hi === i ? j : i;
    if (q === 'quantos') {
      const neighbors = [i - 1, i + 1].filter((k) => k >= 0 && k < n).map((k) => vals[k]);
      const { options, answer } = numOpts(
        rng,
        vals[i],
        neighbors.map((v) => ({ v, error: 'f1-mat-leu-a-coluna-errada' })),
        level <= 2 ? 3 : 4,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `${base}:quantos:${i}`,
        objective,
        prompt: `${ctx} Quantos votos teve ${labels[i]}?`,
        visual,
        hint,
        explain: `${labels[i]} teve ${plural(vals[i], 'voto', 'votos')}.`,
        options,
        answer,
      };
    }
    if (q === 'a-mais' || q === 'a-menos') {
      const diff = vals[hi] - vals[lo];
      const { options, answer } = numOpts(
        rng,
        diff,
        [
          { v: vals[hi] + vals[lo], error: 'f1-mat-somou-em-vez-de-comparar' },
          { v: vals[hi], error: 'f1-mat-respondeu-o-total' },
        ],
        4,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `${base}:${q}:${hi}:${lo}`,
        objective,
        prompt:
          q === 'a-mais'
            ? `${ctx} Quantos votos ${labels[hi]} teve a mais que ${labels[lo]}?`
            : `${ctx} Quantos votos ${labels[lo]} teve a menos que ${labels[hi]}?`,
        visual,
        hint: 'Compare as duas colunas: quanto uma passa da outra?',
        explain: `${vals[hi]} − ${vals[lo]} = ${diff}`,
        options,
        answer,
      };
    }
    if (q === 'juntos') {
      const sum = vals[i] + vals[j];
      const { options, answer } = numOpts(
        rng,
        sum,
        [{ v: Math.abs(vals[i] - vals[j]), error: 'f1-mat-operacao-errada' }, { v: sum + 10 }],
        4,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `${base}:juntos:${Math.min(i, j)}:${Math.max(i, j)}`,
        objective,
        prompt: `${ctx} Quantos votos ${labels[i]} e ${labels[j]} tiveram juntos?`,
        visual,
        hint: `Leia as duas colunas e some.`,
        explain: `${vals[i]} + ${vals[j]} = ${sum}`,
        options,
        answer,
      };
    }
    const total = vals.reduce((a, b) => a + b, 0);
    const { options, answer } = numOpts(
      rng,
      total,
      [{ v: n }, { v: Math.max(...vals) }, { v: total + 10 }],
      4,
      { min: 1 },
    );
    return {
      mold: 'choice',
      key: `${base}:total`,
      objective,
      prompt: `${ctx} Quantas crianças votaram ao todo?`,
      visual,
      hint: 'Some os votos de todas as colunas.',
      explain: `${vals.join(' + ')} = ${total}`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Espelho Mágico

const TILES = ['🟥', '🟦', '🟨', '🟩', '🟪', '🟧'];
type Grid = number[][]; // -1 = vazio

const enc = (g: Grid) => g.map((r) => r.map((v) => (v < 0 ? '.' : String(v))).join('')).join('/');
const marks = (g: Grid, dc = 0, dr = 0) =>
  g.flatMap((row, r) => row.flatMap((v, c) => (v < 0 ? [] : [{ c: c + dc, r: r + dr, text: TILES[v] }])));
const coordsOf = (g: Grid): Visual => ({
  kind: 'coords',
  cols: g[0].length,
  rows: g.length,
  marks: marks(g),
});

export const espelhoMagico: LearnGameDef = {
  id: 'espelho-magico',
  name: 'Espelho Mágico',
  howTo: 'O desenho tem um espelho no meio. Descubra como fica o outro lado.',
  levels: 5,
  rounds: 7,
  scene: 'ceu',
  generate(level, rng): ChoiceItem {
    const cfg = [
      { rows: 1, cols: 3, colors: 2, fill: 1 },
      { rows: 2, cols: 2, colors: 2, fill: 1 },
      { rows: 3, cols: 3, colors: 3, fill: 0.65 },
      { rows: 4, cols: 3, colors: 3, fill: 0.6 },
      { rows: 2, cols: 4, colors: 3, fill: 0.7 },
    ][level - 1];
    const horizontal = level === 5;
    const palette = sample(
      rng,
      TILES.map((_, i) => i),
      cfg.colors,
    );
    let half: Grid = [];
    let right: Grid = [];
    let copy: Grid = [];
    let other: Grid = [];
    for (let t = 0; t < 40; t++) {
      half = Array.from({ length: cfg.rows }, () =>
        Array.from({ length: cfg.cols }, () => (rng() < cfg.fill ? pick(rng, palette) : -1)),
      );
      if (half.flat().filter((v) => v >= 0).length < 2) continue;
      if (horizontal) {
        right = half.map((_, r) => [...half[cfg.rows - 1 - r]]);
        other = right.map((row) => [...row].reverse());
      } else {
        right = half.map((row) => [...row].reverse());
        other = right.map((_, r) => [...right[cfg.rows - 1 - r]]);
      }
      copy = half.map((row) => [...row]);
      const e = [enc(right), enc(copy), enc(other)];
      if (e[0] !== e[1] && (cfg.rows === 1 || (e[2] !== e[0] && e[2] !== e[1]))) break;
    }
    if (enc(other) === enc(right) || enc(other) === enc(copy)) {
      // troca uma casa da resposta: um desenho quase certo
      other = right.map((row) => [...row]);
      const r = int(rng, 0, cfg.rows - 1);
      const c = int(rng, 0, cfg.cols - 1);
      other[r][c] = other[r][c] === palette[0] ? palette[1] : palette[0];
    }
    const full: Visual = horizontal
      ? {
          kind: 'coords',
          cols: cfg.cols,
          rows: cfg.rows * 2 + 1,
          marks: [
            ...marks(half),
            ...Array.from({ length: cfg.cols }, (_, c) => ({ c, r: cfg.rows, text: '➖' })),
          ],
        }
      : {
          kind: 'coords',
          cols: cfg.cols * 2 + 1,
          rows: cfg.rows,
          marks: [
            ...marks(half),
            ...Array.from({ length: cfg.rows }, (_, r) => ({ c: cfg.cols, r, text: '┃' })),
          ],
        };
    const { options, answer } = choices(
      rng,
      { visual: coordsOf(right) },
      [
        { visual: coordsOf(copy), error: 'f1-mat-copiou-sem-espelhar' },
        horizontal || cfg.rows === 1
          ? { visual: coordsOf(other) }
          : { visual: coordsOf(other), error: 'f1-mat-espelhou-de-cabeca-para-baixo' },
      ],
      3,
    );
    return {
      mold: 'choice',
      key: `espelho:${level}:${enc(half)}`,
      objective: 'mat-f1-simetria',
      prompt: horizontal
        ? 'O espelho está deitado. Como fica a parte de baixo?'
        : 'Como fica o outro lado do espelho?',
      visual: full,
      hint: horizontal
        ? 'O que está mais perto do espelho continua mais perto dele, do outro lado.'
        : 'A cor que encosta no espelho continua encostada nele do outro lado.',
      explain: 'No espelho tudo fica igual, mas virado: o que está perto da linha continua perto dela.',
      options,
      answer,
    };
  },
};

export const MEDIDAS_DEFS: LearnGameDef[] = [
  cofrinho,
  queHorasSao,
  formasPelaCidade,
  medirComOGuara,
  graficoDosBichos,
  espelhoMagico,
];
