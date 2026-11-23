// Textos da Memória nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type MemoriaText = {
  name: string;
  goal: (name: string, levels: number) => string;
  keys: { move: string; flip: string };
  noRecord: string;
  over: string;
  /** "42 jogadas · 9 erros · 1900 pontos". */
  stats: (moves: number, misses: number, score: number) => string;
  recent: (values: string) => string;
  again: string;
  hud: { pairs: string; moves: string };
  next: string;
};

export const TEXT: Localized<MemoriaText> = {
  'pt-BR': {
    name: 'Memória',
    goal: (name, levels) =>
      `Ache os pares de caretas de ${name}. São ${levels} mesas, cada uma com mais cartas. Não dá para perder: o placar é o seu tempo.`,
    keys: { move: 'setas / WASD  escolher carta', flip: 'Enter / espaço ou clique  virar' },
    noRecord: 'Ainda sem recorde.',
    over: 'Mesa limpa!',
    stats: (moves, misses, score) =>
      `${moves} jogadas · ${misses} ${misses === 1 ? 'erro' : 'erros'} · ${score} pontos`,
    recent: (values) => `Últimas: ${values}`,
    again: 'Jogar de novo (R)',
    hud: { pairs: 'PARES', moves: 'JOGADAS' },
    next: 'MESA LIMPA!',
  },
  en: {
    name: 'Memory',
    goal: (name, levels) =>
      `Find the pairs of ${name}'s faces. There are ${levels} tables, each with more cards. You can't lose: your score is your time.`,
    keys: { move: 'arrows / WASD  pick a card', flip: 'Enter / space or click  flip' },
    noRecord: 'No record yet.',
    over: 'All clear!',
    stats: (moves, misses, score) =>
      `${moves} moves · ${misses} ${misses === 1 ? 'miss' : 'misses'} · ${score} points`,
    recent: (values) => `Recent: ${values}`,
    again: 'Play again (R)',
    hud: { pairs: 'PAIRS', moves: 'MOVES' },
    next: 'ALL CLEAR!',
  },
  es: {
    name: 'Memoria',
    goal: (name, levels) =>
      `Encuentra los pares de caras de ${name}. Son ${levels} mesas, cada una con más cartas. No se puede perder: tu marcador es tu tiempo.`,
    keys: { move: 'flechas / WASD  elegir carta', flip: 'Enter / espacio o clic  voltear' },
    noRecord: 'Todavía sin récord.',
    over: '¡Mesa limpia!',
    stats: (moves, misses, score) =>
      `${moves} jugadas · ${misses} ${misses === 1 ? 'error' : 'errores'} · ${score} puntos`,
    recent: (values) => `Últimas: ${values}`,
    again: 'Jugar otra vez (R)',
    hud: { pairs: 'PARES', moves: 'JUGADAS' },
    next: '¡MESA LIMPIA!',
  },
};
