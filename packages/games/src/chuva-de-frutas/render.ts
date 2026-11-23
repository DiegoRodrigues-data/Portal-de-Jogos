// Desenho da Chuva de Frutas: a copa das árvores no alto, as frutas caindo, o capim no chão
// da cesta, a cesta, o balão do Guará com a fruta pedida e o placar com figuras.
import { drawBackdrop, drawHudAt, outlined, Star } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { basketWidthOf, catchY, Game, RULES } from './engine';

/** As frutas, pela ordem do motor (KINDS): as três primeiras bem diferentes. */
export const FRUIT_ART = ['🍌', '🍎', '🍇', '🍊', '🍓', '🥭', '🍐', '🍍'];
const CANOPY = '#1f4d2b';
const CANOPY_LIGHT = '#2e6b3b';
const GRASS = '#2f6b3a';
const BASKET = '#b5793a';
const BASKET_DARK = '#7a4a1f';
const BALLOON = '#fff8e6';

function emoji(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  ctx.font = `${Math.round(size)}px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a cor do preenchimento (e a transparência dela) vale também para o emoji
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y);
}

function drawCanopy(ctx: CanvasRenderingContext2D, g: Game) {
  const { x0, x1 } = g.span;
  for (let x = x0 - 20; x < x1 + 40; x += 70) {
    const r = 46 + ((x * 13) % 20);
    ctx.beginPath();
    ctx.arc(x, -10, r, 0, Math.PI * 2);
    ctx.fillStyle = (x / 70) % 2 ? CANOPY : CANOPY_LIGHT;
    ctx.fill();
  }
}

function drawBasket(ctx: CanvasRenderingContext2D, g: Game) {
  const w = basketWidthOf(g);
  const top = catchY(g);
  const h = RULES.basketHeight;
  const x = g.basketX - w / 2;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x + w, top);
  ctx.lineTo(x + w * 0.88, top + h);
  ctx.lineTo(x + w * 0.12, top + h);
  ctx.closePath();
  ctx.fillStyle = BASKET;
  ctx.fill();
  outlined(ctx, BASKET_DARK, 3);
  // trançado
  ctx.strokeStyle = BASKET_DARK;
  ctx.lineWidth = 2;
  for (let i = 1; i < 3; i++) {
    const y = top + (h * i) / 3;
    const inset = (w * 0.12 * i) / 3;
    ctx.beginPath();
    ctx.moveTo(x + inset, y);
    ctx.lineTo(x + w - inset, y);
    ctx.stroke();
  }
  // a alça
  ctx.beginPath();
  ctx.ellipse(g.basketX, top, w * 0.36, h * 0.7, 0, Math.PI, 0);
  outlined(ctx, BASKET_DARK, 4);
}

/** O balão do Guará com a fruta pedida, ao lado da cabeça dele. */
function drawBalloon(
  ctx: CanvasRenderingContext2D,
  g: Game,
  her: { x: number; y: number; width: number; height: number },
) {
  const herRight = her.x + her.width / 2 > g.width / 2;
  const size = 104;
  const pop = Math.max(0, 1 - (g.time - g.askedAt) / 0.4);
  const r = size / 2 + pop * 14;
  const cx = herRight ? her.x - r - 6 : her.x + her.width + r + 6;
  const cy = Math.max(r + 10, her.y + her.height * 0.12);
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = BALLOON;
  ctx.fill();
  // o biquinho apontando para o Guará
  const tip = herRight ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(cx + tip * r * 0.6, cy + r * 0.55);
  ctx.lineTo(cx + tip * (r + 16), cy + r * 0.9);
  ctx.lineTo(cx + tip * r * 0.2, cy + r * 0.85);
  ctx.fill();
  ctx.globalAlpha = 1;
  emoji(ctx, FRUIT_ART[g.wanted], cx, cy + 2, r * 1.15);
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
  drawCanopy(ctx, g);
  if (g.phase === 'playing' || g.phase === 'paused') {
    // atrás das frutas: elas passam por cima do balão
    drawBalloon(ctx, g, layout.her);
  }
  // capim no chão da cesta
  ctx.fillStyle = GRASS;
  ctx.fillRect(g.span.x0, g.floorY, g.span.x1 - g.span.x0, 6);
  for (let x = g.span.x0; x < g.span.x1; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, g.floorY + 4);
    ctx.lineTo(x + 5, g.floorY - 10 - ((x * 7) % 9));
    ctx.lineTo(x + 10, g.floorY + 4);
    ctx.fill();
  }
  for (const f of g.fruits) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(Math.sin(f.spin * 2) * 0.25);
    emoji(ctx, FRUIT_ART[f.kind], 0, 0, f.r * 2);
    ctx.restore();
  }
  drawBasket(ctx, g);
  for (const e of g.fx) {
    const life = e.ttl / RULES.fxLife;
    ctx.globalAlpha = Math.min(1, life * 1.5);
    if (e.kind === 'in') {
      emoji(ctx, '✨', e.x - 24, catchY(g) - 20 - (1 - life) * 40, 26);
      emoji(ctx, '✨', e.x + 24, catchY(g) - 30 - (1 - life) * 50, 20);
    } else {
      emoji(ctx, FRUIT_ART[e.fruit], e.x, e.y, 44);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const { x, y, align } = layout.hud;
  drawHudAt(ctx, x, y, align, [
    [`⏱ ${Math.ceil(g.timeLeft)}`, g.timeLeft <= 10 ? '#ffd27a' : undefined],
    [`⭐ ${g.score}`],
    [`🧺 ${g.caught}`],
    ...(o.best > 0 ? ([[`🏆 ${o.best}`, 'rgba(232, 246, 255, 0.6)']] as [string, string][]) : []),
  ]);
}
