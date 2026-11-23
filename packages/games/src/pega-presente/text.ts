// Textos do Pega-Presente nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PegaPresenteText = {
  name: string;
  goal: (name: string, lives: number) => string;
  legend: (gift: number, star: number) => string;
  keys: { move: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  stats: (level: number, caught: number, combo: number) => string;
  points: (score: number) => string;
  again: string;
  hud: { combo: string; banner: string };
};

export const TEXT: Localized<PegaPresenteText> = {
  'pt-BR': {
    name: 'Pega-Presente',
    goal: (name, lives) =>
      `${name} joga presentes para você. Pegue com a cesta! Não pegue as bombas. Você tem ${lives} vidas.`,
    legend: (gift, star) => `presente +${gift} · estrela +${star} · coração dá uma vida`,
    keys: { move: 'A D / ← → ou arraste o mouse  mover a cesta' },
    touch: 'Arraste o dedo para levar a cesta.',
    noRecord: 'Ainda sem recorde.',
    over: 'Caiu tudo!',
    stats: (level, caught, combo) => `nível ${level} · ${caught} pegos · melhor sequência ${combo}`,
    points: (score) => `${score} pontos`,
    again: 'Pegar de novo (R)',
    hud: { combo: 'COMBO', banner: 'APANHE OS PRESENTES!' },
  },
  en: {
    name: 'Gift Catch',
    goal: (name, lives) =>
      `${name} throws gifts to you. Catch them with the basket! Don't catch the bombs. You have ${lives} lives.`,
    legend: (gift, star) => `gift +${gift} · star +${star} · heart gives a life`,
    keys: { move: 'A D / ← → or drag the mouse  move the basket' },
    touch: 'Drag your finger to move the basket.',
    noRecord: 'No record yet.',
    over: 'Everything fell!',
    stats: (level, caught, combo) => `level ${level} · ${caught} caught · best streak ${combo}`,
    points: (score) => `${score} points`,
    again: 'Catch again (R)',
    hud: { combo: 'COMBO', banner: 'CATCH THE GIFTS!' },
  },
  es: {
    name: 'Atrapa-Regalos',
    goal: (name, lives) =>
      `${name} te lanza regalos. ¡Atrápalos con la cesta! No atrapes las bombas. Tienes ${lives} vidas.`,
    legend: (gift, star) => `regalo +${gift} · estrella +${star} · corazón da una vida`,
    keys: { move: 'A D / ← → o arrastra el ratón  mover la cesta' },
    touch: 'Arrastra el dedo para mover la cesta.',
    noRecord: 'Todavía sin récord.',
    over: '¡Se cayó todo!',
    stats: (level, caught, combo) => `nivel ${level} · ${caught} atrapados · mejor racha ${combo}`,
    points: (score) => `${score} puntos`,
    again: 'Atrapar otra vez (R)',
    hud: { combo: 'COMBO', banner: '¡ATRAPA LOS REGALOS!' },
  },
};
