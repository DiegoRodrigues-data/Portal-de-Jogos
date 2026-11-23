// Idiomas de ouvido (4 e 5 anos): ouvir uma palavra em inglês ou espanhol e tocar a figura;
// seguir comandos em inglês tocando a parte do corpo ("Guará Mandou"). Sem leitura: as opções
// são só figuras e a palavra vem pela voz (`say`). Precisam da narração (needsVoice na ficha).
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option } from '../../types';
import { cap, fresh } from './util';

type Lang = 'en' | 'es';
type Cat = 'cores' | 'bichos' | 'comidas';
/** Uma palavra: figura, nome em português, em inglês e em espanhol (com artigo). */
type Word = { e: string; pt: string; en: string; es: string; art: 'el' | 'la' | 'los' | 'las' };

const W = (e: string, pt: string, en: string, es: string, art: Word['art'] = 'el'): Word => ({
  e,
  pt,
  en,
  es,
  art,
});

export const WORDS: Record<Cat, Word[]> = {
  cores: [
    W('❤️', 'vermelho', 'red', 'rojo'),
    W('🧡', 'laranja', 'orange', 'naranja'),
    W('💛', 'amarelo', 'yellow', 'amarillo'),
    W('💚', 'verde', 'green', 'verde'),
    W('💙', 'azul', 'blue', 'azul'),
    W('💜', 'roxo', 'purple', 'morado'),
    W('🤎', 'marrom', 'brown', 'marrón'),
    W('🖤', 'preto', 'black', 'negro'),
    W('🤍', 'branco', 'white', 'blanco'),
    W('🩷', 'rosa', 'pink', 'rosa'),
    W('🩶', 'cinza', 'gray', 'gris'),
  ],
  bichos: [
    W('🐶', 'cachorro', 'dog', 'perro'),
    W('🐱', 'gato', 'cat', 'gato'),
    W('🐮', 'vaca', 'cow', 'vaca', 'la'),
    W('🐷', 'porco', 'pig', 'cerdo'),
    W('🐴', 'cavalo', 'horse', 'caballo'),
    W('🐔', 'galinha', 'chicken', 'gallina', 'la'),
    W('🦆', 'pato', 'duck', 'pato'),
    W('🐟', 'peixe', 'fish', 'pez'),
    W('🐦', 'passarinho', 'bird', 'pájaro'),
    W('🐸', 'sapo', 'frog', 'rana', 'la'),
    W('🐰', 'coelho', 'rabbit', 'conejo'),
    W('🐭', 'rato', 'mouse', 'ratón'),
    W('🐻', 'urso', 'bear', 'oso'),
    W('🦁', 'leão', 'lion', 'león'),
    W('🐘', 'elefante', 'elephant', 'elefante'),
    W('🐒', 'macaco', 'monkey', 'mono'),
    W('🐑', 'ovelha', 'sheep', 'oveja', 'la'),
    W('🐢', 'tartaruga', 'turtle', 'tortuga', 'la'),
    W('🐍', 'cobra', 'snake', 'serpiente', 'la'),
    W('🦋', 'borboleta', 'butterfly', 'mariposa', 'la'),
    W('🐝', 'abelha', 'bee', 'abeja', 'la'),
    W('🐥', 'pintinho', 'chick', 'pollito'),
  ],
  comidas: [
    W('🍎', 'maçã', 'apple', 'manzana', 'la'),
    W('🍌', 'banana', 'banana', 'plátano'),
    W('🍇', 'uvas', 'grapes', 'uvas', 'las'),
    W('🍓', 'morango', 'strawberry', 'fresa', 'la'),
    W('🍊', 'laranja', 'orange', 'naranja', 'la'),
    W('🍉', 'melancia', 'watermelon', 'sandía', 'la'),
    W('🍍', 'abacaxi', 'pineapple', 'piña', 'la'),
    W('🍐', 'pera', 'pear', 'pera', 'la'),
    W('🍋', 'limão', 'lemon', 'limón'),
    W('🥕', 'cenoura', 'carrot', 'zanahoria', 'la'),
    W('🍞', 'pão', 'bread', 'pan'),
    W('🧀', 'queijo', 'cheese', 'queso'),
    W('🥚', 'ovo', 'egg', 'huevo'),
    W('🥛', 'leite', 'milk', 'leche', 'la'),
    W('🍪', 'biscoito', 'cookie', 'galleta', 'la'),
    W('🍦', 'sorvete', 'ice cream', 'helado'),
    W('🍕', 'pizza', 'pizza', 'pizza', 'la'),
    W('🌽', 'milho', 'corn', 'maíz'),
    W('🍅', 'tomate', 'tomato', 'tomate'),
    W('🍚', 'arroz', 'rice', 'arroz'),
    W('🍰', 'bolo', 'cake', 'pastel'),
    W('🥔', 'batata', 'potato', 'papa', 'la'),
  ],
};

/** Números de 1 a 6 (o cartão mostra a quantidade). */
const NUMBERS: Record<Lang, string[]> = {
  en: ['one', 'two', 'three', 'four', 'five', 'six'],
  es: ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'],
};
const NUM_PT = ['um', 'dois', 'três', 'quatro', 'cinco', 'seis'];
const NUM_EMOJI = ['⭐', '🍎', '🐞', '🎈', '🐟', '🌸'];

/** Pares de palavras de som parecido (pela figura): distrator com o erro "som parecido". */
const SIMILAR: Record<Lang, [string, string][]> = {
  en: [
    ['🖤', '💙'], // black / blue
    ['💚', '🩶'], // green / gray
    ['🩷', '💜'], // pink / purple
    ['🦆', '🐶'], // duck / dog
    ['🐴', '🐭'], // horse / mouse
    ['🐱', '🐮'], // cat / cow
    ['🐝', '🐻'], // bee / bear
    ['🐸', '🐟'], // frog / fish
    ['🍚', '🍦'], // rice / ice cream
    ['🍰', '🍪'], // cake / cookie
    ['🍐', '🥔'], // pear / potato
  ],
  es: [
    ['❤️', '🩷'], // rojo / rosa
    ['💜', '🤎'], // morado / marrón
    ['🐱', '🦆'], // gato / pato
    ['🐸', '🐭'], // rana / ratón
    ['🐻', '🐒'], // oso / mono
    ['🐟', '🦆'], // pez / pato
    ['🍐', '🍍'], // pera / piña
    ['🍎', '🍊'], // manzana / naranja
    ['🍞', '🥔'], // pan / papa
    ['🧀', '🥚'], // queso / huevo
  ],
};
const similarTo = (lang: Lang, e: string) =>
  SIMILAR[lang].flatMap(([a, b]) => (a === e ? [b] : b === e ? [a] : []));

const LANG_PT: Record<Lang, string> = { en: 'inglês', es: 'espanhol' };

/** O que a voz fala: a palavra duas vezes, numa frase curta no idioma. */
function sayWord(lang: Lang, w: Word, cat: Cat): string {
  if (lang === 'en') return `${cap(w.en)}! Touch ${cat === 'cores' ? '' : 'the '}${w.en}!`;
  return `¡${cap(w.es)}! ¡Toca ${w.art} ${w.es}!`;
}

const HINT: Record<Cat, string> = {
  cores: 'Ouça de novo: é o nome de uma cor. Olhe todas antes de tocar.',
  bichos: 'Ouça de novo: é o nome de um bicho. Olhe todos antes de tocar.',
  comidas: 'Ouça de novo: é uma coisa de comer. Olhe todas antes de tocar.',
};

function wordItem(
  lang: Lang,
  cat: Cat,
  total: number,
  rng: () => number,
  ctx: Parameters<LearnGameDef['generate']>[2],
): Item {
  const list = WORDS[cat];
  const w = fresh(rng, list, (x) => `ouvir-${lang}:${x.e}`, ctx);
  const word = w[lang];
  // distratores: primeiro os de som parecido; nunca outra figura com o mesmo nome no idioma
  const sim = similarTo(lang, w.e)
    .map((e) => list.find((x) => x.e === e))
    .filter((x): x is Word => !!x && x[lang] !== word);
  const others = shuffle(
    rng,
    list.filter((x) => x.e !== w.e && x[lang] !== word && !sim.includes(x)),
  );
  const wrong: Option[] = [
    ...sim.map((x) => ({ emoji: x.e, error: 'ei-b-som-parecido' })),
    ...others.map((x) => ({ emoji: x.e })),
  ];
  return {
    mold: 'choice',
    key: `ouvir-${lang}:${w.e}`,
    objective: lang === 'en' ? 'idi-ei-ingles-palavras' : 'idi-ei-espanhol-palavras',
    prompt: 'Ouça e toque a figura certa.',
    say: sayWord(lang, w, cat),
    visual: { kind: 'big', text: '🐺🔊' },
    hint: HINT[cat],
    explain: `Em ${LANG_PT[lang]}, "${word}" quer dizer ${w.pt}.`,
    ...choices(rng, { emoji: w.e }, wrong, total),
  };
}

function numberItem(lang: Lang, rng: () => number, ctx: Parameters<LearnGameDef['generate']>[2]): Item {
  const n = fresh(rng, [1, 2, 3, 4, 5, 6], (x) => `ouvir-${lang}:n${x}`, ctx);
  const emoji = pick(rng, NUM_EMOJI);
  const card = (k: number): Option => ({ visual: { kind: 'emojis', emoji, count: k, layout: 'dice' } });
  const near = shuffle(
    rng,
    [1, 2, 3, 4, 5, 6].filter((k) => k !== n),
  ).sort((a, b) => Math.abs(a - n) - Math.abs(b - n));
  const word = NUMBERS[lang][n - 1];
  return {
    mold: 'choice',
    key: `ouvir-${lang}:n${n}`,
    objective: lang === 'en' ? 'idi-ei-ingles-palavras' : 'idi-ei-espanhol-palavras',
    prompt: 'Ouça o número e toque no cartão certo.',
    say: lang === 'en' ? `${cap(word)}! Touch ${word}!` : `¡${cap(word)}! ¡Toca el ${word}!`,
    visual: { kind: 'big', text: '🐺🔊' },
    hint: 'Ouça de novo e conte as figuras de cada cartão.',
    explain: `Em ${LANG_PT[lang]}, "${word}" quer dizer ${NUM_PT[n - 1]}.`,
    ...choices(rng, card(n), near.slice(0, 2).map(card), 3),
  };
}

function ouvirETocar(lang: Lang): LearnGameDef {
  return {
    id: lang === 'en' ? 'ouca-e-toque-ingles' : 'ouca-e-toque-espanhol',
    name: lang === 'en' ? 'Ouça e Toque: Inglês' : 'Ouça e Toque: Espanhol',
    howTo: `Ouça a palavra em ${LANG_PT[lang]} e toque na figura.`,
    levels: 5,
    rounds: 6,
    scene: 'sala',
    generate(level, rng, ctx) {
      if (level === 1) return wordItem(lang, 'cores', 3, rng, ctx);
      if (level === 2) return wordItem(lang, 'bichos', 3, rng, ctx);
      if (level === 3) return wordItem(lang, 'comidas', 3, rng, ctx);
      if (level === 4) return numberItem(lang, rng, ctx);
      // nível 5: tudo misturado, com 4 figuras da mesma categoria
      const cat = pick(rng, ['cores', 'bichos', 'comidas', 'bichos', 'comidas'] as const);
      return wordItem(lang, cat, 4, rng, ctx);
    },
  };
}

export const oucaEToqueIngles = ouvirETocar('en');
export const oucaEToqueEspanhol = ouvirETocar('es');

// ------------------------------------------------------------------ Guará Mandou

type Cmd = { e: string; pt: string; en: string; kind: 'rosto' | 'corpo' | 'acao' };
const C = (e: string, kind: Cmd['kind'], en: string, pt: string): Cmd => ({ e, kind, en, pt });

export const COMMANDS: Cmd[] = [
  C('👃', 'rosto', 'Touch your nose!', 'toque o nariz'),
  C('👀', 'rosto', 'Touch your eyes!', 'toque os olhos'),
  C('👂', 'rosto', 'Touch your ears!', 'toque as orelhas'),
  C('👄', 'rosto', 'Touch your mouth!', 'toque a boca'),
  C('👅', 'rosto', 'Show your tongue!', 'mostre a língua'),
  C('🦷', 'rosto', 'Show your teeth!', 'mostre os dentes'),
  C('✋', 'corpo', 'Show your hand!', 'mostre a mão'),
  C('🦶', 'corpo', 'Touch your foot!', 'toque o pé'),
  C('🦵', 'corpo', 'Touch your leg!', 'toque a perna'),
  C('💪', 'corpo', 'Show your arm!', 'mostre o braço'),
  C('☝️', 'corpo', 'Show one finger!', 'mostre um dedo'),
  C('👏', 'acao', 'Clap your hands!', 'bata palmas'),
  C('👋', 'acao', 'Wave hello!', 'dê tchauzinho'),
  C('👍', 'acao', 'Thumbs up!', 'faça joinha'),
  C('😘', 'acao', 'Blow a kiss!', 'mande um beijo'),
  C('😴', 'acao', 'Go to sleep!', 'finja que está dormindo'),
  C('😄', 'acao', 'Smile!', 'dê um sorriso'),
  C('🤞', 'acao', 'Cross your fingers!', 'cruze os dedos'),
  C('🙋', 'acao', 'Raise your hand!', 'levante a mão'),
  C('🤫', 'acao', 'Shh! Be quiet!', 'faça silêncio'),
  C('💃', 'acao', 'Dance!', 'dance'),
  C('🏃', 'acao', 'Run!', 'corra'),
  C('🏊', 'acao', 'Swim!', 'nade'),
];
const STATUE = '🗿';

export const guaraMandou: LearnGameDef = {
  id: 'guara-mandou',
  name: 'Guará Mandou',
  howTo: 'O Guará fala em inglês: faça com o corpo e toque na figura.',
  levels: 4,
  rounds: 6,
  scene: 'cerrado',
  generate(level, rng, ctx) {
    if (level <= 3) {
      const kind = level === 1 ? 'rosto' : level === 2 ? 'corpo' : 'acao';
      const pool = COMMANDS.filter((c) => c.kind === kind);
      const c = fresh(rng, pool, (x) => `mandou:${x.e}`, ctx);
      // no nível 2 o distrator pode ser do rosto também (parte do corpo do mesmo jeito)
      const wrongPool = level === 2 ? COMMANDS.filter((x) => x.kind !== 'acao') : pool;
      const wrong = sample(
        rng,
        wrongPool.filter((x) => x.e !== c.e),
        level === 3 ? 3 : 2,
      ).map((x) => ({ emoji: x.e }));
      return {
        mold: 'choice',
        key: `mandou:${c.e}`,
        objective: 'idi-ei-ingles-corpo',
        prompt: 'Ouça o Guará, faça e toque a figura.',
        say: c.en,
        visual: { kind: 'big', text: '🐺' },
        hint: 'Ouça de novo e faça com o seu corpo primeiro.',
        explain: `"${c.en}" quer dizer: ${c.pt}.`,
        ...choices(rng, { emoji: c.e }, wrong, level === 3 ? 4 : 3),
      };
    }
    // nível 4: só vale quando o Guará manda ("Guará says")
    const c = pick(rng, COMMANDS);
    const says = int(rng, 0, 2) > 0;
    const others = sample(
      rng,
      COMMANDS.filter((x) => x.e !== c.e),
      2,
    ).map((x) => ({ emoji: x.e }));
    const statue: Option = { emoji: STATUE };
    const say = says ? `Guará says: ${c.en.charAt(0).toLowerCase()}${c.en.slice(1)}` : c.en;
    return {
      mold: 'choice',
      key: `mandou:${says ? 'sim' : 'nao'}:${c.e}`,
      objective: says ? 'idi-ei-ingles-corpo' : 'ate-ei-parar-na-hora',
      prompt: 'Só vale se o Guará mandar! Se não, estátua 🗿.',
      say,
      visual: { kind: 'big', text: '🐺' },
      hint: 'Ele disse "Guará says"? Se não disse, fique parado como estátua.',
      explain: says
        ? `Ele disse "Guará says": então vale! "${c.en}" quer dizer: ${c.pt}.`
        : `Ele não disse "Guará says"! Então a gente fica parado, como estátua 🗿.`,
      ...(says
        ? choices(rng, { emoji: c.e }, [...others, statue], 4)
        : choices(rng, statue, [{ emoji: c.e, error: 'ei-b-sem-guara-mandou' }, ...others], 4)),
    };
  },
};
