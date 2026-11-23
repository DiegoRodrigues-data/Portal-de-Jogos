// Textos das Bolhas do Riacho nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type BolhasText = {
  name: string;
  goal: (name: string) => string;
  keys: { move: string; pop: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  /** "32 bolhas · 7 bichinhos soltos". */
  stats: (popped: number, freed: number) => string;
};

export const TEXT: Localized<BolhasText> = {
  'pt-BR': {
    name: 'Bolhas do Riacho',
    goal: (name) =>
      `Toque nas bolhas para estourar! Tem bichinho dentro? Segure o dedo um pouquinho e ele sai voando. O ${name} adora!`,
    keys: { move: 'mouse / setas  mover', pop: 'clique / espaço  estourar (segure no bichinho)' },
    touch: 'Toque para estourar. No bichinho, segure.',
    noRecord: 'Ainda sem recorde.',
    over: 'Muito bem!',
    points: (score) => `${score} pontos`,
    stats: (popped, freed) =>
      `${popped} ${popped === 1 ? 'bolha' : 'bolhas'} · ${freed} ${freed === 1 ? 'bichinho solto' : 'bichinhos soltos'}`,
  },
  en: {
    name: 'Creek Bubbles',
    goal: (name) =>
      `Tap the bubbles to pop them! A little animal inside? Hold your finger a moment and it flies out. ${name} loves it!`,
    keys: { move: 'mouse / arrows  move', pop: 'click / space  pop (hold on animals)' },
    touch: 'Tap to pop. On an animal, hold.',
    noRecord: 'No record yet.',
    over: 'Well done!',
    points: (score) => `${score} points`,
    stats: (popped, freed) =>
      `${popped} ${popped === 1 ? 'bubble' : 'bubbles'} · ${freed} ${freed === 1 ? 'animal freed' : 'animals freed'}`,
  },
  es: {
    name: 'Burbujas del Arroyo',
    goal: (name) =>
      `¡Toca las burbujas para reventarlas! ¿Hay un bichito dentro? Mantén el dedo un momento y sale volando. ¡A ${name} le encanta!`,
    keys: { move: 'ratón / flechas  mover', pop: 'clic / espacio  reventar (mantén en el bichito)' },
    touch: 'Toca para reventar. En el bichito, mantén.',
    noRecord: 'Todavía sin récord.',
    over: '¡Muy bien!',
    points: (score) => `${score} puntos`,
    stats: (popped, freed) =>
      `${popped} ${popped === 1 ? 'burbuja' : 'burbujas'} · ${freed} ${freed === 1 ? 'bichito libre' : 'bichitos libres'}`,
  },
};
