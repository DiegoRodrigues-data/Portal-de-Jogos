// Desenho da Pipa no Vento: riscos de vento atravessando o céu, a faixa de baixo com o chão
// de terra vermelha e as copas do Cerrado (pequizeiro e ipê), a linha da mão do Guará até a
// pipa com rabiola, as flores de ipê, a biruta perto do placar e a seta que avisa o vento novo.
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
  BANNER_FONT,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, RULES, Vec, windFor } from './engine';
import type { PipaText } from './text';

const EARTH = '#7a3b22';
const EARTH_TOP = '#a4512c';
const GRASS = '#9fbf4a';
const PEQUI = '#3f7a35';
const PEQUI_DARK = '#2c5a26';
const TRUNK = '#5b3a24';
const IPE = ['#ffd23f', '#ff8fc8'];
const KITE = ['#ff5a4e', '#ffd23f', '#4cc9f0', '#7cc24a'];
const HEART = '#ff5a7e';
const WARN = '#ffe27a';

/** Riscos de vento: posições fixas que andam com o vento acumulado. */
function drawStreaks(ctx: CanvasRenderingContext2D, g: Game) {
  const mag = Math.hypot(g.wind.x, g.wind.y) / g.unit;
  if (mag < 1) {
    return;
  }
  const ux = g.wind.x / g.unit / mag;
  const uy = g.wind.y / g.unit / mag;
  const len = 16 + (mag / RULES.windCap) * 46;
  const spanX = g.width + 200;
  const spanY = g.dangerY;
  ctx.strokeStyle = 'rgba(220, 240, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const x = ((((i * 263 + g.drift.x * 0.6) % spanX) + spanX) % spanX) - 100;
    const y = ((((i * 131 + g.drift.y * 0.6) % spanY) + spanY) % spanY) + Math.sin(i + g.time) * 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - ux * len, y - uy * len);
    ctx.stroke();
  }
}

/** Chão e copas: a faixa de baixo, que derruba a pipa. */
function drawGround(ctx: CanvasRenderingContext2D, g: Game) {
  const top = g.dangerY;
  // copas ao longo da faixa (alternando pequizeiro e ipê)
  for (let i = 0, x = 30; x < g.width + 60; i++, x += 92 + ((i * 37) % 30)) {
    const h = g.groundY - top;
    const r = 28 + ((i * 13) % 12);
    const cy = top + r * 0.75;
    ctx.fillStyle = TRUNK;
    ctx.fillRect(x - 4, cy, 8, g.groundY - cy);
    ctx.beginPath();
    ctx.ellipse(x, cy, r * 1.2, Math.min(r, h * 0.6), 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 2 ? IPE[i % 2] : i % 2 ? PEQUI : PEQUI_DARK;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = EARTH;
  ctx.fillRect(0, g.groundY, g.width, g.height - g.groundY + 2);
  ctx.fillStyle = EARTH_TOP;
  ctx.fillRect(0, g.groundY, g.width, 4);
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 2;
  for (let x = 10; x < g.width; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x - 5, g.groundY);
    ctx.lineTo(x - 8, g.groundY - 9);
    ctx.moveTo(x, g.groundY);
    ctx.lineTo(x, g.groundY - 12);
    ctx.moveTo(x + 5, g.groundY);
    ctx.lineTo(x + 8, g.groundY - 8);
    ctx.stroke();
  }
  // a linha de perigo, fraquinha
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(g.width, top);
  ctx.strokeStyle = 'rgba(255, 90, 78, 0.25)';
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  spin: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.38, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#8a4b2a';
  ctx.fill();
  ctx.restore();
}

/** A linha: da mão dele até a pipa, com uma barriguinha. */
function drawLine(ctx: CanvasRenderingContext2D, g: Game) {
  const { hand, kite } = g;
  const d = Math.hypot(kite.x - hand.x, kite.y - hand.y);
  const sag = Math.max(0, 1 - d / g.line) * 60 + 8;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo((hand.x + kite.x) / 2, (hand.y + kite.y) / 2 + sag, kite.x, kite.y + 6);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawKite(ctx: CanvasRenderingContext2D, g: Game) {
  const { kite } = g;
  const r = RULES.kiteRadius;
  if (g.guard > 0 && Math.floor(g.guard * 10) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  if (g.falling === 0) {
    drawPlayerHalo(ctx, kite.x, kite.y, r * 2.4);
  }
  // rabiola: balança e vai para o lado contrário do vento
  const back = -g.wind.x / g.unit / RULES.windCap;
  ctx.beginPath();
  ctx.moveTo(kite.x, kite.y + r * 1.2);
  const tail: Vec[] = [];
  for (let i = 1; i <= 6; i++) {
    const p = {
      x: kite.x + back * i * 9 + Math.sin(g.time * 5 + i) * 5 * (i / 3),
      y: kite.y + r * 1.2 + i * 11,
    };
    tail.push(p);
    ctx.lineTo(p.x, p.y);
  }
  outlined(ctx, '#f4f0e6', 1.5);
  tail.forEach((p, i) => {
    if (i % 2 === 1) {
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y - 4);
      ctx.lineTo(p.x + 6, p.y + 4);
      ctx.moveTo(p.x - 6, p.y + 4);
      ctx.lineTo(p.x + 6, p.y - 4);
      outlined(ctx, KITE[i % KITE.length], 3);
    }
  });
  ctx.save();
  ctx.translate(kite.x, kite.y);
  ctx.rotate(g.angle);
  const pts: [number, number][] = [
    [0, -r * 1.25],
    [r, -r * 0.2],
    [0, r * 1.2],
    [-r, -r * 0.2],
  ];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]);
    ctx.closePath();
    ctx.fillStyle = KITE[i];
    ctx.fill();
  }
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = g.hurt > 0 ? HEART : PLAYER.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.25);
  ctx.lineTo(0, r * 1.2);
  ctx.moveTo(-r, -r * 0.2);
  ctx.lineTo(r, -r * 0.2);
  ctx.strokeStyle = 'rgba(60, 30, 10, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Onde o dedo está puxando: um anel fraquinho. */
function drawTarget(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.beginPath();
  ctx.arc(g.target.x, g.target.y, 14, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(79, 248, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Seta do vento: em (x, y), apontando para `w`, do tamanho da força. */
function arrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: Vec,
  unit: number,
  max: number,
  color: string,
) {
  const mag = Math.hypot(w.x, w.y) / unit;
  const a = Math.atan2(w.y, w.x);
  const len = 24 + (mag / max) * 70;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(len / 2 - 12, 0);
  outlined(ctx, color, 7);
  ctx.beginPath();
  ctx.moveTo(len / 2 + 6, 0);
  ctx.lineTo(len / 2 - 16, -14);
  ctx.lineTo(len / 2 - 16, 14);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** Biruta: mastro e cone apontando para onde o vento vai, esticado conforme a força. */
function drawWindsock(ctx: CanvasRenderingContext2D, x: number, y: number, g: Game, label: string) {
  const mag = Math.min(1, Math.hypot(g.wind.x, g.wind.y) / g.unit / RULES.windCap);
  const a = Math.atan2(g.wind.y + 40 * (1 - mag) * g.unit, g.wind.x || 0.001);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 46);
  outlined(ctx, '#d8c9a8', 2.5);
  ctx.save();
  ctx.translate(x, y + 4);
  ctx.rotate(a);
  const len = 18 + mag * 34;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(len, -4);
  ctx.lineTo(len, 4);
  ctx.lineTo(0, 9);
  ctx.closePath();
  ctx.fillStyle = '#ff7a3d';
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x + 14, y + 30, COLORS.dim, "700 12px 'Inter', system-ui, sans-serif", 'left');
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
    t: PipaText;
    common: CommonText;
    herX: number;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawStreaks(ctx, g);
  drawGround(ctx, g);
  g.flowers.forEach((f) => {
    const fade = Math.min(1, f.ttl / 1.2);
    ctx.globalAlpha = fade;
    drawFlower(ctx, f.x, f.y, f.r, IPE[f.id % 2], (g.time - f.born) * 0.8);
    ctx.globalAlpha = 1;
  });
  if (g.phase === 'playing' && g.falling === 0) {
    drawTarget(ctx, g);
  }
  if (g.falling === 0 || g.phase === 'over') {
    drawLine(ctx, g);
  }
  drawKite(ctx, g);
  for (const p of g.pops) {
    ctx.globalAlpha = Math.max(0, p.ttl / RULES.popLife);
    text(ctx, `+${RULES.flowerPoints}`, p.x, p.y - 30, WARN, HUD_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  // o aviso do vento que vem: seta grande piscando no alto do céu
  if (g.next && g.phase === 'playing' && Math.floor(g.time * 4) % 2 === 0) {
    const cx = layout.herRight ? layout.free.width / 2 + 120 : layout.free.x + layout.free.width / 2 - 120;
    const cy = Math.max(70, g.hud.y + 60);
    arrow(ctx, cx, cy, g.next, g.unit, windFor(g.level, g.tuning) || 1, WARN);
    text(ctx, t.hud.gust, cx, cy + 34, WARN, BANNER_FONT.replace('34px', '22px'), 'center');
  }
  ctx.restore();
  if (g.phase === 'playing') {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  const hurt = g.hurt > 0 && Math.floor(g.hurt * 10) % 2 === 0;
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`, hurt || g.lives === 1 ? HEART : COLORS.hud],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
  const sockX = layout.hud.align === 'left' ? layout.hud.x + 8 : layout.hud.x - 60;
  drawWindsock(ctx, sockX, layout.hud.y + 112, g, t.hud.wind);
}
