// Textos do Canal da Chuva nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type CanalText = {
  name: string;
  goal: (name: string, levels: number) => string;
  legend: string;
  keys: { move: string; turn: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  won: string;
  points: (score: number) => string;
  stats: (levels: number, rotations: number, hints: number) => string;
  again: string;
  hud: { stage: string; banner: string; done: string };
};

export const TEXT: Localized<CanalText> = {
  'pt-BR': {
    name: 'Canal da Chuva',
    goal: (name, levels) =>
      `A nuvem tem água e a horta está com sede! Toque nos canos para girar e ligue a nuvem até a horta. ${name} ajuda a regar ${levels} hortas.`,
    legend: 'A água azul mostra até onde já chega. Poucos giros dão mais pontos.',
    keys: { move: '← → ↑ ↓  escolher o cano', turn: 'espaço / Enter / clique  girar' },
    touch: 'Toque num cano para girar.',
    noRecord: 'Ainda sem recorde.',
    won: 'Todas as hortas regadas!',
    points: (score) => `${score} pontos`,
    stats: (levels, rotations, hints) =>
      `${levels} hortas · ${rotations} giros${hints > 0 ? ` · ${hints} ${hints === 1 ? 'dica' : 'dicas'}` : ''}`,
    again: 'Regar de novo (R)',
    hud: { stage: 'HORTA', banner: 'LEVE A ÁGUA ATÉ A HORTA!', done: 'REGOU!' },
  },
  en: {
    name: 'Rain Channel',
    goal: (name, levels) =>
      `The cloud has water and the garden is thirsty! Tap the pipes to turn them and connect the cloud to the garden. ${name} helps water ${levels} gardens.`,
    legend: 'The blue water shows how far it reaches. Fewer turns give more points.',
    keys: { move: '← → ↑ ↓  pick a pipe', turn: 'space / Enter / click  turn' },
    touch: 'Tap a pipe to turn it.',
    noRecord: 'No record yet.',
    won: 'All gardens watered!',
    points: (score) => `${score} points`,
    stats: (levels, rotations, hints) =>
      `${levels} gardens · ${rotations} turns${hints > 0 ? ` · ${hints} ${hints === 1 ? 'hint' : 'hints'}` : ''}`,
    again: 'Water again (R)',
    hud: { stage: 'GARDEN', banner: 'BRING THE WATER TO THE GARDEN!', done: 'WATERED!' },
  },
  es: {
    name: 'Canal de Lluvia',
    goal: (name, levels) =>
      `¡La nube tiene agua y la huerta tiene sed! Toca los tubos para girarlos y une la nube con la huerta. ${name} ayuda a regar ${levels} huertas.`,
    legend: 'El agua azul muestra hasta dónde llega. Menos giros dan más puntos.',
    keys: { move: '← → ↑ ↓  elegir el tubo', turn: 'espacio / Enter / clic  girar' },
    touch: 'Toca un tubo para girarlo.',
    noRecord: 'Todavía sin récord.',
    won: '¡Todas las huertas regadas!',
    points: (score) => `${score} puntos`,
    stats: (levels, rotations, hints) =>
      `${levels} huertas · ${rotations} giros${hints > 0 ? ` · ${hints} ${hints === 1 ? 'pista' : 'pistas'}` : ''}`,
    again: 'Regar otra vez (R)',
    hud: { stage: 'HUERTA', banner: '¡LLEVA EL AGUA A LA HUERTA!', done: '¡REGADA!' },
  },
};
