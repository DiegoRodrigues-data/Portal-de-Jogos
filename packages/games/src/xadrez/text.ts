// Textos do Xadrez do Guará nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Color, EndReason } from './engine';

export type XadrezText = {
  name: string;
  goal: (name: string) => string;
  opponent: string;
  /** Nomes dos níveis do Guará, do mais fácil ao mais difícil. */
  levels: string[];
  two: string;
  yourPieces: string;
  colors: Record<Color, string>;
  keys: { move: string; pick: string; help: string };
  play: string;
  yourTurn: string;
  thinking: (name: string) => string;
  turnOf: (c: Color) => string;
  msg: {
    check: string;
    checkOf: (c: Color) => string;
    giveCheck: (name: string) => string;
    leavesCheck: string;
    noMoves: string;
    notYours: string;
    notYoursTwo: (c: Color) => string;
    promo: string;
    hintOff: string;
  };
  buttons: { hint: string; undo: string; flip: string; view: string; back: string };
  captured: (c: Color) => string;
  win: string;
  lose: (name: string) => string;
  draw: string;
  winnerIs: (c: Color) => string;
  reason: Record<EndReason, string>;
  stats: (moves: number, points: number) => string;
  invite: string;
  tryEasier: string;
  again: string;
  change: string;
};

export const TEXT: Localized<XadrezText> = {
  'pt-BR': {
    name: 'Xadrez do Guará',
    goal: (name) =>
      `Jogue xadrez contra o ${name}! Toque numa peça para ver aonde ela pode ir. Vence quem der xeque-mate no rei.`,
    opponent: 'Adversário',
    levels: ['Filhote', 'Curioso', 'Esperto', 'Sabido', 'Mestre'],
    two: 'Dois jogadores',
    yourPieces: 'Suas peças',
    colors: { w: 'Brancas', b: 'Pretas' },
    keys: {
      move: 'setas  andar pelo tabuleiro',
      pick: 'Enter / espaço ou clique  escolher e jogar',
      help: 'H dica · U desfazer · F girar',
    },
    play: 'Jogar (Enter)',
    yourTurn: 'Sua vez!',
    thinking: (name) => `O ${name} está pensando…`,
    turnOf: (c) => (c === 'w' ? 'Vez das brancas' : 'Vez das pretas'),
    msg: {
      check: 'Xeque! Seu rei está em perigo. Tire o rei do ataque ou proteja ele.',
      checkOf: (c) => `Xeque! O rei das ${c === 'w' ? 'brancas' : 'pretas'} está em perigo.`,
      giveCheck: (name) => `Xeque! O rei do ${name} está em perigo.`,
      leavesCheck: 'Esse lance deixa seu rei em perigo. Escolha outro.',
      noMoves: 'Essa peça não tem para onde ir agora.',
      notYours: 'Essa peça não é sua. Toque numa das suas.',
      notYoursTwo: (c) => `Agora é a vez das ${c === 'w' ? 'brancas' : 'pretas'}.`,
      promo: 'O peão chegou ao fim! Escolha a peça nova.',
      hintOff: 'A dica e o desfazer são para os níveis mais fáceis.',
    },
    buttons: { hint: 'Dica', undo: 'Desfazer', flip: 'Girar', view: 'Ver tabuleiro', back: 'Voltar' },
    captured: (c) => (c === 'w' ? 'Brancas pegaram' : 'Pretas pegaram'),
    win: 'Você venceu!',
    lose: (name) => `O ${name} venceu`,
    draw: 'Empate!',
    winnerIs: (c) => (c === 'w' ? 'As brancas venceram!' : 'As pretas venceram!'),
    reason: {
      mate: 'Xeque-mate: o rei foi atacado e não tem como escapar.',
      afogamento: 'Afogamento: o rei não está em xeque, mas não tem nenhum lance. É empate!',
      repeticao: 'A mesma posição apareceu 3 vezes. É empate!',
      cinquenta: '50 lances sem captura e sem peão andar. É empate!',
      material: 'Não sobraram peças para dar xeque-mate. É empate!',
    },
    stats: (moves, points) => `${moves} ${moves === 1 ? 'lance' : 'lances'} · ${points} pontos`,
    invite: 'Você joga muito bem! Quando quiser mais desafio, conheça o Peão Brabo.',
    tryEasier: 'Tente um adversário mais fácil ou peça uma dica 💡.',
    again: 'Jogar de novo (R)',
    change: 'Trocar adversário',
  },
  en: {
    name: "Guará's Chess",
    goal: (name) =>
      `Play chess against ${name}! Tap a piece to see where it can go. Checkmate the king to win.`,
    opponent: 'Opponent',
    levels: ['Cub', 'Curious', 'Clever', 'Wise', 'Master'],
    two: 'Two players',
    yourPieces: 'Your pieces',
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
      check: 'Check! Your king is in danger. Move it away or protect it.',
      checkOf: (c) => `Check! The ${c === 'w' ? 'white' : 'black'} king is in danger.`,
      giveCheck: (name) => `Check! ${name}'s king is in danger.`,
      leavesCheck: 'That move leaves your king in danger. Pick another one.',
      noMoves: 'That piece has nowhere to go right now.',
      notYours: "That piece isn't yours. Tap one of yours.",
      notYoursTwo: (c) => `It's ${c === 'w' ? "White's" : "Black's"} turn now.`,
      promo: 'The pawn reached the end! Pick the new piece.',
      hintOff: 'Hints and undo are for the easier levels.',
    },
    buttons: { hint: 'Hint', undo: 'Undo', flip: 'Flip', view: 'See board', back: 'Back' },
    captured: (c) => (c === 'w' ? 'White took' : 'Black took'),
    win: 'You won!',
    lose: (name) => `${name} won`,
    draw: 'Draw!',
    winnerIs: (c) => (c === 'w' ? 'White won!' : 'Black won!'),
    reason: {
      mate: 'Checkmate: the king is attacked and cannot escape.',
      afogamento: "Stalemate: the king isn't in check, but there is no move. It's a draw!",
      repeticao: "The same position came up 3 times. It's a draw!",
      cinquenta: "50 moves with no capture and no pawn move. It's a draw!",
      material: "There aren't enough pieces left to checkmate. It's a draw!",
    },
    stats: (moves, points) => `${moves} ${moves === 1 ? 'move' : 'moves'} · ${points} points`,
    invite: 'You play really well! When you want a bigger challenge, check out Peão Brabo.',
    tryEasier: 'Try an easier opponent or ask for a hint 💡.',
    again: 'Play again (R)',
    change: 'Change opponent',
  },
  es: {
    name: 'Ajedrez del Guará',
    goal: (name) =>
      `¡Juega al ajedrez contra ${name}! Toca una pieza para ver adónde puede ir. Gana quien dé jaque mate al rey.`,
    opponent: 'Rival',
    levels: ['Cachorro', 'Curioso', 'Astuto', 'Sabio', 'Maestro'],
    two: 'Dos jugadores',
    yourPieces: 'Tus piezas',
    colors: { w: 'Blancas', b: 'Negras' },
    keys: {
      move: 'flechas  moverse por el tablero',
      pick: 'Enter / espacio o clic  elegir y jugar',
      help: 'H pista · U deshacer · F girar',
    },
    play: 'Jugar (Enter)',
    yourTurn: '¡Tu turno!',
    thinking: (name) => `${name} está pensando…`,
    turnOf: (c) => (c === 'w' ? 'Turno de las blancas' : 'Turno de las negras'),
    msg: {
      check: '¡Jaque! Tu rey está en peligro. Aléjalo del ataque o protégelo.',
      checkOf: (c) => `¡Jaque! El rey de las ${c === 'w' ? 'blancas' : 'negras'} está en peligro.`,
      giveCheck: (name) => `¡Jaque! El rey de ${name} está en peligro.`,
      leavesCheck: 'Esa jugada deja a tu rey en peligro. Elige otra.',
      noMoves: 'Esa pieza no tiene adónde ir ahora.',
      notYours: 'Esa pieza no es tuya. Toca una de las tuyas.',
      notYoursTwo: (c) => `Ahora es el turno de las ${c === 'w' ? 'blancas' : 'negras'}.`,
      promo: '¡El peón llegó al final! Elige la pieza nueva.',
      hintOff: 'La pista y deshacer son para los niveles más fáciles.',
    },
    buttons: { hint: 'Pista', undo: 'Deshacer', flip: 'Girar', view: 'Ver tablero', back: 'Volver' },
    captured: (c) => (c === 'w' ? 'Blancas tomaron' : 'Negras tomaron'),
    win: '¡Ganaste!',
    lose: (name) => `Ganó ${name}`,
    draw: '¡Empate!',
    winnerIs: (c) => (c === 'w' ? '¡Ganaron las blancas!' : '¡Ganaron las negras!'),
    reason: {
      mate: 'Jaque mate: el rey está atacado y no puede escapar.',
      afogamento: 'Ahogado: el rey no está en jaque, pero no tiene ninguna jugada. ¡Es empate!',
      repeticao: 'La misma posición apareció 3 veces. ¡Es empate!',
      cinquenta: '50 jugadas sin captura y sin mover un peón. ¡Es empate!',
      material: 'No quedan piezas para dar jaque mate. ¡Es empate!',
    },
    stats: (moves, points) => `${moves} ${moves === 1 ? 'jugada' : 'jugadas'} · ${points} puntos`,
    invite: '¡Juegas muy bien! Cuando quieras un desafío mayor, conoce Peão Brabo.',
    tryEasier: 'Prueba un rival más fácil o pide una pista 💡.',
    again: 'Jugar otra vez (R)',
    change: 'Cambiar rival',
  },
};
