// Lógica e pensamento computacional (8–10 anos): Robô Guará 2, Código Secreto,
// Lógica dos Detetives e Pixel Arte.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { ChoiceItem, Item, LearnGameDef, Option, RobotItem, Visual } from '../../types';

// ------------------------------------------------------------------ Robô Guará 2

type P = [number, number];
/** 0 = direita, 1 = baixo, 2 = esquerda, 3 = cima (igual ao molde). */
const DV: P[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
type Grid = { cols: number; rows: number; walls: Set<string> };
const pk = (p: P) => `${p[0]},${p[1]}`;
const free = (g: Grid, p: P) =>
  p[0] >= 0 && p[1] >= 0 && p[0] < g.cols && p[1] < g.rows && !g.walls.has(pk(p));

/** Menor número de blocos (frente, vira à esquerda, vira à direita) do início ao alvo. */
export function minBlocks(g: Grid, start: P, facing: number, goal: P): number {
  const key = (p: P, f: number) => `${pk(p)},${f}`;
  const dist = new Map<string, number>([[key(start, facing), 0]]);
  const q: [P, number][] = [[start, facing]];
  while (q.length) {
    const [p, f] = q.shift()!;
    const d = dist.get(key(p, f))!;
    if (p[0] === goal[0] && p[1] === goal[1]) return d;
    const next: [P, number][] = [
      [p, (f + 1) % 4],
      [p, (f + 3) % 4],
    ];
    const n: P = [p[0] + DV[f][0], p[1] + DV[f][1]];
    if (free(g, n)) next.push([n, f]);
    for (const [np, nf] of next)
      if (!dist.has(key(np, nf))) {
        dist.set(key(np, nf), d + 1);
        q.push([np, nf]);
      }
  }
  return Infinity;
}

function randomWalls(rng: () => number, cols: number, rows: number, n: number, keep: P[]): P[] {
  const walls: P[] = [];
  for (let t = 0; walls.length < n && t < 100; t++) {
    const w: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
    if (keep.some((k) => k[0] === w[0] && k[1] === w[1]) || walls.some((x) => pk(x) === pk(w))) continue;
    walls.push(w);
  }
  return walls;
}

const ROBO_CFG: Record<
  number,
  {
    cols: number;
    rows: number;
    walls: [number, number];
    min: [number, number];
    slack: number;
    loops: boolean;
  }
> = {
  1: { cols: 4, rows: 3, walls: [0, 0], min: [3, 7], slack: -1, loops: false },
  2: { cols: 5, rows: 4, walls: [2, 3], min: [4, 10], slack: -1, loops: false },
  4: { cols: 5, rows: 4, walls: [1, 3], min: [5, 11], slack: 1, loops: true },
  6: { cols: 5, rows: 5, walls: [3, 5], min: [6, 12], slack: 0, loops: true },
};
const FACE_NAME = ['para a direita ➡️', 'para baixo ⬇️', 'para a esquerda ⬅️', 'para cima ⬆️'];

function roboItem(level: number, rng: () => number): RobotItem {
  const c = ROBO_CFG[level];
  for (let t = 0; t < 200; t++) {
    const start: P = [int(rng, 0, c.cols - 1), int(rng, 0, c.rows - 1)];
    const goal: P = [int(rng, 0, c.cols - 1), int(rng, 0, c.rows - 1)];
    if (pk(start) === pk(goal)) continue;
    const facing = int(rng, 0, 3) as 0 | 1 | 2 | 3;
    const walls = randomWalls(rng, c.cols, c.rows, int(rng, c.walls[0], c.walls[1]), [start, goal]);
    const m = minBlocks({ cols: c.cols, rows: c.rows, walls: new Set(walls.map(pk)) }, start, facing, goal);
    if (m < c.min[0] || m > c.min[1]) continue;
    const maxBlocks = c.slack >= 0 ? m + c.slack : undefined;
    return {
      mold: 'robot',
      key: `robo2:${level}:${pk(start)}:${facing}:${pk(goal)}:${walls.map(pk).join(';')}`,
      objective: 'log-f2-repeticao',
      prompt: maxBlocks
        ? `Leve o robô à ⭐ com no máximo ${maxBlocks} blocos.`
        : `O robô olha ${FACE_NAME[facing]}. Leve-o até a ⭐ com frente e giros.`,
      hint: maxBlocks
        ? 'Planeje antes: qual caminho usa menos giros? O 🔁×2 repete o bloco seguinte.'
        : 'Gire primeiro para o lado certo e depois ande para a frente.',
      cols: c.cols,
      rows: c.rows,
      start,
      goal,
      walls,
      facing,
      turns: true,
      loops: c.loops,
      maxBlocks,
    };
  }
  return {
    mold: 'robot',
    key: `robo2:${level}:reta`,
    objective: 'log-f2-repeticao',
    prompt: 'Leve o robô até a ⭐ com frente e giros.',
    hint: 'Ande para a frente até a estrela.',
    cols: 4,
    rows: 3,
    start: [0, 1],
    goal: [3, 1],
    walls: [],
    facing: 0,
    turns: true,
  };
}

type Cmd = 'R' | 'D' | 'L' | 'U' | 'F' | 'TL' | 'TR';
const ARROW: Record<string, string> = { R: '➡️', D: '⬇️', L: '⬅️', U: '⬆️' };
const WORD: Record<string, string> = { F: 'frente', TL: 'vira à esquerda', TR: 'vira à direita' };
const ABS_DIR: Record<string, number> = { R: 0, D: 1, L: 2, U: 3 };

/** Executa o programa como o molde: bateu = falhou; no fim precisa estar no alvo. */
function runs(g: Grid, start: P, facing: number, goal: P, prog: Cmd[]): boolean {
  let p = start;
  let f = facing;
  for (const c of prog) {
    if (c === 'TL' || c === 'TR') {
      f = (f + (c === 'TR' ? 1 : 3)) % 4;
      continue;
    }
    const d = c === 'F' ? DV[f] : DV[ABS_DIR[c]];
    const n: P = [p[0] + d[0], p[1] + d[1]];
    if (!free(g, n)) return false;
    p = n;
  }
  return p[0] === goal[0] && p[1] === goal[1];
}

/** Caminho mais curto aleatório (lista de direções 0..3). */
function randomPath(rng: () => number, g: Grid, start: P, goal: P): number[] | null {
  const dist = new Map<string, number>([[pk(goal), 0]]);
  const q: P[] = [goal];
  while (q.length) {
    const p = q.shift()!;
    for (const d of DV) {
      const n: P = [p[0] + d[0], p[1] + d[1]];
      if (free(g, n) && !dist.has(pk(n))) {
        dist.set(pk(n), dist.get(pk(p))! + 1);
        q.push(n);
      }
    }
  }
  if (!dist.has(pk(start))) return null;
  const out: number[] = [];
  let p = start;
  while (pk(p) !== pk(goal)) {
    const here = dist.get(pk(p))!;
    const opts = shuffle(rng, [0, 1, 2, 3]).filter((i) => {
      const n: P = [p[0] + DV[i][0], p[1] + DV[i][1]];
      return free(g, n) && dist.get(pk(n)) === here - 1;
    });
    const i = opts[0];
    out.push(i);
    p = [p[0] + DV[i][0], p[1] + DV[i][1]];
  }
  return out;
}

function toTurns(path: number[]): Cmd[] {
  const out: Cmd[] = [];
  let f = 0;
  for (const d of path) {
    const diff = (d - f + 4) % 4;
    if (diff === 1) out.push('TR');
    else if (diff === 3) out.push('TL');
    else if (diff === 2) out.push('TR', 'TR');
    out.push('F');
    f = d;
  }
  return out;
}

function bugItem(rng: () => number, withTurns: boolean): ChoiceItem {
  const cols = 5;
  const rows = 4;
  const alphabet: Cmd[] = withTurns ? ['F', 'TL', 'TR'] : ['R', 'D', 'L', 'U'];
  for (let t = 0; t < 300; t++) {
    const start: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
    const goal: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
    if (pk(start) === pk(goal)) continue;
    const walls = randomWalls(rng, cols, rows, int(rng, 1, 3), [start, goal]);
    const g: Grid = { cols, rows, walls: new Set(walls.map(pk)) };
    const path = randomPath(rng, g, start, goal);
    if (!path) continue;
    const right: Cmd[] = withTurns ? toTurns(path) : path.map((d) => (['R', 'D', 'L', 'U'] as Cmd[])[d]);
    if (right.length < 3 || right.length > 6) continue;
    const k = int(rng, 0, right.length - 1);
    const bad = pick(
      rng,
      alphabet.filter((c) => c !== right[k]),
    );
    const prog = right.map((c, i) => (i === k ? bad : c));
    if (runs(g, start, 0, goal, prog)) continue;
    // só o passo k conserta o programa (resposta única)
    let unique = true;
    for (let j = 0; j < prog.length && unique; j++) {
      if (j === k) continue;
      for (const c of alphabet)
        if (
          c !== prog[j] &&
          runs(
            g,
            start,
            0,
            goal,
            prog.map((x, i) => (i === j ? c : x)),
          )
        )
          unique = false;
    }
    if (!unique) continue;
    const label = (c: Cmd, i: number) => `${i + 1}º ${withTurns ? WORD[c] : ARROW[c]}`;
    const options: Option[] = prog.map((c, i) => ({
      text: label(c, i),
      error: i === k ? undefined : 'f2-mundo-bug-errado',
    }));
    const marks = [
      { c: start[0], r: start[1], text: '🤖' },
      { c: goal[0], r: goal[1], text: '⭐' },
      ...walls.map((w) => ({ c: w[0], r: w[1], text: '🪨' })),
    ];
    return {
      mold: 'choice',
      key: `robo2:bug:${withTurns ? 'g' : 's'}:${pk(start)}:${pk(goal)}:${prog.join('')}:${walls.map(pk).join(';')}`,
      objective: 'log-f2-depurar',
      prompt: withTurns
        ? 'O 🤖 começa olhando para a direita ➡️. Qual passo está errado?'
        : 'Este programa devia levar o 🤖 à ⭐. Qual passo está errado?',
      visual: { kind: 'coords', cols, rows, marks },
      hint: 'Siga o programa com o dedo, um passo de cada vez, e pare onde o robô sai do caminho.',
      explain: `O passo ${k + 1} devia ser "${withTurns ? WORD[right[k]] : ARROW[right[k]]}".`,
      options,
      answer: k,
    };
  }
  return {
    mold: 'choice',
    key: 'robo2:bug:fixo',
    objective: 'log-f2-depurar',
    prompt: 'Este programa devia levar o 🤖 à ⭐. Qual passo está errado?',
    visual: {
      kind: 'coords',
      cols: 4,
      rows: 3,
      marks: [
        { c: 0, r: 0, text: '🤖' },
        { c: 3, r: 0, text: '⭐' },
      ],
    },
    hint: 'A estrela está na mesma linha do robô.',
    explain: 'O passo 2 devia ser ➡️.',
    options: [
      { text: '1º ➡️', error: 'f2-mundo-bug-errado' },
      { text: '2º ⬇️' },
      { text: '3º ➡️', error: 'f2-mundo-bug-errado' },
    ],
    answer: 1,
  };
}

export const roboGuara2: LearnGameDef = {
  id: 'robo-guara-2',
  name: 'Robô Guará 2',
  howTo: 'Programe o robô com frente, giros e repetições, e ache o erro dos programas.',
  levels: 6,
  rounds: 6,
  timed: true,
  scene: 'sala',
  generate(level, rng): Item {
    if (level === 3) return bugItem(rng, false);
    if (level === 5) return bugItem(rng, true);
    return roboItem(level, rng);
  },
};

// ------------------------------------------------------------------ Código Secreto

const PALAVRAS = [
  'CASA',
  'GATO',
  'BOLA',
  'LOBO',
  'SAPO',
  'PATO',
  'MAPA',
  'FOGO',
  'SOL',
  'MAR',
  'RIO',
  'LUA',
  'PIPA',
  'BOLO',
  'DOCE',
  'TATU',
  'CAJU',
  'ARARA',
  'PEIXE',
  'AMIGO',
  'LIVRO',
  'CHAVE',
  'PORTA',
  'FLOR',
  'NUVEM',
  'CHUVA',
  'PRAIA',
  'SAMBA',
  'FESTA',
  'MILHO',
  'PEQUI',
  'CAPIM',
  'VIOLA',
  'MACACO',
  'ESCOLA',
  'JANELA',
  'BRASIL',
  'PIRATA',
  'BURITI',
  'CERRADO',
  'ESTRELA',
  'PLANETA',
  'TESOURO',
  'FUTEBOL',
  'SERIEMA',
];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shiftWord = (w: string, n: number) =>
  [...w].map((ch) => ABC[(ABC.indexOf(ch) + n + 26 * 3) % 26]).join('');
const SYMBOLS = ['🍎', '🌙', '⭐', '🐟', '🌸', '🎈', '🍀', '🔔', '🐞', '🎲', '🍄', '⚽'];
const CT = 'f2-mundo-cifra-troca';
const CS = 'f2-mundo-cifra-sentido';

/** Troca duas letras diferentes de lugar (distrator "trocou a ordem"). */
function swapped(rng: () => number, w: string): string | null {
  const idx = [...w].map((_, i) => i);
  for (const i of shuffle(rng, idx.slice(0, -1)))
    if (w[i] !== w[i + 1]) {
      const a = [...w];
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      return a.join('');
    }
  return null;
}
const sameLen = (rng: () => number, w: string) =>
  pick(
    rng,
    PALAVRAS.filter((x) => x !== w && x.length === w.length),
  ) ?? 'GUARA';

export const codigoSecreto: LearnGameDef = {
  id: 'codigo-secreto',
  name: 'Código Secreto',
  howTo: 'Use a chave para decifrar e codificar mensagens secretas.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    const pool =
      level === 1
        ? PALAVRAS.filter((w) => new Set(w).size <= 4)
        : level <= 3
          ? PALAVRAS.filter((w) => w.length <= 5)
          : PALAVRAS;
    const fresh = pool.filter((w) => !ctx.used.has(`cod:${level}:${w}`));
    const w = pick(rng, fresh.length ? fresh : pool);
    const sw = swapped(rng, w);
    const base = { objective: 'log-f2-codificar', key: `cod:${level}:${w}` };
    if (level === 1) {
      const letters = [...new Set(w)];
      const sy = sample(rng, SYMBOLS, letters.length);
      const map = new Map(letters.map((l, i) => [l, sy[i]]));
      const wrong: Option[] = [{ text: sameLen(rng, w) }];
      if (sw) wrong.unshift({ text: sw, error: CT });
      const { options, answer } = choices(rng, { text: w }, wrong, 3);
      return {
        ...base,
        mold: 'choice',
        prompt: `Chave: ${letters.map((l) => `${map.get(l)}=${l}`).join('  ')}. Que palavra é?`,
        visual: { kind: 'big', text: [...w].map((l) => map.get(l)).join('') },
        hint: 'Troque um símbolo de cada vez, da esquerda para a direita.',
        explain: `${[...w].map((l) => map.get(l)).join('')} = ${w}`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const code = [...w].map((l) => ABC.indexOf(l) + 1).join('-');
      const wrong: Option[] = [{ text: shiftWord(w, -1), error: 'vizinho' }];
      if (sw) wrong.unshift({ text: sw, error: CT });
      wrong.push({ text: sameLen(rng, w) });
      const { options, answer } = choices(rng, { text: w }, wrong, 3);
      return {
        ...base,
        mold: 'choice',
        prompt: 'Chave: A=1, B=2, C=3... Que palavra é?',
        visual: { kind: 'big', text: code },
        hint: 'Conte no alfabeto: A é 1, B é 2... E é 5, J é 10, O é 15, T é 20.',
        explain: `${code} = ${w}`,
        options,
        answer,
      };
    }
    if (level === 3) {
      const coded = shiftWord(w, 1);
      const wrong: Option[] = [{ text: shiftWord(w, 2), error: CS }];
      if (sw) wrong.push({ text: sw, error: CT });
      const { options, answer } = choices(rng, { text: w }, wrong, 3);
      return {
        ...base,
        mold: 'choice',
        prompt: 'Cada letra virou a SEGUINTE do alfabeto (A→B). Decifre:',
        visual: { kind: 'big', text: coded },
        hint: 'Para decifrar, volte uma letra: B→A, C→B...',
        explain: `${coded} voltando uma letra = ${w}`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const coded = shiftWord(w, 1);
      const wrong: Option[] = [{ text: shiftWord(w, -1), error: CS }];
      const csw = swapped(rng, coded);
      if (csw) wrong.push({ text: csw, error: CT });
      const { options, answer } = choices(rng, { text: coded }, wrong, 3);
      return {
        ...base,
        mold: 'choice',
        prompt: `Codifique ${w}: cada letra vira a seguinte (A→B).`,
        visual: { kind: 'big', text: w },
        hint: 'Escreva a letra que vem DEPOIS de cada uma. Depois do Z vem o A.',
        explain: `${w} → ${coded}`,
        options,
        answer,
      };
    }
    const n = pick(rng, [2, 3]);
    const coded = shiftWord(w, n);
    return {
      ...base,
      key: `cod:5:${n}:${w}`,
      mold: 'type',
      prompt: `Cada letra andou ${n} para a frente (A→${ABC[n]}). Decifre e digite:`,
      visual: { kind: 'big', text: coded },
      hint: `Volte ${n} letras no alfabeto: ${coded[0]}→${shiftWord(coded[0], -1)}${n === 3 ? `→${shiftWord(coded[0], -2)}` : ''}→${w[0]}.`,
      explain: `${coded} voltando ${n} letras = ${w}`,
      answer: w,
      keyboard: 'letters',
    };
  },
};

// ------------------------------------------------------------------ Lógica dos Detetives

const BICHOS = [
  { e: '🐱', n: 'Gato' },
  { e: '🐶', n: 'Cachorro' },
  { e: '🐰', n: 'Coelho' },
  { e: '🐸', n: 'Sapo' },
  { e: '🦉', n: 'Coruja' },
  { e: '🐢', n: 'Tartaruga' },
  { e: '🐷', n: 'Porco' },
  { e: '🦊', n: 'Raposa' },
];
type Clue = { id: string; text: string; ok: (p: number[]) => boolean; neg: boolean };
const KEYCAP = ['1️⃣', '2️⃣', '3️⃣', '4️⃣'];

function permutations(n: number): number[][] {
  if (n === 1) return [[0]];
  const out: number[][] = [];
  for (const p of permutations(n - 1))
    for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}
const PERMS: Record<number, number[][]> = { 3: permutations(3), 4: permutations(4) };

/** Todas as pistas verdadeiras para a arrumação `sol` (sol[bicho] = casa). */
function allClues(sol: number[], who: { e: string }[], types: string[]): Clue[] {
  const n = sol.length;
  const out: Clue[] = [];
  for (let x = 0; x < n; x++) {
    const ex = who[x].e;
    if (types.includes('at')) {
      const h = sol[x];
      out.push({ id: `a${x}${h}`, text: `${ex} mora na casa ${h + 1}.`, ok: (p) => p[x] === h, neg: false });
    }
    if (types.includes('not'))
      for (let h = 0; h < n; h++)
        if (sol[x] !== h)
          out.push({
            id: `n${x}${h}`,
            text: `${ex} não mora na casa ${h + 1}.`,
            ok: (p) => p[x] !== h,
            neg: true,
          });
    if (types.includes('end')) {
      const end = sol[x] === 0 || sol[x] === n - 1;
      out.push(
        end
          ? {
              id: `e${x}`,
              text: `${ex} mora numa ponta.`,
              ok: (p) => p[x] === 0 || p[x] === n - 1,
              neg: false,
            }
          : {
              id: `m${x}`,
              text: `${ex} não mora nas pontas.`,
              ok: (p) => p[x] !== 0 && p[x] !== n - 1,
              neg: true,
            },
      );
    }
    for (let y = 0; y < n; y++) {
      if (y === x) continue;
      const ey = who[y].e;
      if (types.includes('next') && x < y) {
        const nb = Math.abs(sol[x] - sol[y]) === 1;
        out.push(
          nb
            ? {
                id: `v${x}${y}`,
                text: `${ex} mora ao lado de ${ey}.`,
                ok: (p) => Math.abs(p[x] - p[y]) === 1,
                neg: false,
              }
            : {
                id: `w${x}${y}`,
                text: `${ex} não mora ao lado de ${ey}.`,
                ok: (p) => Math.abs(p[x] - p[y]) !== 1,
                neg: true,
              },
        );
      }
      if (types.includes('left') && sol[x] < sol[y])
        out.push({
          id: `l${x}${y}`,
          text: `${ex} mora à esquerda de ${ey}.`,
          ok: (p) => p[x] < p[y],
          neg: false,
        });
    }
  }
  return out;
}

const DET_CFG: Record<number, { n: number; types: string[]; max: number; needNeg: boolean }> = {
  1: { n: 3, types: ['at', 'not'], max: 2, needNeg: false },
  2: { n: 3, types: ['at', 'not', 'end'], max: 3, needNeg: true },
  3: { n: 3, types: ['not', 'end', 'next', 'left'], max: 3, needNeg: false },
  4: { n: 4, types: ['at', 'not', 'end', 'next', 'left'], max: 4, needNeg: true },
};

function detetive(level: number, rng: () => number): ChoiceItem {
  const cfg = DET_CFG[level];
  const n = cfg.n;
  for (let t = 0; t < 200; t++) {
    const who = sample(rng, BICHOS, n);
    const sol = pick(rng, PERMS[n]);
    const askHouse = rng() < 0.5; // "quem mora na casa h?" ou "em que casa mora x?"
    const target = int(rng, 0, n - 1); // casa h ou bicho x
    const answerOf = (p: number[]) => (askHouse ? p.indexOf(target) : p[target]);
    const right = answerOf(sol);
    // não vale a pista que já entrega a resposta
    const cands = shuffle(
      rng,
      allClues(sol, who, cfg.types).filter((c) =>
        askHouse ? c.id !== `a${right}${target}` : !c.id.startsWith(`a${target}`),
      ),
    );
    const chosen: Clue[] = [];
    const fits = (cs: Clue[]) => PERMS[n].filter((p) => cs.every((c) => c.ok(p)));
    const solved = (cs: Clue[]) => new Set(fits(cs).map(answerOf)).size === 1;
    for (const c of cands) {
      if (solved(chosen)) break;
      const before = new Set(fits(chosen).map(answerOf)).size;
      if (new Set(fits([...chosen, c]).map(answerOf)).size < before) chosen.push(c);
    }
    if (!solved(chosen)) continue;
    // tira pistas que sobram
    for (let i = chosen.length - 1; i >= 0; i--) {
      const less = chosen.filter((_, j) => j !== i);
      if (less.length && solved(less)) chosen.splice(i, 1);
    }
    if (chosen.length < 2 || chosen.length > cfg.max) continue;
    if (cfg.needNeg && !chosen.some((c) => c.neg)) continue;
    const label = (v: number): Option =>
      askHouse ? { emoji: who[v].e, text: who[v].n } : { emoji: KEYCAP[v], text: `Casa ${v + 1}` };
    const almost = (v: number) =>
      chosen.some((_, i) => fits(chosen.filter((__, j) => j !== i)).some((p) => answerOf(p) === v));
    const wrong = Array.from({ length: n }, (_, v) => v)
      .filter((v) => v !== right)
      .map((v) => ({ ...label(v), error: almost(v) ? 'f2-mundo-pista-esquecida' : undefined }));
    const { options, answer } = choices(rng, label(right), wrong, n);
    const question = askHouse ? `Quem mora na casa ${target + 1}?` : `Em que casa mora ${who[target].e}?`;
    const scene: Visual = {
      kind: 'scene',
      sky: 'day',
      ground: true,
      items: [
        ...who.map((b, i) => ({ e: b.e, x: ((i + 1) * 100) / (n + 1), y: 16, s: 0.8 })),
        ...Array.from({ length: n }, (_, i) => ({ e: '🏠', x: ((i + 1) * 100) / (n + 1), y: 55, s: 1.5 })),
        ...Array.from({ length: n }, (_, i) => ({
          e: KEYCAP[i],
          x: ((i + 1) * 100) / (n + 1),
          y: 88,
          s: 0.7,
        })),
      ],
    };
    const full = sol.map((h, x) => [h, x]).sort((a, b) => a[0] - b[0]);
    return {
      mold: 'choice',
      key: `det:${n}:${who.map((b) => BICHOS.indexOf(b)).join('')}:${sol.join('')}:${chosen
        .map((c) => c.id)
        .sort()
        .join('.')}:${askHouse ? 'h' : 'x'}${target}`,
      objective: 'log-f2-pistas',
      prompt: `${chosen.map((c) => c.text).join(' ')} ${question}`,
      visual: scene,
      hint: 'Use uma pista de cada vez e vá riscando o que não pode ser.',
      explain: `Arrumação: ${full.map(([h, x]) => `casa ${h + 1} = ${who[x].e}`).join(', ')}.`,
      options,
      answer,
    };
  }
  return {
    mold: 'choice',
    key: 'det:fixo',
    objective: 'log-f2-pistas',
    prompt: '🐱 não mora na casa 1. 🐶 mora na casa 3. Quem mora na casa 2?',
    hint: 'Se o 🐶 está na 3, sobram as casas 1 e 2.',
    explain: 'Casa 1 = 🐰, casa 2 = 🐱, casa 3 = 🐶.',
    options: [
      { emoji: '🐱', text: 'Gato' },
      { emoji: '🐶', text: 'Cachorro' },
      { emoji: '🐰', text: 'Coelho', error: 'f2-mundo-pista-esquecida' },
    ],
    answer: 0,
  };
}

export const logicaDosDetetives: LearnGameDef = {
  id: 'logica-dos-detetives',
  name: 'Lógica dos Detetives',
  howTo: 'Junte as pistas e descubra quem mora em cada casa.',
  levels: 4,
  rounds: 8,
  timed: true,
  scene: 'cidade',
  generate: (level, rng) => detetive(level, rng),
};

// ------------------------------------------------------------------ Pixel Arte

/** Figuras em malha ('#' = pintar). */
const FIGS: Record<number, Record<string, string[]>> = {
  1: {
    diagonal: ['#..', '.#.', '..#'],
    cruz: ['.#.', '###', '.#.'],
    canto: ['##', '#.'],
    linha: ['####'],
    tê: ['###', '.#.', '.#.'],
    ele: ['#.', '#.', '##'],
    quadrado: ['##', '##'],
  },
  2: {
    seta: ['..#..', '.###.', '#.#.#', '..#..'],
    xis: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    mais: ['..#..', '..#..', '#####', '..#..', '..#..'],
    sorriso: ['#.#', '...', '#.#', '.#.'],
    u: ['#..#', '#..#', '#..#', '.##.'],
    escada: ['#...', '##..', '.##.', '..##'],
    moldura: ['###', '#.#', '###'],
  },
  3: {
    árvore: ['..#..', '.###.', '#####', '..#..', '..#..'],
    casinha: ['..#..', '.#.#.', '#...#', '#...#', '#####'],
    barco: ['..#..', '..##.', '..#..', '#####', '.###.'],
    'guarda-chuva': ['.###.', '#####', '..#..', '..#..', '.##..'],
    coração: ['.#.#.', '#####', '.###.', '..#..'],
    peixe: ['.##..#', '######', '.##..#'],
  },
  4: {
    foguete: ['..#..', '.###.', '.#.#.', '.###.', '#####', '#...#'],
    gato: ['#...#', '##.##', '#####', '#.#.#', '.###.'],
    flor: ['.#.#.', '#####', '.###.', '..#..', '.##..', '..#..'],
    robô: ['#####', '#.#.#', '#####', '.#.#.', '##.##'],
    estrela: ['..#..', '#####', '.###.', '.#.#.', '#...#'],
    tartaruga: ['..##..', '.####.', '######', '.#..#.'],
  },
};
const PIX_GRID: Record<number, number> = { 1: 4, 2: 5, 3: 6, 4: 7 };
const CORES: { hex: string; n: string }[] = [
  { hex: '#e03131', n: 'vermelho' },
  { hex: '#1c7ed6', n: 'azul' },
  { hex: '#2f9e44', n: 'verde' },
  { hex: '#f08c00', n: 'laranja' },
  { hex: '#7048e8', n: 'roxo' },
];

export const pixelArte: LearnGameDef = {
  id: 'pixel-arte',
  name: 'Pixel Arte',
  howTo: 'Pinte as casas das coordenadas (letra e número) e descubra o desenho.',
  levels: 4,
  rounds: 6,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    const size = PIX_GRID[level];
    const figs = FIGS[level];
    const names = Object.keys(figs);
    const fresh = names.filter((n) => ![...ctx.used].some((k) => k.startsWith(`pixel:${level}:${n}:`)));
    const name = pick(rng, fresh.length ? fresh : names);
    const fig = figs[name];
    const h = fig.length;
    const w = Math.max(...fig.map((r) => r.length));
    const dx = int(rng, 0, size - w);
    const dy = int(rng, 0, size - h);
    const target = Array.from({ length: size * size }, (_, i) => {
      const c = (i % size) - dx;
      const r = Math.floor(i / size) - dy;
      return r >= 0 && r < h && fig[r][c] === '#' ? 0 : -1;
    });
    const cor = pick(rng, CORES);
    return {
      mold: 'paint',
      key: `pixel:${level}:${name}:${dx}${dy}`,
      objective: 'log-f2-coordenadas',
      prompt: `Pinte de ${cor.n} as casas da lista. Que desenho aparece?`,
      hint: 'A letra é a coluna (de cima); o número é a linha (do lado). Ache o encontro das duas.',
      explain: `Apareceu: ${name}.`,
      cols: size,
      rows: size,
      palette: [cor.hex],
      target,
      show: 'coords',
    };
  },
};
