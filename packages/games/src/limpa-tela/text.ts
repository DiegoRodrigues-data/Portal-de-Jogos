// Textos do Limpa-Tela nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type LimpaTelaText = {
  name: string;
  goal: (name: string, seconds: number, starEvery: number) => string;
  keys: { move: string; pop: string };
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
    goal: (name, seconds, starEvery) => `Bolhas sobem pela sua tela por ${seconds} segundos. Estoure uma e as da mesma cor por perto estouram junto, em cadeia: quanto mais longa, mais pontos. A cada ${starEvery} segundos vem uma estrela, que estoura tudo em volta. Não dá para perder, e as bolhas desviam de ${name}.`,
    keys: { move: 'mouse / setas / WASD  mover', pop: 'clique / espaço / Enter  estourar' },
    noRecord: 'Ainda sem recorde.',
    over: 'Tempo!',
    points: (score) => `${score} pontos`,
    stats: (chain, popped, level) => `maior cadeia ${chain} · ${popped} ${popped === 1 ? 'bolha' : 'bolhas'} · nível ${level}`,
    hud: { chain: 'CADEIA', banner: 'ESTOURE EM CADEIA!', more: 'MAIS BOLHAS!' },
  },
  en: {
    name: 'Screen Clean',
    goal: (name, seconds, starEvery) => `Bubbles rise across your screen for ${seconds} seconds. Pop one and nearby bubbles of the same colour pop too, in a chain: the longer it is, the more points. Every ${starEvery} seconds a star arrives and pops everything around it. You can't lose, and the bubbles steer around ${name}.`,
    keys: { move: 'mouse / arrows / WASD  move', pop: 'click / space / Enter  pop' },
    noRecord: 'No record yet.',
    over: "Time's up!",
    points: (score) => `${score} points`,
    stats: (chain, popped, level) => `longest chain ${chain} · ${popped} ${popped === 1 ? 'bubble' : 'bubbles'} · level ${level}`,
    hud: { chain: 'CHAIN', banner: 'POP IN CHAINS!', more: 'MORE BUBBLES!' },
  },
  es: {
    name: 'Limpia-Pantalla',
    goal: (name, seconds, starEvery) => `Las burbujas suben por tu pantalla durante ${seconds} segundos. Revienta una y las del mismo color que estén cerca revientan también, en cadena: cuanto más larga, más puntos. Cada ${starEvery} segundos llega una estrella que revienta todo a su alrededor. No se puede perder, y las burbujas esquivan a ${name}.`,
    keys: { move: 'ratón / flechas / WASD  mover', pop: 'clic / espacio / Enter  reventar' },
    noRecord: 'Todavía sin récord.',
    over: '¡Tiempo!',
    points: (score) => `${score} puntos`,
    stats: (chain, popped, level) => `cadena más larga ${chain} · ${popped} ${popped === 1 ? 'burbuja' : 'burbujas'} · nivel ${level}`,
    hud: { chain: 'CADENA', banner: '¡REVIENTA EN CADENA!', more: '¡MÁS BURBUJAS!' },
  },
};
