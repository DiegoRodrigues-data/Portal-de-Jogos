// Textos do Pula-Pedra nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PulaPedraText = {
  name: string;
  goal: (name: string) => string;
  keys: { jump: string };
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  /** "5 travessias · 38 pulos". */
  stats: (crossings: number, hops: number) => string;
};

export const TEXT: Localized<PulaPedraText> = {
  'pt-BR': {
    name: 'Pula-Pedra',
    goal: (name) =>
      `Ajude o ${name} a atravessar o riacho! Toque na próxima pedra quando o anel encostar nela, no tempo da música. Fora do tempo, ele só espera.`,
    keys: { jump: 'espaço / ↑ / Enter  pular' },
    touch: 'Toque na pedra quando o anel encostar nela.',
    noRecord: 'Ainda sem recorde.',
    over: 'Que ritmo!',
    points: (score) => `${score} pontos`,
    stats: (crossings, hops) =>
      `${crossings} ${crossings === 1 ? 'travessia' : 'travessias'} · ${hops} ${hops === 1 ? 'pulo' : 'pulos'}`,
  },
  en: {
    name: 'Stone Hop',
    goal: (name) =>
      `Help ${name} cross the creek! Tap the next stone when the ring touches it, in time with the music. Off the beat, he just waits.`,
    keys: { jump: 'space / ↑ / Enter  jump' },
    touch: 'Tap the stone when the ring touches it.',
    noRecord: 'No record yet.',
    over: 'Great rhythm!',
    points: (score) => `${score} points`,
    stats: (crossings, hops) =>
      `${crossings} ${crossings === 1 ? 'crossing' : 'crossings'} · ${hops} ${hops === 1 ? 'hop' : 'hops'}`,
  },
  es: {
    name: 'Salta-Piedra',
    goal: (name) =>
      `¡Ayuda a ${name} a cruzar el arroyo! Toca la próxima piedra cuando el anillo la toque, al ritmo de la música. Fuera de tiempo, solo espera.`,
    keys: { jump: 'espacio / ↑ / Enter  saltar' },
    touch: 'Toca la piedra cuando el anillo la toque.',
    noRecord: 'Todavía sin récord.',
    over: '¡Qué ritmo!',
    points: (score) => `${score} puntos`,
    stats: (crossings, hops) =>
      `${crossings} ${crossings === 1 ? 'cruce' : 'cruces'} · ${hops} ${hops === 1 ? 'salto' : 'saltos'}`,
  },
};
