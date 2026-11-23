// Desenho do Fliperama num canvas 2D, um quadro por vez, sobre a área de trabalho
// inteira. Ela é desenhada por cima; o corpo dela ganha só um contorno que acende quando
// a bola bate. Os flippers e a bola têm o visual comum do jogador.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HUD_FONT,
  outlined,
  PLAYER,
  playerStroke,
  SparkLike,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Bumper, Flipper, flipperTip, Game, RoundBox, RULES, Spark } from './engine';
import type { FliperamaText } from './text';

const WALL = '#8fb4ff';
const FLOOR = 'rgba(30, 44, 96, 0.55)';
const BUMPERS = ['#ff7f6b', '#ffb347', '#c792ff', '#7dffb2', '#ff5fa2'];
const TARGET = '#ffe066';
const HER = '#ff9ed2';
const SPARK: Record<Spark['tone'], string> = {
  bumper: '#ffb347',
  target: '#ffe066',
  her: HER,
  lost: '#ff5a6e',
};

function roundedBox(ctx: CanvasRenderingContext2D, b: RoundBox) {
  const { x, y, width: w, height: h, radius: r } = b;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// O vão fechado embaixo das rampas, para ler como parte sólida da mesa.
function drawFloor(ctx: CanvasRenderingContext2D, g: Game) {
  const [l, r] = g.ramps;
  const [fl, fr] = g.flippers;
  ctx.fillStyle = FLOOR;
  ctx.beginPath();
  ctx.moveTo(l.ax, l.ay);
  ctx.lineTo(l.bx, l.by);
  ctx.lineTo(fl.px, g.height);
  ctx.lineTo(l.ax, g.height);
  ctx.closePath();
  ctx.moveTo(r.bx, r.by);
  ctx.lineTo(r.ax, r.ay);
  ctx.lineTo(fr.px, g.height);
  ctx.lineTo(r.bx, g.height);
  ctx.closePath();
  // a cunha (duas faces presas à borda)
  const [low, high] = g.walls.slice(g.wedgeAt, g.wedgeAt + 2);
  ctx.moveTo(low.ax, low.ay);
  ctx.lineTo(low.bx, low.by);
  ctx.lineTo(high.bx, high.by);
  ctx.closePath();
  ctx.fill();
}

function drawWalls(ctx: CanvasRenderingContext2D, g: Game) {
  for (const s of g.walls) {
    ctx.beginPath();
    ctx.moveTo(s.ax, s.ay);
    ctx.lineTo(s.bx, s.by);
    outlined(ctx, WALL, 3);
  }
  // a tampa só aparece fechada, depois que a bola sai da canaleta
  ctx.globalAlpha = g.ball.inLane ? 0.3 : 1;
  ctx.beginPath();
  ctx.moveTo(g.lid.ax, g.lid.ay);
  ctx.lineTo(g.lid.bx, g.lid.by);
  outlined(ctx, WALL, 3);
  ctx.globalAlpha = 1;
}

function drawPlunger(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.scale;
  const half = (RULES.lane.width * s) / 2 - 4 * s;
  const top = g.plungerY + g.pull * RULES.lane.travel * s;
  // a mola
  ctx.beginPath();
  const coils = 5;
  for (let i = 0; i <= coils; i++) {
    const y = top + ((g.height - top) * i) / coils;
    const x = g.laneX + (i % 2 === 0 ? -half * 0.6 : half * 0.6);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  outlined(ctx, COLORS.dim, 2);
  // a cabeça
  ctx.beginPath();
  ctx.moveTo(g.laneX - half, top);
  ctx.lineTo(g.laneX + half, top);
  outlined(ctx, g.pull > 0 ? COLORS.flame : WALL, 5);
  // a força, numa barra ao lado da canaleta
  if (g.pull > 0) {
    const inward = g.herRight ? 1 : -1;
    const x = g.laneWallX + inward * 12 * s;
    const full = 200 * s;
    ctx.beginPath();
    ctx.moveTo(x, g.height - 40 * s);
    ctx.lineTo(x, g.height - 40 * s - full);
    outlined(ctx, 'rgba(232, 246, 255, 0.25)', 6);
    ctx.beginPath();
    ctx.moveTo(x, g.height - 40 * s);
    ctx.lineTo(x, g.height - 40 * s - full * g.pull);
    outlined(ctx, g.pull >= 1 ? PLAYER.stroke : COLORS.flame, 6);
  }
}

function drawBumper(ctx: CanvasRenderingContext2D, k: Bumper, index: number) {
  const color = BUMPERS[index % BUMPERS.length];
  const lit = k.flash > 0;
  const r = lit ? k.radius * 1.08 : k.radius;
  ctx.beginPath();
  ctx.arc(k.x, k.y, r, 0, Math.PI * 2);
  ctx.globalAlpha = lit ? 0.95 : 0.35;
  ctx.fillStyle = lit ? '#ffffff' : color;
  ctx.fill();
  ctx.globalAlpha = 1;
  outlined(ctx, color, 3.5);
  ctx.beginPath();
  ctx.arc(k.x, k.y, r * 0.55, 0, Math.PI * 2);
  outlined(ctx, lit ? color : 'rgba(255, 255, 255, 0.7)', 2);
}

function drawTargets(ctx: CanvasRenderingContext2D, g: Game) {
  const pulse = 0.75 + 0.25 * Math.sin(g.time * 5);
  for (const k of g.targets) {
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = k.radius * 2 + 3;
    ctx.stroke();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = TARGET;
    ctx.lineWidth = k.radius * 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawFlipper(ctx: CanvasRenderingContext2D, f: Flipper) {
  const tip = flipperTip(f);
  const a = Math.atan2(tip.y - f.py, tip.x - f.px);
  ctx.beginPath();
  ctx.arc(f.px, f.py, f.pivotRadius, a + Math.PI / 2, a - Math.PI / 2);
  ctx.arc(tip.x, tip.y, f.tipRadius, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
  playerStroke(ctx, 2.5);
  ctx.beginPath();
  ctx.arc(f.px, f.py, f.pivotRadius * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
}

function drawBall(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.ball;
  for (let i = 0; i < g.trail.length; i++) {
    const p = g.trail[i];
    ctx.globalAlpha = ((i + 1) / g.trail.length) * 0.25;
    ctx.fillStyle = PLAYER.stroke;
    ctx.beginPath();
    ctx.arc(p.x, p.y, b.radius * (0.4 + (0.5 * i) / g.trail.length), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayerHalo(ctx, b.x, b.y, b.radius * 3);
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  playerStroke(ctx, 2.5, PLAYER.core);
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  width: number,
  height: number,
  o: { stars: Star[]; best: number; layout: ArenaLayout; t: FliperamaText; common: CommonText; herX: number },
) {
  const { layout, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawFloor(ctx, g);
  // o corpo dela: um contorno leve, que acende quando a bola bate
  roundedBox(ctx, g.body);
  ctx.fillStyle = g.herFlash > 0 ? 'rgba(255, 158, 210, 0.22)' : 'rgba(255, 158, 210, 0.05)';
  ctx.fill();
  outlined(ctx, g.herFlash > 0 ? '#ffffff' : HER, g.herFlash > 0 ? 4 : 2);
  drawWalls(ctx, g);
  drawPlunger(ctx, g);
  g.bumpers.forEach((k, i) => drawBumper(ctx, k, i));
  drawTargets(ctx, g);
  for (const f of g.flippers) {
    drawFlipper(ctx, f);
  }
  drawSparks(ctx, g.sparks, (s: SparkLike) => SPARK[(s as Spark).tone]);
  if (g.phase !== 'over') {
    drawBall(ctx, g);
  }
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    if (p.bonus) {
      text(ctx, `${t.hud.bonus} ${p.text}`, p.x, p.y, TARGET, BANNER_FONT, 'center');
    } else {
      text(ctx, p.text, p.x, p.y, COLORS.hud, HUD_FONT, 'center');
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing') {
    if (g.time - g.levelAt < 2.2 && g.level > 1) {
      drawBanner(ctx, `${common.hud.level} ${g.level}`, width, height, o.herX, g.time - g.levelAt, 2.2);
    } else if (g.ball.onPlunger && g.pull === 0) {
      drawBanner(ctx, t.hud.launch, width, height, o.herX, 0.6, Infinity);
    }
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.score}  ${g.score}`],
    [`${t.hud.balls}  ${'●'.repeat(Math.max(0, g.lives))}`],
    [`${t.hud.targets}  ${g.targets.length}/${g.targetsTotal}`, TARGET],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
}
