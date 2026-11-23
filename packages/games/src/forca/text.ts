// Textos da Forca com Ela nos três idiomas (os comuns vêm de shared/text.ts; as palavras
// e as categorias, de words.ts).
import type { Localized } from '../core/i18n';

export type ForcaText = {
  name: string;
  goal: (name: string, balloons: number) => string;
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
    name: 'Forca com Ela',
    goal: (name, balloons) => `${name} está segurando ${balloons} balões. Cada letra errada estoura um; sem balões, a palavra se perde e a partida acaba. Acerte uma palavra atrás da outra: a sequência é o seu placar. Acentos e cedilha não importam.`,
    keys: {
      letters: 'A–Z ou clique  escolher a letra',
      pause: 'Tab  pausar · Esc  sair',
      note: 'Na partida P, R e M são letras: pause com Tab; o som fica no painel da pausa.',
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
    name: 'Hangman with Her',
    goal: (name, balloons) => `${name} is holding ${balloons} balloons. Each wrong letter pops one; with no balloons left, the word is lost and the match ends. Get one word after another: the streak is your score. Accents don't matter.`,
    keys: {
      letters: 'A–Z or click  pick a letter',
      pause: 'Tab  pause · Esc  quit',
      note: 'During a match P, R and M are letters: pause with Tab; sound is on the pause panel.',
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
    name: 'Ahorcado con Ella',
    goal: (name, balloons) => `${name} sostiene ${balloons} globos. Cada letra equivocada revienta uno; sin globos, la palabra se pierde y la partida termina. Acierta una palabra tras otra: la racha es tu marcador. Los acentos no importan, y la N cubre la Ñ.`,
    keys: {
      letters: 'A–Z o clic  elegir la letra',
      pause: 'Tab  pausa · Esc  salir',
      note: 'En la partida P, R y M son letras: pausa con Tab; el sonido está en el panel de pausa.',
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
