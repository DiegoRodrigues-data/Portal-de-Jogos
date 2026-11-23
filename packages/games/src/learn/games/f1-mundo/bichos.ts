// Turma dos Bichos: pelo, pena ou escama; o que comem; onde vivem.
// Só entram em cada pergunta os bichos de resposta clara (o pato e o jacaré, que vivem
// na água e na terra, ficam fora do "onde vive"; a raposa, que varia muito, fora do "come").
import { pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { cap, quizItem } from './util';

type Cob = 'pelo' | 'pena' | 'escama';
type Come = 'plantas' | 'bichos' | 'tudo';
type Vive = 'agua' | 'terra';
type Bicho = { e: string; n: string; a: 'o' | 'a'; cob?: Cob; come?: Come; vive?: Vive; nota?: string };

const BICHOS: Bicho[] = [
  { e: '🐶', n: 'cachorro', a: 'o', cob: 'pelo', vive: 'terra' },
  { e: '🐱', n: 'gato', a: 'o', cob: 'pelo', come: 'bichos', vive: 'terra' },
  { e: '🐄', n: 'vaca', a: 'a', cob: 'pelo', come: 'plantas', vive: 'terra', nota: 'come capim' },
  { e: '🐴', n: 'cavalo', a: 'o', cob: 'pelo', come: 'plantas', vive: 'terra', nota: 'come capim' },
  { e: '🐰', n: 'coelho', a: 'o', cob: 'pelo', come: 'plantas', vive: 'terra' },
  { e: '🐭', n: 'rato', a: 'o', cob: 'pelo', come: 'tudo', vive: 'terra' },
  {
    e: '🐒',
    n: 'macaco',
    a: 'o',
    cob: 'pelo',
    come: 'tudo',
    vive: 'terra',
    nota: 'come frutas, folhas e insetos',
  },
  { e: '🦁', n: 'leão', a: 'o', cob: 'pelo', come: 'bichos', vive: 'terra' },
  { e: '🐯', n: 'tigre', a: 'o', cob: 'pelo', come: 'bichos', vive: 'terra' },
  { e: '🐻', n: 'urso', a: 'o', cob: 'pelo', come: 'tudo', vive: 'terra', nota: 'come frutas, mel e peixes' },
  { e: '🐑', n: 'ovelha', a: 'a', cob: 'pelo', come: 'plantas', vive: 'terra', nota: 'tem lã, que é pelo' },
  { e: '🐷', n: 'porco', a: 'o', cob: 'pelo', come: 'tudo', vive: 'terra' },
  {
    e: '🦒',
    n: 'girafa',
    a: 'a',
    cob: 'pelo',
    come: 'plantas',
    vive: 'terra',
    nota: 'come folhas do alto das árvores',
  },
  { e: '🐐', n: 'cabra', a: 'a', cob: 'pelo', come: 'plantas', vive: 'terra' },
  { e: '🦓', n: 'zebra', a: 'a', cob: 'pelo', come: 'plantas', vive: 'terra' },
  { e: '🦥', n: 'bicho-preguiça', a: 'o', cob: 'pelo', come: 'plantas', vive: 'terra', nota: 'come folhas' },
  {
    e: '🐺',
    n: 'lobo-guará',
    a: 'o',
    cob: 'pelo',
    come: 'tudo',
    vive: 'terra',
    nota: 'come frutas, como a lobeira, e bichos pequenos',
  },
  { e: '🦘', n: 'canguru', a: 'o', cob: 'pelo', come: 'plantas', vive: 'terra' },
  { e: '🦊', n: 'raposa', a: 'a', cob: 'pelo', vive: 'terra' },
  { e: '🐘', n: 'elefante', a: 'o', come: 'plantas', vive: 'terra' },
  {
    e: '🐔',
    n: 'galinha',
    a: 'a',
    cob: 'pena',
    come: 'tudo',
    vive: 'terra',
    nota: 'come grãos, minhocas e insetos',
  },
  { e: '🦆', n: 'pato', a: 'o', cob: 'pena' },
  { e: '🦜', n: 'papagaio', a: 'o', cob: 'pena', come: 'plantas', nota: 'come frutas e sementes' },
  { e: '🦉', n: 'coruja', a: 'a', cob: 'pena', come: 'bichos', nota: 'caça ratos e insetos' },
  { e: '🐧', n: 'pinguim', a: 'o', cob: 'pena', come: 'bichos', nota: 'come peixes' },
  { e: '🦅', n: 'águia', a: 'a', cob: 'pena', come: 'bichos' },
  { e: '🕊️', n: 'pomba', a: 'a', cob: 'pena' },
  { e: '🦩', n: 'flamingo', a: 'o', cob: 'pena' },
  { e: '🦚', n: 'pavão', a: 'o', cob: 'pena' },
  { e: '🐦', n: 'passarinho', a: 'o', cob: 'pena' },
  { e: '🦢', n: 'cisne', a: 'o', cob: 'pena' },
  { e: '🐟', n: 'peixe', a: 'o', cob: 'escama', vive: 'agua' },
  { e: '🐠', n: 'peixe-palhaço', a: 'o', cob: 'escama', vive: 'agua' },
  {
    e: '🐍',
    n: 'cobra',
    a: 'a',
    cob: 'escama',
    come: 'bichos',
    vive: 'terra',
    nota: 'come ratos, ovos e outros bichos',
  },
  { e: '🦎', n: 'lagarto', a: 'o', cob: 'escama', come: 'bichos', vive: 'terra', nota: 'come insetos' },
  { e: '🐊', n: 'jacaré', a: 'o', cob: 'escama', come: 'bichos', nota: 'come peixes e outros bichos' },
  { e: '🐬', n: 'golfinho', a: 'o', come: 'bichos', vive: 'agua', nota: 'come peixes' },
  { e: '🐳', n: 'baleia', a: 'a', vive: 'agua' },
  { e: '🐙', n: 'polvo', a: 'o', come: 'bichos', vive: 'agua' },
  { e: '🦈', n: 'tubarão', a: 'o', come: 'bichos', vive: 'agua' },
  { e: '🦑', n: 'lula', a: 'a', vive: 'agua' },
  { e: '🪼', n: 'água-viva', a: 'a', vive: 'agua' },
  { e: '🐸', n: 'sapo', a: 'o', come: 'bichos', nota: 'come insetos' },
  { e: '🕷️', n: 'aranha', a: 'a', come: 'bichos', vive: 'terra', nota: 'come insetos' },
  {
    e: '🐞',
    n: 'joaninha',
    a: 'a',
    come: 'bichos',
    vive: 'terra',
    nota: 'come pulgões, uns bichinhos das plantas',
  },
  { e: '🐛', n: 'lagarta', a: 'a', come: 'plantas', vive: 'terra', nota: 'come folhas' },
  {
    e: '🐝',
    n: 'abelha',
    a: 'a',
    come: 'plantas',
    vive: 'terra',
    nota: 'se alimenta do néctar e do pólen das flores',
  },
  { e: '🐌', n: 'caracol', a: 'o', come: 'plantas', vive: 'terra', nota: 'come folhas' },
];

const COB: Record<Cob, Option> = {
  pelo: { emoji: '🧶', text: 'Pelo' },
  pena: { emoji: '🪶', text: 'Pena' },
  escama: { text: 'Escama' },
};
const COB_PLURAL: Record<Cob, string> = { pelo: 'pelos', pena: 'penas', escama: 'escamas' };
const COME: Record<Come, Option> = {
  plantas: { emoji: '🌿', text: 'Plantas' },
  bichos: { emoji: '🍖', text: 'Outros bichos' },
  tudo: { emoji: '🍽️', text: 'De tudo' },
};
const COME_TXT: Record<Come, string> = {
  plantas: 'come plantas',
  bichos: 'come outros bichos',
  tudo: 'come de tudo: plantas e bichos',
};
const VIVE: Record<Vive, Option> = {
  agua: { emoji: '🌊', text: 'Na água' },
  terra: { emoji: '🌳', text: 'Na terra' },
};

const with_ = <K extends 'cob' | 'come' | 'vive'>(k: K) => BICHOS.filter((b) => b[k] !== undefined);
const nome = (b: Bicho) => `${cap(b.a)} ${b.n}`;
const card = (b: Bicho, error?: string): Option =>
  error ? { emoji: b.e, text: cap(b.n), error } : { emoji: b.e, text: cap(b.n) };

function sortBy<K extends 'cob' | 'vive'>(
  rng: () => number,
  k: K,
  cats: string[],
  per: number,
  error: string,
  objective: string,
) {
  const chosen = cats.flatMap((c) =>
    sample(
      rng,
      BICHOS.filter((b) => b[k] === c),
      per,
    ),
  );
  return {
    mold: 'sort' as const,
    key: `bichos:${k}:${chosen.map((b) => b.e).join('')}`,
    objective,
    bins: cats.map((c) => (k === 'cob' ? COB[c as Cob] : VIVE[c as Vive])),
    things: shuffle(
      rng,
      chosen.map((b) => ({ ...card(b, error), bin: cats.indexOf(b[k] as string) })),
    ),
    explain: chosen
      .map((b) => `${b.e} ${k === 'cob' ? COB_PLURAL[b.cob!] : VIVE[b.vive!].text!.toLowerCase()}`)
      .join(', '),
  };
}

export const turmaDosBichos: LearnGameDef = {
  id: 'turma-dos-bichos',
  name: 'Turma dos Bichos',
  howTo: 'Separe os bichos nas caixas ou toque na resposta certa.',
  levels: 5,
  rounds: 7,
  scene: 'cerrado',
  generate(level, rng) {
    if (level === 1) {
      const b = pick(
        rng,
        BICHOS.filter((x) => x.cob === 'pelo' || x.cob === 'pena'),
      );
      const other: Cob = b.cob === 'pelo' ? 'pena' : 'pelo';
      return quizItem(
        rng,
        {
          k: `cob-${b.n}`,
          q: `${nome(b)}: o corpo é coberto de quê?`,
          pic: b.e,
          right: COB[b.cob!],
          wrong: [{ ...COB[other], error: 'f1-mundo-cobertura-trocada' }],
          hint: 'Pena é de ave: quem tem bico e asas?',
          explain: `${nome(b)} tem o corpo coberto de ${COB_PLURAL[b.cob!]}.`,
        },
        'cie-f1-animais-caracteristicas',
        'bichos',
        2,
      );
    }
    if (level === 2) {
      return {
        ...sortBy(
          rng,
          'cob',
          ['pelo', 'pena', 'escama'],
          2,
          'f1-mundo-cobertura-trocada',
          'cie-f1-animais-caracteristicas',
        ),
        prompt: 'Pelo, pena ou escama? Separe os bichos.',
        hint: 'Aves têm penas; peixes, cobras e lagartos têm escamas.',
      };
    }
    if (level === 3) {
      const b = pick(rng, with_('come'));
      const others = (Object.keys(COME) as Come[]).filter((c) => c !== b.come);
      return quizItem(
        rng,
        {
          k: `come-${b.n}`,
          q: `O que ${b.a} ${b.n} come?`,
          pic: b.e,
          right: COME[b.come!],
          wrong: others.map((c) => ({ ...COME[c], error: 'f1-mundo-alimentacao-trocada' })),
          hint: 'Pense nos dentes ou no bico dele. E no que ele procura na natureza.',
          explain: `${nome(b)} ${b.nota ?? COME_TXT[b.come!]}.`,
        },
        'cie-f1-animais-alimentacao',
        'bichos',
      );
    }
    if (level === 4) {
      return {
        ...sortBy(
          rng,
          'vive',
          ['agua', 'terra'],
          3,
          'f1-mundo-habitat-trocado',
          'cie-f1-animais-caracteristicas',
        ),
        prompt: 'Onde cada bicho vive: na água ou na terra?',
        hint: 'Quem tem nadadeiras vive na água.',
      };
    }
    // nível 5: pergunta ao contrário (qual destes bichos...?)
    const kind = pick(rng, ['cob', 'come', 'vive'] as const);
    if (kind === 'cob') {
      const c = pick(rng, ['pelo', 'pena', 'escama'] as Cob[]);
      const r = pick(
        rng,
        BICHOS.filter((b) => b.cob === c),
      );
      const w = sample(
        rng,
        BICHOS.filter((b) => b.cob && b.cob !== c),
        2,
      );
      return quizItem(
        rng,
        {
          k: `qual-${c}-${r.n}`,
          q: `Qual destes bichos tem ${COB_PLURAL[c]}?`,
          right: card(r),
          wrong: w.map((b) => card(b, 'f1-mundo-cobertura-trocada')),
          hint:
            c === 'pena'
              ? 'Procure uma ave.'
              : c === 'escama'
                ? 'Procure um peixe ou um réptil.'
                : 'Procure um mamífero, como o cachorro.',
          explain: `${nome(r)} tem ${COB_PLURAL[c]}.`,
        },
        'cie-f1-animais-caracteristicas',
        'bichos',
      );
    }
    if (kind === 'come') {
      const c = pick(rng, ['plantas', 'bichos'] as Come[]);
      const r = pick(
        rng,
        BICHOS.filter((b) => b.come === c),
      );
      const w = sample(
        rng,
        BICHOS.filter((b) => b.come && b.come !== c),
        2,
      );
      return quizItem(
        rng,
        {
          k: `qual-${c}-${r.n}`,
          q:
            c === 'plantas'
              ? 'Qual destes bichos come só plantas?'
              : 'Qual destes bichos come outros bichos?',
          right: card(r),
          wrong: w.map((b) => card(b, 'f1-mundo-alimentacao-trocada')),
          hint: 'Pense no que cada um come na natureza.',
          explain: `${nome(r)} ${r.nota ?? COME_TXT[c]}.`,
        },
        'cie-f1-animais-alimentacao',
        'bichos',
      );
    }
    const v = pick(rng, ['agua', 'terra'] as Vive[]);
    const r = pick(
      rng,
      BICHOS.filter((b) => b.vive === v),
    );
    const w = sample(
      rng,
      BICHOS.filter((b) => b.vive && b.vive !== v),
      2,
    );
    return quizItem(
      rng,
      {
        k: `qual-${v}-${r.n}`,
        q: v === 'agua' ? 'Qual destes bichos vive na água?' : 'Qual destes bichos vive na terra?',
        right: card(r),
        wrong: w.map((b) => card(b, 'f1-mundo-habitat-trocado')),
        hint: 'Quem tem nadadeiras vive na água.',
        explain: `${nome(r)} vive ${v === 'agua' ? 'na água' : 'na terra'}.`,
      },
      'cie-f1-animais-caracteristicas',
      'bichos',
    );
  },
};
