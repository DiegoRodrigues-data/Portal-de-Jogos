// Textos do Esconde-Esconde nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Hint } from './engine';

export type EscondeText = {
  name: string;
  goal: (name: string, penalty: number) => string;
  keys: { move: string; open: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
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
      `${name} se escondeu numa caixa! Mova a lanterna: quanto mais quente, mais perto. Abra a caixa certa antes do tempo acabar. A errada tira ${penalty} segundos.`,
    keys: { move: 'setas / WASD ou mouse  mover a lanterna', open: 'espaço / Enter ou clique  abrir' },
    touch: 'Arraste o dedo para mover a lanterna. Toque na caixa para abrir.',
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
      `${name} is hiding in a box! Move the flashlight: the hotter it gets, the closer you are. Open the right box before time runs out. The wrong one takes away ${penalty} seconds.`,
    keys: { move: 'arrows / WASD or mouse  move the flashlight', open: 'space / Enter or click  open' },
    touch: 'Drag your finger to move the flashlight. Tap a box to open it.',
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
      `¡${name} se escondió en una caja! Mueve la linterna: cuanto más caliente, más cerca. Abre la caja correcta antes de que se acabe el tiempo. La equivocada quita ${penalty} segundos.`,
    keys: { move: 'flechas / WASD o ratón  mover la linterna', open: 'espacio / Enter o clic  abrir' },
    touch: 'Arrastra el dedo para mover la linterna. Toca la caja para abrirla.',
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
