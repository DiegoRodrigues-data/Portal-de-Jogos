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
  return {
    width,
    height,
    scale,
    portrait,
    mascot: { x: width - mw - margin, y: height - mh, width: mw, height: mh },
  };
}

type Screen = { name: string; width: number; height: number; her: Box };

const screen = (name: string, w: number, h: number): Screen => {
  const l = hostLayout(w, h);
  return { name, width: l.width, height: l.height, her: l.mascot };
};

/** Telas em paisagem do portal (computador, notebook, tablet, celular deitado). */
export const LANDSCAPE_SCREENS: Screen[] = [
  screen('desktop', 1920, 1050),
  screen('notebook', 1366, 768),
  screen('tablet', 1024, 768),
  screen('celular', 844, 390),
];

/** Telas em retrato (celular e tablet em pé), para os jogos com `orientation: 'any'`. */
export const PORTRAIT_SCREENS: Screen[] = [
  screen('celular-retrato', 390, 844),
  screen('tablet-retrato', 768, 1024),
];

export const PORTAL_SCREENS: Screen[] = [...LANDSCAPE_SCREENS, ...PORTRAIT_SCREENS];

/**
 * Controles do portal por cima do jogo, em px da tela (não encolhem com a escala da área):
 * a barra de cima à direita (pausa, som, tela cheia, sair) e os botões de toque nos cantos
 * de baixo (host/TouchControls desenha com estas medidas).
 */
export const PORTAL_CONTROLS = {
  /** A barra: até 4 botões de 46 px, 8 entre eles, com as margens. */
  bar: { width: 10 + 4 * 46 + 3 * 8 + 8, height: 10 + 46 + 8 },
  /** Distância do botão de toque à borda, espaço entre botões e folga em volta do grupo. */
  edge: 14,
  gap: 12,
  clear: 10,
  /** Lado do botão de toque: esta fração do lado menor da tela, entre `min` e `max`. */
  min: 56,
  max: 76,
  fraction: 0.17,
  /** Cruz direcional: cada braço é `dpad` × o botão comum (pelo menos `dpadMin`), `dpadGap` entre eles. */
  dpad: 0.7,
  dpadMin: 44,
  dpadGap: 4,
};

/** Lado de um botão de toque numa tela de `w`×`h` px (CSS), como o GameHost desenha. */
export function touchButtonSize(w: number, h: number): number {
  const c = PORTAL_CONTROLS;
  return Math.max(c.min, Math.min(c.max, Math.min(w, h) * c.fraction));
}

/** Lado de cada braço da cruz direcional, para botões comuns de lado `size`. */
export function dpadButtonSize(size: number): number {
  return Math.max(PORTAL_CONTROLS.dpadMin, Math.round(size * PORTAL_CONTROLS.dpad));
}

export type Arrow = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

/** Seta da cruz direcional sob o dedo, a (dx, dy) do centro dela; null no miolo (raio `dead`). */
export function dpadArrow(dx: number, dy: number, dead: number): Arrow | null {
  if (Math.hypot(dx, dy) < dead) {
    return null;
  }
  return Math.abs(dx) > Math.abs(dy)
    ? dx < 0
      ? 'ArrowLeft'
      : 'ArrowRight'
    : dy < 0
      ? 'ArrowUp'
      : 'ArrowDown';
}

/** O que há em cada canto de baixo: quantos botões (dois por fileira) ou a cruz direcional. */
export type TouchCorner = number | 'dpad';

export type TouchZoneOptions = {
  /** Padrão: dois botões lado a lado em cada canto. */
  left?: TouchCorner;
  right?: TouchCorner;
  /** Lado do botão em px da tela. Padrão: o máximo, para valer em qualquer tela. */
  size?: number;
  /** Folga em volta de cada grupo, em px da tela. Padrão: `PORTAL_CONTROLS.clear`. */
  clear?: number;
  /** As caixas saem em pixels da arena que começa neste ponto da área do jogo. */
  at?: { x: number; y: number };
};

export type TouchZones = {
  /** A barra do portal (em cima à direita). */
  bar: Box;
  /** Os grupos de botões de toque nos cantos de baixo (null: canto sem botões). */
  left: Box | null;
  right: Box | null;
  /** Altura da faixa de baixo que os botões ocupam, em pixels do jogo (0 sem botões). */
  strip: number;
};

/** Largura e altura, em px da tela, de um grupo de botões de toque (sem a folga). */
function groupSize(corner: TouchCorner, size: number): [number, number] {
  const c = PORTAL_CONTROLS;
  if (corner === 'dpad') {
    const side = 3 * dpadButtonSize(size) + 2 * c.dpadGap;
    return [side, side];
  }
  const cols = Math.min(corner, 2);
  const rows = Math.ceil(corner / 2);
  return [cols * size + (cols - 1) * c.gap, rows * size + (rows - 1) * c.gap];
}

/**
 * Áreas que os controles do portal cobrem, em pixels do jogo: a área de `width`×`height`
 * é mostrada com a escala `scale` e os controles não encolhem com ela (no celular cobrem
 * mais do jogo). Os jogos tiram dali o que não pode ficar embaixo de um botão.
 */
export function touchZones(
  width: number,
  height: number,
  scale: number,
  opts: TouchZoneOptions = {},
): TouchZones {
  const c = PORTAL_CONTROLS;
  const k = 1 / (scale || 1);
  const size = opts.size ?? c.max;
  const clear = opts.clear ?? c.clear;
  const ox = opts.at?.x ?? 0;
  const oy = opts.at?.y ?? 0;
  const corner = (what: TouchCorner, side: 'left' | 'right'): Box | null => {
    if (what !== 'dpad' && what <= 0) {
      return null;
    }
    const [gw, gh] = groupSize(what, size);
    const w = (c.edge + gw + clear) * k;
    const h = (c.edge + gh + clear) * k;
    return { x: (side === 'left' ? 0 : width - w) - ox, y: height - h - oy, width: w, height: h };
  };
  const left = corner(opts.left ?? 2, 'left');
  const right = corner(opts.right ?? 2, 'right');
  return {
    bar: { x: width - c.bar.width * k - ox, y: 0 - oy, width: c.bar.width * k, height: c.bar.height * k },
    left,
    right,
    strip: Math.max(left?.height ?? 0, right?.height ?? 0),
  };
}
