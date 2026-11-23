// Telas do portal: a área lógica do jogo e a caixa do mascote em cada aparelho. Puro:
// o GameHost usa para montar a tela, e os testes dos motores usam PORTAL_SCREENS para
// garantir que cada jogo funciona no computador, no tablet e no celular.
import type { Box } from './layout';

/** Proporção (largura/altura) da caixa do mascote. */
export const MASCOT_ASPECT = 736 / 1075;
/** Em paisagem, a área do jogo tem pelo menos esta altura (telas menores mostram a área reduzida). */
export const MIN_LANDSCAPE_HEIGHT = 640;
/** Em retrato, pelo menos esta largura. */
export const MIN_PORTRAIT_WIDTH = 480;

export type HostLayout = { width: number; height: number; scale: number; portrait: boolean; mascot: Box };

/** Área lógica do jogo, escala e caixa do mascote para uma tela de `w`×`h` pixels (CSS). */
export function hostLayout(w: number, h: number): HostLayout {
  const portrait = h > w;
  const scale = portrait ? Math.min(1, w / MIN_PORTRAIT_WIDTH) : Math.min(1, h / MIN_LANDSCAPE_HEIGHT);
  const width = Math.round(w / scale);
  const height = Math.round(h / scale);
  const mh = Math.round(portrait ? height * 0.24 : Math.min(525, height * 0.46));
  const mw = Math.round(mh * MASCOT_ASPECT);
  const margin = Math.max(10, Math.round(width * 0.015));
  return { width, height, scale, portrait, mascot: { x: width - mw - margin, y: height - mh, width: mw, height: mh } };
}

type Screen = { name: string; width: number; height: number; her: Box };

const screen = (name: string, w: number, h: number): Screen => {
  const l = hostLayout(w, h);
  return { name, width: l.width, height: l.height, her: l.mascot };
};

/** Telas em paisagem do portal (computador, notebook, tablet, celular deitado). */
export const LANDSCAPE_SCREENS: Screen[] = [screen('desktop', 1920, 1050), screen('notebook', 1366, 768), screen('tablet', 1024, 768), screen('celular', 844, 390)];

/** Telas em retrato (celular e tablet em pé), para os jogos com `orientation: 'any'`. */
export const PORTRAIT_SCREENS: Screen[] = [screen('celular-retrato', 390, 844), screen('tablet-retrato', 768, 1024)];

export const PORTAL_SCREENS: Screen[] = [...LANDSCAPE_SCREENS, ...PORTRAIT_SCREENS];
