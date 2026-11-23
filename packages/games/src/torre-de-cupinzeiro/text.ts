// Textos da Torre de Cupinzeiro nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type TorreText = {
  name: string;
  goal: (name: string) => string;
  legend: string;
  keys: { drop: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  floors: (n: number) => string;
  stats: (perfects: number, streak: number, level: number) => string;
  again: string;
  hud: { height: string; banner: string; perfect: string; regrow: string };
};

export const TEXT: Localized<TorreText> = {
  'pt-BR': {
    name: 'Torre de Cupinzeiro',
    goal: (name) =>
      `Os blocos de barro balançam no cipó. Toque para soltar em cima da torre! O que sobra para fora cai. ${name} quer ver o cupinzeiro bem alto.`,
    legend: 'Bem em cima: PERFEITO! Três seguidos e os cupins alargam o bloco.',
    keys: { drop: 'espaço / ↓ / clique  soltar o bloco' },
    touch: 'Toque na tela para soltar o bloco.',
    noRecord: 'Ainda sem recorde.',
    over: 'A torre parou!',
    floors: (n) => `${n} ${n === 1 ? 'andar' : 'andares'}`,
    stats: (perfects, streak, level) => `${perfects} perfeitos · melhor sequência ${streak} · nível ${level}`,
    again: 'Construir de novo (R)',
    hud: { height: 'ALTURA', banner: 'TOQUE PARA SOLTAR!', perfect: 'PERFEITO!', regrow: 'CUPINS!' },
  },
  en: {
    name: 'Termite Tower',
    goal: (name) =>
      `The clay blocks swing on a vine. Tap to drop them on the tower! What hangs over falls off. ${name} wants a really tall termite mound.`,
    legend: 'Right on top: PERFECT! Three in a row and the termites widen the block.',
    keys: { drop: 'space / ↓ / click  drop the block' },
    touch: 'Tap the screen to drop the block.',
    noRecord: 'No record yet.',
    over: 'The tower stopped!',
    floors: (n) => `${n} ${n === 1 ? 'floor' : 'floors'}`,
    stats: (perfects, streak, level) => `${perfects} perfect · best streak ${streak} · level ${level}`,
    again: 'Build again (R)',
    hud: { height: 'HEIGHT', banner: 'TAP TO DROP!', perfect: 'PERFECT!', regrow: 'TERMITES!' },
  },
  es: {
    name: 'Torre de Termitero',
    goal: (name) =>
      `Los bloques de barro se balancean en la liana. ¡Toca para soltarlos sobre la torre! Lo que sobra se cae. ${name} quiere un termitero bien alto.`,
    legend: 'Justo encima: ¡PERFECTO! Tres seguidos y las termitas ensanchan el bloque.',
    keys: { drop: 'espacio / ↓ / clic  soltar el bloque' },
    touch: 'Toca la pantalla para soltar el bloque.',
    noRecord: 'Todavía sin récord.',
    over: '¡La torre paró!',
    floors: (n) => `${n} ${n === 1 ? 'piso' : 'pisos'}`,
    stats: (perfects, streak, level) => `${perfects} perfectos · mejor racha ${streak} · nivel ${level}`,
    again: 'Construir otra vez (R)',
    hud: { height: 'ALTURA', banner: '¡TOCA PARA SOLTAR!', perfect: '¡PERFECTO!', regrow: '¡TERMITAS!' },
  },
};
