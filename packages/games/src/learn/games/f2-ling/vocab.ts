// Vocabulário com figura em português, inglês e espanhol (usado pelo Vocabulário
// Temático e pelo Escute e Escreva). No espanhol, `esAlt` guarda as outras formas
// comuns na América Latina ou na Espanha (aceitas ao digitar).
export type Theme =
  | 'animais'
  | 'comida'
  | 'cores'
  | 'roupas'
  | 'escola'
  | 'corpo'
  | 'casa'
  | 'natureza'
  | 'transporte'
  | 'pessoas';

export type Vocab = { e: string; pt: string; en: string; es: string; t: Theme; esAlt?: string[] };

const v = (e: string, pt: string, en: string, es: string, t: Theme, esAlt?: string[]): Vocab => ({
  e,
  pt,
  en,
  es,
  t,
  esAlt,
});

export const VOCAB: Vocab[] = [
  // bichos
  v('🐶', 'cachorro', 'dog', 'perro', 'animais'),
  v('🐱', 'gato', 'cat', 'gato', 'animais'),
  v('🐦', 'pássaro', 'bird', 'pájaro', 'animais'),
  v('🐟', 'peixe', 'fish', 'pez', 'animais'),
  v('🐴', 'cavalo', 'horse', 'caballo', 'animais'),
  v('🐄', 'vaca', 'cow', 'vaca', 'animais'),
  v('🐷', 'porco', 'pig', 'cerdo', 'animais'),
  v('🐑', 'ovelha', 'sheep', 'oveja', 'animais'),
  v('🐔', 'galinha', 'chicken', 'gallina', 'animais'),
  v('🦆', 'pato', 'duck', 'pato', 'animais'),
  v('🐰', 'coelho', 'rabbit', 'conejo', 'animais'),
  v('🐭', 'rato', 'mouse', 'ratón', 'animais'),
  v('🐸', 'sapo', 'frog', 'rana', 'animais'),
  v('🐵', 'macaco', 'monkey', 'mono', 'animais'),
  v('🐘', 'elefante', 'elephant', 'elefante', 'animais'),
  v('🦁', 'leão', 'lion', 'león', 'animais'),
  v('🐻', 'urso', 'bear', 'oso', 'animais'),
  v('🦒', 'girafa', 'giraffe', 'jirafa', 'animais'),
  v('🐢', 'tartaruga', 'turtle', 'tortuga', 'animais'),
  v('🐍', 'cobra', 'snake', 'serpiente', 'animais'),
  v('🦋', 'borboleta', 'butterfly', 'mariposa', 'animais'),
  v('🐝', 'abelha', 'bee', 'abeja', 'animais'),
  v('🦉', 'coruja', 'owl', 'búho', 'animais'),
  v('🐺', 'lobo', 'wolf', 'lobo', 'animais'),
  // comida
  v('🍎', 'maçã', 'apple', 'manzana', 'comida'),
  v('🍌', 'banana', 'banana', 'plátano', 'comida', ['banana']),
  v('🍇', 'uvas', 'grapes', 'uvas', 'comida'),
  v('🍓', 'morango', 'strawberry', 'fresa', 'comida', ['frutilla']),
  v('🍊', 'laranja', 'orange', 'naranja', 'comida'),
  v('🍉', 'melancia', 'watermelon', 'sandía', 'comida'),
  v('🍞', 'pão', 'bread', 'pan', 'comida'),
  v('🧀', 'queijo', 'cheese', 'queso', 'comida'),
  v('🥛', 'leite', 'milk', 'leche', 'comida'),
  v('🥚', 'ovo', 'egg', 'huevo', 'comida'),
  v('🍚', 'arroz', 'rice', 'arroz', 'comida'),
  v('🎂', 'bolo', 'cake', 'pastel', 'comida', ['tarta', 'torta']),
  v('🥕', 'cenoura', 'carrot', 'zanahoria', 'comida'),
  v('🍅', 'tomate', 'tomato', 'tomate', 'comida'),
  v('🍋', 'limão', 'lemon', 'limón', 'comida'),
  v('🍦', 'sorvete', 'ice cream', 'helado', 'comida'),
  v('🍯', 'mel', 'honey', 'miel', 'comida'),
  v('🍪', 'biscoito', 'cookie', 'galleta', 'comida'),
  // cores
  v('🔴', 'vermelho', 'red', 'rojo', 'cores'),
  v('🔵', 'azul', 'blue', 'azul', 'cores'),
  v('🟢', 'verde', 'green', 'verde', 'cores'),
  v('🟡', 'amarelo', 'yellow', 'amarillo', 'cores'),
  v('⚫', 'preto', 'black', 'negro', 'cores'),
  v('⚪', 'branco', 'white', 'blanco', 'cores'),
  v('🟣', 'roxo', 'purple', 'morado', 'cores'),
  v('🟤', 'marrom', 'brown', 'marrón', 'cores'),
  v('🩷', 'cor-de-rosa', 'pink', 'rosa', 'cores'),
  // roupas
  v('👕', 'camiseta', 'T-shirt', 'camiseta', 'roupas'),
  v('👖', 'calça', 'pants', 'pantalón', 'roupas'),
  v('👗', 'vestido', 'dress', 'vestido', 'roupas'),
  v('👞', 'sapato', 'shoe', 'zapato', 'roupas'),
  v('🧦', 'meias', 'socks', 'calcetines', 'roupas'),
  v('🧢', 'boné', 'cap', 'gorra', 'roupas'),
  v('👒', 'chapéu', 'hat', 'sombrero', 'roupas'),
  v('🧥', 'casaco', 'coat', 'abrigo', 'roupas'),
  v('🧤', 'luvas', 'gloves', 'guantes', 'roupas'),
  v('🧣', 'cachecol', 'scarf', 'bufanda', 'roupas'),
  // escola
  v('✏️', 'lápis', 'pencil', 'lápiz', 'escola'),
  v('📕', 'livro', 'book', 'libro', 'escola'),
  v('✂️', 'tesoura', 'scissors', 'tijeras', 'escola'),
  v('🎒', 'mochila', 'backpack', 'mochila', 'escola'),
  v('📏', 'régua', 'ruler', 'regla', 'escola'),
  v('📓', 'caderno', 'notebook', 'cuaderno', 'escola'),
  v('🖊️', 'caneta', 'pen', 'bolígrafo', 'escola', ['lapicero']),
  v('🏫', 'escola', 'school', 'escuela', 'escola'),
  v('👩‍🏫', 'professora', 'teacher', 'maestra', 'escola'),
  v('🖍️', 'giz de cera', 'crayon', 'crayón', 'escola', ['cera']),
  // corpo
  v('👁️', 'olho', 'eye', 'ojo', 'corpo'),
  v('👂', 'orelha', 'ear', 'oreja', 'corpo'),
  v('👃', 'nariz', 'nose', 'nariz', 'corpo'),
  v('👄', 'boca', 'mouth', 'boca', 'corpo'),
  v('✋', 'mão', 'hand', 'mano', 'corpo'),
  v('🦶', 'pé', 'foot', 'pie', 'corpo'),
  v('🦷', 'dente', 'tooth', 'diente', 'corpo'),
  v('💪', 'braço', 'arm', 'brazo', 'corpo'),
  v('🦵', 'perna', 'leg', 'pierna', 'corpo'),
  // casa
  v('🏠', 'casa', 'house', 'casa', 'casa'),
  v('🛏️', 'cama', 'bed', 'cama', 'casa'),
  v('🪑', 'cadeira', 'chair', 'silla', 'casa'),
  v('🚪', 'porta', 'door', 'puerta', 'casa'),
  v('🪟', 'janela', 'window', 'ventana', 'casa'),
  v('🔑', 'chave', 'key', 'llave', 'casa'),
  v('🛋️', 'sofá', 'sofa', 'sofá', 'casa'),
  v('📺', 'televisão', 'television', 'televisión', 'casa'),
  v('🍽️', 'prato', 'plate', 'plato', 'casa'),
  v('🛁', 'banheira', 'bathtub', 'bañera', 'casa'),
  v('🕯️', 'vela', 'candle', 'vela', 'casa'),
  // natureza
  v('☀️', 'sol', 'sun', 'sol', 'natureza'),
  v('🌙', 'lua', 'moon', 'luna', 'natureza'),
  v('⭐', 'estrela', 'star', 'estrella', 'natureza'),
  v('☁️', 'nuvem', 'cloud', 'nube', 'natureza'),
  v('🌧️', 'chuva', 'rain', 'lluvia', 'natureza'),
  v('❄️', 'neve', 'snow', 'nieve', 'natureza'),
  v('🌳', 'árvore', 'tree', 'árbol', 'natureza'),
  v('🌸', 'flor', 'flower', 'flor', 'natureza'),
  v('⛰️', 'montanha', 'mountain', 'montaña', 'natureza'),
  v('🌈', 'arco-íris', 'rainbow', 'arcoíris', 'natureza'),
  v('🌊', 'onda', 'wave', 'ola', 'natureza'),
  v('🍃', 'folha', 'leaf', 'hoja', 'natureza'),
  v('🔥', 'fogo', 'fire', 'fuego', 'natureza'),
  // transporte
  v('🚌', 'ônibus', 'bus', 'autobús', 'transporte'),
  v('✈️', 'avião', 'airplane', 'avión', 'transporte'),
  v('🚲', 'bicicleta', 'bicycle', 'bicicleta', 'transporte'),
  v('🚂', 'trem', 'train', 'tren', 'transporte'),
  v('🚢', 'navio', 'ship', 'barco', 'transporte'),
  v('🚁', 'helicóptero', 'helicopter', 'helicóptero', 'transporte'),
  v('🚗', 'carro', 'car', 'coche', 'transporte', ['carro', 'auto']),
  v('🚀', 'foguete', 'rocket', 'cohete', 'transporte'),
  // pessoas
  v('👶', 'bebê', 'baby', 'bebé', 'pessoas'),
  v('👧', 'menina', 'girl', 'niña', 'pessoas'),
  v('👦', 'menino', 'boy', 'niño', 'pessoas'),
  v('👵', 'avó', 'grandmother', 'abuela', 'pessoas'),
  v('👴', 'avô', 'grandfather', 'abuelo', 'pessoas'),
  v('🧑‍🍳', 'cozinheiro', 'cook', 'cocinero', 'pessoas'),
  v('🧑‍🚒', 'bombeiro', 'firefighter', 'bombero', 'pessoas'),
  v('🧑‍🌾', 'agricultor', 'farmer', 'agricultor', 'pessoas'),
  v('🧑‍✈️', 'piloto', 'pilot', 'piloto', 'pessoas'),
];

export const THEMES_EASY: Theme[] = ['animais', 'comida', 'cores'];
export const THEMES_MID: Theme[] = ['roupas', 'escola', 'corpo', 'casa'];
export const THEMES_HARD: Theme[] = ['natureza', 'transporte', 'pessoas'];
export const THEME_NAME: Record<Theme, string> = {
  animais: 'bichos',
  comida: 'comida',
  cores: 'cores',
  roupas: 'roupas',
  escola: 'escola',
  corpo: 'corpo',
  casa: 'casa',
  natureza: 'natureza',
  transporte: 'transportes',
  pessoas: 'pessoas',
};

/** Números por extenso (1 a 20). */
export const NUMBERS: Record<'en' | 'es', string[]> = {
  en: [
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
    'twenty',
  ],
  es: [
    'uno',
    'dos',
    'tres',
    'cuatro',
    'cinco',
    'seis',
    'siete',
    'ocho',
    'nueve',
    'diez',
    'once',
    'doce',
    'trece',
    'catorce',
    'quince',
    'dieciséis',
    'diecisiete',
    'dieciocho',
    'diecinueve',
    'veinte',
  ],
};
