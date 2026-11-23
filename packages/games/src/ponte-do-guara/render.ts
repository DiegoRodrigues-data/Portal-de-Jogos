// Desenho da Ponte do Guará: as ribanceiras de terra vermelha com capim, a vereda lá no
// fundo do buraco, o cupinzeiro, a toca com a bandeirinha e o pequizeiro, os traços da
// criança (o chão novo), o Guará pequeno, os botões IR e desfazer e a barra de tinta.
import { Box } from '../shared/layout';
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  HUD_FONT,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, RULES, Solid, Stroke } from './engine';
import { drawGuara, GuaraSprite } from './guara';
import type { PonteText } from './text';

const EARTH = '#7a3b22';
const EARTH_TOP = '#a4512c';
const GRASS = '#9fbf4a';
const WATER = 'rgba(90, 170, 230, 0.55)';
const MOUND = '#b5653a';
const MOUND_EDGE = '#5e2f17';
const ACCENT = '#ffcc00';
const HEART = '#ff5a7e';
const BUTTON_FONT = "400 26px 'Russo One', system-ui, sans-serif";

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

function drawCliff(ctx: CanvasRenderingContext2D, s: Solid, height: number) {
  ctx.fillStyle = EARTH;
  ctx.fillRect(s.x, s.y, s.width, height - s.y + 2);
  ctx.fillStyle = EARTH_TOP;
  ctx.fillRect(s.x, s.y, s.width, 6);
  // camadas da terra
  ctx.strokeStyle = 'rgba(40, 15, 5, 0.25)';
  ctx.lineWidth = 2;
  for (let y = s.y + 28; y < height; y += 34) {
    ctx.beginPath();
    ctx.moveTo(s.x, y);
    ctx.lineTo(s.x + s.width, y + 4);
    ctx.stroke();
  }
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 2;
  for (let x = s.x + 10; x < s.x + s.width - 6; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x - 5, s.y);
    ctx.lineTo(x - 8, s.y - 9);
    ctx.moveTo(x, s.y);
    ctx.lineTo(x, s.y - 13);
    ctx.moveTo(x + 5, s.y);
    ctx.lineTo(x + 9, s.y - 8);
    ctx.stroke();
  }
}

/** O cupinzeiro: torre de barro de topo reto (é chão) com os furinhos. */
function drawMound(ctx: CanvasRenderingContext2D, s: Solid, height: number) {
  roundRect(ctx, s.x, s.y, s.width, height - s.y + 20, 14);
  ctx.fillStyle = MOUND;
  ctx.fill();
  ctx.strokeStyle = MOUND_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(60, 25, 10, 0.55)';
  for (let y = s.y + 22, i = 0; y < height; y += 30, i++) {
    ctx.beginPath();
    ctx.ellipse(s.x + s.width * (i % 2 ? 0.3 : 0.65), y, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A toca no barranco, a bandeirinha da meta e um pequizeiro atrás. */
function drawGoal(ctx: CanvasRenderingContext2D, g: Game) {
  const x = g.stage.goalX;
  const y = g.stage.rightY;
  // pequizeiro
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 22, y - 70, 8, 70);
  ctx.beginPath();
  ctx.ellipse(x + 26, y - 82, 36, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4f8f3a';
  ctx.fill();
  ctx.fillStyle = '#e8d24a';
  for (const [dx, dy] of [
    [-14, -4],
    [8, 6],
    [20, -8],
  ]) {
    ctx.beginPath();
    ctx.arc(x + 26 + dx, y - 82 + dy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // toca
  ctx.beginPath();
  ctx.ellipse(x + 4, y, 22, 14, 0, Math.PI, 0);
  ctx.fillStyle = '#2a140a';
  ctx.fill();
  // bandeirinha
  ctx.beginPath();
  ctx.moveTo(x - 20, y);
  ctx.lineTo(x - 20, y - 56);
  outlined(ctx, '#e8f6ff', 2.5);
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 56);
  ctx.lineTo(x + 4, y - 48);
  ctx.lineTo(x - 20, y - 40);
  ctx.closePath();
  ctx.fillStyle = ACCENT;
  ctx.fill();
}

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, active: boolean) {
  if (s.points.length < 2) {
    return;
  }
  ctx.beginPath();
  ctx.moveTo(s.points[0].x, s.points[0].y);
  for (let i = 1; i < s.points.length; i++) {
    ctx.lineTo(s.points[i].x, s.points[i].y);
  }
  playerStroke(ctx, active ? 7 : 6, null, active ? PLAYER.core : PLAYER.stroke);
}

/** Bolinhas pulsando nas bordas: onde a ponte começa e termina (para os menores). */
function drawEdgeHints(ctx: CanvasRenderingContext2D, g: Game) {
  const pulse = 0.5 + 0.5 * Math.sin(g.time * 5);
  ctx.globalAlpha = 0.35 + 0.45 * pulse;
  for (const [x, y] of [
    [g.stage.leftEdge, g.stage.leftY],
    [g.stage.rightEdge, g.stage.rightY],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 9 + 4 * pulse, 0, Math.PI * 2);
    outlined(ctx, ACCENT, 3);
  }
  ctx.globalAlpha = 1;
}

function drawButton(ctx: CanvasRenderingContext2D, b: Box, label: string, on: boolean, primary: boolean) {
  ctx.globalAlpha = on ? 1 : 0.4;
  roundRect(ctx, b.x, b.y, b.width, b.height, Math.min(18, b.height * 0.25));
  ctx.fillStyle = primary ? ACCENT : 'rgba(27, 37, 80, 0.9)';
  ctx.fill();
  ctx.strokeStyle = primary ? '#b38f00' : '#2c3a78';
  ctx.lineWidth = 3;
  ctx.stroke();
  const size = Math.round(b.height * 0.36);
  ctx.font = BUTTON_FONT.replace('26px', `${size}px`);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primary ? '#0b1026' : '#eef2ff';
  ctx.fillText(label, b.x + b.width / 2, b.y + b.height / 2 + 1);
  ctx.globalAlpha = 1;
}

function drawUndoIcon(ctx: CanvasRenderingContext2D, b: Box, on: boolean) {
  drawButton(ctx, b, '', on, false);
  ctx.globalAlpha = on ? 1 : 0.4;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const r = b.height * 0.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.1, Math.PI * 2.6);
  ctx.strokeStyle = '#eef2ff';
  ctx.lineWidth = Math.max(3, b.height * 0.06);
  ctx.lineCap = 'round';
  ctx.stroke();
  // ponta da seta
  const ax = cx + r * Math.cos(Math.PI * 1.1);
  const ay = cy + r * Math.sin(Math.PI * 1.1);
  const k = r * 0.6;
  ctx.beginPath();
  ctx.moveTo(ax - k, ay - k * 0.2);
  ctx.lineTo(ax, ay);
  ctx.lineTo(ax + k * 0.3, ay - k);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawInk(ctx: CanvasRenderingContext2D, g: Game, label: string) {
  const b = g.buttons.ink;
  const used = g.drawing ? g.drawing.length : 0;
  const left = Math.max(0, (g.ink - used) / Math.max(1, g.stage.inkMax));
  roundRect(ctx, b.x, b.y, b.width, b.height, b.height / 2);
  ctx.fillStyle = 'rgba(6, 10, 30, 0.7)';
  ctx.fill();
  if (left > 0) {
    roundRect(ctx, b.x, b.y, Math.max(b.height, b.width * left), b.height, b.height / 2);
    ctx.fillStyle = left < 0.15 ? HEART : PLAYER.stroke;
    ctx.fill();
  }
  roundRect(ctx, b.x, b.y, b.width, b.height, b.height / 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, b.x, b.y + b.height + 4, COLORS.dim, HUD_FONT, 'left');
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
    t: PonteText;
    common: CommonText;
    herX: number;
    sprite: GuaraSprite | null;
  },
) {
  const { layout, width, height, t, common } = o;
  const s = g.stage;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  // a vereda no fundo do buraco
  ctx.fillStyle = WATER;
  ctx.fillRect(s.leftEdge, g.height - 26, s.rightEdge - s.leftEdge, 26);
  for (const solid of s.solids) {
    if (solid.kind === 'cliff') {
      drawCliff(ctx, solid, g.height);
    } else {
      drawMound(ctx, solid, g.height);
    }
  }
  drawGoal(ctx, g);
  if (g.phase === 'playing' && g.mode === 'draw' && g.strokes.length === 0 && !g.drawing) {
    drawEdgeHints(ctx, g);
  }
  for (const st of g.strokes) {
    drawStroke(ctx, st, false);
  }
  if (g.drawing) {
    drawStroke(ctx, g.drawing, true);
  }
  const w = g.walker;
  const pose =
    w.state === 'arrived'
      ? 'joy'
      : w.state === 'fell' || w.state === 'fall'
        ? 'surprise'
        : w.state === 'stuck'
          ? 'sad'
          : 'neutral';
  drawGuara(ctx, o.sprite, pose, w.x, w.y, RULES.bodyHeight, 1, w.state === 'walk' ? w.walked * 2.5 : 0);
  if (g.mode === 'result') {
    const label = w.state === 'arrived' ? t.hud.arrived : w.state === 'stuck' ? t.hud.stuck : t.hud.fell;
    const y = Math.max(
      40,
      Math.min(g.height - 60, (w.state === 'fell' ? s.leftY : w.y) - RULES.bodyHeight - 40),
    );
    const x = Math.max(80, Math.min(g.her.x - 80, w.x));
    text(ctx, label, x, y, w.state === 'arrived' ? ACCENT : HEART, BUTTON_FONT, 'center');
  }
  if (g.phase === 'playing' || g.phase === 'paused') {
    const on = g.phase === 'playing' && g.mode === 'draw';
    drawButton(ctx, g.buttons.go, `${t.hud.go} ▶`, on, true);
    drawUndoIcon(ctx, g.buttons.undo, on && g.strokes.length > 0);
    drawInk(ctx, g, t.hud.ink);
  }
  ctx.restore();
  if (g.phase === 'playing' && g.level === 1) {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${t.hud.stage}  ${g.level}/${RULES.stages}`],
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`, g.lives === 1 ? HEART : COLORS.hud],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
}
