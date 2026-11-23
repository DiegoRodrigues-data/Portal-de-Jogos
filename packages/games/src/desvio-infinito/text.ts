// Textos do Desvio Infinito nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type DesvioText = {
  name: string;
  /** Objetivo no painel de início: `bonus` = metros extras de uma faixa dourada. */
  goal: (bonus: number) => string;
  noRecord: string;
  /** Motivo do fim. */
  crash: string;
  /** "nível 3 · 2 bônus". */
  summary: (level: number, bonuses: number) => string;
  /** "Últimas: 120 m · 98 m" (distâncias recentes; o comum diz "Últimos"). */
  recent: (values: string) => string;
  /** Aviso ao subir de nível e faixa do começo da partida. */
  faster: string;
  banner: string;
  hud: { distance: string; max: string; bonus: string };
  /** Fase "jogando" no placar (as outras vêm de COMMON.phase). */
  running: string;
};

export const TEXT: Localized<DesvioText> = {
  'pt-BR': {
    name: 'Desvio Infinito',
    goal: (bonus) =>
      `Desça pelo corredor desviando dos blocos, que vêm cada vez mais rápido. Sempre há uma passagem. As faixas douradas valem ${bonus} m extras. Encostou num bloco, acabou.`,
    noRecord: 'Ainda sem recorde.',
    crash: 'Bateu num bloco',
    summary: (level, bonuses) => `nível ${level} · ${bonuses} bônus`,
    recent: (v) => `Últimas: ${v}`,
    faster: 'VELOCIDADE +',
    banner: 'DESVIE!',
    hud: { distance: 'DISTÂNCIA', max: 'MÁX', bonus: 'BÔNUS' },
    running: 'CORRENDO',
  },
  en: {
    name: 'Endless Dodge',
    goal: (bonus) =>
      `Fly down the corridor dodging the blocks, which come faster and faster. There’s always a way through. The golden strips are worth ${bonus} m extra. Touch a block and it’s over.`,
    noRecord: 'No record yet.',
    crash: 'Hit a block',
    summary: (level, bonuses) => `level ${level} · ${bonuses} ${bonuses === 1 ? 'bonus' : 'bonuses'}`,
    recent: (v) => `Recent: ${v}`,
    faster: 'SPEED +',
    banner: 'DODGE!',
    hud: { distance: 'DISTANCE', max: 'MAX', bonus: 'BONUS' },
    running: 'RUNNING',
  },
  es: {
    name: 'Esquive Infinito',
    goal: (bonus) =>
      `Baja por el corredor esquivando los bloques, que vienen cada vez más rápido. Siempre hay un paso. Las franjas doradas valen ${bonus} m extra. Si tocas un bloque, se acabó.`,
    noRecord: 'Aún sin récord.',
    crash: 'Chocaste con un bloque',
    summary: (level, bonuses) => `nivel ${level} · ${bonuses} ${bonuses === 1 ? 'bono' : 'bonos'}`,
    recent: (v) => `Últimas: ${v}`,
    faster: 'VELOCIDAD +',
    banner: '¡ESQUIVA!',
    hud: { distance: 'DISTANCIA', max: 'MÁX', bonus: 'BONOS' },
    running: 'CORRIENDO',
  },
};
