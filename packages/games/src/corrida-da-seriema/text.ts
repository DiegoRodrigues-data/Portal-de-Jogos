// Textos da Corrida da Seriema nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Notice } from './engine';

export type SeriemaText = {
  name: string;
  goal: (name: string) => string;
  keys: { jump: string; duck: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  /** "12 obstáculos · 30 pulos · nível 2". */
  stats: (cleared: number, jumps: number, level: number) => string;
  recent: (values: string) => string;
  again: string;
  hud: { distance: string; lives: string; banner: string; ouch: string; notice: Record<Notice, string> };
};

export const TEXT: Localized<SeriemaText> = {
  'pt-BR': {
    name: 'Corrida da Seriema',
    goal: (name) =>
      `${name} torce pela seriema, que corre sozinha pelo cerrado! Pule os cupinzeiros e os buracos e abaixe sob os galhos. Você tem 3 penas.`,
    keys: { jump: 'espaço / ↑ / W  pular', duck: '↓ / S  abaixar (segure)' },
    touch: 'Toque na tela para pular. Deslize o dedo para baixo para abaixar.',
    noRecord: 'Ainda sem recorde.',
    over: 'Fim da corrida',
    stats: (cleared, jumps, level) =>
      `${cleared} ${cleared === 1 ? 'obstáculo' : 'obstáculos'} · ${jumps} ${jumps === 1 ? 'pulo' : 'pulos'} · nível ${level}`,
    recent: (values) => `Últimas: ${values}`,
    again: 'Correr de novo (R)',
    hud: {
      distance: 'DISTÂNCIA',
      lives: 'PENAS',
      banner: 'PULA E ABAIXA!',
      ouch: 'Ai!',
      notice: { faster: 'MAIS RÁPIDO!', maxSpeed: 'VELOCIDADE MÁXIMA!' },
    },
  },
  en: {
    name: 'Seriema Run',
    goal: (name) =>
      `${name} cheers for the seriema running across the savanna! Jump over termite mounds and holes and duck under branches. You have 3 feathers.`,
    keys: { jump: 'space / ↑ / W  jump', duck: '↓ / S  duck (hold)' },
    touch: 'Tap the screen to jump. Swipe down to duck.',
    noRecord: 'No record yet.',
    over: 'Race over',
    stats: (cleared, jumps, level) =>
      `${cleared} ${cleared === 1 ? 'obstacle' : 'obstacles'} · ${jumps} ${jumps === 1 ? 'jump' : 'jumps'} · level ${level}`,
    recent: (values) => `Recent: ${values}`,
    again: 'Run again (R)',
    hud: {
      distance: 'DISTANCE',
      lives: 'FEATHERS',
      banner: 'JUMP AND DUCK!',
      ouch: 'Ouch!',
      notice: { faster: 'FASTER!', maxSpeed: 'TOP SPEED!' },
    },
  },
  es: {
    name: 'Carrera de la Chuña',
    goal: (name) =>
      `¡${name} anima a la chuña que corre por la sabana! Salta los termiteros y los hoyos y agáchate bajo las ramas. Tienes 3 plumas.`,
    keys: { jump: 'espacio / ↑ / W  saltar', duck: '↓ / S  agacharse (mantén)' },
    touch: 'Toca la pantalla para saltar. Desliza el dedo hacia abajo para agacharte.',
    noRecord: 'Todavía sin récord.',
    over: 'Fin de la carrera',
    stats: (cleared, jumps, level) =>
      `${cleared} ${cleared === 1 ? 'obstáculo' : 'obstáculos'} · ${jumps} ${jumps === 1 ? 'salto' : 'saltos'} · nivel ${level}`,
    recent: (values) => `Últimas: ${values}`,
    again: 'Correr otra vez (R)',
    hud: {
      distance: 'DISTANCIA',
      lives: 'PLUMAS',
      banner: '¡SALTA Y AGÁCHATE!',
      ouch: '¡Ay!',
      notice: { faster: '¡MÁS RÁPIDO!', maxSpeed: '¡VELOCIDAD MÁXIMA!' },
    },
  },
};
