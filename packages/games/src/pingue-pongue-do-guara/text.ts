// Textos do Pingue-Pongue do Guará nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PongText = {
  name: string;
  goalSolo: (name: string, lives: number) => string;
  goalDuo: (target: number) => string;
  keys: { solo: string; p1: string; p2: string };
  touchSolo: string;
  touchDuo: string;
  solo: (name: string) => string;
  duo: string;
  noRecord: string;
  points: (score: number) => string;
  /** "4 pontos seus · 23 rebatidas · maior troca 9". */
  stats: (points: number, returns: number, rally: number) => string;
  overSolo: string;
  overDuo: (winner: string) => string;
  you: string;
  p1: string;
  p2: string;
  /** No canvas. */
  serve: string;
  /** O ponto de alguém (null: seu, contra o Guará). */
  point: (who: string | null) => string;
  again: string;
  hud: { rally: string };
};

export const TEXT: Localized<PongText> = {
  'pt-BR': {
    name: 'Pingue-Pongue do Guará',
    goalSolo: (name, lives) =>
      `Rebata a lobeira com a sua raquete e não deixe ela passar! Cada ponto seu deixa o ${name} mais esperto. Você tem ${lives} vidas.`,
    goalDuo: (target) => `Cada um com a sua raquete, numa ponta da mesa. Quem fizer ${target} pontos ganha.`,
    keys: { solo: 'mouse, W S ou ↑ ↓  mover a raquete', p1: 'Jogador 1: W S', p2: 'Jogador 2: ↑ ↓' },
    touchSolo: 'Arraste o dedo para cima e para baixo.',
    touchDuo: 'Cada um arrasta o dedo no seu lado da mesa.',
    solo: (name) => `Contra o ${name} (Enter)`,
    duo: 'Dois jogadores (2)',
    noRecord: 'Ainda sem recorde.',
    points: (score) => `${score} pontos`,
    stats: (points, returns, rally) =>
      `${points} ${points === 1 ? 'ponto seu' : 'pontos seus'} · ${returns} ${returns === 1 ? 'rebatida' : 'rebatidas'} · maior troca ${rally}`,
    overSolo: 'Fim de jogo',
    overDuo: (winner) => `${winner} ganhou!`,
    you: 'Você',
    p1: 'Jogador 1',
    p2: 'Jogador 2',
    serve: 'PRONTOS?',
    point: (who) => (who === null ? 'PONTO SEU!' : `PONTO DO ${who.toUpperCase()}!`),
    again: 'Jogar de novo (R)',
    hud: { rally: 'TROCA' },
  },
  en: {
    name: "Guará's Ping-Pong",
    goalSolo: (name, lives) =>
      `Hit the wolf apple back with your paddle and don't let it pass! Every point you make makes ${name} sharper. You have ${lives} lives.`,
    goalDuo: (target) => `Each player has a paddle at one end of the table. First to ${target} points wins.`,
    keys: { solo: 'mouse, W S or ↑ ↓  move the paddle', p1: 'Player 1: W S', p2: 'Player 2: ↑ ↓' },
    touchSolo: 'Drag your finger up and down.',
    touchDuo: 'Each player drags a finger on their side of the table.',
    solo: (name) => `Against ${name} (Enter)`,
    duo: 'Two players (2)',
    noRecord: 'No record yet.',
    points: (score) => `${score} points`,
    stats: (points, returns, rally) =>
      `${points} ${points === 1 ? 'point' : 'points'} for you · ${returns} ${returns === 1 ? 'hit' : 'hits'} · longest rally ${rally}`,
    overSolo: 'Game over',
    overDuo: (winner) => `${winner} wins!`,
    you: 'You',
    p1: 'Player 1',
    p2: 'Player 2',
    serve: 'READY?',
    point: (who) => (who === null ? 'YOUR POINT!' : `POINT FOR ${who.toUpperCase()}!`),
    again: 'Play again (R)',
    hud: { rally: 'RALLY' },
  },
  es: {
    name: 'Ping-Pong del Guará',
    goalSolo: (name, lives) =>
      `¡Devuelve la fruta del lobo con tu paleta y no la dejes pasar! Cada punto tuyo hace al ${name} más listo. Tienes ${lives} vidas.`,
    goalDuo: (target) => `Cada uno con su paleta, en una punta de la mesa. Gana quien haga ${target} puntos.`,
    keys: { solo: 'ratón, W S o ↑ ↓  mover la paleta', p1: 'Jugador 1: W S', p2: 'Jugador 2: ↑ ↓' },
    touchSolo: 'Arrastra el dedo hacia arriba y hacia abajo.',
    touchDuo: 'Cada uno arrastra el dedo en su lado de la mesa.',
    solo: (name) => `Contra el ${name} (Enter)`,
    duo: 'Dos jugadores (2)',
    noRecord: 'Todavía sin récord.',
    points: (score) => `${score} puntos`,
    stats: (points, returns, rally) =>
      `${points} ${points === 1 ? 'punto tuyo' : 'puntos tuyos'} · ${returns} ${returns === 1 ? 'golpe' : 'golpes'} · peloteo más largo ${rally}`,
    overSolo: 'Fin del juego',
    overDuo: (winner) => `¡${winner} ganó!`,
    you: 'Tú',
    p1: 'Jugador 1',
    p2: 'Jugador 2',
    serve: '¿LISTOS?',
    point: (who) => (who === null ? '¡PUNTO TUYO!' : `¡PUNTO PARA ${who.toUpperCase()}!`),
    again: 'Jugar otra vez (R)',
    hud: { rally: 'PELOTEO' },
  },
};
