// Textos da Dama nos três idiomas (os comuns vêm de shared/text.ts). A Dama Rápida usa
// os mesmos, com o nome e o objetivo dela (dama-rapida/text.ts).
import type { Localized } from '../core/i18n';

export type DamaText = {
  name: string;
  /** Objetivo, no painel de início. */
  goal: (name: string) => string;
  /** Uma linha com as regras que mais pegam a criança. */
  rules: string;
  keys: { move: string; play: string; help: string };
  /** "Adversário" e o rótulo de cada nível. */
  opponent: string;
  level: (n: number) => string;
  twoPlayers: string;
  /** Lados: quem joga contra o Guará é "Você"; a dois, as cores. */
  you: string;
  yellow: string;
  red: string;
  turn: { you: string; her: (name: string) => string; color: (color: string) => string };
  message: { mustCapture: string; majority: string; stuck: string; chain: string; hint: string };
  hint: string;
  undo: string;
  result: {
    win: string;
    lose: (name: string) => string;
    draw: string;
    colorWins: (color: string) => string;
    why: { pieces: string; blocked: string; kings: string; repetition: string };
  };
  stats: (moves: number, captures: number, lost: number) => string;
  again: string;
  play: string;
};

export const TEXT: Localized<DamaText> = {
  'pt-BR': {
    name: 'Dama',
    goal: (name) =>
      `Capture todas as peças do ${name} ou deixe-as sem saída. Toque numa peça para ver aonde ela pode ir.`,
    rules: 'Capturar é obrigatório, inclusive para trás. Chegou do outro lado? Vira dama e anda longe!',
    keys: {
      move: 'setas / WASD  escolher casa',
      play: 'Enter / espaço ou clique  pegar e jogar',
      help: 'H  dica · U  desfazer',
    },
    opponent: 'Adversário',
    level: (n) => `Guará ${n}`,
    twoPlayers: '👫 2 jogadores',
    you: 'Você',
    yellow: 'Amarelas',
    red: 'Vermelhas',
    turn: {
      you: '👉 Sua vez!',
      her: (name) => `🤔 O ${name} está pensando…`,
      color: (color) => `👉 Vez das ${color}`,
    },
    message: {
      mustCapture: '⚠️ Você precisa capturar!',
      majority: '⚠️ Capture o maior número de peças!',
      stuck: '🚧 Essa peça não tem para onde ir.',
      chain: '➡️ Continue capturando!',
      hint: '💡 Que tal este lance?',
    },
    hint: '💡 Dica',
    undo: '↩️ Desfazer',
    result: {
      win: 'Você venceu! 🏆',
      lose: (name) => `O ${name} venceu!`,
      draw: 'Empate!',
      colorWins: (color) => `As ${color} venceram! 🏆`,
      why: {
        pieces: 'Não sobrou nenhuma peça.',
        blocked: 'As peças ficaram sem saída.',
        kings: 'Muitos lances só de damas, sem captura.',
        repetition: 'A mesma posição voltou três vezes.',
      },
    },
    stats: (moves, captures, lost) =>
      `${moves} ${moves === 1 ? 'lance' : 'lances'} · capturou ${captures} · perdeu ${lost}`,
    again: 'Jogar de novo (R)',
    play: 'Jogar (Enter)',
  },
  en: {
    name: 'Checkers',
    goal: (name) =>
      `Capture all of ${name}'s pieces or leave them with no way out. Tap a piece to see where it can go.`,
    rules: 'Capturing is a must, even backwards. Reached the other side? It becomes a king and flies far!',
    keys: {
      move: 'arrows / WASD  pick a square',
      play: 'Enter / space or click  pick and move',
      help: 'H  hint · U  undo',
    },
    opponent: 'Opponent',
    level: (n) => `Guará ${n}`,
    twoPlayers: '👫 2 players',
    you: 'You',
    yellow: 'Yellow',
    red: 'Red',
    turn: {
      you: '👉 Your turn!',
      her: (name) => `🤔 ${name} is thinking…`,
      color: (color) => `👉 ${color}'s turn`,
    },
    message: {
      mustCapture: '⚠️ You must capture!',
      majority: '⚠️ Capture as many pieces as you can!',
      stuck: '🚧 That piece has nowhere to go.',
      chain: '➡️ Keep capturing!',
      hint: '💡 How about this move?',
    },
    hint: '💡 Hint',
    undo: '↩️ Undo',
    result: {
      win: 'You won! 🏆',
      lose: (name) => `${name} won!`,
      draw: 'Draw!',
      colorWins: (color) => `${color} won! 🏆`,
      why: {
        pieces: 'No pieces left.',
        blocked: 'The pieces had no way out.',
        kings: 'Too many king moves with no capture.',
        repetition: 'The same position came back three times.',
      },
    },
    stats: (moves, captures, lost) =>
      `${moves} ${moves === 1 ? 'move' : 'moves'} · captured ${captures} · lost ${lost}`,
    again: 'Play again (R)',
    play: 'Play (Enter)',
  },
  es: {
    name: 'Damas',
    goal: (name) =>
      `Captura todas las fichas de ${name} o déjalas sin salida. Toca una ficha para ver adónde puede ir.`,
    rules: 'Capturar es obligatorio, también hacia atrás. ¿Llegaste al otro lado? ¡Es dama y vuela lejos!',
    keys: {
      move: 'flechas / WASD  elegir casilla',
      play: 'Enter / espacio o clic  tomar y jugar',
      help: 'H  pista · U  deshacer',
    },
    opponent: 'Rival',
    level: (n) => `Guará ${n}`,
    twoPlayers: '👫 2 jugadores',
    you: 'Tú',
    yellow: 'Amarillas',
    red: 'Rojas',
    turn: {
      you: '👉 ¡Tu turno!',
      her: (name) => `🤔 ${name} está pensando…`,
      color: (color) => `👉 Turno de las ${color}`,
    },
    message: {
      mustCapture: '⚠️ ¡Tienes que capturar!',
      majority: '⚠️ ¡Captura la mayor cantidad de fichas!',
      stuck: '🚧 Esa ficha no tiene adónde ir.',
      chain: '➡️ ¡Sigue capturando!',
      hint: '💡 ¿Qué tal esta jugada?',
    },
    hint: '💡 Pista',
    undo: '↩️ Deshacer',
    result: {
      win: '¡Ganaste! 🏆',
      lose: (name) => `¡Ganó ${name}!`,
      draw: '¡Empate!',
      colorWins: (color) => `¡Ganaron las ${color}! 🏆`,
      why: {
        pieces: 'No quedó ninguna ficha.',
        blocked: 'Las fichas se quedaron sin salida.',
        kings: 'Muchas jugadas solo de damas, sin captura.',
        repetition: 'La misma posición volvió tres veces.',
      },
    },
    stats: (moves, captures, lost) =>
      `${moves} ${moves === 1 ? 'jugada' : 'jugadas'} · capturó ${captures} · perdió ${lost}`,
    again: 'Jugar otra vez (R)',
    play: 'Jugar (Enter)',
  },
};
