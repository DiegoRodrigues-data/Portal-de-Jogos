// Ciclo da Vida: as fases da borboleta, do sapo, da galinha, do pato, do feijão e da
// laranjeira. Fases sem emoji (casulo, girino) aparecem só com o nome.
import { int, pick, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { quizItem } from './util';

type Ciclo = { id: string; de: string; fases: Option[]; volta: string };

const CICLOS: Ciclo[] = [
  {
    id: 'borboleta',
    de: 'da borboleta',
    fases: [
      { emoji: '🥚', text: 'Ovo' },
      { emoji: '🐛', text: 'Lagarta' },
      { text: 'Casulo' },
      { emoji: '🦋', text: 'Borboleta' },
    ],
    volta: 'A borboleta põe ovos numa folha, e o ciclo recomeça.',
  },
  {
    id: 'sapo',
    de: 'do sapo',
    fases: [
      { emoji: '🫧', text: 'Ovos na água' },
      { text: 'Girino' },
      { text: 'Girino com patas' },
      { emoji: '🐸', text: 'Sapo' },
    ],
    volta: 'O sapo adulto põe ovos na água, e o ciclo recomeça.',
  },
  {
    id: 'galinha',
    de: 'da galinha',
    fases: [
      { emoji: '🥚', text: 'Ovo' },
      { emoji: '🐣', text: 'Pintinho nascendo' },
      { emoji: '🐥', text: 'Pintinho' },
      { emoji: '🐔', text: 'Galinha' },
    ],
    volta: 'A galinha põe ovos, e o ciclo recomeça.',
  },
  {
    id: 'pato',
    de: 'do pato',
    fases: [
      { emoji: '🥚', text: 'Ovo' },
      { emoji: '🐣', text: 'Patinho nascendo' },
      { emoji: '🦆', text: 'Pato' },
    ],
    volta: 'A pata põe ovos, e o ciclo recomeça.',
  },
  {
    id: 'feijao',
    de: 'do feijão',
    fases: [
      { emoji: '🫘', text: 'Semente' },
      { emoji: '🌱', text: 'Broto' },
      { emoji: '🌿', text: 'Planta' },
      { emoji: '🌼', text: 'Flor' },
      { emoji: '🫛', text: 'Vagem' },
    ],
    volta: 'Dentro da vagem há sementes novas, e o ciclo recomeça.',
  },
  {
    id: 'laranjeira',
    de: 'da laranjeira',
    fases: [
      { text: 'Semente' },
      { emoji: '🌱', text: 'Muda' },
      { emoji: '🌳', text: 'Árvore' },
      { emoji: '🌸', text: 'Flor' },
      { emoji: '🍊', text: 'Laranja' },
    ],
    volta: 'Dentro da laranja há sementes, e o ciclo recomeça.',
  },
];

const nm = (f: Option) => (f.emoji ? `${f.emoji} ${f.text}` : f.text!);
/** A fase como figura grande (ou o nome, quando não há emoji). */
const big = (f: Option) => f.emoji ?? f.text!;

export const cicloDaVida: LearnGameDef = {
  id: 'ciclo-da-vida',
  name: 'Ciclo da Vida',
  howTo: 'Ponha as fases da vida em ordem, do começo ao fim.',
  levels: 4,
  rounds: 7,
  scene: 'cerrado',
  generate(level, rng) {
    const c = pick(rng, CICLOS);
    const n = c.fases.length;
    if (level === 1 || level === 2) {
      // nível 1: 3 fases (a primeira, uma do meio e a última); nível 2: 4 fases
      const want = level === 1 ? 3 : 4;
      const middle = shuffle(
        rng,
        Array.from({ length: n - 2 }, (_, i) => i + 1),
      )
        .slice(0, Math.max(0, want - 2))
        .sort((a, b) => a - b);
      const idx = n <= want ? c.fases.map((_, i) => i) : [0, ...middle, n - 1];
      const pieces = idx.map((i) => c.fases[i]);
      return {
        mold: 'order',
        key: `ciclo:${c.id}:${idx.join('')}`,
        objective: 'cie-f1-ciclo-vida',
        prompt: `Ponha em ordem a vida ${c.de}.`,
        hint: `O que vem primeiro? ${nm(c.fases[0])}.`,
        explain: pieces.map(nm).join(' → '),
        pieces,
      };
    }
    if (level === 3) {
      // o que vem depois (ou antes) de uma fase?
      const depois = rng() < 0.65;
      const i = depois ? int(rng, 0, n - 2) : int(rng, 1, n - 1);
      const j = depois ? i + 1 : i - 1;
      const wrong: Option[] = [];
      const back = depois ? i - 1 : i + 1;
      if (back >= 0 && back < n) wrong.push({ ...c.fases[back], error: 'f1-mundo-fase-anterior' });
      const skip = depois ? i + 2 : i - 2;
      if (skip >= 0 && skip < n) wrong.push({ ...c.fases[skip], error: 'f1-mundo-fase-pulada' });
      for (const k of shuffle(
        rng,
        c.fases.map((_, x) => x),
      ))
        if (k !== i && k !== j && k !== back && k !== skip)
          wrong.push({ ...c.fases[k], error: 'f1-mundo-fase-pulada' });
      const f = c.fases[i];
      return quizItem(
        rng,
        {
          k: `${c.id}:${depois ? 'depois' : 'antes'}:${i}`,
          q: `Na vida ${c.de}, o que vem ${depois ? 'depois' : 'antes'} de: ${f.text}?`,
          pic: big(f),
          right: c.fases[j],
          wrong,
          hint: `Diga as fases em ordem: ${c.fases.map((x) => x.text).join(', ')}.`,
          explain: c.fases.map(nm).join(' → '),
        },
        'cie-f1-ciclo-vida',
        'ciclo',
        Math.min(3, n),
      );
    }
    // nível 4: o ciclo recomeça; começar por uma fase do meio e dar a volta
    const s = int(rng, 1, n - 1);
    const idx = Array.from({ length: n }, (_, k) => (s + k) % n);
    const pieces = idx.map((i) => c.fases[i]);
    return {
      mold: 'order',
      key: `ciclo:${c.id}:volta:${s}`,
      objective: 'cie-f1-ciclo-vida',
      prompt: `É um ciclo! Comece por "${c.fases[s].text}" e dê a volta toda.`,
      hint: 'Quando chega ao fim, a vida recomeça do começo.',
      explain: `${pieces.map(nm).join(' → ')}. ${c.volta}`,
      pieces,
    };
  },
};
