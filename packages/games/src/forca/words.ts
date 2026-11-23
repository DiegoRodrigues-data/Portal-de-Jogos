// Palavras da Forca por idioma e faixa etária, com a dica de categoria. Puro: o motor
// recebe a lista por parâmetro e não sabe de idioma nem de idade; o painel e os testes
// importam daqui. As palavras ficam em maiúsculas e com a grafia certa (é assim que
// aparecem ao ser reveladas).
//
// Só palavras que uma criança de 7 a 10 anos conhece (saíram as raras da lista original,
// em RARE_WORDS). Duas faixas: 7–8 anos, palavras curtas (4 a 7 letras) do dia a dia;
// 9–10, as maiores (6 a 12 letras), que são também a lista de quem não disse a idade.
import type { Lang, Localized } from '../core/i18n';
import type { Category, WordEntry } from './engine';

const build = (table: Record<Category, string>): WordEntry[] =>
  (Object.keys(table) as Category[]).flatMap((category) =>
    table[category]
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({ word, category })),
  );

export const CATEGORIES: Localized<Record<Category, string>> = {
  'pt-BR': {
    animal: 'Animal',
    food: 'Comida',
    place: 'Lugar',
    object: 'Objeto',
    nature: 'Natureza',
    job: 'Profissão',
  },
  en: {
    animal: 'Animal',
    food: 'Food',
    place: 'Place',
    object: 'Object',
    nature: 'Nature',
    job: 'Profession',
  },
  es: {
    animal: 'Animal',
    food: 'Comida',
    place: 'Lugar',
    object: 'Objeto',
    nature: 'Naturaleza',
    job: 'Profesión',
  },
};

/** Faixa etária das listas: `young` para 7–8 anos (e menos), `old` para 9–10 (e mais). */
export type AgeBand = 'young' | 'old';

export const WORDS_BY_AGE: Localized<Record<AgeBand, WordEntry[]>> = {
  'pt-BR': {
    young: build({
      animal: `GATO PATO SAPO VACA PORCO CAVALO MACACO COELHO GALINHA LEÃO TIGRE ZEBRA GIRAFA CORUJA PEIXE ABELHA
        FORMIGA URSO LOBO OVELHA CISNE`,
      food: `BOLO SUCO LEITE MAÇÃ PERA MELÃO ARROZ PIPOCA PIZZA SOPA MANGA CENOURA MORANGO`,
      place: `CASA PRAIA PARQUE QUARTO COZINHA PRAÇA FAZENDA JARDIM CIDADE MUSEU`,
      object: `BOLA LÁPIS MESA CAMA COPO PRATO CADEIRA BONECA PIPA LIVRO CHAVE SAPATO MOCHILA PANELA TESOURA ESCOVA
        COLAR`,
      nature: `FLOR ÁRVORE CHUVA NUVEM VENTO PEDRA MONTE FOLHA AREIA PLANTA ONDA LAGO TERRA`,
      job: `ATOR ATRIZ PILOTO GARÇOM PALHAÇO MÁGICO JUIZ`,
    }),
    old: build({
      animal: `CACHORRO TARTARUGA ELEFANTE LEOPARDO PAPAGAIO PANTERA CAMELO RAPOSA CARACOL CROCODILO CAMARÃO
        RINOCERONTE SALMÃO ESCORPIÃO`,
      food: `FEIJÃO TOMATE MACARRÃO CHOCOLATE MELANCIA PIMENTA CANELA LIMONADA TAPIOCA PASTEL BANANA QUEIJO ALMOÇO`,
      place: `ESCOLA TEATRO CINEMA MERCADO ESTAÇÃO HOSPITAL AEROPORTO CASTELO BIBLIOTECA`,
      object: `CARTEIRA CANETA LANTERNA CORTINA TECLADO RELÓGIO MARTELO CANECA SACOLA ASPIRADOR ESPELHO BICICLETA`,
      nature: `OCEANO ESTRELA PLANETA SEMENTE FLORESTA CACHOEIRA VULCÃO`,
      job: `PINTOR DENTISTA ARTISTA MOTORISTA ELETRICISTA CIENTISTA CARTEIRO PADEIRO ATLETA ESCRITOR CANTOR
        MARINHEIRO PROFESSOR MÉDICO BOMBEIRO JARDINEIRO`,
    }),
  },
  en: {
    young: build({
      animal: `LION FROG DUCK BEAR FISH HORSE TIGER ZEBRA SNAKE SHEEP EAGLE MOUSE`,
      food: `CAKE RICE MILK BREAD APPLE PIZZA LEMON SOUP HONEY`,
      place: `HOME PARK BEACH HOUSE FARM CITY GARDEN HOTEL STORE`,
      object: `BALL BOOK DOLL CHAIR TABLE CLOCK PHONE KITE SPOON`,
      nature: `RAIN STAR MOON TREE FLOWER RIVER CLOUD SNOW STONE OCEAN`,
      job: `BAKER NURSE PILOT ACTOR SINGER FARMER CLOWN CHEF JUDGE`,
    }),
    old: build({
      animal: `ELEPHANT DOLPHIN PANTHER RABBIT MONKEY PENGUIN CROCODILE PARROT TURTLE GIRAFFE KANGAROO BUTTERFLY
        SPIDER CHICKEN`,
      food: `CARROT TOMATO ORANGE CHOCOLATE CEREAL BANANA CHEESE POTATO SANDWICH POPCORN PANCAKE STRAWBERRY`,
      place: `THEATER STATION HOSPITAL RESTAURANT CASTLE ISLAND SCHOOL MUSEUM AIRPORT CINEMA LIBRARY KITCHEN`,
      object: `LANTERN TELEPHONE PENCIL TOASTER SCISSORS BICYCLE COMPUTER CANDLE BLANKET UMBRELLA BACKPACK TELEVISION`,
      nature: `PLANET MOUNTAIN FOREST THUNDER VOLCANO DESERT SEASON RAINBOW WATERFALL`,
      job: `PAINTER DENTIST SCIENTIST SAILOR TEACHER DOCTOR MUSICIAN ATHLETE ASTRONAUT DANCER WRITER ARTIST
        FIREFIGHTER`,
    }),
  },
  es: {
    young: build({
      animal: `GATO PERRO VACA PATO LEÓN TIGRE MONO RANA CABALLO OVEJA CEBRA LORO`,
      food: `ARROZ QUESO LECHE PASTEL PIZZA SOPA MANZANA LIMÓN HUEVO`,
      place: `CASA PLAYA PARQUE CINE JARDÍN GRANJA CIUDAD MUSEO`,
      object: `SILLA RELOJ MESA CAMA PELOTA LIBRO LÁPIZ MUÑECA`,
      nature: `LUNA ÁRBOL FLOR LLUVIA NUBE ARENA ISLA PIEDRA COSTA`,
      job: `ACTOR PINTOR PILOTO PAYASO MAGO JUEZ`,
    }),
    old: build({
      animal: `CONEJO TORTUGA ELEFANTE TIBURÓN DELFÍN CAMELLO SALMÓN CARACOL CAMARÓN COCODRILO RINOCERONTE MARIPOSA`,
      food: `TOMATE PLÁTANO CHOCOLATE ENSALADA TORTILLA LIMONADA CANELA PIMIENTA GALLETA HELADO`,
      place: `ESCUELA TEATRO MERCADO ESTACIÓN HOSPITAL CASTILLO BIBLIOTECA RESTAURANTE`,
      object: `CARTERA MARTILLO ESCALERA TECLADO LINTERNA CORTINA TOALLA COLLAR TELÉFONO ESPEJO BICICLETA`,
      nature: `OCÉANO DESIERTO ESTRELLA TIERRA SEMILLA BOSQUE MONTAÑA VOLCÁN CASCADA PLANETA`,
      job: `DENTISTA ARTISTA CARTERO ATLETA ESCRITOR CANTANTE MARINERO COCINERO MÉDICO BOMBERO ENFERMERA`,
    }),
  },
};

/** Palavras que saíram por serem raras para crianças de 7 a 10 anos (os testes garantem que não voltam). */
export const RARE_WORDS: Localized<string[]> = {
  'pt-BR': `PELICANO RISOTO SALAME CLÍNICA CANTINA ALICATE CRATERA LITORAL`.split(' '),
  en: `OTTER ANTELOPE RACCOON SEAL ANTEATER SEAHORSE ROOSTER TORTILLA LENTIL RAISIN CHAPEL OASIS ARENA CLINIC CONTAINER
    RAINCOAT TELESCOPE CRATER CORAL COAST SEASHORE CONTINENT SOIL ARCHITECT TRANSLATOR CHEMIST ELECTRICIAN`.split(
    /\s+/,
  ),
  es: `PELÍCANO ANTÍLOPE SARDINA ALMENDRA CARRETERA CLÍNICA ANTENA CRÁTER LITORAL SECRETARIO ELECTRICISTA`.split(
    ' ',
  ),
};

/** As palavras de quem não disse a idade: as da faixa de 9–10 anos (o jogo como sempre foi, sem as raras). */
export const WORDS: Localized<WordEntry[]> = {
  'pt-BR': WORDS_BY_AGE['pt-BR'].old,
  en: WORDS_BY_AGE.en.old,
  es: WORDS_BY_AGE.es.old,
};

/** A faixa de uma idade: até 8 anos, as palavras curtas; 9 ou mais, as maiores. */
export const ageBand = (age: number): AgeBand => (age <= 8 ? 'young' : 'old');

/**
 * A lista para quem joga: a da faixa da idade, ou a de 9–10 anos sem idade. Sempre a
 * mesma referência (o motor segue a lista de onde parou quando ela não muda).
 */
export function wordsFor(lang: Lang, age?: number): WordEntry[] {
  return age === undefined ? WORDS[lang] : WORDS_BY_AGE[lang][ageBand(age)];
}
