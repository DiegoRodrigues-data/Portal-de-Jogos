// Desenho do Balão Flutuante: chapadas ao longe, o chão de terra vermelha com capim, os
// galhos tortos que descem do alto e as árvores do Cerrado (copa de ipê) que sobem do chão,
// as sementes de pequi, e o balão de festa com o Guará no cesto.
import type { Expression } from '../core/mascot';
import { drawGuara, type GuaraSprite } from '../ponte-do-guara/guara';
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HUD_FONT,
  outlined,
  PLAYER,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, meters, Obstacle, RULES } from './engine';
import type { BalaoText } from './text';

const STRIPES = ['#e03131', '#ffd43b', '#2f9e44', '#1c7ed6', '#f06595', '#ff922b'];
const BARK = '#5b3a22';
const LEAVES = ['#3f8f3a', '#4fa83f', '#2f7a33'];
const IPE = '#ffd23f';
const EARTH = '#7a3b22';
const EARTH_TOP = '#a4512c';
const GRASS = '#9fbf4a';
const HILLS = 'rgba(40, 60, 70, 0.55)';
const PEQUI = '#c7d93a';
const HEART = '#ff5a7e';
const R = RULES.radius;

function drawHills(ctx: CanvasRenderingContext2D, g: Game) {
  const off = (g.traveled * 0.15) % 420;
  ctx.fillStyle = HILLS;
  ctx.beginPath();
  ctx.moveTo(0, g.groundY);
  for (let x = -off; x < g.width + 420; x += 420) {
    // chapada: subida, topo reto, descida
    ctx.lineTo(x + 60, g.groundY - 90);
    ctx.lineTo(x + 200, g.groundY - 96);
    ctx.lineTo(x + 260, g.groundY - 40);
    ctx.lineTo(x + 420, g.groundY - 30);
  }
  ctx.lineTo(g.width + 420, g.groundY);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.fillStyle = EARTH;
  ctx.fillRect(0, g.groundY, g.width, g.height - g.groundY);
  ctx.fillStyle = EARTH_TOP;
  ctx.fillRect(0, g.groundY, g.width, 5);
  const off = g.traveled % 46;
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 2;
  for (let x = -off; x < g.width + 46; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x - 6, g.groundY);
    ctx.lineTo(x - 9, g.groundY - 10);
    ctx.moveTo(x, g.groundY);
    ctx.lineTo(x, g.groundY - 14);
    ctx.moveTo(x + 6, g.groundY);
    ctx.lineTo(x + 10, g.groundY - 9);
    ctx.stroke();
  }
}

/** Tronco ou galho torto de (cx, y0) a (cx, y1), dentro da largura `w`. */
function twisted(ctx: CanvasRenderingContext2D, cx: number, y0: number, y1: number, w: number, look: number) {
  const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 40));
  ctx.beginPath();
  ctx.moveTo(cx, y0);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const wob = i === n ? 0 : Math.sin(look * 13 + i * 2.1) * w * 0.18;
    ctx.lineTo(cx + wob, y0 + (y1 - y0) * t);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = w * 0.62 + 4;
  ctx.stroke();
  ctx.strokeStyle = BARK;
  ctx.lineWidth = w * 0.62;
  ctx.stroke();
}

function leafBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawObstacle(ctx: CanvasRenderingContext2D, g: Game, o: Obstacle) {
  const cx = o.x + o.width / 2;
  const W = o.width;
  const tw = RULES.trunkWidth;
  const ch = RULES.crownHeight;
  if (o.gapTop - RULES.ceiling > 12) {
    const leaf = Math.min(ch, o.gapTop);
    // galho que desce do alto, com o cacho de folhas na ponta
    twisted(ctx, cx, -10, o.gapTop - leaf / 2, tw, o.look);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + o.look * 3;
      leafBall(
        ctx,
        cx + Math.cos(a) * W * 0.25,
        o.gapTop - leaf / 2 + Math.sin(a) * leaf * 0.22,
        leaf * 0.32,
        LEAVES[k % 3],
      );
    }
  }
  if (g.groundY - o.gapBottom > 12) {
    const crown = Math.min(ch, g.height - o.gapBottom);
    // árvore torta do Cerrado: tronco até o chão, copa larga de ipê em cima
    twisted(ctx, cx, g.groundY + 4, o.gapBottom + crown / 2, tw, o.look + 0.5);
    for (let k = 0; k < 5; k++) {
      const t = k / 4;
      leafBall(
        ctx,
        o.x + W * (0.18 + 0.64 * t),
        o.gapBottom + crown * (0.55 - 0.15 * Math.sin(t * Math.PI)),
        crown * 0.36,
        LEAVES[k % 3],
      );
    }
    ctx.fillStyle = IPE;
    for (let k = 0; k < 7; k++) {
      const fx = o.x + W * (0.12 + 0.76 * ((k * 0.37 + o.look) % 1));
      const fy = o.gapBottom + crown * (0.3 + 0.4 * ((k * 0.61 + o.look) % 1));
      ctx.beginPath();
      ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSeed(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const r = RULES.seedRadius;
  const bob = Math.sin(time * 4 + x * 0.05) * 3;
  drawPlayerHalo(ctx, x, y + bob, r * 2.2);
  ctx.beginPath();
  ctx.ellipse(x, y + bob, r, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = PEQUI;
  ctx.fill();
  outlined(ctx, '#6d8a1f', 2);
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y + bob - r * 0.35, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 230, 0.8)';
  ctx.fill();
}

function drawBalloon(ctx: CanvasRenderingContext2D, g: Game, sprite: GuaraSprite | null, pose: Expression) {
  const x = g.balloonX;
  const y = g.y;
  if (g.hurt > 0 && Math.floor(g.hurt * 10) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  const basketTop = y + R + RULES.basketDrop - 24;
  const bw = RULES.basketHalf;
  drawPlayerHalo(ctx, x, y + 10, R * 2.1);
  // cordas
  ctx.beginPath();
  ctx.moveTo(x - R * 0.7, y + R * 0.7);
  ctx.lineTo(x - bw, basketTop);
  ctx.moveTo(x + R * 0.7, y + R * 0.7);
  ctx.lineTo(x + bw, basketTop);
  outlined(ctx, '#e8d9b0', 1.5);
  // fogo quando aquece
  if (g.heating && g.phase === 'playing') {
    const f = 10 + Math.sin(g.time * 40) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 5, basketTop - 4);
    ctx.quadraticCurveTo(x, basketTop - 4 - f * 1.8, x + 5, basketTop - 4);
    ctx.fillStyle = COLORS.flame;
    ctx.fill();
  }
  // o Guará no cesto (o cesto cobre as pernas)
  drawGuara(ctx, sprite, pose, x, basketTop + 16, 44, 1, 0);
  // cesto de palha
  ctx.beginPath();
  ctx.moveTo(x - bw, basketTop);
  ctx.lineTo(x + bw, basketTop);
  ctx.lineTo(x + bw * 0.8, basketTop + 24);
  ctx.lineTo(x - bw * 0.8, basketTop + 24);
  ctx.closePath();
  ctx.fillStyle = '#b07a3c';
  ctx.fill();
  outlined(ctx, '#6b4423', 2);
  // envelope em gomos de festa: o corpo, depois as listras por cima
  const n = STRIPES.length;
  ctx.beginPath();
  ctx.moveTo(x, y + R * 1.05);
  ctx.bezierCurveTo(x - R * 1.45, y + R * 0.2, x - R * 1.1, y - R * 1.15, x, y - R);
  ctx.bezierCurveTo(x + R * 1.1, y - R * 1.15, x + R * 1.45, y + R * 0.2, x, y + R * 1.05);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = STRIPES[i];
    ctx.fillRect(x - R * 1.3 + (i * 2.6 * R) / n, y - R * 1.3, (2.6 * R) / n + 1, R * 2.5);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x - R * 0.35, y - R * 0.4, R * 0.25, R * 0.45, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x, y + R * 1.05);
  ctx.bezierCurveTo(x - R * 1.45, y + R * 0.2, x - R * 1.1, y - R * 1.15, x, y - R);
  ctx.bezierCurveTo(x + R * 1.1, y - R * 1.15, x + R * 1.45, y + R * 0.2, x, y + R * 1.05);
  ctx.closePath();
  outlined(ctx, PLAYER.stroke, 2.5);
  ctx.globalAlpha = 1;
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
    t: BalaoText;
    common: CommonText;
    herX: number;
    sprite: GuaraSprite | null;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawHills(ctx, g);
  drawGround(ctx, g);
  for (const ob of g.obstacles) {
    drawObstacle(ctx, g, ob);
  }
  for (const s of g.seeds) {
    drawSeed(ctx, s.x, s.y, g.time);
  }
  const pose: Expression = g.phase === 'over' ? 'sad' : g.hurt > 0 ? 'surprise' : 'joy';
  drawBalloon(ctx, g, o.sprite, pose);
  drawSparks(ctx, g.sparks, () => PEQUI);
  for (const p of g.pops) {
    ctx.globalAlpha = Math.max(0, p.ttl / RULES.popLife);
    text(ctx, p.heart ? '+♥' : '+1', p.x, p.y, p.heart ? HEART : PEQUI, HUD_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing') {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  const m = meters(g);
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${t.hud.distance}  ${m} m`],
    [
      `${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`,
      g.lives === 1 || g.hurt > 0 ? HEART : COLORS.hud,
    ],
    [`${t.hud.seeds}  ${g.seedsCaught}`],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best ?? 0, m)} m`],
  ]);
}
