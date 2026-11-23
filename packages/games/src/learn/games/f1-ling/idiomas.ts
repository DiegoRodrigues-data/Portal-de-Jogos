// Jogos de idiomas do grupo f1-ling: Memória Bilíngue, Pinte em Inglês, Mochila do
// Viajante e Olá, Amigo! Funcionam lendo (com figura de apoio); a voz, quando existir,
// só ajuda.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option, ShapeName, Visual } from '../../types';
import { plain, titleCase } from './data';

type Word = { pt: string; en: string; es: string; e: string };
const w = (pt: string, en: string, es: string, e: string): Word => ({ pt, en, es, e });

// ================================================================== Memória Bilíngue

const ANIMALS: Word[] = [
  w('gato', 'cat', 'gato', '🐱'),
  w('cachorro', 'dog', 'perro', '🐶'),
  w('peixe', 'fish', 'pez', '🐟'),
  w('pássaro', 'bird', 'pájaro', '🐦'),
  w('vaca', 'cow', 'vaca', '🐄'),
  w('cavalo', 'horse', 'caballo', '🐴'),
  w('pato', 'duck', 'pato', '🦆'),
  w('porco', 'pig', 'cerdo', '🐷'),
  w('sapo', 'frog', 'rana', '🐸'),
  w('abelha', 'bee', 'abeja', '🐝'),
  w('coelho', 'rabbit', 'conejo', '🐰'),
  w('macaco', 'monkey', 'mono', '🐒'),
  w('leão', 'lion', 'león', '🦁'),
  w('urso', 'bear', 'oso', '🐻'),
  w('rato', 'mouse', 'ratón', '🐭'),
  w('tartaruga', 'turtle', 'tortuga', '🐢'),
  w('elefante', 'elephant', 'elefante', '🐘'),
  w('galinha', 'chicken', 'gallina', '🐔'),
  w('coruja', 'owl', 'búho', '🦉'),
  w('borboleta', 'butterfly', 'mariposa', '🦋'),
  w('aranha', 'spider', 'araña', '🕷️'),
  w('ovelha', 'sheep', 'oveja', '🐑'),
  w('tigre', 'tiger', 'tigre', '🐅'),
  w('girafa', 'giraffe', 'jirafa', '🦒'),
  w('baleia', 'whale', 'ballena', '🐳'),
];
const NATURE_BODY: Word[] = [
  w('sol', 'sun', 'sol', '☀️'),
  w('lua', 'moon', 'luna', '🌙'),
  w('estrela', 'star', 'estrella', '⭐'),
  w('árvore', 'tree', 'árbol', '🌳'),
  w('flor', 'flower', 'flor', '🌸'),
  w('chuva', 'rain', 'lluvia', '🌧️'),
  w('nuvem', 'cloud', 'nube', '☁️'),
  w('mar', 'sea', 'mar', '🌊'),
  w('arco-íris', 'rainbow', 'arcoíris', '🌈'),
  w('neve', 'snow', 'nieve', '❄️'),
  w('mão', 'hand', 'mano', '✋'),
  w('pé', 'foot', 'pie', '🦶'),
  w('olho', 'eye', 'ojo', '👁️'),
  w('orelha', 'ear', 'oreja', '👂'),
  w('nariz', 'nose', 'nariz', '👃'),
  w('boca', 'mouth', 'boca', '👄'),
  w('dente', 'tooth', 'diente', '🦷'),
];
const MEM_ALL = [...ANIMALS, ...NATURE_BODY];

export const memoriaBilingue: LearnGameDef = {
  id: 'memoria-bilingue',
  name: 'Memória Bilíngue',
  howTo: 'Toque numa figura e depois no nome dela em inglês ou em espanhol.',
  levels: 5,
  rounds: 6,
  scene: 'ceu',
  generate(level, rng) {
    const n = level === 1 || level === 3 || level === 5 ? 3 : 4;
    const pool = level === 1 || level === 3 ? ANIMALS : MEM_ALL;
    const words = sample(rng, pool, n);
    const en = level <= 2;
    const lang = en ? 'inglês' : 'espanhol';
    const key = `mem:${level}:${words
      .map((x) => x.en)
      .sort()
      .join('-')}`;
    if (level === 5) {
      return {
        mold: 'match',
        key,
        objective: 'idi-f1-espanhol-palavras',
        prompt: 'Ligue a palavra em inglês à mesma em espanhol.',
        hint: 'Olhe a figura: como se diz isso em espanhol?',
        explain: words.map((x) => `${x.e} ${x.en} = ${x.es}`).join('; '),
        pairs: words.map((x) => [{ emoji: x.e, text: x.en }, { text: x.es }]),
      };
    }
    return {
      mold: 'match',
      key,
      objective: en ? 'idi-f1-ingles-palavras' : 'idi-f1-espanhol-palavras',
      prompt: `Ligue cada figura ao nome em ${lang}.`,
      hint: en
        ? 'Comece pelas palavras que você já conhece.'
        : 'Muitas palavras em espanhol parecem com o português. Comece por elas!',
      explain: words.map((x) => `${x.e} ${x.pt} = ${en ? x.en : x.es}`).join('; '),
      pairs: words.map((x) => [{ emoji: x.e }, { text: en ? x.en : x.es }]),
    };
  },
};

// ================================================================== Pinte em Inglês

type Color = { en: string; pt: string; hex: string; tip: string };
const COLORS: Color[] = [
  { en: 'red', pt: 'vermelho', hex: '#e03131', tip: 'Red é a cor do morango 🍓.' },
  { en: 'blue', pt: 'azul', hex: '#1c7ed6', tip: 'Blue é a cor do céu num dia bonito.' },
  { en: 'yellow', pt: 'amarelo', hex: '#fcc419', tip: 'Yellow é a cor da banana 🍌.' },
  { en: 'green', pt: 'verde', hex: '#2f9e44', tip: 'Green é a cor das folhas 🍃.' },
  {
    en: 'orange',
    pt: 'laranja',
    hex: '#f76707',
    tip: 'Orange é a cor da laranja (e é o nome da fruta também!).',
  },
  { en: 'purple', pt: 'roxo', hex: '#7048e8', tip: 'Purple é a cor da uva 🍇.' },
  { en: 'pink', pt: 'rosa', hex: '#f06595', tip: 'Pink é a cor do flamingo 🦩.' },
  { en: 'brown', pt: 'marrom', hex: '#8d5524', tip: 'Brown é a cor do chocolate 🍫.' },
];
type Shape = { en: string; pt: string; s: ShapeName; tip: string };
const SHAPES: Shape[] = [
  { en: 'circle', pt: 'círculo', s: 'circle', tip: 'Circle é redondo, como uma roda.' },
  { en: 'square', pt: 'quadrado', s: 'square', tip: 'Square tem 4 lados iguais.' },
  { en: 'triangle', pt: 'triângulo', s: 'triangle', tip: 'Triangle tem 3 lados (tri = três).' },
  {
    en: 'rectangle',
    pt: 'retângulo',
    s: 'rectangle',
    tip: 'Rectangle tem 4 lados: dois compridos e dois curtos.',
  },
  { en: 'star', pt: 'estrela', s: 'star', tip: 'Star é a estrela que brilha no céu.' },
  { en: 'heart', pt: 'coração', s: 'heart', tip: 'Heart é o coração, o desenho do carinho.' },
  { en: 'diamond', pt: 'losango', s: 'diamond', tip: 'Diamond é o losango, parecido com uma pipa.' },
  { en: 'oval', pt: 'oval', s: 'oval', tip: 'Oval tem o formato de um ovo.' },
];
const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const THINGS: { e: string; one: string; many: string; pt: string }[] = [
  { e: '⭐', one: 'star', many: 'stars', pt: 'estrelas' },
  { e: '🍎', one: 'apple', many: 'apples', pt: 'maçãs' },
  { e: '🎈', one: 'balloon', many: 'balloons', pt: 'balões' },
  { e: '🐟', one: 'fish', many: 'fish', pt: 'peixes' },
  { e: '🐱', one: 'cat', many: 'cats', pt: 'gatos' },
  { e: '🦆', one: 'duck', many: 'ducks', pt: 'patos' },
  { e: '🌸', one: 'flower', many: 'flowers', pt: 'flores' },
  { e: '🚗', one: 'car', many: 'cars', pt: 'carros' },
  { e: '⚽', one: 'ball', many: 'balls', pt: 'bolas' },
  { e: '🐞', one: 'ladybug', many: 'ladybugs', pt: 'joaninhas' },
];
const shapeV = (s: ShapeName, hex: string): Visual => ({ kind: 'shape', shape: s, color: hex, size: 'md' });

export const pinteEmIngles: LearnGameDef = {
  id: 'pinte-em-ingles',
  name: 'Pinte em Inglês',
  howTo: 'Leia o pedido em inglês e toque na figura certa.',
  levels: 6,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const pool = level === 1 ? COLORS.slice(0, 5) : COLORS;
      const [c, ...others] = sample(rng, pool, level === 1 ? 3 : 4);
      const opt = (x: Color, error?: string): Option => ({ visual: shapeV('circle', x.hex), error });
      return {
        mold: 'choice',
        key: `pinte:${level}:${c.en}`,
        objective: 'idi-f1-ingles-cores-formas',
        prompt: level === 1 ? `${c.en.toUpperCase()} quer dizer ${c.pt}. Touch ${c.en}!` : `Touch ${c.en}!`,
        hint: c.tip,
        explain: `${c.en} = ${c.pt}`,
        ...choices(
          rng,
          opt(c),
          others.map((x) => opt(x, 'f1-ling-cor-trocada')),
          level === 1 ? 3 : 4,
        ),
      };
    }
    if (level === 3) {
      const [s, ...others] = sample(rng, SHAPES.slice(0, 6), 4);
      const hex = pick(rng, COLORS).hex;
      return {
        mold: 'choice',
        key: `pinte:3:${s.en}`,
        objective: 'idi-f1-ingles-cores-formas',
        prompt: `Touch the ${s.en}!`,
        hint: s.tip,
        explain: `${s.en} = ${s.pt}`,
        ...choices(
          rng,
          { visual: shapeV(s.s, hex) },
          others.map((x) => ({ visual: shapeV(x.s, hex), error: 'f1-ling-forma-trocada' })),
          4,
        ),
      };
    }
    if (level === 4) {
      const [c, c2, c3] = sample(rng, COLORS, 3);
      const [s, s2, s3] = sample(rng, SHAPES, 3);
      const wrong: Option[] = [
        { visual: shapeV(s.s, c2.hex), error: 'f1-ling-cor-trocada' },
        { visual: shapeV(s2.s, c.hex), error: 'f1-ling-forma-trocada' },
        { visual: shapeV(s3.s, c3.hex) },
      ];
      return {
        mold: 'choice',
        key: `pinte:4:${c.en}-${s.en}`,
        objective: 'idi-f1-ingles-cores-formas',
        prompt: `Touch the ${c.en} ${s.en}!`,
        hint: `Duas pistas: a cor (${c.en}) e a forma (${s.en}). ${s.tip}`,
        explain: `${c.en} ${s.en} = ${s.pt} ${c.pt}`,
        ...choices(rng, { visual: shapeV(s.s, c.hex) }, shuffle(rng, wrong), 4),
      };
    }
    if (level === 5) {
      const n = int(rng, 1, 10);
      const t = pick(rng, THINGS);
      const group = (k: number, error?: string): Option => ({
        visual: { kind: 'emojis', emoji: t.e, count: k, layout: k <= 6 ? 'dice' : 'grid' },
        error,
      });
      const wrong = [n + 1, n - 1, n + 2, n - 2]
        .filter((k) => k >= 1 && k <= 10)
        .map((k) => group(k, Math.abs(k - n) === 1 ? 'vizinho' : undefined));
      return {
        mold: 'choice',
        key: `pinte:5:${n}${t.one}`,
        objective: 'idi-f1-ingles-numeros',
        prompt: `Touch ${NUMBERS[n - 1]} ${n === 1 ? t.one : t.many}!`,
        hint: 'Conte em inglês, tocando em cada um: one, two, three...',
        explain: `${NUMBERS[n - 1]} = ${n} ${n === 1 ? '' : t.pt}`.trim(),
        ...choices(rng, group(n), wrong, 3),
      };
    }
    // nível 6: número + cor + forma ("two red hearts")
    const n = int(rng, 1, 4);
    const [c, c2] = sample(rng, COLORS, 2);
    const [s, s2] = sample(rng, SHAPES.slice(0, 6), 2);
    const row = (k: number, sh: Shape, col: Color, error?: string): Option => ({
      visual: { kind: 'row', items: Array.from({ length: k }, () => shapeV(sh.s, col.hex)) },
      error,
    });
    const other = n === 1 ? 2 : pick(rng, [n - 1, n + 1]);
    const plural = (x: Shape, k: number) => (k === 1 ? x.en : `${x.en}s`);
    return {
      mold: 'choice',
      key: `pinte:6:${n}${c.en}${s.en}`,
      objective: 'idi-f1-ingles-numeros',
      prompt: `Touch ${NUMBERS[n - 1]} ${c.en} ${plural(s, n)}!`,
      hint: 'Três pistas: quantos, que cor e que forma.',
      explain: `${NUMBERS[n - 1]} = ${n}, ${c.en} = ${c.pt}, ${s.en} = ${s.pt}`,
      ...choices(
        rng,
        row(n, s, c),
        shuffle(rng, [
          row(n, s, c2, 'f1-ling-cor-trocada'),
          row(other, s, c, 'vizinho'),
          row(n, s2, c, 'f1-ling-forma-trocada'),
        ]),
        4,
      ),
    };
  },
};

// ================================================================== Mochila do Viajante

type Themed = Word & { th: 'escola' | 'casa' | 'comida' | 'familia' };
const t = (th: Themed['th'], pt: string, en: string, es: string, e: string): Themed => ({
  th,
  pt,
  en,
  es,
  e,
});
const BAG: Themed[] = [
  t('escola', 'livro', 'book', 'libro', '📖'),
  t('escola', 'lápis', 'pencil', 'lápiz', '✏️'),
  t('escola', 'mochila', 'backpack', 'mochila', '🎒'),
  t('escola', 'tesoura', 'scissors', 'tijeras', '✂️'),
  t('escola', 'régua', 'ruler', 'regla', '📏'),
  t('escola', 'caderno', 'notebook', 'cuaderno', '📓'),
  t('escola', 'giz de cera', 'crayon', 'crayón', '🖍️'),
  t('escola', 'escola', 'school', 'escuela', '🏫'),
  t('escola', 'ônibus', 'bus', 'autobús', '🚌'),
  t('escola', 'computador', 'computer', 'computadora', '💻'),
  t('casa', 'casa', 'house', 'casa', '🏠'),
  t('casa', 'cama', 'bed', 'cama', '🛏️'),
  t('casa', 'cadeira', 'chair', 'silla', '🪑'),
  t('casa', 'porta', 'door', 'puerta', '🚪'),
  t('casa', 'janela', 'window', 'ventana', '🪟'),
  t('casa', 'chave', 'key', 'llave', '🔑'),
  t('casa', 'relógio', 'clock', 'reloj', '⏰'),
  t('casa', 'televisão', 'TV', 'televisión', '📺'),
  t('casa', 'telefone', 'phone', 'teléfono', '📱'),
  t('casa', 'espelho', 'mirror', 'espejo', '🪞'),
  t('casa', 'sabonete', 'soap', 'jabón', '🧼'),
  t('casa', 'banheira', 'bathtub', 'bañera', '🛁'),
  t('comida', 'maçã', 'apple', 'manzana', '🍎'),
  t('comida', 'banana', 'banana', 'plátano', '🍌'),
  t('comida', 'pão', 'bread', 'pan', '🍞'),
  t('comida', 'leite', 'milk', 'leche', '🥛'),
  t('comida', 'ovo', 'egg', 'huevo', '🥚'),
  t('comida', 'queijo', 'cheese', 'queso', '🧀'),
  t('comida', 'água', 'water', 'agua', '💧'),
  t('comida', 'arroz', 'rice', 'arroz', '🍚'),
  t('comida', 'laranja', 'orange', 'naranja', '🍊'),
  t('comida', 'uva', 'grapes', 'uvas', '🍇'),
  t('comida', 'cenoura', 'carrot', 'zanahoria', '🥕'),
  t('comida', 'morango', 'strawberry', 'fresa', '🍓'),
  t('comida', 'bolo', 'cake', 'pastel', '🎂'),
  t('comida', 'sorvete', 'ice cream', 'helado', '🍦'),
  t('comida', 'suco', 'juice', 'jugo', '🧃'),
  t('comida', 'biscoito', 'cookie', 'galleta', '🍪'),
  t('comida', 'milho', 'corn', 'maíz', '🌽'),
  t('comida', 'tomate', 'tomato', 'tomate', '🍅'),
  t('familia', 'mamãe', 'mom', 'mamá', '👩'),
  t('familia', 'papai', 'dad', 'papá', '👨'),
  t('familia', 'bebê', 'baby', 'bebé', '👶'),
  t('familia', 'vovó', 'grandma', 'abuela', '👵'),
  t('familia', 'vovô', 'grandpa', 'abuelo', '👴'),
  t('familia', 'irmã', 'sister', 'hermana', '👧'),
  t('familia', 'irmão', 'brother', 'hermano', '👦'),
  t('familia', 'família', 'family', 'familia', '👨‍👩‍👧'),
];
const LANG = { en: 'inglês', es: 'espanhol' } as const;

export const mochilaDoViajante: LearnGameDef = {
  id: 'mochila-do-viajante',
  name: 'Mochila do Viajante',
  howTo: 'Arrume a mochila: ache a palavra ou a figura em inglês e espanhol.',
  levels: 5,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    const lang: 'en' | 'es' = level <= 2 ? 'en' : level <= 4 ? 'es' : pick(rng, ['en', 'es'] as const);
    const other: 'en' | 'es' = lang === 'en' ? 'es' : 'en';
    const pool =
      level === 1
        ? BAG.filter((x) => x.th === 'escola' || x.th === 'casa')
        : level === 2
          ? BAG.filter((x) => x.th === 'comida' || x.th === 'familia')
          : BAG;
    const x = pick(rng, pool);
    const sameTheme = shuffle(
      rng,
      BAG.filter((y) => y.th === x.th && y !== x),
    );
    const objective = lang === 'en' ? 'idi-f1-ingles-palavras' : 'idi-f1-espanhol-palavras';
    const explain = `${x.e} ${x.pt} = ${x.en} (inglês) = ${x.es} (espanhol)`;
    const key = `mochila:${level}:${lang}:${x.en}`;
    const mixed = plain(x.en) !== plain(x.es);
    // níveis 2 e 4: lê a palavra e acha a figura
    if (level === 2 || level === 4) {
      return {
        mold: 'choice',
        key,
        objective,
        prompt: `Que figura é esta palavra em ${LANG[lang]}?`,
        visual: { kind: 'big', text: x[lang] },
        hint: `Tema: ${x.th === 'familia' ? 'família' : x.th}. Leia devagar; parece alguma palavra que você conhece?`,
        explain,
        ...choices(
          rng,
          { emoji: x.e },
          sameTheme.map((y) => ({ emoji: y.e })),
          3,
        ),
      };
    }
    // níveis 1, 3 e 5: vê a figura e acha a palavra
    const wrong: Option[] = [];
    if (level >= 3 && mixed) wrong.push({ text: x[other], error: 'f1-ling-trocou-idioma' });
    wrong.push(...sameTheme.map((y) => ({ text: y[lang] })));
    return {
      mold: 'choice',
      key,
      objective,
      prompt: `Como se diz em ${LANG[lang]}?`,
      visual: { kind: 'big', text: x.e },
      hint:
        lang === 'es' ? 'Em espanhol, muitas palavras parecem com o português.' : `Em português é "${x.pt}".`,
      explain,
      ...choices(rng, { text: x[lang] }, wrong, level === 5 ? 4 : 3),
    };
  },
};

// ================================================================== Olá, Amigo!

type Talk = { g: string; p: string; pt: string; r: string; e: string };
// As duas listas andam juntas (mesmo índice = mesma situação), para o distrator "outro idioma".
const TALK_EN: Talk[] = [
  { g: 'oi', p: 'Hello!', pt: 'Olá!', r: 'Hi!', e: '👋' },
  { g: 'oi', p: 'Good morning!', pt: 'Bom dia!', r: 'Good morning!', e: '🌅' },
  { g: 'oi', p: 'Good afternoon!', pt: 'Boa tarde!', r: 'Good afternoon!', e: '🌤️' },
  { g: 'tchau', p: 'Good night!', pt: 'Boa noite!', r: 'Good night! Sweet dreams!', e: '🌙' },
  { g: 'tchau', p: 'Goodbye!', pt: 'Tchau!', r: 'Bye! See you later!', e: '🚪' },
  { g: 'tchau', p: 'See you tomorrow!', pt: 'Até amanhã!', r: 'See you!', e: '🏫' },
  { g: 'como', p: 'How are you?', pt: 'Como você está?', r: "I'm fine, thank you!", e: '🙂' },
  { g: 'nome', p: "What's your name?", pt: 'Qual é o seu nome?', r: 'My name is {nome}.', e: '📛' },
  { g: 'obrigado', p: 'Thank you!', pt: 'Obrigado!', r: "You're welcome!", e: '🎁' },
  { g: 'oi', p: 'Nice to meet you!', pt: 'Prazer em conhecer você!', r: 'Nice to meet you too!', e: '🤝' },
  { g: 'idade', p: 'How old are you?', pt: 'Quantos anos você tem?', r: "I'm {idade}.", e: '🧒' },
  { g: 'aniver', p: 'Happy birthday!', pt: 'Feliz aniversário!', r: 'Thank you so much!', e: '🎉' },
  { g: 'desculpa', p: "I'm sorry!", pt: 'Desculpe!', r: "That's OK!", e: '😔' },
  { g: 'brincar', p: "Let's play!", pt: 'Vamos brincar!', r: "Yes, let's go!", e: '⚽' },
  { g: 'onde', p: 'Where are you from?', pt: 'De onde você é?', r: "I'm from Brazil.", e: '🗺️' },
  { g: 'gosta', p: 'Do you like ice cream?', pt: 'Você gosta de sorvete?', r: 'Yes, I do!', e: '🍦' },
];
const TALK_ES: Talk[] = [
  { g: 'oi', p: '¡Hola!', pt: 'Olá!', r: '¡Hola! ¿Qué tal?', e: '👋' },
  { g: 'oi', p: '¡Buenos días!', pt: 'Bom dia!', r: '¡Buenos días!', e: '🌅' },
  { g: 'oi', p: '¡Buenas tardes!', pt: 'Boa tarde!', r: '¡Buenas tardes!', e: '🌤️' },
  { g: 'tchau', p: '¡Buenas noches!', pt: 'Boa noite!', r: '¡Buenas noches! ¡Dulces sueños!', e: '🌙' },
  { g: 'tchau', p: '¡Adiós!', pt: 'Tchau!', r: '¡Adiós! ¡Hasta luego!', e: '🚪' },
  { g: 'tchau', p: '¡Hasta mañana!', pt: 'Até amanhã!', r: '¡Hasta mañana!', e: '🏫' },
  { g: 'como', p: 'Hola, ¿cómo estás?', pt: 'Olá, como você está?', r: 'Bien, gracias.', e: '🙂' },
  { g: 'nome', p: '¿Cómo te llamas?', pt: 'Como você se chama?', r: 'Me llamo {nome}.', e: '📛' },
  { g: 'obrigado', p: '¡Gracias!', pt: 'Obrigado!', r: '¡De nada!', e: '🎁' },
  { g: 'oi', p: '¡Mucho gusto!', pt: 'Muito prazer!', r: '¡Igualmente!', e: '🤝' },
  { g: 'idade', p: '¿Cuántos años tienes?', pt: 'Quantos anos você tem?', r: 'Tengo {idade} años.', e: '🧒' },
  { g: 'aniver', p: '¡Feliz cumpleaños!', pt: 'Feliz aniversário!', r: '¡Muchas gracias!', e: '🎉' },
  { g: 'desculpa', p: '¡Perdón!', pt: 'Desculpe!', r: 'No pasa nada.', e: '😔' },
  { g: 'brincar', p: '¡Vamos a jugar!', pt: 'Vamos brincar!', r: '¡Sí, vamos!', e: '⚽' },
  { g: 'onde', p: '¿De dónde eres?', pt: 'De onde você é?', r: 'Soy de Brasil.', e: '🗺️' },
  { g: 'gosta', p: '¿Te gusta el helado?', pt: 'Você gosta de sorvete?', r: '¡Sí, me gusta!', e: '🍦' },
];
const AGE_EN = ['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const AGE_ES = ['cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

export const olaAmigo: LearnGameDef = {
  id: 'ola-amigo',
  name: 'Olá, Amigo!',
  howTo: 'Leia o que o amigo disse e escolha a resposta certa.',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng, ctx) {
    const lang: 'en' | 'es' = level <= 2 ? 'en' : level <= 4 ? 'es' : pick(rng, ['en', 'es'] as const);
    const list = lang === 'en' ? TALK_EN : TALK_ES;
    const i = int(rng, 0, list.length - 1);
    const x = list[i];
    const age = ctx.age >= 4 && ctx.age <= 10 ? ctx.age - 4 : 3;
    const fill = (s: string, l: 'en' | 'es') =>
      s
        .replace('{nome}', ctx.name ? titleCase(ctx.name) : 'Ana')
        .replace('{idade}', (l === 'en' ? AGE_EN : AGE_ES)[age]);
    const objective = lang === 'en' ? 'idi-f1-cumprimentos-ingles' : 'idi-f1-cumprimentos-espanhol';
    const others = shuffle(
      rng,
      list.filter((y) => y.g !== x.g),
    );
    const said = `O amigo diz: “${x.p}”`;
    const explain = `“${x.p}” quer dizer “${x.pt}”. Uma boa resposta: “${fill(x.r, lang)}”`;
    // níveis 1 e 3: o que quer dizer?
    if (level === 1 || level === 3) {
      return {
        mold: 'choice',
        key: `ola:${lang}:sentido:${i}`,
        objective,
        prompt: `${said} O que quer dizer?`,
        visual: { kind: 'big', text: x.e },
        hint: 'Olhe a figura: em que momento a gente fala isso?',
        explain,
        ...choices(
          rng,
          { text: x.pt },
          others.map((y) => ({ text: y.pt })),
          3,
        ),
      };
    }
    // níveis 2, 4 e 5: qual é a resposta?
    const wrong: Option[] = [];
    if (level === 5) {
      const twin = (lang === 'en' ? TALK_ES : TALK_EN)[i];
      wrong.push({ text: fill(twin.r, lang === 'en' ? 'es' : 'en'), error: 'f1-ling-trocou-idioma' });
    }
    wrong.push(...others.map((y) => ({ text: fill(y.r, lang), error: 'f1-ling-resposta-fora-de-hora' })));
    return {
      mold: 'choice',
      key: `ola:${lang}:resposta:${i}`,
      objective,
      prompt: `${said} O que você responde?`,
      visual: { kind: 'big', text: x.e },
      hint: `“${x.p}” quer dizer “${x.pt}”. O que você responderia em português?`,
      explain,
      ...choices(rng, { text: fill(x.r, lang) }, wrong, level === 5 ? 4 : 3),
    };
  },
};
