// Jogos de matemática do grupo ei-a (Educação Infantil, 4 e 5 anos): tudo com figura,
// sem leitura nas opções e sem relógio.
import { choices, int, numberChoices, pick, sample, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option, ShapeName, Visual } from '../../types';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// ------------------------------------------------------------------ Lanche do Guará

/** Bicho e o lanche de que ele gosta. */
const SNACKS: [string, string][] = [
  ['🐰', '🥕'],
  ['🐒', '🍌'],
  ['🐭', '🧀'],
  ['🐶', '🦴'],
  ['🐱', '🐟'],
  ['🐻', '🍯'],
  ['🐼', '🎋'],
  ['🐔', '🌽'],
  ['🐿️', '🌰'],
  ['🐴', '🍎'],
  ['🐛', '🍃'],
];

/** Bichos em cima, lanches embaixo: alinhados (um sob o outro) ou com a armadilha do "espalhado". */
function pairScene(a: number, b: number, animal: string, snack: string, trap: boolean): Visual {
  const items: Extract<Visual, { kind: 'scene' }>['items'] = [];
  const row = (n: number, e: string, y: number, spread: boolean) => {
    if (!trap) {
      const m = Math.max(a, b);
      const step = m > 1 ? 76 / (m - 1) : 0;
      for (let i = 0; i < n; i++) items.push({ e, x: 12 + i * step, y, s: 1.2 });
    } else if (spread) {
      const step = n > 1 ? 80 / (n - 1) : 0;
      for (let i = 0; i < n; i++) items.push({ e, x: n > 1 ? 10 + i * step : 50, y, s: 1.1 });
    } else {
      const step = 12;
      const x0 = 50 - ((n - 1) * step) / 2;
      for (let i = 0; i < n; i++) items.push({ e, x: x0 + i * step, y, s: 1.1 });
    }
  };
  // na armadilha, o grupo MENOR (ou, se iguais, os bichos) fica espalhado
  const animalsSpread = a <= b;
  row(a, animal, 30, animalsSpread);
  row(b, snack, 72, !animalsSpread);
  return { kind: 'scene', items };
}

export const lancheDoGuara: LearnGameDef = {
  id: 'lanche-do-guara',
  name: 'Lanche do Guará',
  howTo: 'Dê um lanche para cada bicho e descubra onde tem mais.',
  levels: 5,
  rounds: 6,
  scene: 'cerrado',
  generate(level, rng) {
    const [animal, snack] = pick(rng, SNACKS);
    if (level <= 2) {
      const n = level === 1 ? int(rng, 2, 3) : int(rng, 3, 5);
      const plate = (k: number, error?: string): Option => ({
        visual: {
          kind: 'emojis',
          emoji: snack,
          count: k,
          layout: level === 1 ? 'row' : 'scatter',
          seed: k * 7 + n,
        },
        error,
      });
      const wrong = shuffle(rng, [
        plate(n + 1, 'ei-a-sobrou'),
        ...(n > 1 ? [plate(n - 1, 'ei-a-faltou')] : []),
      ]);
      const { options, answer } = choices(rng, plate(n), wrong, level === 1 ? 2 : 3);
      return {
        mold: 'choice',
        key: `lanche:um:${animal}:${n}`,
        objective: 'mat-ei-um-para-cada',
        prompt: 'Qual prato dá um lanche para cada bicho?',
        say: 'Toque no prato que dá um lanche para cada bicho, sem sobrar e sem faltar.',
        visual: { kind: 'emojis', emoji: animal, count: n, layout: 'row' },
        hint: 'Ligue com o dedo: um bicho, um lanche.',
        explain: `${plural(n, 'bicho', 'bichos')} e ${plural(n, 'lanche', 'lanches')}: um para cada!`,
        options,
        answer,
      };
    }
    if (level === 5 && rng() < 0.5) {
      // quantos ficaram sem lanche? (diferença com os pares à vista)
      const a = int(rng, 3, 6);
      const diff = int(rng, 1, Math.min(3, a - 1));
      const b = a - diff;
      const { options, answer } = numberChoices(rng, diff, {
        min: 1,
        max: 6,
        extra: [
          { value: b, error: 'ei-a-contou-tudo' },
          { value: a, error: 'ei-a-contou-tudo' },
        ],
      });
      return {
        mold: 'choice',
        key: `lanche:sem:${animal}:${a}-${b}`,
        objective: 'mat-ei-mais-menos-igual',
        prompt: 'Quantos bichos ficaram sem lanche?',
        visual: pairScene(a, b, animal, snack, false),
        hint: 'Cada bicho com um lanche embaixo já ganhou. Conte só os que ficaram sozinhos.',
        explain: `${a} bichos e ${b} lanches: ${plural(diff, 'bicho ficou', 'bichos ficaram')} sem lanche.`,
        options,
        answer,
      };
    }
    // mais (ou menos), alinhados (3), espalhados (4) ou os dois (5)
    const lo = level === 3 ? 2 : 3;
    const hi = level === 3 ? 5 : 6;
    const a = int(rng, lo, hi);
    const b =
      rng() < 0.25
        ? a
        : pick(
            rng,
            [a - 2, a - 1, a + 1, a + 2].filter((x) => x >= lo && x <= hi),
          );
    const trap = level === 4 || (level === 5 && rng() < 0.5);
    const askLess = level === 5;
    const animalsSpread = a <= b;
    const winner = a === b ? 'igual' : askLess === a < b ? 'bicho' : 'lanche';
    const errFor = (who: 'bicho' | 'lanche' | 'igual'): string | undefined => {
      if (who === winner) return undefined;
      if (who === 'igual') return 'ei-a-sem-parear';
      const spread = who === 'bicho' ? animalsSpread : !animalsSpread;
      if (trap && spread && !askLess) return 'ei-a-espalhado';
      return winner === 'igual' ? 'ei-a-sem-parear' : 'ei-a-mais-menos';
    };
    const opts: { who: 'bicho' | 'lanche' | 'igual'; o: Option }[] = [
      { who: 'bicho', o: { emoji: animal } },
      { who: 'lanche', o: { emoji: snack } },
      { who: 'igual', o: { emoji: '🟰' } },
    ];
    const right = opts.find((x) => x.who === winner)!;
    const { options, answer } = choices(
      rng,
      right.o,
      opts.filter((x) => x !== right).map((x) => ({ ...x.o, error: errFor(x.who) })),
      3,
    );
    const word = askLess ? 'menos' : 'mais';
    return {
      mold: 'choice',
      key: `lanche:${word}:${trap ? 'esp' : 'lin'}:${animal}:${a}-${b}`,
      objective: 'mat-ei-mais-menos-igual',
      prompt: `Tem ${word} bichos ou ${word} lanches?`,
      say: `Tem ${word} bichos ou ${word} lanches? Se for o mesmo tanto, toque no sinal de igual.`,
      visual: pairScene(a, b, animal, snack, trap),
      hint: trap
        ? 'Não vale olhar o espaço! Ligue cada bicho a um lanche com o dedo.'
        : 'Veja quem ficou sem par embaixo ou em cima.',
      explain:
        a === b
          ? `${a} bichos e ${b} lanches: é o mesmo tanto, igual!`
          : `${a} bichos e ${b} lanches: tem ${word} ${winner === 'bicho' ? 'bichos' : 'lanches'}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Olho Rápido

const QUICK_EMOJI = ['⚫', '🔴', '⭐', '🐞', '🍎', '🌸', '🦋', '🍓', '🐣', '🎈'];

export const olhoRapido: LearnGameDef = {
  id: 'olho-rapido',
  name: 'Olho Rápido',
  howTo: 'As figuras aparecem e somem: quantas eram?',
  levels: 5,
  rounds: 6,
  generate(level, rng) {
    const emoji = pick(rng, QUICK_EMOJI);
    const ei = QUICK_EMOJI.indexOf(emoji);
    const base = {
      mold: 'choice' as const,
      objective: 'mat-ei-ver-de-relance',
      prompt: 'Olhe rápido! Quantos eram?',
      say: 'Olhe bem rápido, sem contar: quantos eram?',
      hint: 'Olhe o desenho todo de uma vez, como no dado.',
    };
    if (level === 1) {
      const n = int(rng, 1, 3);
      const group = (k: number, error?: string): Option => ({
        visual: { kind: 'emojis', emoji, count: k, layout: 'row' },
        error,
      });
      const wrong = shuffle(rng, [
        group(n + 1, 'contou-a-mais'),
        ...(n > 1 ? [group(n - 1, 'contou-a-menos')] : []),
      ]);
      const { options, answer } = choices(rng, group(n), wrong, 2);
      return {
        ...base,
        key: `olho:1:${n}:${ei}`,
        prompt: 'Olhe rápido! Qual grupo tem o mesmo tanto?',
        say: 'Olhe rápido! Depois toque no grupo que tem o mesmo tanto.',
        visual: { kind: 'emojis', emoji, count: n, layout: 'dice' },
        flashMs: 2500,
        explain: `Eram ${n}.`,
        options,
        answer,
      };
    }
    if (level === 5) {
      const a = int(rng, 1, 3);
      const b = int(rng, 1, 3);
      const n = a + b;
      const { options, answer } = numberChoices(rng, n, {
        min: 1,
        max: 8,
        extra: [
          { value: n + 1, error: 'contou-a-mais' },
          { value: n - 1, error: 'contou-a-menos' },
        ],
      });
      return {
        ...base,
        key: `olho:5:${a}+${b}:${ei}`,
        prompt: 'Olhe rápido! Quantos são ao todo?',
        say: 'Olhe rápido os dois dados: quantos são ao todo?',
        visual: {
          kind: 'row',
          items: [
            { kind: 'emojis', emoji, count: a, layout: 'dice' },
            { kind: 'emojis', emoji, count: b, layout: 'dice' },
          ],
        },
        flashMs: 2200,
        hint: 'Veja quantos tem em cada dado e junte.',
        explain: `${a} e mais ${b}: ${n} ao todo.`,
        options,
        answer,
      };
    }
    const n = level === 2 ? int(rng, 1, 4) : int(rng, 2, 5);
    const scatter = level === 4;
    const seed = int(rng, 1, 3);
    const { options, answer } = numberChoices(rng, n, {
      min: 1,
      max: 6,
      extra: [
        { value: n + 1, error: 'contou-a-mais' },
        { value: n - 1, error: 'contou-a-menos' },
      ],
    });
    return {
      ...base,
      key: `olho:${level}:${n}:${ei}${scatter ? `:${seed}` : ''}`,
      visual: scatter
        ? { kind: 'emojis', emoji, count: n, layout: 'scatter', seed: n * 10 + seed }
        : { kind: 'emojis', emoji, count: n, layout: 'dice' },
      flashMs: level === 2 ? 2000 : 1500,
      explain: `Eram ${n}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Escadinha dos Números

export const escadinhaDosNumeros: LearnGameDef = {
  id: 'escadinha-dos-numeros',
  name: 'Escadinha dos Números',
  howTo: 'Ponha os degraus em ordem para o Guará subir, do menor para o maior.',
  levels: 5,
  rounds: 6,
  generate(level, rng) {
    if (level <= 3) {
      let nums: number[];
      const dot = pick(rng, QUICK_EMOJI);
      if (level === 1) {
        const s = int(rng, 1, 4);
        nums = [s, s + 1, s + 2];
      } else if (level === 2) {
        const size = int(rng, 3, 4);
        const s = int(rng, 1, 11 - size);
        nums = Array.from({ length: size }, (_, i) => s + i);
      } else {
        nums = sample(
          rng,
          Array.from({ length: 10 }, (_, i) => i + 1),
          4,
        ).sort((x, y) => x - y);
      }
      const pieces: Option[] =
        level === 1
          ? nums.map((n) => ({ visual: { kind: 'emojis', emoji: dot, count: n, layout: 'dice' } }))
          : nums.map((n) => ({ text: String(n) }));
      return {
        mold: 'order',
        key: `escada:${level}:${nums.join('-')}${level === 1 ? `:${QUICK_EMOJI.indexOf(dot)}` : ''}`,
        objective: 'mat-ei-sequencia-ate-10',
        prompt: 'Do menor para o maior: monte a escadinha!',
        say: 'Ajude o Guará a subir: ponha os degraus do menor para o maior.',
        hint:
          level === 1
            ? 'Qual tem menos figuras? Ele é o primeiro degrau.'
            : 'Conte desde o 1 e veja qual número aparece primeiro.',
        explain: nums.join(', '),
        pieces,
      };
    }
    if (level === 4) {
      // qual número falta? (com a reta como apoio)
      const n = int(rng, 2, 9);
      const { options, answer } = numberChoices(rng, n, { min: 1, max: 10 });
      return {
        mold: 'choice',
        key: `escada:falta:${n}`,
        objective: 'mat-ei-sequencia-ate-10',
        prompt: 'Qual número falta na escadinha?',
        visual: {
          kind: 'numberline',
          min: 1,
          max: 10,
          labels: Array.from({ length: 10 }, (_, i) => i + 1).filter((x) => x !== n),
          point: n,
        },
        hint: `Conte desde o 1, apontando: 1, 2, 3...`,
        explain: `Depois do ${n - 1} vem o ${n}, e depois o ${n + 1}.`,
        options,
        answer,
      };
    }
    // nível 5: antes, depois ou entre, sem a reta
    const kind = pick(rng, ['antes', 'depois', 'entre'] as const);
    const n = kind === 'antes' ? int(rng, 2, 10) : kind === 'depois' ? int(rng, 1, 9) : int(rng, 2, 9);
    const big = (t: string): Visual => ({ kind: 'big', text: t });
    if (kind === 'entre') {
      const { options, answer } = numberChoices(rng, n, {
        min: 1,
        max: 10,
        extra: [
          { value: n + 2, error: 'vizinho' },
          { value: n - 2, error: 'vizinho' },
        ],
      });
      return {
        mold: 'choice',
        key: `escada:entre:${n}`,
        objective: 'mat-ei-sequencia-ate-10',
        prompt: `Que número fica entre o ${n - 1} e o ${n + 1}?`,
        visual: { kind: 'row', items: [big(String(n - 1)), big('?'), big(String(n + 1))] },
        hint: `Conte devagar: ${n - 1}... e depois?`,
        explain: `${n - 1}, ${n}, ${n + 1}.`,
        options,
        answer,
      };
    }
    const ans = kind === 'antes' ? n - 1 : n + 1;
    const other = kind === 'antes' ? n + 1 : n - 1;
    const { options, answer } = numberChoices(rng, ans, {
      min: 1,
      max: 10,
      extra: other >= 1 && other <= 10 ? [{ value: other, error: 'ei-a-antes-depois' }] : [],
    });
    return {
      mold: 'choice',
      key: `escada:${kind}:${n}`,
      objective: 'mat-ei-sequencia-ate-10',
      prompt: kind === 'antes' ? `Que número vem antes do ${n}?` : `Que número vem depois do ${n}?`,
      visual: {
        kind: 'row',
        items: kind === 'antes' ? [big('?'), big(String(n))] : [big(String(n)), big('?')],
      },
      hint:
        kind === 'antes'
          ? `Conte desde o 1 e pare no ${n}: quem veio logo antes?`
          : `Conte até o ${n} e diga o próximo.`,
      explain: kind === 'antes' ? `${ans} vem antes do ${n}.` : `${ans} vem depois do ${n}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Caixa de Formas

const BASIC: ShapeName[] = ['circle', 'square', 'triangle', 'rectangle'];
const SHAPE_NAME: Partial<Record<ShapeName, string>> = {
  circle: 'círculo',
  square: 'quadrado',
  triangle: 'triângulo',
  rectangle: 'retângulo',
  oval: 'oval',
};
const SHAPE_TIP: Partial<Record<ShapeName, string>> = {
  circle: 'redondo, sem pontas',
  square: '4 lados iguais e 4 pontas',
  triangle: '3 lados e 3 pontas',
  rectangle: '4 lados, dois compridos e dois curtos',
};
const COLORS = ['#e03131', '#1c7ed6', '#f59f00', '#2f9e44', '#ae3ec9', '#e8590c'];
const SHADOW = '#adb5bd';
/** Formas parecidas (para o nível dos distratores difíceis). */
const NEAR: Partial<Record<ShapeName, ShapeName>> = {
  circle: 'oval',
  square: 'rectangle',
  rectangle: 'square',
  triangle: 'diamond',
};
/** Coisas do dia a dia e a forma que lembram. */
const THINGS: { e: string; shape: ShapeName; name: string }[] = [
  { e: '⚽', shape: 'circle', name: 'a bola' },
  { e: '🍪', shape: 'circle', name: 'o biscoito' },
  { e: '🕐', shape: 'circle', name: 'o relógio' },
  { e: '🍩', shape: 'circle', name: 'a rosquinha' },
  { e: '🪙', shape: 'circle', name: 'a moeda' },
  { e: '🛞', shape: 'circle', name: 'a roda' },
  { e: '🍊', shape: 'circle', name: 'a laranja' },
  { e: '🎲', shape: 'square', name: 'o lado do dado' },
  { e: '🪟', shape: 'square', name: 'a janela' },
  { e: '🚪', shape: 'rectangle', name: 'a porta' },
  { e: '📱', shape: 'rectangle', name: 'o celular' },
  { e: '🧱', shape: 'rectangle', name: 'o tijolo' },
  { e: '📺', shape: 'rectangle', name: 'a televisão' },
  { e: '🍫', shape: 'rectangle', name: 'o chocolate' },
  { e: '💵', shape: 'rectangle', name: 'a nota de dinheiro' },
  { e: '🍕', shape: 'triangle', name: 'o pedaço de pizza' },
  { e: '📐', shape: 'triangle', name: 'o esquadro' },
  { e: '⛺', shape: 'triangle', name: 'a barraca' },
  { e: '⚠️', shape: 'triangle', name: 'a placa' },
  { e: '🍙', shape: 'triangle', name: 'o bolinho de arroz' },
];
const ROTATIONS: Partial<Record<ShapeName, number[]>> = {
  circle: [0],
  square: [45, 20],
  triangle: [180, 90, 30],
  rectangle: [90, 30],
};

export const caixaDeFormas: LearnGameDef = {
  id: 'caixa-de-formas',
  name: 'Caixa de Formas',
  howTo: 'Encaixe cada forma na sua sombra.',
  levels: 5,
  rounds: 6,
  scene: 'sala',
  generate(level, rng) {
    const colors = shuffle(rng, COLORS);
    const filled = (shape: ShapeName, i: number, error?: string): Option => ({
      visual: { kind: 'shape', shape, color: colors[i % colors.length], size: 'md' },
      error,
    });
    if (level === 5) {
      const t = pick(rng, THINGS);
      const others = BASIC.filter((s) => s !== t.shape);
      const { options, answer } = choices(
        rng,
        filled(t.shape, 0),
        shuffle(rng, others).map((s, i) =>
          filled(s, i + 1, NEAR[t.shape] === s ? 'ei-a-forma-parecida' : undefined),
        ),
        3,
      );
      return {
        mold: 'choice',
        key: `forma:coisa:${t.e}`,
        objective: 'mat-ei-formas-planas',
        prompt: 'Com que forma esta coisa parece?',
        visual: { kind: 'big', text: t.e },
        hint: 'Passe o dedo na beirada: tem pontas? Quantos lados?',
        explain: `${t.name[0].toUpperCase()}${t.name.slice(1)} parece um ${SHAPE_NAME[t.shape]}: ${SHAPE_TIP[t.shape]}.`,
        options,
        answer,
      };
    }
    const pool: ShapeName[] = level === 1 ? ['circle', 'square', 'triangle'] : BASIC;
    const target = pick(rng, pool);
    const rotate = level === 3 ? pick(rng, ROTATIONS[target] ?? [0]) : 0;
    let wrong: Option[];
    if (level === 4) {
      const near = NEAR[target]!;
      const far = pick(
        rng,
        BASIC.filter((s) => s !== target && s !== near),
      );
      wrong = [filled(near, 1, 'ei-a-forma-parecida'), filled(far, 2)];
    } else {
      wrong = shuffle(
        rng,
        pool.filter((s) => s !== target),
      ).map((s, i) => filled(s, i + 1));
    }
    const right = filled(target, 0);
    const { options, answer } = choices(rng, right, wrong, level === 1 ? 2 : 3);
    const others = options.filter((o) => o !== right).map((o) => (o.visual as { shape: string }).shape);
    return {
      mold: 'choice',
      key: `forma:${level}:${target}:${rotate}:${others.sort().join('-')}`,
      objective: 'mat-ei-formas-planas',
      prompt: level === 3 ? 'Qual forma encaixa? A sombra está virada.' : 'Qual forma encaixa na sombra?',
      visual: { kind: 'shape', shape: target, color: SHADOW, size: 'lg', outline: true, rotate },
      hint:
        level === 3
          ? 'Gire a forma na cabeça. Conte as pontas da sombra.'
          : 'Conte as pontas da sombra. O círculo não tem nenhuma.',
      explain: `É o ${SHAPE_NAME[target]}: ${SHAPE_TIP[target]}.${level === 3 && rotate ? ' Virado, continua sendo o mesmo.' : ''}`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Grande e Pequeno

const SIZE_EMOJI = [
  '🐘',
  '🐻',
  '🍎',
  '⭐',
  '🎈',
  '🐟',
  '🌻',
  '🚗',
  '🐢',
  '🏠',
  '🌳',
  '🐱',
  '🍩',
  '⚽',
  '🐞',
  '🧸',
];
const SIZES = [1.4, 2.4, 3.4, 4.4];
const one = (e: string, s: number): Visual => ({ kind: 'scene', items: [{ e, x: 50, y: 52, s }] });
const tower = (k: number, block: string): Visual => ({
  kind: 'scene',
  items: Array.from({ length: k }, (_, i) => ({ e: block, x: 50, y: 86 - i * 17, s: 1.2 })),
});
const train = (k: number): Visual => ({
  kind: 'scene',
  items: Array.from({ length: k }, (_, i) => ({ e: '🚃', x: 18 + i * 13, y: 55, s: 1.1 })),
});
const BLOCKS = ['🟥', '🟦', '🟨', '🟩', '🟧', '🟪'];
const SHAPES_SIZE: ShapeName[] = ['circle', 'square', 'star', 'heart', 'triangle'];

export const grandeEPequeno: LearnGameDef = {
  id: 'grande-e-pequeno',
  name: 'Grande e Pequeno',
  howTo: 'Compare e ponha em ordem de tamanho.',
  levels: 5,
  rounds: 6,
  generate(level, rng) {
    if (level === 1) {
      const e = pick(rng, SIZE_EMOJI);
      const small = pick(rng, [SIZES[0], SIZES[1]]);
      const bigS = pick(rng, [SIZES[2], SIZES[3]]);
      const { options, answer } = choices(
        rng,
        { visual: one(e, bigS) },
        [{ visual: one(e, small), error: 'ei-a-maior-menor' }],
        2,
      );
      return {
        mold: 'choice',
        key: `tam:maior:${e}:${small}-${bigS}`,
        objective: 'mat-ei-tamanhos',
        prompt: 'Toque no MAIOR.',
        hint: 'O maior ocupa mais espaço no cartão.',
        explain: 'Este é o maior; o outro é o menor.',
        options,
        answer,
      };
    }
    if (level === 5) {
      const tall = rng() < 0.5;
      const ks = sample(rng, tall ? [1, 2, 3, 4] : [2, 3, 4, 5], 3).sort((x, y) => x - y);
      const block = pick(rng, BLOCKS);
      const make = (k: number) => (tall ? tower(k, block) : train(k));
      const top = ks[2];
      const { options, answer } = choices(
        rng,
        { visual: make(top) },
        [{ visual: make(ks[0]), error: 'ei-a-maior-menor' }, { visual: make(ks[1]) }],
        3,
      );
      return {
        mold: 'choice',
        key: tall ? `tam:alta:${block}:${ks.join('-')}` : `tam:comprido:${ks.join('-')}`,
        objective: 'mat-ei-tamanhos',
        prompt: tall ? 'Qual é a torre mais ALTA?' : 'Qual é o trem mais COMPRIDO?',
        hint: tall
          ? 'Olhe até onde cada torre chega lá em cima.'
          : 'Os trens começam juntos: veja qual vai mais longe.',
        explain: tall ? 'A mais alta é a que chega mais em cima.' : 'O mais comprido é o que vai mais longe.',
        options,
        answer,
      };
    }
    // níveis 2 a 4: ordenar
    const desc = level === 4 && rng() < 0.5;
    let pieces: Option[];
    let key: string;
    let what = 'do menor para o maior';
    if (level === 2) {
      const shape = pick(rng, SHAPES_SIZE);
      const color = pick(rng, COLORS);
      pieces = (['sm', 'md', 'lg'] as const).map((size) => ({
        visual: { kind: 'shape', shape, color, size },
      }));
      key = `tam:forma:${shape}:${COLORS.indexOf(color)}`;
    } else if (level === 3 || rng() < 0.5) {
      const e = pick(rng, SIZE_EMOJI);
      const sizes = level === 3 ? sample(rng, SIZES, 3).sort((x, y) => x - y) : SIZES;
      pieces = sizes.map((s) => ({ visual: one(e, s) }));
      key = `tam:${level}:${e}:${sizes.join('-')}`;
    } else {
      const block = pick(rng, BLOCKS);
      pieces = [1, 2, 3, 4].map((k) => ({ visual: tower(k, block) }));
      key = `tam:torres:${block}`;
      what = 'da mais baixa para a mais alta';
    }
    if (desc) {
      pieces = [...pieces].reverse();
      what = what === 'do menor para o maior' ? 'do maior para o menor' : 'da mais alta para a mais baixa';
    }
    // legenda sem leitura: o primeiro e o último lado a lado, com a seta
    const legend: Visual = {
      kind: 'row',
      items: [pieces[0].visual!, pieces[pieces.length - 1].visual!],
      sep: ['➜'],
    };
    return {
      mold: 'order',
      key: `${key}:${desc ? 'desc' : 'asc'}`,
      objective: 'mat-ei-tamanhos',
      prompt: `Ponha em ordem, ${what}.`,
      visual: legend,
      hint: desc
        ? 'Ache o maior primeiro e coloque no começo.'
        : 'Ache o menor primeiro e coloque no começo.',
      explain: `Em ordem, ${what}.`,
      pieces,
    };
  },
};

// ------------------------------------------------------------------ Cada Coisa no Seu Lugar

const BY_COLOR: Record<string, { icon: string; things: string[] }> = {
  vermelho: { icon: '🔴', things: ['🍎', '🍓', '🍒', '🚒', '🌹', '🐞', '🦀', '🍅'] },
  azul: { icon: '🔵', things: ['🫐', '🐳', '👖', '💧', '🧢', '🦋', '💙', '🧊'] },
  amarelo: { icon: '🟡', things: ['🍌', '🌻', '🌽', '🐥', '⭐', '🧀', '🚕', '💛'] },
  verde: { icon: '🟢', things: ['🥦', '🐸', '🥒', '🍀', '🌲', '🍏', '🥬', '🌵'] },
};
const COLOR_PAIRS: [string, string][] = [
  ['vermelho', 'azul'],
  ['amarelo', 'azul'],
  ['vermelho', 'verde'],
  ['amarelo', 'verde'],
  ['vermelho', 'amarelo'],
];
const TYPE_SETS: { bins: Option[]; things: string[][] }[] = [
  {
    bins: [
      { emoji: '🐾', text: 'bicho' },
      { emoji: '🍉', text: 'fruta' },
    ],
    things: [
      ['🐶', '🐱', '🐰', '🐸', '🐵', '🐷', '🐮', '🐔', '🦁', '🐯', '🐘', '🦒'],
      ['🍌', '🍇', '🍓', '🍍', '🥭', '🍐', '🍊', '🍒', '🥝', '🍑', '🥥', '🍎'],
    ],
  },
  {
    bins: [
      { emoji: '🧸', text: 'brinquedo' },
      { emoji: '👕', text: 'roupa' },
    ],
    things: [
      ['⚽', '🪀', '🪁', '🎲', '🪆', '🛴', '🎈', '🧩', '🏀', '🛹'],
      ['👖', '👗', '🧦', '🧢', '👟', '🩳', '🧥', '🧤', '👒', '🩱'],
    ],
  },
  {
    bins: [
      { emoji: '🛣️', text: 'anda no chão' },
      { emoji: '☁️', text: 'voa' },
    ],
    things: [
      ['🚗', '🚌', '🚲', '🛵', '🚜', '🚂', '🚑', '🚒', '🚕'],
      ['✈️', '🚁', '🪂', '🛩️', '🚀'],
    ],
  },
];
const TYPE_SETS_3: { bins: Option[]; things: string[][] }[] = [
  {
    bins: [
      { emoji: '☁️', text: 'voa' },
      { emoji: '🌊', text: 'nada' },
      { emoji: '🌳', text: 'anda' },
    ],
    things: [
      ['🐦', '🦋', '🐝', '🦉', '🦅', '🦜', '🕊️'],
      ['🐟', '🐠', '🐬', '🐙', '🦈', '🐳', '🐡'],
      ['🐶', '🐄', '🐘', '🦒', '🐴', '🐷', '🦁', '🐰'],
    ],
  },
  {
    bins: [
      { emoji: '🐾', text: 'bicho' },
      { emoji: '🌱', text: 'planta' },
      { emoji: '🧸', text: 'brinquedo' },
    ],
    things: [
      ['🐶', '🐱', '🐰', '🐸', '🐵', '🐷', '🐔', '🦁'],
      ['🌻', '🌵', '🌳', '🌴', '🌷', '🍀', '🌹', '🪴'],
      ['⚽', '🪀', '🪁', '🎲', '🪆', '🛴', '🧩', '🏀'],
    ],
  },
];
/** Mesmas coisas, dois jeitos de separar (cor ou tipo): [fruta cor A, fruta cor B, bicho cor A, bicho cor B]. */
const DOUBLE: { colors: [string, string]; things: string[][] }[] = [
  {
    colors: ['vermelho', 'amarelo'],
    things: [
      ['🍎', '🍓', '🍒'],
      ['🍌', '🍋'],
      ['🐞', '🦀', '🦞'],
      ['🐥', '🐤', '🐝'],
    ],
  },
  {
    colors: ['vermelho', 'verde'],
    things: [
      ['🍎', '🍓', '🍒'],
      ['🍏', '🍐', '🥝'],
      ['🐞', '🦀', '🦞'],
      ['🐸', '🐢', '🦎', '🐊'],
    ],
  },
];
const colorBin = (c: string): Option => ({ emoji: BY_COLOR[c].icon, text: c });

export const cadaCoisaNoSeuLugar: LearnGameDef = {
  id: 'cada-coisa-no-seu-lugar',
  name: 'Cada Coisa no Seu Lugar',
  howTo: 'Leve cada coisa para a caixa certa.',
  levels: 5,
  rounds: 5,
  scene: 'sala',
  generate(level, rng): Item {
    const base = { mold: 'sort' as const, objective: 'mat-ei-classificar' };
    if (level === 1) {
      const [c0, c1] = shuffle(rng, pick(rng, COLOR_PAIRS));
      const t0 = sample(rng, BY_COLOR[c0].things, 2);
      const t1 = sample(rng, BY_COLOR[c1].things, 2);
      const things = shuffle(rng, [
        ...t0.map((e) => ({ emoji: e, bin: 0 })),
        ...t1.map((e) => ({ emoji: e, bin: 1 })),
      ]);
      return {
        ...base,
        key: `separa:cor:${c0}-${c1}:${[...t0, ...t1].join('')}`,
        prompt: 'Separe pela cor.',
        hint: 'Olhe a cor de cada coisa e a bolinha de cada caixa.',
        explain: `De um lado o que é ${c0}, do outro o que é ${c1}.`,
        bins: [colorBin(c0), colorBin(c1)],
        things,
      };
    }
    if (level === 2) {
      const shapes = sample(rng, ['circle', 'square', 'triangle', 'rectangle'] as ShapeName[], 2);
      const sizes = ['sm', 'md', 'lg'] as const;
      const counts = [3, 2];
      const things: SortThing[] = [];
      shapes.forEach((shape, bin) => {
        const cs = sample(rng, COLORS, counts[bin]);
        cs.forEach((color, i) =>
          things.push({ visual: { kind: 'shape', shape, color, size: sizes[(i + bin) % 3] }, bin }),
        );
      });
      return {
        ...base,
        key: `separa:forma:${shapes.join('-')}:${things.map((t) => COLORS.indexOf((t.visual as { color: string }).color)).join('')}`,
        prompt: 'Separe pela forma.',
        hint: 'A cor não importa: conte as pontas de cada forma.',
        explain: `De um lado os ${SHAPE_NAME[shapes[0]]}s, do outro os ${SHAPE_NAME[shapes[1]]}s.`,
        bins: shapes.map((shape) => ({ visual: { kind: 'shape', shape, color: SHADOW, outline: true } })),
        things: shuffle(rng, things),
      };
    }
    if (level === 3 || level === 4) {
      const set = pick(rng, level === 3 ? TYPE_SETS : TYPE_SETS_3);
      const per = level === 3 ? 3 : 2;
      const picked = set.things.map((list) => sample(rng, list, per));
      const things = shuffle(
        rng,
        picked.flatMap((list, bin) => list.map((e) => ({ emoji: e, bin }))),
      );
      return {
        ...base,
        key: `separa:tipo:${set.bins.map((b) => b.emoji).join('')}:${picked.flat().join('')}`,
        prompt: `Separe: ${set.bins.map((b) => b.text).join(', ')}.`,
        say: `Separe: ${set.bins.map((b) => b.text).join(' ou ')}?`,
        hint: 'Pegue uma coisa de cada vez e pergunte: onde ela fica?',
        explain: set.bins.map((b, i) => `${b.text}: ${picked[i].join(' ')}`).join(' · '),
        bins: set.bins,
        things,
      };
    }
    // nível 5: as mesmas coisas, separadas por cor OU por tipo
    const d = pick(rng, DOUBLE);
    const byColor = rng() < 0.5;
    const counts = shuffle(rng, [2, 2, 1, 1]);
    const picked = d.things.map((list, i) => sample(rng, list, counts[i]));
    // índice: 0 fruta A, 1 fruta B, 2 bicho A, 3 bicho B
    const binOf = (i: number) => (byColor ? i % 2 : i < 2 ? 1 : 0);
    const things = shuffle(
      rng,
      picked.flatMap((list, i) => list.map((e) => ({ emoji: e, bin: binOf(i) }))),
    );
    const bins: Option[] = byColor
      ? d.colors.map(colorBin)
      : [
          { emoji: '🐾', text: 'bicho' },
          { emoji: '🍉', text: 'fruta' },
        ];
    return {
      ...base,
      key: `separa:duplo:${byColor ? 'cor' : 'tipo'}:${picked.flat().join('')}`,
      prompt: byColor ? 'Agora separe pela COR.' : 'Agora separe: bicho ou fruta?',
      hint: byColor
        ? 'Não importa se é bicho ou fruta: olhe só a cor.'
        : 'Não importa a cor: é bicho ou é fruta?',
      explain: byColor
        ? `Separando pela cor: ${d.colors.join(' e ')}. Também dava para separar em bicho e fruta!`
        : `Separando pelo tipo: bicho e fruta. Também dava para separar pela cor!`,
      bins,
      things,
    };
  },
};
type SortThing = Option & { bin: number };

export const EI_A_MAT: LearnGameDef[] = [
  lancheDoGuara,
  olhoRapido,
  escadinhaDosNumeros,
  caixaDeFormas,
  grandeEPequeno,
  cadaCoisaNoSeuLugar,
];
