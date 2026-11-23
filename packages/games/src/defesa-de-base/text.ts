// Textos da Defesa de Base nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type DefesaText = {
  name: string;
  /** Objetivo no painel de início: `base`/`her` = defesa que um míssil tira da base / dela. */
  goal: (name: string, base: number, her: number) => string;
  keys: { aim: string; fire: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touchHelp: string;
  noRecord: string;
  /** Motivo do fim: a defesa caiu na onda `wave`. */
  fell: (wave: number) => string;
  /** "12 mísseis abatidos · melhor cadeia x3 · precisão 40%". */
  summary: (kills: number, chain: number, accuracy: number) => string;
  /** "Mísseis na base: 2 · em Ruiva: 1". */
  hits: (base: number, name: string, her: number) => string;
  /** Rótulos do placar; `wave` também na faixa entre ondas e no bônus ("ONDA 2 +100"). */
  hud: { defense: string; baseHits: string; wave: string; left: string; kills: string; chain: string };
};

export const TEXT: Localized<DefesaText> = {
  'pt-BR': {
    name: 'Defesa de Base',
    goal: (name, base, her) =>
      `Gire o canhão e abata os mísseis antes que cheguem à base — ou o ${name}, que também é alvo. A explosão do tiro destrói os mísseis em volta, em cadeia, e cada um da cadeia vale mais. Míssil na base tira ${base} de defesa, nele tira ${her}; sem defesa, acabou.`,
    keys: { aim: 'A D / ← →  girar o canhão', fire: 'espaço  atirar (segure para rajada)' },
    touchHelp:
      '◀ ▶ giram o canhão e ● atira (segure para rajada). Ou toque no céu: o canhão mira ali e atira.',
    noRecord: 'Ainda sem recorde.',
    fell: (wave) => `Defesa caiu na onda ${wave}`,
    summary: (kills, chain, accuracy) =>
      `${kills} ${kills === 1 ? 'míssil abatido' : 'mísseis abatidos'} · melhor cadeia x${chain} · precisão ${accuracy}%`,
    hits: (base, name, her) => `Mísseis na base: ${base} · em ${name}: ${her}`,
    hud: {
      defense: 'DEFESA',
      baseHits: 'ACERTOS BASE',
      wave: 'ONDA',
      left: 'RESTAM',
      kills: 'ABATIDOS',
      chain: 'CADEIA',
    },
  },
  en: {
    name: 'Base Defense',
    goal: (name, base, her) =>
      `Turn the cannon and shoot down the missiles before they reach the base — or ${name}, who is a target too. A shot’s blast takes out nearby missiles in a chain, and each one in the chain is worth more. A missile on the base costs ${base} defense, on him ${her}; with no defense left, it’s over.`,
    keys: { aim: 'A D / ← →  turn the cannon', fire: 'space  fire (hold for a burst)' },
    touchHelp:
      '◀ ▶ turn the cannon and ● fires (hold for a burst). Or tap the sky: the cannon aims there and fires.',
    noRecord: 'No record yet.',
    fell: (wave) => `Defense fell on wave ${wave}`,
    summary: (kills, chain, accuracy) =>
      `${kills} ${kills === 1 ? 'missile downed' : 'missiles downed'} · best chain x${chain} · accuracy ${accuracy}%`,
    hits: (base, name, her) => `Missiles on the base: ${base} · on ${name}: ${her}`,
    hud: {
      defense: 'DEFENSE',
      baseHits: 'BASE HITS',
      wave: 'WAVE',
      left: 'LEFT',
      kills: 'DOWNED',
      chain: 'CHAIN',
    },
  },
  es: {
    name: 'Defensa de la Base',
    goal: (name, base, her) =>
      `Gira el cañón y derriba los misiles antes de que lleguen a la base, o a ${name}, que también es un blanco. La explosión del disparo destruye los misiles cercanos en cadena, y cada uno de la cadena vale más. Un misil en la base quita ${base} de defensa; en él, ${her}. Sin defensa, se acabó.`,
    keys: { aim: 'A D / ← →  girar el cañón', fire: 'espacio  disparar (mantén para ráfaga)' },
    touchHelp:
      '◀ ▶ giran el cañón y ● dispara (mantén para ráfaga). O toca el cielo: el cañón apunta allí y dispara.',
    noRecord: 'Aún sin récord.',
    fell: (wave) => `La defensa cayó en la oleada ${wave}`,
    summary: (kills, chain, accuracy) =>
      `${kills} ${kills === 1 ? 'misil derribado' : 'misiles derribados'} · mejor cadena x${chain} · precisión ${accuracy}%`,
    hits: (base, name, her) => `Misiles en la base: ${base} · en ${name}: ${her}`,
    hud: {
      defense: 'DEFENSA',
      baseHits: 'IMPACTOS BASE',
      wave: 'OLEADA',
      left: 'QUEDAN',
      kills: 'DERRIBADOS',
      chain: 'CADENA',
    },
  },
};
