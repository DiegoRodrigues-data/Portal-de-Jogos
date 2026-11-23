// Desenho da Memória: véu translúcido e as cartas no lado livre, viradas com uma
// animação de largura. A frente é o rosto da personagem atual, recortado do sprite.
import { BANNER_FONT, COLORS, drawBackdrop, drawHudAt, PLAYER, Star, text } from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import { formatTime } from '../shared/random';
import type { CommonText } from '../shared/text';
import { Card, cardBox, Game } from './engine';
import type { MemoriaText } from './text';

export type Face = { image: HTMLImageElement; crop: Box };

const CARD_BACK = '#14204a';
const CARD_FRONT = '#f3efe6';
const EDGE = 'rgba(232, 246, 255, 0.45)';
const MATCHED = '#6ee7a8';

function drawCard(
  ctx: CanvasRenderingContext2D,
  c: Card,
  b: Box,
  face: Face | undefined,
  selected: boolean,
  ox: number,
) {
  // a largura vai a zero no meio da virada; passa para a frente na metade
  const front = c.flip >= 0.5;
  const squeeze = Math.max(0.04, Math.abs(c.flip - 0.5) * 2);
  const w = b.width * squeeze;
  const x = ox + b.x + (b.width - w) / 2;
  const r = Math.min(10, w / 2);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, b.y, w, b.height, r);
  ctx.fillStyle = front ? CARD_FRONT : CARD_BACK;
  ctx.fill();
  ctx.clip();
  if (front && face?.image.complete && face.image.naturalWidth > 0) {
    const side = Math.min(w, b.height);
    const dh = Math.min(b.height, b.width);
    ctx.drawImage(
      face.image,
      face.crop.x,
      face.crop.y,
      face.crop.width,
      face.crop.height,
      x + (w - side) / 2,
      b.y + (b.height - dh) / 2,
      side,
      dh,
    );
  } else if (!front) {
    ctx.fillStyle = 'rgba(125, 249, 255, 0.5)';
    ctx.font = `700 ${Math.round(b.height * 0.42)}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x + w / 2, b.y + b.height / 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x, b.y, w, b.height, r);
  ctx.lineWidth = selected ? 4 : c.state === 'matched' ? 3 : 1.5;
  ctx.strokeStyle = selected ? PLAYER.stroke : c.state === 'matched' ? MATCHED : EDGE;
  ctx.stroke();
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    best: number | null;
    width: number;
    height: number;
    layout: ArenaLayout;
    faces: Map<number, Face>;
    t: MemoriaText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  if (g.phase !== 'start') {
    g.cards.forEach((c, i) => {
      drawCard(
        ctx,
        c,
        cardBox(g, i),
        o.faces.get(c.face),
        g.phase === 'playing' && i === g.cursor,
        layout.arena.x,
      );
    });
  }
  if (g.nextLevel > 0) {
    text(
      ctx,
      t.next,
      layout.arena.x + layout.free.x + layout.free.width / 2,
      height * 0.46,
      MATCHED,
      BANNER_FONT,
      'center',
    );
  }
  const pairs = g.cards.filter((c) => c.state === 'matched').length / 2;
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.time}  ${formatTime(g.time)}`],
    [`${t.hud.pairs}  ${pairs}/${g.cards.length / 2}`],
    [`${t.hud.moves}  ${g.moves}`],
    [`${common.hud.level}  ${g.level}`],
    ...(o.best !== null
      ? ([[`${common.hud.best}  ${formatTime(o.best)}`, COLORS.dim]] as [string, string][])
      : []),
  ]);
}
