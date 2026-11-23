// Textos do Xadrez dos Peões nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Color, EndReason } from './engine';

export type PeoesText = {
  name: string;
  goal: (name: string) => string;
  opponent: string;
  /** Jeitos do Guará: emoji e nome. */
  levels: [string, string][];
  two: string;
  yourPieces: string;
  colors: Record<Color, string>;
  keys: { move: string; pick: string; help: string };
  play: string;
  yourTurn: string;
  thinking: (name: string) => string;
  turnOf: (c: Color) => string;
  msg: { noMoves: string; notYours: string; notYoursTwo: (c: Color) => string; near: string };
  buttons: { hint: string; undo: string; flip: string; view: string; back: string };
  captured: (c: Color) => string;
  win: string;
  lose: (name: string) => string;
  winnerIs: (c: Color) => string;
  reason: Record<EndReason, string>;
  stats: (captures: number, points: number) => string;
  tryAgain: string;
  again: string;
  change: string;
};

export const TEXT: Localized<PeoesText> = {
  'pt-BR': {
    name: 'Xadrez dos Peões',
    goal: (name) =>
      `Só peões! Leve um peão até o outro lado para vencer o ${name}. O peão anda para a frente e pega na diagonal.`,
    opponent: 'Adversário',
    levels: [
      ['😴', 'Sonolento'],
      ['😋', 'Comilão'],
      ['🧠', 'Esperto'],
    ],
    two: 'Dois jogadores',
    yourPieces: 'Seus peões',
    colors: { w: 'Brancos', b: 'Pretos' },
    keys: {
      move: 'setas  andar pelo tabuleiro',
      pick: 'Enter / espaço ou clique  escolher e jogar',
      help: 'H dica · U desfazer · F girar',
    },
    play: 'Jogar (Enter)',
    yourTurn: 'Sua vez!',
    thinking: (name) => `O ${name} está pensando…`,
    turnOf: (c) => (c === 'w' ? 'Vez dos brancos' : 'Vez dos pretos'),
    msg: {
      noMoves: 'Esse peão está travado: tem alguém na frente.',
      notYours: 'Esse peão não é seu. Toque num dos seus.',
      notYoursTwo: (c) => `Agora é a vez dos ${c === 'w' ? 'brancos' : 'pretos'}.`,
      near: 'Um peão está quase chegando! Cuidado!',
    },
    buttons: { hint: 'Dica', undo: 'Desfazer', flip: 'Girar', view: 'Ver tabuleiro', back: 'Voltar' },
    captured: (c) => (c === 'w' ? 'Brancos pegaram' : 'Pretos pegaram'),
    win: 'Você venceu!',
    lose: (name) => `O ${name} venceu`,
    winnerIs: (c) => (c === 'w' ? 'Os brancos venceram!' : 'Os pretos venceram!'),
    reason: {
      chegou: 'Um peão chegou ao outro lado!',
      semLances: 'Os outros peões ficaram travados, sem lance.',
      semPeoes: 'Não sobrou nenhum peão do outro lado.',
    },
    stats: (captures, points) =>
      `${captures} ${captures === 1 ? 'peão pego' : 'peões pegos'} · ${points} pontos`,
    tryAgain: 'Quase! Tente de novo ou peça uma dica 💡.',
    again: 'Jogar de novo (R)',
    change: 'Trocar adversário',
  },
  en: {
    name: 'Pawn Chess',
    goal: (name) =>
      `Only pawns! Get a pawn to the other side to beat ${name}. Pawns move forward and capture diagonally.`,
    opponent: 'Opponent',
    levels: [
      ['😴', 'Sleepy'],
      ['😋', 'Hungry'],
      ['🧠', 'Clever'],
    ],
    two: 'Two players',
    yourPieces: 'Your pawns',
    colors: { w: 'White', b: 'Black' },
    keys: {
      move: 'arrows  move on the board',
      pick: 'Enter / space or click  pick and play',
      help: 'H hint · U undo · F flip',
    },
    play: 'Play (Enter)',
    yourTurn: 'Your turn!',
    thinking: (name) => `${name} is thinking…`,
    turnOf: (c) => (c === 'w' ? "White's turn" : "Black's turn"),
    msg: {
      noMoves: "That pawn is stuck: something's in front of it.",
      notYours: "That pawn isn't yours. Tap one of yours.",
      notYoursTwo: (c) => `It's ${c === 'w' ? "White's" : "Black's"} turn now.`,
      near: 'A pawn is almost there! Watch out!',
    },
    buttons: { hint: 'Hint', undo: 'Undo', flip: 'Flip', view: 'See board', back: 'Back' },
    captured: (c) => (c === 'w' ? 'White took' : 'Black took'),
    win: 'You won!',
    lose: (name) => `${name} won`,
    winnerIs: (c) => (c === 'w' ? 'White won!' : 'Black won!'),
    reason: {
      chegou: 'A pawn reached the other side!',
      semLances: 'The other pawns got stuck, with no move.',
      semPeoes: 'No pawns were left on the other side.',
    },
    stats: (captures, points) =>
      `${captures} ${captures === 1 ? 'pawn taken' : 'pawns taken'} · ${points} points`,
    tryAgain: 'So close! Try again or ask for a hint 💡.',
    again: 'Play again (R)',
    change: 'Change opponent',
  },
  es: {
    name: 'Ajedrez de Peones',
    goal: (name) =>
      `¡Solo peones! Lleva un peón al otro lado para ganarle a ${name}. El peón avanza y captura en diagonal.`,
    opponent: 'Rival',
    levels: [
      ['😴', 'Dormilón'],
      ['😋', 'Glotón'],
      ['🧠', 'Astuto'],
    ],
    two: 'Dos jugadores',
    yourPieces: 'Tus peones',
    colors: { w: 'Blancos', b: 'Negros' },
    keys: {
      move: 'flechas  moverse por el tablero',
      pick: 'Enter / espacio o clic  elegir y jugar',
      help: 'H pista · U deshacer · F girar',
    },
    play: 'Jugar (Enter)',
    yourTurn: '¡Tu turno!',
    thinking: (name) => `${name} está pensando…`,
    turnOf: (c) => (c === 'w' ? 'Turno de los blancos' : 'Turno de los negros'),
    msg: {
      noMoves: 'Ese peón está trabado: hay alguien delante.',
      notYours: 'Ese peón no es tuyo. Toca uno de los tuyos.',
      notYoursTwo: (c) => `Ahora es el turno de los ${c === 'w' ? 'blancos' : 'negros'}.`,
      near: '¡Un peón está por llegar! ¡Cuidado!',
    },
    buttons: { hint: 'Pista', undo: 'Deshacer', flip: 'Girar', view: 'Ver tablero', back: 'Volver' },
    captured: (c) => (c === 'w' ? 'Blancos tomaron' : 'Negros tomaron'),
    win: '¡Ganaste!',
    lose: (name) => `Ganó ${name}`,
    winnerIs: (c) => (c === 'w' ? '¡Ganaron los blancos!' : '¡Ganaron los negros!'),
    reason: {
      chegou: '¡Un peón llegó al otro lado!',
      semLances: 'Los otros peones quedaron trabados, sin jugada.',
      semPeoes: 'No quedó ningún peón del otro lado.',
    },
    stats: (captures, points) =>
      `${captures} ${captures === 1 ? 'peón tomado' : 'peones tomados'} · ${points} puntos`,
    tryAgain: '¡Casi! Intenta de nuevo o pide una pista 💡.',
    again: 'Jugar otra vez (R)',
    change: 'Cambiar rival',
  },
};
