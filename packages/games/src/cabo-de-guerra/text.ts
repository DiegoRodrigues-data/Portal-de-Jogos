// Textos do Cabo de Guerra nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type CaboText = {
  name: string;
  /** Contra o Guará. */
  goalSolo: (name: string, lives: number) => string;
  /** A dois. */
  goalDuo: string;
  keys: { solo: string; p1: string; p2: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touchSolo: string;
  touchDuo: string;
  /** Botões do painel de início. */
  solo: (name: string) => string;
  duo: string;
  noRecord: string;
  points: (score: number) => string;
  /** "3 rodadas ganhas · 5,2 toques por segundo". */
  stats: (won: number, rate: number | null) => string;
  /** Fim contra o Guará e a dois. */
  overSolo: string;
  overDuo: (winner: string) => string;
  /** Nomes dos times no placar e no resultado. */
  you: string;
  p1: string;
  p2: string;
  /** No canvas. */
  ready: string;
  go: string;
  tap: string;
  roundWon: (who: string) => string;
  tie: string;
  round: (n: number) => string;
  again: string;
  hud: { round: string };
};

export const TEXT: Localized<CaboText> = {
  'pt-BR': {
    name: 'Cabo de Guerra',
    goalSolo: (name, lives) =>
      `Toque bem rápido para puxar a corda! Traga o lenço até a sua bandeira antes do ${name}. A cada rodada ele fica mais forte. Você tem ${lives} vidas.`,
    goalDuo:
      'Cada um toca no seu lado, bem rápido. Quem trouxer o lenço até a sua bandeira ganha a rodada. Ganha quem fizer 2 rodadas.',
    keys: {
      solo: 'qualquer tecla (A S D W, setas, espaço)  puxar',
      p1: 'Jogador 1: A S D W  puxar',
      p2: 'Jogador 2: setas  puxar',
    },
    touchSolo: 'Toque na tela bem rápido.',
    touchDuo: 'Cada um toca no seu lado da tela.',
    solo: (name) => `Contra o ${name} (Enter)`,
    duo: 'Dois jogadores (2)',
    noRecord: 'Ainda sem recorde.',
    points: (score) => `${score} pontos`,
    stats: (won, rate) =>
      `${won} ${won === 1 ? 'rodada ganha' : 'rodadas ganhas'}${rate === null ? '' : ` · ${rate.toFixed(1).replace('.', ',')} toques por segundo`}`,
    overSolo: 'Fim do cabo de guerra',
    overDuo: (winner) => `${winner} ganhou!`,
    you: 'Você',
    p1: 'Jogador 1',
    p2: 'Jogador 2',
    ready: 'PRONTOS?',
    go: 'PUXA!',
    tap: 'TOQUE!',
    roundWon: (who) => `${who.toUpperCase()} GANHOU!`,
    tie: 'EMPATE!',
    round: (n) => `RODADA ${n}`,
    again: 'Jogar de novo (R)',
    hud: { round: 'RODADA' },
  },
  en: {
    name: 'Tug of War',
    goalSolo: (name, lives) =>
      `Tap fast to pull the rope! Bring the scarf to your flag before ${name} does. He gets stronger every round. You have ${lives} lives.`,
    goalDuo:
      'Each player taps on their own side, fast. Bring the scarf to your flag to win the round. First to 2 rounds wins.',
    keys: {
      solo: 'any key (A S D W, arrows, space)  pull',
      p1: 'Player 1: A S D W  pull',
      p2: 'Player 2: arrows  pull',
    },
    touchSolo: 'Tap the screen fast.',
    touchDuo: 'Each player taps on their own side.',
    solo: (name) => `Against ${name} (Enter)`,
    duo: 'Two players (2)',
    noRecord: 'No record yet.',
    points: (score) => `${score} points`,
    stats: (won, rate) =>
      `${won} ${won === 1 ? 'round won' : 'rounds won'}${rate === null ? '' : ` · ${rate.toFixed(1)} taps per second`}`,
    overSolo: 'Tug of war over',
    overDuo: (winner) => `${winner} wins!`,
    you: 'You',
    p1: 'Player 1',
    p2: 'Player 2',
    ready: 'READY?',
    go: 'PULL!',
    tap: 'TAP!',
    roundWon: (who) => `${who.toUpperCase()} WINS!`,
    tie: 'TIE!',
    round: (n) => `ROUND ${n}`,
    again: 'Play again (R)',
    hud: { round: 'ROUND' },
  },
  es: {
    name: 'Juego de la Cuerda',
    goalSolo: (name, lives) =>
      `¡Toca muy rápido para tirar de la cuerda! Lleva el pañuelo hasta tu bandera antes que el ${name}. Cada ronda él se hace más fuerte. Tienes ${lives} vidas.`,
    goalDuo:
      'Cada uno toca en su lado, muy rápido. Quien lleve el pañuelo hasta su bandera gana la ronda. Gana quien haga 2 rondas.',
    keys: {
      solo: 'cualquier tecla (A S D W, flechas, espacio)  tirar',
      p1: 'Jugador 1: A S D W  tirar',
      p2: 'Jugador 2: flechas  tirar',
    },
    touchSolo: 'Toca la pantalla muy rápido.',
    touchDuo: 'Cada uno toca en su lado de la pantalla.',
    solo: (name) => `Contra el ${name} (Enter)`,
    duo: 'Dos jugadores (2)',
    noRecord: 'Todavía sin récord.',
    points: (score) => `${score} puntos`,
    stats: (won, rate) =>
      `${won} ${won === 1 ? 'ronda ganada' : 'rondas ganadas'}${rate === null ? '' : ` · ${rate.toFixed(1).replace('.', ',')} toques por segundo`}`,
    overSolo: 'Fin del juego de la cuerda',
    overDuo: (winner) => `¡${winner} ganó!`,
    you: 'Tú',
    p1: 'Jugador 1',
    p2: 'Jugador 2',
    ready: '¿LISTOS?',
    go: '¡TIRA!',
    tap: '¡TOCA!',
    roundWon: (who) => `¡${who.toUpperCase()} GANÓ!`,
    tie: '¡EMPATE!',
    round: (n) => `RONDA ${n}`,
    again: 'Jugar otra vez (R)',
    hud: { round: 'RONDA' },
  },
};
