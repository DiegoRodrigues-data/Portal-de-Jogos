// Desenho do Espelhos de Luz: o canteiro de terra do Cerrado em casas, o sol na beira,
// o raio dourado com brilho, os espelhos (prateados; os fixos com moldura escura e
// parafusos), as pedras e as flores (botão fechado e apagado; aberta e brilhando quando
// a luz passa), o cursor do teclado e o placar.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  HudLine,
  PLAYER,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { DX, DY, Game, levelCount, RULES } from './engine';
import type { EspelhosText } from './text';

const SOIL_A = 'rgba(122, 82, 48, 0.9)';
const SOIL_B = 'rgba(108, 72, 42, 0.9)';
const EDGE = '#4b6e26';
const BEAM = '#ffe066';
const BEAM_GLOW = 'rgba(255, 214, 80, 0.9)';
const SUN = '#ffd23f';
const PETAL = '#ff8fb1';
const PETAL_LIT = '#ffd84d';
const GOLD = '#ffd27a';

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, r);
}

function drawBed(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.board;
  const s = g.cell;
  roundRect(ctx, { x: g.ox - 6, y: g.oy - 6, width: b.cols * s + 12, height: b.rows * s + 12 }, 12);
  ctx.fillStyle = EDGE;
  ctx.fill();
  for (let y = 0; y < b.rows; y++) {
    for (let x = 0; x < b.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? SOIL_A : SOIL_B;
      ctx.fillRect(g.ox + x * s, g.oy + y * s, s + 0.5, s + 0.5);
      if (b.rocks[y * b.cols + x]) {
        drawRock(ctx, g.ox + (x + 0.5) * s, g.oy + (y + 0.5) * s, s);
      }
    }
  }
}

function drawRock(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.4, cy + s * 0.28);
  ctx.quadraticCurveTo(cx - s * 0.44, cy - s * 0.3, cx - s * 0.02, cy - s * 0.36);
  ctx.quadraticCurveTo(cx + s * 0.42, cy - s * 0.3, cx + s * 0.4, cy + s * 0.28);
  ctx.closePath();
  ctx.fillStyle = '#8a8f9c';
  ctx.fill();
  ctx.strokeStyle = '#4c5160';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.12, cy - s * 0.16, s * 0.12, s * 0.05, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fill();
}

function drawSun(ctx: CanvasRenderingContext2D, g: Game) {
  const { sun } = g.board;
  const s = g.cell;
  // meia célula para fora, do lado de onde a luz vem
  const cx = g.ox + (sun.x + 0.5 - DX[sun.dir] * 0.75) * s;
  const cy = g.oy + (sun.y + 0.5 - DY[sun.dir] * 0.75) * s;
  const r = s * 0.24;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(g.time * 0.6);
  ctx.strokeStyle = SUN;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
    ctx.lineTo(Math.cos(a) * r * 1.8, Math.sin(a) * r * 1.8);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.shadowColor = BEAM_GLOW;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = SUN;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#e09b00';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBeam(ctx: CanvasRenderingContext2D, g: Game) {
  const pts = g.beam.points;
  if (pts.length < 2) {
    return;
  }
  const s = g.cell;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(g.ox + pts[0].x * s, g.oy + pts[0].y * s);
    for (const p of pts.slice(1)) {
      ctx.lineTo(g.ox + p.x * s, g.oy + p.y * s);
    }
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path();
  ctx.shadowColor = BEAM_GLOW;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.45)';
  ctx.lineWidth = Math.max(8, s * 0.2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  path();
  ctx.strokeStyle = BEAM;
  ctx.lineWidth = Math.max(3, s * 0.07);
  ctx.stroke();
  path();
  ctx.strokeStyle = '#fffbe6';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  lit: boolean,
  time: number,
) {
  const r = s * (lit ? 0.34 : 0.24);
  ctx.save();
  if (lit) {
    ctx.shadowColor = BEAM_GLOW;
    ctx.shadowBlur = 18;
  }
  // caule e folha
  ctx.strokeStyle = '#5bb450';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.42);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  ctx.fillStyle = lit ? PETAL_LIT : PETAL;
  ctx.globalAlpha = lit ? 1 : 0.75;
  const spin = lit ? time * 0.8 : 0;
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.5, r * 0.32, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = lit ? '#ff9f1c' : '#9c6b8f';
  ctx.fill();
  ctx.restore();
}

function drawMirrors(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.cell;
  for (const m of g.board.mirrors) {
    const cx = g.ox + (m.x + 0.5) * s;
    const cy = g.oy + (m.y + 0.5) * s;
    // "/" é -45°, "\" é +45°; girando, vem de 90° antes
    const target = m.state === 0 ? -Math.PI / 4 : Math.PI / 4;
    const angle = target - m.spin * (Math.PI / 2);
    // base redonda (onde se toca)
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = m.fixed ? 'rgba(30, 30, 40, 0.55)' : 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    if (!m.fixed) {
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const len = s * 0.44;
    const thick = Math.max(5, s * 0.11);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(-len - 2, -thick / 2 - 2, 2 * len + 4, thick + 4);
    const grad = ctx.createLinearGradient(0, -thick / 2, 0, thick / 2);
    grad.addColorStop(0, '#f1f8ff');
    grad.addColorStop(0.5, '#9fd3ff');
    grad.addColorStop(1, '#5d7d99');
    ctx.fillStyle = grad;
    ctx.fillRect(-len, -thick / 2, 2 * len, thick);
    if (m.fixed) {
      ctx.fillStyle = '#3b3f4c';
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sx * len * 0.8, 0, thick * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawCursor(ctx: CanvasRenderingContext2D, g: Game) {
  const m = g.board.mirrors[g.cursor];
  if (!m || m.fixed) {
    return;
  }
  const s = g.cell;
  roundRect(ctx, { x: g.ox + m.x * s + 3, y: g.oy + m.y * s + 3, width: s - 6, height: s - 6 }, 10);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = PLAYER.stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    width: number;
    height: number;
    layout: ArenaLayout;
    stars: Star[];
    cursor: boolean;
    t: EspelhosText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawBed(ctx, g);
  drawSun(ctx, g);
  if (g.phase !== 'start') {
    drawBeam(ctx, g);
  }
  g.board.flowers.forEach((f, i) =>
    drawFlower(
      ctx,
      g.ox + (f.x + 0.5) * g.cell,
      g.oy + (f.y + 0.5) * g.cell,
      g.cell,
      g.phase !== 'start' && g.beam.lit[i],
      g.time,
    ),
  );
  drawMirrors(ctx, g);
  if (o.cursor && g.phase === 'playing' && g.solved === 0) {
    drawCursor(ctx, g);
  }
  const herRight = layout.herRight;
  const lines: HudLine[] = [
    [t.hud.level(g.level, levelCount())],
    [`${common.hud.score}  ${g.score}`],
    [`${t.hud.taps}  ${g.taps}`, g.taps > g.board.best ? GOLD : undefined],
    [`${t.hud.best}  ${g.board.best}`, COLORS.dim],
  ];
  drawHudAt(
    ctx,
    herRight ? g.hud.x + 20 : g.hud.x + g.hud.width - 20,
    14,
    herRight ? 'left' : 'right',
    lines,
  );
  if (g.solved > 0) {
    const got = g.stars[g.stars.length - 1] ?? 0;
    ctx.globalAlpha = Math.min(1, g.solved * 2);
    text(
      ctx,
      '⭐'.repeat(got) + '☆'.repeat(3 - got),
      g.ox + (g.board.cols * g.cell) / 2,
      g.oy + (g.board.rows * g.cell) / 2 - 20 - 10 * Math.min(1, (RULES.solvedPause - g.solved) * 3),
      GOLD,
      BANNER_FONT,
      'center',
    );
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing' && g.solved === 0) {
    const herX = layout.arena.x + layout.her.x + layout.her.width / 2;
    drawBanner(ctx, t.hud.banner(g.level), width, height, herX, g.levelTime, 1.6);
  }
}
