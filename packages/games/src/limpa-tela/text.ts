// Textos do Limpa-Tela nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type LimpaTelaText = {
  name: string;
  goal: (name: string, seconds: number, starEvery: number) => string;
  keys: { move: string; pop: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  /** "maior cadeia 9 · 148 bolhas · nível 4". */
  stats: (chain: number, popped: number, level: number) => string;
  hud: { chain: string; banner: string; more: string };
};

export const TEXT: Localized<LimpaTelaText> = {
  'pt-BR': {
    name: 'Limpa-Tela',
    goal: (name, seconds) =>
      `Estoure as bolhas! As da mesma cor que estão perto estouram juntas: mais bolhas, mais pontos. A estrela estoura tudo em volta. São ${seconds} segundos, e não dá para perder.`,
    keys: { move: 'mouse / setas / WASD  mover', pop: 'clique / espaço / Enter  estourar' },
    touch: 'Toque nas bolhas para estourar.',
    noRecord: 'Ainda sem recorde.',
    over: 'Tempo!',
    points: (score) => `${score} pontos`,
    stats: (chain, popped, level) =>
      `maior cadeia ${chain} · ${popped} ${popped === 1 ? 'bolha' : 'bolhas'} · nível ${level}`,
    hud: { chain: 'CADEIA', banner: 'ESTOURE EM CADEIA!', more: 'MAIS BOLHAS!' },
  },
  en: {
    name: 'Screen Clean',
    goal: (name, seconds) =>
      `Pop the bubbles! Nearby bubbles of the same color pop together: more bubbles, more points. The star pops everything around it. You have ${seconds} seconds, and you can't lose.`,
    keys: { move: 'mouse / arrows / WASD  move', pop: 'click / space / Enter  pop' },
    touch: 'Tap the bubbles to pop them.',
    noRecord: 'No record yet.',
    over: "Time's up!",
    points: (score) => `${score} points`,
    stats: (chain, popped, level) =>
      `longest chain ${chain} · ${popped} ${popped === 1 ? 'bubble' : 'bubbles'} · level ${level}`,
    hud: { chain: 'CHAIN', banner: 'POP IN CHAINS!', more: 'MORE BUBBLES!' },
  },
  es: {
    name: 'Limpia-Pantalla',
    goal: (name, seconds) =>
      `¡Revienta las burbujas! Las del mismo color que están cerca revientan juntas: más burbujas, más puntos. La estrella revienta todo a su alrededor. Son ${seconds} segundos, y no se puede perder.`,
    keys: { move: 'ratón / flechas / WASD  mover', pop: 'clic / espacio / Enter  reventar' },
    touch: 'Toca las burbujas para reventarlas.',
    noRecord: 'Todavía sin récord.',
    over: '¡Tiempo!',
    points: (score) => `${score} puntos`,
    stats: (chain, popped, level) =>
      `cadena más larga ${chain} · ${popped} ${popped === 1 ? 'burbuja' : 'burbujas'} · nivel ${level}`,
    hud: { chain: 'CADENA', banner: '¡REVIENTA EN CADENA!', more: '¡MÁS BURBUJAS!' },
  },
};
