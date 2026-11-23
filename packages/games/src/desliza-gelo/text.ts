// Textos do Desliza-Gelo nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type DeslizaGeloText = {
  name: string;
  goal: (name: string) => string;
  keys: { move: string; tools: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  won: string;
  points: (score: number) => string;
  /** "21 de 24 estrelas". */
  stars: (got: number, max: number) => string;
  /** "2 recomeços · 1 dica". */
  stats: (restarts: number, hints: number) => string;
  hud: {
    level: (n: number, of: number) => string;
    moves: string;
    best: string;
    banner: (n: number) => string;
    stuck: string;
    restart: string;
    hint: string;
  };
};

export const TEXT: Localized<DeslizaGeloText> = {
  'pt-BR': {
    name: 'Desliza-Gelo',
    goal: (name) =>
      `A lagoa congelou de brincadeira! O ${name} escorrega e só para quando bate numa pedra. Leve ele até a saída com poucos movimentos.`,
    keys: { move: 'setas / WASD  escorregar', tools: 'R  recomeçar · H  dica' },
    touch: 'Deslize o dedo, toque ao lado dele ou use a cruz.',
    noRecord: 'Ainda sem recorde.',
    won: 'Saiu de todas!',
    points: (score) => `${score} pontos`,
    stars: (got, max) => `⭐ ${got} de ${max}`,
    stats: (restarts, hints) =>
      `${restarts} ${restarts === 1 ? 'recomeço' : 'recomeços'} · ${hints} ${hints === 1 ? 'dica' : 'dicas'}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      moves: 'MOVIMENTOS',
      best: 'DÁ COM',
      banner: (n) => `FASE ${n}`,
      stuck: 'PRESO! RECOMECE ↺',
      restart: 'Recomeçar',
      hint: 'Dica',
    },
  },
  en: {
    name: 'Ice Slide',
    goal: (name) =>
      `The pond froze, just for fun! ${name} slides and only stops when he hits a rock. Take him to the exit in few moves.`,
    keys: { move: 'arrows / WASD  slide', tools: 'R  restart · H  hint' },
    touch: 'Swipe, tap next to him or use the arrows.',
    noRecord: 'No record yet.',
    won: 'Out of every pond!',
    points: (score) => `${score} points`,
    stars: (got, max) => `⭐ ${got} of ${max}`,
    stats: (restarts, hints) =>
      `${restarts} ${restarts === 1 ? 'restart' : 'restarts'} · ${hints} ${hints === 1 ? 'hint' : 'hints'}`,
    hud: {
      level: (n, of) => `LEVEL ${n} OF ${of}`,
      moves: 'MOVES',
      best: 'CAN DO IN',
      banner: (n) => `LEVEL ${n}`,
      stuck: 'STUCK! RESTART ↺',
      restart: 'Restart',
      hint: 'Hint',
    },
  },
  es: {
    name: 'Desliza-Hielo',
    goal: (name) =>
      `¡La laguna se congeló de juego! El ${name} se desliza y solo para cuando choca con una piedra. Llévalo a la salida con pocos movimientos.`,
    keys: { move: 'flechas / WASD  deslizar', tools: 'R  reiniciar · H  pista' },
    touch: 'Desliza el dedo, toca a su lado o usa las flechas.',
    noRecord: 'Todavía sin récord.',
    won: '¡Salió de todas!',
    points: (score) => `${score} puntos`,
    stars: (got, max) => `⭐ ${got} de ${max}`,
    stats: (restarts, hints) =>
      `${restarts} ${restarts === 1 ? 'reinicio' : 'reinicios'} · ${hints} ${hints === 1 ? 'pista' : 'pistas'}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      moves: 'MOVIMIENTOS',
      best: 'SE PUEDE EN',
      banner: (n) => `FASE ${n}`,
      stuck: '¡ATRAPADO! REINICIA ↺',
      restart: 'Reiniciar',
      hint: 'Pista',
    },
  },
};
