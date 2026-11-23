// Corpo em Ação: partes do corpo e sentidos, higiene, prato colorido, sono e movimento.
import { pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { o, quizItem, type Quiz } from './util';

const PART: Record<string, Option> = {
  olhos: { emoji: '👀', text: 'Olhos' },
  orelhas: { emoji: '👂', text: 'Orelhas' },
  nariz: { emoji: '👃', text: 'Nariz' },
  lingua: { emoji: '👅', text: 'Língua' },
  maos: { emoji: '✋', text: 'Mãos' },
  pes: { emoji: '🦶', text: 'Pés' },
  dentes: { emoji: '🦷', text: 'Dentes' },
  bracos: { emoji: '💪', text: 'Braços' },
};

/** Para que serve cada parte: `not` = partes que também valeriam (ficam fora dos distratores). */
const SENSES: { k: string; q: string; pic: string; part: string; not?: string[]; explain: string }[] = [
  {
    k: 'ver-cores',
    q: 'Com que parte do corpo você vê as cores?',
    pic: '🌈',
    part: 'olhos',
    explain: 'Vemos com os olhos.',
  },
  {
    k: 'ver-estrelas',
    q: 'Com que parte do corpo você vê as estrelas?',
    pic: '⭐',
    part: 'olhos',
    explain: 'Vemos com os olhos.',
  },
  {
    k: 'ouvir-musica',
    q: 'Com que parte do corpo você ouve a música?',
    pic: '🎵',
    part: 'orelhas',
    explain: 'Ouvimos com as orelhas (os ouvidos ficam dentro delas).',
  },
  {
    k: 'ouvir-passaro',
    q: 'Com que parte do corpo você escuta o passarinho?',
    pic: '🐦',
    part: 'orelhas',
    explain: 'Escutamos com as orelhas.',
  },
  {
    k: 'cheiro-flor',
    q: 'Com que parte do corpo você sente o cheiro da flor?',
    pic: '🌸',
    part: 'nariz',
    not: ['lingua'],
    explain: 'Sentimos cheiros com o nariz.',
  },
  {
    k: 'cheiro-bolo',
    q: 'Com que parte do corpo você sente o cheiro do bolo?',
    pic: '🎂',
    part: 'nariz',
    not: ['lingua'],
    explain: 'Sentimos cheiros com o nariz.',
  },
  {
    k: 'gosto-limao',
    q: 'Com que parte do corpo você sente o gosto azedo do limão?',
    pic: '🍋',
    part: 'lingua',
    not: ['nariz'],
    explain: 'Sentimos o gosto com a língua.',
  },
  {
    k: 'gosto-doce',
    q: 'Com que parte do corpo você sente que o morango é doce?',
    pic: '🍓',
    part: 'lingua',
    not: ['nariz'],
    explain: 'Sentimos o gosto com a língua.',
  },
  {
    k: 'tato-gelo',
    q: 'Com que parte do corpo você pega o gelo e sente que é frio?',
    pic: '🧊',
    part: 'maos',
    not: ['pes', 'lingua'],
    explain: 'A pele sente frio e calor; com as mãos tocamos as coisas.',
  },
  {
    k: 'tato-gato',
    q: 'Com que parte do corpo você faz carinho e sente o pelo macio?',
    pic: '🐱',
    part: 'maos',
    not: ['pes', 'bracos'],
    explain: 'Com as mãos sentimos se algo é macio ou áspero.',
  },
  {
    k: 'chutar',
    q: 'Com que parte do corpo você chuta a bola?',
    pic: '⚽',
    part: 'pes',
    explain: 'Chutamos com os pés.',
  },
  {
    k: 'mastigar',
    q: 'Com que parte do corpo você mastiga a maçã?',
    pic: '🍎',
    part: 'dentes',
    not: ['lingua'],
    explain: 'Os dentes cortam e amassam a comida.',
  },
  {
    k: 'abracar',
    q: 'Com que parte do corpo você dá um abraço?',
    pic: '🤗',
    part: 'bracos',
    not: ['maos'],
    explain: 'Abraçamos com os braços.',
  },
  {
    k: 'desenhar',
    q: 'Com que parte do corpo você segura o lápis para desenhar?',
    pic: '🖍️',
    part: 'maos',
    not: ['bracos'],
    explain: 'Seguramos o lápis com as mãos (e os dedos).',
  },
];

const HIGIENE: Quiz[] = [
  {
    k: 'antes-comer',
    q: 'Antes de comer, o que fazemos?',
    pic: '🍽️',
    right: o('🧼', 'Lavar as mãos'),
    wrong: [
      o('📺', 'Ligar a TV', 'f1-mundo-habito-descuidado'),
      o('🐶', 'Fazer carinho no cachorro', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Nas mãos sujas há micróbios que a gente não vê.',
    explain: 'Lavamos as mãos antes de comer para os micróbios não irem para a boca.',
  },
  {
    k: 'banheiro',
    q: 'Depois de usar o banheiro, o que fazemos?',
    pic: '🚽',
    right: o('🧼', 'Lavar as mãos'),
    wrong: [
      o('🏃', 'Sair correndo', 'f1-mundo-habito-descuidado'),
      o('🍪', 'Comer um biscoito', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O que a gente faz na pia depois do banheiro?',
    explain: 'Depois do banheiro, sempre lavamos as mãos com água e sabão.',
  },
  {
    k: 'dentes',
    q: 'Depois de comer, como cuidar dos dentes?',
    pic: '🦷',
    right: o('🪥', 'Escovar os dentes'),
    wrong: [
      o('🍬', 'Chupar uma bala', 'f1-mundo-habito-descuidado'),
      o('😴', 'Dormir sem escovar', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Restos de comida nos dentes fazem cárie.',
    explain: 'Escovar os dentes depois de comer tira os restos de comida e evita cárie.',
  },
  {
    k: 'como-lavar',
    q: 'Como lavar bem as mãos?',
    pic: '🙌',
    right: o('🧼', 'Com água e sabão'),
    wrong: [
      o('💧', 'Só com água', 'f1-mundo-habito-descuidado'),
      o('👕', 'Limpando na roupa', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'A água sozinha não tira a gordura e os micróbios.',
    explain: 'O sabão ajuda a tirar a sujeira e os micróbios; a água leva tudo embora.',
  },
  {
    k: 'espirro',
    q: 'Vai espirrar! Onde cobrir o espirro?',
    pic: '🤧',
    right: o('💪', 'Na dobra do braço'),
    wrong: [
      o('😮', 'Sem cobrir nada', 'f1-mundo-habito-descuidado'),
      o('🥪', 'Em cima do lanche', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O espirro espalha gotinhas no ar.',
    explain: 'Cobrindo com a dobra do braço (ou um lenço), as gotinhas não vão para os outros.',
  },
  {
    k: 'escova-sua',
    q: 'De quem é a escova de dentes?',
    pic: '🪥',
    right: o('🙋', 'Só minha'),
    wrong: [
      o('👨‍👩‍👧', 'De toda a família', 'f1-mundo-habito-descuidado'),
      o('🧒', 'Do meu amigo também', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Alguns objetos de higiene não se emprestam.',
    explain: 'Escova de dentes não se empresta: cada pessoa tem a sua.',
  },
  {
    k: 'terra',
    q: 'Brincou na terra e se sujou todo. E agora?',
    pic: '🏞️',
    right: o('🛁', 'Tomar banho'),
    wrong: [
      o('🛏️', 'Deitar sujo mesmo', 'f1-mundo-habito-descuidado'),
      o('🍽️', 'Jantar sem lavar as mãos', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Brincar sujo é ótimo! Mas depois...',
    explain: 'Depois de brincar e se sujar, é hora do banho.',
  },
  {
    k: 'nariz',
    q: 'O nariz está escorrendo. O que usar?',
    pic: '🤧',
    right: o('🧻', 'Um lenço'),
    wrong: [
      o('👕', 'A manga da camiseta', 'f1-mundo-habito-descuidado'),
      o('✋', 'A mão, e seguir brincando', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O que a gente joga no lixo depois de usar?',
    explain: 'Limpamos o nariz com um lenço, jogamos no lixo e lavamos as mãos.',
  },
  {
    k: 'banho-dia',
    q: 'De quanto em quanto tempo tomar banho?',
    pic: '🚿',
    right: o('📅', 'Todo dia'),
    wrong: [
      o('🗓️', 'Uma vez por mês', 'f1-mundo-habito-descuidado'),
      o('🎂', 'Só no aniversário', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O corpo sua e se suja todos os dias.',
    explain: 'Tomamos banho todo dia, porque o corpo sua e se suja todo dia.',
  },
  {
    k: 'fruta',
    q: 'Antes de comer a fruta, o que fazer com ela?',
    pic: '🍎',
    right: o('🚰', 'Lavar a fruta'),
    wrong: [
      o('😋', 'Comer sem lavar', 'f1-mundo-habito-descuidado'),
      o('👖', 'Guardar no bolso', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'A fruta passou por muitas mãos até chegar à sua casa.',
    explain: 'Lavamos frutas e verduras antes de comer para tirar a sujeira.',
  },
  {
    k: 'unhas',
    q: 'Como deixar as unhas limpas?',
    pic: '🖐️',
    right: o('✂️', 'Cortar com a ajuda de um adulto'),
    wrong: [
      o('😬', 'Roer as unhas', 'f1-mundo-habito-descuidado'),
      o('🤷', 'Deixar crescer sujas', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Debaixo das unhas compridas junta sujeira.',
    explain: 'Unhas curtas e limpas; quem corta é um adulto (ou com a ajuda dele).',
  },
  {
    k: 'cachorro',
    q: 'Brincou com o cachorro. Vai lanchar. E antes?',
    pic: '🐶',
    right: o('🧼', 'Lavar as mãos'),
    wrong: [
      o('👄', 'Pôr a mão na boca', 'f1-mundo-habito-descuidado'),
      o('🥪', 'Pegar o lanche assim', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O pelo do bicho também tem sujeira.',
    explain: 'Depois de brincar com animais, lavamos as mãos antes de comer.',
  },
];

/** Comida de todo dia × comida de vez em quando (prato colorido). */
const DIA: Option[] = [
  o('🍎', 'Maçã'),
  o('🍌', 'Banana'),
  o('🥕', 'Cenoura'),
  o('🥦', 'Brócolis'),
  o('🍚', 'Arroz'),
  o('🫘', 'Feijão'),
  o('🥚', 'Ovo'),
  o('🥛', 'Leite'),
  o('🐟', 'Peixe'),
  o('🍊', 'Laranja'),
  o('🍅', 'Tomate'),
  o('🥬', 'Alface'),
  o('🍉', 'Melancia'),
  o('💧', 'Água'),
  o('🥭', 'Manga'),
  o('🍍', 'Abacaxi'),
];
const FESTA: Option[] = [
  o('🍭', 'Pirulito'),
  o('🍬', 'Bala'),
  o('🍫', 'Chocolate'),
  o('🍟', 'Batata frita'),
  o('🥤', 'Refrigerante'),
  o('🍩', 'Rosquinha'),
  o('🧁', 'Bolinho'),
  o('🍰', 'Bolo'),
  o('🍪', 'Biscoito recheado'),
  o('🌭', 'Cachorro-quente'),
];

const SONO: Quiz[] = [
  {
    k: 'horas',
    q: 'Quanto uma criança precisa dormir por noite?',
    pic: '🛏️',
    right: o('🌙', 'Umas 10 horas'),
    wrong: [
      o('⏰', 'Só 3 horas', 'f1-mundo-habito-descuidado'),
      o('⏱️', 'Só 5 horas', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Criança dorme mais que adulto, porque está crescendo.',
    explain: 'Crianças de 6 a 12 anos precisam de 9 a 12 horas de sono por noite.',
  },
  {
    k: 'antes-dormir',
    q: 'Antes de dormir, o que ajuda a pegar no sono?',
    pic: '🌙',
    right: o('📖', 'Ouvir uma história'),
    wrong: [
      o('📱', 'Jogar no celular', 'f1-mundo-habito-descuidado'),
      o('🍫', 'Comer chocolate', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'A luz da tela deixa o cérebro acordado.',
    explain: 'Coisas calmas (história, música baixinha) ajudam o corpo a dormir; telas atrapalham.',
  },
  {
    k: 'mexer',
    q: 'O que deixa o corpo forte e disposto?',
    pic: '💪',
    right: o('⚽', 'Brincar e se mexer'),
    wrong: [
      o('🛋️', 'Ficar sentado o dia todo', 'f1-mundo-habito-descuidado'),
      o('📺', 'Ver TV o dia inteiro', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Os músculos ficam fortes quando trabalham.',
    explain: 'Correr, pular e brincar todo dia deixa os músculos, os ossos e o coração fortes.',
  },
  {
    k: 'sede',
    q: 'Correu muito e ficou com sede. O que beber?',
    pic: '🏃',
    right: o('💧', 'Água'),
    wrong: [o('🥤', 'Refrigerante', 'f1-mundo-guloseima'), o('☕', 'Café', 'f1-mundo-habito-descuidado')],
    hint: 'Qual bebida o corpo mais precisa?',
    explain: 'Água é a melhor bebida para matar a sede.',
  },
  {
    k: 'sol',
    q: 'Vai brincar no sol forte. O que usar?',
    pic: '☀️',
    right: o('🧢', 'Boné e protetor solar'),
    wrong: [
      o('🧣', 'Cachecol de lã', 'f1-mundo-habito-descuidado'),
      o('🧤', 'Luvas de frio', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O que protege a pele e a cabeça do sol?',
    explain: 'Boné, protetor solar e água protegem do sol forte.',
  },
  {
    k: 'por-que-dormir',
    q: 'Por que precisamos dormir?',
    pic: '😴',
    right: o('🌱', 'Para descansar e crescer'),
    wrong: [
      o('🤷', 'Porque não tem nada para fazer', 'f1-mundo-habito-descuidado'),
      o('🍽️', 'Para ficar com fome', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'O que o corpo faz enquanto a gente dorme?',
    explain: 'Dormindo, o corpo descansa, cresce e o cérebro guarda o que aprendemos.',
  },
  {
    k: 'febre',
    q: 'Está com febre e dor. O que fazer?',
    pic: '🤒',
    right: o('🧑', 'Avisar um adulto'),
    wrong: [
      o('💊', 'Tomar remédio sozinho', 'f1-mundo-habito-descuidado'),
      o('🏃', 'Correr no parque', 'f1-mundo-habito-descuidado'),
    ],
    hint: 'Quem sabe cuidar de quem está doente?',
    explain: 'Quando estamos doentes, avisamos um adulto. Remédio só com um adulto.',
  },
  {
    k: 'lanche',
    q: 'Qual é um bom lanche para levar à escola?',
    pic: '🎒',
    right: o('🍌', 'Fruta e água'),
    wrong: [
      o('🍬', 'Um saco de balas', 'f1-mundo-guloseima'),
      o('🍟', 'Salgadinho e refrigerante', 'f1-mundo-guloseima'),
    ],
    hint: 'Qual lanche dá energia sem muito açúcar e gordura?',
    explain: 'Fruta e água dão energia e fazem bem; doces e salgadinhos são de vez em quando.',
  },
  {
    k: 'bebida',
    q: 'Qual bebida é para tomar todo dia?',
    pic: '🥛',
    right: o('💧', 'Água'),
    wrong: [
      o('🥤', 'Refrigerante', 'f1-mundo-guloseima'),
      o('🧃', 'Suco de caixinha com açúcar', 'f1-mundo-guloseima'),
    ],
    hint: 'Ela não tem açúcar nenhum.',
    explain: 'Água é para todo dia; bebida com açúcar é de vez em quando.',
  },
];

const ORGANS: [Option, Option][] = [
  [o('🧠', 'Cérebro'), { text: 'Pensar' }],
  [o('🫀', 'Coração'), { text: 'Bombear o sangue' }],
  [o('🫁', 'Pulmões'), { text: 'Respirar' }],
  [o('🦴', 'Ossos'), { text: 'Sustentar o corpo' }],
  [o('🦷', 'Dentes'), { text: 'Mastigar' }],
  [o('👀', 'Olhos'), { text: 'Ver' }],
  [o('👂', 'Orelhas'), { text: 'Ouvir' }],
  [o('👃', 'Nariz'), { text: 'Cheirar' }],
  [o('🦶', 'Pés'), { text: 'Andar' }],
  [o('👅', 'Língua'), { text: 'Sentir o gosto' }],
];

export const corpoEmAcao: LearnGameDef = {
  id: 'corpo-em-acao',
  name: 'Corpo em Ação',
  howTo: 'Toque na resposta: o que cada parte do corpo faz e como cuidar dele.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    if (level === 1) {
      const s = pick(rng, SENSES);
      const others = Object.keys(PART).filter((p) => p !== s.part && !(s.not ?? []).includes(p));
      return quizItem(
        rng,
        {
          k: s.k,
          q: s.q,
          pic: s.pic,
          right: PART[s.part],
          wrong: others.map((p) => ({ ...PART[p], error: 'f1-mundo-sentido-trocado' })),
          hint: 'Faça de conta que está fazendo isso. Que parte do corpo se mexe?',
          explain: s.explain,
        },
        'cie-f1-corpo-partes',
        'corpo',
      );
    }
    if (level === 2) return quizItem(rng, pick(rng, HIGIENE), 'cie-f1-higiene', 'higiene');
    if (level === 3) {
      const kind = pick(rng, ['sort', 'sort', 'prato'] as const);
      if (kind === 'sort') {
        const a = sample(rng, DIA, 3);
        const b = sample(rng, FESTA, 3);
        return {
          mold: 'sort',
          key: `comida:${[...a, ...b].map((x) => x.emoji).join('')}`,
          objective: 'cie-f1-habitos-saudaveis',
          prompt: 'Comida de todo dia ou de vez em quando?',
          hint: 'Frutas, verduras, arroz e feijão são de todo dia. Doce é de festa.',
          explain: 'Doces, frituras e refrigerante não são proibidos, mas são só de vez em quando.',
          bins: [o('✅', 'Todo dia'), o('🎉', 'De vez em quando')],
          things: shuffle(rng, [
            ...a.map((x) => ({ ...x, bin: 0 })),
            ...b.map((x) => ({ ...x, bin: 1, error: 'f1-mundo-guloseima' })),
          ]),
        };
      }
      const good = sample(
        rng,
        DIA.filter((x) => x.emoji !== '💧'),
        4,
      )
        .map((x) => x.emoji!)
        .join('');
      const bad1 = sample(rng, FESTA, 3)
        .map((x) => x.emoji!)
        .join('');
      const bad2 = sample(rng, FESTA, 3)
        .map((x) => x.emoji!)
        .join('');
      return quizItem(
        rng,
        {
          k: `prato-${good}`,
          q: 'Qual prato é colorido e faz bem todo dia?',
          pic: '🍽️',
          right: { text: good },
          wrong: [
            { text: bad1, error: 'f1-mundo-guloseima' },
            { text: bad2, error: 'f1-mundo-guloseima' },
          ],
          hint: 'Procure o prato com frutas, verduras e legumes de várias cores.',
          explain: `O prato ${good} tem várias cores e alimentos de todo dia.`,
        },
        'cie-f1-habitos-saudaveis',
        'comida',
      );
    }
    if (level === 4) return quizItem(rng, pick(rng, SONO), 'cie-f1-habitos-saudaveis', 'saude');
    const pairs = sample(rng, ORGANS, 4);
    return {
      mold: 'match',
      key: `orgaos:${pairs
        .map((p) => p[0].text)
        .sort()
        .join('-')}`,
      objective: 'cie-f1-corpo-partes',
      prompt: 'Ligue cada parte do corpo ao que ela faz.',
      hint: 'Comece pela que você tem mais certeza.',
      explain: pairs.map((p) => `${p[0].text}: ${p[1].text?.toLowerCase()}`).join('; '),
      pairs,
    };
  },
};
