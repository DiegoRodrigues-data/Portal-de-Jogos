// Jogos de leitura de textos do grupo f1-ling: Pequenas Leituras, Caça-Palavras do
// Cerrado e Bilhete para o Guará. Todos os textos são originais.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { letters, titleCase } from './data';

// ================================================================== Pequenas Leituras

const FORA = 'f1-ling-fora-do-texto';
const NAO = 'f1-ling-nao-responde';
type Ans = [emoji: string, text: string];
type Question = { q: string; right: Ans; fora: Ans[]; nao?: Ans };
type Story = { level: number; text: string; qs: Question[] };

// Níveis 1 e 2 em letra bastão; 3 e 4 em letra de imprensa (maiúsculas e minúsculas).
const STORIES: Story[] = [
  // ------------------------------------------------ nível 1: duas frases, quem? o quê?
  {
    level: 1,
    text: 'O SAPO PULOU NO LAGO. ELE FICOU MOLHADO.',
    qs: [
      { q: 'QUEM PULOU?', right: ['🐸', 'O SAPO'], fora: [['🦆', 'O PATO']], nao: ['🏞️', 'O LAGO'] },
      { q: 'ONDE ELE PULOU?', right: ['🏞️', 'NO LAGO'], fora: [['🌳', 'NA ÁRVORE']], nao: ['🐸', 'O SAPO'] },
    ],
  },
  {
    level: 1,
    text: 'A GATA BEBEU LEITE. DEPOIS ELA DORMIU.',
    qs: [
      { q: 'QUEM BEBEU?', right: ['🐈', 'A GATA'], fora: [['🐶', 'O CACHORRO']], nao: ['🥛', 'O LEITE'] },
      { q: 'O QUE ELA BEBEU?', right: ['🥛', 'LEITE'], fora: [['🧃', 'SUCO']], nao: ['😴', 'DORMIU'] },
      {
        q: 'E DEPOIS?',
        right: ['😴', 'ELA DORMIU'],
        fora: [['⚽', 'ELA BRINCOU']],
        nao: ['🥛', 'BEBEU LEITE'],
      },
    ],
  },
  {
    level: 1,
    text: 'BIA GANHOU UMA PIPA. A PIPA É AZUL.',
    qs: [
      { q: 'QUEM GANHOU?', right: ['👧', 'BIA'], fora: [['👵', 'A VOVÓ']], nao: ['🪁', 'A PIPA'] },
      { q: 'O QUE ELA GANHOU?', right: ['🪁', 'UMA PIPA'], fora: [['⚽', 'UMA BOLA']], nao: ['👧', 'BIA'] },
      {
        q: 'DE QUE COR?',
        right: ['🔵', 'AZUL'],
        fora: [
          ['🔴', 'VERMELHA'],
          ['🟢', 'VERDE'],
        ],
      },
    ],
  },
  {
    level: 1,
    text: 'O GALO CANTOU CEDO. O SOL NASCEU.',
    qs: [
      { q: 'QUEM CANTOU?', right: ['🐓', 'O GALO'], fora: [['🐦', 'O PASSARINHO']], nao: ['☀️', 'O SOL'] },
      { q: 'O QUE NASCEU?', right: ['☀️', 'O SOL'], fora: [['🌙', 'A LUA']], nao: ['🐓', 'O GALO'] },
    ],
  },
  {
    level: 1,
    text: 'DAVI CHUTOU A BOLA. A BOLA CAIU NO RIO.',
    qs: [
      { q: 'QUEM CHUTOU?', right: ['👦', 'DAVI'], fora: [['👧', 'BIA']], nao: ['⚽', 'A BOLA'] },
      { q: 'ONDE A BOLA CAIU?', right: ['🏞️', 'NO RIO'], fora: [['🏠', 'NO TELHADO']], nao: ['👦', 'DAVI'] },
    ],
  },
  {
    level: 1,
    text: 'A ABELHA POUSOU NA FLOR. ELA FEZ MEL.',
    qs: [
      { q: 'ONDE ELA POUSOU?', right: ['🌸', 'NA FLOR'], fora: [['🍎', 'NA MAÇÃ']], nao: ['🍯', 'NO MEL'] },
      { q: 'O QUE ELA FEZ?', right: ['🍯', 'MEL'], fora: [['🧀', 'QUEIJO']], nao: ['🌸', 'FLOR'] },
    ],
  },
  {
    level: 1,
    text: 'O PEIXE NADOU NO MAR. ELE ACHOU UMA CONCHA.',
    qs: [
      { q: 'QUEM NADOU?', right: ['🐟', 'O PEIXE'], fora: [['🐢', 'A TARTARUGA']], nao: ['🐚', 'A CONCHA'] },
      {
        q: 'O QUE ELE ACHOU?',
        right: ['🐚', 'UMA CONCHA'],
        fora: [['⭐', 'UMA ESTRELA']],
        nao: ['🌊', 'O MAR'],
      },
    ],
  },
  // ------------------------------------------------ nível 2: duas ou três frases, onde? quando?
  {
    level: 2,
    text: 'O LOBO-GUARÁ ACORDOU DE NOITE. ELE FOI AO CERRADO COMER FRUTAS.',
    qs: [
      {
        q: 'QUANDO ELE ACORDOU?',
        right: ['🌙', 'DE NOITE'],
        fora: [['☀️', 'DE MANHÃ']],
        nao: ['🍇', 'FRUTAS'],
      },
      { q: 'O QUE ELE FOI COMER?', right: ['🍇', 'FRUTAS'], fora: [['🐟', 'PEIXE']], nao: ['🌙', 'A NOITE'] },
      { q: 'ONDE ELE FOI?', right: ['🌾', 'AO CERRADO'], fora: [['🏖️', 'À PRAIA']], nao: ['🍇', 'FRUTAS'] },
    ],
  },
  {
    level: 2,
    text: 'LIA E A VOVÓ FORAM À PRAIA. LIA FEZ UM CASTELO DE AREIA.',
    qs: [
      {
        q: 'QUEM FOI COM LIA?',
        right: ['👵', 'A VOVÓ'],
        fora: [['👨', 'O PAPAI']],
        nao: ['🏰', 'O CASTELO'],
      },
      {
        q: 'ONDE ELAS FORAM?',
        right: ['🏖️', 'À PRAIA'],
        fora: [['🏫', 'À ESCOLA']],
        nao: ['🏰', 'AO CASTELO'],
      },
      { q: 'O QUE LIA FEZ?', right: ['🏰', 'UM CASTELO'], fora: [['🪁', 'UMA PIPA']], nao: ['👵', 'A VOVÓ'] },
    ],
  },
  {
    level: 2,
    text: 'CHOVEU NA CIDADE. O MENINO PEGOU O GUARDA-CHUVA AMARELO.',
    qs: [
      {
        q: 'COMO ESTAVA O TEMPO?',
        right: ['🌧️', 'CHOVENDO'],
        fora: [['☀️', 'COM SOL']],
        nao: ['☂️', 'AMARELO'],
      },
      {
        q: 'O QUE ELE PEGOU?',
        right: ['☂️', 'O GUARDA-CHUVA'],
        fora: [['🧥', 'O CASACO']],
        nao: ['🏙️', 'A CIDADE'],
      },
      {
        q: 'DE QUE COR?',
        right: ['🟡', 'AMARELO'],
        fora: [
          ['🔵', 'AZUL'],
          ['🔴', 'VERMELHO'],
        ],
      },
    ],
  },
  {
    level: 2,
    text: 'O GATO SUBIU NA ÁRVORE. O BOMBEIRO VEIO E DESCEU O GATO.',
    qs: [
      {
        q: 'ONDE O GATO SUBIU?',
        right: ['🌳', 'NA ÁRVORE'],
        fora: [['🏠', 'NO TELHADO']],
        nao: ['🐱', 'O GATO'],
      },
      {
        q: 'QUEM AJUDOU?',
        right: ['🧑‍🚒', 'O BOMBEIRO'],
        fora: [['👮', 'O POLICIAL']],
        nao: ['🌳', 'A ÁRVORE'],
      },
    ],
  },
  {
    level: 2,
    text: 'TEO PLANTOU UM FEIJÃO NO COPO. TODO DIA ELE MOLHAVA A PLANTA.',
    qs: [
      { q: 'O QUE TEO PLANTOU?', right: ['🫘', 'FEIJÃO'], fora: [['🌽', 'MILHO']], nao: ['🥤', 'COPO'] },
      {
        q: 'ONDE ELE PLANTOU?',
        right: ['🥤', 'NO COPO'],
        fora: [['🪴', 'NO VASO']],
        nao: ['🫘', 'NO FEIJÃO'],
      },
      {
        q: 'O QUE FAZIA TODO DIA?',
        right: ['💧', 'MOLHAVA A PLANTA'],
        fora: [['✂️', 'CORTAVA A PLANTA']],
        nao: ['🥤', 'PEGAVA O COPO'],
      },
    ],
  },
  {
    level: 2,
    text: 'A TURMA FOI AO ZOOLÓGICO. ANA VIU UMA GIRAFA BEM ALTA.',
    qs: [
      {
        q: 'ONDE A TURMA FOI?',
        right: ['🦁', 'AO ZOOLÓGICO'],
        fora: [['🏖️', 'À PRAIA']],
        nao: ['🦒', 'À GIRAFA'],
      },
      {
        q: 'QUE BICHO ANA VIU?',
        right: ['🦒', 'UMA GIRAFA'],
        fora: [['🐘', 'UM ELEFANTE']],
        nao: ['👧', 'ANA'],
      },
    ],
  },
  // ------------------------------------------------ nível 3: três frases, o que aconteceu?
  {
    level: 3,
    text: 'Caio perdeu o cachorro. Ele procurou no parque. O cachorro estava embaixo do banco.',
    qs: [
      { q: 'Quem sumiu?', right: ['🐶', 'O cachorro'], fora: [['🐱', 'O gato']], nao: ['👦', 'Caio'] },
      {
        q: 'Onde Caio procurou?',
        right: ['🏞️', 'No parque'],
        fora: [['🏫', 'Na escola']],
        nao: ['🐶', 'O cachorro'],
      },
      {
        q: 'Onde estava o cachorro?',
        right: ['🪑', 'Embaixo do banco'],
        fora: [['🏠', 'Em casa']],
        nao: ['👦', 'Com o Caio'],
      },
    ],
  },
  {
    level: 3,
    text: 'Malu fez aniversário. A mamãe fez um bolo de chocolate. Os amigos cantaram parabéns.',
    qs: [
      { q: 'Quem fez aniversário?', right: ['👧', 'Malu'], fora: [['👦', 'Davi']], nao: ['👩', 'A mamãe'] },
      {
        q: 'Que bolo foi?',
        right: ['🍫', 'De chocolate'],
        fora: [['🍓', 'De morango']],
        nao: ['🎉', 'De festa'],
      },
      {
        q: 'O que os amigos fizeram?',
        right: ['🎶', 'Cantaram parabéns'],
        fora: [['⚽', 'Jogaram bola']],
        nao: ['🎂', 'Fizeram o bolo'],
      },
    ],
  },
  {
    level: 3,
    text: 'Iara foi pescar com o avô. Eles pegaram três peixes. Depois, soltaram os peixes no rio.',
    qs: [
      {
        q: 'Com quem Iara foi?',
        right: ['👴', 'Com o avô'],
        fora: [['👩', 'Com a mãe']],
        nao: ['🐟', 'Com os peixes'],
      },
      {
        q: 'Quantos peixes?',
        right: ['🐟🐟🐟', 'Três'],
        fora: [
          ['🐟🐟', 'Dois'],
          ['🐟🐟🐟🐟', 'Quatro'],
        ],
      },
      {
        q: 'E depois?',
        right: ['🏞️', 'Soltaram no rio'],
        fora: [['🍳', 'Comeram os peixes']],
        nao: ['🎣', 'Foram pescar'],
      },
    ],
  },
  {
    level: 3,
    text: 'Kauã achou um ninho na árvore. Dentro tinha três ovos azuis. Ele olhou e não mexeu.',
    qs: [
      {
        q: 'O que Kauã achou?',
        right: ['🪺', 'Um ninho'],
        fora: [['🦋', 'Uma borboleta']],
        nao: ['🌳', 'Uma árvore'],
      },
      {
        q: 'O que tinha dentro?',
        right: ['🥚', 'Ovos azuis'],
        fora: [['🐦', 'Um passarinho']],
        nao: ['🌳', 'A árvore'],
      },
      {
        q: 'O que Kauã fez?',
        right: ['👀', 'Olhou e não mexeu'],
        fora: [
          ['✋', 'Pegou os ovos'],
          ['🧗', 'Subiu na árvore'],
        ],
      },
    ],
  },
  {
    level: 3,
    text: 'O Guará estava com fome. Ele achou uma lobeira madura. Comeu a fruta e ficou feliz.',
    qs: [
      {
        q: 'O que ele achou?',
        right: ['🍏', 'Uma lobeira'],
        fora: [['🍌', 'Uma banana']],
        nao: ['😋', 'Fome'],
      },
      {
        q: 'Como ficou no final?',
        right: ['😊', 'Feliz'],
        fora: [['😢', 'Triste']],
        nao: ['😋', 'Com fome'],
      },
    ],
  },
  {
    level: 3,
    text: 'No recreio, Rafa caiu e machucou o joelho. Bia ajudou o amigo a levantar.',
    qs: [
      { q: 'Quem caiu?', right: ['👦', 'Rafa'], fora: [['🧑‍🏫', 'A professora']], nao: ['👧', 'Bia'] },
      { q: 'Quem ajudou?', right: ['👧', 'Bia'], fora: [['🧑‍🏫', 'A professora']], nao: ['👦', 'Rafa'] },
      { q: 'Quando foi?', right: ['🔔', 'No recreio'], fora: [['🌙', 'De noite']], nao: ['🦵', 'No joelho'] },
    ],
  },
  // ------------------------------------------------ nível 4: três ou quatro frases, por quê? como?
  {
    level: 4,
    text: 'Theo queria brincar lá fora, mas começou a chover. Ele pegou papel e lápis e desenhou um sol.',
    qs: [
      {
        q: 'Por que ficou dentro?',
        right: ['🌧️', 'Começou a chover'],
        fora: [['🤒', 'Estava doente']],
        nao: ['✏️', 'Pegou o lápis'],
      },
      {
        q: 'O que ele desenhou?',
        right: ['☀️', 'Um sol'],
        fora: [['🌈', 'Um arco-íris']],
        nao: ['🌧️', 'A chuva'],
      },
    ],
  },
  {
    level: 4,
    text: 'A turma fez uma horta na escola. Cada um cuidou de uma planta. A alface cresceu primeiro.',
    qs: [
      {
        q: 'Onde fica a horta?',
        right: ['🏫', 'Na escola'],
        fora: [['🏠', 'Em casa']],
        nao: ['🥬', 'Na alface'],
      },
      {
        q: 'O que cresceu primeiro?',
        right: ['🥬', 'A alface'],
        fora: [['🥕', 'A cenoura']],
        nao: ['🏫', 'A escola'],
      },
    ],
  },
  {
    level: 4,
    text: 'Nina tinha medo do escuro. A mãe deu uma lanterna para ela. Agora Nina dorme tranquila.',
    qs: [
      {
        q: 'Do que tinha medo?',
        right: ['🌑', 'Do escuro'],
        fora: [['🐶', 'Do cachorro']],
        nao: ['🔦', 'Da lanterna'],
      },
      {
        q: 'O que a mãe deu?',
        right: ['🔦', 'Uma lanterna'],
        fora: [['🧸', 'Um ursinho']],
        nao: ['🌑', 'O escuro'],
      },
      {
        q: 'Como dorme agora?',
        right: ['😌', 'Tranquila'],
        fora: [['😢', 'Chorando']],
        nao: ['😨', 'Com medo'],
      },
    ],
  },
  {
    level: 4,
    text: 'O ônibus da escola quebrou no caminho. Todos esperaram outro ônibus. A aula começou mais tarde.',
    qs: [
      {
        q: 'O que quebrou?',
        right: ['🚌', 'O ônibus'],
        fora: [['🚲', 'A bicicleta']],
        nao: ['🏫', 'A escola'],
      },
      {
        q: 'E a aula?',
        right: ['⏰', 'Começou mais tarde'],
        fora: [['🏖️', 'Não teve aula']],
        nao: ['🚌', 'Quebrou'],
      },
    ],
  },
  {
    level: 4,
    text: 'Joana achou uma carteira na rua. Dentro tinha o nome do dono. Ela devolveu a carteira a ele.',
    qs: [
      {
        q: 'O que Joana achou?',
        right: ['👛', 'Uma carteira'],
        fora: [['🔑', 'Uma chave']],
        nao: ['🛣️', 'A rua'],
      },
      {
        q: 'O que ela fez?',
        right: ['🤝', 'Devolveu ao dono'],
        fora: [
          ['🛍️', 'Ficou com ela'],
          ['🗑️', 'Jogou fora'],
        ],
      },
    ],
  },
  {
    level: 4,
    text: 'Pedro e o avô fizeram uma pipa. O vento estava forte. A pipa subiu alto como um passarinho.',
    qs: [
      {
        q: 'Quem fez a pipa?',
        right: ['👴', 'Pedro e o avô'],
        fora: [['👩', 'Pedro e a mãe']],
        nao: ['🐦', 'O passarinho'],
      },
      { q: 'Como estava o vento?', right: ['🌬️', 'Forte'], fora: [['🍃', 'Fraquinho']], nao: ['🪁', 'Alto'] },
    ],
  },
];

export const pequenasLeituras: LearnGameDef = {
  id: 'pequenas-leituras',
  name: 'Pequenas Leituras',
  howTo: 'Leia a historinha lá em cima e responda à pergunta.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng) {
    const pool = STORIES.filter((s) => s.level === level);
    const story = pick(rng, pool);
    const qi = int(rng, 0, story.qs.length - 1);
    const q = story.qs[qi];
    const opt = ([emoji, text]: Ans, error?: string): Option => ({ emoji, text, error });
    const wrong = [...(q.nao ? [opt(q.nao, NAO)] : []), ...q.fora.map((a) => opt(a, FORA))];
    return {
      mold: 'choice',
      key: `leitura:${STORIES.indexOf(story)}:${qi}`,
      objective: 'lin-f1-localizar-informacao',
      prompt: story.text,
      say: `${story.text} ${q.q}`,
      visual: { kind: 'big', text: q.q },
      hint: 'Leia o texto de novo e procure a frase que responde.',
      explain: story.text,
      ...choices(rng, opt(q.right), wrong, 3),
    };
  },
};

// ================================================================== Caça-Palavras do Cerrado

type Cerrado = { w: string; e?: string; fact: string };
const CERRADO: Cerrado[] = [
  { w: 'LOBO', e: '🐺', fact: 'O lobo-guará é o maior canídeo da América do Sul e adora a fruta-do-lobo.' },
  { w: 'ARARA', e: '🦜', fact: 'A arara-canindé, azul e amarela, faz ninho no tronco de palmeiras.' },
  { w: 'ONÇA', e: '🐆', fact: 'A onça-pintada é o maior felino das Américas.' },
  { w: 'TATU', fact: 'O tatu-canastra cava tocas enormes no chão do Cerrado.' },
  { w: 'EMA', fact: 'A ema é a maior ave do Brasil e não voa, mas corre muito.' },
  { w: 'SERIEMA', fact: 'A seriema tem um canto bem alto, que se ouve de longe.' },
  { w: 'TUCANO', fact: 'O tucano tem um bico enorme, mas bem leve.' },
  { w: 'CUPIM', fact: 'Os cupinzeiros são as casas de terra dos cupins no Cerrado.' },
  { w: 'IPÊ', e: '🌼', fact: 'O ipê floresce no tempo seco, de amarelo, roxo ou branco.' },
  { w: 'PEQUI', fact: 'O pequi é uma fruta do Cerrado com espinhos no caroço: cuidado ao comer!' },
  { w: 'BURITI', e: '🌴', fact: 'O buriti é uma palmeira que cresce perto da água, nas veredas.' },
  { w: 'ANTA', fact: 'A anta é o maior mamífero terrestre do Brasil.' },
  { w: 'CAPIVARA', fact: 'A capivara é o maior roedor do mundo e adora a água.' },
  { w: 'TAMANDUÁ', fact: 'O tamanduá-bandeira come formigas e cupins com a língua comprida.' },
  { w: 'VEADO', e: '🦌', fact: 'O veado-campeiro vive nos campos abertos do Cerrado.' },
  { w: 'QUATI', fact: 'O quati tem focinho comprido e uma cauda com anéis.' },
  { w: 'JIBOIA', e: '🐍', fact: 'A jiboia não tem veneno: ela aperta a presa.' },
  { w: 'CORUJA', e: '🦉', fact: 'A coruja-buraqueira mora em buracos no chão.' },
  { w: 'GAVIÃO', e: '🦅', fact: 'O gavião enxerga muito longe lá do alto.' },
  { w: 'CUTIA', fact: 'A cutia enterra sementes e assim ajuda a plantar árvores.' },
  { w: 'BARU', fact: 'O baru é uma castanha gostosa do Cerrado.' },
  { w: 'JATOBÁ', fact: 'O jatobá tem uma vagem dura com uma farinha doce dentro.' },
  { w: 'MANGABA', fact: 'A mangaba é uma fruta doce do Cerrado.' },
  { w: 'ABELHA', e: '🐝', fact: 'As abelhas levam o pólen de flor em flor e ajudam a nascer frutos.' },
  { w: 'FORMIGA', e: '🐜', fact: 'As formigas vivem em grupo e trabalham juntas.' },
  { w: 'BORBOLETA', e: '🦋', fact: 'A borboleta nasce de uma lagarta.' },
  { w: 'LAGARTO', e: '🦎', fact: 'O lagarto gosta de tomar sol nas pedras para se esquentar.' },
  { w: 'GRILO', e: '🦗', fact: 'O grilo canta de noite esfregando as asas.' },
  { w: 'SAPO', e: '🐸', fact: 'O sapo aparece no tempo das chuvas.' },
];
const FILL = 'ABCDEFGHIJLMNOPRSTUVXZ';

function fillRow(rng: () => number, word: string, len: number, at: number): string {
  for (let t = 0; t < 40; t++) {
    const l = Array.from({ length: len }, () => pick(rng, [...FILL]));
    const w = letters(word);
    l.splice(at, w.length, ...w);
    const row = l.join('');
    // a fileira não pode esconder outra palavra da lista
    if (CERRADO.every((c) => word.includes(c.w) || !row.includes(c.w))) return row;
  }
  return word;
}
const swap2 = (w: string) => {
  const l = letters(w);
  const i = Math.max(1, Math.floor(l.length / 2) - 1);
  [l[i], l[i + 1]] = [l[i + 1], l[i]];
  return l[i] === l[i + 1] ? null : l.join('');
};
const change1 = (rng: () => number, w: string) => {
  const l = letters(w);
  const i = l.length - 1 - Math.floor(rng() * Math.max(1, l.length - 1));
  const c = pick(
    rng,
    [...FILL].filter((x) => x !== l[i]),
  );
  l[i] = c;
  return l.join('');
};

export const cacaPalavrasDoCerrado: LearnGameDef = {
  id: 'caca-palavras-do-cerrado',
  name: 'Caça-Palavras do Cerrado',
  howTo: 'Procure na fileira de letras o bicho ou a planta do Cerrado.',
  levels: 4,
  rounds: 7,
  scene: 'cerrado',
  generate(level, rng) {
    const pool = CERRADO.filter((c) =>
      level === 1 ? letters(c.w).length <= 4 : level === 2 ? letters(c.w).length <= 6 : true,
    );
    const c = pick(rng, pool);
    const len = letters(c.w).length;
    const opt = (x: Cerrado, error?: string): Option => ({ text: x.w, emoji: x.e, error });
    if (level <= 3) {
      const size = Math.max(len + 2, [6, 8, 10][level - 1]);
      const at = level === 1 ? pick(rng, [0, size - len]) : int(rng, 1, size - len - 1);
      const row = fillRow(rng, c.w, size, at);
      // nenhuma opção errada pode estar dentro da fileira (EMA dentro de SERIEMA)
      const others = shuffle(
        rng,
        CERRADO.filter((x) => !row.includes(x.w) && !x.w.includes(c.w)),
      );
      // distrator parecido: mesma primeira letra ou mesmo tamanho
      const near = others.filter((x) => x.w[0] === c.w[0] || letters(x.w).length === len);
      const wrong = [...near, ...others].map((x) => opt(x));
      return {
        mold: 'choice',
        key: `caca:${level}:${c.w}:${at}`,
        objective: 'lin-f1-achar-palavra',
        prompt: 'Que palavra do Cerrado está escondida aqui?',
        visual: { kind: 'big', text: row, font: 'school' },
        hint: 'Passe o dedo pelas letras, da esquerda para a direita, lendo devagar.',
        explain: `${row}: está escrito ${c.w}. ${c.fact}`,
        ...choices(rng, opt(c), wrong, level === 1 ? 3 : 4),
      };
    }
    // nível 4: qual fileira tem a palavra? (as outras têm letras trocadas)
    const size = len + 3;
    const at = int(rng, 0, size - len);
    const right = fillRow(rng, c.w, size, at);
    const sw = swap2(c.w);
    const fake = (w: string) => {
      const l = letters(right);
      l.splice(at, len, ...letters(w));
      return l.join('');
    };
    const wrong: Option[] = [];
    if (sw) wrong.push({ text: fake(sw), error: 'f1-ling-letras-fora-de-ordem' });
    wrong.push({ text: fake(change1(rng, c.w)), error: 'f1-ling-letra-que-muda' });
    wrong.push({ text: fake(change1(rng, c.w)), error: 'f1-ling-letra-que-muda' });
    return {
      mold: 'choice',
      key: `caca:4:${c.w}`,
      objective: 'lin-f1-achar-palavra',
      prompt: `Em qual fileira está escrito ${c.w}?`,
      visual: { kind: 'big', text: c.e ?? '🔎' },
      hint: `Procure o ${c.w[0]} e confira as letras seguintes, uma por uma.`,
      explain: `${right}: aqui está ${c.w}, com todas as letras na ordem. ${c.fact}`,
      ...choices(rng, { text: right }, wrong, 3),
    };
  },
};

// ================================================================== Bilhete para o Guará

const GREETINGS = ['Oi, Guará!', 'Querido Guará,', 'Olá, Guará!', 'Bom dia, Guará!', 'Guará, meu amigo,'];
const MESSAGES = [
  'Obrigada pelo presente.',
  'Deixei uma fruta para você.',
  'Vamos brincar no parque?',
  'Hoje tem aula de música.',
  'Seu livro está na mesa.',
  'Molhe as plantas, por favor.',
  'Fui à padaria e já volto.',
  'Adorei passear com você.',
  'Amanhã tem passeio da escola.',
];
const FAREWELLS = ['Um abraço,', 'Beijos,', 'Até amanhã,', 'Com carinho,', 'Tchau,'];
const INVITES = [
  'Venha à minha festa de aniversário!',
  'Venha ao piquenique da turma!',
  'Venha ver o meu teatro!',
  'Venha brincar na minha casa!',
];
const WHEN_WHERE = [
  'Sábado, às 3 horas, na minha casa.',
  'Domingo, às 10 horas, no parque.',
  'Sexta, às 2 horas, na escola.',
];
const INVITE_BYE = ['Não falte!', 'Te espero!', 'Vai ser divertido!'];
const NAMES = ['Lia', 'Davi', 'Bia', 'Theo', 'Ana', 'Caio', 'Malu', 'Rafa', 'Iara', 'Tainá', 'Kauã', 'Joana'];

type Genre = 'lista' | 'convite' | 'aviso' | 'receita' | 'bilhete';
const GENRE_OPT: Record<Genre, Option> = {
  lista: { emoji: '🛒', text: 'Lista de compras' },
  convite: { emoji: '🎉', text: 'Convite' },
  aviso: { emoji: '⚠️', text: 'Aviso' },
  receita: { emoji: '🥣', text: 'Receita' },
  bilhete: { emoji: '✉️', text: 'Bilhete' },
};
const GENRE_WHY: Record<Genre, string> = {
  lista: 'A lista ajuda a lembrar o que comprar.',
  convite: 'O convite chama alguém para uma festa ou encontro, com dia, hora e lugar.',
  aviso: 'O aviso conta algo importante para todo mundo ver.',
  receita: 'A receita ensina a fazer uma comida, passo a passo.',
  bilhete: 'O bilhete é um recado curto para alguém, com o nome de quem escreveu.',
};
const EXCERPTS: [Genre, string][] = [
  ['lista', 'Leite, pão, ovos e banana.'],
  ['lista', 'Lápis, borracha, cola e caderno.'],
  ['lista', 'Arroz, feijão, tomate e alface.'],
  ['convite', 'Venha à minha festa no sábado!'],
  ['convite', 'Você está convidado para o meu aniversário.'],
  ['convite', 'Venha ver a nossa peça na escola, sexta, às 4 horas!'],
  ['aviso', 'Cuidado: chão molhado.'],
  ['aviso', 'Amanhã não vai ter aula.'],
  ['aviso', 'Silêncio: bebê dormindo.'],
  ['receita', 'Misture a farinha com dois ovos.'],
  ['receita', 'Bata a banana com o leite.'],
  ['receita', 'Asse o bolo por 30 minutos.'],
  ['bilhete', 'Mãe, fui à casa da vovó. Beijos, Lia.'],
  ['bilhete', 'Guará, seu lanche está na mesa. Bia.'],
  ['bilhete', 'Pai, obrigado pela bicicleta! Davi.'],
];
type Role = 'saudacao' | 'mensagem' | 'despedida' | 'assinatura';
const ROLE_NAME: Record<Role, string> = {
  saudacao: 'a saudação (para quem é)',
  mensagem: 'a mensagem (o recado)',
  despedida: 'a despedida (o tchau)',
  assinatura: 'a assinatura (quem escreveu)',
};

export const bilheteParaOGuara: LearnGameDef = {
  id: 'bilhete-para-o-guara',
  name: 'Bilhete para o Guará',
  howTo: 'Ponha as partes do bilhete em ordem, de cima para baixo.',
  levels: 5,
  rounds: 6,
  scene: 'sala',
  generate(level, rng, ctx) {
    const ni = int(rng, 0, NAMES.length - 1);
    const name = ctx.name ? titleCase(ctx.name) : NAMES[ni];
    const sig = ctx.name ? 'n' : String(ni);
    const gi = int(rng, 0, GREETINGS.length - 1);
    const mi = int(rng, 0, MESSAGES.length - 1);
    const fi = int(rng, 0, FAREWELLS.length - 1);
    if (level <= 2) {
      const parts =
        level === 1
          ? [GREETINGS[gi], MESSAGES[mi], name]
          : [GREETINGS[gi], MESSAGES[mi], FAREWELLS[fi], name];
      const shown = level === 1 ? parts.map((p) => p.toLocaleUpperCase('pt-BR')) : parts;
      return {
        mold: 'order',
        key: `bilhete:${level}:${gi}.${mi}.${fi}.${sig}`,
        objective: 'lin-f1-partes-do-bilhete',
        prompt: 'Monte o bilhete para o Guará, de cima para baixo.',
        visual: { kind: 'big', text: '✉️' },
        hint:
          level === 1
            ? 'Primeiro, para quem é. Depois, o recado. No fim, quem escreveu.'
            : 'Para quem é, o recado, o tchau e, por último, o nome de quem escreveu.',
        explain: shown.join(' / '),
        pieces: shown.map((text) => ({ text })),
      };
    }
    if (level === 3) {
      const ii = int(rng, 0, INVITES.length - 1);
      const wi = int(rng, 0, WHEN_WHERE.length - 1);
      const bi = int(rng, 0, INVITE_BYE.length - 1);
      const parts = [GREETINGS[gi], INVITES[ii], WHEN_WHERE[wi], INVITE_BYE[bi], name];
      return {
        mold: 'order',
        key: `convite:${gi}.${ii}.${wi}.${bi}.${sig}`,
        objective: 'lin-f1-partes-do-bilhete',
        prompt: 'Monte o convite para o Guará, de cima para baixo.',
        visual: { kind: 'big', text: '🎉' },
        hint: 'Para quem é, o convite, quando e onde, a despedida e quem convida.',
        explain: parts.join(' / '),
        pieces: parts.map((text) => ({ text })),
      };
    }
    if (level === 4) {
      const role = pick(rng, ['saudacao', 'mensagem', 'despedida', 'assinatura'] as const);
      const all: Record<Role, string> = {
        saudacao: GREETINGS[gi],
        mensagem: MESSAGES[mi],
        despedida: FAREWELLS[fi],
        assinatura: name,
      };
      const wrong = (Object.keys(all) as Role[])
        .filter((r) => r !== role)
        .map((r) => ({ text: all[r], error: 'f1-ling-parte-do-bilhete' }));
      return {
        mold: 'choice',
        key: `partes:${role}:${gi}.${mi}.${fi}.${sig}`,
        objective: 'lin-f1-partes-do-bilhete',
        prompt: `Neste bilhete, qual é ${ROLE_NAME[role]}?`,
        visual: { kind: 'big', text: '✉️' },
        hint: 'O bilhete começa dizendo para quem é e termina com o tchau e o nome de quem escreveu.',
        explain: `No bilhete, ${ROLE_NAME[role]} é: "${all[role]}".`,
        ...choices(rng, { text: all[role] }, shuffle(rng, wrong), 3),
      };
    }
    // nível 5: para que serve este texto?
    const ei = int(rng, 0, EXCERPTS.length - 1);
    const [genre, text] = EXCERPTS[ei];
    const wrong = sample(
      rng,
      (Object.keys(GENRE_OPT) as Genre[]).filter((g) => g !== genre),
      2,
    ).map((g) => ({ ...GENRE_OPT[g], error: 'f1-ling-tipo-de-texto' }));
    return {
      mold: 'choice',
      key: `genero:${ei}`,
      objective: 'lin-f1-para-que-serve-texto',
      prompt: `“${text}” Que texto é este?`,
      visual: { kind: 'big', text: '📄' },
      hint: 'Pense: para que alguém escreveu isso? Para comprar, convidar, avisar, cozinhar ou dar um recado?',
      explain: GENRE_WHY[genre],
      ...choices(rng, GENRE_OPT[genre], wrong, 3),
    };
  },
};
