// Atenção, autocontrole, movimento, artes e música (4 e 5 anos): estátua, trilha com o dedo,
// mistura de tintas e repetir a batida da bandinha.
import { choices, int, pick, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option, Visual } from '../../types';
import { cap } from './util';

// ------------------------------------------------------------------ Estátua!

/** Duração (ms) e número de paradas por nível; sempre ≥ 3 s entre as paradas. */
const ESTATUA: { d: number[]; stops: number[] }[] = [
  { d: [8000, 9000, 10000], stops: [1, 2] },
  { d: [12000, 14000, 16000], stops: [2, 3] },
  { d: [18000, 20000, 24000], stops: [3, 4, 5] },
];

export const estatua: LearnGameDef = {
  id: 'estatua',
  name: 'Estátua!',
  howTo: 'Toque enquanto a música toca. A música parou? Estátua: não toque!',
  levels: 3,
  rounds: 5,
  scene: 'sala',
  generate(level, rng) {
    const cfg = ESTATUA[level - 1];
    let d = pick(rng, cfg.d);
    let stops = pick(rng, cfg.stops);
    if (d / (stops + 1) < 3000) stops = Math.max(1, Math.floor(d / 3000) - 1);
    d = Math.max(d, 5000);
    return {
      mold: 'freeze',
      key: `estatua:${d}:${stops}`,
      objective: 'ate-ei-parar-na-hora',
      prompt: 'Dance tocando! A música parou? Estátua!',
      hint: 'Escute a música: quando ela parar, tire o dedo e fique paradinho.',
      explain: 'Parar na hora certa é se controlar. Você consegue!',
      durationMs: d,
      stops,
    };
  },
};

// ------------------------------------------------------------------ Siga a Trilha

const r1 = (n: number) => Math.round(n * 10) / 10;
const polyline = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join(' ');

/** Curva suave de um lado ao outro. */
function trilhaCurva(rng: () => number): { key: string; d: string } {
  const y0 = int(rng, 6, 14) * 5;
  const y1 = int(rng, 6, 14) * 5;
  const c = pick(rng, [10, 15, 20, 80, 85, 90]);
  return { key: `1:${y0}.${c}.${y1}`, d: `M10 ${y0} Q50 ${c} 90 ${y1}` };
}

/** Ondas (2 ou 3), na horizontal ou na vertical. */
function trilhaOnda(rng: () => number): { key: string; d: string } {
  const n = int(rng, 2, 3);
  const a = pick(rng, [15, 20, 25, 30]);
  const vertical = rng() < 0.5;
  const half = 80 / (n * 2);
  const pts: string[] = [];
  const P = (u: number, v: number) => (vertical ? `${r1(v)} ${r1(u)}` : `${r1(u)} ${r1(v)}`);
  pts.push(`M${P(10, 50)}`);
  pts.push(`Q${P(10 + half / 2, 50 - a * 2)} ${P(10 + half, 50)}`);
  for (let i = 2; i <= n * 2; i++) pts.push(`T${P(10 + half * i, 50)}`);
  return { key: `2:${n}.${a}.${vertical ? 'v' : 'h'}`, d: pts.join(' ') };
}

/** Montanhas em zigue-zague. */
function trilhaZigue(rng: () => number): { key: string; d: string } {
  const k = int(rng, 3, 5);
  const ys: number[] = [];
  const up = rng() < 0.5;
  for (let i = 0; i <= k; i++)
    ys.push((i % 2 === 0) === up ? pick(rng, [20, 25, 30]) : pick(rng, [70, 75, 80]));
  const pts = ys.map((y, i) => [12 + (76 * i) / k, y] as [number, number]);
  return { key: `3:${ys.join('.')}`, d: polyline(pts) };
}

/** Labirinto simples: caminho em escada, com curvas em ângulo reto. */
function trilhaLabirinto(rng: () => number): { key: string; d: string } {
  const P = [15, 38, 62, 85];
  let rows: number[] = [];
  do {
    rows = [0, 1, 2, 3].map(() => int(rng, 0, 3));
  } while (rows.slice(1).filter((r, i) => r !== rows[i]).length < 2);
  const pts: [number, number][] = [[P[0], P[rows[0]]]];
  for (let c = 1; c < 4; c++) {
    pts.push([P[c], P[rows[c - 1]]]);
    if (rows[c] !== rows[c - 1]) pts.push([P[c], P[rows[c]]]);
  }
  return { key: `4:${rows.join('')}`, d: polyline(pts) };
}

/** Caracol: espiral de fora para dentro (1 volta e meia). */
function trilhaCaracol(rng: () => number): { key: string; d: string } {
  const start = int(rng, 0, 3);
  const dir = rng() < 0.5 ? 1 : -1;
  const pts: [number, number][] = [];
  for (let deg = 0; deg <= 540; deg += 15) {
    const t = ((start * 90 + dir * deg) * Math.PI) / 180;
    const r = 40 - (27 * deg) / 540;
    pts.push([50 + r * Math.cos(t), 50 + r * Math.sin(t)]);
  }
  return { key: `5:${start}.${dir}`, d: polyline(pts) };
}

export const sigaATrilha: LearnGameDef = {
  id: 'siga-a-trilha',
  name: 'Siga a Trilha',
  howTo: 'Leve o Guará pela trilha com o dedo, sem sair do caminho.',
  levels: 5,
  rounds: 5,
  scene: 'cerrado',
  generate(level, rng) {
    const t = [trilhaCurva, trilhaOnda, trilhaZigue, trilhaLabirinto, trilhaCaracol][level - 1](rng);
    return {
      mold: 'trace',
      key: `trilha:${t.key}`,
      objective: 'coo-ei-seguir-trilha',
      prompt: 'Leve o Guará pela trilha, sem sair dela!',
      hint: 'Comece na bolinha verde e vá devagar, olhando o caminho.',
      strokes: [t.d],
    };
  },
};

// ------------------------------------------------------------------ Ateliê das Cores

type Cor =
  | 'vermelho'
  | 'amarelo'
  | 'azul'
  | 'laranja'
  | 'verde'
  | 'roxo'
  | 'branco'
  | 'preto'
  | 'rosa'
  | 'cinza'
  | 'azul-claro'
  | 'marrom';
const COR: Record<Cor, string> = {
  vermelho: '❤️',
  amarelo: '💛',
  azul: '💙',
  laranja: '🧡',
  verde: '💚',
  roxo: '💜',
  branco: '🤍',
  preto: '🖤',
  rosa: '🩷',
  cinza: '🩶',
  'azul-claro': '🩵',
  marrom: '🤎',
};
/** Misturas de tinta (cores subtrativas): [tinta, tinta, resultado]. */
type Mistura = [Cor, Cor, Cor];
export const MISTURAS: Mistura[] = [
  ['vermelho', 'amarelo', 'laranja'],
  ['azul', 'amarelo', 'verde'],
  ['vermelho', 'azul', 'roxo'],
  ['branco', 'vermelho', 'rosa'],
  ['branco', 'preto', 'cinza'],
  ['branco', 'azul', 'azul-claro'],
  ['vermelho', 'verde', 'marrom'],
];
const mix = (a: Cor, b: Cor): Cor | undefined =>
  MISTURAS.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2];
const tinta = (c: Cor, error?: string): Option => ({ emoji: COR[c], text: c, error });
const pote = (c: Cor): Visual => ({ kind: 'big', text: COR[c] });
const BASICAS: Cor[] = ['vermelho', 'amarelo', 'azul', 'branco', 'preto', 'verde'];

export const atelieDasCores: LearnGameDef = {
  id: 'atelie-das-cores',
  name: 'Ateliê das Cores',
  howTo: 'Misture duas tintas e descubra a cor nova.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng): Item {
    const pool = level === 1 ? MISTURAS.slice(0, 3) : level === 2 ? MISTURAS.slice(0, 6) : MISTURAS;
    const m = pick(rng, pool);
    const [a, b] = rng() < 0.5 ? [m[0], m[1]] : [m[1], m[0]];
    const res = m[2];
    const explain = `${a[0].toUpperCase()}${a.slice(1)} com ${b} faz ${res}.`;
    const hint = [a, b].includes('branco')
      ? 'O branco deixa a cor mais clarinha.'
      : [a, b].includes('preto')
        ? 'O preto deixa a cor mais escura.'
        : 'A cor nova fica no meio das duas. Já misturou tinta?';
    if (level <= 2) {
      // misturando, que cor aparece?
      const otherRes = shuffle(
        rng,
        pool.map((x) => x[2]).filter((c) => c !== res),
      );
      return {
        mold: 'choice',
        key: `cores:mistura:${a}+${b}`,
        objective: 'art-ei-misturar-cores',
        prompt: 'Misturando estas tintas, que cor aparece?',
        say: `${cap(a)} com ${b}: que cor aparece?`,
        visual: { kind: 'row', items: [pote(a), pote(b), { kind: 'big', text: '❓' }], sep: ['+', '='] },
        hint,
        explain,
        ...choices(
          rng,
          tinta(res),
          [tinta(pick(rng, [a, b]), 'ei-b-cor-da-mistura'), ...otherRes.map((c) => tinta(c))],
          3,
        ),
      };
    }
    if (level === 3) {
      // que tinta falta?
      const wrong = shuffle(
        rng,
        BASICAS.filter((c) => c !== b && c !== a && mix(a, c) !== res),
      ).map((c) => tinta(c));
      return {
        mold: 'choice',
        key: `cores:falta:${a}+${b}`,
        objective: 'art-ei-misturar-cores',
        prompt: 'Que tinta falta para fazer esta cor?',
        say: `${cap(a)} com que cor faz ${res}?`,
        visual: { kind: 'row', items: [pote(a), { kind: 'big', text: '❓' }, pote(res)], sep: ['+', '='] },
        hint,
        explain,
        ...choices(rng, tinta(b), [tinta(res, 'ei-b-cor-da-mistura'), ...wrong], 3),
      };
    }
    // que par de tintas faz esta cor?
    const par = (x: Cor, y: Cor): Option => ({
      visual: { kind: 'row', items: [pote(x), pote(y)], sep: ['+'] },
    });
    const wrong = shuffle(
      rng,
      MISTURAS.filter((x) => x[2] !== res),
    ).map((x) => par(x[0], x[1]));
    // um par com só uma das tintas certas (engano comum: acertar metade)
    const meia = BASICAS.filter((c) => c !== a && c !== b && mix(a, c) !== res && mix(a, c));
    const extra = meia.length ? [{ ...par(a, pick(rng, meia)), error: 'ei-b-cor-da-mistura' }] : [];
    return {
      mold: 'choice',
      key: `cores:par:${res}`,
      objective: 'art-ei-misturar-cores',
      prompt: 'Que duas tintas fazem esta cor?',
      say: `Que duas tintas fazem ${res}?`,
      visual: { kind: 'big', text: COR[res] },
      hint:
        res === 'rosa' || res === 'cinza' || res === 'azul-claro'
          ? 'O branco deixa a cor mais clarinha.'
          : hint,
      explain: `${m[0][0].toUpperCase()}${m[0].slice(1)} com ${m[1]} faz ${res}.`,
      ...choices(rng, par(m[0], m[1]), [...extra, ...wrong], 3),
    };
  },
};

// ------------------------------------------------------------------ Bandinha

type Toque = 'ta' | 'titi' | 'pausa';
/** Instantes (ms) das batidas: "ta" vale um tempo, "ti-ti" são duas no mesmo tempo, "pausa" é silêncio. */
function ritmo(toques: Toque[], beat: number): number[] {
  const out: number[] = [];
  let t = 0;
  for (const x of toques) {
    if (x === 'ta') out.push(t);
    if (x === 'titi') out.push(t, t + beat / 2);
    t += beat;
  }
  return out;
}
const fala = (toques: Toque[]) =>
  toques.map((x) => (x === 'ta' ? 'TA' : x === 'titi' ? 'TI-TI' : 'shh')).join(' · ');
const INSTRUMENTOS = ['🥁', '🪘', '🪇', '🔔'];

export const bandinha: LearnGameDef = {
  id: 'bandinha',
  name: 'Bandinha',
  howTo: 'Ouça a batida e repita, tocando no instrumento.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng) {
    let toques: Toque[];
    let beat: number;
    let prompt: string;
    if (level === 1) {
      toques = Array.from({ length: int(rng, 3, 4) }, () => 'ta' as const);
      beat = pick(rng, [800, 600, 420]);
      prompt =
        beat >= 800
          ? 'Ouça e repita, bem devagar.'
          : beat <= 420
            ? 'Ouça e repita, bem rápido!'
            : 'Ouça a batida e repita.';
    } else if (level === 2) {
      do {
        toques = Array.from({ length: int(rng, 3, 4) }, () => pick(rng, ['ta', 'titi'] as const));
      } while (!toques.includes('titi') || !toques.includes('ta') || ritmo(toques, 1).length > 6);
      beat = 700;
      prompt = 'Tem batida rapidinha! Ouça e repita.';
    } else if (level === 3) {
      do {
        toques = [
          'ta',
          ...Array.from({ length: 2 }, () => pick(rng, ['ta', 'titi', 'pausa'] as const)),
          'ta',
        ];
      } while (!toques.includes('pausa'));
      beat = pick(rng, [700, 550]);
      prompt = 'Tem um silêncio no meio. Ouça e repita.';
    } else {
      do {
        toques = [
          pick(rng, ['ta', 'titi'] as const),
          ...Array.from({ length: 3 }, () => pick(rng, ['ta', 'titi', 'pausa'] as const)),
          'ta',
        ];
      } while (toques.filter((x) => x === 'pausa').length > 1 || !toques.includes('titi'));
      beat = pick(rng, [650, 500]);
      prompt = 'Ouça com atenção e repita a batida.';
    }
    const rhythm = ritmo(toques, beat);
    return {
      mold: 'tap',
      key: `bandinha:${beat}:${toques.join('.')}`,
      objective: 'art-ei-repetir-ritmo',
      prompt,
      hint: 'Ouça de novo e bata junto, falando baixinho: ta, ta, ti-ti...',
      explain: `A batida era: ${fala(toques)}.`,
      rhythm,
      emoji: pick(rng, INSTRUMENTOS),
    };
  },
};
