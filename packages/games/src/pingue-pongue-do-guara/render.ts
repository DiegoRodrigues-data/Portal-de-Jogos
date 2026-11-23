// Desenho do Pingue-Pongue do Guará: a mesa de terra batida com a rede de capim no meio,
// as duas raquetes (cada uma com a cor e o placar do seu lado) e a lobeira, que gira com o
// efeito e deixa um rastro quando está curvando.
import {
  COLORS,
  drawBackdrop,
  drawPlayerHalo,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { Box } from '../shared/layout';
import { Game, RULES, Side } from './engine';
import type { PongText } from './text';

const FONT = "'Russo One', system-ui, sans-serif";
export const TEAM = [PLAYER.stroke, '#ff9f43'] as const;
const TEAM_FILL = [PLAYER.fill, 'rgba(255, 159, 67, 0.55)'] as const;
const TABLE = 'rgba(46, 104, 62, 0.62)';
const LINE = 'rgba(241, 246, 230, 0.75)';
const GRASS = '#a6d15a';
const FRUIT = '#7fb83a';
const FRUIT_DARK = '#4d7a1f';

function fitted(
  ctx: CanvasRenderingContext2D,
  value: string,
  cx: number,
  cy: number,
  maxWidth: number,
  maxPx: number,
  color: string,
  alpha = 1,
) {
  ctx.font = `400 100px ${FONT}`;
  const px = Math.min(maxPx, (100 * maxWidth) / Math.max(1, ctx.measureText(value).width));
  ctx.font = `400 ${px}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, px * 0.1);
  ctx.strokeStyle = COLORS.outline;
  ctx.strokeText(value, cx, cy);
  ctx.fillStyle = color;
  ctx.fillText(value, cx, cy);
  ctx.globalAlpha = 1;
}

function drawTable(ctx: CanvasRenderingContext2D, t: Box) {
  ctx.beginPath();
  ctx.roundRect(t.x, t.y, t.width, t.height, 18);
  ctx.fillStyle = TABLE;
  ctx.fill();
  outlined(ctx, LINE, 3);
  // a rede: uma fileira de tufos de capim no meio
  const cx = t.x + t.width / 2;
  ctx.strokeStyle = GRASS;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (let y = t.y + 14; y < t.y + t.height - 6; y += 22) {
    ctx.beginPath();
    ctx.moveTo(cx - 6, y - 7);
    ctx.lineTo(cx, y + 6);
    ctx.lineTo(cx + 6, y - 7);
    ctx.moveTo(cx, y + 6);
    ctx.lineTo(cx, y - 9);
    ctx.stroke();
  }
}

/** A lobeira: fruta verde e redonda, com um cabinho e uma mancha clara que gira com o efeito. */
function drawFruit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number) {
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.outline;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = FRUIT;
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(240, 255, 200, 0.75)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.25, -r - r * 0.45);
  ctx.strokeStyle = FRUIT_DARK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawPaddle(ctx: CanvasRenderingContext2D, b: Box, side: Side) {
  if (side === 0) {
    drawPlayerHalo(ctx, b.x + b.width / 2, b.y + b.height / 2, b.height * 0.75);
  }
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, b.width / 2);
  playerStroke(ctx, 3, TEAM_FILL[side], TEAM[side]);
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    width: number;
    height: number;
    table: Box;
    best: number;
    names: [string, string];
    t: PongText;
    lives: string;
    scoreLabel: string;
    bestLabel: string;
  },
) {
  const { table: T, t, names } = o;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  drawTable(ctx, T);
  const u = T.height;
  const X = (x: number) => T.x + x * u;
  const Y = (y: number) => T.y + y * u;

  // placar grande e apagado no fundo de cada metade
  for (const side of [0, 1] as Side[]) {
    const cx = T.x + T.width * (side === 0 ? 0.25 : 0.75);
    fitted(ctx, names[side], cx, T.y + u * 0.08, T.width * 0.4, 24, TEAM[side], 0.9);
    fitted(ctx, String(g.points[side]), cx, T.y + u * 0.24, T.width * 0.3, u * 0.2, TEAM[side], 0.35);
  }
  if (g.mode === 'solo') {
    const lines = [
      `${o.lives}  ${'♥'.repeat(Math.max(0, RULES.lives - g.points[1]))}`,
      `${o.scoreLabel}  ${g.score}`,
      `${o.bestLabel}  ${Math.max(o.best, g.score)}`,
    ];
    lines.forEach((line, i) =>
      text(
        ctx,
        line,
        X(RULES.inset + RULES.paddleW) + 14,
        T.y + u - 24 * (lines.length - i) - 8,
        COLORS.hud,
        "700 17px 'Inter', system-ui, sans-serif",
        'left',
      ),
    );
  }

  // raquetes
  for (const side of [0, 1] as Side[]) {
    const p = g.paddles[side];
    const x = side === 0 ? RULES.inset : g.aspect - RULES.inset - RULES.paddleW;
    drawPaddle(ctx, { x: X(x), y: Y(p.y - p.h / 2), width: RULES.paddleW * u, height: p.h * u }, side);
  }

  // a lobeira, com rastro quando está com efeito
  const b = g.ball;
  const r = RULES.ballR * u;
  if (g.stage === 'rally' && Math.abs(b.spin) > 0.2) {
    for (let i = 1; i <= 4; i++) {
      ctx.globalAlpha = 0.18 / i;
      ctx.beginPath();
      ctx.arc(X(b.x - b.vx * 0.025 * i), Y(b.y - b.vy * 0.025 * i), r, 0, Math.PI * 2);
      ctx.fillStyle = FRUIT;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (g.phase === 'playing' || g.phase === 'paused') {
    drawFruit(ctx, X(b.x), Y(b.y), r, b.angle);
  }

  if (g.phase !== 'playing') {
    return;
  }
  const cy = T.y + u * 0.5;
  if (g.stage === 'serve' && g.points[0] + g.points[1] === 0) {
    fitted(ctx, t.serve, T.x + T.width / 2, cy - u * 0.15, T.width * 0.5, u * 0.12, '#ffd27a');
  } else if (g.stage === 'point' && g.lastPoint !== null) {
    const w = g.lastPoint;
    const who = g.mode === 'solo' && w === 0 ? null : names[w];
    fitted(ctx, t.point(who), T.x + T.width / 2, cy - u * 0.15, T.width * 0.7, u * 0.12, TEAM[w]);
  } else if (g.stage === 'rally' && g.rally >= 3) {
    fitted(
      ctx,
      `${t.hud.rally} ${g.rally}`,
      T.x + T.width / 2,
      T.y + u * 0.94,
      T.width * 0.3,
      26,
      COLORS.dim,
    );
  }
}
