// Textos do Pega-Presente nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PegaPresenteText = {
  name: string;
  goal: (name: string, lives: number) => string;
  legend: (gift: number, star: number) => string;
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
    goal: (name, lives) => `${name} está arremessando coisas pela sua área de trabalho. Apanhe tudo na cesta, menos as bombas. Deixar cair um presente ou pegar uma bomba custa uma das ${lives} vidas.`,
    legend: (gift, star) => `presente +${gift} · estrela +${star}, e rápida · coração devolve uma vida`,
    noRecord: 'Ainda sem recorde.',
    over: 'Caiu tudo!',
    stats: (level, caught, combo) => `nível ${level} · ${caught} pegos · melhor sequência ${combo}`,
    points: (score) => `${score} pontos`,
    again: 'Pegar de novo (R)',
    hud: { combo: 'COMBO', banner: 'APANHE OS PRESENTES!' },
  },
  en: {
    name: 'Gift Catch',
    goal: (name, lives) => `${name} is tossing things across your desktop. Catch them all in the basket, except the bombs. Dropping a gift or catching a bomb costs one of your ${lives} lives.`,
    legend: (gift, star) => `gift +${gift} · star +${star}, and fast · heart gives a life back`,
    noRecord: 'No record yet.',
    over: 'Everything fell!',
    stats: (level, caught, combo) => `level ${level} · ${caught} caught · best streak ${combo}`,
    points: (score) => `${score} points`,
    again: 'Catch again (R)',
    hud: { combo: 'COMBO', banner: 'CATCH THE GIFTS!' },
  },
  es: {
    name: 'Atrapa-Regalos',
    goal: (name, lives) => `${name} está lanzando cosas por tu escritorio. Atrápalo todo con la cesta, menos las bombas. Dejar caer un regalo o atrapar una bomba cuesta una de tus ${lives} vidas.`,
    legend: (gift, star) => `regalo +${gift} · estrella +${star}, y rápida · corazón devuelve una vida`,
    noRecord: 'Todavía sin récord.',
    over: '¡Se cayó todo!',
    stats: (level, caught, combo) => `nivel ${level} · ${caught} atrapados · mejor racha ${combo}`,
    points: (score) => `${score} puntos`,
    again: 'Atrapar otra vez (R)',
    hud: { combo: 'COMBO', banner: '¡ATRAPA LOS REGALOS!' },
  },
};
