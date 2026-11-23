// Textos do Constroem Juntos nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type ConstroemText = {
  name: string;
  goalSolo: (houses: number) => string;
  goalDuo: string;
  keys: { move: string; turn: string };
  touch: string;
  solo: string;
  duo: string;
  noRecord: string;
  won: string;
  /** "17 peças · 2 erros · 12 giros". */
  stats: (pieces: number, misses: number, turns: number) => string;
  newRecord: string;
  record: (time: string) => string;
  again: string;
  /** No canvas. */
  drag: (duo: boolean) => string;
  turn: (duo: boolean) => string;
  house: (n: number, total: number) => string;
  built: string;
  time: string;
  best: string;
};

export const TEXT: Localized<ConstroemText> = {
  'pt-BR': {
    name: 'Constroem Juntos',
    goalSolo: (houses) =>
      `Ajude o joão-de-barro! Arraste cada peça até o desenho da casa e gire com os botões até ela encaixar. Erga as ${houses} casas bem rápido.`,
    goalDuo: 'A dois: o jogador 1 arrasta a peça e o jogador 2 gira com os botões do lado dele. Juntos!',
    keys: { move: 'A S D W  mover a peça · espaço  encaixar', turn: '← →  girar' },
    touch: 'Arraste a peça com o dedo. Toque nos botões laranja para girar.',
    solo: 'Sozinho (Enter)',
    duo: 'Dois jogadores (2)',
    noRecord: 'Ainda sem recorde.',
    won: 'Casas prontas!',
    stats: (pieces, misses, turns) =>
      `${pieces} peças · ${misses} ${misses === 1 ? 'erro' : 'erros'} · ${turns} ${turns === 1 ? 'giro' : 'giros'}`,
    newRecord: 'Novo recorde!',
    record: (time) => `Recorde: ${time}`,
    again: 'Construir de novo (R)',
    drag: (duo) => (duo ? 'JOGADOR 1: ARRASTA' : 'ARRASTE'),
    turn: (duo) => (duo ? 'JOGADOR 2: GIRA' : 'GIRE'),
    house: (n, total) => `CASA ${n} DE ${total}`,
    built: 'CASA PRONTA!',
    time: 'TEMPO',
    best: 'RECORDE',
  },
  en: {
    name: 'Build Together',
    goalSolo: (houses) =>
      `Help the ovenbird! Drag each piece onto the house drawing and turn it with the buttons until it fits. Build all ${houses} houses fast.`,
    goalDuo:
      'For two: player 1 drags the piece and player 2 turns it with the buttons on their side. Together!',
    keys: { move: 'A S D W  move the piece · space  fit', turn: '← →  turn' },
    touch: 'Drag the piece with your finger. Tap the orange buttons to turn it.',
    solo: 'One player (Enter)',
    duo: 'Two players (2)',
    noRecord: 'No record yet.',
    won: 'Houses done!',
    stats: (pieces, misses, turns) =>
      `${pieces} pieces · ${misses} ${misses === 1 ? 'miss' : 'misses'} · ${turns} ${turns === 1 ? 'turn' : 'turns'}`,
    newRecord: 'New record!',
    record: (time) => `Record: ${time}`,
    again: 'Build again (R)',
    drag: (duo) => (duo ? 'PLAYER 1: DRAG' : 'DRAG'),
    turn: (duo) => (duo ? 'PLAYER 2: TURN' : 'TURN'),
    house: (n, total) => `HOUSE ${n} OF ${total}`,
    built: 'HOUSE DONE!',
    time: 'TIME',
    best: 'RECORD',
  },
  es: {
    name: 'Construyen Juntos',
    goalSolo: (houses) =>
      `¡Ayuda al hornero! Arrastra cada pieza hasta el dibujo de la casa y gírala con los botones hasta que encaje. Levanta las ${houses} casas muy rápido.`,
    goalDuo:
      'De a dos: el jugador 1 arrastra la pieza y el jugador 2 la gira con los botones de su lado. ¡Juntos!',
    keys: { move: 'A S D W  mover la pieza · espacio  encajar', turn: '← →  girar' },
    touch: 'Arrastra la pieza con el dedo. Toca los botones naranjas para girarla.',
    solo: 'Solo (Enter)',
    duo: 'Dos jugadores (2)',
    noRecord: 'Todavía sin récord.',
    won: '¡Casas listas!',
    stats: (pieces, misses, turns) =>
      `${pieces} piezas · ${misses} ${misses === 1 ? 'error' : 'errores'} · ${turns} ${turns === 1 ? 'giro' : 'giros'}`,
    newRecord: '¡Nuevo récord!',
    record: (time) => `Récord: ${time}`,
    again: 'Construir otra vez (R)',
    drag: (duo) => (duo ? 'JUGADOR 1: ARRASTRA' : 'ARRASTRA'),
    turn: (duo) => (duo ? 'JUGADOR 2: GIRA' : 'GIRA'),
    house: (n, total) => `CASA ${n} DE ${total}`,
    built: '¡CASA LISTA!',
    time: 'TIEMPO',
    best: 'RÉCORD',
  },
};
