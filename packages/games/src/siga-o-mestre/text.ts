// Textos do Siga o Mestre nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Pad, Stage } from './engine';

export type SigaText = {
  name: string;
  goal: (name: string, lives: number) => string;
  keys: { pads: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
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
    goal: (name, lives) =>
      `Olhe ${name}: cada gesto acende um botão. Depois, aperte os botões na mesma ordem. A cada rodada vem mais um. Você tem ${lives} chances.`,
    keys: { pads: 'setas / WASD ou clique  repetir' },
    touch: 'Toque nos botões coloridos.',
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
    goal: (name, lives) =>
      `Watch ${name}: each gesture lights up a button. Then press the buttons in the same order. Every round adds one more. You have ${lives} chances.`,
    keys: { pads: 'arrows / WASD or click  repeat' },
    touch: 'Tap the colored buttons.',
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
    goal: (name, lives) =>
      `Mira a ${name}: cada gesto enciende un botón. Luego pulsa los botones en el mismo orden. Cada ronda trae uno más. Tienes ${lives} oportunidades.`,
    keys: { pads: 'flechas / WASD o clic  repetir' },
    touch: 'Toca los botones de colores.',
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
