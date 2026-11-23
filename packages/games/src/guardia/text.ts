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
    goal: (name, integrity) => `Monstrinhos saem das bordas da tela e caminham até ${name}. Pilote o orbe guardião e encoste neles para eliminá-los; em sequência rápida, os pontos se multiplicam. ${name} aguenta ${integrity} toques. Cercaram? Dispare o pulso.`,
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
    goal: (name, integrity) => `Little monsters come out of the screen edges and walk toward ${name}. Fly the guardian orb into them to wipe them out; in quick succession, your points multiply. ${name} can take ${integrity} hits. Surrounded? Fire the pulse.`,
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
    goal: (name, integrity) => `Unos monstruitos salen de los bordes de la pantalla y caminan hacia ${name}. Pilota el orbe guardián y tócalos para eliminarlos; en secuencia rápida, los puntos se multiplican. ${name} aguanta ${integrity} golpes. ¿Te rodearon? Dispara el pulso.`,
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
