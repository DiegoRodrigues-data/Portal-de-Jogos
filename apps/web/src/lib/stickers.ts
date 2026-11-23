// Figurinhas do álbum: bichos do Cerrado, cada um com uma curiosidade verdadeira de uma
// linha. A ordem é a ordem em que são ganhas (a primeira partida dá o lobo-guará).

export type Sticker = {
  id: string;
  name: string;
  emoji: string;
  /** Uma linha, verdadeira, que uma criança entende. */
  fact: string;
  /** Cor de fundo da figurinha. */
  color: string;
};

export const STICKERS: Sticker[] = [
  {
    id: 'lobo-guara',
    name: 'Lobo-guará',
    emoji: '🐺',
    fact: 'Tem pernas compridas para ver por cima do capim e adora comer lobeira.',
    color: '#e8732c',
  },
  {
    id: 'arara-caninde',
    name: 'Arara-canindé',
    emoji: '🦜',
    fact: 'É azul e amarela e quebra cocos duros com o bico forte.',
    color: '#1c7ed6',
  },
  {
    id: 'coruja-buraqueira',
    name: 'Coruja-buraqueira',
    emoji: '🦉',
    fact: 'Mora num buraco no chão e fica acordada também de dia.',
    color: '#a07a4a',
  },
  {
    id: 'jabuti',
    name: 'Jabuti-piranga',
    emoji: '🐢',
    fact: 'É uma tartaruga de terra com manchinhas vermelhas nas patas.',
    color: '#2f9e44',
  },
  {
    id: 'borboleta',
    name: 'Borboleta',
    emoji: '🦋',
    fact: 'Sente o gosto das flores com os pés.',
    color: '#7048e8',
  },
  {
    id: 'quati',
    name: 'Quati',
    emoji: '🦝',
    fact: 'Anda em bando e segura o rabo listrado bem em pé.',
    color: '#b5651d',
  },
  {
    id: 'abelha-jatai',
    name: 'Abelha jataí',
    emoji: '🐝',
    fact: 'É uma abelha brasileira sem ferrão que faz mel.',
    color: '#f59f00',
  },
  {
    id: 'macaco-prego',
    name: 'Macaco-prego',
    emoji: '🐒',
    fact: 'Usa pedras como ferramenta para quebrar cocos.',
    color: '#8d6e63',
  },
  {
    id: 'perereca',
    name: 'Perereca',
    emoji: '🐸',
    fact: 'Tem ventosas nos dedos para subir em folhas e troncos.',
    color: '#0ca678',
  },
  {
    id: 'veado-campeiro',
    name: 'Veado-campeiro',
    emoji: '🦌',
    fact: 'Vive nos campos abertos e corre rapidinho quando se assusta.',
    color: '#c2410c',
  },
  {
    id: 'vaga-lume',
    name: 'Vaga-lume',
    emoji: '🪲',
    fact: 'É um besouro que acende a barriga para conversar no escuro.',
    color: '#5c7cfa',
  },
  {
    id: 'onca-pintada',
    name: 'Onça-pintada',
    emoji: '🐆',
    fact: 'É o maior felino das Américas e nada muito bem.',
    color: '#e67700',
  },
  {
    id: 'joaninha',
    name: 'Joaninha',
    emoji: '🐞',
    fact: 'Come pulgões e ajuda a cuidar das plantas.',
    color: '#e03131',
  },
  {
    id: 'pato-mergulhao',
    name: 'Pato-mergulhão',
    emoji: '🦆',
    fact: 'Mergulha nos rios limpinhos do Cerrado para pegar peixes.',
    color: '#1098ad',
  },
  { id: 'grilo', name: 'Grilo', emoji: '🦗', fact: 'Canta esfregando uma asa na outra.', color: '#5c940d' },
  {
    id: 'teiu',
    name: 'Teiú',
    emoji: '🦎',
    fact: 'É um lagarto grande que passa o frio dormindo na toca.',
    color: '#495057',
  },
  {
    id: 'morcego',
    name: 'Morcego',
    emoji: '🦇',
    fact: 'Muitos morcegos levam pólen de flor em flor, como as abelhas.',
    color: '#6741d9',
  },
  {
    id: 'formiga-sauva',
    name: 'Formiga saúva',
    emoji: '🐜',
    fact: 'Corta folhas para plantar um fungo, que é a comida dela.',
    color: '#a61e4d',
  },
  {
    id: 'dourado',
    name: 'Dourado',
    emoji: '🐟',
    fact: 'É um peixe que dá saltos para subir o rio.',
    color: '#fab005',
  },
  {
    id: 'carcara',
    name: 'Carcará',
    emoji: '🦅',
    fact: 'É uma ave esperta que anda no chão procurando comida.',
    color: '#5f3dc4',
  },
  {
    id: 'ourico-cacheiro',
    name: 'Ouriço-cacheiro',
    emoji: '🦔',
    fact: 'Tem espinhos e usa o rabo para se segurar nos galhos.',
    color: '#94785a',
  },
  {
    id: 'caracol',
    name: 'Caracol',
    emoji: '🐌',
    fact: 'Carrega a casa nas costas e anda devagarinho.',
    color: '#d6336c',
  },
  {
    id: 'lontra',
    name: 'Lontra',
    emoji: '🦦',
    fact: 'Tem o pelo tão fechadinho que a água não chega na pele.',
    color: '#1971c2',
  },
  {
    id: 'jiboia',
    name: 'Jiboia',
    emoji: '🐍',
    fact: 'Não tem veneno: caça dando um abraço bem apertado.',
    color: '#2b8a3e',
  },
];

export const STICKER_BY_ID: Record<string, Sticker> = Object.fromEntries(STICKERS.map((s) => [s.id, s]));
