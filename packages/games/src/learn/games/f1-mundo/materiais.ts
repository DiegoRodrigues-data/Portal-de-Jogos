// De Que É Feito?: madeira, metal, vidro, plástico e tecido — de que são feitos os
// objetos, por que (propriedades) e de onde vem cada material. Só objetos de material claro.
import { pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { o, quizItem, t, type Quiz } from './util';

type Mat = 'madeira' | 'metal' | 'vidro' | 'plastico' | 'tecido';
const MATS: Mat[] = ['madeira', 'metal', 'vidro', 'plastico', 'tecido'];

/** Material como opção: nome com a cor do material (o nome vem sempre escrito). */
const MAT: Record<Mat, Option> = {
  madeira: { text: 'Madeira', color: '#c08552' },
  metal: { text: 'Metal', color: '#adb5bd' },
  vidro: { text: 'Vidro', color: '#74c0fc' },
  plastico: { text: 'Plástico', color: '#ff8787' },
  tecido: { text: 'Tecido', color: '#da77f2' },
};

const OBJ: Record<Mat, Option[]> = {
  madeira: [
    o('✏️', 'Lápis'),
    o('🥢', 'Palitinhos (hashi)'),
    o('🎻', 'Violino'),
    o('🪃', 'Bumerangue'),
    o('🛶', 'Canoa'),
    o('🚪', 'Porta'),
    o('🪵', 'Tronco'),
  ],
  metal: [
    o('🔑', 'Chave'),
    o('🥄', 'Colher'),
    o('📎', 'Clipe'),
    o('🧷', 'Alfinete'),
    o('🪙', 'Moeda'),
    o('🔔', 'Sino'),
    o('⚓', 'Âncora'),
    o('🥫', 'Lata'),
    o('🔩', 'Parafuso'),
    o('🔗', 'Corrente'),
  ],
  vidro: [o('🪟', 'Janela'), o('🫙', 'Pote de geleia'), o('🪞', 'Espelho')],
  plastico: [
    o('🪣', 'Balde'),
    o('🪥', 'Escova de dentes'),
    o('🍼', 'Mamadeira'),
    o('🛟', 'Boia'),
    o('🥽', 'Óculos de natação'),
    o('🧴', 'Frasco de xampu'),
  ],
  tecido: [
    o('👕', 'Camiseta'),
    o('👖', 'Calça'),
    o('🧦', 'Meias'),
    o('🧣', 'Cachecol'),
    o('👗', 'Vestido'),
    o('🧢', 'Boné'),
    o('🩳', 'Bermuda'),
    o('🧸', 'Ursinho de pelúcia'),
  ],
};

const P = 'f1-mundo-propriedade';
const M = 'f1-mundo-material-trocado';

const PROPRIEDADES: Quiz[] = [
  {
    k: 'luz',
    q: 'Qual material deixa a luz passar?',
    pic: '☀️',
    right: MAT.vidro,
    wrong: [
      { ...MAT.madeira, error: P },
      { ...MAT.metal, error: P },
    ],
    hint: 'Pela janela a gente vê a rua.',
    explain: 'O vidro é transparente: deixa a luz passar. Por isso as janelas são de vidro.',
  },
  {
    k: 'macio',
    q: 'Qual material é macio e dobra fácil?',
    pic: '🛏️',
    right: MAT.tecido,
    wrong: [
      { ...MAT.vidro, error: P },
      { ...MAT.metal, error: P },
    ],
    hint: 'Do que é feita a sua roupa?',
    explain: 'O tecido é macio e flexível: por isso fazemos roupas e lençóis com ele.',
  },
  {
    k: 'ima',
    q: 'O ímã puxa qual destes?',
    pic: '🧲',
    right: o('📎', 'Clipe'),
    wrong: [o('✏️', 'Lápis', P), o('🧦', 'Meia', P)],
    hint: 'O ímã puxa alguns metais, como o ferro.',
    explain: 'O clipe é de aço, um metal feito de ferro, e o ímã puxa o ferro.',
  },
  {
    k: 'quebra',
    q: 'Qual destes quebra fácil se cair no chão?',
    pic: '💥',
    right: o('🪞', 'Espelho'),
    wrong: [o('🧦', 'Meia', P), o('🧸', 'Ursinho de pelúcia', P)],
    hint: 'Qual é feito de vidro?',
    explain: 'O espelho é de vidro, e o vidro é duro mas quebra fácil.',
  },
  {
    k: 'boia',
    q: 'Qual destes boia na água?',
    pic: '🌊',
    right: o('🪵', 'Pedaço de madeira'),
    wrong: [o('🔑', 'Chave', P), o('🪙', 'Moeda', P)],
    hint: 'As canoas antigas eram feitas desse material.',
    explain: 'A madeira é leve e boia; a chave e a moeda são de metal e afundam.',
  },
  {
    k: 'panela',
    q: 'A panela vai ao fogo. Qual material é melhor?',
    pic: '🔥',
    right: MAT.metal,
    wrong: [
      { ...MAT.plastico, error: P },
      { ...MAT.madeira, error: P },
    ],
    hint: 'O plástico derrete e a madeira pega fogo...',
    explain: 'O metal aguenta o fogo e deixa o calor passar para a comida.',
  },
  {
    k: 'capa',
    q: 'A capa de chuva não deixa a água passar. Ela é de...',
    pic: '🌧️',
    right: MAT.plastico,
    wrong: [t('Papel', P), t('Algodão', P)],
    hint: 'Papel e algodão ficam encharcados.',
    explain: 'O plástico é impermeável: a água escorre e não passa.',
  },
  {
    k: 'pote',
    q: 'Quer ver o que tem dentro do pote sem abrir. O pote é de...',
    pic: '🫙',
    right: MAT.vidro,
    wrong: [
      { ...MAT.madeira, error: P },
      { ...MAT.metal, error: P },
    ],
    hint: 'Qual material é transparente?',
    explain: 'O vidro é transparente: dá para ver o que tem dentro.',
  },
  {
    k: 'bebe',
    q: 'Por que o copo do bebê é de plástico, e não de vidro?',
    pic: '👶',
    right: t('Não quebra fácil'),
    wrong: [t('Deixa a luz passar', P), t('Boia na água', P)],
    hint: 'O que acontece quando o bebê deixa o copo cair?',
    explain: 'O plástico é leve e não quebra fácil, por isso é mais seguro para o bebê.',
  },
  {
    k: 'tesoura',
    q: 'A tesoura precisa cortar. A lâmina é de...',
    pic: '✂️',
    right: MAT.metal,
    wrong: [
      { ...MAT.tecido, error: P },
      { ...MAT.vidro, error: P },
    ],
    hint: 'Precisa ser duro e não quebrar.',
    explain: 'O metal é duro e resistente: a lâmina corta sem quebrar.',
  },
];

const ORIGENS: Quiz[] = [
  {
    k: 'madeira',
    q: 'De onde vem a madeira?',
    pic: '🪵',
    right: o('🌳', 'Das árvores'),
    wrong: [o('⛰️', 'Das rochas', M), o('🐑', 'Das ovelhas', M)],
    hint: 'O tronco é...',
    explain: 'A madeira vem do tronco das árvores.',
  },
  {
    k: 'vidro',
    q: 'O vidro é feito principalmente de...',
    pic: '🪟',
    right: o('🏖️', 'Areia'),
    wrong: [o('🌳', 'Madeira', M), o('🐑', 'Lã', M)],
    hint: 'É derretido num forno bem quente.',
    explain: 'O vidro é feito de areia derretida num forno muito quente.',
  },
  {
    k: 'algodao',
    q: 'O algodão da camiseta vem de...',
    pic: '👕',
    right: o('🌱', 'Uma planta'),
    wrong: [o('⛰️', 'Uma rocha', M), o('🐑', 'Uma ovelha', M)],
    hint: 'O algodoeiro é uma planta com bolinhas brancas.',
    explain: 'O algodão vem de uma planta, o algodoeiro; o fio vira tecido.',
  },
  {
    k: 'la',
    q: 'A lã do cachecol vem de...',
    pic: '🧣',
    right: o('🐑', 'Ovelhas'),
    wrong: [o('🌳', 'Árvores', M), o('⛰️', 'Rochas', M)],
    hint: 'Que bicho tem um pelo bem fofinho?',
    explain: 'A lã é o pelo das ovelhas, cortado sem machucar.',
  },
  {
    k: 'metal',
    q: 'O metal vem de...',
    pic: '🔩',
    right: o('⛰️', 'Rochas tiradas da terra'),
    wrong: [o('🌳', 'Árvores', M), o('🏖️', 'Areia da praia', M)],
    hint: 'Ele é tirado de minas, debaixo da terra.',
    explain: 'Os metais vêm de rochas (minérios) tiradas da terra.',
  },
  {
    k: 'papel',
    q: 'O papel é feito de...',
    pic: '📄',
    right: o('🌳', 'Madeira das árvores'),
    wrong: [o('⛰️', 'Rochas', M), o('🐑', 'Lã', M)],
    hint: 'Por isso reciclar papel salva árvores.',
    explain: 'O papel é feito da madeira das árvores; reciclar papel poupa árvores.',
  },
  {
    k: 'plastico',
    q: 'A maior parte do plástico é feita de...',
    pic: '🪣',
    right: o('🛢️', 'Petróleo'),
    wrong: [o('🌳', 'Madeira', M), o('🏖️', 'Areia', M)],
    hint: 'É o mesmo óleo que vira gasolina.',
    explain: 'A maior parte do plástico é feita do petróleo, que vem de debaixo da terra.',
  },
  {
    k: 'brinquedo-antigo',
    q: 'Antes de existir o plástico, os brinquedos eram de...',
    pic: '🪀',
    right: o('🪵', 'Madeira e pano'),
    wrong: [o('🧴', 'Plástico', M), o('💻', 'Telas', M)],
    hint: 'Bem antigamente, o plástico ainda não tinha sido inventado.',
    explain: 'Os brinquedos antigos eram de madeira, pano, lata e barro.',
  },
  {
    k: 'leite-antigo',
    q: 'Antigamente, a garrafa de leite era de...',
    pic: '🥛',
    right: MAT.vidro,
    wrong: [
      { ...MAT.plastico, error: M },
      { ...MAT.tecido, error: M },
    ],
    hint: 'Ela era lavada e usada de novo.',
    explain: 'O leite vinha em garrafas de vidro, que voltavam para ser lavadas e reusadas.',
  },
];

export const deQueEFeito: LearnGameDef = {
  id: 'de-que-e-feito',
  name: 'De Que É Feito?',
  howTo: 'Descubra de que material é feito cada objeto.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const m = pick(rng, MATS);
      const x = pick(rng, OBJ[m]);
      return quizItem(
        rng,
        {
          k: `${x.emoji}`,
          q: `De que é feito: ${x.text}?`,
          pic: x.emoji,
          right: MAT[m],
          wrong: MATS.filter((n) => n !== m).map((n) => ({ ...MAT[n], error: M })),
          hint: 'É duro ou macio? Frio? Dá para ver através dele?',
          explain: `${x.text}: ${MAT[m].text!.toLowerCase()}.`,
        },
        'cie-f1-materiais-objetos',
        'feito',
        level === 1 ? 2 : 3,
      );
    }
    if (level === 3) {
      const mats = sample(rng, MATS, 3);
      const chosen = mats.flatMap((m) =>
        sample(rng, OBJ[m], 2).map((x) => ({ ...x, bin: mats.indexOf(m), error: M })),
      );
      return {
        mold: 'sort',
        key: `feito:${chosen.map((x) => x.emoji).join('')}`,
        objective: 'cie-f1-materiais-objetos',
        prompt: 'Separe os objetos pelo material.',
        hint: 'Pegue um de cada vez e pense: do que ele é feito?',
        explain: chosen.map((x) => `${x.emoji} ${MAT[mats[x.bin]].text!.toLowerCase()}`).join(', '),
        bins: mats.map((m) => MAT[m]),
        things: shuffle(rng, chosen),
      };
    }
    if (level === 4) return quizItem(rng, pick(rng, PROPRIEDADES), 'cie-f1-materiais-propriedades', 'prop');
    return quizItem(rng, pick(rng, ORIGENS), 'cie-f1-materiais-objetos', 'origem');
  },
};
