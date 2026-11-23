// Textos da Forca dos Balões nos três idiomas (os comuns vêm de shared/text.ts; as
// palavras e as categorias, de words.ts). O painel fica no idioma do portal; a língua das
// palavras é a da versão (Forca, Forca em Inglês, Forca em Espanhol).
import type { Lang, Localized } from '../core/i18n';

export type ForcaText = {
  /** Nome de cada versão, pela língua das palavras ('pt-BR' é a Forca dos Balões). */
  names: Record<Lang, string>;
  goal: (name: string, balloons: number) => string;
  /** Aviso da língua das palavras quando ela não é a do painel ('' se for a mesma). */
  wordsIn: Record<Lang, string>;
  keys: { letters: string; pause: string; note: string };
  noRecord: string;
  pausedHint: string;
  over: string;
  /** "A palavra era: CAÇADOR". */
  wordWas: (word: string) => string;
  words: (count: number) => string;
  /** "1200 pontos · nível 3". */
  stats: (score: number, level: number) => string;
  again: string;
  /** "Dica: Animal · 6 letras". */
  hint: (category: string, letters: number) => string;
  solved: string;
  pauseButton: string;
  hud: { words: string; balloons: string };
};

export const TEXT: Localized<ForcaText> = {
  'pt-BR': {
    names: { 'pt-BR': 'Forca dos Balões', en: 'Forca em Inglês', es: 'Forca em Espanhol' },
    goal: (name, balloons) =>
      `Descubra a palavra, uma letra de cada vez. ${name} segura ${balloons} balões: cada letra errada estoura um. Sem balões, a partida acaba. Acerte uma palavra atrás da outra! Não precisa de acento: o A vale para Á, Ã e Â.`,
    wordsIn: {
      'pt-BR': '',
      en: 'As palavras são em inglês. A dica mostra se é animal, comida, lugar…',
      es: 'As palavras são em espanhol. A dica mostra se é animal, comida, lugar…',
    },
    keys: {
      letters: 'A–Z ou clique  escolher a letra',
      pause: 'Tab  pausar · Esc  sair',
      note: 'Na partida P, R e M são letras: pause com Tab.',
    },
    noRecord: 'Ainda sem recorde.',
    pausedHint: 'Tab ou P continua · Esc sai',
    over: 'Acabaram os balões',
    wordWas: (word) => `A palavra era: ${word}`,
    words: (count) => `${count} ${count === 1 ? 'palavra' : 'palavras'}`,
    stats: (score, level) => `${score} pontos · nível ${level}`,
    again: 'De novo (R)',
    hint: (category, letters) => `Dica: ${category} · ${letters} letras`,
    solved: 'Boa!',
    pauseButton: 'Pausar (Tab)',
    hud: { words: 'PALAVRAS', balloons: 'BALÕES' },
  },
  en: {
    names: { 'pt-BR': 'Balloon Hangman', en: 'Hangman in English', es: 'Hangman in Spanish' },
    goal: (name, balloons) =>
      `Find the word, one letter at a time. ${name} is holding ${balloons} balloons: each wrong letter pops one. With no balloons left, the match ends. Get one word after another! No accents needed: A also counts for Á, Ã and Â.`,
    wordsIn: {
      'pt-BR': 'The words are in Portuguese. The hint tells you if it is an animal, a food, a place…',
      en: '',
      es: 'The words are in Spanish. The hint tells you if it is an animal, a food, a place…',
    },
    keys: {
      letters: 'A–Z or click  pick a letter',
      pause: 'Tab  pause · Esc  quit',
      note: 'During a match P, R and M are letters: pause with Tab.',
    },
    noRecord: 'No record yet.',
    pausedHint: 'Tab or P resumes · Esc quits',
    over: 'Out of balloons',
    wordWas: (word) => `The word was: ${word}`,
    words: (count) => `${count} ${count === 1 ? 'word' : 'words'}`,
    stats: (score, level) => `${score} points · level ${level}`,
    again: 'Again (R)',
    hint: (category, letters) => `Hint: ${category} · ${letters} letters`,
    solved: 'Nice!',
    pauseButton: 'Pause (Tab)',
    hud: { words: 'WORDS', balloons: 'BALLOONS' },
  },
  es: {
    names: { 'pt-BR': 'Ahorcado de globos', en: 'Ahorcado en inglés', es: 'Ahorcado en español' },
    goal: (name, balloons) =>
      `Descubre la palabra, una letra a la vez. ${name} sostiene ${balloons} globos: cada letra equivocada revienta uno. Sin globos, la partida termina. ¡Acierta una palabra tras otra! No hace falta acento: la A vale por Á, y la N por Ñ.`,
    wordsIn: {
      'pt-BR': 'Las palabras están en portugués. La pista dice si es un animal, una comida, un lugar…',
      en: 'Las palabras están en inglés. La pista dice si es un animal, una comida, un lugar…',
      es: '',
    },
    keys: {
      letters: 'A–Z o clic  elegir la letra',
      pause: 'Tab  pausa · Esc  salir',
      note: 'En la partida P, R y M son letras: pausa con Tab.',
    },
    noRecord: 'Todavía sin récord.',
    pausedHint: 'Tab o P continúa · Esc sale',
    over: 'Se acabaron los globos',
    wordWas: (word) => `La palabra era: ${word}`,
    words: (count) => `${count} ${count === 1 ? 'palabra' : 'palabras'}`,
    stats: (score, level) => `${score} puntos · nivel ${level}`,
    again: 'Otra vez (R)',
    hint: (category, letters) => `Pista: ${category} · ${letters} letras`,
    solved: '¡Bien!',
    pauseButton: 'Pausa (Tab)',
    hud: { words: 'PALABRAS', balloons: 'GLOBOS' },
  },
};
