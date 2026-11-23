// Desenho do Limpa-Tela: véu translúcido, bolhas, estrela, a cadeia que o cursor vai
// disparar (anéis e o tamanho, para dar para escolher), estouros e o cursor do jogador.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  HUD_FONT,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Bubble, bubbleAt, chainFrom, Game, RULES, STAR } from './engine';
import type { LimpaTelaText } from './text';

/** Cores das bolhas: tons e claridades bem diferentes, e nenhuma é o ciano do jogador. */
const PALETTE = ['#ff5d73', '#ffd23f', '#5be36f', '#5a8bff', '#d57bff'];
const STAR_COLOR = '#fff3a8';
const COMBO = '#ffd27a';
const AIM = '#ffffff';
/** Abaixo disto, a bolha desbota ao chegar ao topo. */
const FADE_ZONE = 70;
const GROW_TIME = 0.3;

const colorOf = (color: number) => (color === STAR ? STAR_COLOR : PALETTE[color]);

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = spin + (i * Math.PI) / 5;
    const d = i % 2 === 0 ? r : r * 0.48;
    ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  ctx.closePath();
}

function drawBubble(ctx: CanvasRenderingContext2D, b: Bubble, time: number) {
  const grow = Math.min(1, b.age / GROW_TIME);
  const fade = Math.max(0, Math.min(1, (b.y - b.r) / FADE_ZONE));
  const r = b.r * grow * (b.chain ? 1.15 : 1);
  const color = colorOf(b.color);
  ctx.globalAlpha = fade;
  if (b.color === STAR) {
    ctx.save();
    ctx.shadowColor = STAR_COLOR;
    ctx.shadowBlur = 18;
    starPath(ctx, b.x, b.y, r * (1.1 + Math.sin(time * 4) * 0.08), time * 0.8);
    ctx.fillStyle = STAR_COLOR;
    ctx.fill();
    ctx.restore();
    outlined(ctx, '#ffb347', 2);
  } else {
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fillStyle = b.chain ? '#ffffff' : color;
    ctx.globalAlpha = fade * (b.chain ? 0.8 : 0.42);
    ctx.fill();
    ctx.globalAlpha = fade;
    outlined(ctx, color, 3);
    // o brilho de bolha de sabão
    ctx.beginPath();
    ctx.arc(b.x - r * 0.35, b.y - r * 0.38, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBursts(ctx: CanvasRenderingContext2D, g: Game) {
  for (const b of g.bursts) {
    const life = b.ttl / RULES.fxLife;
    const spread = b.r * (1 + (1 - life) * 1.3);
    ctx.globalAlpha = life;
    ctx.beginPath();
    ctx.arc(b.x, b.y, spread, 0, Math.PI * 2);
    ctx.strokeStyle = colorOf(b.color);
    ctx.lineWidth = 3 * life + 0.5;
    ctx.stroke();
    ctx.fillStyle = colorOf(b.color);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + b.r;
      ctx.beginPath();
      ctx.arc(
        b.x + Math.cos(a) * spread * 1.25,
        b.y + Math.sin(a) * spread * 1.25,
        3 * life + 1,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** A cadeia que sairia daqui: anéis nas bolhas e, para a estrela, o alcance dela. */
function drawAim(ctx: CanvasRenderingContext2D, g: Game, target: Bubble) {
  const chain = chainFrom(g, target);
  if (target.color === STAR) {
    ctx.beginPath();
    ctx.arc(target.x, target.y, RULES.starRadius, 0, Math.PI * 2);
    ctx.setLineDash([8, 8]);
    outlined(ctx, STAR_COLOR, 1.5);
    ctx.setLineDash([]);
  }
  for (const b of chain) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = AIM;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (chain.length > 1) {
    const big = chain.length >= RULES.comboAt;
    text(
      ctx,
      `×${chain.length}`,
      g.cx + 22,
      g.cy - 34,
      big ? COMBO : COLORS.hud,
      big ? BANNER_FONT : HUD_FONT,
      'left',
    );
  }
}

/** O cursor: mira com o visual comum do jogador; no intervalo fica apagado e um anel mostra a recarga. */
function drawCursor(ctx: CanvasRenderingContext2D, g: Game) {
  if (g.cooldown > 0) {
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - g.cooldown / g.cooldownFull));
    outlined(ctx, PLAYER.stroke, 3);
  }
  ctx.globalAlpha = g.cooldown > 0 ? 0.5 : 1;
  drawPlayerHalo(ctx, g.cx, g.cy, 34);
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, 13, 0, Math.PI * 2);
  playerStroke(ctx, 2.5, null);
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(g.cx + dx * 13, g.cy + dy * 13);
    ctx.lineTo(g.cx + dx * 21, g.cy + dy * 21);
    playerStroke(ctx, 2.5, null);
  }
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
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
    herX: number;
    t: LimpaTelaText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height, herX } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  for (const b of g.bubbles) {
    drawBubble(ctx, b, g.time);
  }
  drawBursts(ctx, g);
  for (const p of g.popups) {
    ctx.globalAlpha = Math.min(1, p.ttl / 0.3);
    if (p.big) {
      text(ctx, `×${p.value}`, p.x, p.y, COMBO, BANNER_FONT, 'center');
    } else {
      text(ctx, `+${p.value}`, p.x, p.y, COLORS.hud, HUD_FONT, 'center');
    }
  }
  ctx.globalAlpha = 1;
  if (g.phase === 'playing') {
    const target = bubbleAt(g, g.cx, g.cy);
    if (target) {
      drawAim(ctx, g, target);
    }
    drawCursor(ctx, g);
  }
  ctx.restore();

  if (g.phase !== 'start') {
    drawBanner(ctx, t.hud.banner, width, height, herX, g.time);
  }
  if (g.levelFlash > 0) {
    ctx.globalAlpha = Math.min(1, g.levelFlash / 0.5);
    text(
      ctx,
      t.hud.more,
      layout.arena.x + layout.free.x + layout.free.width / 2,
      height * 0.46,
      COMBO,
      BANNER_FONT,
      'center',
    );
    ctx.globalAlpha = 1;
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.time}  ${Math.ceil(g.timeLeft)} s`, g.timeLeft <= 10 ? COMBO : undefined],
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.level}  ${g.level}`],
    [`${t.hud.chain}  ${g.bestChain}`],
    ...(o.best > 0 ? ([[`${common.hud.best}  ${o.best}`, COLORS.dim]] as [string, string][]) : []),
  ]);
}
