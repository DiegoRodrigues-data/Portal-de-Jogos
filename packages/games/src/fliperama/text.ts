// Textos do Fliperama nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type FliperamaText = {
  name: string;
  /** `touch`: fala do botão ⬇ no lugar da tecla espaço. */
  goal: (name: string, balls: number, touch: boolean) => string;
  keys: { flippers: string; launch: string };
  noRecord: string;
  reached: (level: number) => string;
  /** "12 alvos · 40 bumpers · 9 batidas em Fulana". */
  stats: (targets: number, bumps: number, hits: number, name: string) => string;
  /** Placar e avisos desenhados no canvas (maiúsculas). */
  hud: { balls: string; targets: string; launch: string; launchTouch: string; bonus: string };
};

export const TEXT: Localized<FliperamaText> = {
  'pt-BR': {
    name: 'Fliperama',
    goal: (name, balls, touch) =>
      `${touch ? 'Segure o botão ⬇' : 'Segure espaço'} para puxar a mola e solte para lançar a bola. Use os flippers para a bola não cair: na ponta eles chutam mais forte. Derrube todos os alvos para passar de nível. ${name} é o rebatedor gigante: bater nele vale pontos. Você tem ${balls} bolas.`,
    keys: { flippers: 'A D / ← →  flipper esq. e dir.', launch: 'espaço  segure e solte: lançar' },
    noRecord: 'Ainda sem recorde.',
    reached: (level) => `Chegou ao nível ${level}`,
    stats: (targets, bumps, hits, name) =>
      `${targets} ${targets === 1 ? 'alvo' : 'alvos'} · ${bumps} ${bumps === 1 ? 'bumper' : 'bumpers'} · ${hits} ${hits === 1 ? 'batida' : 'batidas'} em ${name}`,
    hud: {
      balls: 'BOLAS',
      targets: 'ALVOS',
      launch: 'SEGURE ESPAÇO E SOLTE',
      launchTouch: 'SEGURE ⬇ E SOLTE',
      bonus: 'MESA LIMPA',
    },
  },
  en: {
    name: 'Pinball',
    goal: (name, balls, touch) =>
      `${touch ? 'Hold the ⬇ button' : 'Hold space'} to pull the plunger and let go to launch the ball. Use the flippers to keep the ball in play: their tips kick hardest. Knock down every target to clear a level. ${name} is the giant bumper: hitting him scores points. You have ${balls} balls.`,
    keys: { flippers: 'A D / ← →  left and right flipper', launch: 'space  hold and release: launch' },
    noRecord: 'No record yet.',
    reached: (level) => `Reached level ${level}`,
    stats: (targets, bumps, hits, name) =>
      `${targets} ${targets === 1 ? 'target' : 'targets'} · ${bumps} ${bumps === 1 ? 'bumper' : 'bumpers'} · ${hits} ${hits === 1 ? 'hit' : 'hits'} on ${name}`,
    hud: {
      balls: 'BALLS',
      targets: 'TARGETS',
      launch: 'HOLD SPACE AND RELEASE',
      launchTouch: 'HOLD ⬇ AND RELEASE',
      bonus: 'TABLE CLEAR',
    },
  },
  es: {
    name: 'Pinball',
    goal: (name, balls, touch) =>
      `${touch ? 'Mantén el botón ⬇' : 'Mantén espacio'} para tirar del lanzador y suelta para lanzar la bola. Usa los flippers para que la bola no caiga: en la punta golpean más fuerte. Derriba todos los blancos para pasar de nivel. ${name} es el rebotador gigante: golpearla da puntos. Tienes ${balls} bolas.`,
    keys: { flippers: 'A D / ← →  flipper izq. y der.', launch: 'espacio  mantén y suelta: lanzar' },
    noRecord: 'Todavía sin récord.',
    reached: (level) => `Llegaste al nivel ${level}`,
    stats: (targets, bumps, hits, name) =>
      `${targets} ${targets === 1 ? 'blanco' : 'blancos'} · ${bumps} ${bumps === 1 ? 'bumper' : 'bumpers'} · ${hits} ${hits === 1 ? 'golpe' : 'golpes'} en ${name}`,
    hud: {
      balls: 'BOLAS',
      targets: 'BLANCOS',
      launch: 'MANTÉN ESPACIO Y SUELTA',
      launchTouch: 'MANTÉN ⬇ Y SUELTA',
      bonus: 'MESA LIMPIA',
    },
  },
};
