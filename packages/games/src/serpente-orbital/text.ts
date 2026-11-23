// Textos da Serpente Orbital nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type SerpenteText = {
  name: string;
  goal: (name: string) => string;
  keys: { move: string };
  noRecord: string;
  over: { self: string; her: (name: string) => string; hud: string; full: string };
  stats: (level: number, foods: number, length: number) => string;
  points: (score: number) => string;
  again: string;
  hud: { length: string; banner: string; golden: string; combo: string };
};

export const TEXT: Localized<SerpenteText> = {
  'pt-BR': {
    name: 'Serpente Orbital',
    goal: (name) =>
      `Coma e cresça! A cada poucas comidas, a serpente fica mais rápida. Saiu por uma borda? Volta pela outra (menos onde a borda é vermelha). Não bata em ${name}, no placar nem em você mesma. A comida dourada some logo, mas vale muito mais.`,
    keys: { move: 'setas / WASD  virar' },
    noRecord: 'Ainda sem recorde.',
    over: {
      self: 'Mordeu a própria cauda',
      her: (name) => `Bateu em ${name}`,
      hud: 'Bateu no placar',
      full: 'Tela cheia!',
    },
    stats: (level, foods, length) => `nível ${level} · ${foods} comidas · tamanho ${length}`,
    points: (score) => `${score} pontos`,
    again: 'Jogar de novo (R)',
    hud: { length: 'TAMANHO', banner: 'COMA E CRESÇA!', golden: 'OURO', combo: 'COMBO' },
  },
  en: {
    name: 'Orbital Snake',
    goal: (name) =>
      `Eat and grow! Every few bites, the snake gets faster. Leave by one edge and you come back on the other (except where the edge is red). Don't hit ${name}, the scoreboard or yourself. Golden food vanishes fast, but it's worth much more.`,
    keys: { move: 'arrows / WASD  turn' },
    noRecord: 'No record yet.',
    over: {
      self: 'You bit your own tail',
      her: (name) => `You hit ${name}`,
      hud: 'You hit the scoreboard',
      full: 'Screen full!',
    },
    stats: (level, foods, length) => `level ${level} · ${foods} bites · length ${length}`,
    points: (score) => `${score} points`,
    again: 'Play again (R)',
    hud: { length: 'LENGTH', banner: 'EAT AND GROW!', golden: 'GOLD', combo: 'COMBO' },
  },
  es: {
    name: 'Serpiente Orbital',
    goal: (name) =>
      `¡Come y crece! Cada pocas comidas, la serpiente va más rápido. ¿Saliste por un borde? Vuelves por el otro (menos donde el borde es rojo). No choques con ${name}, con el marcador ni contigo misma. La comida dorada desaparece pronto, pero vale mucho más.`,
    keys: { move: 'flechas / WASD  girar' },
    noRecord: 'Todavía sin récord.',
    over: {
      self: 'Te mordiste la cola',
      her: (name) => `Chocaste con ${name}`,
      hud: 'Chocaste con el marcador',
      full: '¡Pantalla llena!',
    },
    stats: (level, foods, length) => `nivel ${level} · ${foods} comidas · tamaño ${length}`,
    points: (score) => `${score} puntos`,
    again: 'Jugar otra vez (R)',
    hud: { length: 'TAMAÑO', banner: '¡COME Y CRECE!', golden: 'ORO', combo: 'COMBO' },
  },
};
