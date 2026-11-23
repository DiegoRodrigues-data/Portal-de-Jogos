// O Guará pequeno dentro da cena (andando na ponte, no cesto do balão): a arte oficial do
// mascote (`portrait` das props) desenhada pequena no canvas. Enquanto a imagem não carrega
// (ou sem arte, nos testes), um lobinho simples no lugar. Usado também pelo Balão Flutuante.
import type { Expression } from '../core/mascot';
import type { MiniGameProps } from '../types';

export type GuaraSprite = { images: Partial<Record<Expression, HTMLImageElement>> };

/** Carrega as caretas pedidas (sem `portrait`, fica só o desenho simples). */
export function loadGuara(portrait: MiniGameProps['portrait'], poses: Expression[]): GuaraSprite {
  const sprite: GuaraSprite = { images: {} };
  if (!portrait || typeof Image === 'undefined') {
    return sprite;
  }
  for (const pose of poses) {
    const img = new Image();
    img.src = portrait(pose).url;
    sprite.images[pose] = img;
  }
  return sprite;
}

const ready = (img: HTMLImageElement | undefined): img is HTMLImageElement =>
  !!img && img.complete && img.naturalWidth > 0;

/**
 * O Guará com os pés em (x, feet), `h` de altura, virado para `facing` (1 direita, -1 esquerda).
 * `bob` (0..1) balança um pouco o corpo (andar).
 */
export function drawGuara(
  ctx: CanvasRenderingContext2D,
  sprite: GuaraSprite | null,
  pose: Expression,
  x: number,
  feet: number,
  h: number,
  facing = 1,
  bob = 0,
) {
  const img = sprite?.images[pose] ?? sprite?.images.neutral;
  ctx.save();
  ctx.translate(x, feet - Math.abs(Math.sin(bob * Math.PI * 2)) * h * 0.04);
  ctx.scale(facing, 1);
  if (ready(img)) {
    const w = (h * img.naturalWidth) / img.naturalHeight;
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    return;
  }
  // lobinho simples: corpo laranja, pernas pretas compridas, orelhas grandes
  const s = h / 100;
  ctx.fillStyle = '#1d1410';
  for (const lx of [-18, -8, 10, 20]) {
    ctx.fillRect(lx * s, -34 * s, 5 * s, 34 * s);
  }
  ctx.fillStyle = '#e0702a';
  ctx.beginPath();
  ctx.ellipse(0, -44 * s, 30 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(30 * s, -62 * s, 13 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1410';
  ctx.beginPath();
  ctx.moveTo(24 * s, -70 * s);
  ctx.lineTo(22 * s, -92 * s);
  ctx.lineTo(32 * s, -72 * s);
  ctx.moveTo(32 * s, -70 * s);
  ctx.lineTo(38 * s, -92 * s);
  ctx.lineTo(40 * s, -68 * s);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(42 * s, -58 * s, 5 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff4e6';
  ctx.beginPath();
  ctx.ellipse(-30 * s, -50 * s, 8 * s, 5 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
