// Textos do Duelo de Reflexo nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Outcome } from './engine';

export type DueloText = {
  name: string;
  goal: (name: string, lives: number) => string;
  keys: { react: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  /** "7 duelos ganhos de 10". */
  stats: (won: number, duels: number) => string;
  points: (score: number) => string;
  /** Melhor reação desta partida. */
  reaction: (ms: number) => string;
  recordDuels: (duels: number) => string;
  recordReaction: (ms: number) => string;
  newRecordDuels: string;
  newRecordReaction: string;
  again: string;
  /** O sinal e a espera, desenhados no canvas. */
  wait: string;
  signal: string;
  /** O aviso falso do blefe. */
  bluff: string;
  outcome: Record<Outcome, (name: string) => string>;
  you: string;
  trigger: string;
  /** O rótulo do gatilho no toque. */
  tap: string;
  ms: (ms: number) => string;
  /** Quanto faltava para o sinal quando você queimou a largada. */
  early: (ms: number) => string;
  /** Você não apertou. */
  noPress: string;
  hud: { duels: string; reaction: string };
};

export const TEXT: Localized<DueloText> = {
  'pt-BR': {
    name: 'Duelo de Reflexo',
    goal: (name, lives) =>
      `Espere o JÁ! e aperte bem rápido, antes de ${name}. Se apertar antes do JÁ!, perde. Você tem ${lives} vidas.`,
    keys: { react: 'espaço ou clique  reagir' },
    touch: 'Toque em qualquer lugar da tela.',
    noRecord: 'Ainda sem recorde.',
    over: 'Duelo encerrado',
    stats: (won, duels) => `${won} ${won === 1 ? 'duelo ganho' : 'duelos ganhos'} de ${duels}`,
    points: (score) => `${score} pontos`,
    reaction: (ms) => `Melhor reação: ${ms} ms`,
    recordDuels: (duels) => `Recorde de duelos: ${duels}`,
    recordReaction: (ms) => `Recorde de reação: ${ms} ms`,
    newRecordDuels: 'Novo recorde de duelos!',
    newRecordReaction: 'Novo recorde de reação!',
    again: 'Duelar de novo (R)',
    wait: 'ESPERE…',
    signal: 'JÁ!',
    bluff: 'já…?',
    outcome: {
      won: () => 'VOCÊ VENCEU!',
      slow: (name) => `${name.toUpperCase()} VENCEU!`,
      early: () => 'QUEIMOU A LARGADA!',
      bluff: () => 'CAIU NO BLEFE!',
      guess: () => 'NO CHUTE NÃO VALE!',
    },
    you: 'Você',
    trigger: 'ESPAÇO',
    tap: 'TOQUE',
    ms: (ms) => `${ms} ms`,
    early: (ms) => `${ms} ms antes do sinal`,
    noPress: 'não apertou',
    hud: { duels: 'DUELOS', reaction: 'REAÇÃO' },
  },
  en: {
    name: 'Reflex Duel',
    goal: (name, lives) =>
      `Wait for GO! and press fast, before ${name}. If you press before GO!, you lose. You have ${lives} lives.`,
    keys: { react: 'space or click  react' },
    touch: 'Tap anywhere on the screen.',
    noRecord: 'No record yet.',
    over: 'Duel over',
    stats: (won, duels) => `${won} ${won === 1 ? 'duel won' : 'duels won'} out of ${duels}`,
    points: (score) => `${score} points`,
    reaction: (ms) => `Best reaction: ${ms} ms`,
    recordDuels: (duels) => `Duel record: ${duels}`,
    recordReaction: (ms) => `Reaction record: ${ms} ms`,
    newRecordDuels: 'New duel record!',
    newRecordReaction: 'New reaction record!',
    again: 'Duel again (R)',
    wait: 'WAIT…',
    signal: 'GO!',
    bluff: 'go…?',
    outcome: {
      won: () => 'YOU WIN!',
      slow: (name) => `${name.toUpperCase()} WINS!`,
      early: () => 'FALSE START!',
      bluff: () => 'FELL FOR THE BLUFF!',
      guess: () => 'NO GUESSING!',
    },
    you: 'You',
    trigger: 'SPACE',
    tap: 'TAP',
    ms: (ms) => `${ms} ms`,
    early: (ms) => `${ms} ms before the signal`,
    noPress: 'no press',
    hud: { duels: 'DUELS', reaction: 'REACTION' },
  },
  es: {
    name: 'Duelo de Reflejos',
    goal: (name, lives) =>
      `Espera el ¡YA! y pulsa rápido, antes que ${name}. Si pulsas antes del ¡YA!, pierdes. Tienes ${lives} vidas.`,
    keys: { react: 'espacio o clic  reaccionar' },
    touch: 'Toca en cualquier lugar de la pantalla.',
    noRecord: 'Todavía sin récord.',
    over: 'Duelo terminado',
    stats: (won, duels) => `${won} ${won === 1 ? 'duelo ganado' : 'duelos ganados'} de ${duels}`,
    points: (score) => `${score} puntos`,
    reaction: (ms) => `Mejor reacción: ${ms} ms`,
    recordDuels: (duels) => `Récord de duelos: ${duels}`,
    recordReaction: (ms) => `Récord de reacción: ${ms} ms`,
    newRecordDuels: '¡Nuevo récord de duelos!',
    newRecordReaction: '¡Nuevo récord de reacción!',
    again: 'Otro duelo (R)',
    wait: 'ESPERA…',
    signal: '¡YA!',
    bluff: '¿ya…?',
    outcome: {
      won: () => '¡HAS GANADO!',
      slow: (name) => `¡GANA ${name.toUpperCase()}!`,
      early: () => '¡SALIDA EN FALSO!',
      bluff: () => '¡CAÍSTE EN EL FAROL!',
      guess: () => '¡ASÍ NO SE ADIVINA!',
    },
    you: 'Tú',
    trigger: 'ESPACIO',
    tap: 'TOCA',
    ms: (ms) => `${ms} ms`,
    early: (ms) => `${ms} ms antes de la señal`,
    noPress: 'no pulsaste',
    hud: { duels: 'DUELOS', reaction: 'REACCIÓN' },
  },
};
