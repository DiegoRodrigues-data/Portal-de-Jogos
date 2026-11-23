// Tela e entrada no navegador: toque ou mouse, resolução do canvas e ponto do ponteiro
// em coordenadas do jogo (o GameHost pode reduzir a área com `transform: scale`).

/** Aparelho de toque (celular, tablet): troca as dicas de teclado pelos botões na tela. */
export function isTouch(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

let ratio: number | null = null;

/** Pixels do canvas por pixel do jogo: a densidade da tela vezes a escala do GameHost, no máximo 2. */
export function renderRatio(): number {
  if (ratio !== null) {
    return ratio;
  }
  return typeof window === 'undefined' ? 1 : Math.min(2, window.devicePixelRatio || 1);
}

/** O GameHost define a razão ao montar o jogo (null volta ao padrão). */
export function setRenderRatio(value: number | null) {
  ratio = value;
}

/**
 * Ponto do ponteiro em coordenadas do jogo (0..width, 0..height), qualquer que seja a
 * escala com que a área aparece. Use no lugar de `e.clientX`/`e.clientY`.
 */
export function localPoint(
  e: { clientX: number; clientY: number; currentTarget: Element },
  width: number,
  height: number,
): { x: number; y: number } {
  const r = e.currentTarget.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * width) / (r.width || 1),
    y: ((e.clientY - r.top) * height) / (r.height || 1),
  };
}
