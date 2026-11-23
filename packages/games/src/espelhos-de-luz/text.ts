// Textos do Espelhos de Luz nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type EspelhosText = {
  name: string;
  goal: (name: string) => string;
  keys: { aim: string; spin: string };
  touch: string;
  noRecord: string;
  won: string;
  points: (score: number) => string;
  stars: (got: number, max: number) => string;
  /** "32 toques". */
  taps: (n: number) => string;
  hud: {
    level: (n: number, of: number) => string;
    taps: string;
    best: string;
    banner: (n: number) => string;
  };
};

export const TEXT: Localized<EspelhosText> = {
  'pt-BR': {
    name: 'Espelhos de Luz',
    goal: (name) =>
      `As flores do canteiro querem sol! Toque nos espelhos para girar e leve o raio de luz até todas as flores. O ${name} conta os toques: quanto menos, mais estrelas.`,
    keys: { aim: 'setas / WASD  escolher espelho', spin: 'espaço / Enter  girar' },
    touch: 'Toque num espelho para girar.',
    noRecord: 'Ainda sem recorde.',
    won: 'Canteiro florido!',
    points: (score) => `${score} pontos`,
    stars: (got, max) => `⭐ ${got} de ${max}`,
    taps: (n) => `${n} ${n === 1 ? 'toque' : 'toques'}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      taps: 'TOQUES',
      best: 'DÁ COM',
      banner: (n) => `FASE ${n}`,
    },
  },
  en: {
    name: 'Light Mirrors',
    goal: (name) =>
      `The flowers want sunshine! Tap the mirrors to turn them and bring the light beam to every flower. ${name} counts your taps: fewer taps, more stars.`,
    keys: { aim: 'arrows / WASD  pick a mirror', spin: 'space / Enter  turn' },
    touch: 'Tap a mirror to turn it.',
    noRecord: 'No record yet.',
    won: 'Garden in bloom!',
    points: (score) => `${score} points`,
    stars: (got, max) => `⭐ ${got} of ${max}`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    hud: {
      level: (n, of) => `LEVEL ${n} OF ${of}`,
      taps: 'TAPS',
      best: 'CAN DO IN',
      banner: (n) => `LEVEL ${n}`,
    },
  },
  es: {
    name: 'Espejos de Luz',
    goal: (name) =>
      `¡Las flores quieren sol! Toca los espejos para girarlos y lleva el rayo de luz a todas las flores. El ${name} cuenta los toques: cuantos menos, más estrellas.`,
    keys: { aim: 'flechas / WASD  elegir espejo', spin: 'espacio / Enter  girar' },
    touch: 'Toca un espejo para girarlo.',
    noRecord: 'Todavía sin récord.',
    won: '¡Jardín florido!',
    points: (score) => `${score} puntos`,
    stars: (got, max) => `⭐ ${got} de ${max}`,
    taps: (n) => `${n} ${n === 1 ? 'toque' : 'toques'}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      taps: 'TOQUES',
      best: 'SE PUEDE EN',
      banner: (n) => `FASE ${n}`,
    },
  },
};
