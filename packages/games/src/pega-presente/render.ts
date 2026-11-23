// Desenho do Pega-Presente: os itens em arco, a marca de onde cada um vai cair e a cesta
// na base, sobre o véu translúcido.
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
  HUD_FONT,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, Item, ItemKind, multiplier, RULES } from './engine';
import type { PegaPresenteText } from './text';

const COLOR: Record<ItemKind, string> = {
  gift: '#ff7eb6',
  star: '#ffe27a',
  heart: '#ff5a7e',
  bomb: '#ff5a4e',
};
const RIBBON = '#fff3b0';
const BOMB_BODY = '#20233a';
const FLOOR = 'rgba(125, 249, 255, 0.28)';
const R = RULES.itemRadius;

function drawGift(ctx: CanvasRenderingContext2D) {
  const s = R * 0.8;
  ctx.beginPath();
  ctx.rect(-s, -s, s * 2, s * 2);
  ctx.fillStyle = 'rgba(255, 126, 182, 0.8)';
  ctx.fill();
  outlined(ctx, COLOR.gift, 3);
  // fita e laço
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(0, s);
  ctx.moveTo(-s, 0);
  ctx.lineTo(s, 0);
  ctx.strokeStyle = RIBBON;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(-8, -s - 7);
  ctx.moveTo(0, -s);
  ctx.lineTo(8, -s - 7);
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawStarItem(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 === 0 ? R : R * 0.45;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 226, 122, 0.9)';
  ctx.fill();
  outlined(ctx, COLOR.star, 2.5);
}

function drawHeart(ctx: CanvasRenderingContext2D) {
  const s = R * 0.95;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.7, -s * 1.05, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.7, -s * 1.05, s * 1.4, -s * 0.1, 0, s * 0.85);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 90, 126, 0.9)';
  ctx.fill();
  outlined(ctx, '#ffb3c4', 2.5);
}

function drawBomb(ctx: CanvasRenderingContext2D, time: number) {
  const b = R * 0.85;
  ctx.beginPath();
  ctx.arc(0, 2, b, 0, Math.PI * 2);
  ctx.fillStyle = BOMB_BODY;
  ctx.fill();
  outlined(ctx, COLOR.bomb, 3);
  // pavio aceso: o que distingue a bomba de relance
  ctx.beginPath();
  ctx.moveTo(b * 0.45, -b * 0.6);
  ctx.quadraticCurveTo(b * 0.8, -b * 1.2, b * 1.25, -b * 1.05);
  outlined(ctx, '#d8c9a8', 2);
  if (Math.floor(time * 16) % 2 === 0) {
    ctx.beginPath();
    ctx.arc(b * 1.25, -b * 1.05, 4, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.flame;
    ctx.fill();
  }
}

function drawItem(ctx: CanvasRenderingContext2D, it: Item, time: number) {
  ctx.save();
  ctx.translate(it.x, it.y);
  if (it.kind === 'heart') {
    const pulse = 1 + 0.08 * Math.sin(time * 8);
    ctx.scale(pulse, pulse);
    drawHeart(ctx);
  } else {
    const a = (time - it.born) * it.spin;
    // a bomba gira pouco: o pavio continua para cima
    ctx.rotate(it.kind === 'bomb' ? Math.sin(a) * 0.3 : a);
    if (it.kind === 'gift') {
      drawGift(ctx);
    } else if (it.kind === 'star') {
      drawStarItem(ctx);
    } else {
      drawBomb(ctx, time);
    }
  }
  ctx.restore();
}

/** Marca no chão de onde o item vai cair; fica mais forte conforme ele chega. */
function drawLanding(ctx: CanvasRenderingContext2D, g: Game, it: Item) {
  if (it.passed) {
    return;
  }
  const left = Math.max(0, it.landAt - g.time);
  ctx.globalAlpha = Math.max(0.2, Math.min(0.85, 1 - left / 1.8));
  ctx.beginPath();
  ctx.moveTo(it.tx - 15, g.floorY);
  ctx.lineTo(it.tx + 15, g.floorY);
  outlined(ctx, COLOR[it.kind], 3);
  ctx.globalAlpha = 1;
}

function drawBasket(ctx: CanvasRenderingContext2D, g: Game) {
  const x = g.basketX;
  const half = RULES.basketHalf;
  const top = g.catchY;
  const d = RULES.basketDepth;
  drawPlayerHalo(ctx, x, top + d / 2, half * (g.flash > 0 ? 2.1 : 1.7));
  ctx.save();
  ctx.translate(x, top + d);
  // inclina um pouco na direção do movimento
  ctx.rotate((g.basketV / RULES.basketSpeed) * 0.07);
  ctx.translate(-x, -(top + d));
  ctx.beginPath();
  ctx.moveTo(x - half, top);
  ctx.lineTo(x + half, top);
  ctx.lineTo(x + half * 0.72, top + d);
  ctx.lineTo(x - half * 0.72, top + d);
  ctx.closePath();
  ctx.restore();
  const hurt = g.hurt > 0 && Math.floor(g.hurt * 12) % 2 === 0;
  playerStroke(ctx, 2.5, PLAYER.fill, hurt ? COLOR.bomb : PLAYER.stroke);
  // boca clara: é a linha que pega
  ctx.beginPath();
  ctx.moveTo(x - half * 0.86, top + 5);
  ctx.lineTo(x + half * 0.86, top + 5);
  ctx.strokeStyle = PLAYER.core;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    best: number;
    width: number;
    height: number;
    layout: ArenaLayout;
    t: PegaPresenteText;
    common: CommonText;
    herX: number;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  // o chão, só no vão livre
  ctx.beginPath();
  ctx.moveTo(g.itemMin - R, g.floorY);
  ctx.lineTo(g.itemMax + R, g.floorY);
  ctx.strokeStyle = FLOOR;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const it of g.items) {
    drawLanding(ctx, g, it);
  }
  drawBasket(ctx, g);
  for (const it of g.items) {
    drawItem(ctx, it, g.time);
  }
  drawSparks(ctx, g.sparks, (s) => COLOR[(s as (typeof g.sparks)[number]).kind]);
  for (const p of g.pops) {
    ctx.globalAlpha = Math.max(0, p.ttl / RULES.popLife);
    text(ctx, `+${p.value}`, p.x, p.y, COLORS.hud, HUD_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing') {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  const mult = multiplier(g.combo);
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`, g.lives === 1 ? COLOR.heart : COLORS.hud],
    [`${common.hud.level}  ${g.level}`],
    [`${t.hud.combo}  ${g.combo}${mult > 1 ? `  ×${mult}` : ''}`, mult > 1 ? PLAYER.stroke : COLORS.hud],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
}
