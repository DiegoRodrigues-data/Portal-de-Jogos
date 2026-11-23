// Textos da Coleta Orbital nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type ColetaText = {
  name: string;
  goal: string;
  noRecord: string;
  /** Motivo do fim: bateu numa mina ou perdeu `n` cristais. */
  reason: { mine: string; misses: (n: number) => string };
  /** "3 cristais · melhor combo x2". */
  summary: (collected: number, combo: number) => string;
  /** Texto que sobe de um cristal que expirou. */
  lost: string;
  banner: string;
  hud: { misses: string; crystals: string; combo: string };
};

export const TEXT: Localized<ColetaText> = {
  'pt-BR': {
    name: 'Coleta Orbital',
    goal: 'Pegue os cristais antes que sumam — quanto mais rápido, mais pontos. Desvie das minas. Três cristais perdidos e acabou.',
    noRecord: 'Ainda sem recorde.',
    reason: { mine: 'Bateu numa mina', misses: (n) => `${n} cristais perdidos` },
    summary: (n, combo) => `${n} ${n === 1 ? 'cristal' : 'cristais'} · melhor combo x${combo}`,
    lost: 'perdido',
    banner: 'PEGUE OS CRISTAIS!',
    hud: { misses: 'PERDAS', crystals: 'CRISTAIS', combo: 'COMBO' },
  },
  en: {
    name: 'Orbital Harvest',
    goal: 'Grab the crystals before they fade — the faster, the more points. Dodge the mines. Lose three crystals and it’s over.',
    noRecord: 'No record yet.',
    reason: { mine: 'Hit a mine', misses: (n) => `${n} crystals lost` },
    summary: (n, combo) => `${n} ${n === 1 ? 'crystal' : 'crystals'} · best combo x${combo}`,
    lost: 'lost',
    banner: 'GRAB THE CRYSTALS!',
    hud: { misses: 'MISSES', crystals: 'CRYSTALS', combo: 'COMBO' },
  },
  es: {
    name: 'Cosecha Orbital',
    goal: 'Atrapa los cristales antes de que desaparezcan: cuanto más rápido, más puntos. Esquiva las minas. Pierdes tres cristales y se acabó.',
    noRecord: 'Aún sin récord.',
    reason: { mine: 'Chocaste con una mina', misses: (n) => `${n} cristales perdidos` },
    summary: (n, combo) => `${n} ${n === 1 ? 'cristal' : 'cristales'} · mejor combo x${combo}`,
    lost: 'perdido',
    banner: '¡ATRAPA LOS CRISTALES!',
    hud: { misses: 'PÉRDIDAS', crystals: 'CRISTALES', combo: 'COMBO' },
  },
};
