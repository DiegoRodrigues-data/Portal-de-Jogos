// Textos do Esconde-Esconde nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Hint } from './engine';

export type EscondeText = {
  name: string;
  goal: (name: string, penalty: number) => string;
  keys: { move: string; open: string };
  noRecord: string;
  over: string;
  /** "7 rodadas achadas". */
  stats: (rounds: number) => string;
  /** Onde ela estava, no fim. */
  reveal: (name: string) => string;
  again: string;
  points: (score: number) => string;
  /** O balãozinho da lanterna. */
  hints: Record<Hint, string>;
  hiding: (name: string) => string;
  found: (name: string) => string;
  hud: { round: string; spots: string };
};

export const TEXT: Localized<EscondeText> = {
  'pt-BR': {
    name: 'Esconde-Esconde',
    goal: (name, penalty) =>
      `${name} se escondeu atrás de um dos esconderijos. Mova a lanterna e siga a pista: congelando, frio, morno, quente, pelando. Abrir o errado custa ${penalty} s. Cada rodada tem mais esconderijos e menos tempo, e o que sobra do relógio vira pontos.`,
    keys: { move: 'setas / WASD ou mouse  mover a lanterna', open: 'espaço / Enter ou clique  abrir' },
    noRecord: 'Ainda sem recorde.',
    over: 'Acabou o tempo',
    stats: (rounds) => `${rounds} ${rounds === 1 ? 'rodada achada' : 'rodadas achadas'}`,
    reveal: (name) => `${name} estava no esconderijo aceso.`,
    again: 'De novo (R)',
    points: (score) => `${score} pontos`,
    hints: { freezing: 'Congelando!', cold: 'Frio', warm: 'Morno', hot: 'Quente', burning: 'Pelando!' },
    hiding: (name) => `${name} se escondeu!`,
    found: (name) => `Achou ${name}!`,
    hud: { round: 'RODADA', spots: 'ESCONDERIJOS' },
  },
  en: {
    name: 'Hide and Seek',
    goal: (name, penalty) =>
      `${name} is hiding behind one of the hiding spots. Move the flashlight and follow the clue: freezing, cold, warm, hot, burning. Opening the wrong one costs ${penalty} s. Each round has more spots and less time, and what's left on the clock becomes points.`,
    keys: { move: 'arrows / WASD or mouse  move the flashlight', open: 'space / Enter or click  open' },
    noRecord: 'No record yet.',
    over: "Time's up",
    stats: (rounds) => `${rounds} ${rounds === 1 ? 'round found' : 'rounds found'}`,
    reveal: (name) => `${name} was in the lit spot.`,
    again: 'Again (R)',
    points: (score) => `${score} points`,
    hints: { freezing: 'Freezing!', cold: 'Cold', warm: 'Warm', hot: 'Hot', burning: 'Burning!' },
    hiding: (name) => `${name} is hiding!`,
    found: (name) => `Found ${name}!`,
    hud: { round: 'ROUND', spots: 'SPOTS' },
  },
  es: {
    name: 'Escondite',
    goal: (name, penalty) =>
      `${name} se escondió detrás de uno de los escondites. Mueve la linterna y sigue la pista: helado, frío, tibio, caliente, ardiendo. Abrir el equivocado cuesta ${penalty} s. Cada ronda tiene más escondites y menos tiempo, y lo que queda en el reloj se vuelve puntos.`,
    keys: { move: 'flechas / WASD o ratón  mover la linterna', open: 'espacio / Enter o clic  abrir' },
    noRecord: 'Todavía sin récord.',
    over: 'Se acabó el tiempo',
    stats: (rounds) => `${rounds} ${rounds === 1 ? 'ronda encontrada' : 'rondas encontradas'}`,
    reveal: (name) => `${name} estaba en el escondite encendido.`,
    again: 'Otra vez (R)',
    points: (score) => `${score} puntos`,
    hints: { freezing: '¡Helado!', cold: 'Frío', warm: 'Tibio', hot: 'Caliente', burning: '¡Ardiendo!' },
    hiding: (name) => `¡${name} se escondió!`,
    found: (name) => `¡Encontraste a ${name}!`,
    hud: { round: 'RONDA', spots: 'ESCONDITES' },
  },
};
