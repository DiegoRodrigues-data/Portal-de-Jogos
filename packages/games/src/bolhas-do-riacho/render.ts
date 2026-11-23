// Desenho das Bolhas do Riacho: noite no Cerrado, o riacho correndo no pé da faixa livre
// com capim nas margens, as bolhas (com o bichinho dentro), o anel de segurar, os
// estouros, o cursor e o placar com figuras (para quem ainda não lê).
import { COLORS, drawBackdrop, drawHudAt, outlined, PLAYER, Star } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { Bubble, EMPTY, Game, RULES } from './engine';

/** Os bichinhos, pela ordem do motor. */
export const CRITTER_ART = ['🐟', '🐸', '🐞', '🦋', '🐌', '🐢'];
const BUBBLE = '#8fe3ff';
const WATER = '#1c5d8c';
const WATER_LIGHT = '#3d8fc4';
const GRASS = '#2f6b3a';
const HOLD = '#ffd23f';
const GROW_TIME = 0.35;

function emoji(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  ctx.font = `${Math.round(size)}px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a cor do preenchimento (e a transparência dela) vale também para o emoji
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y);
}

/** O riacho no pé da faixa livre, com ondinhas que correm, e capim nas margens. */
function drawCreek(ctx: CanvasRenderingContext2D, g: Game) {
  const { x0, x1 } = g.span;
  const top = g.height - RULES.creek;
  ctx.fillStyle = WATER;
  ctx.fillRect(x0, top, x1 - x0, RULES.creek);
  ctx.strokeStyle = WATER_LIGHT;
  ctx.lineWidth = 3;
  for (let row = 0; row < 3; row++) {
    const y = top + 16 + row * 22;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 8) {
      const wave = Math.sin((x + g.time * 60 * (row % 2 ? -1 : 1)) / 26 + row) * 4;
      if (x === x0) {
        ctx.moveTo(x, y + wave);
      } else {
        ctx.lineTo(x, y + wave);
      }
    }
    ctx.globalAlpha = 0.5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // capim na margem de cima
  ctx.fillStyle = GRASS;
  for (let x = x0; x < x1; x += 14) {
    const h = 14 + ((x * 7) % 17);
    ctx.beginPath();
    ctx.moveTo(x, top + 4);
    ctx.lineTo(x + 5, top - h);
    ctx.lineTo(x + 10, top + 4);
    ctx.fill();
  }
}

function drawBubble(ctx: CanvasRenderingContext2D, b: Bubble, g: Game) {
  const grow = Math.min(1, b.age / GROW_TIME);
  const wob = b.wobble > 0 ? Math.sin(b.wobble * 40) * 5 * (b.wobble / RULES.wobble) : 0;
  const x = b.x + wob;
  const r = b.r * grow;
  ctx.beginPath();
  ctx.arc(x, b.y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(143, 227, 255, 0.18)';
  ctx.fill();
  outlined(ctx, BUBBLE, 3);
  if (b.critter !== EMPTY) {
    emoji(ctx, CRITTER_ART[b.critter], x, b.y + 2, r * 1.05);
  }
  // o brilho de bolha de sabão
  ctx.beginPath();
  ctx.arc(x - r * 0.38, b.y - r * 0.4, r * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();
  if (b === g.holding) {
    // o anel que enche enquanto o dedo segura
    ctx.beginPath();
    ctx.arc(x, b.y, r + 9, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * b.held) / RULES.hold);
    outlined(ctx, HOLD, 6);
  }
}

/** Dica sem palavras: na primeira bolha com bichinho, um dedo que aperta e um anel pulsando. */
function drawHint(ctx: CanvasRenderingContext2D, g: Game) {
  if (g.freed > 0 || g.holding) {
    return;
  }
  const b = g.bubbles.find((o) => o.critter !== EMPTY && o.age > GROW_TIME);
  if (!b) {
    return;
  }
  const pulse = (g.time * 1.2) % 1;
  ctx.globalAlpha = 1 - pulse;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r + 6 + pulse * 18, 0, Math.PI * 2);
  ctx.strokeStyle = HOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;
  emoji(ctx, '👆', b.x + b.r * 0.7, b.y + b.r * 0.9 + Math.sin(g.time * 6) * 4, 34);
}

function drawFx(ctx: CanvasRenderingContext2D, g: Game) {
  for (const f of g.fx) {
    if (f.kind === 'pop') {
      const life = f.ttl / RULES.fxLife;
      ctx.globalAlpha = life;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (1 + (1 - life) * 0.8), 0, Math.PI * 2);
      ctx.strokeStyle = BUBBLE;
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const d = f.r * (1 + (1 - life) * 1.2);
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 3, 0, Math.PI * 2);
        ctx.fillStyle = BUBBLE;
        ctx.fill();
      }
    } else {
      // o bichinho sobe girando, com estrelinhas
      const life = f.ttl / (RULES.fxLife * 2);
      const up = (1 - life) * 120;
      ctx.globalAlpha = Math.min(1, life * 2);
      emoji(ctx, CRITTER_ART[f.critter], f.x + Math.sin((1 - life) * 9) * 16, f.y - up, f.r * 1.2);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + (1 - life) * 4;
        emoji(ctx, '✨', f.x + Math.cos(a) * f.r * 1.4, f.y - up * 0.6 + Math.sin(a) * f.r * 1.4, 18);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawCursor(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, 16, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.fill;
  ctx.fill();
  outlined(ctx, PLAYER.stroke, 2.5);
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: { stars: Star[]; best: number; width: number; height: number; layout: ArenaLayout },
) {
  const { layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawCreek(ctx, g);
  for (const b of g.bubbles) {
    drawBubble(ctx, b, g);
  }
  drawFx(ctx, g);
  if (g.phase === 'playing') {
    drawHint(ctx, g);
    drawCursor(ctx, g);
  }
  ctx.restore();

  // placar com figuras: tempo (e a barra que encolhe), pontos e bichinhos soltos
  const { x, y, align } = layout.hud;
  drawHudAt(ctx, x, y, align, [
    [`⏱ ${Math.ceil(g.timeLeft)}`, g.timeLeft <= 10 ? '#ffd27a' : undefined],
    [`⭐ ${g.score}`],
    [`${CRITTER_ART[3]} ${g.freed}`],
    ...(o.best > 0 ? ([[`🏆 ${o.best}`, COLORS.dim]] as [string, string][]) : []),
  ]);
  const barW = 160;
  const bx = align === 'left' ? x : x - barW;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(bx, y + 100, barW, 8);
  ctx.fillStyle = '#5be36f';
  ctx.fillRect(bx, y + 100, (barW * g.timeLeft) / RULES.duration, 8);
}
