// Jogos de linguagem do grupo ei-a (preparação para ler e escrever, 4 e 5 anos): as
// opções são sempre figuras (ou letras, quando a letra é o assunto) e a criança diz o
// nome das figuras para si mesma — por isso som inicial e rima funcionam sem narração.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { GenContext, Item, LearnGameDef, Option, Visual } from '../../types';
import {
  LOOKALIKE_LOWER,
  LOOKALIKE_UPPER,
  NAMES,
  plainStart,
  RHYME_OF,
  RHYMES,
  SOUND_PAIR,
  word,
  WORDS,
  type Word,
} from './data';

const low = (w: Word) => w.w.toLowerCase();
const emo = (w: Word, error?: string): Option => ({ emoji: w.e, error });
const school = (text: string): Visual => ({ kind: 'big', text, font: 'school' });
const letterOpt = (text: string, error?: string): Option => ({ visual: school(text), error });

/** Agrupa as palavras por uma chave (ignora as sem chave). */
function groupBy(list: Word[], key: (w: Word) => string | null): Record<string, Word[]> {
  const out: Record<string, Word[]> = {};
  for (const w of list) {
    const k = key(w);
    if (k) (out[k] ??= []).push(w);
  }
  return out;
}

// ------------------------------------------------------------------ Som Inicial

/** Palavras pela primeira sílaba simples (consoante + vogal: GA, BO, PI...). */
const BY_SYLLABLE = Object.fromEntries(
  Object.entries(groupBy(WORDS, (w) => (/^[BCDFGJLMNPRSTV][AEIOU]$/.test(w.s[0]) ? w.s[0] : null))).filter(
    ([, l]) => l.length >= 2,
  ),
);
const SYLLABLES = Object.keys(BY_SYLLABLE);
/** Palavras pela primeira letra, só quando a letra tem o seu som de sempre (sem "cebola", "girafa"). */
const BY_LETTER = groupBy(WORDS, (w) => (plainStart(w.w) ? w.w[0] : null));
/** Letras com palavras de pelo menos duas sílabas iniciais diferentes (som igual, sílaba diferente). */
const LETTERS_MULTI = Object.keys(BY_LETTER).filter(
  (l) => new Set(BY_LETTER[l].map((w) => w.s[0])).size >= 2,
);
const LETTERS = Object.keys(BY_LETTER).filter((l) => BY_LETTER[l].length >= 2);
const LETTERS_PAIRED = LETTERS.filter((l) => SOUND_PAIR[l] && BY_LETTER[SOUND_PAIR[l]]?.length);

/** Palavras que começam com som bem diferente do de `w` (nem a mesma letra, nem a parecida). */
function farStart(w: Word): Word[] {
  const l = w.w[0];
  return WORDS.filter((x) => plainStart(x.w) && x.w[0] !== l && x.w[0] !== SOUND_PAIR[l]);
}

export const somInicial: LearnGameDef = {
  id: 'som-inicial',
  name: 'Som Inicial',
  howTo: 'Diga o nome da figura e ache outra que começa com o mesmo som.',
  levels: 5,
  rounds: 6,
  generate(level, rng): Item {
    if (level <= 2) {
      const syl = pick(rng, SYLLABLES);
      const [model, ans] = sample(rng, BY_SYLLABLE[syl], 2);
      const far = farStart(model).filter(
        (x) => RHYME_OF[x.w] === undefined || RHYME_OF[x.w] !== RHYME_OF[model.w],
      );
      const wrong: Option[] = [];
      if (level === 2 && RHYME_OF[model.w]) {
        const rhyme = WORDS.filter(
          (x) =>
            RHYME_OF[x.w] === RHYME_OF[model.w] && x.w[0] !== model.w[0] && x.w[0] !== SOUND_PAIR[model.w[0]],
        );
        if (rhyme.length) wrong.push(emo(pick(rng, rhyme), 'ei-a-rimou'));
      }
      wrong.push(...sample(rng, far, 2).map((x) => emo(x)));
      const { options, answer } = choices(rng, emo(ans), wrong, level === 1 ? 2 : 3);
      return {
        mold: 'choice',
        key: `inicio:${level}:${model.w}:${ans.w}`,
        objective: 'lin-ei-som-inicial',
        prompt: 'Qual começa igual a esta figura?',
        say: `Qual figura começa igual a ${low(model)}?`,
        visual: { kind: 'big', text: model.e },
        hint: `Diga devagar o nome da figura grande e escute o pedacinho do começo: ${syl}...`,
        explain: `${model.w} e ${ans.w} começam igual: ${syl}.`,
        options,
        answer,
      };
    }
    if (level === 3) {
      const letter = pick(rng, LETTERS_MULTI);
      const model = pick(rng, BY_LETTER[letter]);
      const ans = pick(
        rng,
        BY_LETTER[letter].filter((x) => x.s[0] !== model.s[0]),
      );
      const wrong: Option[] = [];
      const pair = SOUND_PAIR[letter] ? BY_LETTER[SOUND_PAIR[letter]] : undefined;
      if (pair?.length) wrong.push(emo(pick(rng, pair), 'ei-a-som-parecido'));
      wrong.push(...sample(rng, farStart(model), 2).map((x) => emo(x)));
      const { options, answer } = choices(rng, emo(ans), wrong, 3);
      return {
        mold: 'choice',
        key: `inicio:3:${model.w}:${ans.w}`,
        objective: 'lin-ei-som-inicial',
        prompt: 'Qual começa com o mesmo som?',
        say: `Qual figura começa com o mesmo som de ${low(model)}?`,
        visual: { kind: 'big', text: model.e },
        hint: 'Faça só o primeiro som, com a boca: como ele sai?',
        explain: `${model.w} e ${ans.w} começam com o mesmo som, o da letra ${letter}.`,
        options,
        answer,
      };
    }
    // níveis 4 e 5: a letra
    const letter = pick(rng, level === 5 ? LETTERS_PAIRED : LETTERS);
    const ans = pick(rng, BY_LETTER[letter]);
    const wrong: Option[] = [];
    if (level === 5) wrong.push(emo(pick(rng, BY_LETTER[SOUND_PAIR[letter]]), 'ei-a-som-parecido'));
    wrong.push(...sample(rng, farStart(ans), 3).map((x) => emo(x)));
    const { options, answer } = choices(rng, emo(ans), wrong, level === 5 ? 4 : 3);
    return {
      mold: 'choice',
      key: `inicio:${level}:${letter}:${ans.w}`,
      objective: 'lin-ei-letra-e-som',
      prompt: 'Qual figura começa com esta letra?',
      say: `Qual figura começa com a letra ${letter}?`,
      visual: school(letter),
      hint: `Faça o som da letra ${letter} e fale o nome de cada figura.`,
      explain: `${ans.w} começa com ${letter}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Rimas do Guará

const RHYME_WORDS = RHYMES.map((g) => ({ end: g.end, words: g.words.map(word) }));
const RHYME_POOL = RHYME_WORDS.flatMap((g) => g.words);

export const rimasDoGuara: LearnGameDef = {
  id: 'rimas-do-guara',
  name: 'Rimas do Guará',
  howTo: 'Ache as figuras que terminam com o mesmo som.',
  levels: 5,
  rounds: 6,
  generate(level, rng): Item {
    if (level === 5) {
      const groups = sample(rng, RHYME_WORDS, 3);
      const pairs = groups.map((g) => sample(rng, g.words, 2));
      return {
        mold: 'match',
        key: `rima:pares:${pairs.map((p) => p.map((w) => w.w).join('-')).join(':')}`.slice(0, 80),
        objective: 'lin-ei-rimas',
        prompt: 'Ligue as figuras que rimam.',
        hint: 'Fale o nome de uma figura e procure outra que termina igual.',
        explain: pairs.map(([a, b]) => `${a.w} e ${b.w}`).join(' · '),
        pairs: pairs.map(([a, b]) => [emo(a), emo(b)]),
      };
    }
    if (level === 4) {
      const g = pick(
        rng,
        RHYME_WORDS.filter((x) => x.words.length >= 3),
      );
      const three = sample(rng, g.words, 3);
      const odd = pick(
        rng,
        RHYME_POOL.filter((x) => RHYME_OF[x.w] !== g.end),
      );
      const { options, answer } = choices(
        rng,
        emo(odd),
        three.map((x) => emo(x)),
        4,
      );
      return {
        mold: 'choice',
        key: `rima:fora:${three
          .map((x) => x.w)
          .sort()
          .join('-')}:${odd.w}`.slice(0, 80),
        objective: 'lin-ei-rimas',
        prompt: 'Qual NÃO rima com as outras?',
        say: 'Três figuras rimam. Qual não rima com as outras?',
        hint: 'Fale todas em voz alta. Qual termina diferente?',
        explain: `${three.map((x) => x.w).join(', ')} terminam em -${g.end}. ${odd.w} não.`,
        options,
        answer,
      };
    }
    const g = pick(rng, RHYME_WORDS);
    const [model, ans] = sample(rng, g.words, 2);
    const wrong: Option[] = [];
    if (level === 3) {
      const same = WORDS.filter((x) => x.s[0] === model.s[0] && x !== model && RHYME_OF[x.w] !== g.end);
      if (same.length) wrong.push(emo(pick(rng, same), 'ei-a-comecou-igual'));
    }
    wrong.push(
      ...sample(
        rng,
        RHYME_POOL.filter((x) => RHYME_OF[x.w] !== g.end && x.s[0] !== model.s[0]),
        2,
      ).map((x) => emo(x)),
    );
    const { options, answer } = choices(rng, emo(ans), wrong, level === 1 ? 2 : 3);
    return {
      mold: 'choice',
      key: `rima:${level}:${model.w}:${ans.w}`,
      objective: 'lin-ei-rimas',
      prompt: 'Qual rima com esta figura?',
      say: `Qual figura rima com ${low(model)}?`,
      visual: { kind: 'big', text: model.e },
      hint: 'Fale o nome da figura grande e escute o final. Qual termina igual?',
      explain: `${model.w} e ${ans.w} rimam: terminam em -${g.end}.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Palmas das Sílabas

const VOWEL_END = /[AEIOUÁÉÍÓÚÃÕÂÊÔ]$/;
const VOWEL_START = /^[AEIOUÁÉÍÓÚÃÕÂÊÔ]/;
/** Sem hiato (LU-A, LE-ÃO, CO-E-LHO): crianças contam esses pedaços de jeitos diferentes. */
const CLAP_WORDS = WORDS.filter(
  (w) => !w.s.some((x, i) => i > 0 && VOWEL_START.test(x) && VOWEL_END.test(w.s[i - 1])),
);
const CLAP_BY_LEVEL: Word[][] = [
  CLAP_WORDS.filter((w) => w.s.length <= 2),
  CLAP_WORDS.filter((w) => w.s.length === 2 || w.s.length === 3),
  CLAP_WORDS.filter((w) => w.s.length === 3),
  CLAP_WORDS.filter((w) => w.s.length >= 4),
];
/** Coisa grande com nome curto × coisa pequena com nome comprido. */
const BIG_SHORT = ['BOI', 'TREM', 'SOL', 'CASA', 'URSO', 'CARRO', 'VACA', 'TIGRE'];
const SMALL_LONG = [
  'FORMIGA',
  'JOANINHA',
  'BORBOLETA',
  'MINHOCA',
  'PIRULITO',
  'LAGARTA',
  'MORANGO',
  'CARACOL',
];

export const palmasDasSilabas: LearnGameDef = {
  id: 'palmas-das-silabas',
  name: 'Palmas das Sílabas',
  howTo: 'Fale o nome da figura batendo uma palma em cada pedaço.',
  levels: 5,
  rounds: 6,
  generate(level, rng): Item {
    if (level === 5) {
      const big = word(pick(rng, BIG_SHORT));
      const small = word(
        pick(
          rng,
          SMALL_LONG.filter((w) => word(w).s.length > big.s.length),
        ),
      );
      const { options, answer } = choices(rng, emo(small), [emo(big, 'ei-a-tamanho-da-coisa')], 2);
      return {
        mold: 'choice',
        key: `palmas:compara:${big.w}:${small.w}`,
        objective: 'lin-ei-silabas-palmas',
        prompt: 'Qual NOME é mais comprido?',
        say: `Qual nome é mais comprido, ${low(big)} ou ${low(small)}? Bata palmas para descobrir.`,
        hint: 'Não vale olhar o tamanho do bicho! Bata palmas falando cada nome.',
        explain: `${big.s.join('-')}: ${big.s.length} ${big.s.length === 1 ? 'palma' : 'palmas'}. ${small.s.join('-')}: ${small.s.length} palmas.`,
        options,
        answer,
      };
    }
    const w = pick(rng, CLAP_BY_LEVEL[level - 1]);
    const n = w.s.length;
    return {
      mold: 'tap',
      key: `palmas:${w.w}`,
      objective: 'lin-ei-silabas-palmas',
      prompt: 'Uma palma para cada pedaço do nome.',
      say: `Bata uma palma para cada pedaço de ${low(w)}.`,
      visual: { kind: 'big', text: w.e },
      hint: 'Fale o nome bem devagar e bata uma palma em cada pedaço.',
      explain: `${w.s.join('-')}: ${n} ${n === 1 ? 'palma' : 'palmas'}.`,
      count: n,
      emoji: '👏',
    };
  },
};

// ------------------------------------------------------------------ Caça-Letras

/** Figuras de perfil (espelhadas ficam diferentes). */
const PROFILE = [
  '🐌',
  '🐢',
  '🦆',
  '🐘',
  '🦒',
  '🐊',
  '🐿️',
  '🐓',
  '🐕',
  '🐈',
  '🐎',
  '🦔',
  '🐁',
  '🦕',
  '🦖',
  '🚂',
  '🚜',
  '🚲',
  '🛴',
  '🐟',
  '🐬',
  '🐳',
  '🦈',
  '🐇',
  '🐄',
  '🐖',
];
const FIGURES = [
  '🐶',
  '🐱',
  '🐰',
  '🐸',
  '🐵',
  '🐷',
  '🐮',
  '🦁',
  '🐯',
  '🐻',
  '🐼',
  '🐨',
  '🦊',
  '🐔',
  '🐧',
  '🦉',
];
const UPPER = 'ABCDEFGHIJLMNOPRSTUVZ'.split('');
const facing = (e: string, flip: boolean): Visual => ({
  kind: 'scene',
  items: [{ e, x: 50, y: 52, s: 3.6, flip }],
});

export const cacaLetras: LearnGameDef = {
  id: 'caca-letras',
  name: 'Caça-Letras',
  howTo: 'Olhe bem e ache a figura ou a letra igual.',
  levels: 5,
  rounds: 6,
  generate(level, rng): Item {
    if (level === 1) {
      const [e, ...others] = sample(rng, FIGURES, 3);
      const { options, answer } = choices(
        rng,
        { emoji: e },
        others.map((x) => ({ emoji: x })),
        3,
      );
      return {
        mold: 'choice',
        key: `caca:fig:${e}:${[...others].sort().join('')}`,
        objective: 'ate-ei-igual-diferente',
        prompt: 'Ache a figura igual.',
        visual: { kind: 'big', text: e },
        hint: 'Olhe as orelhas, o nariz e a cor.',
        explain: 'Esta é igualzinha!',
        options,
        answer,
      };
    }
    if (level === 2) {
      const [e, other] = sample(rng, PROFILE, 2);
      const flip = rng() < 0.5;
      const { options, answer } = choices(
        rng,
        { visual: facing(e, flip) },
        [{ visual: facing(e, !flip), error: 'ei-a-espelhou' }, { visual: facing(other, flip) }],
        3,
      );
      return {
        mold: 'choice',
        key: `caca:lado:${e}:${flip ? 'e' : 'd'}:${other}`,
        objective: 'ate-ei-igual-diferente',
        prompt: 'Ache a igual, virada para o mesmo lado.',
        visual: facing(e, flip),
        hint: 'Para que lado está a cabeça (ou a frente)?',
        explain: 'Igual de verdade: a mesma figura, virada para o mesmo lado.',
        options,
        answer,
      };
    }
    if (level === 5) {
      const t = pick(rng, Object.keys(LOOKALIKE_LOWER));
      const { mirror, similar } = LOOKALIKE_LOWER[t];
      const wrong = [
        ...sample(rng, mirror, 2).map((l) => letterOpt(l, 'ei-a-espelhou')),
        ...similar.map((l) => letterOpt(l, 'ei-a-letra-parecida')),
      ];
      const { options, answer } = choices(rng, letterOpt(t), wrong, 4);
      return {
        mold: 'choice',
        key: `caca:min:${t}:${options
          .map((o) => (o.visual as { text: string }).text)
          .sort()
          .join('')}`,
        objective: 'lin-ei-letras-iguais',
        prompt: 'Ache a letra igual.',
        visual: school(t),
        hint: 'Para que lado vai a barriguinha? A perna fica em cima ou embaixo?',
        explain: `É o "${t}". Cuidado com as letras viradas!`,
        options,
        answer,
      };
    }
    const t = pick(rng, UPPER);
    const near = LOOKALIKE_UPPER[t] ?? [];
    const far = UPPER.filter((l) => l !== t && !near.includes(l) && !(LOOKALIKE_UPPER[l] ?? []).includes(t));
    const wrong =
      level === 3
        ? sample(rng, far, 2).map((l) => letterOpt(l))
        : [
            ...sample(rng, near, 2).map((l) => letterOpt(l, 'ei-a-letra-parecida')),
            letterOpt(pick(rng, far)),
          ];
    const { options, answer } = choices(rng, letterOpt(t), wrong, level === 3 ? 3 : 4);
    return {
      mold: 'choice',
      key: `caca:${level}:${t}:${options
        .map((o) => (o.visual as { text: string }).text)
        .sort()
        .join('')}`,
      objective: 'lin-ei-letras-iguais',
      prompt: 'Ache a letra igual.',
      visual: school(t),
      hint: level === 3 ? 'Passe o dedo no ar fazendo a letra.' : 'Conte os risquinhos e veja se tem curva.',
      explain: `É o "${t}".`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Meu Nome

const validName = (n?: string): n is string => !!n && /^\p{Lu}{2,10}$/u.test(n);
const MAX_LEN = [10, 4, 5, 6, 10];

function chooseName(level: number, rng: () => number, ctx: GenContext): { name: string; own: boolean } {
  if (validName(ctx.name) && !ctx.used.has(`nome:${level}:${ctx.name}`)) return { name: ctx.name, own: true };
  const pool = NAMES.filter((n) => [...n].length <= MAX_LEN[level - 1] && n !== ctx.name);
  return { name: pick(rng, pool), own: false };
}
/** Letras parecidas com as do nome (para pôr de sobra no banco). */
function extraLetters(rng: () => number, letters: string[], n: number): string[] {
  const near = shuffle(rng, [...new Set(letters.flatMap((l) => LOOKALIKE_UPPER[l] ?? []))]).filter(
    (l) => !letters.includes(l),
  );
  const rest = shuffle(
    rng,
    UPPER.filter((l) => !letters.includes(l) && !near.includes(l)),
  );
  return [...near, ...rest].slice(0, n);
}

export const meuNome: LearnGameDef = {
  id: 'meu-nome',
  name: 'Meu Nome',
  howTo: 'Ache a primeira letra e monte o nome com as letrinhas.',
  levels: 5,
  rounds: 5,
  generate(level, rng, ctx): Item {
    const { name, own } = chooseName(level, rng, ctx);
    const letters = [...name];
    const first = letters[0];
    const key = `nome:${level}:${name}`;
    const whose = own ? 'o seu nome' : `o nome ${name}`;
    if (level === 1) {
      const wrong: Option[] = [];
      const near = (LOOKALIKE_UPPER[first] ?? []).filter((l) => !letters.includes(l));
      if (near.length) wrong.push(letterOpt(pick(rng, near), 'ei-a-letra-parecida'));
      const inside = letters.filter((l) => l !== first);
      if (inside.length) wrong.push(letterOpt(pick(rng, inside), 'ei-a-outra-letra-do-nome'));
      wrong.push(...extraLetters(rng, letters, 2).map((l) => letterOpt(l)));
      const { options, answer } = choices(rng, letterOpt(first), wrong, 3);
      return {
        mold: 'choice',
        key,
        objective: 'lin-ei-nome-proprio',
        prompt: `Com que letra começa ${whose}?`,
        visual: school(name),
        hint: 'A primeira letra é a da ponta, onde a gente começa a ler.',
        explain: `${name} começa com ${first}.`,
        options,
        answer,
      };
    }
    if (level === 5) {
      const sameStart = NAMES.filter((n) => n !== name && n[0] === first);
      const wrong: Option[] = sample(rng, sameStart, 2).map((n) => letterOpt(n, 'ei-a-nome-parecido'));
      if (letters.length >= 3 && letters[1] !== letters[2]) {
        const swapped = [letters[0], letters[2], letters[1], ...letters.slice(3)].join('');
        wrong.unshift(letterOpt(swapped, 'ordem-trocada'));
      }
      wrong.push(
        ...sample(
          rng,
          NAMES.filter((n) => n !== name && n[0] !== first),
          2,
        ).map((n) => letterOpt(n)),
      );
      const { options, answer } = choices(rng, letterOpt(name), wrong, 3);
      return {
        mold: 'choice',
        key,
        objective: 'lin-ei-nome-proprio',
        prompt: own ? 'Qual destes é o seu nome?' : 'Olhe o nome e ache o igual.',
        say: own ? 'Qual destes é o seu nome?' : `Olhe bem o nome ${name}. Depois ache o igual.`,
        visual: own ? undefined : school(name),
        flashMs: own ? undefined : 3000,
        hint: `Comece pela primeira letra, o ${first}, e confira as outras.`,
        explain: `${name}: ${letters.join(' - ')}.`,
        options,
        answer,
      };
    }
    const extra = level === 2 ? 0 : level === 3 ? 2 : 3;
    return {
      mold: 'build',
      key,
      objective: 'lin-ei-nome-proprio',
      prompt: level === 4 ? `Olhe bem e monte ${whose} de memória.` : `Monte ${whose}.`,
      visual: school(name),
      flashMs: level === 4 ? 3500 : undefined,
      hint: `Comece pelo ${first}. Depois vem o ${letters[1]}.`,
      explain: `${name}: ${letters.join(' - ')}.`,
      target: letters,
      bank: [...letters, ...extraLetters(rng, letters, extra)],
    };
  },
};

// ------------------------------------------------------------------ Hora da História

type Story = { steps: string[]; words: string[] };
const st = (steps: string, words: string): Story => ({ steps: steps.split(' '), words: words.split('|') });
const STORIES: Story[][] = [
  // nível 1: a natureza muda (3 cenas)
  [
    st('🥚 🐣 🐔', 'o ovo|o pintinho nasce|vira galinha'),
    st('🪺 🐣 🐦', 'os ovos no ninho|o filhote nasce|vira passarinho'),
    st('🌰 🌱 🌳', 'a semente|o broto|a árvore'),
    st('🫘 🌱 🫛', 'o feijão plantado|o broto|a vagem'),
    st('🥚 🐛 🦋', 'o ovinho|a lagarta|a borboleta'),
    st('☁️ 🌧️ 🌈', 'a nuvem|a chuva|o arco-íris'),
    st('👶 🧒 🧑', 'o bebê|a criança|o adulto'),
    st('🌸 🍏 🍎', 'a flor|a fruta verde|a fruta madura'),
    st('🌅 ☀️ 🌙', 'o sol nasce|o dia|a noite'),
  ],
  // nível 2: o dia a dia e as coisas que a gente faz (3 cenas)
  [
    st('🥱 🪥 🎒', 'acordar|escovar os dentes|ir para a escola'),
    st('🧼 🍽️ 🪥', 'lavar as mãos|comer|escovar os dentes'),
    st('🛁 📖 😴', 'tomar banho|ouvir uma história|dormir'),
    st('🍞 🧀 🥪', 'o pão|o queijo|o sanduíche pronto'),
    st('🥚 🥣 🎂', 'os ovos|a massa misturada|o bolo pronto'),
    st('✏️ 🖍️ 🖼️', 'desenhar|pintar|o quadro pronto'),
    st('🧱 🏗️ 🏠', 'os tijolos|a obra|a casa pronta'),
    st('🫘 💧 🌱', 'plantar a semente|regar|nasce o broto'),
    st('✉️ 📮 📬', 'escrever a carta|pôr no correio|a carta chega'),
    st('🧺 🫧 👕', 'a roupa suja no cesto|lavar com sabão|a roupa limpa'),
  ],
  // nível 3 em diante: 4 cenas
  [
    st('🥚 🐣 🐥 🐔', 'o ovo|o pintinho nasce|o pintinho cresce|vira galinha'),
    st('🌰 💧 🌱 🌳', 'a semente|a chuva rega|o broto|a árvore'),
    st('🥚 🥣 🎂 🍰', 'os ovos|a massa misturada|o bolo pronto|o pedaço no prato'),
    st('🥱 🥣 🪥 🎒', 'acordar|tomar café|escovar os dentes|ir para a escola'),
    st('🍽️ 🪥 📖 😴', 'jantar|escovar os dentes|ouvir uma história|dormir'),
    st('👶 🧒 🧑 🧓', 'o bebê|a criança|o adulto|o idoso'),
    st('🌅 ☀️ 🌇 🌙', 'o sol nasce|o dia|o sol se põe|a noite'),
    st('✏️ ✉️ 📮 📬', 'escrever|fechar o envelope|pôr no correio|a carta chega'),
    st('☁️ 🌧️ ☀️ 🌈', 'as nuvens|a chuva|o sol volta|o arco-íris'),
  ],
];
const ALL_STORIES = STORIES.flat();
const tell = (s: Story) =>
  s.words.length === 3
    ? `Primeiro ${s.words[0]}, depois ${s.words[1]} e no fim ${s.words[2]}.`
    : `Primeiro ${s.words[0]}, depois ${s.words[1]}, depois ${s.words[2]} e no fim ${s.words[3]}.`;

export const horaDaHistoria: LearnGameDef = {
  id: 'hora-da-historia',
  name: 'Hora da História',
  howTo: 'Ponha as cenas na ordem: o começo, o meio e o fim.',
  levels: 5,
  rounds: 5,
  generate(level, rng): Item {
    if (level <= 3) {
      const s = pick(rng, STORIES[level - 1]);
      return {
        mold: 'order',
        key: `historia:${s.steps.join('')}`,
        objective: 'lin-ei-comeco-meio-fim',
        prompt: 'Ponha a história em ordem.',
        say: 'O que acontece primeiro? E depois? Ponha a história em ordem.',
        hint: 'Comece pelo que acontece primeiro de tudo.',
        explain: tell(s),
        pieces: s.steps.map((e) => ({ emoji: e })),
      };
    }
    const s = pick(rng, ALL_STORIES);
    const other = pick(
      rng,
      ALL_STORIES.filter((x) => !x.steps.some((e) => s.steps.includes(e))),
    );
    const big = (e: string): Visual => ({ kind: 'big', text: e });
    if (level === 4) {
      // o que vem depois?
      const last = s.steps.length - 1;
      const { options, answer } = choices(
        rng,
        { emoji: s.steps[last] },
        [{ emoji: s.steps[0], error: 'ordem-trocada' }, { emoji: pick(rng, other.steps) }],
        3,
      );
      return {
        mold: 'choice',
        key: `historia:fim:${s.steps.join('')}`,
        objective: 'lin-ei-comeco-meio-fim',
        prompt: 'Como a história termina?',
        say: 'Olhe o começo da história. O que acontece no fim?',
        visual: {
          kind: 'row',
          items: [...s.steps.slice(0, last).map(big), big('?')],
          sep: s.steps.slice(0, last).map(() => '➜'),
        },
        hint: 'Conte a história com as cenas que já estão lá. E depois?',
        explain: tell(s),
        options,
        answer,
      };
    }
    // nível 5: o que aconteceu no meio?
    const mid = int(rng, 1, s.steps.length - 2);
    const shown = s.steps.map((e, i) => (i === mid ? big('?') : big(e)));
    const wrongStep = s.steps.length > 3 ? s.steps[mid === 1 ? 2 : 1] : s.steps[s.steps.length - 1];
    const { options, answer } = choices(
      rng,
      { emoji: s.steps[mid] },
      [{ emoji: wrongStep, error: 'ordem-trocada' }, { emoji: pick(rng, other.steps) }],
      3,
    );
    return {
      mold: 'choice',
      key: `historia:meio:${mid}:${s.steps.join('')}`,
      objective: 'lin-ei-comeco-meio-fim',
      prompt: 'O que aconteceu no meio?',
      say: 'Falta uma cena no meio da história. Qual é?',
      visual: { kind: 'row', items: shown, sep: shown.slice(1).map(() => '➜') },
      hint: 'Conte do começo: o que precisa acontecer antes da próxima cena?',
      explain: tell(s),
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Qual é a Palavra?

type Riddle = { e: string; name: string; clue: string; near: string[]; cat: string };
const r = (e: string, name: string, cat: string, clue: string, near: string): Riddle => ({
  e,
  name,
  clue,
  cat,
  near: near ? near.split(' ') : [],
});
const RIDDLES: Riddle[][] = [
  // nível 1: uma pista forte (o som, a cara)
  [
    r('🐶', 'o cachorro', 'bicho', 'É um bicho que late: au-au!', '🐱'),
    r('🐱', 'o gato', 'bicho', 'É um bicho que mia: miau!', '🐶'),
    r('🐄', 'a vaca', 'bicho', 'É um bicho que faz muuu e dá leite.', '🐷'),
    r('🐸', 'o sapo', 'bicho', 'É um bicho verde que pula e faz croac.', '🐢 🐰'),
    r('🦆', 'o pato', 'bicho', 'É uma ave que nada no lago e faz quá-quá.', '🐔'),
    r('🐔', 'a galinha', 'bicho', 'É uma ave que bota ovo e faz có-có-có.', '🦆'),
    r('🐷', 'o porco', 'bicho', 'É um bicho cor-de-rosa que faz oinc-oinc.', '🐄'),
    r('🦁', 'o leão', 'bicho', 'É o bicho que ruge e tem juba.', '🐯'),
    r('🐍', 'a cobra', 'bicho', 'É um bicho comprido, sem pernas, que rasteja no chão.', '🐛'),
    r('🐘', 'o elefante', 'bicho', 'É um bicho enorme que tem tromba.', '🦒'),
    r('🦒', 'a girafa', 'bicho', 'É o bicho de pescoço mais comprido.', '🐘'),
    r('🐝', 'a abelha', 'bicho', 'É um bichinho que voa e faz mel.', '🦋'),
    r('⚽', 'a bola', 'brinquedo', 'É redonda e a gente chuta.', '🎈'),
  ],
  // nível 2: duas pistas (cor, gosto, de onde vem)
  [
    r('🍌', 'a banana', 'comida', 'É amarela e a gente descasca para comer.', '🌽 🍊'),
    r('🍉', 'a melancia', 'comida', 'É verde por fora e vermelha por dentro.', '🍎 🥒'),
    r('🥕', 'a cenoura', 'comida', 'É laranja, comprida, e o coelho adora.', '🍊'),
    r('🍦', 'o sorvete', 'comida', 'É gelado, doce e derrete no calor.', '🧊'),
    r('🧊', 'o gelo', 'natureza', 'É frio, duro e vira água quando derrete.', '🍦'),
    r('☀️', 'o sol', 'natureza', 'Brilha no céu durante o dia e esquenta.', '🌙 ⭐'),
    r('🌙', 'a lua', 'natureza', 'Aparece no céu de noite e muda de forma.', '☀️ ⭐'),
    r('🌈', 'o arco-íris', 'natureza', 'Aparece no céu depois da chuva e tem muitas cores.', '☁️'),
    r('🍎', 'a maçã', 'comida', 'É uma fruta vermelha e redonda.', '🍓 🍊'),
    r('🍞', 'o pão', 'comida', 'É feito com farinha e a gente come no café da manhã.', '🥛'),
    r('🥚', 'o ovo', 'comida', 'A galinha bota e a gente pode fritar.', '🐣'),
    r('🥛', 'o leite', 'comida', 'É branco, a gente bebe e vem da vaca.', '🧀'),
    r('🎈', 'o balão', 'brinquedo', 'É de borracha, a gente enche de ar e ele sobe.', '⚽'),
  ],
  // nível 3: para que serve
  [
    r('✂️', 'a tesoura', 'objeto', 'Serve para cortar papel.', '✏️'),
    r('🪥', 'a escova de dentes', 'objeto', 'Serve para escovar os dentes.', '🧼'),
    r('☂️', 'o guarda-chuva', 'objeto', 'Serve para não se molhar na chuva.', '🧥'),
    r('🛏️', 'a cama', 'objeto', 'É onde a gente deita para dormir.', '🛋️'),
    r('✏️', 'o lápis', 'objeto', 'Tem ponta e serve para escrever.', '✂️ 🖍️'),
    r('🔑', 'a chave', 'objeto', 'Serve para abrir a porta.', '🚪'),
    r('🧼', 'o sabonete', 'objeto', 'Faz espuma e serve para lavar as mãos.', '🪥'),
    r('🥄', 'a colher', 'objeto', 'Serve para tomar sopa.', '🍴'),
    r('🕐', 'o relógio', 'objeto', 'Serve para ver as horas.', '📅'),
    r('🚲', 'a bicicleta', 'objeto', 'Tem duas rodas e a gente pedala.', '🛵 🚗'),
    r('🧤', 'a luva', 'objeto', 'A gente veste nas mãos quando faz frio.', '🧦'),
    r('🧦', 'a meia', 'objeto', 'A gente veste nos pés, antes do sapato.', '🧤 👟'),
    r('🚒', 'o caminhão de bombeiros', 'objeto', 'É vermelho e leva quem apaga o fogo.', '🚑'),
    r('🚑', 'a ambulância', 'objeto', 'Leva as pessoas doentes para o hospital.', '🚒'),
    r('👂', 'a orelha', 'corpo', 'Serve para ouvir.', '👀'),
    r('👃', 'o nariz', 'corpo', 'Serve para sentir o cheiro.', '👄'),
    r('🦷', 'o dente', 'corpo', 'Fica dentro da boca e serve para mastigar.', '👅'),
  ],
  // nível 4: pistas que precisam ser juntadas
  [
    r('🐧', 'o pinguim', 'bicho', 'É uma ave que não voa, nada muito bem e vive no gelo.', '🐦 🦆'),
    r('🐙', 'o polvo', 'bicho', 'Vive no mar e tem oito braços.', '🐟 🦀'),
    r('🦇', 'o morcego', 'bicho', 'Voa de noite e dorme de cabeça para baixo.', '🦉 🐦'),
    r('🐢', 'a tartaruga', 'bicho', 'Anda bem devagar e tem um casco duro nas costas.', '🐌'),
    r('🦉', 'a coruja', 'bicho', 'É uma ave que fica acordada de noite e faz uh-uh.', '🦇 🐔'),
    r('🌵', 'o cacto', 'natureza', 'É uma planta com espinhos que quase não precisa de água.', '🌹 🌳'),
    r('🐪', 'o camelo', 'bicho', 'Vive no deserto e tem corcovas nas costas.', '🐴'),
    r('🦈', 'o tubarão', 'bicho', 'É um peixe grande, com muitos dentes afiados.', '🐬 🐟'),
    r('🌋', 'o vulcão', 'natureza', 'É uma montanha que solta fogo e fumaça.', '⛰️'),
    r('🍯', 'o mel', 'comida', 'É doce, grudento e as abelhas que fazem.', '🍬'),
    r('🐌', 'o caracol', 'bicho', 'É bem devagar, deixa um rastro molhado e tem concha.', '🐢'),
    r('🦓', 'a zebra', 'bicho', 'Parece um cavalo, mas tem listras pretas e brancas.', '🐴 🐯'),
  ],
];
const RIDDLE_POOL = RIDDLES.flat();
/** Figuras de outra categoria que ainda assim lembram a resposta (não entram como distrator "longe"). */
const CLASH: Record<string, string[]> = {
  '🐝': ['🍯'],
  '🍯': ['🐝'],
  '🐄': ['🥛'],
  '🥛': ['🐄'],
  '🐔': ['🥚'],
  '🥚': ['🐔'],
  '🦈': ['🦷'],
};

export const qualEAPalavra: LearnGameDef = {
  id: 'qual-e-a-palavra',
  name: 'Qual é a Palavra?',
  howTo: 'Escute a adivinha e toque na figura certa.',
  levels: 4,
  rounds: 6,
  generate(level, rng): Item {
    const q = pick(rng, RIDDLES[level - 1]);
    const near = sample(rng, q.near, 2).map((e) => ({ emoji: e, error: 'ei-a-uma-pista' }));
    const far = sample(
      rng,
      RIDDLE_POOL.filter((x) => x.cat !== q.cat && !(CLASH[q.e] ?? []).includes(x.e)),
      2,
    ).map((x) => ({ emoji: x.e }));
    const total = level === 1 ? 2 : 3;
    const { options, answer } = choices(
      rng,
      { emoji: q.e },
      level === 1 ? [...near.slice(0, 1), ...far] : [...near, ...far],
      total,
    );
    return {
      mold: 'choice',
      key: `adivinha:${q.e}`,
      objective: 'lin-ei-adivinhas',
      prompt: q.clue,
      say: `Adivinhe: ${q.clue}`,
      hint: 'Escute de novo. Qual figura tem tudo o que a adivinha falou?',
      explain: `É ${q.name}! ${q.clue}`,
      options,
      answer,
    };
  },
};

export const EI_A_LIN: LearnGameDef[] = [
  somInicial,
  rimasDoGuara,
  palmasDasSilabas,
  cacaLetras,
  meuNome,
  horaDaHistoria,
  qualEAPalavra,
];
