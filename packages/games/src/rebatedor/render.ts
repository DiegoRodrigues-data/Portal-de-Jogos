// Desenho do Rebatedor num canvas 2D, um quadro por vez, sobre a área de trabalho
// inteira (sem moldura; ela é desenhada por cima, e a bola quica nela). Blocos com
// uma cor por fileira (de baixo para cima: verde, lima, amarelo, laranja, coral,
// rosa, lilás, azul), os resistentes com um friso claro e rachados depois do
// primeiro toque; a raquete ciano, a bola branca, faíscas rosa quando bate nela.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HUD_FONT,
  HudLine,
  outlined,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Brick, Game, RULES, Spark } from './engine';
import type { RebatedorText } from './text';

const TIER_COLORS = ['#7dffb2', '#c8f56a', '#ffe066', '#ffb347', '#ff7f6b', '#ff5fa2', '#c792ff', '#8fa8ff'];
const BALL = '#ffffff';
const LOST = '#ff5a6e';
const HER = '#ff9ed2';

const tierColor = (tier: number) =>
  tier === -2 ? HER : tier < 0 ? LOST : TIER_COLORS[tier % TIER_COLORS.length];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBrick(ctx: CanvasRenderingContext2D, b: Brick) {
  const color = tierColor(b.tier);
  const cracked = b.maxHp > 1 && b.hp < b.maxHp;
  roundRect(ctx, b.x, b.y, b.width, b.height, 3);
  ctx.globalAlpha = b.flash > 0 ? 0.85 : cracked ? 0.22 : 0.4;
  ctx.fillStyle = b.flash > 0 ? '#ffffff' : color;
  ctx.fill();
  ctx.globalAlpha = 1;
  outlined(ctx, color, 1.5);
  if (b.maxHp > 1) {
    // resistente: friso claro por dentro
    roundRect(ctx, b.x + 3.5, b.y + 3.5, b.width - 7, b.height - 7, 2);
    ctx.strokeStyle = cracked ? 'rgba(232, 246, 255, 0.35)' : 'rgba(232, 246, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (cracked) {
    // rachadura em zigue-zague, sempre a mesma para cada bloco
    const n = 5;
    const lean = (b.col + b.row) % 2 === 0 ? 1 : -1;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = b.x + b.width * (0.2 + (0.6 * i) / n);
      const y = b.y + b.height * (i % 2 === 0 ? 0.25 : 0.75) + lean * (i - n / 2);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.moveTo(b.x + b.width * 0.5, b.y + b.height * 0.3);
    ctx.lineTo(b.x + b.width * (0.5 + 0.12 * lean), b.y + 1);
    outlined(ctx, '#e8f6ff', 1);
  }
}

function drawPaddle(ctx: CanvasRenderingContext2D, g: Game) {
  const p = g.paddle;
  roundRect(ctx, p.x - p.width / 2, p.y, p.width, p.height, p.height / 2);
  playerStroke(ctx, 2.5);
  // marca do centro: dali a bola sobe reta
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 3);
  ctx.lineTo(p.x, p.y + p.height - 3);
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawBall(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.ball;
  // rastro curto atrás da bola solta
  if (!b.stuck) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = b.radius * 1.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // a bola é o que o olho segue: halo e brilho como o jogador
  drawPlayerHalo(ctx, b.x, b.y, b.radius * 3.2);
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  playerStroke(ctx, 2, BALL, BALL);
}

/** `t`/`common`: textos no idioma em uso (text.ts, shared/text.ts). */
export type DrawOptions = {
  stars: Star[];
  best: number;
  layout: ArenaLayout;
  t: RebatedorText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, width: number, height: number, o: DrawOptions) {
  const { arena, hud } = o.layout;
  const { t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  if (g.phase === 'start') {
    return;
  }

  ctx.save();
  ctx.translate(arena.x, arena.y);
  ctx.beginPath();
  ctx.rect(0, 0, g.width, g.height);
  ctx.clip(); // em monitor ultrawide a arena não chega às bordas da janela
  for (const b of g.bricks) {
    drawBrick(ctx, b);
  }
  drawSparks(ctx, g.sparks, (s) => tierColor((s as Spark).tier));
  drawPaddle(ctx, g);
  if (g.phase !== 'over') {
    drawBall(ctx, g);
  }
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    text(ctx, p.cleared ? `${t.hud.cleared} ${p.text}` : p.text, p.x, p.y, '#ffd27a', HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
  if (g.phase === 'playing') {
    const since = g.time - g.levelAt;
    if (since < RULES.bannerTime) {
      ctx.globalAlpha = Math.min(1, (RULES.bannerTime - since) / 0.6);
      text(
        ctx,
        `${t.hud.stage} ${g.level}`,
        g.free.x + g.free.width / 2,
        g.height * 0.55,
        COLORS.ship,
        BANNER_FONT,
        'center',
      );
      ctx.globalAlpha = 1;
    }
    if (g.ball.stuck && Math.floor(g.time * 2.5) % 2 === 0) {
      text(ctx, t.hud.launchHint, g.paddle.x, g.paddle.y - 46 * g.scale, COLORS.dim, HUD_FONT, 'center');
    }
  }
  ctx.restore();

  const lines: HudLine[] = [
    [`${common.hud.score} ${g.score}`],
    [
      `${common.hud.lives} ${'● '.repeat(Math.max(0, g.lives))}${'○ '.repeat(Math.max(0, RULES.lives - g.lives))}`.trim(),
      LOST,
    ],
    [`${t.hud.stage} ${g.level} · ${t.hud.bricks} ${g.bricks.length}/${g.bricksTotal}`, TIER_COLORS[0]],
  ];
  if (g.chain >= 2) {
    lines.push([`${t.hud.chain} x${g.chain}`, '#ffd27a']);
  }
  lines.push([common.phase[g.phase], COLORS.dim]);
  if (o.best > 0) {
    lines.push([`${common.hud.best} ${o.best}`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
