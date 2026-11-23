// Jogos de idiomas (inglês e espanhol). Cada partida fica num idioma só (sorteado no
// primeiro item; ver `sessionLang`): Monte a Frase, Diálogos na Viagem, Escute e Escreva,
// Verbos em Ação, Vocabulário Temático e Falsos Amigos (só espanhol).
import { choices, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { LANG_NAME, sessionLang, type Lang } from './util';
import { NUMBERS, THEME_NAME, THEMES_EASY, THEMES_HARD, THEMES_MID, VOCAB, type Vocab } from './vocab';

const obj = (lang: Lang, what: string) => `idi-f2-${lang}-${what}`;

// ------------------------------------------------------------------ Monte a Frase

/** [tradução, frase, emoji, distratores que pegam o engano típico] */
type Sentence = [string, string, string, string[]?];

const FRASES: Record<Lang, Sentence[][]> = {
  en: [
    [
      ['Eu gosto de gatos.', 'I like cats', '🐱', ['likes']],
      ['Ela está feliz.', 'She is happy', '😊', ['are']],
      ['Nós jogamos futebol.', 'We play soccer', '⚽', ['plays']],
      ['O cachorro corre.', 'The dog runs', '🐶', ['run']],
      ['Eu amo pizza.', 'I love pizza', '🍕', ['loves']],
      ['Ele é alto.', 'He is tall', '🧍', ['are']],
      ['Está frio.', 'It is cold', '🥶', ['are']],
      ['Eles são amigos.', 'They are friends', '👫', ['is']],
      ['Eu bebo água.', 'I drink water', '💧', ['drinks']],
      ['O sol brilha.', 'The sun shines', '☀️', ['shine']],
      ['Nós lemos livros.', 'We read books', '📚', ['reads']],
      ['Pássaros sabem voar.', 'Birds can fly', '🐦', ['flies']],
    ],
    [
      ['Eu tenho um cachorro.', 'I have a dog', '🐶', ['has']],
      ['Meu nome é Ana.', 'My name is Ana', '👧', ['are']],
      ['O gato é preto.', 'The cat is black', '🐈‍⬛', ['are']],
      ['Nós vamos à escola.', 'We go to school', '🏫', ['goes']],
      ['Ela gosta de maçãs vermelhas.', 'She likes red apples', '🍎', ['like']],
      ['Ele toca violão.', 'He plays the guitar', '🎸', ['play']],
      ['O livro é azul.', 'The book is blue', '📘', ['are']],
      ['Minha mãe faz macarrão.', 'My mom makes pasta', '🍝', ['make']],
      ['Está chovendo hoje.', 'It is raining today', '🌧️', ['rain']],
      ['Eu moro no Brasil.', 'I live in Brazil', '🏠', ['lives']],
      ['Meu irmão tem sete anos.', 'My brother is seven', '👦', ['has']],
    ],
    [
      ['Eu tenho dez anos.', 'I am ten years old', '🎂', ['have']],
      ['Eu tenho um cachorro grande.', 'I have a big dog', '🐕', ['has']],
      ['Ela tem uma bicicleta vermelha.', 'She has a red bike', '🚲', ['have']],
      ['Nós moramos numa casa pequena.', 'We live in a small house', '🏠', ['lives']],
      ['Minha irmã tem cabelo comprido.', 'My sister has long hair', '👧', ['have']],
      ['O passarinho está cantando.', 'The little bird is singing', '🐦', ['sing']],
      ['Eu gosto de comer frutas.', 'I like to eat fruit', '🍓', ['likes']],
      ['Meu pai trabalha num hospital.', 'My dad works in a hospital', '🏥', ['work']],
      ['Nós brincamos no parque.', 'We play in the park', '🛝', ['plays']],
    ],
    [
      ['Você gosta de sorvete?', 'Do you like ice cream?', '🍦', ['Does']],
      ['Qual é o seu nome?', 'What is your name?', '🙋', ['are']],
      ['Onde você mora?', 'Where do you live?', '🏠', ['does']],
      ['Quantos anos você tem?', 'How old are you?', '🎂', ['have']],
      ['Você sabe nadar?', 'Can you swim?', '🏊', ['swims']],
      ['Este é o seu livro?', 'Is this your book?', '📘', ['Are']],
      ['Que horas são?', 'What time is it?', '⏰', ['are']],
      ['Você está com fome?', 'Are you hungry?', '🍽️', ['Is']],
      ['Onde fica o banheiro?', 'Where is the bathroom?', '🚻', ['are']],
    ],
  ],
  es: [
    [
      ['Ela está feliz.', 'Ella está feliz', '😊', ['es']],
      ['Nós jogamos futebol.', 'Jugamos al fútbol', '⚽', ['juega']],
      ['O cachorro corre.', 'El perro corre', '🐶', ['corro']],
      ['Eu como pizza.', 'Yo como pizza', '🍕', ['come']],
      ['Ele é alto.', 'Él es alto', '🧍', ['está']],
      ['Faz muito frio.', 'Hace mucho frío', '🥶', ['Hago']],
      ['Eles são amigos.', 'Ellos son amigos', '👫', ['es']],
      ['Eu bebo água.', 'Yo bebo agua', '💧', ['bebe']],
      ['O sol brilha.', 'El sol brilla', '☀️', ['brillo']],
      ['Eu gosto de cantar.', 'Me gusta cantar', '🎤', ['Yo']],
      ['Os pássaros voam.', 'Los pájaros vuelan', '🐦', ['vuela']],
      ['Hoje chove muito.', 'Hoy llueve mucho', '🌧️', ['llueva']],
    ],
    [
      ['Eu tenho um cachorro.', 'Yo tengo un perro', '🐶', ['tiene']],
      ['Meu nome é Ana.', 'Mi nombre es Ana', '👧', ['está']],
      ['O gato é preto.', 'El gato es negro', '🐈‍⬛', ['está']],
      ['Nós vamos à escola.', 'Vamos a la escuela', '🏫', ['Voy']],
      ['Ela come maçãs vermelhas.', 'Ella come manzanas rojas', '🍎', ['como']],
      ['Ele toca violão.', 'Él toca la guitarra', '🎸', ['toco']],
      ['O livro é azul.', 'El libro es azul', '📘', ['está']],
      ['Minha mãe faz macarrão.', 'Mi mamá hace pasta', '🍝', ['hago']],
      ['Eu moro no Brasil.', 'Yo vivo en Brasil', '🏠', ['vive']],
      ['A menina lê muito.', 'La niña lee mucho', '📚', ['leo']],
    ],
    [
      ['Eu tenho dez anos.', 'Yo tengo diez años', '🎂', ['soy']],
      ['Eu tenho um cachorro grande.', 'Tengo un perro grande', '🐕', ['tiene']],
      ['Ela tem uma bicicleta vermelha.', 'Ella tiene una bicicleta roja', '🚲', ['tengo']],
      ['Nós moramos numa casa pequena.', 'Vivimos en una casa pequeña', '🏠', ['viven']],
      ['Minha irmã tem cabelo comprido.', 'Mi hermana tiene el pelo largo', '👧', ['tengo']],
      ['O passarinho está cantando.', 'El pajarito está cantando', '🐦', ['es']],
      ['Meu irmão tem sete anos.', 'Mi hermano tiene siete años', '👦', ['es']],
      ['Meu pai trabalha num hospital.', 'Mi papá trabaja en un hospital', '🏥', ['trabajo']],
      ['Nós brincamos no parque.', 'Jugamos en el parque', '🛝', ['juegan']],
    ],
    [
      ['Você gosta de sorvete?', '¿Te gusta el helado?', '🍦', ['Me']],
      ['Como você se chama?', '¿Cómo te llamas?', '🙋', ['llamo']],
      ['Onde você mora?', '¿Dónde vives?', '🏠', ['vivo']],
      ['Quantos anos você tem?', '¿Cuántos años tienes?', '🎂', ['eres']],
      ['Você sabe nadar?', '¿Sabes nadar?', '🏊', ['sé']],
      ['Este é o seu livro?', '¿Este es tu libro?', '📘', ['está']],
      ['Que horas são?', '¿Qué hora es?', '⏰', ['son']],
      ['Você está com fome?', '¿Tienes hambre?', '🍽️', ['Eres']],
      ['Onde fica o banheiro?', '¿Dónde está el baño?', '🚻', ['es']],
    ],
  ],
};

export const monteAFrase: LearnGameDef = {
  id: 'monte-a-frase',
  name: 'Monte a Frase',
  howTo: 'Toque nas palavras na ordem certa para montar a frase no outro idioma.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cidade',
  generate(level, rng, ctx) {
    const lang = sessionLang(rng, ctx, 'frase');
    // nível 5: frases dos níveis 3 e 4 com duas fichas a mais
    const list = level === 5 ? [...FRASES[lang][2], ...FRASES[lang][3]] : FRASES[lang][level - 1];
    const [pt, sentence, emoji, traps = []] = pick(rng, list);
    const target = sentence.split(' ');
    const pool = FRASES[lang]
      .flat()
      .flatMap(([, s]) => s.split(' ').slice(1))
      .map((w) => w.replace(/[?¿!¡.,]/g, ''))
      .filter((w) => w && !target.some((t) => t.replace(/[?¿!¡.,]/g, '') === w));
    const extra =
      level === 1
        ? []
        : level === 2
          ? sample(rng, pool, 1)
          : [...traps.slice(0, 1), ...sample(rng, pool, level === 5 ? 2 : 1)];
    return {
      mold: 'build',
      key: `frase:${lang}:${sentence}`,
      objective: obj(lang, 'frases'),
      prompt: `Monte em ${LANG_NAME[lang]}: “${pt}”`,
      visual: { kind: 'big', text: emoji },
      hint:
        lang === 'en'
          ? 'Em inglês a ordem é: quem + verbo + o resto. A qualidade vem antes da coisa (a big dog).'
          : 'Em espanhol a ordem é parecida com a do português. Pergunta começa com ¿.',
      explain: `${sentence}${/[?]$/.test(sentence) ? '' : '.'} = ${pt}`,
      target,
      bank: [...target, ...[...new Set(extra)].filter((w) => !target.includes(w))],
    };
  },
};

// ------------------------------------------------------------------ Diálogos na Viagem

/** [lugar, fala do outro, resposta certa, [errada, erro], [errada, erro]] */
type Dialog = [string, string, string, [string, string], [string, string]];

const FORA = 'f2-ling-resposta-fora';
const LITERAL = 'f2-ling-traducao-literal';

const PLACES: Record<string, { e: string; name: string }> = {
  oi: { e: '👋', name: 'Cumprimentos' },
  escola: { e: '🏫', name: 'Na escola' },
  restaurante: { e: '🍽️', name: 'No restaurante' },
  loja: { e: '🛍️', name: 'Na loja' },
  aeroporto: { e: '✈️', name: 'No aeroporto' },
  hotel: { e: '🏨', name: 'No hotel' },
  rua: { e: '🗺️', name: 'Na rua' },
};

const DIALOGS: Record<Lang, Dialog[][]> = {
  en: [
    [
      ['oi', 'Hello! How are you?', "I'm fine, thank you!", ["I'm ten.", FORA], ['Goodbye!', FORA]],
      ['oi', "What's your name?", 'My name is Leo.', ["I'm from Brazil.", FORA], ["I'm fine.", FORA]],
      ['oi', 'How old are you?', "I'm nine years old.", ['I have nine years.', LITERAL], ["I'm Leo.", FORA]],
      ['oi', 'Where are you from?', "I'm from Brazil.", ["I'm nine.", FORA], ['Good morning!', FORA]],
      ['oi', 'Thank you!', "You're welcome!", ['Sorry!', FORA], ['Hello!', FORA]],
      ['oi', 'Nice to meet you!', 'Nice to meet you too!', ['Good night!', FORA], ["I'm sorry.", FORA]],
      ['oi', 'Bye! See you tomorrow!', 'Bye! See you!', ['Good morning!', FORA], ['Yes, please.', FORA]],
      [
        'oi',
        'Can you help me, please?',
        'Sure! How can I help?',
        ["You're welcome.", FORA],
        ['Nice to meet you.', FORA],
      ],
    ],
    [
      [
        'escola',
        'Can I borrow your pencil?',
        'Sure, here you are.',
        ["I'm fine, thanks.", FORA],
        ["It's Monday.", FORA],
      ],
      [
        'escola',
        "What's your favorite subject?",
        'I love science!',
        ["I'm in the classroom.", FORA],
        ["It's blue.", FORA],
      ],
      [
        'escola',
        'Open your books, please.',
        'Okay, teacher!',
        ["You're welcome!", FORA],
        ['Good night!', FORA],
      ],
      [
        'escola',
        'What day is it today?',
        "It's Monday.",
        ["It's three o'clock.", FORA],
        ["It's sunny.", FORA],
      ],
      [
        'escola',
        'Do you have an eraser?',
        'Yes, I do. Here!',
        ['Yes, I am.', FORA],
        ['No, thank you.', FORA],
      ],
      [
        'escola',
        'Where is the library?',
        "It's next to the gym.",
        ["It's on Monday.", FORA],
        ['I like books.', FORA],
      ],
      [
        'escola',
        'Who is your teacher?',
        'Ms. Silva is my teacher.',
        ["I'm in fourth grade.", FORA],
        ['My name is Leo.', FORA],
      ],
      ['escola', 'Can I sit here?', 'Yes, of course!', ['Yes, I am.', FORA], ['Good morning!', FORA]],
    ],
    [
      [
        'restaurante',
        'What would you like to eat?',
        'A cheese sandwich, please.',
        ["I'm from Brazil.", FORA],
        ["It's ten dollars.", FORA],
      ],
      [
        'restaurante',
        'Would you like something to drink?',
        'Orange juice, please.',
        ["Yes, I'm nine.", FORA],
        ["It's on the table.", FORA],
      ],
      [
        'restaurante',
        'Is everything okay with your food?',
        "Yes, it's delicious!",
        ["Yes, I'm nine.", FORA],
        ["No, it's Monday.", FORA],
      ],
      [
        'restaurante',
        'Do you want ice in your juice?',
        'No ice, thanks.',
        ["I'm fine, thank you.", FORA],
        ["It's sunny.", FORA],
      ],
      ['restaurante', 'Here is the menu.', 'Thank you!', ["You're welcome!", FORA], ['Good night!', FORA]],
      [
        'loja',
        'Can I help you?',
        "Yes, I'm looking for a T-shirt.",
        ["You're welcome.", FORA],
        ['I have ten years.', FORA],
      ],
      [
        'loja',
        "That's ten dollars, please.",
        'Here you are.',
        ['Nice to meet you.', FORA],
        ["I'm sorry, I'm late.", FORA],
      ],
      ['loja', 'What size do you wear?', 'Medium, please.', ['Blue, please.', FORA], ['Ten years.', FORA]],
    ],
    [
      [
        'aeroporto',
        'Can I see your passport, please?',
        'Yes, here it is.',
        ["I'm fine, thank you.", FORA],
        ["It's sunny.", FORA],
      ],
      [
        'aeroporto',
        'Window or aisle seat?',
        'Window, please!',
        ['Chicken, please.', FORA],
        ['Gate five.', FORA],
      ],
      [
        'aeroporto',
        'Your flight leaves from gate 5.',
        'Thank you! Where is gate 5?',
        ["You're welcome.", FORA],
        ['Nice to meet you.', FORA],
      ],
      [
        'aeroporto',
        'Is this your bag?',
        "Yes, it's mine. Thank you!",
        ["Yes, it's Monday.", FORA],
        ["No, I'm hungry.", FORA],
      ],
      [
        'hotel',
        'Do you have a reservation?',
        'Yes, for the Silva family.',
        ['Yes, I have nine years.', LITERAL],
        ["No, I'm fine.", FORA],
      ],
      [
        'hotel',
        'Here is your room key.',
        'Thank you very much!',
        ["You're welcome!", FORA],
        ['Window, please.', FORA],
      ],
      [
        'rua',
        'Are you lost? Can I help you?',
        'Yes! Where is the bus stop?',
        ["You're welcome!", FORA],
        ["I'm ten years old.", FORA],
      ],
      [
        'rua',
        'Turn left and go straight.',
        'Thanks for the help!',
        ['Me too!', FORA],
        ['Medium, please.', FORA],
      ],
    ],
  ],
  es: [
    [
      ['oi', '¡Hola! ¿Cómo estás?', '¡Bien, gracias!', ['Tengo diez años.', FORA], ['¡Adiós!', FORA]],
      ['oi', '¿Cómo te llamas?', 'Me llamo Leo.', ['Soy de Brasil.', FORA], ['Estoy bien.', FORA]],
      [
        'oi',
        '¿Cuántos años tienes?',
        'Tengo nueve años.',
        ['Estoy muy bien.', FORA],
        ['Me llamo Leo.', FORA],
      ],
      ['oi', '¿De dónde eres?', 'Soy de Brasil.', ['Tengo nueve años.', FORA], ['¡Buenos días!', FORA]],
      ['oi', '¡Muchas gracias!', '¡De nada!', ['¡Perdón!', FORA], ['¡Hola!', FORA]],
      ['oi', '¡Mucho gusto!', '¡Igualmente!', ['¡Buenas noches!', FORA], ['Lo siento.', FORA]],
      ['oi', '¡Adiós! ¡Hasta mañana!', '¡Hasta mañana!', ['¡Buenos días!', FORA], ['Sí, por favor.', FORA]],
      [
        'oi',
        '¿Me ayudas, por favor?',
        '¡Claro! ¿Qué necesitas?',
        ['¡De nada!', FORA],
        ['¡Mucho gusto!', FORA],
      ],
    ],
    [
      [
        'escola',
        '¿Me prestas tu lápiz?',
        'Sí, aquí tienes.',
        ['Estoy bien, gracias.', FORA],
        ['Hoy es lunes.', FORA],
      ],
      [
        'escola',
        '¿Cuál es tu materia favorita?',
        '¡Me encantan las ciencias!',
        ['Estoy en el aula.', FORA],
        ['Es azul.', FORA],
      ],
      [
        'escola',
        'Abran los libros, por favor.',
        '¡Sí, maestra!',
        ['¡De nada!', FORA],
        ['¡Buenas noches!', FORA],
      ],
      ['escola', '¿Qué día es hoy?', 'Hoy es lunes.', ['Son las tres.', FORA], ['Hace sol.', FORA]],
      [
        'escola',
        '¿Tienes una goma de borrar?',
        'Sí, aquí está.',
        ['Sí, soy yo.', FORA],
        ['No, gracias.', FORA],
      ],
      [
        'escola',
        '¿Dónde está la biblioteca?',
        'Está al lado del gimnasio.',
        ['Es el lunes.', FORA],
        ['Me gustan los libros.', FORA],
      ],
      [
        'escola',
        '¿Quién es tu maestra?',
        'Mi maestra es la señora Silva.',
        ['Estoy en cuarto grado.', FORA],
        ['Me llamo Leo.', FORA],
      ],
      ['escola', '¿Puedo sentarme aquí?', '¡Sí, claro!', ['Sí, soy yo.', FORA], ['¡Buenos días!', FORA]],
    ],
    [
      [
        'restaurante',
        '¿Qué quieres comer?',
        'Un sándwich de queso, por favor.',
        ['Soy de Brasil.', FORA],
        ['Es muy caro.', FORA],
      ],
      [
        'restaurante',
        '¿Quieres algo de beber?',
        'Un jugo de naranja, por favor.',
        ['Sí, tengo nueve años.', FORA],
        ['Está en la mesa.', FORA],
      ],
      [
        'restaurante',
        '¿Está todo bien con la comida?',
        '¡Sí, está deliciosa!',
        ['¡Sí, soy Leo!', FORA],
        ['No, hoy es lunes.', FORA],
      ],
      [
        'restaurante',
        '¿Quieres hielo en el jugo?',
        'Sin hielo, gracias.',
        ['Estoy bien, gracias.', FORA],
        ['Hace sol.', FORA],
      ],
      ['restaurante', 'Aquí está el menú.', '¡Gracias!', ['¡De nada!', FORA], ['¡Buenas noches!', FORA]],
      ['loja', '¿Te puedo ayudar?', 'Sí, busco una camiseta.', ['¡De nada!', FORA], ['Soy diez años.', FORA]],
      [
        'loja',
        'Son diez reales, por favor.',
        'Aquí tienes.',
        ['¡Mucho gusto!', FORA],
        ['Lo siento, llego tarde.', FORA],
      ],
      [
        'loja',
        '¿Qué talla usas?',
        'Talla mediana, por favor.',
        ['Azul, por favor.', FORA],
        ['Diez años.', FORA],
      ],
    ],
    [
      [
        'aeroporto',
        '¿Me muestras tu pasaporte?',
        'Sí, aquí está.',
        ['Estoy bien, gracias.', FORA],
        ['Hace sol.', FORA],
      ],
      [
        'aeroporto',
        '¿Ventanilla o pasillo?',
        '¡Ventanilla, por favor!',
        ['Pollo, por favor.', FORA],
        ['Puerta cinco.', FORA],
      ],
      [
        'aeroporto',
        'Tu vuelo sale por la puerta 5.',
        '¡Gracias! ¿Dónde está?',
        ['¡De nada!', FORA],
        ['¡Mucho gusto!', FORA],
      ],
      [
        'aeroporto',
        '¿Esta mochila es tuya?',
        'Sí, es mía. ¡Gracias!',
        ['Sí, hoy es lunes.', FORA],
        ['No, tengo hambre.', FORA],
      ],
      [
        'hotel',
        '¿Tienen una reserva?',
        'Sí, para la familia Silva.',
        ['Sí, tengo nueve años.', FORA],
        ['No, estoy bien.', FORA],
      ],
      [
        'hotel',
        'Aquí está la llave del cuarto.',
        '¡Muchas gracias!',
        ['¡De nada!', FORA],
        ['Ventanilla, por favor.', FORA],
      ],
      [
        'rua',
        '¿Estás perdido? ¿Te ayudo?',
        '¡Sí! ¿Dónde está la parada?',
        ['¡De nada!', FORA],
        ['Tengo diez años.', FORA],
      ],
      [
        'rua',
        'Gira a la izquierda y sigue derecho.',
        '¡Gracias por la ayuda!',
        ['¡Yo también!', FORA],
        ['Talla mediana.', FORA],
      ],
    ],
  ],
};

export const dialogosNaViagem: LearnGameDef = {
  id: 'dialogos-na-viagem',
  name: 'Diálogos na Viagem',
  howTo: 'Leia o que a pessoa disse e escolha a melhor resposta.',
  levels: 4,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng, ctx) {
    const lang = sessionLang(rng, ctx, 'dialogo');
    const list = DIALOGS[lang][level - 1];
    const i = Math.floor(rng() * list.length);
    const [place, line, right, w1, w2] = list[i];
    const p = PLACES[place];
    const { options, answer } = choices(
      rng,
      { text: right },
      [
        { text: w1[0], error: w1[1] },
        { text: w2[0], error: w2[1] },
      ],
      3,
    );
    return {
      mold: 'choice',
      key: `dialogo:${lang}:${level}:${i}`,
      objective: obj(lang, 'dialogos'),
      prompt: `${p.name}: o que você responde?`,
      say: line,
      visual: { kind: 'big', text: `${p.e} “${line}”` },
      hint: 'Ache a palavra-chave da pergunta: quem, onde, quanto, o quê?',
      explain: `“${line}” → “${right}”`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Escute e Escreva

const ONE_WORD = /^\p{L}+$/u;

function listenLevel(word: string): number {
  return word.length <= 4 ? 1 : word.length <= 6 ? 2 : 3;
}

export const escuteEEscreva: LearnGameDef = {
  id: 'escute-e-escreva',
  name: 'Escute e Escreva',
  howTo: 'Ouça a palavra no outro idioma e escreva com as letras do teclado.',
  levels: 4,
  rounds: 8,
  scene: 'ceu',
  generate(level, rng, ctx) {
    const lang = sessionLang(rng, ctx, 'escuta');
    if (level === 4) {
      const n = Math.floor(rng() * 20) + 1;
      const w = NUMBERS[lang][n - 1];
      return {
        mold: 'type',
        key: `escuta:${lang}:${n}`,
        objective: obj(lang, 'ouvir-escrever'),
        prompt: `Escreva em ${LANG_NAME[lang]} o número que você ouviu.`,
        say: w,
        visual: { kind: 'big', text: String(n) },
        hint: `Diga o número em ${LANG_NAME[lang]} em voz alta, devagar, e escreva cada som.`,
        explain: `${n} = ${w}`,
        answer: w,
        keyboard: 'letters',
      };
    }
    const list = VOCAB.filter((x) => ONE_WORD.test(x[lang]) && listenLevel(x[lang]) === level);
    const x = pick(rng, list);
    const w = x[lang];
    return {
      mold: 'type',
      key: `escuta:${lang}:${w}`,
      objective: obj(lang, 'ouvir-escrever'),
      prompt: `Escreva em ${LANG_NAME[lang]} a palavra que você ouviu.`,
      say: w,
      visual: { kind: 'big', text: x.e },
      hint:
        lang === 'en'
          ? 'Em inglês nem toda letra soa como escrita. Lembre-se de como a palavra aparece nos livros.'
          : 'Em espanhol: LL soa parecido com LH ou J, Ñ soa como NH e o H não tem som.',
      explain: `${x.e} ${w} = ${x.pt}`,
      answer: w,
      accept: lang === 'es' ? x.esAlt : undefined,
      keyboard: 'letters',
    };
  },
};

// ------------------------------------------------------------------ Verbos em Ação

type Routine = {
  e: string;
  /** Grupo de figuras parecidas (refeições, livros): não aparecem juntas como opções. */
  g?: 'refeicao' | 'livro';
  h: number;
  m: number;
  pt: string;
  ptEla: string;
  en: [string, string, string, string];
  es: [string, string, string, string];
};
/** `en`/`es`: [eu, ela, ela errado 1, ela errado 2] */
const ROUTINE: Routine[] = [
  {
    e: '⏰',
    h: 7,
    m: 0,
    pt: 'Eu acordo.',
    ptEla: 'Ela acorda.',
    en: ['I wake up.', 'She wakes up.', 'She wake up.', 'She waking up.'],
    es: ['Me despierto.', 'Ella se despierta.', 'Ella me despierto.', 'Ella nos despertamos.'],
  },
  {
    e: '🪥',
    h: 7,
    m: 10,
    pt: 'Eu escovo os dentes.',
    ptEla: 'Ela escova os dentes.',
    en: ['I brush my teeth.', 'She brushes her teeth.', 'She brush her teeth.', 'She brushing her teeth.'],
    es: [
      'Me cepillo los dientes.',
      'Ella se cepilla los dientes.',
      'Ella me cepillo los dientes.',
      'Ella nos cepillamos los dientes.',
    ],
  },
  {
    e: '🥣',
    g: 'refeicao',
    h: 7,
    m: 20,
    pt: 'Eu tomo café da manhã.',
    ptEla: 'Ela toma café da manhã.',
    en: ['I have breakfast.', 'She has breakfast.', 'She have breakfast.', 'She having breakfast.'],
    es: ['Desayuno.', 'Ella desayuna.', 'Ella desayuno.', 'Ella desayunamos.'],
  },
  {
    e: '🏫',
    h: 7,
    m: 40,
    pt: 'Eu vou para a escola.',
    ptEla: 'Ela vai para a escola.',
    en: ['I go to school.', 'She goes to school.', 'She go to school.', 'She going to school.'],
    es: ['Voy a la escuela.', 'Ella va a la escuela.', 'Ella voy a la escuela.', 'Ella vamos a la escuela.'],
  },
  {
    e: '📖',
    g: 'livro',
    h: 9,
    m: 0,
    pt: 'Eu estudo.',
    ptEla: 'Ela estuda.',
    en: ['I study.', 'She studies.', 'She study.', 'She studying.'],
    es: ['Estudio.', 'Ella estudia.', 'Ella estudio.', 'Ella estudiamos.'],
  },
  {
    e: '🍽️',
    g: 'refeicao',
    h: 12,
    m: 0,
    pt: 'Eu almoço.',
    ptEla: 'Ela almoça.',
    en: ['I have lunch.', 'She has lunch.', 'She have lunch.', 'She having lunch.'],
    es: ['Almuerzo.', 'Ella almuerza.', 'Ella almuerzo.', 'Ella almorzamos.'],
  },
  {
    e: '⚽',
    h: 15,
    m: 0,
    pt: 'Eu brinco com meus amigos.',
    ptEla: 'Ela brinca com os amigos.',
    en: [
      'I play with my friends.',
      'She plays with her friends.',
      'She play with her friends.',
      'She playing with her friends.',
    ],
    es: [
      'Juego con mis amigos.',
      'Ella juega con sus amigos.',
      'Ella juego con sus amigos.',
      'Ella jugamos con sus amigos.',
    ],
  },
  {
    e: '✏️',
    h: 16,
    m: 0,
    pt: 'Eu faço a lição de casa.',
    ptEla: 'Ela faz a lição de casa.',
    en: ['I do my homework.', 'She does her homework.', 'She do her homework.', 'She doing her homework.'],
    es: ['Hago la tarea.', 'Ella hace la tarea.', 'Ella hago la tarea.', 'Ella hacemos la tarea.'],
  },
  {
    e: '🚿',
    h: 18,
    m: 0,
    pt: 'Eu tomo banho.',
    ptEla: 'Ela toma banho.',
    en: ['I take a shower.', 'She takes a shower.', 'She take a shower.', 'She taking a shower.'],
    es: ['Me ducho.', 'Ella se ducha.', 'Ella me ducho.', 'Ella nos duchamos.'],
  },
  {
    e: '🍲',
    g: 'refeicao',
    h: 19,
    m: 30,
    pt: 'Eu janto.',
    ptEla: 'Ela janta.',
    en: ['I have dinner.', 'She has dinner.', 'She have dinner.', 'She having dinner.'],
    es: ['Ceno.', 'Ella cena.', 'Ella ceno.', 'Ella cenamos.'],
  },
  {
    e: '📚',
    g: 'livro',
    h: 20,
    m: 0,
    pt: 'Eu leio um livro.',
    ptEla: 'Ela lê um livro.',
    en: ['I read a book.', 'She reads a book.', 'She are reading a book.', 'She reading a book.'],
    es: ['Leo un libro.', 'Ella lee un libro.', 'Ella leo un libro.', 'Ella leemos un libro.'],
  },
  {
    e: '🛏️',
    h: 21,
    m: 0,
    pt: 'Eu vou dormir.',
    ptEla: 'Ela vai dormir.',
    en: ['I go to bed.', 'She goes to bed.', 'She go to bed.', 'She going to bed.'],
    es: ['Me acuesto.', 'Ella se acuesta.', 'Ella me acuesto.', 'Ella nos acostamos.'],
  },
];

/** acordar, café da manhã, almoço, jantar, dormir: a ordem é a mesma para todos */
const ANCHORS = [0, 2, 5, 9, 11];

export const verbosEmAcao: LearnGameDef = {
  id: 'verbos-em-acao',
  name: 'Verbos em Ação',
  howTo: 'Conte a rotina do dia no outro idioma: o que a gente faz em cada hora?',
  levels: 4,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng, ctx) {
    const lang = sessionLang(rng, ctx, 'rotina');
    const objective = obj(lang, 'rotina');
    if (level === 4) {
      // só os marcos que valem para toda criança (há quem estude de manhã, há quem estude à tarde)
      const idx = sample(rng, ANCHORS, 4).sort((a, b) => a - b);
      return {
        mold: 'order',
        key: `rotina:${lang}:ordem:${idx.join('.')}`,
        objective,
        prompt: 'Ponha a rotina do dia em ordem.',
        hint: 'O que a gente faz primeiro quando acorda? E por último, antes de dormir?',
        explain: idx.map((i) => ROUTINE[i][lang][0]).join(' '),
        pieces: idx.map((i) => ({ emoji: ROUTINE[i].e, text: ROUTINE[i][lang][0] })),
      };
    }
    const i = Math.floor(rng() * ROUTINE.length);
    const r = ROUTINE[i];
    const others = sample(
      rng,
      ROUTINE.filter((o, j) => j !== i && (!r.g || o.g !== r.g)),
      2,
    );
    if (level === 1) {
      const { options, answer } = choices(
        rng,
        { text: r[lang][0] },
        others.map((o) => ({ text: o[lang][0], error: 'f2-ling-tema-vizinho' })),
        3,
      );
      return {
        mold: 'choice',
        key: `rotina:${lang}:1:${i}`,
        objective,
        prompt: `O que eu faço agora? Escolha em ${LANG_NAME[lang]}.`,
        visual: {
          kind: 'row',
          items: [
            { kind: 'clock', h: r.h, m: r.m },
            { kind: 'big', text: r.e },
          ],
        },
        hint: 'Olhe a figura e a hora. Leia cada frase em voz alta.',
        explain: `${r[lang][0]} = ${r.pt}`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const { options, answer } = choices(
        rng,
        { emoji: r.e },
        others.map((o) => ({ emoji: o.e, error: 'f2-ling-tema-vizinho' })),
        3,
      );
      return {
        mold: 'choice',
        key: `rotina:${lang}:2:${i}`,
        objective,
        prompt: 'Qual figura combina com a frase?',
        visual: { kind: 'big', text: r[lang][0] },
        hint: 'Procure a palavra que você já conhece na frase (school, teeth, escuela, dientes...).',
        explain: `${r[lang][0]} = ${r.pt}`,
        options,
        answer,
      };
    }
    const [, ela, w1, w2] = r[lang];
    const { options, answer } = choices(
      rng,
      { text: ela },
      [
        { text: w1, error: 'f2-ling-pessoa-verbo' },
        { text: w2, error: 'f2-ling-pessoa-verbo' },
      ],
      3,
    );
    return {
      mold: 'choice',
      key: `rotina:${lang}:3:${i}`,
      objective,
      prompt: `Como se diz em ${LANG_NAME[lang]}?`,
      visual: {
        kind: 'row',
        items: [
          { kind: 'big', text: r.e },
          { kind: 'big', text: r.ptEla },
        ],
      },
      hint:
        lang === 'en'
          ? 'Com she (ela), o verbo ganha -s ou -es: she plays, she goes, she has.'
          : 'Com ella, o verbo muda: yo como → ella come; me ducho → se ducha.',
      explain: `${r.ptEla} = ${ela}`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Vocabulário Temático

const word = (x: Vocab, lang: Lang) => x[lang];

export const vocabularioTematico: LearnGameDef = {
  id: 'vocabulario-tematico',
  name: 'Vocabulário Temático',
  howTo: 'Ligue as figuras às palavras do outro idioma, tema por tema.',
  levels: 5,
  rounds: 10,
  timed: true,
  scene: 'ceu',
  generate(level, rng, ctx) {
    const lang = sessionLang(rng, ctx, 'voc');
    const other: Lang = lang === 'en' ? 'es' : 'en';
    const objective = obj(lang, 'vocabulario');
    const themes = level <= 2 ? THEMES_EASY : level === 3 ? THEMES_MID : [...THEMES_MID, ...THEMES_HARD];
    const theme = pick(rng, themes);
    const inTheme = VOCAB.filter((x) => x.t === theme);
    if (level === 3 || level === 5) {
      const n = level === 3 ? 4 : 5;
      const set = sample(rng, inTheme, n);
      const usePt = level === 5;
      return {
        mold: 'match',
        key: `voc:${lang}:${level}:${set
          .map((x) => x.pt)
          .sort()
          .join('.')}`.slice(0, 80),
        objective,
        prompt: usePt
          ? `Ligue o português ao ${LANG_NAME[lang]} (${THEME_NAME[theme]}).`
          : `Ligue a figura à palavra em ${LANG_NAME[lang]} (${THEME_NAME[theme]}).`,
        hint: 'Comece pelas palavras que você tem certeza; as outras ficam mais fáceis.',
        explain: set.map((x) => `${x.pt} = ${word(x, lang)}`).join('; '),
        pairs: set.map((x) => [usePt ? { text: x.pt } : { emoji: x.e }, { text: word(x, lang) }]),
      };
    }
    const x = pick(rng, inTheme);
    const neighbors = sample(
      rng,
      inTheme.filter((y) => y !== x && word(y, lang) !== word(x, lang)),
      2,
    );
    if (level === 2) {
      const { options, answer } = choices(
        rng,
        { emoji: x.e },
        neighbors.map((y) => ({ emoji: y.e, error: 'f2-ling-tema-vizinho' })),
        3,
      );
      return {
        mold: 'choice',
        key: `voc:${lang}:2:${x.e}`,
        objective,
        prompt: `Qual figura é «${word(x, lang)}»?`,
        visual: { kind: 'big', text: word(x, lang) },
        hint: 'Parece com alguma palavra do português? Leia em voz alta.',
        explain: `${word(x, lang)} = ${x.pt}`,
        options,
        answer,
      };
    }
    const wrong: Option[] = neighbors.map((y) => ({ text: word(y, lang), error: 'f2-ling-tema-vizinho' }));
    if (level === 4 && word(x, other) !== word(x, lang) && word(x, other) !== x.pt) {
      wrong.push({ text: word(x, other), error: 'f2-ling-outro-idioma' });
    }
    const { options, answer } = choices(
      rng,
      { text: word(x, lang) },
      shuffle(rng, wrong),
      level === 4 ? 4 : 3,
    );
    return {
      mold: 'choice',
      key: `voc:${lang}:${level}:${x.e}`,
      objective,
      prompt: `Como se diz em ${LANG_NAME[lang]}?`,
      visual: { kind: 'big', text: x.e },
      hint:
        level === 4
          ? `Cuidado: uma das palavras é de outro idioma. Qual é a do ${LANG_NAME[lang]}?`
          : 'Diga o nome da figura em português e procure a palavra parecida ou a que você já viu.',
      explain: `${x.e} ${x.pt} = ${word(x, lang)}`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Falsos Amigos

/** [palavra em espanhol, sentido real, sentido "falso" do português, frase, emoji?] */
type False = [string, string, string, string, string?];

export const FALSOS: False[] = [
  ['exquisito', 'delicioso', 'esquisito, estranho', 'La sopa está exquisita.', '🍲'],
  ['embarazada', 'grávida', 'envergonhada', 'Mi tía está embarazada.', '🤰'],
  ['oficina', 'escritório', 'oficina mecânica', 'Mi papá trabaja en una oficina.', '🏢'],
  ['rato', 'momento, instante', 'rato (o bicho)', 'Espera un rato, por favor.', '⏳'],
  ['polvo', 'pó, poeira', 'polvo (bicho do mar)', 'Hay mucho polvo en la mesa.'],
  ['cena', 'jantar', 'cena de filme', 'La cena está lista.', '🍽️'],
  ['largo', 'comprido', 'largo, espaçoso', 'El río es muy largo.'],
  ['apellido', 'sobrenome', 'apelido', 'Mi apellido es Souza.'],
  ['cachorro', 'filhote', 'cachorro (cão)', 'La gata tuvo tres cachorros.', '🐱'],
  ['sobremesa', 'conversa depois da refeição', 'sobremesa (doce)', 'La sobremesa fue muy divertida.'],
  ['vaso', 'copo', 'vaso de planta', 'Quiero un vaso de agua.', '🥛'],
  ['berro', 'agrião', 'grito', 'Comí una ensalada de berros.', '🥗'],
  ['escoba', 'vassoura', 'escova', 'Barre el piso con la escoba.', '🧹'],
  ['zurdo', 'canhoto', 'surdo', 'Mi hermano es zurdo.', '✍️'],
  ['todavía', 'ainda', 'porém, mas', 'Todavía no terminé la tarea.'],
  ['acordarse', 'lembrar-se', 'acordar, despertar', 'No me acuerdo de su nombre.'],
  ['brincar', 'pular, saltar', 'brincar, divertir-se', 'El niño brinca en la cama.'],
  ['pegar', 'colar, grudar', 'pegar, agarrar', 'Voy a pegar la foto en el cuaderno.'],
  ['borrar', 'apagar', 'borrar, manchar', 'Borra la pizarra, por favor.'],
  ['ola', 'onda do mar', 'olá', '¡Qué ola tan grande!', '🌊'],
  ['exprimir', 'espremer', 'exprimir, dizer o que sente', 'Voy a exprimir las naranjas.', '🍊'],
  ['rojo', 'vermelho', 'roxo', 'Mi mochila es roja.', '🎒'],
  ['sitio', 'lugar', 'sítio, chácara', 'Este es mi sitio favorito.'],
  ['salsa', 'molho', 'salsinha', 'Me gusta la pasta con salsa.', '🍝'],
  ['carpeta', 'pasta de papéis', 'carpete, tapete', 'Guarda la tarea en la carpeta.', '📁'],
  ['pastel', 'bolo', 'pastel frito', 'Hicimos un pastel de chocolate.', '🎂'],
  ['taller', 'oficina, ateliê', 'talher', 'Llevamos la bici al taller.', '🔧'],
  ['rubio', 'loiro', 'ruivo', 'Mi primo es rubio.'],
  ['novela', 'romance (livro)', 'novela de TV', 'Leí una novela de aventuras.', '📖'],
  ['suceso', 'acontecimento', 'sucesso', 'Fue un suceso muy raro.'],
];

export const falsosAmigos: LearnGameDef = {
  id: 'falsos-amigos',
  name: 'Falsos Amigos',
  howTo: 'Palavras do espanhol que parecem português, mas querem dizer outra coisa. Não caia na armadilha!',
  levels: 3,
  rounds: 8,
  timed: true,
  scene: 'mar',
  generate(level, rng) {
    const objective = 'idi-f2-es-falsos-amigos';
    if (level === 3) {
      const set = sample(rng, FALSOS, 4);
      return {
        mold: 'match',
        key: `falso:3:${set
          .map((f) => f[0])
          .sort()
          .join('.')}`.slice(0, 80),
        objective,
        prompt: 'Ligue a palavra do espanhol ao sentido verdadeiro.',
        hint: 'Desconfie da resposta "igual ao português": é a armadilha.',
        explain: set.map((f) => `${f[0]} = ${f[1]}`).join('; '),
        pairs: set.map((f) => [{ text: f[0] }, { text: f[1] }]),
      };
    }
    const i = Math.floor(rng() * FALSOS.length);
    const [es, real, trap, frase] = FALSOS[i];
    const other = pick(
      rng,
      FALSOS.filter((f) => f[0] !== es && f[1] !== real),
    );
    const { options, answer } = choices(
      rng,
      { text: real },
      [{ text: trap, error: 'f2-ling-falso-amigo' }, { text: other[1] }],
      3,
    );
    return {
      mold: 'choice',
      key: `falso:${level}:${es}`,
      objective,
      prompt: level === 1 ? `Leia a frase: o que quer dizer «${es}»?` : `Em espanhol, «${es}» quer dizer:`,
      say: level === 1 ? frase : es,
      visual: { kind: 'big', text: level === 1 ? frase : es },
      hint:
        level === 1
          ? 'Leia a frase toda: qual sentido combina com ela?'
          : 'É um falso amigo: o sentido não é o do português.',
      explain: `Em espanhol, «${es}» quer dizer ${real}, e não ${trap}.`,
      options,
      answer,
    };
  },
};
