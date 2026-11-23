// Textos dos Vaga-lumes nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type VagaLumesText = {
  name: string;
  goal: (name: string) => string;
  keys: { move: string; tap: string };
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  /** "maior sequência 6 · 7 acertos". */
  stats: (longest: number, wins: number) => string;
};

export const TEXT: Localized<VagaLumesText> = {
  'pt-BR': {
    name: 'Vaga-lumes',
    goal: (name) =>
      `Olhe os vaga-lumes piscando, um depois do outro. Depois toque neles na mesma ordem! O ${name} ajuda a olhar.`,
    keys: { move: 'setas  escolher o vaga-lume', tap: 'espaço / Enter  tocar' },
    touch: 'Olhe e depois toque na mesma ordem.',
    noRecord: 'Ainda sem recorde.',
    over: 'Que memória!',
    points: (score) => `${score} pontos`,
    stats: (longest, wins) => `maior sequência ${longest} · ${wins} ${wins === 1 ? 'acerto' : 'acertos'}`,
  },
  en: {
    name: 'Fireflies',
    goal: (name) =>
      `Watch the fireflies blink, one after the other. Then tap them in the same order! ${name} helps you look.`,
    keys: { move: 'arrows  choose a firefly', tap: 'space / Enter  tap' },
    touch: 'Watch, then tap in the same order.',
    noRecord: 'No record yet.',
    over: 'What a memory!',
    points: (score) => `${score} points`,
    stats: (longest, wins) => `longest sequence ${longest} · ${wins} ${wins === 1 ? 'win' : 'wins'}`,
  },
  es: {
    name: 'Luciérnagas',
    goal: (name) =>
      `Mira las luciérnagas brillar, una tras otra. ¡Después tócalas en el mismo orden! ${name} te ayuda a mirar.`,
    keys: { move: 'flechas  elegir la luciérnaga', tap: 'espacio / Enter  tocar' },
    touch: 'Mira y después toca en el mismo orden.',
    noRecord: 'Todavía sin récord.',
    over: '¡Qué memoria!',
    points: (score) => `${score} puntos`,
    stats: (longest, wins) =>
      `secuencia más larga ${longest} · ${wins} ${wins === 1 ? 'acierto' : 'aciertos'}`,
  },
};
