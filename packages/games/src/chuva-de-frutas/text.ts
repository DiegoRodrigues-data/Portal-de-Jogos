// Textos da Chuva de Frutas nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type ChuvaText = {
  name: string;
  goal: (name: string) => string;
  keys: { move: string };
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  /** "24 frutas certas". */
  stats: (caught: number) => string;
};

export const TEXT: Localized<ChuvaText> = {
  'pt-BR': {
    name: 'Chuva de Frutas',
    goal: (name) =>
      `Está chovendo fruta! O ${name} mostra no balão a fruta que ele quer. Arraste a cesta e pegue só essa!`,
    keys: { move: 'mouse / ← →  mover a cesta' },
    touch: 'Arraste a cesta e pegue a fruta do balão.',
    noRecord: 'Ainda sem recorde.',
    over: 'Que cesta cheia!',
    points: (score) => `${score} pontos`,
    stats: (caught) => `${caught} ${caught === 1 ? 'fruta certa' : 'frutas certas'}`,
  },
  en: {
    name: 'Fruit Rain',
    goal: (name) =>
      `It's raining fruit! ${name} shows the fruit he wants in the balloon. Drag the basket and catch only that one!`,
    keys: { move: 'mouse / ← →  move the basket' },
    touch: 'Drag the basket and catch the balloon fruit.',
    noRecord: 'No record yet.',
    over: 'What a full basket!',
    points: (score) => `${score} points`,
    stats: (caught) => `${caught} ${caught === 1 ? 'right fruit' : 'right fruits'}`,
  },
  es: {
    name: 'Lluvia de Frutas',
    goal: (name) =>
      `¡Está lloviendo fruta! ${name} muestra en el globo la fruta que quiere. ¡Arrastra la cesta y atrapa solo esa!`,
    keys: { move: 'ratón / ← →  mover la cesta' },
    touch: 'Arrastra la cesta y atrapa la fruta del globo.',
    noRecord: 'Todavía sin récord.',
    over: '¡Qué cesta tan llena!',
    points: (score) => `${score} puntos`,
    stats: (caught) => `${caught} ${caught === 1 ? 'fruta correcta' : 'frutas correctas'}`,
  },
};
