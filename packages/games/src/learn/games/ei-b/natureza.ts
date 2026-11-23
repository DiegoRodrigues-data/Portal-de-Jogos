// Natureza e mundo (4 e 5 anos): bichos do Cerrado, dia e noite, roupa para o tempo, a horta,
// os cinco sentidos e as palavras de posição. Tudo com figura; o enunciado é curto e lido pela voz.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { GenContext, Item, LearnGameDef, Option, SortItem, Visual } from '../../types';
import { fresh } from './util';

// ------------------------------------------------------------------ Bichos do Cerrado

type Home = 'campo' | 'mata' | 'buraco' | 'agua' | 'palmeira';
type Food = 'carne' | 'peixe' | 'insetos' | 'nectar' | 'capim' | 'frutas' | 'coquinhos' | 'ratinhos';

const HOMES: Record<Home, { e: string; text: string; say: string }> = {
  campo: { e: '🌾', text: 'campo', say: 'no campo aberto' },
  mata: { e: '🌳', text: 'mata', say: 'na mata, entre as árvores' },
  buraco: { e: '🕳️', text: 'toca', say: 'num buraco no chão' },
  agua: { e: '💧', text: 'rio', say: 'na água dos rios e lagoas' },
  palmeira: { e: '🌴', text: 'palmeira', say: 'no oco das palmeiras' },
};
const FOODS: Record<Food, { e: string; text: string }> = {
  carne: { e: '🥩', text: 'carne' },
  peixe: { e: '🐟', text: 'peixes' },
  insetos: { e: '🦗', text: 'insetos' },
  nectar: { e: '🌸', text: 'néctar' },
  capim: { e: '🌿', text: 'capim' },
  frutas: { e: '🍎', text: 'frutas' },
  coquinhos: { e: '🌰', text: 'coquinhos' },
  ratinhos: { e: '🐭', text: 'ratinhos' },
};

type Bicho = {
  id: string;
  e: string;
  /** Nome com artigo ("a onça-pintada"). */
  nome: string;
  home?: Home;
  /** Lugares onde ele NÃO mora (distratores seguros). */
  notHome?: Home[];
  food?: Food;
  /** Comidas que ele NÃO come (distratores seguros). */
  notFood?: Food[];
  /** Fato curto e correto, mostrado na explicação. */
  fact: string;
};

export const BICHOS: Bicho[] = [
  {
    id: 'lobo',
    e: '🐺',
    nome: 'o lobo-guará',
    home: 'campo',
    notHome: ['agua', 'palmeira', 'buraco'],
    food: 'frutas',
    notFood: ['nectar', 'capim', 'peixe'],
    fact: 'O lobo-guará vive no campo aberto e adora a fruta-do-lobo, a lobeira.',
  },
  {
    id: 'onca',
    e: '🐆',
    nome: 'a onça-pintada',
    home: 'mata',
    notHome: ['buraco', 'palmeira'],
    food: 'carne',
    notFood: ['nectar', 'capim', 'coquinhos', 'frutas'],
    fact: 'A onça-pintada vive na mata perto dos rios e caça outros bichos.',
  },
  {
    id: 'coruja',
    e: '🦉',
    nome: 'a coruja-buraqueira',
    home: 'buraco',
    notHome: ['agua', 'palmeira', 'mata'],
    food: 'insetos',
    notFood: ['capim', 'nectar', 'coquinhos', 'frutas'],
    fact: 'A coruja-buraqueira mora num buraco no chão e come muitos insetos.',
  },
  {
    id: 'arara',
    e: '🦜',
    nome: 'a arara-canindé',
    home: 'palmeira',
    notHome: ['buraco', 'agua'],
    food: 'coquinhos',
    notFood: ['carne', 'peixe', 'ratinhos'],
    fact: 'A arara-canindé faz o ninho no oco das palmeiras e quebra coquinhos com o bico forte.',
  },
  {
    id: 'jacare',
    e: '🐊',
    nome: 'o jacaré',
    home: 'agua',
    notHome: ['palmeira', 'buraco'],
    food: 'peixe',
    notFood: ['nectar', 'capim', 'coquinhos', 'frutas'],
    fact: 'O jacaré vive nos rios e lagoas e come peixes.',
  },
  {
    id: 'veado',
    e: '🦌',
    nome: 'o veado-campeiro',
    home: 'campo',
    notHome: ['agua', 'palmeira', 'buraco'],
    food: 'capim',
    notFood: ['carne', 'peixe', 'insetos', 'ratinhos'],
    fact: 'O veado-campeiro vive no campo aberto e come capim e folhas.',
  },
  {
    id: 'macaco',
    e: '🐒',
    nome: 'o macaco-prego',
    home: 'mata',
    notHome: ['agua', 'buraco', 'campo'],
    fact: 'O macaco-prego vive nas árvores e usa pedras para quebrar coquinhos!',
  },
  {
    id: 'teiu',
    e: '🦎',
    nome: 'o teiú',
    home: 'buraco',
    notHome: ['agua', 'palmeira'],
    fact: 'O teiú é um lagarto grande que cava tocas no chão, como o tatu.',
  },
  {
    id: 'formiga',
    e: '🐜',
    nome: 'a formiga',
    home: 'buraco',
    notHome: ['agua', 'palmeira'],
    fact: 'As formigas vivem no formigueiro, com túneis debaixo da terra. O tamanduá-bandeira adora comê-las!',
  },
  {
    id: 'peixe',
    e: '🐟',
    nome: 'o peixe',
    home: 'agua',
    notHome: ['campo', 'buraco', 'palmeira'],
    fact: 'Os peixes, como o lambari, vivem nos rios e lagoas do Cerrado.',
  },
  {
    id: 'sapo',
    e: '🐸',
    nome: 'o sapo-cururu',
    food: 'insetos',
    notFood: ['capim', 'coquinhos', 'frutas', 'nectar'],
    fact: 'O sapo-cururu pega insetos com a língua comprida.',
  },
  {
    id: 'abelha',
    e: '🐝',
    nome: 'a abelha',
    food: 'nectar',
    notFood: ['carne', 'peixe', 'coquinhos', 'ratinhos'],
    fact: 'A abelha visita as flores e faz mel com o néctar.',
  },
  {
    id: 'borboleta',
    e: '🦋',
    nome: 'a borboleta',
    food: 'nectar',
    notFood: ['carne', 'peixe', 'coquinhos', 'ratinhos'],
    fact: 'A borboleta bebe o néctar das flores com uma tromba enroladinha.',
  },
  {
    id: 'cascavel',
    e: '🐍',
    nome: 'a cascavel',
    food: 'ratinhos',
    notFood: ['frutas', 'capim', 'nectar', 'coquinhos'],
    fact: 'A cascavel come ratos e chacoalha o guizo do rabo para avisar: fique longe!',
  },
];

/** Bichos de outros lugares do mundo (para separar dos do Cerrado). */
const LONGE: { e: string; nome: string }[] = [
  { e: '🐧', nome: 'pinguim' },
  { e: '🐻‍❄️', nome: 'urso-polar' },
  { e: '🦘', nome: 'canguru' },
  { e: '🐘', nome: 'elefante' },
  { e: '🦒', nome: 'girafa' },
  { e: '🐪', nome: 'camelo' },
  { e: '🐼', nome: 'panda' },
  { e: '🦁', nome: 'leão' },
  { e: '🐨', nome: 'coala' },
  { e: '🦓', nome: 'zebra' },
  { e: '🦛', nome: 'hipopótamo' },
  { e: '🦏', nome: 'rinoceronte' },
];
const CERRADO_SORT = [...BICHOS.map((b) => b.e), '🐢'];

function bichoCasa(rng: () => number, ctx: GenContext): Item {
  const list = BICHOS.filter((b) => b.home);
  const b = fresh(rng, list, (x) => `cerrado:casa:${x.id}`, ctx);
  const h = HOMES[b.home!];
  const wrong = shuffle(rng, b.notHome!).map((k) => ({ emoji: HOMES[k].e, text: HOMES[k].text }));
  return {
    mold: 'choice',
    key: `cerrado:casa:${b.id}`,
    objective: 'cie-ei-bichos-cerrado',
    prompt: `Onde mora ${b.nome}?`,
    visual: { kind: 'big', text: b.e },
    hint: 'Ele voa, nada ou anda? Onde ele se esconde e faz o ninho?',
    explain: b.fact,
    ...choices(rng, { emoji: h.e, text: h.text }, wrong, 3),
  };
}

function bichoComida(rng: () => number, ctx: GenContext): Item {
  const list = BICHOS.filter((b) => b.food);
  const b = fresh(rng, list, (x) => `cerrado:come:${x.id}`, ctx);
  const f = FOODS[b.food!];
  const wrong = shuffle(rng, b.notFood!).map((k) => ({ emoji: FOODS[k].e, text: FOODS[k].text }));
  return {
    mold: 'choice',
    key: `cerrado:come:${b.id}`,
    objective: 'cie-ei-bichos-cerrado',
    prompt: `O que ${b.nome} come?`,
    visual: { kind: 'big', text: b.e },
    hint: 'Olhe a boca dele: tem bico, dentes afiados ou língua comprida?',
    explain: b.fact,
    ...choices(rng, { emoji: f.e, text: f.text }, wrong, 3),
  };
}

function bichoQuemSou(rng: () => number, ctx: GenContext): Item {
  const both = BICHOS.filter((b) => b.home && b.food);
  const b = fresh(rng, both, (x) => `cerrado:quem:${x.id}`, ctx);
  // distratores: de preferência quem acerta só uma das pistas (mora igual ou come igual)
  // só bichos que sabidamente não batem com as duas pistas (diferem em algo que conhecemos)
  const others = BICHOS.filter(
    (x) => x.id !== b.id && ((!!x.home && x.home !== b.home) || (!!x.food && x.food !== b.food)),
  );
  const half = shuffle(
    rng,
    others.filter((x) => x.home === b.home || x.food === b.food),
  );
  const rest = shuffle(
    rng,
    others.filter((x) => !half.includes(x)),
  );
  const wrong: Option[] = [
    ...half.slice(0, 1).map((x) => ({ emoji: x.e, error: 'ei-b-uma-pista' })),
    ...rest.map((x) => ({ emoji: x.e })),
  ];
  return {
    mold: 'choice',
    key: `cerrado:quem:${b.id}`,
    objective: 'cie-ei-bichos-cerrado',
    prompt: 'Mora aqui e come isto. Quem é?',
    visual: {
      kind: 'row',
      items: [
        { kind: 'big', text: HOMES[b.home!].e },
        { kind: 'big', text: FOODS[b.food!].e },
      ],
      sep: ['+'],
    },
    hint: `Ele mora ${HOMES[b.home!].say}. Quem come ${FOODS[b.food!].text}?`,
    explain: b.fact,
    ...choices(rng, { emoji: b.e }, wrong, 3),
  };
}

function bichoSeparar(rng: () => number): SortItem {
  const n = int(rng, 2, 3);
  const aqui = sample(rng, CERRADO_SORT, n);
  const fora = sample(rng, LONGE, n);
  const things = shuffle(rng, [
    ...aqui.map((e) => ({ emoji: e, bin: 0 })),
    ...fora.map((x) => ({ emoji: x.e, bin: 1 })),
  ]);
  return {
    mold: 'sort',
    key: `cerrado:separa:${[...aqui, ...fora.map((x) => x.e)].sort().join('')}`,
    objective: 'cie-ei-bichos-cerrado',
    prompt: 'Quem mora no Cerrado? Quem mora longe?',
    hint: 'No Cerrado não tem neve nem deserto. Pense no lobo-guará e nos vizinhos dele.',
    explain: `Moram longe daqui: ${fora.map((x) => x.nome).join(', ')}.`,
    bins: [
      { emoji: '🌾', text: 'Cerrado' },
      { emoji: '🌍', text: 'Longe' },
    ],
    things,
  };
}

export const bichosDoCerrado: LearnGameDef = {
  id: 'bichos-do-cerrado',
  name: 'Bichos do Cerrado',
  howTo: 'Descubra onde cada bicho do Cerrado mora e o que ele come.',
  levels: 4,
  rounds: 6,
  scene: 'cerrado',
  generate(level, rng, ctx) {
    if (level === 1) return bichoCasa(rng, ctx);
    if (level === 2) return bichoComida(rng, ctx);
    if (level === 3) return bichoQuemSou(rng, ctx);
    return bichoSeparar(rng);
  },
};

// ------------------------------------------------------------------ Dia e Noite

const DIA = ['🐓', '🌻', '🦋', '🐝', '🕶️', '🏖️', '🛝', '🌈', '🥣', '🏫', '🪁'];
const NOITE = ['😴', '🛌', '⭐', '🦉', '🦇', '🦗', '🌌', '🔦', '🌛'];

/** A rotina do dia, na ordem, com o céu e o sol mostrando a hora. */
type Momento = { e: string; nome: string; sky: 'day' | 'night'; sol?: [number, number] };
const ROTINA: Momento[] = [
  { e: '🥱', nome: 'acordar', sky: 'day', sol: [18, 72] },
  { e: '🥣', nome: 'tomar café da manhã', sky: 'day', sol: [24, 55] },
  { e: '🍽️', nome: 'almoçar', sky: 'day', sol: [50, 20] },
  { e: '🛝', nome: 'brincar à tarde', sky: 'day', sol: [78, 50] },
  { e: '🍲', nome: 'jantar', sky: 'night' },
  { e: '😴', nome: 'dormir', sky: 'night' },
];
const momento = (m: Momento): Option => ({
  visual: {
    kind: 'scene',
    sky: m.sky,
    items: [
      m.sky === 'day' ? { e: '☀️', x: m.sol![0], y: m.sol![1], s: 1.3 } : { e: '🌙', x: 72, y: 24, s: 1.3 },
      ...(m.sky === 'night' ? [{ e: '⭐', x: 30, y: 18, s: 0.7 }] : []),
      { e: m.e, x: 50, y: 66, s: 2.4 },
    ],
  },
});

function diaNoiteSort(rng: () => number, n: number): SortItem {
  const d = sample(rng, DIA, n);
  const k = sample(rng, NOITE, n);
  return {
    mold: 'sort',
    key: `dianoite:${[...d, ...k].sort().join('')}`,
    objective: 'cie-ei-dia-noite',
    prompt: 'Isto é de dia ou de noite?',
    hint: 'De dia o sol brilha e a gente brinca. De noite tem lua, estrelas e hora de dormir.',
    bins: [
      { emoji: '☀️', text: 'Dia' },
      { emoji: '🌙', text: 'Noite' },
    ],
    things: shuffle(rng, [...d.map((e) => ({ emoji: e, bin: 0 })), ...k.map((e) => ({ emoji: e, bin: 1 }))]),
  };
}

function rotinaOrder(rng: () => number, n: number): Item {
  const idx = sample(
    rng,
    ROTINA.map((_, i) => i),
    n,
  ).sort((a, b) => a - b);
  const steps = idx.map((i) => ROTINA[i]);
  return {
    mold: 'order',
    key: `rotina:${idx.join('')}`,
    objective: 'soc-ei-rotina',
    prompt: 'O que vem primeiro? Ponha o dia em ordem.',
    hint: 'Olhe o céu: o sol nasce de manhã, sobe no almoço e a lua chega de noite.',
    explain: steps.map((s) => s.nome).join(', depois ') + '.',
    pieces: steps.map(momento),
  };
}

export const diaENoite: LearnGameDef = {
  id: 'dia-e-noite',
  name: 'Dia e Noite',
  howTo: 'Separe o que é de dia e de noite e ponha o dia em ordem.',
  levels: 4,
  rounds: 5,
  scene: 'ceu',
  generate(level, rng) {
    if (level === 1) return diaNoiteSort(rng, 2);
    if (level === 2) return diaNoiteSort(rng, 3);
    if (level === 3) {
      return rotinaOrder(rng, 3);
    }
    return rotinaOrder(rng, int(rng, 4, 5));
  },
};

// ------------------------------------------------------------------ Que Roupa Eu Uso?

type Tempo = 'sol' | 'chuva' | 'frio';
const TEMPO: Record<Tempo, { e: string; text: string; no: string; scene: (v: number) => Visual }> = {
  sol: {
    e: '☀️',
    text: 'sol',
    no: 'No sol',
    scene: (v) => ({
      kind: 'scene',
      sky: 'day',
      ground: true,
      items: [
        { e: '☀️', x: 78, y: 22, s: 1.8 },
        { e: ['🌻', '🌴', '🏖️'][v % 3], x: 24, y: 66, s: 1.6 },
        { e: '🥵', x: 55, y: 62, s: 1.4 },
      ],
    }),
  },
  chuva: {
    e: '🌧️',
    text: 'chuva',
    no: 'Na chuva',
    scene: (v) => ({
      kind: 'scene',
      sky: 'day',
      ground: true,
      items: [
        { e: '🌧️', x: 30, y: 20, s: 1.7 },
        { e: '🌧️', x: 70, y: 24, s: 1.5 },
        { e: '💧', x: 42, y: 50, s: 0.8 },
        { e: '💧', x: 64, y: 56, s: 0.8 },
        { e: ['🐸', '🌂', '🐌'][v % 3], x: 28, y: 72, s: 1.2 },
      ],
    }),
  },
  frio: {
    e: '🥶',
    text: 'frio',
    no: 'No frio',
    scene: (v) => ({
      kind: 'scene',
      sky: 'day',
      ground: true,
      items: [
        { e: '🌬️', x: 26, y: 26, s: 1.6 },
        { e: '❄️', x: 70, y: 20, s: 1 },
        { e: '❄️', x: 82, y: 44, s: 0.7 },
        { e: '🥶', x: 55, y: 62, s: 1.4 },
        { e: ['🍂', '⛄', '☕'][v % 3], x: 24, y: 72, s: 1.1 },
      ],
    }),
  },
};
type Roupa = { e: string; nome: string; para: Tempo[] };
export const ROUPAS: Roupa[] = [
  { e: '🩳', nome: 'bermuda', para: ['sol'] },
  { e: '🕶️', nome: 'óculos escuros', para: ['sol'] },
  { e: '🧢', nome: 'boné', para: ['sol'] },
  { e: '🩴', nome: 'chinelo', para: ['sol'] },
  { e: '👒', nome: 'chapéu de sol', para: ['sol'] },
  { e: '🎽', nome: 'regata', para: ['sol'] },
  { e: '☂️', nome: 'guarda-chuva', para: ['chuva'] },
  { e: '🌂', nome: 'guarda-chuva', para: ['chuva'] },
  { e: '🥾', nome: 'bota', para: ['chuva', 'frio'] },
  { e: '🧥', nome: 'casaco', para: ['chuva', 'frio'] },
  { e: '🧣', nome: 'cachecol', para: ['frio'] },
  { e: '🧤', nome: 'luvas', para: ['frio'] },
];
const OPOSTO: Record<Tempo, Tempo | null> = { sol: 'frio', frio: 'sol', chuva: null };

function roupaParaTempo(rng: () => number, ctx: GenContext): Item {
  const t = pick(rng, ['sol', 'chuva', 'frio'] as const);
  const certas = ROUPAS.filter((r) => r.para.includes(t));
  const r = fresh(rng, certas, (x) => `roupa:${t}:${x.e}`, ctx);
  const wrong = shuffle(
    rng,
    ROUPAS.filter((x) => !x.para.includes(t) && x.e !== '🌂'),
  ).map((x) => ({
    emoji: x.e,
    error: OPOSTO[t] && x.para.includes(OPOSTO[t]!) ? 'ei-b-calor-frio' : undefined,
  }));
  return {
    mold: 'choice',
    key: `roupa:${t}:${r.e}`,
    objective: 'cie-ei-tempo-roupa',
    prompt: 'Olhe o tempo! O que o Guará veste?',
    visual: TEMPO[t].scene(int(rng, 0, 2)),
    hint:
      t === 'sol'
        ? 'Está calor! O que deixa a gente fresquinho?'
        : t === 'chuva'
          ? 'Está chovendo! O que não deixa a gente se molhar?'
          : 'Está frio! O que deixa a gente quentinho?',
    explain: `${TEMPO[t].no}, ${r.nome} é uma boa escolha.`,
    ...choices(rng, { emoji: r.e }, wrong, 3),
  };
}

function roupaSeparar(rng: () => number, tempos: Tempo[], n: number): SortItem {
  const things = tempos.flatMap((t, bin) =>
    sample(
      rng,
      // só roupas que servem para um tempo só entre as caixas mostradas
      ROUPAS.filter((r) => r.para.includes(t) && r.para.every((p) => p === t || !tempos.includes(p))),
      n,
    ).map((r) => ({ emoji: r.e, bin })),
  );
  return {
    mold: 'sort',
    key: `roupa:separa:${tempos.join('-')}:${things
      .map((x) => x.emoji)
      .sort()
      .join('')}`,
    objective: 'cie-ei-tempo-roupa',
    prompt: 'Que roupa é para cada tempo?',
    hint: 'Calor pede roupa fresquinha; frio pede roupa quentinha; chuva pede o que não molha.',
    bins: tempos.map((t) => ({ emoji: TEMPO[t].e, text: TEMPO[t].text })),
    things: shuffle(rng, things),
  };
}

function tempoDaRoupa(rng: () => number): Item {
  const t = pick(rng, ['sol', 'chuva', 'frio'] as const);
  // duas peças cuja única combinação de tempo é `t`
  let pair: Roupa[] = [];
  for (let i = 0; i < 20; i++) {
    pair = sample(
      rng,
      ROUPAS.filter((r) => r.para.includes(t) && r.e !== '🌂'),
      2,
    );
    const common = (['sol', 'chuva', 'frio'] as const).filter((x) => pair.every((r) => r.para.includes(x)));
    if (common.length === 1) break;
  }
  pair.sort((a, b) => ROUPAS.indexOf(a) - ROUPAS.indexOf(b));
  const wrong = (['sol', 'chuva', 'frio'] as const)
    .filter((x) => x !== t)
    .map((x) => ({
      emoji: TEMPO[x].e,
      text: TEMPO[x].text,
      error: OPOSTO[t] === x ? 'ei-b-calor-frio' : undefined,
    }));
  return {
    mold: 'choice',
    key: `roupa:qual:${pair.map((r) => r.e).join('')}`,
    objective: 'cie-ei-tempo-roupa',
    prompt: 'Para que tempo é esta roupa?',
    visual: { kind: 'row', items: pair.map((r) => ({ kind: 'big', text: r.e }) as Visual), sep: ['+'] },
    hint: 'Ela deixa a gente fresquinho, quentinho ou sequinho?',
    explain: `${pair.map((r) => r.nome).join(' e ')}: roupa para ${TEMPO[t].no.toLowerCase()}.`,
    ...choices(rng, { emoji: TEMPO[t].e, text: TEMPO[t].text }, wrong, 3),
  };
}

export const queRoupaEuUso: LearnGameDef = {
  id: 'que-roupa-eu-uso',
  name: 'Que Roupa Eu Uso?',
  howTo: 'Olhe o tempo e vista o Guará: sol, chuva ou frio?',
  levels: 4,
  rounds: 6,
  scene: 'cidade',
  generate(level, rng, ctx) {
    if (level === 1) return roupaParaTempo(rng, ctx);
    if (level === 2) return roupaSeparar(rng, ['sol', 'frio'], int(rng, 2, 3));
    if (level === 3) return roupaSeparar(rng, ['sol', 'chuva', 'frio'], 2);
    return tempoDaRoupa(rng);
  },
};

// ------------------------------------------------------------------ Horta do Guará

/** Como cada planta cresce, na ordem certa (fatos de botânica simples). */
type Ciclo = { id: string; nome: string; passos: { e: string; nome: string }[] };
export const CICLOS: Ciclo[] = [
  {
    id: 'feijao',
    nome: 'o feijão',
    passos: [
      { e: '🫘', nome: 'semente' },
      { e: '🌱', nome: 'broto' },
      { e: '🌿', nome: 'planta' },
      { e: '🫛', nome: 'vagem' },
    ],
  },
  {
    id: 'macieira',
    nome: 'a macieira',
    passos: [
      { e: '🌱', nome: 'broto' },
      { e: '🌳', nome: 'árvore' },
      { e: '🌸', nome: 'flor' },
      { e: '🍎', nome: 'maçã' },
    ],
  },
  {
    id: 'tomate',
    nome: 'o tomateiro',
    passos: [
      { e: '🌱', nome: 'broto' },
      { e: '🌿', nome: 'planta' },
      { e: '🌼', nome: 'flor' },
      { e: '🍅', nome: 'tomate' },
    ],
  },
  {
    id: 'plantar',
    nome: 'quem planta',
    passos: [
      { e: '🕳️', nome: 'cavar' },
      { e: '🫘', nome: 'pôr a semente' },
      { e: '💧', nome: 'regar' },
      { e: '🌱', nome: 'nascer o broto' },
    ],
  },
  {
    id: 'castanha',
    nome: 'a castanheira',
    passos: [
      { e: '🌰', nome: 'castanha' },
      { e: '🌱', nome: 'broto' },
      { e: '🌳', nome: 'árvore' },
    ],
  },
  {
    id: 'girassol',
    nome: 'o girassol',
    passos: [
      { e: '🌱', nome: 'broto' },
      { e: '🌿', nome: 'planta' },
      { e: '🌻', nome: 'flor' },
    ],
  },
  {
    id: 'milho',
    nome: 'o milho',
    passos: [
      { e: '🌱', nome: 'broto' },
      { e: '🌿', nome: 'planta' },
      { e: '🌽', nome: 'espiga' },
    ],
  },
  {
    id: 'cenoura',
    nome: 'a cenoura',
    passos: [
      { e: '🌱', nome: 'broto' },
      { e: '🌿', nome: 'folhas' },
      { e: '🥕', nome: 'cenoura' },
    ],
  },
];
/** A horta completa do feijão, do buraco à vagem. */
const FEIJAO_TODO = [
  { e: '🕳️', nome: 'cavar' },
  { e: '🫘', nome: 'pôr a semente' },
  { e: '💧', nome: 'regar' },
  { e: '🌱', nome: 'broto' },
  { e: '🌿', nome: 'planta' },
  { e: '🫛', nome: 'vagem' },
];

function hortaOrder(steps: { e: string; nome: string }[], key: string, nome: string): Item {
  return {
    mold: 'order',
    key,
    objective: 'cie-ei-plantas',
    prompt: 'Como a planta cresce? Ponha em ordem.',
    hint: 'Tudo começa pequenininho. O que vem primeiro?',
    explain: `${nome[0].toUpperCase()}${nome.slice(1)}: ${steps.map((s) => s.nome).join(', ')}.`,
    pieces: steps.map((s) => ({ emoji: s.e })),
  };
}

export const hortaDoGuara: LearnGameDef = {
  id: 'horta-do-guara',
  name: 'Horta do Guará',
  howTo: 'Plante, regue e espere: ponha o crescimento da planta em ordem.',
  levels: 4,
  rounds: 5,
  scene: 'cerrado',
  generate(level, rng, ctx) {
    if (level === 1) {
      const c = pick(rng, CICLOS);
      const idx = sample(
        rng,
        c.passos.map((_, i) => i),
        3,
      ).sort((a, b) => a - b);
      return hortaOrder(
        idx.map((i) => c.passos[i]),
        `horta:${c.id}:${idx.join('')}`,
        c.nome,
      );
    }
    if (level === 2) {
      // um ciclo de 4 passos ou 4 passos da horta completa do feijão
      if (rng() < 0.5) {
        const idx = sample(
          rng,
          FEIJAO_TODO.map((_, i) => i),
          4,
        ).sort((a, b) => a - b);
        return hortaOrder(
          idx.map((i) => FEIJAO_TODO[i]),
          `horta:feijao-todo:${idx.join('')}`,
          'o feijão',
        );
      }
      const c = fresh(
        rng,
        CICLOS.filter((x) => x.passos.length >= 4),
        (x) => `horta:${x.id}:4`,
        ctx,
      );
      return hortaOrder(c.passos, `horta:${c.id}:4`, c.nome);
    }
    if (level === 3) {
      // o que falta no meio?
      const c = pick(rng, CICLOS);
      const miss = int(rng, 1, c.passos.length - 1);
      const right = c.passos[miss];
      const sameCycle = c.passos
        .filter((p, i) => i !== miss && p.e !== right.e)
        .map((p) => ({ emoji: p.e, error: 'ordem-trocada' }));
      const otherCycle = shuffle(
        rng,
        [...new Set(CICLOS.flatMap((x) => x.passos.map((p) => p.e)))].filter(
          (e) => !c.passos.some((p) => p.e === e),
        ),
      ).map((e) => ({ emoji: e }));
      const visual: Visual = {
        kind: 'row',
        items: c.passos.map((p, i) => ({ kind: 'big', text: i === miss ? '❓' : p.e }) as Visual),
        sep: c.passos.slice(1).map(() => '→'),
      };
      return {
        mold: 'choice',
        key: `horta:falta:${c.id}:${miss}`,
        objective: 'cie-ei-plantas',
        prompt: 'O que falta no lugar do ❓?',
        visual,
        hint: 'Olhe o que vem antes e o que vem depois.',
        explain: `${c.nome[0].toUpperCase()}${c.nome.slice(1)}: ${c.passos.map((p) => p.nome).join(', ')}.`,
        ...choices(rng, { emoji: right.e }, [...shuffle(rng, sameCycle).slice(0, 1), ...otherCycle], 3),
      };
    }
    const idx = sample(
      rng,
      FEIJAO_TODO.map((_, i) => i),
      5,
    ).sort((a, b) => a - b);
    return hortaOrder(
      idx.map((i) => FEIJAO_TODO[i]),
      `horta:feijao-todo:${idx.join('')}`,
      'o feijão',
    );
  },
};

// ------------------------------------------------------------------ Cinco Sentidos

type Sentido = 'ver' | 'ouvir' | 'cheirar' | 'provar' | 'tocar';
const SENTIDOS: Record<Sentido, { e: string; text: string; parte: string }> = {
  ver: { e: '👀', text: 'ver', parte: 'os olhos' },
  ouvir: { e: '👂', text: 'ouvir', parte: 'as orelhas' },
  cheirar: { e: '👃', text: 'cheirar', parte: 'o nariz' },
  provar: { e: '👅', text: 'provar', parte: 'a língua' },
  tocar: { e: '✋', text: 'tocar', parte: 'as mãos e a pele' },
};
const S = (id: string, e: string, frase: string, s: Sentido) => ({ id, e, frase, s });
export const ESTIMULOS = [
  S('latido', '🐶', 'O latido do cachorro', 'ouvir'),
  S('musica', '🎵', 'A música', 'ouvir'),
  S('trovao', '⛈️', 'O barulho do trovão', 'ouvir'),
  S('passarinho', '🐦', 'O canto do passarinho', 'ouvir'),
  S('sino', '🔔', 'O sino tocando', 'ouvir'),
  S('buzina', '🚗', 'A buzina do carro', 'ouvir'),
  S('tambor', '🥁', 'O som do tambor', 'ouvir'),
  S('miado', '🐱', 'O miado do gato', 'ouvir'),
  S('telefone', '☎️', 'O telefone tocando', 'ouvir'),
  S('galo', '🐓', 'O galo cantando', 'ouvir'),
  S('arco-iris', '🌈', 'As cores do arco-íris', 'ver'),
  S('estrelas', '⭐', 'As estrelas no céu', 'ver'),
  S('lua', '🌙', 'A lua lá no alto', 'ver'),
  S('por-do-sol', '🌅', 'O pôr do sol', 'ver'),
  S('quadro', '🖼️', 'O desenho na parede', 'ver'),
  S('semaforo', '🚦', 'A luz do semáforo', 'ver'),
  S('borboleta', '🦋', 'As cores da borboleta', 'ver'),
  S('fogos', '🎆', 'O brilho dos fogos', 'ver'),
  S('flor', '🌹', 'O perfume da flor', 'cheirar'),
  S('pao', '🍞', 'O cheirinho de pão quente', 'cheirar'),
  S('cafe', '☕', 'O cheiro do café', 'cheirar'),
  S('lixo', '🗑️', 'O cheiro ruim do lixo', 'cheirar'),
  S('chule', '🧦', 'O chulé da meia', 'cheirar'),
  S('bolo', '🎂', 'O cheiro do bolo no forno', 'cheirar'),
  S('sabonete', '🧼', 'O cheiro do sabonete', 'cheirar'),
  S('limao', '🍋', 'O azedo do limão', 'provar'),
  S('mel', '🍯', 'O doce do mel', 'provar'),
  S('pipoca', '🍿', 'O salgadinho da pipoca', 'provar'),
  S('sorvete', '🍦', 'O gosto do sorvete', 'provar'),
  S('chocolate', '🍫', 'O gosto do chocolate', 'provar'),
  S('melancia', '🍉', 'O gosto da melancia', 'provar'),
  S('bala', '🍬', 'O doce da bala', 'provar'),
  S('coelho', '🐰', 'O pelo macio do coelho', 'tocar'),
  S('gelo', '🧊', 'O gelo gelado', 'tocar'),
  S('pedra', '🪨', 'A pedra dura', 'tocar'),
  S('cacto', '🌵', 'O espinho do cacto', 'tocar'),
  S('ursinho', '🧸', 'O ursinho fofinho', 'tocar'),
  S('banho', '🛁', 'A água quentinha do banho', 'tocar'),
  S('ourico', '🦔', 'Os espinhos do ouriço', 'tocar'),
];

export const cincoSentidos: LearnGameDef = {
  id: 'cinco-sentidos',
  name: 'Cinco Sentidos',
  howTo: 'Com que parte do corpo a gente percebe isto? Toque nela.',
  levels: 3,
  rounds: 6,
  scene: 'sala',
  generate(level, rng, ctx) {
    const st = fresh(rng, ESTIMULOS, (x) => `sentidos:${x.id}`, ctx);
    const right = SENTIDOS[st.s];
    const wrong: Option[] = shuffle(
      rng,
      (Object.keys(SENTIDOS) as Sentido[]).filter((k) => k !== st.s),
    )
      // o engano mais comum vem primeiro: escolher os olhos porque está vendo a figura
      .sort((a, b) => (a === 'ver' ? -1 : 0) - (b === 'ver' ? -1 : 0))
      .map((k) => ({
        emoji: SENTIDOS[k].e,
        text: SENTIDOS[k].text,
        error:
          k === 'ver'
            ? 'ei-b-viu-a-figura'
            : (k === 'cheirar' && st.s === 'provar') || (k === 'provar' && st.s === 'cheirar')
              ? 'ei-b-cheiro-gosto'
              : undefined,
      }));
    const total = level === 1 ? 2 : level === 2 ? 3 : 5;
    // no nível 1, metade das vezes o distrator é o "ver"; nos outros, a ordem é livre
    const ordered = level === 1 && rng() < 0.5 ? shuffle(rng, wrong) : wrong;
    return {
      mold: 'choice',
      key: `sentidos:${st.id}`,
      objective: 'cie-ei-sentidos',
      prompt: `${st.frase}: com o que a gente sente?`,
      visual: { kind: 'big', text: st.e },
      hint: 'Feche os olhos e imagine: dá para sentir isso assim mesmo?',
      explain: `${st.frase}: a gente percebe com ${right.parte}.`,
      ...choices(rng, { emoji: right.e, text: right.text }, ordered, total),
    };
  },
};

// ------------------------------------------------------------------ Onde Está?

type Pos = 'cima' | 'embaixo' | 'dentro' | 'atras' | 'lado';
const POS_NOME: Record<Pos, string> = {
  cima: 'em cima',
  embaixo: 'embaixo',
  dentro: 'dentro',
  atras: 'atrás',
  lado: 'ao lado',
};
const POS_OPOSTA: Partial<Record<Pos, Pos>> = {
  cima: 'embaixo',
  embaixo: 'cima',
  dentro: 'atras',
  atras: 'dentro',
};
type Ref = { e: string; de: string; pos: Pos[] };
export const REFS: Ref[] = [
  { e: '🪑', de: 'da cadeira', pos: ['cima', 'embaixo', 'atras', 'lado'] },
  { e: '🛏️', de: 'da cama', pos: ['cima', 'embaixo', 'lado'] },
  { e: '📦', de: 'da caixa', pos: ['cima', 'dentro', 'atras', 'lado'] },
  { e: '🧺', de: 'da cesta', pos: ['cima', 'dentro', 'atras', 'lado'] },
  { e: '🌳', de: 'da árvore', pos: ['cima', 'embaixo', 'atras', 'lado'] },
  { e: '🏠', de: 'da casa', pos: ['cima', 'dentro', 'atras', 'lado'] },
  { e: '🚗', de: 'do carro', pos: ['cima', 'atras', 'lado'] },
  { e: '🛋️', de: 'do sofá', pos: ['cima', 'atras', 'lado'] },
  { e: '🪣', de: 'do balde', pos: ['dentro', 'atras', 'lado'] },
  { e: '☂️', de: 'do guarda-chuva', pos: ['embaixo', 'lado'] },
];
const ALVOS = [
  { e: '🐱', nome: 'o gato' },
  { e: '🐶', nome: 'o cachorro' },
  { e: '⚽', nome: 'a bola' },
  { e: '🧸', nome: 'o ursinho' },
  { e: '🐰', nome: 'o coelho' },
  { e: '🐤', nome: 'o pintinho' },
  { e: '🍎', nome: 'a maçã' },
  { e: '🐸', nome: 'o sapo' },
];

/** Desenha o alvo na posição pedida em relação à referência (cena 0..100). */
function cenaPos(ref: string, alvo: string, pos: Pos): Visual {
  const r = { e: ref, x: 50, y: pos === 'embaixo' ? 38 : pos === 'cima' ? 64 : 55, s: 2.6 };
  const a = (x: number, y: number, s = 1) => ({ e: alvo, x, y, s });
  const items =
    pos === 'cima'
      ? [r, a(50, 26)]
      : pos === 'embaixo'
        ? [r, a(50, 82)]
        : pos === 'dentro'
          ? [r, a(50, 54, 0.75)]
          : pos === 'atras'
            ? [a(58, 32), r] // desenhado antes: fica escondido atrás
            : [r, a(72, 64)];
  return { kind: 'scene', items };
}

export const ondeEsta: LearnGameDef = {
  id: 'onde-esta',
  name: 'Onde Está?',
  howTo: 'Ouça onde o bichinho está e toque na figura certa.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng) {
    const allowed: Pos[] =
      level === 1
        ? ['cima', 'embaixo']
        : level === 2
          ? ['cima', 'embaixo', 'lado']
          : ['cima', 'embaixo', 'lado', 'dentro', 'atras'];
    const refs = REFS.filter((r) => r.pos.filter((p) => allowed.includes(p)).length >= (level === 1 ? 2 : 3));
    const ref = pick(rng, refs);
    const can = ref.pos.filter((p) => allowed.includes(p));
    // a partir do nível 3, prefere as posições novas (dentro, atrás)
    const pos =
      level === 3 && rng() < 0.6 && can.some((p) => p === 'dentro' || p === 'atras')
        ? pick(
            rng,
            can.filter((p) => p === 'dentro' || p === 'atras'),
          )
        : pick(rng, can);
    const alvo = pick(rng, ALVOS);
    const total = level === 1 ? 2 : level === 4 ? Math.min(4, can.length) : 3;
    const wrong = shuffle(
      rng,
      can.filter((p) => p !== pos),
    )
      .sort((a, b) => (POS_OPOSTA[pos] === a ? -1 : 0) - (POS_OPOSTA[pos] === b ? -1 : 0))
      .map((p) => ({
        visual: cenaPos(ref.e, alvo.e, p),
        error: POS_OPOSTA[pos] === p ? 'ei-b-posicao-oposta' : undefined,
      }));
    const frase = `${alvo.nome} ${POS_NOME[pos]} ${ref.de}`;
    return {
      mold: 'choice',
      key: `onde:${pos}:${ref.e}:${alvo.e}`,
      objective: 'ate-ei-posicao',
      prompt: `Ache ${frase}!`,
      hint:
        pos === 'atras'
          ? 'Atrás: quase escondido, aparece só um pedacinho.'
          : pos === 'dentro'
            ? 'Dentro: no meio, guardadinho.'
            : pos === 'lado'
              ? 'Ao lado: bem pertinho, do lado.'
              : 'Em cima é no alto; embaixo é lá no chão.',
      explain: `Aqui está ${frase}.`,
      ...choices(rng, { visual: cenaPos(ref.e, alvo.e, pos) }, wrong, total),
    };
  },
};
