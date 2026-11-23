// Textos da Guardiã nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type GuardiaText = {
  name: string;
  goal: (name: string, integrity: number) => string;
  keys: { move: string; pulse: string };
  noRecord: string;
  over: (name: string) => string;
  stats: (level: number, kills: number, streak: number) => string;
  points: (score: number) => string;
  again: string;
  hud: {
    integrity: string;
    left: string;
    pulse: string;
    ready: string;
    combo: string;
    wave: (level: number) => string;
    protect: (name: string) => string;
    bonus: (points: number) => string;
    flawless: string;
    tough: string;
    darter: string;
  };
};

export const TEXT: Localized<GuardiaText> = {
  'pt-BR': {
    name: 'Guardiã',
    goal: (name, integrity) =>
      `Monstrinhos vêm das bordas da tela até ${name}. Leve o orbe até eles (arraste o dedo ou use as setas) para pegá-los! ${name} aguenta ${integrity} toques. Muitos juntos? Solte o pulso ★.`,
    keys: { move: 'setas / WASD  mover o orbe', pulse: 'espaço  pulso (com recarga)' },
    noRecord: 'Ainda sem recorde.',
    over: (name) => `${name} foi cercada`,
    stats: (level, kills, streak) => `nível ${level} · ${kills} eliminados · melhor sequência ${streak}`,
    points: (score) => `${score} pontos`,
    again: 'Defender de novo (R)',
    hud: {
      integrity: 'INTEGRIDADE',
      left: 'FALTAM',
      pulse: 'PULSO',
      ready: 'pronto',
      combo: 'COMBO',
      wave: (level) => `ONDA ${level}`,
      protect: (name) => `PROTEJA ${name.toUpperCase()}!`,
      bonus: (points) => `+${points}`,
      flawless: 'sem nenhum toque!',
      tough: 'CASCUDOS: DOIS TOQUES',
      darter: 'VELOZES: MUDAM DE DIREÇÃO',
    },
  },
  en: {
    name: 'Guardian',
    goal: (name, integrity) =>
      `Little monsters come from the screen edges toward ${name}. Move the orb into them (drag your finger or use the arrows) to catch them! ${name} can take ${integrity} hits. Too many at once? Fire the pulse ★.`,
    keys: { move: 'arrows / WASD  move the orb', pulse: 'space  pulse (recharges)' },
    noRecord: 'No record yet.',
    over: (name) => `${name} was overrun`,
    stats: (level, kills, streak) => `level ${level} · ${kills} wiped out · best streak ${streak}`,
    points: (score) => `${score} points`,
    again: 'Defend again (R)',
    hud: {
      integrity: 'INTEGRITY',
      left: 'LEFT',
      pulse: 'PULSE',
      ready: 'ready',
      combo: 'COMBO',
      wave: (level) => `WAVE ${level}`,
      protect: (name) => `PROTECT ${name.toUpperCase()}!`,
      bonus: (points) => `+${points}`,
      flawless: 'not a scratch!',
      tough: 'SHELLED: TWO TOUCHES',
      darter: 'DARTERS: THEY CHANGE COURSE',
    },
  },
  es: {
    name: 'Guardiana',
    goal: (name, integrity) =>
      `Unos monstruitos vienen de los bordes de la pantalla hacia ${name}. ¡Lleva el orbe hasta ellos (arrastra el dedo o usa las flechas) para atraparlos! ${name} aguanta ${integrity} golpes. ¿Muchos juntos? Suelta el pulso ★.`,
    keys: { move: 'flechas / WASD  mover el orbe', pulse: 'espacio  pulso (con recarga)' },
    noRecord: 'Todavía sin récord.',
    over: (name) => `${name} quedó rodeada`,
    stats: (level, kills, streak) => `nivel ${level} · ${kills} eliminados · mejor secuencia ${streak}`,
    points: (score) => `${score} puntos`,
    again: 'Defender otra vez (R)',
    hud: {
      integrity: 'INTEGRIDAD',
      left: 'FALTAN',
      pulse: 'PULSO',
      ready: 'listo',
      combo: 'COMBO',
      wave: (level) => `OLEADA ${level}`,
      protect: (name) => `¡PROTEGE A ${name.toUpperCase()}!`,
      bonus: (points) => `+${points}`,
      flawless: '¡sin un rasguño!',
      tough: 'ACORAZADOS: DOS TOQUES',
      darter: 'VELOCES: CAMBIAN DE RUMBO',
    },
  },
};
