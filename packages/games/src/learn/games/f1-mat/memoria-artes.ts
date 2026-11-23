// Memória, atenção e artes (1º e 2º ano): Lista do Mercado, Troca-Regra, Compositor e
// Mosaico.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option, PaintItem, ShapeName, SortItem, Visual } from '../../types';

type SceneItem = Extract<Visual, { kind: 'scene' }>['items'][number];

// ------------------------------------------------------------------ Lista do Mercado

const GROCERIES = [
  '🍎',
  '🍌',
  '🍇',
  '🍓',
  '🍉',
  '🍍',
  '🥕',
  '🥦',
  '🍅',
  '🥚',
  '🥛',
  '🧀',
  '🍞',
  '🐟',
  '🌽',
  '🥔',
  '🧅',
  '🍋',
  '🍊',
  '🥥',
  '🥑',
  '🍪',
  '🧈',
  '🍚',
  '🫘',
  '🥭',
  '🍐',
  '🍒',
];
/** Figuras parecidas (para o nível mais difícil). */
const LOOKALIKE: Record<string, string[]> = {
  '🍎': ['🍏', '🍒'],
  '🍊': ['🍋', '🥭'],
  '🍋': ['🍊', '🍐'],
  '🍞': ['🥖', '🥐'],
  '🥛': ['🧃', '🥤'],
  '🍓': ['🍒', '🍅'],
  '🥔': ['🧅', '🥥'],
  '🍐': ['🍏', '🥑'],
  '🥕': ['🌽', '🌶️'],
  '🍇': ['🫐', '🍒'],
  '🧀': ['🧈', '🥚'],
  '🍉': ['🍈', '🥝'],
};
const IN_BIN: Option = { emoji: '🛒', text: 'Estava na lista' };
const OUT_BIN: Option = { emoji: '🚫', text: 'Não estava' };

/** A lista de compras desenhada num papel: uma coluna (ou duas, com 5 itens). */
function listScene(list: string[]): Visual {
  const two = list.length > 4;
  const items: SceneItem[] = [{ e: '📝', x: 14, y: 16, s: 1.1 }];
  list.forEach((e, i) => {
    const col = two ? Math.floor(i / 3) : 0;
    const row = two ? i % 3 : i;
    const rows = two ? 3 : list.length;
    items.push({ e, x: two ? 42 + col * 26 : 52, y: 14 + ((row + 0.5) * 76) / rows, s: 1.15 });
  });
  return { kind: 'scene', items };
}

export const listaDoMercado: LearnGameDef = {
  id: 'lista-do-mercado',
  name: 'Lista do Mercado',
  howTo: 'Olhe a lista, guarde na cabeça e depois diga o que estava nela.',
  levels: 5,
  rounds: 6,
  scene: 'cidade',
  generate(level, rng): Item {
    const size = [2, 3, 4, 4, 5][level - 1];
    const flashMs = [3000, 3500, 4000, 4500, 5000][level - 1];
    const list = sample(rng, GROCERIES, size);
    const rest = GROCERIES.filter((g) => !list.includes(g));
    const code = (l: string[]) => l.map((e) => GROCERIES.indexOf(e)).join('.');
    if (level === 1) {
      const right = pick(rng, list);
      const { options, answer } = choices(
        rng,
        { emoji: right },
        sample(rng, rest, 2).map((e) => ({ emoji: e })),
        3,
      );
      return {
        mold: 'choice',
        key: `lista:1:${code(list)}:${GROCERIES.indexOf(right)}`,
        objective: 'mem-f1-lista',
        prompt: 'Guarde a lista! Depois: qual destes estava nela?',
        visual: listScene(list),
        flashMs,
        hint: 'Enquanto olha a lista, diga os nomes baixinho.',
        explain: `A lista tinha: ${list.join(' ')}`,
        options,
        answer,
      };
    }
    if (level === 4) {
      return {
        mold: 'order',
        key: `lista:4:${code(list)}`,
        objective: 'mem-f1-lista',
        prompt: 'Guarde a lista! Depois ponha na mesma ordem.',
        visual: listScene(list),
        flashMs,
        hint: 'Diga a lista em voz alta, de cima para baixo, como uma musiquinha.',
        explain: `A ordem era: ${list.join(' ')}`,
        pieces: list.map((e) => ({ emoji: e })),
      };
    }
    const nOut = level === 2 ? 2 : 3;
    let outs: string[];
    if (level === 5) {
      const similar = shuffle(
        rng,
        list.flatMap((e) => LOOKALIKE[e] ?? []),
      ).filter((e) => !list.includes(e));
      outs = [...new Set(similar)].slice(0, 2);
      outs.push(...sample(rng, rest, nOut).filter((e) => !outs.includes(e)));
      outs = outs.slice(0, nOut);
    } else outs = sample(rng, rest, nOut);
    const things: SortItem['things'] = shuffle(rng, [
      ...list.map((e) => ({ emoji: e, bin: 0 })),
      ...outs.map((e) => ({ emoji: e, bin: 1 })),
    ]);
    return {
      mold: 'sort',
      key: `lista:${level}:${code(list)}:${outs.join('')}`,
      objective: 'mem-f1-lista',
      prompt: 'Guarde a lista! Depois separe: estava nela ou não?',
      visual: listScene(list),
      flashMs,
      hint:
        level === 5
          ? 'Cuidado com as figuras parecidas! Lembre bem a cor e o formato.'
          : 'Enquanto olha a lista, diga os nomes baixinho.',
      explain: `A lista tinha: ${list.join(' ')}`,
      bins: [IN_BIN, OUT_BIN],
      things,
    };
  },
};

// ------------------------------------------------------------------ Troca-Regra

const RULE_COLORS = [
  { c: '#e03131', e: '🔴', n: 'Vermelho' },
  { c: '#1c7ed6', e: '🔵', n: 'Azul' },
  { c: '#f59f00', e: '🟡', n: 'Amarelo' },
  { c: '#2f9e44', e: '🟢', n: 'Verde' },
];
const RULE_SHAPES: { s: ShapeName; n: string }[] = [
  { s: 'circle', n: 'Círculo' },
  { s: 'square', n: 'Quadrado' },
  { s: 'triangle', n: 'Triângulo' },
  { s: 'star', n: 'Estrela' },
];

export const trocaRegra: LearnGameDef = {
  id: 'troca-regra',
  name: 'Troca-Regra',
  howTo: 'Leia a regra e separe as peças: pela cor ou pela forma. Atenção, ela muda!',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng): SortItem {
    const rule: 'cor' | 'forma' = level === 1 ? 'cor' : level === 2 ? 'forma' : pick(rng, ['cor', 'forma']);
    const nBins = level >= 4 ? 3 : 2;
    const nThings = [4, 5, 6, 6, 8][level - 1];
    const colors = sample(
      rng,
      RULE_COLORS.map((_, i) => i),
      nBins,
    );
    const shapes = sample(
      rng,
      RULE_SHAPES.map((_, i) => i),
      nBins,
    );
    // cada caixa recebe pelo menos uma peça; a outra característica varia para confundir
    const binsOf = shuffle(rng, [
      ...Array.from({ length: nBins }, (_, i) => i),
      ...Array.from({ length: nThings - nBins }, () => int(rng, 0, nBins - 1)),
    ]);
    const things = binsOf.map((bin) => {
      const ci = rule === 'cor' ? colors[bin] : pick(rng, colors);
      const si = rule === 'forma' ? shapes[bin] : pick(rng, shapes);
      return {
        visual: { kind: 'shape', shape: RULE_SHAPES[si].s, color: RULE_COLORS[ci].c, size: 'md' } as Visual,
        bin,
        code: `${si}${ci}`,
      };
    });
    const bins: Option[] =
      rule === 'cor'
        ? colors.map((ci) => ({ emoji: RULE_COLORS[ci].e, text: RULE_COLORS[ci].n }))
        : shapes.map((si) => ({
            visual: { kind: 'shape', shape: RULE_SHAPES[si].s, color: '#ced4da', outline: true },
          }));
    const label = rule === 'cor' ? 'COR' : 'FORMA';
    return {
      mold: 'sort',
      key: `regra:${level}:${rule}:${(rule === 'cor' ? colors : shapes).join('')}:${things.map((t) => t.code).join('.')}`,
      objective: 'ate-f1-troca-regra',
      prompt: level <= 2 ? `Separe pela ${label}.` : `Atenção à regra: agora é pela ${label}!`,
      say: `Separe pela ${rule}.`,
      hint:
        rule === 'cor'
          ? 'Olhe só a cor. A forma não importa agora.'
          : 'Olhe só a forma. A cor não importa agora.',
      explain:
        rule === 'cor'
          ? 'A regra era a cor: peças da mesma cor juntas, qualquer que seja a forma.'
          : 'A regra era a forma: peças da mesma forma juntas, qualquer que seja a cor.',
      bins,
      things: things.map(({ visual, bin }) => ({ visual, bin })),
    };
  },
};

// ------------------------------------------------------------------ Compositor

const BEAT = 600;
const SYLLABLE: Record<number, string> = { 300: 'ti', 600: 'TÁ', 900: 'TÁ-a', 1200: 'TÁ-á' };
const HIGH = [
  { e: '🐦', n: 'passarinho' },
  { e: '🐣', n: 'pintinho' },
  { e: '🐭', n: 'ratinho' },
  { e: '🦟', n: 'mosquito' },
  { e: '🔔', n: 'sininho' },
  { e: '🪈', n: 'flauta' },
  { e: '🎻', n: 'violino' },
];
const LOW = [
  { e: '🦁', n: 'leão' },
  { e: '🐄', n: 'vaca' },
  { e: '⛈️', n: 'trovão' },
  { e: '🐻', n: 'urso' },
  { e: '🚢', n: 'apito do navio' },
  { e: '🥁', n: 'tambor grande' },
];
const NOTES = ['DÓ', 'RÉ', 'MI', 'FÁ', 'SOL', 'LÁ', 'SI'];

/** Intervalos entre as batidas (ms); "ti ti" vêm sempre em par. */
function gapsFor(level: number, rng: () => number): number[] {
  const notes =
    level === 1 ? int(rng, 3, 4) : level === 3 ? 4 : level === 5 ? int(rng, 4, 5) : int(rng, 5, 6);
  const pool =
    level === 1 ? [BEAT, BEAT, 2 * BEAT] : level === 6 ? [BEAT, 2 * BEAT, 1.5 * BEAT] : [BEAT, 2 * BEAT];
  const gaps: number[] = [];
  while (gaps.length < notes - 1) {
    if (level >= 3 && gaps.length < notes - 2 && rng() < 0.35) gaps.push(BEAT / 2, BEAT / 2);
    else gaps.push(pick(rng, pool));
  }
  return gaps.slice(0, notes - 1);
}

export const compositor: LearnGameDef = {
  id: 'compositor',
  name: 'Compositor',
  howTo: 'Escute o ritmo e repita no tambor. Descubra também os sons finos e grossos.',
  levels: 6,
  rounds: 6,
  scene: 'ceu',
  generate(level, rng): Item {
    if (level === 2) {
      const askHigh = rng() < 0.5;
      const right = pick(rng, askHigh ? HIGH : LOW);
      const others = sample(rng, askHigh ? LOW : HIGH, 2);
      const { options, answer } = choices(
        rng,
        { emoji: right.e, text: right.n },
        others.map((o) => ({ emoji: o.e, text: o.n, error: 'f1-mat-trocou-agudo-grave' })),
        3,
      );
      return {
        mold: 'choice',
        key: `som:${askHigh ? 'agudo' : 'grave'}:${right.e}:${others.map((o) => o.e).join('')}`,
        objective: 'art-f1-agudo-grave',
        prompt: askHigh ? 'Qual faz um som mais agudo (fino)?' : 'Qual faz um som mais grave (grosso)?',
        hint: askHigh
          ? 'Imite cada som com a sua voz. Qual sai fininho?'
          : 'Imite cada som com a sua voz. Qual sai grossão?',
        explain: `O som do ${right.n} é ${askHigh ? 'agudo, fininho' : 'grave, grosso'}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const len = int(rng, 4, 5);
      const start = int(rng, 0, NOTES.length - len);
      const up = rng() < 0.6;
      const notes = NOTES.slice(start, start + len);
      const ordered = up ? notes : [...notes].reverse();
      return {
        mold: 'order',
        key: `notas:${start}:${len}:${up ? 'sobe' : 'desce'}`,
        objective: 'art-f1-agudo-grave',
        prompt: up
          ? 'Suba a escada das notas: da mais grave para a mais aguda.'
          : 'Desça a escada das notas: da mais aguda para a mais grave.',
        hint: 'Cante DÓ, RÉ, MI, FÁ, SOL, LÁ, SI: cada nota sobe um degrau.',
        explain: ordered.join(' → '),
        pieces: ordered.map((t) => ({ emoji: '🎵', text: t })),
      };
    }
    const gaps = gapsFor(level, rng);
    const rhythm = gaps.reduce<number[]>((acc, g) => [...acc, acc[acc.length - 1] + g], [0]);
    const total = rhythm[rhythm.length - 1];
    const show = level <= 3;
    const words = [...gaps.map((g) => SYLLABLE[g]), 'TÁ'].join(' ');
    return {
      mold: 'tap',
      key: `ritmo:${show ? 'v' : 'o'}:${gaps.join('.')}`,
      objective: 'art-f1-ritmo',
      prompt: show ? 'Escute e repita no tambor, no mesmo ritmo!' : 'Agora só de ouvido: escute e repita!',
      say: 'Escute e repita no tambor.',
      ...(show
        ? {
            visual: {
              kind: 'scene',
              items: rhythm.map((t) => ({ e: '🥁', x: 10 + (80 * t) / total, y: 50, s: 0.9 })),
            } as Visual,
          }
        : {}),
      hint: 'Ouça de novo e diga junto: TÁ é uma batida longa, "ti ti" são duas rapidinhas.',
      explain: words,
      emoji: '🥁',
      rhythm,
    };
  },
};

// ------------------------------------------------------------------ Mosaico

const MOSAIC_COLORS = ['#e03131', '#1c7ed6', '#f59f00', '#2f9e44', '#ae3ec9', '#f76707'];
type Pattern = { name: string; at: (r: number, c: number, n: number, k: number) => number };
const PATTERNS: Record<string, Pattern> = {
  'listras-h': { name: 'listras deitadas', at: (r, _c, _n, k) => (r % 2 === 0 ? 0 : k > 1 ? 1 : -1) },
  'listras-v': { name: 'listras em pé', at: (_r, c, _n, k) => (c % 2 === 0 ? 0 : k > 1 ? 1 : -1) },
  xadrez: { name: 'xadrez', at: (r, c, _n, k) => ((r + c) % 2 === 0 ? 0 : k > 1 ? 1 : -1) },
  moldura: {
    name: 'moldura',
    at: (r, c, n, k) => (r === 0 || c === 0 || r === n - 1 || c === n - 1 ? 0 : k > 1 ? 1 : -1),
  },
  cruz: {
    name: 'cruz',
    at: (r, c, n, k) => (r === (n - 1) / 2 || c === (n - 1) / 2 ? 0 : k > 1 && (r + c) % 2 ? 1 : -1),
  },
  xis: {
    name: 'xis',
    at: (r, c, n, k) =>
      r === c || r + c === n - 1 ? 0 : k > 1 && (r === 0 || c === 0 || r === n - 1 || c === n - 1) ? 1 : -1,
  },
  escada: { name: 'escada', at: (r, c, _n, k) => (c <= r ? (k > 1 && c === r ? 1 : 0) : -1) },
  diagonal: {
    name: 'diagonais',
    at: (r, c, _n, k) => {
      const v = (r + c) % (k + 1);
      return v === k ? -1 : v;
    },
  },
  quadrantes: {
    name: 'quatro cantos',
    at: (r, c, n, k) => {
      const q = (r < n / 2 ? 0 : 2) + (c < n / 2 ? 0 : 1);
      if (q === 0 || q === 3) return 0;
      return k === 1 ? -1 : k === 2 || q === 1 ? 1 : 2;
    },
  },
  alvo: { name: 'alvo', at: (r, c, n, k) => Math.min(r, c, n - 1 - r, n - 1 - c) % Math.max(1, k) },
};
const LEVEL_PATTERNS = [
  ['cruz', 'xis', 'moldura', 'listras-h', 'listras-v', 'xadrez', 'escada'],
  ['listras-h', 'listras-v', 'xadrez', 'moldura', 'escada', 'quadrantes', 'alvo'],
  ['xadrez', 'moldura', 'diagonal', 'quadrantes', 'alvo', 'escada'],
  ['cruz', 'xis', 'moldura', 'diagonal', 'alvo', 'simetrico'],
  ['simetrico', 'simetrico', 'alvo', 'diagonal'],
];

export const mosaico: LearnGameDef = {
  id: 'mosaico',
  name: 'Mosaico',
  howTo: 'Escolha a cor e toque nos quadradinhos para copiar o mosaico do modelo.',
  levels: 5,
  rounds: 5,
  scene: 'sala',
  generate(level, rng): PaintItem {
    const n = [3, 4, 4, 5, 5][level - 1];
    const k = level === 1 ? int(rng, 1, 2) : [2, 2, 3, 3, 4][level - 1];
    const pal = sample(
      rng,
      MOSAIC_COLORS.map((_, i) => i),
      k,
    );
    let name = pick(rng, LEVEL_PATTERNS[level - 1]);
    let target: number[] = [];
    for (let t = 0; t < 10; t++) {
      if (name === 'simetrico') {
        const half = Math.ceil(n / 2);
        const left = Array.from({ length: n * half }, () => (rng() < 0.65 ? int(rng, 0, k - 1) : -1));
        target = Array.from({ length: n * n }, (_, i) => {
          const r = Math.floor(i / n);
          const c = i % n;
          return left[r * half + Math.min(c, n - 1 - c)];
        });
      } else {
        const p = PATTERNS[name];
        target = Array.from({ length: n * n }, (_, i) => {
          const v = p.at(Math.floor(i / n), i % n, n, k);
          return v < 0 ? -1 : v % k;
        });
      }
      if (target.some((v) => v >= 0) && target.some((v) => v < 0 || v > 0)) break;
      name = pick(rng, LEVEL_PATTERNS[level - 1]);
    }
    const label = name === 'simetrico' ? 'espelho' : PATTERNS[name].name;
    return {
      mold: 'paint',
      key: `mosaico:${n}:${pal.join('')}:${target.map((v) => (v < 0 ? '.' : v)).join('')}`,
      objective: 'art-f1-mosaico',
      prompt: 'Pinte igual ao modelo.',
      hint: 'Escolha uma cor e pinte todas as casas dela; depois troque de cor. Vá linha por linha.',
      explain: `Um mosaico de ${label}: veja o que se repete.`,
      cols: n,
      rows: n,
      palette: pal.map((i) => MOSAIC_COLORS[i]),
      target,
      show: 'model',
    };
  },
};

export const MEMORIA_ARTES_DEFS: LearnGameDef[] = [listaDoMercado, trocaRegra, compositor, mosaico];
