// Desenho da Torre de Cupinzeiro: chão de terra vermelha do Cerrado com capim, a torre de
// barro (cada andar com os furinhos dos cupins), o bloco pendurado no cipó com a sombra de
// onde vai cair, os pedaços que se soltam e o placar.
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  HUD_FONT,
  outlined,
  PLAYER,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, RULES, screenY, topFloor } from './engine';
import type { TorreText } from './text';

/** Tons do barro (o alicerce é o mais escuro). */
const CLAY = ['#8a4b2a', '#b5653a', '#c47a48', '#a85a33', '#cf8a55'];
const CLAY_EDGE = '#5e2f17';
const EARTH = '#7a3b22';
const EARTH_TOP = '#a4512c';
const GRASS = '#9fbf4a';
const VINE = '#5f9e3a';
const LEAF = '#7cc24a';
const HEART = '#ff5a7e';
const PERFECT = '#ffe27a';
const BH = RULES.blockHeight;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/** Um bloco de barro centrado em (0, 0): corpo, brilho de cima e os furinhos (fixos pela `seed`). */
function drawClay(ctx: CanvasRenderingContext2D, width: number, tint: number, seed: number) {
  roundRect(ctx, -width / 2, -BH / 2, width, BH, 9);
  ctx.fillStyle = CLAY[tint % CLAY.length];
  ctx.fill();
  ctx.strokeStyle = CLAY_EDGE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // brilho de cima
  ctx.beginPath();
  ctx.moveTo(-width / 2 + 8, -BH / 2 + 5);
  ctx.lineTo(width / 2 - 8, -BH / 2 + 5);
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // furinhos dos cupins
  ctx.fillStyle = 'rgba(60, 25, 10, 0.55)';
  const holes = Math.max(1, Math.floor(width / 40));
  for (let i = 0; i < holes; i++) {
    const r = ((seed * 9301 + i * 49297) % 233280) / 233280;
    const x = -width / 2 + ((i + 0.5) / holes) * width + (r - 0.5) * 12;
    const y = (r - 0.5) * BH * 0.4 + 3;
    ctx.beginPath();
    ctx.ellipse(x, y, 3.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Chão do Cerrado: terra vermelha com tufos de capim (desce com a câmera). */
function drawGround(ctx: CanvasRenderingContext2D, g: Game) {
  const y = g.groundY + g.cam;
  if (y > g.height + 10) {
    return;
  }
  ctx.fillStyle = EARTH;
  ctx.fillRect(0, y, g.width, g.height - y + 2);
  ctx.fillStyle = EARTH_TOP;
  ctx.fillRect(0, y, g.width, 5);
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 2;
  for (let x = 14; x < g.width; x += 46) {
    const j = (x * 37) % 13;
    ctx.beginPath();
    ctx.moveTo(x + j - 6, y);
    ctx.lineTo(x + j - 9, y - 10);
    ctx.moveTo(x + j, y);
    ctx.lineTo(x + j, y - 14);
    ctx.moveTo(x + j + 6, y);
    ctx.lineTo(x + j + 10, y - 9);
    ctx.stroke();
  }
}

function drawTower(ctx: CanvasRenderingContext2D, g: Game) {
  for (let i = 0; i < g.floors.length; i++) {
    const f = g.floors[i];
    const y = screenY(g, i * BH) - BH / 2;
    if (y < -BH || y > g.height + BH) {
      continue;
    }
    ctx.save();
    ctx.translate(f.x, y);
    drawClay(ctx, f.width, f.tint, i + 1);
    ctx.restore();
  }
  // brilho no topo logo depois de um perfeito
  if (g.flash > 0) {
    const f = topFloor(g);
    ctx.globalAlpha = g.flash / RULES.flashTime;
    roundRect(ctx, f.x - f.width / 2 - 4, screenY(g, g.floors.length * BH) - 4, f.width + 8, BH + 8, 11);
    outlined(ctx, PERFECT, 3);
    ctx.globalAlpha = 1;
  }
}

/** O cipó que desce do alto até o bloco, com folhinhas. */
function drawVine(ctx: CanvasRenderingContext2D, x: number, y: number, sway: number) {
  ctx.beginPath();
  ctx.moveTo(x - sway * 30, 0);
  ctx.quadraticCurveTo(x - sway * 12, y * 0.5, x, y);
  outlined(ctx, VINE, 3);
  for (let k = 1; k <= 3; k++) {
    const t = k / 4;
    const lx = x - sway * 30 * (1 - t) * (1 - t) - sway * 12 * 2 * t * (1 - t);
    const ly = y * t;
    ctx.beginPath();
    ctx.ellipse(lx + (k % 2 ? 6 : -6), ly, 6, 3, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
    ctx.fillStyle = LEAF;
    ctx.fill();
  }
}

function drawBlock(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.block;
  if (b.state === 'wait') {
    return;
  }
  const yTop = screenY(g, b.h + BH);
  const cy = yTop + BH / 2;
  // sombra de onde vai cair: ajuda quem ainda está aprendendo a mirar
  const towerY = screenY(g, g.floors.length * BH);
  ctx.fillStyle = 'rgba(255, 226, 122, 0.12)';
  ctx.fillRect(b.x - b.width / 2, cy + BH / 2, b.width, Math.max(0, towerY - cy - BH / 2));
  // balanço: o cipó inclina e o bloco gira um pouco conforme anda
  const sway = b.state === 'swing' ? Math.cos(b.phase) * (b.amp > 0 ? 1 : 0) : 0;
  if (b.state === 'swing') {
    drawVine(ctx, b.x, yTop, sway);
  }
  drawPlayerHalo(ctx, b.x, cy, b.width * 0.75);
  ctx.save();
  ctx.translate(b.x, cy);
  ctx.rotate(sway * 0.06);
  drawClay(ctx, b.width, b.tint, g.floors.length + 1);
  roundRect(ctx, -b.width / 2, -BH / 2, b.width, BH, 9);
  ctx.strokeStyle = PLAYER.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawChunks(ctx: CanvasRenderingContext2D, g: Game) {
  for (const c of g.chunks) {
    ctx.globalAlpha = Math.min(1, c.ttl / 0.5);
    ctx.save();
    ctx.translate(c.x, screenY(g, c.h) - BH / 2);
    ctx.rotate(c.angle);
    drawClay(ctx, c.width, c.tint, 7);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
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
    t: TorreText;
    common: CommonText;
    herX: number;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawGround(ctx, g);
  drawTower(ctx, g);
  drawChunks(ctx, g);
  drawBlock(ctx, g);
  for (const p of g.pops) {
    ctx.globalAlpha = Math.max(0, p.ttl / RULES.popLife);
    text(
      ctx,
      p.label === 'perfect' ? t.hud.perfect : t.hud.regrow,
      p.x,
      screenY(g, p.h) - 20,
      p.label === 'perfect' ? PERFECT : PLAYER.stroke,
      HUD_FONT,
      'center',
    );
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing') {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  const hurt = g.hurt > 0 && Math.floor(g.hurt * 10) % 2 === 0;
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${t.hud.height}  ${g.score}`],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`, hurt || g.lives === 1 ? HEART : COLORS.hud],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
}
