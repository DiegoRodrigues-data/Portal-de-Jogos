// Jogos-modelo (um por molde principal) e o laboratório que mostra todos os moldes.
// Servem de exemplo para os outros grupos (ver docs/PEDAGOGIA.md).
import { choices, int, numberChoices, pick, sample, shuffle } from '../../gen';
import { bankGame } from '../../bank';
import { ROWS as CURIOSIDADES } from '../../banks/curiosidades-do-cerrado';
import type { Item, LearnGameDef, Option, RobotItem } from '../../types';

const COUNT_EMOJI = ['🫧', '🐞', '⭐', '🍎', '🐟', '🌸', '🦋', '🍓', '🐣', '🎈'];

export const contaBolhas: LearnGameDef = {
  id: 'conta-bolhas',
  name: 'Conta Bolhas',
  howTo: 'Conte as figuras e toque no número certo.',
  levels: 5,
  rounds: 6,
  generate(level, rng) {
    const max = [3, 5, 7, 10, 10][level - 1];
    const n = int(rng, level === 1 ? 1 : 2, max);
    const emoji = pick(rng, COUNT_EMOJI);
    const layout = level <= 2 ? 'row' : level === 5 ? pick(rng, ['scatter', 'dice'] as const) : 'scatter';
    const { options, answer } = numberChoices(rng, n, {
      min: 1,
      max: 12,
      total: level === 1 ? 2 : 3,
      extra: [
        { value: n + 1, error: 'contou-a-mais' },
        { value: n - 1, error: 'contou-a-menos' },
      ].filter((e) => e.value >= 1),
    });
    return {
      mold: 'choice',
      key: `contar:${n}`,
      objective: 'mat-contar-10',
      prompt: 'Quantas figuras tem aqui?',
      visual: {
        kind: 'emojis',
        emoji,
        count: n,
        layout: layout === 'dice' && n > 6 ? 'scatter' : layout,
        seed: n * 13 + level,
      },
      hint: 'Toque em cada figura com o dedo e conte em voz alta.',
      explain: `Contando uma por uma: são ${n}.`,
      options,
      answer,
    };
  },
};

export const tremDosNumeros: LearnGameDef = {
  id: 'trem-dos-numeros',
  name: 'Trem dos Números',
  howTo: 'Ponha os vagões em ordem, do menor para o maior.',
  levels: 5,
  rounds: 6,
  generate(level, rng) {
    const step = level >= 5 ? pick(rng, [5, 10]) : level === 4 ? 2 : 1;
    const size = [3, 4, 5, 5, 5][level - 1];
    const top = [10, 20, 20, 30, 100][level - 1];
    const start =
      int(rng, step === 1 ? 1 : 0, Math.max(1, Math.floor((top - step * (size - 1)) / step))) *
      (step === 1 ? 1 : step);
    const nums = Array.from({ length: size }, (_, i) => start + i * step);
    const pieces: Option[] = nums.map((n) => ({ text: String(n), emoji: '🚃' }));
    return {
      mold: 'order',
      key: `trem:${nums.join('-')}`,
      objective: 'mat-sequencia-20',
      prompt:
        step === 1 ? 'Do menor para o maior: monte o trem!' : `Contando de ${step} em ${step}: monte o trem!`,
      hint:
        step === 1 ? 'Qual é o menor número? Ele vai primeiro.' : `Some ${step} para achar o próximo vagão.`,
      explain: nums.join(', '),
      pieces,
    };
  },
};

export const amigosDo10: LearnGameDef = {
  id: 'amigos-do-10',
  name: 'Amigos do 10',
  howTo: 'Ligue cada número ao amigo que completa 10.',
  levels: 3,
  rounds: 5,
  generate(level, rng) {
    const n = level + 1;
    const lefts = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], n);
    const pairs: [Option, Option][] = lefts.map((a) => [
      level < 3 ? { visual: { kind: 'tenframe', filled: a } } : { text: String(a) },
      { text: String(10 - a) },
    ]);
    return {
      mold: 'match',
      key: `amigos10:${[...lefts].sort().join('-')}`,
      objective: 'mat-pares-10',
      prompt: 'Quanto falta para chegar a 10?',
      hint: 'Conte as casas vazias do quadro.',
      pairs,
    };
  },
};

const WORDS: { s: string[]; e: string }[][] = [
  [
    { s: ['BO', 'LA'], e: '⚽' },
    { s: ['CA', 'SA'], e: '🏠' },
    { s: ['GA', 'TO'], e: '🐱' },
    { s: ['PA', 'TO'], e: '🦆' },
    { s: ['SA', 'PO'], e: '🐸' },
    { s: ['VA', 'CA'], e: '🐄' },
    { s: ['BO', 'NÉ'], e: '🧢' },
    { s: ['LU', 'A'], e: '🌙' },
    { s: ['PE', 'RA'], e: '🍐' },
    { s: ['U', 'VA'], e: '🍇' },
    { s: ['DA', 'DO'], e: '🎲' },
    { s: ['BA', 'LA'], e: '🍬' },
    { s: ['MO', 'TO'], e: '🏍️' },
    { s: ['PI', 'PA'], e: '🪁' },
    { s: ['RA', 'TO'], e: '🐭' },
    { s: ['LO', 'BO'], e: '🐺' },
    { s: ['CA', 'MA'], e: '🛏️' },
    { s: ['FO', 'CA'], e: '🦭' },
  ],
  [
    { s: ['BO', 'NE', 'CA'], e: '🪆' },
    { s: ['MA', 'CA', 'CO'], e: '🐒' },
    { s: ['CA', 'VA', 'LO'], e: '🐴' },
    { s: ['BA', 'NA', 'NA'], e: '🍌' },
    { s: ['TO', 'MA', 'TE'], e: '🍅' },
    { s: ['SA', 'PA', 'TO'], e: '👞' },
    { s: ['GI', 'RA', 'FA'], e: '🦒' },
    { s: ['JA', 'NE', 'LA'], e: '🪟' },
    { s: ['PA', 'NE', 'LA'], e: '🍳' },
    { s: ['CA', 'MI', 'SA'], e: '👕' },
    { s: ['CO', 'RU', 'JA'], e: '🦉' },
    { s: ['PI', 'PO', 'CA'], e: '🍿' },
    { s: ['JA', 'CA', 'RÉ'], e: '🐊' },
    { s: ['MA', 'LE', 'TA'], e: '🎒' },
  ],
  [
    { s: ['TE', 'LE', 'FO', 'NE'], e: '☎️' },
    { s: ['BOR', 'BO', 'LE', 'TA'], e: '🦋' },
    { s: ['BI', 'CI', 'CLE', 'TA'], e: '🚲' },
    { s: ['TAR', 'TA', 'RU', 'GA'], e: '🐢' },
    { s: ['CHO', 'CO', 'LA', 'TE'], e: '🍫' },
    { s: ['CA', 'CHOR', 'RO'], e: '🐶' },
    { s: ['PRA', 'TO'], e: '🍽️' },
    { s: ['TREM'], e: '🚂' },
    { s: ['FLOR'], e: '🌸' },
    { s: ['ES', 'TRE', 'LA'], e: '⭐' },
    { s: ['CO', 'E', 'LHO'], e: '🐰' },
    { s: ['A', 'BE', 'LHA'], e: '🐝' },
  ],
];
const LOOKALIKE: Record<string, string[]> = {
  BA: ['PA', 'DA'],
  PA: ['BA'],
  DA: ['TA'],
  TA: ['DA'],
  CA: ['GA'],
  GA: ['CA'],
  FA: ['VA'],
  VA: ['FA'],
  MA: ['NA'],
  NA: ['MA'],
  LA: ['RA'],
  RA: ['LA'],
};

export const silabasMagicas: LearnGameDef = {
  id: 'silabas-magicas',
  name: 'Sílabas Mágicas',
  howTo: 'Junte as sílabas para escrever o nome da figura.',
  levels: 4,
  rounds: 6,
  generate(level, rng) {
    const list = WORDS[Math.min(2, level - 1)];
    const w = pick(rng, list);
    const extra = level === 1 ? 1 : level === 4 ? 3 : 2;
    const similar = w.s.flatMap((s) => LOOKALIKE[s] ?? []);
    const pool = [...similar, ...['BO', 'LI', 'NU', 'TE', 'FI', 'SO', 'RE', 'MU']].filter(
      (s) => !w.s.includes(s),
    );
    return {
      mold: 'build',
      key: `silabas:${w.s.join('')}`,
      objective: 'lin-silabas-formar',
      prompt: 'Que palavra é esta? Monte com as sílabas.',
      visual: { kind: 'big', text: w.e },
      hint: `Diga devagar: ${w.s.join(' - ')}.`,
      explain: w.s.join(' + ') + ' = ' + w.s.join(''),
      target: w.s,
      bank: [...w.s, ...shuffle(rng, [...new Set(pool)]).slice(0, extra)],
    };
  },
};

/** Grade com paredes aleatórias e alvo alcançável. */
function robotLevel(level: number, rng: () => number): RobotItem {
  const cols = level <= 2 ? 4 : 5;
  const rows = level === 1 ? 3 : level <= 2 ? 4 : 5;
  for (let t = 0; t < 50; t++) {
    const start: [number, number] = [0, int(rng, 0, rows - 1)];
    const goal: [number, number] = [cols - 1, int(rng, 0, rows - 1)];
    const nWalls = level === 1 ? 0 : level === 2 ? 2 : int(rng, 3, 6);
    const walls: [number, number][] = [];
    while (walls.length < nWalls) {
      const w: [number, number] = [int(rng, 1, cols - 2), int(rng, 0, rows - 1)];
      if (!walls.some((x) => x[0] === w[0] && x[1] === w[1])) walls.push(w);
    }
    // alcançável?
    const key = (p: [number, number]) => `${p[0]},${p[1]}`;
    const blocked = new Set(walls.map(key));
    const seen = new Set([key(start)]);
    const q = [start];
    while (q.length) {
      const [c, r] = q.shift()!;
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const n: [number, number] = [c + dc, r + dr];
        if (
          n[0] >= 0 &&
          n[1] >= 0 &&
          n[0] < cols &&
          n[1] < rows &&
          !blocked.has(key(n)) &&
          !seen.has(key(n))
        ) {
          seen.add(key(n));
          q.push(n);
        }
      }
    }
    if (!seen.has(key(goal))) continue;
    return {
      mold: 'robot',
      key: `robo:${level}:${start}:${goal}:${walls.map(key).join(';')}`,
      objective: 'log-sequencia-passos',
      prompt:
        level >= 4
          ? 'Use "frente" e os giros para levar o robô à estrela.'
          : 'Monte o caminho do robô até a estrela.',
      hint: 'Conte as casas até a estrela e desvie das pedras.',
      cols,
      rows,
      start,
      goal,
      walls,
      facing: 0,
      turns: level >= 4,
      loops: level >= 5,
      maxBlocks: level >= 5 ? 6 : undefined,
    };
  }
  return {
    mold: 'robot',
    key: 'robo:reta',
    objective: 'log-sequencia-passos',
    prompt: 'Leve o robô até a estrela.',
    cols: 4,
    rows: 3,
    start: [0, 1],
    goal: [3, 1],
    walls: [],
  };
}

export const roboGuara: LearnGameDef = {
  id: 'robo-guara',
  name: 'Robô Guará',
  howTo: 'Monte uma fila de setas e aperte Ir: o robô segue os passos até a estrela.',
  levels: 5,
  rounds: 5,
  generate: (level, rng) => robotLevel(level, rng),
};

const PATTERN_SETS = [
  ['#e03131', '#1c7ed6', '#f59f00', '#2f9e44'],
  ['circle:#e03131', 'square:#1c7ed6', 'triangle:#f59f00', 'star:#ae3ec9'],
  ['🍎', '🍌', '🍇', '🍓'],
  ['🐶', '🐱', '🐰', '🐸'],
];
const UNITS: Record<string, number[]> = {
  AB: [0, 1],
  AAB: [0, 0, 1],
  ABB: [0, 1, 1],
  ABC: [0, 1, 2],
  AABB: [0, 0, 1, 1],
  ABAC: [0, 1, 0, 2],
};

export const trenzinhoDePadroes: LearnGameDef = {
  id: 'trenzinho-de-padroes',
  name: 'Trenzinho de Padrões',
  howTo: 'Descubra o que vem a seguir na fila.',
  levels: 4,
  rounds: 6,
  generate(level, rng) {
    const kind = pick(
      rng,
      (level === 1
        ? ['AB']
        : level === 2
          ? ['AB', 'AAB', 'ABB']
          : level === 3
            ? ['ABC', 'AAB', 'AABB']
            : ['ABAC', 'AABB', 'ABC']) as string[],
    );
    const unit = UNITS[kind];
    const set = sample(rng, pick(rng, PATTERN_SETS), 3);
    const len = Math.max(6, unit.length * 2 + 1);
    const seq = Array.from({ length: len }, (_, i) => set[unit[i % unit.length]]);
    const missing = level >= 4 ? int(rng, 2, len - 1) : len - 1;
    const right = seq[missing];
    const toOpt = (t: string): Option =>
      t.startsWith('#')
        ? { color: t }
        : t.includes(':')
          ? { visual: { kind: 'pattern', items: [t] } }
          : { emoji: t };
    const wrong = set.filter((s) => s !== right).map((s) => ({ ...toOpt(s), error: 'padrao-incompleto' }));
    const { options, answer } = choices(rng, toOpt(right), wrong, 3);
    return {
      mold: 'choice',
      key: `padrao:${kind}:${set.map((t) => PATTERN_SETS.flat().indexOf(t)).join('.')}:${missing}`,
      objective: 'ate-padroes',
      prompt: 'O que vem no lugar do "?"',
      visual: { kind: 'pattern', items: seq, missing },
      hint: 'Diga a fila em voz alta e escute o que se repete.',
      options,
      answer,
    };
  },
};

const TRACES: { label: string; strokes: string[] }[][] = [
  [
    { label: '—', strokes: ['M15 50 L85 50'] },
    { label: '|', strokes: ['M50 15 L50 85'] },
    { label: '/', strokes: ['M20 85 L80 15'] },
  ],
  [
    { label: '○', strokes: ['M50 15 A35 35 0 1 0 50.1 15'] },
    { label: '〰', strokes: ['M10 50 Q25 25 40 50 T70 50 T100 50'] },
    { label: '⋀', strokes: ['M15 80 L35 25 L55 80 L75 25 L90 80'] },
  ],
  [
    { label: 'L', strokes: ['M30 15 L30 85', 'M30 85 L75 85'] },
    { label: 'T', strokes: ['M20 15 L80 15', 'M50 15 L50 85'] },
    { label: 'E', strokes: ['M30 15 L30 85', 'M30 15 L75 15', 'M30 50 L65 50', 'M30 85 L75 85'] },
    { label: 'H', strokes: ['M25 15 L25 85', 'M75 15 L75 85', 'M25 50 L75 50'] },
  ],
  [
    { label: 'O', strokes: ['M50 12 C15 12 15 88 50 88 C85 88 85 12 50 12'] },
    { label: 'C', strokes: ['M75 25 C60 8 20 12 20 50 C20 88 60 92 75 75'] },
    { label: 'U', strokes: ['M25 15 L25 60 C25 92 75 92 75 60 L75 15'] },
  ],
  [
    { label: '1', strokes: ['M35 30 L55 15 L55 85'] },
    { label: '2', strokes: ['M25 30 C30 5 75 10 70 35 C65 55 30 70 25 85 L78 85'] },
    { label: '7', strokes: ['M25 15 L75 15 L40 85'] },
  ],
];

export const tracadoMagico: LearnGameDef = {
  id: 'tracado-magico',
  name: 'Traçado Mágico',
  howTo: 'Comece na bolinha verde e siga o caminho com o dedo.',
  levels: 5,
  rounds: 5,
  generate(level, rng) {
    const t = pick(rng, TRACES[level - 1]);
    return {
      mold: 'trace',
      key: `traco:${t.label}`,
      objective: 'lin-tracado-letras',
      prompt: 'Siga o caminho começando na bolinha verde.',
      hint: 'Vá devagar, sem tirar o dedo.',
      strokes: t.strokes,
      label: t.label.length === 1 && /[A-Z0-9]/.test(t.label) ? t.label : undefined,
    };
  },
};

export const respiraComOGuara: LearnGameDef = {
  id: 'respira-com-o-guara',
  name: 'Respira com o Guará',
  howTo: 'Acompanhe o balão: puxe o ar quando ele crescer, solte quando ele murchar.',
  levels: 1,
  rounds: 1,
  generate: () => ({
    mold: 'breathe',
    key: 'respira:5',
    objective: 'emo-acalmar',
    prompt: 'Respire junto com o balão.',
    cycles: 5,
    inMs: 4000,
    outMs: 4500,
  }),
};

/** Laboratório (fora do catálogo, em /jogar/laboratorio): um nível por molde, para conferir na tela. */
export const laboratorio: LearnGameDef = {
  id: 'laboratorio',
  name: 'Laboratório dos moldes',
  howTo: 'Mostra cada molde e visual (para desenvolvimento).',
  levels: 13,
  rounds: 13,
  generate(level, rng, ctx): Item {
    const i = (ctx.used.size + level - 1) % 13;
    const base = { objective: 'mat-contar-10' };
    switch (i) {
      case 0:
        return { ...contaBolhas.generate(3, rng, ctx), key: 'lab:choice' };
      case 1:
        return { ...tremDosNumeros.generate(2, rng, ctx), key: 'lab:order' };
      case 2:
        return { ...amigosDo10.generate(2, rng, ctx), key: 'lab:match' };
      case 3:
        return { ...silabasMagicas.generate(2, rng, ctx), key: 'lab:build' };
      case 4:
        return {
          ...base,
          mold: 'type',
          key: 'lab:type',
          prompt: 'Quanto é 7 + 5?',
          visual: {
            kind: 'row',
            items: [
              { kind: 'clock', h: 3, m: 30 },
              { kind: 'fraction', num: 3, den: 4 },
              { kind: 'coins', cents: [100, 50, 25, 500] },
            ],
          },
          answer: '12',
          keyboard: 'numbers',
        };
      case 5:
        return {
          ...base,
          mold: 'sort',
          key: 'lab:sort',
          prompt: 'Separe: bicho ou fruta?',
          bins: [
            { emoji: '🐾', text: 'Bicho' },
            { emoji: '🍎', text: 'Fruta' },
          ],
          things: [
            { emoji: '🐶', bin: 0 },
            { emoji: '🍌', bin: 1 },
            { emoji: '🐸', bin: 0 },
            { emoji: '🍇', bin: 1 },
          ],
        };
      case 6:
        return { ...tracadoMagico.generate(3, rng, ctx), key: 'lab:trace' };
      case 7:
        return {
          ...base,
          mold: 'tap',
          key: 'lab:tap',
          prompt: 'Bata uma palma para cada pedaço: BO-NE-CA',
          visual: { kind: 'big', text: '🪆' },
          count: 3,
        };
      case 8:
        return { ...roboGuara.generate(3, rng, ctx), key: 'lab:robot' };
      case 9:
        return {
          ...base,
          mold: 'sudoku',
          key: 'lab:sudoku',
          prompt: 'Cada figura uma vez em cada linha e coluna.',
          size: 4,
          symbols: ['🐶', '🐱', '🐰', '🐸'],
          solution: [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0],
          givens: [0, null, 2, null, null, 3, null, 1, 1, null, 3, null, null, 2, null, 0],
        };
      case 10:
        return {
          ...base,
          mold: 'paint',
          key: 'lab:paint',
          prompt: 'Pinte igual ao modelo.',
          cols: 4,
          rows: 4,
          palette: ['#e03131', '#1c7ed6', '#f59f00'],
          target: [0, -1, -1, 0, -1, 1, 1, -1, -1, 1, 1, -1, 2, -1, -1, 2],
          show: 'model',
        };
      case 11:
        return {
          ...base,
          mold: 'choice',
          key: 'lab:visuais',
          prompt: 'Qual estado é este?',
          visual: {
            kind: 'row',
            items: [
              { kind: 'map', highlight: ['GO'] },
              { kind: 'numberline', min: 0, max: 10, point: 7, jumps: [{ from: 2, to: 7 }] },
              { kind: 'balance', left: '🍎🍎', right: '🍎', tilt: -1 },
            ],
          },
          options: [{ text: 'Goiás' }, { text: 'Bahia' }],
          answer: 0,
        };
      default:
        return {
          ...base,
          mold: 'freeze',
          key: 'lab:freeze',
          prompt: 'Toque enquanto a música toca!',
          durationMs: 9000,
          stops: 2,
        };
    }
  },
};

/** Exemplo de jogo escrito numa planilha (content/curiosidades-do-cerrado.csv → tools/planilha-itens.mjs). */
export const curiosidadesDoCerrado = bankGame(
  {
    id: 'curiosidades-do-cerrado',
    name: 'Curiosidades do Cerrado',
    howTo: 'Leia a pergunta e toque na resposta certa.',
    rounds: 8,
  },
  CURIOSIDADES,
);

export const BASE_DEFS: LearnGameDef[] = [
  curiosidadesDoCerrado,
  contaBolhas,
  tremDosNumeros,
  amigosDo10,
  silabasMagicas,
  roboGuara,
  trenzinhoDePadroes,
  tracadoMagico,
  respiraComOGuara,
];
