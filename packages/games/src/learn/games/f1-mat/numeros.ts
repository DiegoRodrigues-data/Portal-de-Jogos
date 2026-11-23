// Números e contas (1º e 2º ano): Reta Saltitante, Balança do Guará, Fábrica de Dezenas,
// Historinhas de Conta e Dobro e Metade.
import { choices, int, pick, sample } from '../../gen';
import type { ChoiceItem, Item, LearnGameDef, Option, Visual } from '../../types';
import { cluster, numOpts, plural } from './util';

type SceneItem = Extract<Visual, { kind: 'scene' }>['items'][number];

// ------------------------------------------------------------------ Reta Saltitante

function reta20(level: number, rng: () => number): ChoiceItem {
  const max = level <= 2 ? 10 : 20;
  const sub = level >= 2 && rng() < 0.5;
  const b = int(rng, level === 1 ? 1 : 2, level <= 2 ? 5 : level === 3 ? 6 : 9);
  const a = sub ? int(rng, b, max) : int(rng, 0, max - b);
  const dir = sub ? -1 : 1;
  const r = a + dir * b;
  const showJumps = level <= 3;
  const jumps = Array.from({ length: b }, (_, i) => ({ from: a + dir * i, to: a + dir * (i + 1) }));
  const { options, answer } = numOpts(
    rng,
    r,
    [
      { v: r - dir, error: 'f1-mat-contou-a-saida' },
      { v: a - dir * b, error: 'f1-mat-operacao-errada' },
    ],
    level <= 2 ? 3 : 4,
  );
  return {
    mold: 'choice',
    key: `reta:${level}:${a}${sub ? '-' : '+'}${b}`,
    objective: 'mat-f1-reta-20',
    prompt: `O Guará está no ${a} e pula ${b} para ${sub ? 'trás' : 'a frente'}. Onde ele para?`,
    visual: showJumps
      ? { kind: 'numberline', min: 0, max, point: r, jumps, marks: [{ at: a, label: '🐺' }] }
      : { kind: 'numberline', min: 0, max, marks: [{ at: a, label: '🐺' }] },
    hint: showJumps
      ? `Conte os pulos com o dedo, saindo do ${a}: o primeiro pulo é o "1".`
      : `Ponha o dedo no ${a} e dê ${b} pulinhos para ${sub ? 'trás' : 'a frente'}.`,
    explain: `${a} ${sub ? '−' : '+'} ${b} = ${r}`,
    options,
    answer,
  };
}

function reta100(level: number, rng: () => number): ChoiceItem {
  const sub = rng() < 0.5;
  const dir = sub ? -1 : 1;
  if (level === 5) {
    const tens = pick(rng, [10, 20, 30]);
    let a = sub ? int(rng, tens + 1, 99) : int(rng, 1, 99 - tens);
    if (a % 10 === 0) a += 1;
    const r = a + dir * tens;
    const jumps = Array.from({ length: tens / 10 }, (_, i) => ({
      from: a + dir * 10 * i,
      to: a + dir * 10 * (i + 1),
    }));
    const { options, answer } = numOpts(
      rng,
      r,
      [
        { v: r - dir * 10, error: 'f1-mat-contou-a-saida' },
        { v: a + dir * (tens / 10), error: 'f1-mat-trocou-dezena-unidade' },
        { v: a - dir * tens, error: 'f1-mat-operacao-errada' },
      ],
      4,
      { max: 140 },
    );
    return {
      mold: 'choice',
      key: `reta:5:${a}${sub ? '-' : '+'}${tens}`,
      objective: 'mat-f1-reta-100',
      prompt: `O Guará está no ${a} e pula ${tens} para ${sub ? 'trás' : 'a frente'}. Onde ele para?`,
      visual: {
        kind: 'numberline',
        min: 0,
        max: 100,
        step: 10,
        point: r,
        jumps,
        marks: [{ at: a, label: '🐺' }],
      },
      hint: 'Cada pulo grande vale 10: a dezena muda e a unidade fica igual.',
      explain: `${a} ${sub ? '−' : '+'} ${tens} = ${r}`,
      options,
      answer,
    };
  }
  const d = int(rng, 1, 3);
  const u = int(rng, 1, 9);
  const b = 10 * d + u;
  const a = sub ? int(rng, b + 1, 99) : int(rng, 10, 99 - b);
  const r = a + dir * b;
  const jumps: { from: number; to: number }[] = [];
  let p = a;
  for (let i = 0; i < d; i++, p += dir * 10) jumps.push({ from: p, to: p + dir * 10 });
  for (let i = 0; i < u; i++, p += dir) jumps.push({ from: p, to: p + dir });
  const min = Math.floor(Math.min(a, r) / 10) * 10;
  let max = Math.ceil(Math.max(a, r) / 10) * 10;
  if (max === min) max += 10;
  const labels = Array.from({ length: (max - min) / 10 + 1 }, (_, i) => min + i * 10);
  if (!labels.includes(a)) labels.push(a);
  const swapped = 10 * u + d;
  const { options, answer } = numOpts(
    rng,
    r,
    [
      { v: a + dir * swapped, error: 'f1-mat-trocou-dezena-unidade' },
      { v: a - dir * b, error: 'f1-mat-operacao-errada' },
      { v: r - dir * 10 },
      { v: a + dir * 10 * d },
    ],
    4,
    { max: 200 },
  );
  return {
    mold: 'choice',
    key: `reta:6:${a}${sub ? '-' : '+'}${b}`,
    objective: 'mat-f1-reta-100',
    prompt: `O Guará está no ${a} e pula ${b} para ${sub ? 'trás' : 'a frente'}. Onde ele para?`,
    visual: { kind: 'numberline', min, max, labels, point: r, jumps, marks: [{ at: a, label: '🐺' }] },
    hint: `Primeiro ${d} ${d === 1 ? 'pulo' : 'pulos'} de 10, depois ${u} ${u === 1 ? 'pulinho' : 'pulinhos'} de 1.`,
    explain: `${a} ${sub ? '−' : '+'} ${10 * d} = ${a + dir * 10 * d}; ${a + dir * 10 * d} ${sub ? '−' : '+'} ${u} = ${r}`,
    options,
    answer,
  };
}

export const retaSaltitante: LearnGameDef = {
  id: 'reta-saltitante',
  name: 'Reta Saltitante',
  howTo: 'Veja os pulos do Guará na reta e toque no número onde ele para.',
  levels: 6,
  rounds: 7,
  scene: 'cerrado',
  generate: (level, rng) => (level <= 4 ? reta20(level, rng) : reta100(level, rng)),
};

// ------------------------------------------------------------------ Balança do Guará

const FRUITS = ['🍎', '🍐', '🍊', '🍋', '🍌', '🍓', '🍅', '🥝', '🥥', '🍑'];
const tiltOf = (l: number, r: number): -1 | 0 | 1 => (l > r ? -1 : l < r ? 1 : 0);

function balanceOptions(rng: () => number, left: string, right: string, tilt: -1 | 0 | 1) {
  const opt = (t: -1 | 0 | 1): Option => ({ visual: { kind: 'balance', left, right, tilt: t } });
  const wrong = ([-1, 0, 1] as const)
    .filter((t) => t !== tilt)
    .map((t) => (tilt !== 0 && t === -tilt ? { ...opt(t), error: 'f1-mat-trocou-maior-menor' } : opt(t)));
  return choices(rng, opt(tilt), wrong, 3);
}

export const balancaDoGuara: LearnGameDef = {
  id: 'balanca-do-guara',
  name: 'Balança do Guará',
  howTo: 'Descubra para onde a balança pende e o que falta para ela ficar reta.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng): Item {
    if (level <= 2) {
      let a: number;
      let b: number;
      if (level === 1) {
        a = int(rng, 1, 5);
        b = rng() < 0.25 ? a : int(rng, 1, 5);
      } else {
        a = int(rng, 10, 99);
        const mode = rng();
        if (mode < 0.15) b = a;
        else if (mode < 0.5 && a % 10 !== 0 && a % 10 !== Math.floor(a / 10))
          b = (a % 10) * 10 + Math.floor(a / 10);
        else if (mode < 0.75) b = Math.floor(a / 10) * 10 + int(rng, 0, 9);
        else b = int(rng, 10, 99);
      }
      const tilt = tiltOf(a, b);
      const fruit = pick(rng, FRUITS);
      const left = level === 1 ? fruit.repeat(a) : String(a);
      const right = level === 1 ? fruit.repeat(b) : String(b);
      const { options, answer } = balanceOptions(rng, left, right, tilt);
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      return {
        mold: 'choice',
        key: `bal:${level}:${a}:${b}`,
        objective: 'mat-f1-comparar',
        prompt:
          level === 1
            ? 'As frutas pesam igual. Como fica a balança?'
            : 'Os números são pedrinhas. Como fica a balança?',
        hint:
          level === 1
            ? 'Conte as frutas de cada prato: o lado que tem mais desce.'
            : 'Compare primeiro as dezenas (o algarismo da esquerda). Se forem iguais, compare as unidades.',
        explain:
          a === b
            ? `${a} e ${b} são iguais: a balança fica reta.`
            : `${big} é maior que ${small}: o prato do ${big} desce.`,
        options,
        answer,
      };
    }
    if (level === 3) {
      const a = int(rng, 3, 6);
      const b = int(rng, 1, a - 1);
      const fruit = pick(rng, FRUITS);
      const heavyLeft = rng() < 0.5;
      const { options, answer } = numOpts(
        rng,
        a - b,
        [
          { v: a, error: 'f1-mat-respondeu-o-total' },
          { v: a + b, error: 'f1-mat-operacao-errada' },
        ],
        3,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `bal:3:${a}:${b}`,
        objective: 'mat-f1-sinal-igual',
        prompt: `Quantas ${fruit} faltam no prato de cima para a balança ficar reta?`,
        visual: {
          kind: 'balance',
          left: fruit.repeat(heavyLeft ? a : b),
          right: fruit.repeat(heavyLeft ? b : a),
          tilt: heavyLeft ? -1 : 1,
        },
        hint: 'Ligue cada fruta de cima com uma de baixo. Quantas ficaram sem par?',
        explain: `${a} − ${b} = ${a - b}: com mais ${a - b}, os dois pratos ficam com ${a}.`,
        options,
        answer,
      };
    }
    // níveis 4 e 5: a + b = c + ?
    let a: number;
    let s: number;
    let c: number;
    if (level === 4) {
      s = int(rng, 4, 10);
      a = int(rng, 1, s - 1);
      c = int(rng, 1, s - 1);
    } else {
      s = int(rng, 11, 18);
      a = int(rng, Math.max(2, s - 9), 9);
      c = rng() < 0.5 ? 10 : int(rng, Math.max(2, s - 9), 9);
      if (c === a) c = 10;
    }
    const b = s - a;
    const ans = s - c;
    const sumSide = `${a} + ${b}`;
    const askSide = `${c} + ?`;
    const sumLeft = rng() < 0.6;
    const { options, answer } = numOpts(
      rng,
      ans,
      [
        { v: s, error: 'f1-mat-igual-como-resultado' },
        { v: s + c, error: 'f1-mat-igual-como-resultado' },
      ],
      4,
      { min: 1 },
    );
    return {
      mold: 'choice',
      key: `bal:${level}:${a}+${b}=${c}`,
      objective: 'mat-f1-sinal-igual',
      prompt: 'A balança está reta: os dois lados valem o mesmo. Quanto vale o "?"',
      visual: {
        kind: 'balance',
        left: sumLeft ? sumSide : askSide,
        right: sumLeft ? askSide : sumSide,
        tilt: 0,
      },
      hint: `Quanto é ${a} + ${b}? Agora, quanto falta para o ${c} chegar lá?`,
      explain: `${a} + ${b} = ${s} e ${c} + ${ans} = ${s}: os dois lados valem ${s}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Fábrica de Dezenas

const PENCIL = '✏️';

/** Amarrados de 10 lápis (colunas com laço) à esquerda e os soltos à direita. */
function sticks(d: number, loose: number): Visual {
  const items: SceneItem[] = [];
  for (let i = 0; i < d; i++) {
    const x0 = 5 + i * 9;
    items.push(...cluster(PENCIL, 10, { x0, x1: x0 + 6, y0: 5, y1: 95 }, { s: 0.5, cols: 1 }));
    items.push({ e: '🎀', x: x0 + 3, y: 50, s: 0.7 });
  }
  items.push(...cluster(PENCIL, loose, { x0: 58, x1: 96, y0: 8, y1: 92 }, { s: loose > 9 ? 0.7 : 0.9 }));
  return { kind: 'scene', items };
}

const TENS_WORD = [
  '',
  'dez',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
];
const UNITS_WORD = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
const dezUni = (d: number, u: number) =>
  `${plural(d, 'dezena', 'dezenas')} e ${plural(u, 'unidade', 'unidades')}`;

export const fabricaDeDezenas: LearnGameDef = {
  id: 'fabrica-de-dezenas',
  name: 'Fábrica de Dezenas',
  howTo: 'Cada amarrado tem 10 lápis. Conte os amarrados e os soltos e descubra o número.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng): Item {
    if (level <= 2) {
      const d = level === 1 ? 1 : int(rng, 2, 5);
      const u = int(rng, level === 1 ? 1 : 0, 9);
      const n = 10 * d + u;
      const { options, answer } = numOpts(
        rng,
        n,
        [
          { v: d + u, error: 'f1-mat-dezena-como-unidade' },
          ...(u > 0 && u !== d ? [{ v: 10 * u + d, error: 'f1-mat-trocou-dezena-unidade' }] : []),
          { v: n + 10 },
        ],
        level === 1 ? 3 : 4,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `dez:${d}:${u}`,
        objective: 'mat-f1-dezenas',
        prompt: 'Cada amarrado 🎀 tem 10 lápis. Quantos lápis ao todo?',
        visual: sticks(d, u),
        hint:
          d === 1
            ? 'Comece no 10 do amarrado e continue contando os soltos: 11, 12...'
            : 'Conte os amarrados de 10 em 10 (10, 20, 30...) e depois os soltos de 1 em 1.',
        explain: `${dezUni(d, u)} = ${n}`,
        options,
        answer,
      };
    }
    if (level === 3) {
      let d = int(rng, 2, 9);
      let u = int(rng, 1, 9);
      if (u === d) u = u === 9 ? 1 : u + 1;
      if (u === d) d = d === 9 ? 2 : d + 1;
      const n = 10 * d + u;
      const right: Option = { text: dezUni(d, u) };
      const wrong: Option[] = [
        { text: dezUni(u, d), error: 'f1-mat-trocou-dezena-unidade' },
        { text: dezUni(d, u === 9 ? 8 : u + 1) },
        { text: dezUni(d === 9 ? 8 : d + 1, u) },
      ];
      const { options, answer } = choices(rng, right, wrong, 3);
      return {
        mold: 'choice',
        key: `dez:decompor:${n}`,
        objective: 'mat-f1-dezenas',
        prompt: `Quantas dezenas e quantas unidades tem o ${n}?`,
        visual: { kind: 'big', text: String(n) },
        hint: 'O algarismo da esquerda conta os amarrados de 10; o da direita, os soltos.',
        explain: `${n} = ${10 * d} + ${u}: ${dezUni(d, u)}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const d = int(rng, 2, 9);
      const u = int(rng, 1, 9);
      const n = 10 * d + u;
      const words = `${TENS_WORD[d]} e ${UNITS_WORD[u]}`;
      const { options, answer } = numOpts(
        rng,
        n,
        [
          { v: 100 * d + u, error: 'f1-mat-escreveu-como-se-fala' },
          ...(u !== d ? [{ v: 10 * u + d, error: 'f1-mat-trocou-dezena-unidade' }] : []),
          { v: n + 10 },
        ],
        3,
        { max: 999 },
      );
      return {
        mold: 'choice',
        key: `dez:escrever:${n}`,
        objective: 'mat-f1-dezenas',
        prompt: `Como se escreve ${words.toUpperCase()}?`,
        say: `Como se escreve ${words}?`,
        hint: `${TENS_WORD[d]} é ${d} dezenas: o ${d} vai na frente e o ${u} ocupa o lugar do zero.`,
        explain: `${words} = ${10 * d} + ${u} = ${n}`,
        options,
        answer,
      };
    }
    // nível 5: soltos demais, é preciso amarrar de novo
    const d = int(rng, 1, 3);
    const loose = int(rng, 11, 19);
    const n = 10 * d + loose;
    const { options, answer } = numOpts(
      rng,
      n,
      [
        { v: 10 * d + (loose - 10), error: 'f1-mat-nao-reagrupou' },
        { v: d + loose, error: 'f1-mat-dezena-como-unidade' },
      ],
      4,
      { min: 1 },
    );
    return {
      mold: 'choice',
      key: `dez:reagrupar:${d}:${loose}`,
      objective: 'mat-f1-dezenas',
      prompt: 'Muitos lápis soltos! Amarre de 10 em 10. Quantos lápis ao todo?',
      visual: sticks(d, loose),
      hint: `Com 10 dos ${loose} soltos dá para fazer mais um amarrado.`,
      explain: `${loose} soltos = 1 amarrado e ${loose - 10} soltos. Então são ${dezUni(d + 1, loose - 10)} = ${n}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Historinhas de Conta

type Thing = { e: string; p: string; f?: boolean; food?: boolean };
const THINGS: Thing[] = [
  { e: '🍓', p: 'morangos', food: true },
  { e: '🍪', p: 'biscoitos', food: true },
  { e: '🧁', p: 'bolinhos', food: true },
  { e: '🍎', p: 'maçãs', f: true, food: true },
  { e: '🍌', p: 'bananas', f: true, food: true },
  { e: '🍊', p: 'laranjas', f: true, food: true },
  { e: '🥕', p: 'cenouras', f: true, food: true },
  { e: '🚗', p: 'carrinhos' },
  { e: '🎈', p: 'balões' },
  { e: '📕', p: 'livros' },
  { e: '🪀', p: 'ioiôs' },
  { e: '⚽', p: 'bolas', f: true },
  { e: '🌸', p: 'flores', f: true },
  { e: '⭐', p: 'estrelinhas', f: true },
  { e: '🐚', p: 'conchas', f: true },
];
const FLYERS: Thing[] = [
  { e: '🐦', p: 'passarinhos' },
  { e: '🦋', p: 'borboletas', f: true },
  { e: '🐝', p: 'abelhas', f: true },
  { e: '🐞', p: 'joaninhas', f: true },
];
const COLLECT: Thing[] = [
  { e: '⭐', p: 'adesivos' },
  { e: '🐚', p: 'conchas', f: true },
  { e: '🪨', p: 'pedrinhas', f: true },
  { e: '🍬', p: 'balas', f: true },
  { e: '🌰', p: 'sementes', f: true },
];
type Person = { n: string; f?: boolean };
const PEOPLE: Person[] = [
  { n: 'Ana', f: true },
  { n: 'Bia', f: true },
  { n: 'Iara', f: true },
  { n: 'Lara', f: true },
  { n: 'Luna', f: true },
  { n: 'Tainá', f: true },
  { n: 'Maria', f: true },
  { n: 'Caio' },
  { n: 'Davi' },
  { n: 'João' },
  { n: 'Léo' },
  { n: 'Pedro' },
  { n: 'Kauã' },
  { n: 'Yuri' },
];

type Kind = 'juntar' | 'tirar' | 'comparar' | 'falta';
type Story = {
  prompt: string;
  t: Thing;
  a: number;
  b: number;
  r: number;
  kind: Kind;
  tpl: string;
  /** Explicação da comparação ("Ana tem 2 a mais."). */
  cmp?: string;
};

const quant = (t: Thing) => (t.f ? 'Quantas' : 'Quantos');
const quantL = (t: Thing) => (t.f ? 'quantas' : 'quantos');

function story(rng: () => number, kind: Kind, a: number, b: number, big = false): Story {
  const [p, q] = sample(rng, PEOPLE, 2);
  const ele = p.f ? 'ela' : 'ele';
  const dois = p.f && q.f ? 'as duas têm juntas' : 'os dois têm juntos';
  if (kind === 'juntar') {
    const tpl = pick(rng, big ? ['ganhou', 'dois', 'onibus'] : ['ganhou', 'dois', 'chegaram']);
    if (tpl === 'chegaram') {
      const t = pick(rng, FLYERS);
      return {
        kind,
        tpl,
        t,
        a,
        b,
        r: a + b,
        prompt: `Há ${a} ${t.p} no jardim. Chegaram mais ${b}. ${quant(t)} há agora?`,
      };
    }
    if (tpl === 'onibus') {
      const t: Thing = { e: '🚌', p: 'passageiros' };
      return {
        kind,
        tpl,
        t,
        a,
        b,
        r: a + b,
        prompt: `O ônibus tinha ${a} passageiros. Subiram mais ${b}. Quantos há agora?`,
      };
    }
    const t = pick(rng, big ? COLLECT : THINGS);
    if (tpl === 'dois') {
      return {
        kind,
        tpl,
        t,
        a,
        b,
        r: a + b,
        prompt: `${p.n} tem ${a} ${t.p} e ${q.n} tem ${b}. ${quant(t)} ${dois}?`,
      };
    }
    return {
      kind,
      tpl,
      t,
      a,
      b,
      r: a + b,
      prompt: `${p.n} tem ${a} ${t.p}. Ganhou mais ${b}. Com ${quantL(t)} ${ele} ficou?`,
    };
  }
  if (kind === 'tirar') {
    const tpl = pick(rng, big ? ['deu', 'onibus'] : ['deu', 'comeu', 'voaram']);
    if (tpl === 'voaram') {
      const t = pick(rng, FLYERS);
      return {
        kind,
        tpl,
        t,
        a,
        b,
        r: a - b,
        prompt: `Havia ${a} ${t.p} na árvore. Voaram ${b}. ${quant(t)} ficaram?`,
      };
    }
    if (tpl === 'onibus') {
      const t: Thing = { e: '🚌', p: 'passageiros' };
      return {
        kind,
        tpl,
        t,
        a,
        b,
        r: a - b,
        prompt: `O ônibus tinha ${a} passageiros. Desceram ${b}. Quantos ficaram?`,
      };
    }
    if (tpl === 'comeu') {
      const t = pick(
        rng,
        THINGS.filter((x) => x.food),
      );
      return {
        kind,
        tpl,
        t,
        a,
        b,
        r: a - b,
        prompt: `${p.n} tinha ${a} ${t.p} e comeu ${b}. ${quant(t)} sobraram?`,
      };
    }
    const t = pick(rng, big ? COLLECT : THINGS);
    return {
      kind,
      tpl,
      t,
      a,
      b,
      r: a - b,
      prompt: `${p.n} tinha ${a} ${t.p} e deu ${b} para ${q.n}. Com ${quantL(t)} ficou?`,
    };
  }
  if (kind === 'comparar') {
    const t = pick(rng, big ? COLLECT : THINGS);
    const tpl = pick(rng, ['mais', 'menos']);
    const ask = tpl === 'mais' ? `${quant(t)} ${p.n} tem a mais?` : `${quant(t)} ${q.n} tem a menos?`;
    const cmp = tpl === 'mais' ? `${p.n} tem ${a - b} a mais.` : `${q.n} tem ${a - b} a menos.`;
    return { kind, tpl, t, a, b, r: a - b, cmp, prompt: `${p.n} tem ${a} ${t.p} e ${q.n} tem ${b}. ${ask}` };
  }
  // falta: a + ? = b
  if (rng() < 0.35) {
    const t = pick(rng, FLYERS);
    return {
      kind,
      tpl: 'chegaram',
      t,
      a,
      b,
      r: b - a,
      prompt: `Havia ${a} ${t.p} no jardim. Chegaram mais e agora são ${b}. ${quant(t)} chegaram?`,
    };
  }
  const t = pick(rng, THINGS);
  return {
    kind,
    tpl: 'ganhou',
    t,
    a,
    b,
    r: b - a,
    prompt: `${p.n} tinha ${a} ${t.p}. Ganhou mais e ficou com ${b}. ${quant(t)} ganhou?`,
  };
}

/** Desenho da situação: os dois grupos, o grupo inteiro ou as duas filas lado a lado. */
function storyScene(s: Story): Visual {
  if (s.kind === 'juntar') {
    return {
      kind: 'scene',
      items: [
        ...cluster(s.t.e, s.a, { x0: 4, x1: 44, y0: 10, y1: 90 }),
        { e: '➕', x: 50, y: 50, s: 0.7 },
        ...cluster(s.t.e, s.b, { x0: 56, x1: 96, y0: 10, y1: 90 }),
      ],
    };
  }
  if (s.kind === 'tirar')
    return { kind: 'scene', items: cluster(s.t.e, s.a, { x0: 8, x1: 92, y0: 10, y1: 90 }) };
  const row = (n: number, y: number) =>
    Array.from({ length: n }, (_, i) => ({ e: s.t.e, x: 18 + i * 8, y, s: 0.75 }));
  return {
    kind: 'scene',
    items: [
      { e: '🙂', x: 6, y: 28, s: 0.8 },
      ...row(s.a, 28),
      { e: '🙂', x: 6, y: 72, s: 0.8 },
      ...row(s.b, 72),
    ],
  };
}

function storyItem(rng: () => number, s: Story, level: number, visual?: Visual): ChoiceItem {
  const extras =
    s.kind === 'juntar'
      ? [{ v: s.a - s.b, error: 'f1-mat-operacao-errada' }]
      : s.kind === 'tirar'
        ? [
            { v: s.a + s.b, error: 'f1-mat-operacao-errada' },
            { v: s.a, error: 'f1-mat-respondeu-o-total' },
          ]
        : s.kind === 'comparar'
          ? [
              { v: s.a + s.b, error: 'f1-mat-somou-em-vez-de-comparar' },
              { v: s.a, error: 'f1-mat-respondeu-o-total' },
            ]
          : [
              { v: s.a + s.b, error: 'f1-mat-operacao-errada' },
              { v: s.b, error: 'f1-mat-respondeu-o-total' },
            ];
  const { options, answer } = numOpts(
    rng,
    s.r,
    level >= 6 ? [...extras, { v: s.r + 10 }] : extras,
    level <= 2 ? 3 : 4,
  );
  const hint =
    s.kind === 'juntar'
      ? 'Juntou mais: o número vai crescer. Comece no maior e conte para a frente.'
      : s.kind === 'tirar'
        ? 'Foi embora: o número vai diminuir. Desenhe e risque os que saíram.'
        : s.kind === 'comparar'
          ? 'Ligue um com um nas duas filas. Quantos ficaram sem par?'
          : `Comece no ${s.a} e conte até chegar no ${s.b}.`;
  const explain =
    s.kind === 'juntar'
      ? `${s.a} + ${s.b} = ${s.r}`
      : s.kind === 'falta'
        ? `${s.a} + ${s.r} = ${s.b}`
        : s.kind === 'comparar'
          ? `${s.a} − ${s.b} = ${s.r}. ${s.cmp ?? ''}`.trim()
          : `${s.a} − ${s.b} = ${s.r}`;
  return {
    mold: 'choice',
    key: `hist:${level}:${s.kind}:${s.tpl}:${s.a}:${s.b}:${s.t.e}`,
    objective: s.kind === 'comparar' ? 'mat-f1-quantos-a-mais' : 'mat-f1-historinhas',
    prompt: s.prompt,
    visual: visual ?? { kind: 'big', text: s.t.e },
    hint,
    explain,
    options,
    answer,
  };
}

export const historinhasDeConta: LearnGameDef = {
  id: 'historinhas-de-conta',
  name: 'Historinhas de Conta',
  howTo: 'Leia a historinha, imagine a cena e toque na resposta.',
  levels: 6,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const a = int(rng, 1, 6);
      const s = story(rng, 'juntar', a, int(rng, 1, Math.min(4, 10 - a)));
      return storyItem(rng, s, level, storyScene(s));
    }
    if (level === 2) {
      const a = int(rng, 3, 10);
      const s = story(rng, 'tirar', a, int(rng, 1, a - 1));
      return storyItem(rng, s, level, storyScene(s));
    }
    if (level === 3) {
      const a = int(rng, 2, 9);
      const s = story(rng, 'comparar', a, int(rng, 1, a - 1));
      return storyItem(rng, s, level, storyScene(s));
    }
    if (level === 4) {
      const kind = pick(rng, ['juntar', 'tirar', 'comparar'] as const);
      if (kind === 'juntar') {
        const a = int(rng, 4, 12);
        return storyItem(rng, story(rng, kind, a, int(rng, 2, 20 - a)), level);
      }
      const a = int(rng, 8, 20);
      return storyItem(rng, story(rng, kind, a, int(rng, 2, a - 2)), level);
    }
    if (level === 5) {
      const a = int(rng, 3, 12);
      return storyItem(rng, story(rng, 'falta', a, int(rng, a + 2, 20)), level);
    }
    const kind = pick(rng, ['juntar', 'tirar', 'comparar'] as const);
    if (kind === 'juntar') {
      const a = int(rng, 12, 60);
      return storyItem(rng, story(rng, kind, a, int(rng, 5, 99 - a), true), level);
    }
    const a = int(rng, 25, 99);
    return storyItem(rng, story(rng, kind, a, int(rng, 5, a - 5), true), level);
  },
};

// ------------------------------------------------------------------ Dobro e Metade

const DM_EMOJI = ['🍎', '⭐', '🐞', '🌸', '🍪', '🐟', '🦋', '🍓'];

export const dobroEMetade: LearnGameDef = {
  id: 'dobro-e-metade',
  name: 'Dobro e Metade',
  howTo: 'O espelho mostra o dobro; repartir em dois iguais mostra a metade.',
  levels: 6,
  rounds: 7,
  scene: 'ceu',
  generate(level, rng): Item {
    if (level === 1) {
      const n = int(rng, 1, 5);
      const e = pick(rng, DM_EMOJI);
      const left = cluster(e, n, { x0: 6, x1: 42, y0: 12, y1: 88 });
      const { options, answer } = numOpts(
        rng,
        2 * n,
        [{ v: n }, ...(n % 2 === 0 ? [{ v: n / 2, error: 'f1-mat-dobro-metade-trocados' }] : [])],
        3,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `dm:espelho:${n}`,
        objective: 'mat-f1-dobro-metade',
        prompt: `O espelho copiou! Quanto é o dobro de ${n}?`,
        visual: {
          kind: 'scene',
          items: [
            ...left,
            { e: '🪞', x: 50, y: 50, s: 1.8 },
            ...left.map((it) => ({ ...it, x: 100 - it.x, flip: true })),
          ],
        },
        hint: 'Conte as figuras dos dois lados do espelho.',
        explain: `${n} + ${n} = ${2 * n}`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const n = int(rng, 1, 5);
      const e = pick(rng, DM_EMOJI);
      const { options, answer } = numOpts(
        rng,
        n,
        [{ v: 4 * n, error: 'f1-mat-dobro-metade-trocados' }, { v: 2 * n }],
        3,
        { min: 1 },
      );
      return {
        mold: 'choice',
        key: `dm:repartir:${2 * n}`,
        objective: 'mat-f1-dobro-metade',
        prompt: `Reparta ${2 * n} entre 2 amigos, igualzinho. Quanto fica para cada um?`,
        visual: {
          kind: 'scene',
          items: [
            ...cluster(e, 2 * n, { x0: 10, x1: 90, y0: 6, y1: 55 }),
            { e: '👧', x: 28, y: 80, s: 1.4 },
            { e: '🧒', x: 72, y: 80, s: 1.4 },
          ],
        },
        hint: 'Dê um para cada amigo, um de cada vez, até acabar.',
        explain: `${n} + ${n} = ${2 * n}: metade de ${2 * n} é ${n}.`,
        options,
        answer,
      };
    }
    const doubleQ = level === 3 ? true : level === 4 ? false : rng() < 0.5;
    if (level === 6) {
      const lefts = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3);
      return {
        mold: 'match',
        key: `dm:ligar:${[...lefts].sort((x, y) => x - y).join('-')}`,
        objective: 'mat-f1-dobro-metade',
        prompt: 'Ligue cada número ao seu dobro.',
        hint: 'O dobro é o número mais ele mesmo: o dobro de 3 é 3 + 3.',
        explain: lefts.map((n) => `${n} + ${n} = ${2 * n}`).join(' · '),
        pairs: lefts.map((n) => [{ text: String(n) }, { text: String(2 * n) }] as [Option, Option]),
      };
    }
    let n: number;
    if (level === 3) n = int(rng, 1, 10);
    else if (level === 4) n = 2 * int(rng, 1, 10);
    else
      n = doubleQ
        ? pick(rng, [11, 12, 13, 14, 15, 20, 25, 30, 40, 50])
        : pick(rng, [22, 24, 26, 28, 30, 40, 50, 60, 80, 100]);
    const r = doubleQ ? 2 * n : n / 2;
    const { options, answer } = numOpts(
      rng,
      r,
      doubleQ
        ? [
            ...(n % 2 === 0 ? [{ v: n / 2, error: 'f1-mat-dobro-metade-trocados' }] : []),
            { v: n + 2 },
            ...(level === 5 ? [{ v: r + 10 }] : []),
          ]
        : [
            { v: 2 * n, error: 'f1-mat-dobro-metade-trocados' },
            { v: n - 2 },
            ...(level === 5 ? [{ v: r + 10 }] : []),
          ],
      level === 3 ? 3 : 4,
      { min: 1 },
    );
    return {
      mold: 'choice',
      key: `dm:${doubleQ ? 'dobro' : 'metade'}:${n}`,
      objective: 'mat-f1-dobro-metade',
      prompt: doubleQ ? `Quanto é o dobro de ${n}?` : `Quanto é a metade de ${n}?`,
      visual: { kind: 'big', text: doubleQ ? `🪞 ${n}` : `✂️ ${n}` },
      hint: doubleQ ? `Dobro é ${n} + ${n}.` : `Que número somado com ele mesmo dá ${n}?`,
      explain: doubleQ ? `${n} + ${n} = ${r}` : `${r} + ${r} = ${n}: metade de ${n} é ${r}.`,
      options,
      answer,
    };
  },
};

export const NUMEROS_DEFS: LearnGameDef[] = [
  retaSaltitante,
  balancaDoGuara,
  fabricaDeDezenas,
  historinhasDeConta,
  dobroEMetade,
];
