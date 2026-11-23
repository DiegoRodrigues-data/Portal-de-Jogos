// Textos da Dama Rápida: os da Dama (dama/text.ts) com o nome e o objetivo dela.
import type { Localized } from '../core/i18n';
import { TEXT as DAMA, type DamaText } from '../dama/text';

export const TEXT: Localized<DamaText> = {
  'pt-BR': {
    ...DAMA['pt-BR'],
    name: 'Dama Rápida',
    goal: (name) => `Um tabuleiro pequeno para uma partida rápida. Capture as peças do ${name}!`,
    rules:
      'Toque numa peça: as bolinhas verdes mostram aonde ela vai. Se der para capturar, tem que capturar!',
  },
  en: {
    ...DAMA.en,
    name: 'Quick Checkers',
    goal: (name) => `A small board for a quick game. Capture ${name}'s pieces!`,
    rules: 'Tap a piece: the green dots show where it can go. If you can capture, you must!',
  },
  es: {
    ...DAMA.es,
    name: 'Damas Rápidas',
    goal: (name) => `Un tablero pequeño para una partida rápida. ¡Captura las fichas de ${name}!`,
    rules: 'Toca una ficha: los puntos verdes muestran adónde va. ¡Si puedes capturar, tienes que capturar!',
  },
};
