// Geometria: Arquiteto (área e perímetro), Tesouro nas Coordenadas e Caça-Ângulos.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import { LETTERS, numOpts, textOpts } from './util';

// ------------------------------------------------------------------ Arquiteto

type Cell = [number, number];

function rectCells(w: number, h: number): Cell[] {
  const cells: Cell[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) cells.push([c, r]);
  return cells;
}

/** Figura feita de fileiras ([início, comprimento]) que se encostam: sempre inteira, sem buracos. */
function polyRows(rng: () => number): [number, number][] {
  for (;;) {
    const h = int(rng, 2, 4);
    const rows: [number, number][] = [];
    for (let i = 0; i < h; i++) {
      const prev = rows[i - 1];
      let start: number;
      let len: number;
      do {
        start = int(rng, 0, 3);
        len = int(rng, 1, 5);
      } while (prev && (start > prev[0] + prev[1] - 1 || start + len - 1 < prev[0]));
      rows.push([start, len]);
    }
    const min = Math.min(...rows.map((r) => r[0]));
    const norm = rows.map(([s, l]) => [s - min, l] as [number, number]);
    const width = Math.max(...norm.map(([s, l]) => s + l));
    const area = norm.reduce((s, r) => s + r[1], 0);
    const isRect = norm.every((r) => r[0] === norm[0][0] && r[1] === norm[0][1]);
    if (!isRect && width <= 6 && area >= 5) return norm;
  }
}

const rowsToCells = (rows: [number, number][]): Cell[] =>
  rows.flatMap(([s, l], r) => Array.from({ length: l }, (_, i) => [s + i, r] as Cell));

function measures(cells: Cell[]) {
  const set = new Set(cells.map(([c, r]) => `${c},${r}`));
  let perimeter = 0;
  let border = 0;
  for (const [c, r] of cells) {
    const n = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].filter(([dc, dr]) => set.has(`${c + dc},${r + dr}`)).length;
    perimeter += 4 - n;
    if (n < 4) border++;
  }
  const w = Math.max(...cells.map((x) => x[0])) + 1;
  const h = Math.max(...cells.map((x) => x[1])) + 1;
  return { area: cells.length, perimeter, border, box: w * h, w, h };
}

function plan(cells: Cell[], emoji = '🟩'): Visual {
  const { w, h } = measures(cells);
  return {
    kind: 'coords',
    cols: w + 2,
    rows: h + 2,
    marks: cells.map(([c, r]) => ({ c: c + 1, r: r + 1, text: emoji })),
  };
}

const SAME_AREA: [Cell, Cell][] = [
  [
    [1, 6],
    [2, 3],
  ],
  [
    [1, 8],
    [2, 4],
  ],
  [
    [2, 6],
    [3, 4],
  ],
  [
    [2, 8],
    [4, 4],
  ],
  [
    [3, 8],
    [4, 6],
  ],
  [
    [1, 4],
    [2, 2],
  ],
  [
    [1, 9],
    [3, 3],
  ],
];

export const arquiteto: LearnGameDef = {
  id: 'arquiteto',
  name: 'Arquiteto',
  howTo: 'Meça as plantas: quantos quadradinhos cabem dentro (área) e quanto mede a volta (perímetro).',
  levels: 5,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    if (level <= 2) {
      const w = int(rng, 2, 6);
      const h = int(rng, 2, 5);
      const cells = rectCells(w, h);
      const { area, perimeter } = measures(cells);
      if (level === 1)
        return {
          mold: 'choice',
          key: `arq:area:${w}x${h}`,
          objective: 'mat-f2-area-malha',
          prompt: 'Quantos quadradinhos cabem dentro da sala? (área)',
          visual: plan(cells),
          hint: 'Conte uma fileira e multiplique pelo número de fileiras.',
          explain: `${h} fileiras de ${w}: ${h} × ${w} = ${area} quadradinhos.`,
          ...numOpts(rng, area, [
            { value: perimeter, error: 'f2-mat-perimetro-area' },
            { value: w + h, error: 'f2-mat-somou-em-vez-de-multiplicar' },
          ]),
        };
      return {
        mold: 'choice',
        key: `arq:volta:${w}x${h}`,
        objective: 'mat-f2-perimetro',
        prompt: 'Quantos ladinhos de quadradinho tem a volta toda da sala? (perímetro)',
        visual: plan(cells),
        hint: 'Ande pela borda com o dedo, contando cada ladinho, até voltar ao começo.',
        explain: `${w} + ${h} + ${w} + ${h} = ${perimeter}.`,
        ...numOpts(rng, perimeter, [
          { value: area, error: 'f2-mat-perimetro-area' },
          { value: w + h, error: 'f2-mat-meio-perimetro' },
        ]),
      };
    }
    if (level <= 4) {
      const rows = polyRows(rng);
      const cells = rowsToCells(rows);
      const m = measures(cells);
      const id = rows.map(([s, l]) => `${s}.${l}`).join('-');
      if (level === 3)
        return {
          mold: 'choice',
          key: `arq:area:${id}`,
          objective: 'mat-f2-area-malha',
          prompt: 'Qual é a área da figura? (quantos quadradinhos)',
          visual: plan(cells, '🟫'),
          hint: 'Reparta a figura em retângulos, conte cada um e some.',
          explain: `${rows.map((r) => r[1]).join(' + ')} = ${m.area} quadradinhos.`,
          ...numOpts(
            rng,
            m.area,
            [
              { value: m.perimeter, error: 'f2-mat-perimetro-area' },
              { value: m.box, error: 'f2-mat-area-caixa' },
            ],
            { total: 4, min: 1 },
          ),
        };
      return {
        mold: 'choice',
        key: `arq:volta:${id}`,
        objective: 'mat-f2-perimetro',
        prompt: 'Qual é o perímetro da figura? (ladinhos da volta toda)',
        visual: plan(cells, '🟫'),
        hint: 'Comece num canto e ande pela borda contando os ladinhos. Cuidado com as quinas!',
        explain: `A volta toda tem ${m.perimeter} ladinhos.`,
        ...numOpts(
          rng,
          m.perimeter,
          [
            { value: m.area, error: 'f2-mat-perimetro-area' },
            { value: m.border, error: 'f2-mat-perimetro-casas' },
          ],
          { total: 4, min: 1 },
        ),
      };
    }
    if (rng() < 0.5) {
      const [a, b] = shuffle(rng, pick(rng, SAME_AREA));
      const ca = rectCells(a[1], a[0]);
      const cb = rectCells(b[1], b[0]);
      const pa = measures(ca).perimeter;
      const pb = measures(cb).perimeter;
      const askArea = rng() < 0.35;
      const labels = ['A da esquerda', 'A da direita', 'As duas iguais'];
      const right = askArea ? 2 : pa > pb ? 0 : 1;
      const tall = Math.max(a[0], b[0]);
      const tight = (cells: Cell[], cols: number, emoji: string): Visual => ({
        kind: 'coords',
        cols,
        rows: tall,
        marks: cells.map(([c, r]) => ({ c, r, text: emoji })),
      });
      const visual: Visual = { kind: 'row', items: [tight(ca, a[1], '🟩'), tight(cb, b[1], '🟦')] };
      return {
        mold: 'choice',
        key: `arq:compara:${askArea ? 'area' : 'volta'}:${a.join('x')}:${b.join('x')}`,
        objective: 'mat-f2-area-perimetro',
        prompt: askArea
          ? 'Qual figura tem mais quadradinhos (área)?'
          : 'Qual figura tem a volta maior (perímetro)?',
        visual,
        hint: askArea
          ? 'Conte os quadradinhos das duas.'
          : 'Conte a volta das duas. Mesma área não quer dizer mesma volta!',
        explain: `Área: ${a[0] * a[1]} e ${b[0] * b[1]}. Perímetro: ${pa} e ${pb}.`,
        options: labels.map((text, i) => (i === right ? { text } : { text, error: 'f2-mat-perimetro-area' })),
        answer: right,
      };
    }
    const w = int(rng, 3, 12);
    const h = int(rng, 2, 9);
    const fence = rng() < 0.5;
    const ans = fence ? 2 * (w + h) : w * h;
    const unit = fence ? ' m' : ' m²';
    return {
      mold: 'choice',
      key: `arq:horta:${fence ? 'cerca' : 'grama'}:${w}x${h}`,
      objective: 'mat-f2-area-perimetro',
      prompt: fence
        ? `Uma horta retangular mede ${w} m por ${h} m. Quantos metros de cerca para a volta toda?`
        : `Um jardim retangular mede ${w} m por ${h} m. Quantos metros quadrados de grama para cobrir tudo?`,
      visual: { kind: 'big', text: fence ? '🥬🚧' : '🌱🟩' },
      hint: fence
        ? 'A cerca vai na volta: some os quatro lados.'
        : 'A grama cobre o chão todo: multiplique os lados.',
      explain: fence ? `${w} + ${h} + ${w} + ${h} = ${ans} m de cerca.` : `${w} × ${h} = ${ans} m² de grama.`,
      ...textOpts(
        rng,
        `${ans}${unit}`,
        [
          { text: fence ? `${w * h} m²` : `${2 * (w + h)} m`, error: 'f2-mat-perimetro-area' },
          {
            text: `${w + h}${unit}`,
            error: fence ? 'f2-mat-meio-perimetro' : 'f2-mat-somou-em-vez-de-multiplicar',
          },
          { text: `${ans + 2}${unit}` },
        ],
        3,
      ),
    };
  },
};

// ------------------------------------------------------------------ Tesouro nas Coordenadas

const SEA = ['🌴', '🦜', '⚓', '🐢', '🦀', '🐙', '⛵', '🐚', '🏝️', '🐬', '🦈', '🗝️'];
const name = (c: number, r: number) => `${LETTERS[c]}${r + 1}`;

export const tesouroNasCoordenadas: LearnGameDef = {
  id: 'tesouro-nas-coordenadas',
  name: 'Tesouro nas Coordenadas',
  howTo: 'Ache o tesouro no mapa usando a letra da coluna e o número da linha.',
  levels: 4,
  rounds: 8,
  scene: 'mar',
  generate(level, rng) {
    if (level === 1) {
      const n = 5;
      const c = int(rng, 0, n - 1);
      const r = int(rng, 0, n - 1);
      const wrong: Option[] = [];
      if (c !== r) wrong.push({ text: name(r, c), error: 'f2-mat-coluna-linha' });
      for (const [dc, dr] of shuffle(rng, [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]))
        if (c + dc >= 0 && c + dc < n && r + dr >= 0 && r + dr < n)
          wrong.push({ text: name(c + dc, r + dr), error: 'vizinho' });
      return {
        mold: 'choice',
        key: `tes:onde:${name(c, r)}`,
        objective: 'mat-f2-coordenadas',
        prompt: 'Em que casa está o tesouro 💎?',
        visual: { kind: 'coords', cols: n, rows: n, marks: [{ c, r, text: '💎' }] },
        hint: 'Suba até a letra (coluna) e vá para o lado até o número (linha). Primeiro a letra, depois o número.',
        explain: `Coluna ${LETTERS[c]}, linha ${r + 1}: ${name(c, r)}.`,
        ...choices(rng, { text: name(c, r) }, wrong, 4),
      };
    }
    if (level === 2) {
      const n = 6;
      let c: number;
      let r: number;
      do {
        c = int(rng, 0, n - 1);
        r = int(rng, 0, n - 1);
      } while (c === r);
      const [eT, eS, eN, ...rest] = sample(rng, SEA, 5);
      const [dc, dr] = pick(
        rng,
        (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as Cell[]
        ).filter(([x, y]) => {
          const nc = c + x;
          const nr = r + y;
          return nc >= 0 && nc < n && nr >= 0 && nr < n && !(nc === r && nr === c);
        }),
      );
      const marks = [
        { c, r, text: eT },
        { c: r, r: c, text: eS },
        { c: c + dc, r: r + dr, text: eN },
      ];
      const taken = new Set(marks.map((m) => `${m.c},${m.r}`));
      for (const e of rest) {
        let mc: number;
        let mr: number;
        do {
          mc = int(rng, 0, n - 1);
          mr = int(rng, 0, n - 1);
        } while (taken.has(`${mc},${mr}`));
        taken.add(`${mc},${mr}`);
        marks.push({ c: mc, r: mr, text: e });
      }
      return {
        mold: 'choice',
        key: `tes:oque:${name(c, r)}:${marks.map((m) => m.text).join('')}`.slice(0, 80),
        objective: 'mat-f2-coordenadas',
        prompt: `O que está na casa ${name(c, r)}?`,
        visual: { kind: 'coords', cols: n, rows: n, marks },
        hint: `Ache a coluna ${LETTERS[c]} lá em cima e desça até a linha ${r + 1}.`,
        explain: `Na coluna ${LETTERS[c]}, linha ${r + 1}, está ${eT}.`,
        ...choices(
          rng,
          { emoji: eT },
          [{ emoji: eS, error: 'f2-mat-coluna-linha' }, { emoji: eN, error: 'vizinho' }, { emoji: rest[0] }],
          4,
        ),
      };
    }
    if (level === 3) {
      const cols = 5;
      const rows = 5;
      const k = int(rng, 3, 5);
      const cells = sample(
        rng,
        Array.from({ length: cols * rows }, (_, i) => i),
        k,
      ).sort((a, b) => a - b);
      const target = Array.from({ length: cols * rows }, (_, i) => (cells.includes(i) ? 0 : -1));
      return {
        mold: 'paint',
        key: `tes:pinta:${cells.join('.')}`,
        objective: 'mat-f2-coordenadas',
        prompt: 'Pinte as casas do mapa do tesouro.',
        hint: 'Para cada casa: primeiro a letra (coluna), depois o número (linha).',
        cols,
        rows,
        palette: ['#e8590c'],
        target,
        show: 'coords',
      };
    }
    // nível 4: andar na malha
    const n = 6;
    for (;;) {
      const c = int(rng, 0, n - 1);
      const r = int(rng, 0, n - 1);
      const dx = int(rng, 1, 4) * (rng() < 0.5 ? 1 : -1);
      const dy = int(rng, 1, 4) * (rng() < 0.5 ? 1 : -1);
      const inside = (x: number, y: number) => x >= 0 && x < n && y >= 0 && y < n;
      if (!inside(c + dx, r + dy) || Math.abs(dx) === Math.abs(dy)) continue;
      const wrong: Option[] = [];
      if (inside(c - dx, r + dy)) wrong.push({ text: name(c - dx, r + dy), error: 'direcao' });
      if (inside(c + dx, r - dy)) wrong.push({ text: name(c + dx, r - dy), error: 'direcao' });
      if (inside(c + dy, r + dx)) wrong.push({ text: name(c + dy, r + dx), error: 'f2-mat-coluna-linha' });
      const step = dx > 0 ? 1 : -1;
      if (inside(c + dx + step, r + dy)) wrong.push({ text: name(c + dx + step, r + dy), error: 'vizinho' });
      if (wrong.length < 2) continue;
      const lado = dx > 0 ? 'direita' : 'esquerda';
      const vert = dy > 0 ? 'para baixo' : 'para cima';
      const casas = (k: number) => `${Math.abs(k)} casa${Math.abs(k) > 1 ? 's' : ''}`;
      return {
        mold: 'choice',
        key: `tes:anda:${name(c, r)}:${dx}:${dy}`,
        objective: 'mat-f2-deslocamento-malha',
        prompt: `O barco ⛵ está em ${name(c, r)}. Anda ${casas(dx)} para a ${lado} e ${casas(dy)} ${vert}. Onde ele para?`,
        visual: { kind: 'coords', cols: n, rows: n, marks: [{ c, r, text: '⛵' }] },
        hint: 'Mova o dedo no mapa, uma casa de cada vez: primeiro para o lado, depois para cima ou para baixo.',
        explain: `${name(c, r)} → ${casas(dx)} para a ${lado} → ${casas(dy)} ${vert}: ${name(c + dx, r + dy)}.`,
        ...choices(rng, { text: name(c + dx, r + dy) }, shuffle(rng, wrong), 4),
      };
    }
  },
};

// ------------------------------------------------------------------ Caça-Ângulos

const ACUTE = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
const OBTUSE = [110, 115, 120, 125, 130, 135, 140, 145, 150, 155, 160];
const TYPES = ['agudo', 'reto', 'obtuso'] as const;
const degOf = (rng: () => number, t: number) =>
  t === 0 ? pick(rng, ACUTE) : t === 1 ? 90 : pick(rng, OBTUSE);

const ARROWS = ['⬆️', '➡️', '⬇️', '⬅️'];
const DIRS = ['para cima', 'para a direita', 'para baixo', 'para a esquerda'];
const TURNS = ['', 'um quarto de volta', 'meia volta', 'três quartos de volta', 'uma volta inteira'];
const TURN_OPTS = [
  '1/4 de volta (90°)',
  'Meia volta (180°)',
  '3/4 de volta (270°)',
  'Uma volta inteira (360°)',
];

export const cacaAngulos: LearnGameDef = {
  id: 'caca-angulos',
  name: 'Caça-Ângulos',
  howTo: 'Descubra se o ângulo é reto, agudo ou obtuso e ache para onde a seta aponta depois de girar.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const deg = rng() < 0.45 ? 90 : pick(rng, [...ACUTE, ...OBTUSE]);
      const right = deg === 90 ? 0 : 1;
      const labels = ['Sim, é reto', 'Não é reto'];
      return {
        mold: 'choice',
        key: `ang:reto:${deg}`,
        objective: 'mat-f2-angulos',
        prompt: 'Este ângulo é reto, como o canto de uma folha?',
        visual: { kind: 'angle', deg },
        hint: 'Pegue o canto de uma folha de papel e compare com o ângulo.',
        explain:
          deg === 90
            ? 'É reto: igual ao canto da folha (90°).'
            : `Não é reto: tem ${deg}°, e o reto tem 90°.`,
        options: labels.map((text, i) => (i === right ? { text } : { text, error: 'f2-mat-tipo-angulo' })),
        answer: right,
      };
    }
    if (level === 2) {
      const t = int(rng, 0, 2);
      const deg = degOf(rng, t);
      const labels = ['Agudo (mais fechado que o reto)', 'Reto', 'Obtuso (mais aberto que o reto)'];
      return {
        mold: 'choice',
        key: `ang:tipo:${deg}`,
        objective: 'mat-f2-angulos',
        prompt: 'Que tipo de ângulo é este?',
        visual: { kind: 'angle', deg },
        hint: 'Compare com o canto de uma folha: é mais fechado, igual ou mais aberto?',
        explain: `${deg}° é ${TYPES[t]}${t === 1 ? '' : t === 0 ? ': menor que 90°' : ': maior que 90°'}.`,
        options: labels.map((text, i) => (i === t ? { text } : { text, error: 'f2-mat-tipo-angulo' })),
        answer: t,
      };
    }
    if (level === 3) {
      const t = int(rng, 0, 2);
      const degs = [0, 1, 2].map((x) => degOf(rng, x));
      return {
        mold: 'choice',
        key: `ang:qual:${TYPES[t]}:${degs.join('.')}`,
        objective: 'mat-f2-angulos',
        prompt: `Qual destes é um ângulo ${TYPES[t]}?`,
        hint:
          t === 0
            ? 'Agudo é mais fechado que o canto da folha.'
            : t === 1
              ? 'Reto é igual ao canto da folha.'
              : 'Obtuso é mais aberto que o canto da folha.',
        explain: `O ângulo ${TYPES[t]} tem ${degs[t]}°.`,
        ...choices(
          rng,
          { visual: { kind: 'angle', deg: degs[t] } },
          degs
            .map((deg, i) => ({ i, deg }))
            .filter((x) => x.i !== t)
            .map((x) => ({ visual: { kind: 'angle', deg: x.deg }, error: 'f2-mat-tipo-angulo' }) as Option),
          3,
        ),
      };
    }
    if (level === 4) {
      const from = int(rng, 0, 3);
      const q = pick(rng, [1, 1, 2]);
      const cw = rng() < 0.5;
      const to = (from + (cw ? q : -q) + 4) % 4;
      const opp = (from + (cw ? -q : q) + 4) % 4;
      const options: Option[] = ARROWS.map((e, i) => {
        if (i === to) return { emoji: e };
        if (i === opp) return { emoji: e, error: 'direcao' };
        return { emoji: e, error: 'f2-mat-giro' };
      });
      return {
        mold: 'choice',
        key: `ang:giro:${from}:${cw ? '' : '-'}${q}`,
        objective: 'mat-f2-giros',
        prompt: `A seta aponta ${DIRS[from]}. Ela gira ${TURNS[q]} para a ${cw ? 'direita' : 'esquerda'}. Para onde aponta agora?`,
        visual: { kind: 'big', text: ARROWS[from] },
        hint: 'Um quarto de volta é como o ponteiro do relógio ir do 12 ao 3. Para a direita é o sentido do relógio.',
        explain: `${TURNS[q][0].toUpperCase()}${TURNS[q].slice(1)} para a ${cw ? 'direita' : 'esquerda'}: ${ARROWS[from]} → ${ARROWS[to]}.`,
        options,
        answer: to,
      };
    }
    // nível 5: giros do ponteiro e graus
    if (rng() < 0.6) {
      const from = pick(rng, [12, 3, 6, 9]);
      const q = int(rng, 1, 4);
      const to = ((from % 12) / 3 + q) % 4;
      const toNum = to === 0 ? 12 : to * 3;
      const opp = 4 - q;
      return {
        mold: 'choice',
        key: `ang:relogio:${from}:${q}`,
        objective: 'mat-f2-giros',
        prompt:
          q === 4
            ? `O ponteiro dos minutos saiu do ${from} e deu a volta até o ${from} de novo. Quanto girou?`
            : `O ponteiro dos minutos foi do ${from} até o ${toNum}. Quanto ele girou?`,
        visual: { kind: 'clock', h: 2, m: (toNum % 12) * 5 },
        hint: 'Do 12 ao 3 é um quarto de volta. Conte de 3 em 3 no sentido do relógio.',
        explain: `Do ${from} ao ${toNum} no sentido do relógio: ${TURNS[q]} (${q * 90}°).`,
        options: TURN_OPTS.map((text, i) => {
          const k = i + 1;
          if (k === q) return { text };
          return { text, error: k === opp && q !== 2 && q !== 4 ? 'direcao' : 'f2-mat-giro' };
        }),
        answer: q - 1,
      };
    }
    const q = int(rng, 1, 4);
    const degs = [90, 180, 270, 360];
    return {
      mold: 'choice',
      key: `ang:graus:${q}`,
      objective: 'mat-f2-giros',
      prompt: `Quantos graus tem ${TURNS[q]}?`,
      visual: q === 4 ? { kind: 'big', text: '🔄' } : { kind: 'angle', deg: q * 90 },
      hint: 'Uma volta inteira tem 360°. Meia volta é a metade; um quarto de volta é a quarta parte.',
      explain: `${TURNS[q][0].toUpperCase()}${TURNS[q].slice(1)} = ${q * 90}°.`,
      ...textOpts(
        rng,
        `${q * 90}°`,
        degs.filter((d) => d !== q * 90).map((d) => ({ text: `${d}°`, error: 'f2-mat-giro' })),
        4,
      ),
    };
  },
};
