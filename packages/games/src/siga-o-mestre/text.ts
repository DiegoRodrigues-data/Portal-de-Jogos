// Textos do Siga o Mestre nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Pad, Stage } from './engine';

export type SigaText = {
  name: string;
  goal: (name: string, lives: number) => string;
  keys: { pads: string };
  noRecord: string;
  over: string;
  /** "7 rodadas · nível 3". */
  stats: (rounds: number, level: number) => string;
  again: string;
  points: (score: number) => string;
  pads: Record<Pad, string>;
  stage: Record<Stage, string>;
  hud: { round: string };
};

export const TEXT: Localized<SigaText> = {
  'pt-BR': {
    name: 'Siga o Mestre',
    goal: (name, lives) => `Olhe bem: ${name} faz uma sequência de gestos, e cada gesto acende uma seta. Depois é a sua vez de repetir. A sequência cresce a cada rodada e você tem ${lives} chances.`,
    keys: { pads: 'setas / WASD ou clique  repetir' },
    noRecord: 'Ainda sem recorde.',
    over: 'Perdeu o fio',
    stats: (rounds, level) => `${rounds} ${rounds === 1 ? 'rodada' : 'rodadas'} · nível ${level}`,
    again: 'De novo (R)',
    points: (score) => `${score} pontos`,
    pads: { up: 'Sim', right: 'Espanto', down: 'Não', left: 'Piscada' },
    stage: { lead: 'PRESTE ATENÇÃO', show: 'OLHE BEM', input: 'SUA VEZ', feedback: '' },
    hud: { round: 'SEQUÊNCIA' },
  },
  en: {
    name: 'Follow the Leader',
    goal: (name, lives) => `Watch closely: ${name} does a sequence of gestures, and each one lights up an arrow. Then it's your turn to repeat it. The sequence grows every round and you get ${lives} chances.`,
    keys: { pads: 'arrows / WASD or click  repeat' },
    noRecord: 'No record yet.',
    over: 'Lost the thread',
    stats: (rounds, level) => `${rounds} ${rounds === 1 ? 'round' : 'rounds'} · level ${level}`,
    again: 'Again (R)',
    points: (score) => `${score} points`,
    pads: { up: 'Yes', right: 'Surprise', down: 'No', left: 'Wink' },
    stage: { lead: 'GET READY', show: 'WATCH', input: 'YOUR TURN', feedback: '' },
    hud: { round: 'SEQUENCE' },
  },
  es: {
    name: 'Sigue a la Líder',
    goal: (name, lives) => `Mira bien: ${name} hace una secuencia de gestos, y cada gesto enciende una flecha. Luego te toca repetirla. La secuencia crece en cada ronda y tienes ${lives} oportunidades.`,
    keys: { pads: 'flechas / WASD o clic  repetir' },
    noRecord: 'Todavía sin récord.',
    over: 'Perdiste el hilo',
    stats: (rounds, level) => `${rounds} ${rounds === 1 ? 'ronda' : 'rondas'} · nivel ${level}`,
    again: 'Otra vez (R)',
    points: (score) => `${score} puntos`,
    pads: { up: 'Sí', right: 'Sorpresa', down: 'No', left: 'Guiño' },
    stage: { lead: 'ATENCIÓN', show: 'MIRA BIEN', input: 'TU TURNO', feedback: '' },
    hud: { round: 'SECUENCIA' },
  },
};
