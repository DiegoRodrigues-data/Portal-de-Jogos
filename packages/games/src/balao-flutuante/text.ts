// Textos do Balão Flutuante nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type BalaoText = {
  name: string;
  goal: (name: string) => string;
  legend: (perHeart: number) => string;
  keys: { up: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  stats: (seeds: number, level: number) => string;
  /** "Últimas: 120 m · 98 m" (distâncias recentes). */
  recent: (values: string) => string;
  again: string;
  hud: { distance: string; seeds: string; banner: string };
};

export const TEXT: Localized<BalaoText> = {
  'pt-BR': {
    name: 'Balão Flutuante',
    goal: (name) =>
      `${name} vai passear de balão pelo Cerrado! Segure para o balão subir e solte para ele descer. Passe pelos vãos entre os galhos e as árvores.`,
    legend: (perHeart) => `Pegue as sementes: a cada ${perHeart}, ganha um coração.`,
    keys: { up: 'espaço / ↑ / segurar o clique  subir (solte para descer)' },
    touch: 'Segure o dedo na tela para subir. Solte para descer.',
    noRecord: 'Ainda sem recorde.',
    over: 'O balão pousou!',
    stats: (seeds, level) => `${seeds} ${seeds === 1 ? 'semente' : 'sementes'} · nível ${level}`,
    recent: (v) => `Últimas: ${v}`,
    again: 'Voar de novo (R)',
    hud: { distance: 'DISTÂNCIA', seeds: 'SEMENTES', banner: 'SEGURE PARA SUBIR!' },
  },
  en: {
    name: 'Floating Balloon',
    goal: (name) =>
      `${name} is going on a balloon ride over the Cerrado! Hold to make the balloon go up and let go to make it come down. Pass through the gaps between the branches and the trees.`,
    legend: (perHeart) => `Grab the seeds: every ${perHeart} gives you a heart.`,
    keys: { up: 'space / ↑ / hold the click  go up (let go to come down)' },
    touch: 'Hold your finger on the screen to go up. Let go to come down.',
    noRecord: 'No record yet.',
    over: 'The balloon landed!',
    stats: (seeds, level) => `${seeds} ${seeds === 1 ? 'seed' : 'seeds'} · level ${level}`,
    recent: (v) => `Recent: ${v}`,
    again: 'Fly again (R)',
    hud: { distance: 'DISTANCE', seeds: 'SEEDS', banner: 'HOLD TO GO UP!' },
  },
  es: {
    name: 'Globo Flotante',
    goal: (name) =>
      `¡${name} va a pasear en globo por el Cerrado! Mantén pulsado para que el globo suba y suelta para que baje. Pasa por los huecos entre las ramas y los árboles.`,
    legend: (perHeart) => `Atrapa las semillas: cada ${perHeart}, ganas un corazón.`,
    keys: { up: 'espacio / ↑ / mantener el clic  subir (suelta para bajar)' },
    touch: 'Mantén el dedo en la pantalla para subir. Suelta para bajar.',
    noRecord: 'Todavía sin récord.',
    over: '¡El globo aterrizó!',
    stats: (seeds, level) => `${seeds} ${seeds === 1 ? 'semilla' : 'semillas'} · nivel ${level}`,
    recent: (v) => `Últimas: ${v}`,
    again: 'Volar otra vez (R)',
    hud: { distance: 'DISTANCIA', seeds: 'SEMILLAS', banner: '¡MANTÉN PARA SUBIR!' },
  },
};
