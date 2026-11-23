// Textos do Dominó de Pedras nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type DominoText = {
  name: string;
  goal: (name: string) => string;
  keys: { pick: string; slot: string; place: string; push: string };
  touch: string;
  noRecord: string;
  won: string;
  points: (score: number) => string;
  stars: (got: number, max: number) => string;
  tries: (n: number) => string;
  hud: {
    level: (n: number, of: number) => string;
    tries: string;
    push: string;
    banner: (n: number) => string;
    stopped: string;
    heavy: string;
  };
};

export const TEXT: Localized<DominoText> = {
  'pt-BR': {
    name: 'Dominó de Pedras',
    goal: (name) =>
      `Faça as pedras caírem uma na outra até tocar o sino do ${name}! Arraste as pedras do cesto para as casas livres e aperte Empurrar. Pedra alta alcança mais longe; pedra pequena não derruba pedra muito grande.`,
    keys: {
      pick: '↑ ↓  escolher pedra',
      slot: '← →  escolher casa',
      place: 'espaço  pôr / tirar',
      push: 'Enter  empurrar',
    },
    touch: 'Arraste as pedras do cesto para a trilha e toque em Empurrar.',
    noRecord: 'Ainda sem recorde.',
    won: 'Todos os sinos tocaram!',
    points: (score) => `${score} pontos`,
    stars: (got, max) => `⭐ ${got} de ${max}`,
    tries: (n) => `${n} ${n === 1 ? 'empurrão' : 'empurrões'}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      tries: 'EMPURRÕES',
      push: 'Empurrar',
      banner: (n) => `FASE ${n}`,
      stopped: 'Parou aqui!',
      heavy: 'Pesada demais!',
    },
  },
  en: {
    name: 'Stone Dominoes',
    goal: (name) =>
      `Make the stones knock each other down until they ring ${name}'s bell! Drag stones from the basket to the free spots and press Push. Tall stones reach farther; a small stone can't knock over a much bigger one.`,
    keys: {
      pick: '↑ ↓  pick a stone',
      slot: '← →  pick a spot',
      place: 'space  place / take',
      push: 'Enter  push',
    },
    touch: 'Drag stones from the basket to the path and tap Push.',
    noRecord: 'No record yet.',
    won: 'Every bell rang!',
    points: (score) => `${score} points`,
    stars: (got, max) => `⭐ ${got} of ${max}`,
    tries: (n) => `${n} ${n === 1 ? 'push' : 'pushes'}`,
    hud: {
      level: (n, of) => `LEVEL ${n} OF ${of}`,
      tries: 'PUSHES',
      push: 'Push',
      banner: (n) => `LEVEL ${n}`,
      stopped: 'Stopped here!',
      heavy: 'Too heavy!',
    },
  },
  es: {
    name: 'Dominó de Piedras',
    goal: (name) =>
      `¡Haz que las piedras caigan una sobre otra hasta tocar la campana del ${name}! Arrastra las piedras de la cesta a los lugares libres y pulsa Empujar. La piedra alta llega más lejos; la pequeña no tumba una mucho más grande.`,
    keys: {
      pick: '↑ ↓  elegir piedra',
      slot: '← →  elegir lugar',
      place: 'espacio  poner / quitar',
      push: 'Enter  empujar',
    },
    touch: 'Arrastra las piedras de la cesta al camino y toca Empujar.',
    noRecord: 'Todavía sin récord.',
    won: '¡Sonaron todas las campanas!',
    points: (score) => `${score} puntos`,
    stars: (got, max) => `⭐ ${got} de ${max}`,
    tries: (n) => `${n} ${n === 1 ? 'empujón' : 'empujones'}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      tries: 'EMPUJONES',
      push: 'Empujar',
      banner: (n) => `FASE ${n}`,
      stopped: '¡Paró aquí!',
      heavy: '¡Muy pesada!',
    },
  },
};
