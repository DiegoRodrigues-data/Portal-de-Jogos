// Lógica e atenção (1º e 2º ano): Receita Certa, Tangram do Guará, Encontre a Diferença e
// Sudoku de Figuras.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option, ShapeName, SudokuItem, Visual } from '../../types';

type SceneItem = Extract<Visual, { kind: 'scene' }>['items'][number];

// ------------------------------------------------------------------ Receita Certa

type Step = { emoji: string; text: string };
const TASKS: { title: string; steps: Step[] }[] = [
  {
    title: 'Escovar os dentes',
    steps: [
      { emoji: '🪥', text: 'Pegar a escova' },
      { emoji: '🧴', text: 'Pôr a pasta' },
      { emoji: '😁', text: 'Escovar os dentes' },
      { emoji: '🚰', text: 'Enxaguar a boca' },
    ],
  },
  {
    title: 'Lavar as mãos',
    steps: [
      { emoji: '🚰', text: 'Molhar as mãos' },
      { emoji: '🧼', text: 'Passar sabão' },
      { emoji: '👐', text: 'Esfregar bem' },
      { emoji: '💦', text: 'Enxaguar' },
      { emoji: '🧻', text: 'Secar as mãos' },
    ],
  },
  {
    title: 'Plantar uma semente',
    steps: [
      { emoji: '🕳️', text: 'Cavar um buraco' },
      { emoji: '🌰', text: 'Pôr a semente' },
      { emoji: '🟫', text: 'Cobrir com terra' },
      { emoji: '💧', text: 'Regar' },
      { emoji: '🌱', text: 'Ver a planta nascer' },
    ],
  },
  {
    title: 'Fazer um sanduíche',
    steps: [
      { emoji: '🍞', text: 'Pegar o pão' },
      { emoji: '🧈', text: 'Passar manteiga' },
      { emoji: '🧀', text: 'Pôr o queijo' },
      { emoji: '🥪', text: 'Fechar o sanduíche' },
      { emoji: '😋', text: 'Comer' },
    ],
  },
  {
    title: 'Fazer suco de laranja',
    steps: [
      { emoji: '🍊', text: 'Lavar as laranjas' },
      { emoji: '🔪', text: 'Um adulto corta' },
      { emoji: '🍹', text: 'Espremer' },
      { emoji: '🥤', text: 'Pôr no copo' },
      { emoji: '😋', text: 'Beber' },
    ],
  },
  {
    title: 'Fazer um bolo',
    steps: [
      { emoji: '🥚', text: 'Quebrar os ovos' },
      { emoji: '🥣', text: 'Misturar a massa' },
      { emoji: '🔥', text: 'Assar com um adulto' },
      { emoji: '🎂', text: 'Enfeitar o bolo' },
      { emoji: '😋', text: 'Comer' },
    ],
  },
  {
    title: 'Atravessar a rua',
    steps: [
      { emoji: '🛑', text: 'Parar na calçada' },
      { emoji: '👀', text: 'Olhar para os dois lados' },
      { emoji: '🚶', text: 'Atravessar na faixa' },
    ],
  },
  {
    title: 'Encher o balão',
    steps: [
      { emoji: '🎈', text: 'Pegar o balão' },
      { emoji: '💨', text: 'Soprar' },
      { emoji: '🪢', text: 'Dar um nó' },
      { emoji: '🎉', text: 'Brincar' },
    ],
  },
  {
    title: 'Castelo de areia',
    steps: [
      { emoji: '🪣', text: 'Encher o balde de areia' },
      { emoji: '🔄', text: 'Virar o balde' },
      { emoji: '🏰', text: 'Tirar o balde devagar' },
      { emoji: '🐚', text: 'Enfeitar com conchas' },
    ],
  },
  {
    title: 'Pintar um quadro',
    steps: [
      { emoji: '📄', text: 'Pegar o papel' },
      { emoji: '🖌️', text: 'Molhar o pincel na tinta' },
      { emoji: '🎨', text: 'Pintar o desenho' },
      { emoji: '🚰', text: 'Lavar o pincel' },
      { emoji: '🖼️', text: 'Pendurar para secar' },
    ],
  },
  {
    title: 'Hora de dormir',
    steps: [
      { emoji: '👕', text: 'Vestir o pijama' },
      { emoji: '📖', text: 'Ouvir uma história' },
      { emoji: '💡', text: 'Apagar a luz' },
      { emoji: '😴', text: 'Dormir' },
    ],
  },
  {
    title: 'Mandar uma carta',
    steps: [
      { emoji: '✏️', text: 'Escrever a cartinha' },
      { emoji: '✉️', text: 'Pôr no envelope' },
      { emoji: '📮', text: 'Pôr no correio' },
      { emoji: '📬', text: 'A carta chega' },
    ],
  },
  {
    title: 'Fazer pipoca',
    steps: [
      { emoji: '🌽', text: 'Pôr o milho na panela' },
      { emoji: '🔥', text: 'Esquentar com um adulto' },
      { emoji: '🍿', text: 'Esperar estourar' },
      { emoji: '🥣', text: 'Pôr na tigela' },
      { emoji: '😋', text: 'Comer' },
    ],
  },
  {
    title: 'Calçar o tênis',
    steps: [
      { emoji: '🧦', text: 'Calçar a meia' },
      { emoji: '👟', text: 'Calçar o tênis' },
      { emoji: '🎀', text: 'Amarrar o cadarço' },
    ],
  },
  {
    title: 'Dar banho no cachorro',
    steps: [
      { emoji: '🚿', text: 'Molhar o cachorro' },
      { emoji: '🧴', text: 'Passar xampu' },
      { emoji: '💦', text: 'Enxaguar' },
      { emoji: '☀️', text: 'Secar no sol' },
    ],
  },
  {
    title: 'A árvore cresce',
    steps: [
      { emoji: '🌰', text: 'Semente' },
      { emoji: '🌱', text: 'Brotinho' },
      { emoji: '🌿', text: 'Planta' },
      { emoji: '🌳', text: 'Árvore' },
    ],
  },
  {
    title: 'O pintinho cresce',
    steps: [
      { emoji: '🥚', text: 'Ovo' },
      { emoji: '🐣', text: 'Pintinho nascendo' },
      { emoji: '🐥', text: 'Pintinho' },
      { emoji: '🐔', text: 'Galinha' },
    ],
  },
];

export const receitaCerta: LearnGameDef = {
  id: 'receita-certa',
  name: 'Receita Certa',
  howTo: 'Ponha os passos na ordem certa, do primeiro ao último.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng): Item {
    if (level <= 3) {
      const len = level + 2;
      const ti = pick(
        rng,
        TASKS.map((t, i) => (t.steps.length >= len ? i : -1)).filter((i) => i >= 0),
      );
      const task = TASKS[ti];
      const start = int(rng, 0, task.steps.length - len);
      const steps = task.steps.slice(start, start + len);
      return {
        mold: 'order',
        key: `receita:${ti}:${start}:${len}`,
        objective: 'log-f1-algoritmos',
        prompt: `${task.title}: ponha os passos em ordem.`,
        hint: 'O que precisa acontecer antes de tudo? Comece por ele.',
        explain: steps.map((s) => s.text).join(' → '),
        pieces: steps,
      };
    }
    const ti = int(rng, 0, TASKS.length - 1);
    const task = TASKS[ti];
    const miss = int(rng, 0, task.steps.length - 1);
    const shown = task.steps.filter((_, i) => i !== miss);
    const foreign = shuffle(
      rng,
      TASKS.filter((_, i) => i !== ti).flatMap((t) => t.steps),
    ).filter((s) => !task.steps.some((x) => x.emoji === s.emoji || x.text === s.text));
    const { options, answer } = choices(
      rng,
      task.steps[miss],
      [{ ...pick(rng, shown), error: 'f1-mat-passo-repetido' }, ...foreign],
      3,
    );
    const n = task.steps.length;
    const xs = Array.from({ length: n }, (_, i) => 10 + (80 * i) / Math.max(1, n - 1));
    return {
      mold: 'choice',
      key: `receita:falta:${ti}:${miss}`,
      objective: 'log-f1-algoritmos',
      prompt: `${task.title}: qual passo está faltando?`,
      visual: {
        kind: 'scene',
        items: task.steps.map((s, i) => ({ e: i === miss ? '❓' : s.emoji, x: xs[i], y: 50, s: 1.2 })),
      },
      hint: 'Diga os passos em voz alta, um por um. Onde a história pula?',
      explain: task.steps.map((s) => s.text).join(' → '),
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Tangram do Guará

const TG_COLORS = ['#e03131', '#1c7ed6', '#f59f00', '#2f9e44', '#ae3ec9', '#f76707'];
const SHAPE_CODE: Partial<Record<ShapeName, string>> = {
  triangle: 't',
  square: 'q',
  circle: 'c',
  rectangle: 'r',
  pentagon: 'p',
  hexagon: 'h',
  star: 'e',
  heart: 'o',
  diamond: 'l',
};
const SIMILAR: Partial<Record<ShapeName, ShapeName[]>> = {
  triangle: ['diamond', 'pentagon', 'heart'],
  square: ['rectangle', 'diamond', 'pentagon'],
  rectangle: ['square', 'diamond', 'oval'],
  pentagon: ['hexagon', 'star', 'triangle'],
  hexagon: ['pentagon', 'circle', 'square'],
  star: ['pentagon', 'heart', 'hexagon'],
  heart: ['circle', 'star', 'triangle'],
  diamond: ['square', 'rectangle', 'triangle'],
};
const FACTS: { name: string; shape: ShapeName; n: number; piece: ShapeName; wrong: [number, ShapeName][] }[] =
  [
    {
      name: 'losango',
      shape: 'diamond',
      n: 2,
      piece: 'triangle',
      wrong: [
        [2, 'square'],
        [2, 'circle'],
        [3, 'triangle'],
      ],
    },
    {
      name: 'hexágono',
      shape: 'hexagon',
      n: 6,
      piece: 'triangle',
      wrong: [
        [6, 'square'],
        [4, 'triangle'],
        [6, 'circle'],
      ],
    },
    {
      name: 'triângulo grande',
      shape: 'triangle',
      n: 4,
      piece: 'triangle',
      wrong: [
        [4, 'square'],
        [2, 'triangle'],
        [4, 'circle'],
      ],
    },
    {
      name: 'retângulo',
      shape: 'rectangle',
      n: 2,
      piece: 'square',
      wrong: [
        [2, 'triangle'],
        [2, 'circle'],
        [3, 'triangle'],
      ],
    },
    {
      name: 'quadrado grande',
      shape: 'square',
      n: 4,
      piece: 'square',
      wrong: [
        [4, 'triangle'],
        [2, 'square'],
        [4, 'circle'],
      ],
    },
  ];
const PIECE_NAME: Partial<Record<ShapeName, string>> = {
  triangle: 'triângulos',
  square: 'quadrados',
  circle: 'círculos',
};
const SIDES: { shape: ShapeName; sides: number }[] = [
  { shape: 'triangle', sides: 3 },
  { shape: 'square', sides: 4 },
  { shape: 'pentagon', sides: 5 },
  { shape: 'hexagon', sides: 6 },
];
const pieceSet = (n: number, shape: ShapeName, color: string): Visual => ({
  kind: 'row',
  items: [
    { kind: 'big', text: `${n} ×` },
    { kind: 'shape', shape, color, size: 'md' },
  ],
});

export const tangramDoGuara: LearnGameDef = {
  id: 'tangram-do-guara',
  name: 'Tangram do Guará',
  howTo: 'Gire as peças na cabeça e descubra como elas se juntam.',
  levels: 4,
  rounds: 6,
  scene: 'ceu',
  generate(level, rng): Item {
    if (level === 1) {
      const target = pick(rng, ['triangle', 'square'] as ShapeName[]);
      const count = int(rng, 1, 3);
      const others: ShapeName[] =
        target === 'triangle'
          ? ['circle', 'square', 'rectangle', 'pentagon', 'star', 'heart']
          : ['circle', 'triangle', 'rectangle', 'hexagon', 'star', 'heart'];
      const rots = target === 'triangle' ? [0, 180, 90, 30] : [0, 45, 20];
      const list: { shape: ShapeName; rotate: number }[] = shuffle(rng, [
        ...Array.from({ length: count }, () => ({ shape: target, rotate: pick(rng, rots) })),
        ...sample(rng, others, 5 - count).map((shape) => ({ shape, rotate: 0 })),
      ]);
      const turned = list.filter((x) => x.shape === target && x.rotate !== 0).length;
      const extras: { v: number; error?: string }[] = [];
      if (turned > 0 && turned < count) extras.push({ v: count - turned, error: 'f1-mat-figura-girada' });
      extras.push({ v: count + 1, error: 'contou-a-mais' });
      const wrong: Option[] = extras.map((e) => ({ text: String(e.v), error: e.error }));
      for (const d of [-1, 2, -2]) if (count + d >= 0) wrong.push({ text: String(count + d) });
      const { options, answer } = choices(rng, { text: String(count) }, wrong, 3);
      return {
        mold: 'choice',
        key: `tg:contar:${list.map((x) => `${SHAPE_CODE[x.shape]}${x.rotate}`).join('.')}`,
        objective: 'log-f1-compor-figuras',
        prompt: target === 'triangle' ? 'Quantos triângulos você vê?' : 'Quantos quadrados você vê?',
        visual: {
          kind: 'row',
          items: list.map((x) => ({
            kind: 'shape',
            shape: x.shape,
            rotate: x.rotate,
            color: pick(rng, TG_COLORS),
            size: 'sm',
          })),
        },
        hint:
          target === 'triangle'
            ? 'Triângulo tem 3 lados, mesmo de ponta-cabeça.'
            : 'Quadrado tem 4 lados iguais, mesmo girado.',
        explain: `${count === 1 ? 'Só 1' : `São ${count}`}.${turned ? ` Girado, o ${target === 'triangle' ? 'triângulo' : 'quadrado'} continua sendo ${target === 'triangle' ? 'triângulo' : 'quadrado'}.` : ''}`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const shape = pick(rng, Object.keys(SIMILAR) as ShapeName[]);
      const r1 = pick(rng, [0, 30, 90]);
      const r2 = pick(
        rng,
        [45, 120, 180, 210].filter((r) => r !== r1),
      );
      const color = pick(rng, TG_COLORS);
      const opt = (s: ShapeName, rotate: number): Option => ({
        visual: { kind: 'shape', shape: s, color, rotate },
      });
      const { options, answer } = choices(
        rng,
        opt(shape, r2),
        sample(rng, SIMILAR[shape] ?? [], 2).map((s) => opt(s, pick(rng, [0, 45, 90]))),
        3,
      );
      return {
        mold: 'choice',
        key: `tg:girar:${shape}:${r1}:${r2}`,
        objective: 'log-f1-compor-figuras',
        prompt: 'Qual peça é igual a esta, só que girada?',
        visual: { kind: 'shape', shape, color, rotate: r1 },
        hint: 'Conte os lados e as pontas: girar não muda a figura.',
        explain: 'Girada, a figura continua com os mesmos lados e pontas.',
        options,
        answer,
      };
    }
    if (level === 3) {
      const fi = int(rng, 0, FACTS.length - 1);
      const f = FACTS[fi];
      const color = pick(rng, TG_COLORS);
      const { options, answer } = choices(
        rng,
        { visual: pieceSet(f.n, f.piece, color) },
        shuffle(rng, f.wrong).map(([n, s]) => ({
          visual: pieceSet(n, s, color),
          error: s === f.piece && n < f.n ? 'contou-a-menos' : undefined,
        })),
        3,
      );
      return {
        mold: 'choice',
        key: `tg:montar:${f.shape}`,
        objective: 'log-f1-compor-figuras',
        prompt: `Com quais peças dá para montar este ${f.name}?`,
        visual: { kind: 'shape', shape: f.shape, color, size: 'lg' },
        hint: 'As peças têm de encaixar sem deixar buraco e sem sobrar pedaço. Bolinhas não encaixam!',
        explain: `${f.n} ${PIECE_NAME[f.piece]} juntos formam o ${f.name}.`,
        options,
        answer,
      };
    }
    const subset = sample(rng, SIDES, int(rng, 3, 4)).sort((a, b) => a.sides - b.sides);
    return {
      mold: 'order',
      key: `tg:lados:${subset.map((s) => s.sides).join('')}`,
      objective: 'log-f1-compor-figuras',
      prompt: 'Ponha em ordem: da figura com menos lados para a com mais lados.',
      hint: 'Conte os lados de cada figura com o dedo.',
      explain: subset.map((s) => `${s.sides} lados`).join(' → '),
      pieces: subset.map((s) => ({
        visual: {
          kind: 'shape',
          shape: s.shape,
          color: pick(rng, TG_COLORS),
          rotate: pick(rng, [0, 20, 90]),
        },
      })),
    };
  },
};

// ------------------------------------------------------------------ Encontre a Diferença

const DIFF_THEMES: string[][] = [
  ['🌸', '🌻', '🌷', '🦋', '🐝', '🐞', '🍄', '🌳', '🐌', '🐦'],
  ['🐟', '🐠', '🐙', '🦀', '🐚', '🐬', '🦑', '🐡', '🪸', '🐢'],
  ['🍎', '🍌', '🍇', '🍓', '🥕', '🧀', '🍞', '🥛', '🍪', '🍉'],
  ['⚽', '🧸', '🪀', '🪁', '🚗', '🎈', '🧩', '🎲', '🛹', '🎨'],
];
/** Bichos que olham para um lado (para o nível "virou"). */
const FACING = ['🐄', '🐖', '🐑', '🐓', '🐎', '🐕', '🐈', '🦆', '🐐', '🐇'];
const SLOTS: [number, number][] = [
  [10, 18],
  [25, 18],
  [40, 18],
  [10, 50],
  [25, 50],
  [40, 50],
  [10, 82],
  [25, 82],
  [40, 82],
];
type Placed = { slot: number; e: number; flip?: boolean };

export const encontreADiferenca: LearnGameDef = {
  id: 'encontre-a-diferenca',
  name: 'Encontre a Diferença',
  howTo: 'Compare a cena da esquerda com a da direita e descubra o que mudou.',
  levels: 5,
  rounds: 7,
  scene: 'cerrado',
  generate(level, rng): Item {
    const type =
      level === 1
        ? 'sumiu'
        : level === 2
          ? pick(rng, ['sumiu', 'apareceu'])
          : level === 3
            ? pick(rng, ['trocou', 'apareceu'])
            : level === 4
              ? pick(rng, ['mudou', 'trocou', 'sumiu'])
              : 'virou';
    const ti = level === 5 ? -1 : int(rng, 0, DIFF_THEMES.length - 1);
    const pool = ti < 0 ? FACING : DIFF_THEMES[ti];
    const k = [3, 4, 5, 6, 5][level - 1] + (level < 5 && rng() < 0.5 ? 1 : 0);
    const slots = sample(
      rng,
      SLOTS.map((_, i) => i),
      k,
    );
    const ems = sample(
      rng,
      pool.map((_, i) => i),
      Math.min(pool.length, k + 1),
    );
    const a: Placed[] = slots.map((slot, i) => ({ slot, e: ems[i], flip: ti < 0 && rng() < 0.5 }));
    const spare = ems[k] ?? -1;
    const free = SLOTS.map((_, i) => i).filter((i) => !slots.includes(i));
    const who = int(rng, 0, k - 1);
    let b: Placed[] = a.map((p) => ({ ...p }));
    let right: number;
    let chg = String(who);
    let prompt: string;
    let hint: string;
    if (type === 'sumiu') {
      b = a.filter((_, i) => i !== who);
      right = a[who].e;
      prompt = 'O que sumiu na cena da direita?';
      hint = 'Olhe uma figura da esquerda de cada vez e procure ela na direita.';
    } else if (type === 'apareceu') {
      const slot = pick(rng, free);
      b.push({ slot, e: spare });
      chg = `${slot}`;
      right = spare;
      prompt = 'O que apareceu na cena da direita?';
      hint = 'Olhe as figuras da direita, uma por uma: qual não estava na esquerda?';
    } else if (type === 'trocou') {
      b[who] = { ...b[who], e: spare };
      chg = `${who}>${spare}`;
      right = spare;
      prompt = 'Uma figura foi trocada. Qual é a figura nova?';
      hint = 'Compare lugar por lugar: em cima, no meio, embaixo.';
    } else if (type === 'mudou') {
      b[who] = { ...b[who], slot: pick(rng, free) };
      chg = `${who}>${b[who].slot}`;
      right = a[who].e;
      prompt = 'Qual figura mudou de lugar?';
      hint = 'Todas estão nas duas cenas. Qual não está no mesmo cantinho?';
    } else {
      b[who] = { ...b[who], flip: !b[who].flip };
      right = a[who].e;
      prompt = 'Qual bicho virou para o outro lado?';
      hint = 'Veja para onde cada bicho está olhando nas duas cenas.';
    }
    const draw = (list: Placed[], dx: number): SceneItem[] =>
      list.map((p) => {
        const it: SceneItem = { e: pool[p.e], x: SLOTS[p.slot][0] + dx, y: SLOTS[p.slot][1] };
        if (p.flip) it.flip = true;
        return it;
      });
    const divider: SceneItem[] = [10, 30, 50, 70, 90].map((y) => ({ e: '┃', x: 50, y, s: 0.8 }));
    const present = a.map((p) => p.e).filter((e) => e !== right);
    const wrong: Option[] = shuffle(rng, present).map((e) => ({ emoji: pool[e] }));
    if (type === 'trocou') wrong.unshift({ emoji: pool[a[who].e] });
    const { options, answer } = choices(rng, { emoji: pool[right] }, wrong, level >= 4 ? 4 : 3);
    const enc = (l: Placed[]) => l.map((p) => `${p.slot}${p.e}${p.flip ? 'v' : ''}`).join('.');
    return {
      mold: 'choice',
      key: `dif:${level}:${type}:${ti}:${enc(a)}:${chg}`,
      objective: 'ate-f1-diferencas',
      prompt,
      visual: { kind: 'scene', items: [...draw(a, 0), ...divider, ...draw(b, 50)] },
      hint,
      explain:
        type === 'sumiu'
          ? `O ${pool[right]} estava na esquerda e sumiu na direita.`
          : type === 'apareceu'
            ? `O ${pool[right]} não estava na esquerda.`
            : type === 'trocou'
              ? `O ${pool[a[who].e]} virou ${pool[right]}.`
              : type === 'mudou'
                ? `O ${pool[right]} mudou de cantinho.`
                : `O ${pool[right]} estava olhando para o outro lado.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Sudoku de Figuras

const BASE_SUDOKU = [
  [0, 1, 2, 3],
  [2, 3, 0, 1],
  [1, 0, 3, 2],
  [3, 2, 1, 0],
];
const SUDOKU_SETS = [
  ['🐶', '🐱', '🐰', '🐸'],
  ['🐵', '🐼', '🦁', '🐯'],
  ['🐝', '🐞', '🦋', '🐌'],
  ['🐟', '🐙', '🐢', '🦀'],
  ['🍎', '🍌', '🍇', '🍓'],
];

/** Uma solução 4×4 válida (linhas, colunas e quadrados 2×2) a partir da base, por permutações. */
function sudokuSolution(rng: () => number): number[] {
  const sym = shuffle(rng, [0, 1, 2, 3]);
  const rows = shuffle(rng, [0, 1]).flatMap((b) => shuffle(rng, [b * 2, b * 2 + 1]));
  const cols = shuffle(rng, [0, 1]).flatMap((s) => shuffle(rng, [s * 2, s * 2 + 1]));
  const transpose = rng() < 0.5;
  const out: number[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = transpose ? BASE_SUDOKU[rows[c]][cols[r]] : BASE_SUDOKU[rows[r]][cols[c]];
      out.push(sym[v]);
    }
  }
  return out;
}

/** Conta as soluções (até `limit`); `boxes` = também vale a regra do quadrado 2×2. */
export function countSudoku(grid: (number | null)[], boxes: boolean, limit = 2): number {
  const g = [...grid];
  const okAt = (i: number, v: number) => {
    const r = Math.floor(i / 4);
    const c = i % 4;
    for (let k = 0; k < 4; k++) {
      if (g[r * 4 + k] === v || g[k * 4 + c] === v) return false;
    }
    if (boxes) {
      const br = r - (r % 2);
      const bc = c - (c % 2);
      for (let dr = 0; dr < 2; dr++)
        for (let dc = 0; dc < 2; dc++) if (g[(br + dr) * 4 + bc + dc] === v) return false;
    }
    return true;
  };
  let found = 0;
  const solve = (): void => {
    if (found >= limit) return;
    const i = g.indexOf(null);
    if (i < 0) {
      found++;
      return;
    }
    for (let v = 0; v < 4; v++) {
      if (okAt(i, v)) {
        g[i] = v;
        solve();
        g[i] = null;
      }
    }
  };
  solve();
  return found;
}

export const sudokuDeFiguras: LearnGameDef = {
  id: 'sudoku-de-figuras',
  name: 'Sudoku de Figuras',
  howTo: 'Complete a grade: cada figura aparece uma vez em cada linha e em cada coluna.',
  levels: 4,
  rounds: 4,
  scene: 'sala',
  generate(level, rng): SudokuItem {
    const boxes = level >= 3;
    const want = [4, 6, 8, 10][level - 1];
    const set = int(rng, 0, SUDOKU_SETS.length - 1);
    const solution = sudokuSolution(rng);
    let best: (number | null)[] = [...solution];
    for (let t = 0; t < 4 && best.filter((x) => x === null).length < want; t++) {
      const givens: (number | null)[] = [...solution];
      let blanks = 0;
      for (const i of shuffle(
        rng,
        solution.map((_, k) => k),
      )) {
        if (blanks >= want) break;
        const keep = givens[i];
        givens[i] = null;
        if (countSudoku(givens, boxes) === 1) blanks++;
        else givens[i] = keep;
      }
      if (blanks > best.filter((x) => x === null).length) best = givens;
    }
    const mask = best.map((g) => (g === null ? '0' : '1')).join('');
    return {
      mold: 'sudoku',
      key: `sudoku:${level}:${set}:${solution.join('')}:${mask}`,
      objective: 'log-f1-sudoku',
      prompt: boxes
        ? 'Cada figura uma vez em cada linha, coluna e quadrado.'
        : 'Cada figura uma vez em cada linha e em cada coluna.',
      hint: 'Procure uma linha (ou coluna) onde só falta uma figura: qual ainda não apareceu?',
      size: 4,
      symbols: SUDOKU_SETS[set],
      givens: best,
      solution,
    };
  },
};

export const LOGICA_DEFS: LearnGameDef[] = [
  receitaCerta,
  tangramDoGuara,
  encontreADiferenca,
  sudokuDeFiguras,
];
