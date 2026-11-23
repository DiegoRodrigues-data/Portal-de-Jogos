// Arte final do Guará: imagens geradas (fundo transparente) servidas pelo portal em
// /mascote/<pose>.webp, todas na caixa 137 × 200 (548 × 800 px), com o mascote apoiado no
// chão. Se uma imagem não carregar, o mascote volta ao desenho em SVG (mascot-svg.ts).
import type { Expression } from '../core/mascot';

/** Poses com imagem: as caretas mais o aceno (greet). */
export type Pose = Expression | 'greet';

export const ART_SIZE = { width: 548, height: 800 };

let base: string | null = '/mascote/';

/** Onde estão as imagens (null desliga a arte e usa só o SVG — testes, outros apps). */
export function setMascotArtBase(value: string | null) {
  base = value;
}

export function artUrl(pose: Pose): string | null {
  return base ? `${base}${pose}.webp` : null;
}

export const headUrl = () => (base ? `${base}head.webp` : null);

/** Rosto dentro da imagem (px de 548 × 800), para as cartas da Memória (medido em cada pose). */
export const ART_FACE = { x: 38, y: 90, width: 390, height: 390 };
const ART_FACE_BY_POSE: Partial<Record<Pose, typeof ART_FACE>> = {
  celebrate: { x: 110, y: 180, width: 310, height: 310 },
  yawn: { x: 40, y: 70, width: 400, height: 400 },
  laugh: { x: 20, y: 60, width: 400, height: 400 },
};

const loaded = new Set<string>();

/** Carrega todas as poses de uma vez (evita piscar quando ele muda de careta). */
export function preloadArt(poses: Pose[]) {
  for (const p of poses) {
    const url = artUrl(p);
    if (url && !loaded.has(url) && typeof Image !== 'undefined') {
      loaded.add(url);
      const img = new Image();
      img.src = url;
    }
  }
}

/** Careta como imagem para o canvas (Memória), na arte final; null sem arte. */
export function artPortrait(expression: Expression): { url: string; face: typeof ART_FACE } | null {
  const url = artUrl(expression);
  return url ? { url, face: ART_FACE_BY_POSE[expression] ?? ART_FACE } : null;
}
