// Textos da Pintura de Território nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PinturaText = {
  name: string;
  goal: (name: string, target: number, lives: number) => string;
  keys: { move: string };
  noRecord: string;
  over: string;
  stats: (level: number, opened: number) => string;
  points: (score: number) => string;
  again: string;
  hud: { opened: string; banner: string; revealed: string };
};

export const TEXT: Localized<PinturaText> = {
  'pt-BR': {
    name: 'Pintura de Território',
    goal: (name, target, lives) =>
      `Um véu escuro cobriu a figura escondida. Saia da parte aberta riscando o véu e volte para ela: o pedaço sem bichinhos se abre e a figura aparece. Abra ${target} % para passar de nível. Cuidado: se um bichinho tocar no seu risco, você perde uma das ${lives} vidas. ${name} já está no aberto.`,
    keys: { move: 'setas / WASD  andar e riscar' },
    noRecord: 'Ainda sem recorde.',
    over: 'O véu venceu',
    stats: (level, opened) => `nível ${level} · ${opened} % aberto`,
    points: (score) => `${score} pontos`,
    again: 'Pintar de novo (R)',
    hud: { opened: 'ABERTO', banner: 'RECORTE O VÉU!', revealed: 'FIGURA DESCOBERTA!' },
  },
  en: {
    name: 'Territory Painter',
    goal: (name, target, lives) =>
      `A dark veil is covering a hidden picture. Leave the open part drawing a line through the veil and come back: the piece with no critters opens and the picture shows. Open ${target}% to clear a level. Careful: if a critter touches your line, you lose one of your ${lives} lives. ${name} is already in the open.`,
    keys: { move: 'arrows / WASD  move and draw' },
    noRecord: 'No record yet.',
    over: 'The veil won',
    stats: (level, opened) => `level ${level} · ${opened}% open`,
    points: (score) => `${score} points`,
    again: 'Paint again (R)',
    hud: { opened: 'OPEN', banner: 'CUT THE VEIL!', revealed: 'PICTURE FOUND!' },
  },
  es: {
    name: 'Pintura de Territorio',
    goal: (name, target, lives) =>
      `Un velo oscuro cubre una figura escondida. Sal de la parte abierta trazando una línea por el velo y vuelve: el pedazo sin bichitos se abre y la figura aparece. Abre el ${target} % para pasar de nivel. Cuidado: si un bichito toca tu línea, pierdes una de tus ${lives} vidas. ${name} ya está en lo abierto.`,
    keys: { move: 'flechas / WASD  moverse y trazar' },
    noRecord: 'Todavía sin récord.',
    over: 'El velo ganó',
    stats: (level, opened) => `nivel ${level} · ${opened} % abierto`,
    points: (score) => `${score} puntos`,
    again: 'Pintar otra vez (R)',
    hud: { opened: 'ABIERTO', banner: '¡RECORTA EL VELO!', revealed: '¡FIGURA DESCUBIERTA!' },
  },
};
