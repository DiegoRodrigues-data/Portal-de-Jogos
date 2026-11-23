// Textos do Esconde no Ipê nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type EscondeText = {
  name: string;
  goal: (name: string) => string;
  keys: { move: string; pick: string };
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  /** "8 de 10 · até 6 bichos". */
  stats: (right: number, rounds: number, most: number) => string;
};

export const TEXT: Localized<EscondeText> = {
  'pt-BR': {
    name: 'Esconde no Ipê',
    goal: (name) =>
      `Olhe bem os bichos no ipê. As flores vão fechar e um bicho vai embora. Quem saiu? Toque nele embaixo! O ${name} também quer saber.`,
    keys: { move: '← →  escolher', pick: 'espaço / Enter  responder' },
    touch: 'Olhe os bichos. Depois toque em quem saiu.',
    noRecord: 'Ainda sem recorde.',
    over: 'Que olhar atento!',
    points: (score) => `${score} pontos`,
    stats: (right, rounds, most) => `${right} de ${rounds} · até ${most} bichos`,
  },
  en: {
    name: 'Hide in the Ipê',
    goal: (name) =>
      `Look at the animals in the ipê tree. The flowers will close and one animal will leave. Who left? Tap it below! ${name} wants to know too.`,
    keys: { move: '← →  choose', pick: 'space / Enter  answer' },
    touch: 'Look at the animals. Then tap the one who left.',
    noRecord: 'No record yet.',
    over: 'Sharp eyes!',
    points: (score) => `${score} points`,
    stats: (right, rounds, most) => `${right} of ${rounds} · up to ${most} animals`,
  },
  es: {
    name: 'Escondite en el Ipê',
    goal: (name) =>
      `Mira bien los animales en el ipê. Las flores se cerrarán y un animal se irá. ¿Quién se fue? ¡Tócalo abajo! ${name} también quiere saber.`,
    keys: { move: '← →  elegir', pick: 'espacio / Enter  responder' },
    touch: 'Mira los animales. Después toca al que se fue.',
    noRecord: 'Todavía sin récord.',
    over: '¡Qué mirada atenta!',
    points: (score) => `${score} puntos`,
    stats: (right, rounds, most) => `${right} de ${rounds} · hasta ${most} animales`,
  },
};
