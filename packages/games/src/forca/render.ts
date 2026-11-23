// Desenho da Forca dos Balões: véu translúcido, o buquê de balões preso na Lumi, a palavra e
// o teclado no espaço livre. As letras já usadas ficam apagadas; a tecla sob o mouse tem
// o visual de jogador.
import {
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Category, Game, isRevealed, RULES, Scene, wordCells } from './engine';
import type { ForcaText } from './text';

const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const BALLOON_COLORS = ['#ff6b81', '#ffb347', '#ffe066', '#6ee7a8', '#7db8ff', '#c79bff', '#ff8ad4'];
const GOOD = '#6ee7a8';
const BAD = '#ff5a6e';
const REPEAT = '#ffd27a';

/** Balanço do balão: fase diferente para cada um, sem sair da folga da geometria. */
const bobOf = (i: number, time: number) => Math.sin(time * 1.4 + i * 1.9) * RULES.bob;

function drawBalloon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.92, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  outlined(ctx, 'rgba(255, 255, 255, 0.6)', 1.5);
  // nó
  ctx.beginPath();
  ctx.moveTo(x - r * 0.1, y + r + r * 0.18);
  ctx.lineTo(x, y + r - r * 0.02);
  ctx.lineTo(x + r * 0.1, y + r + r * 0.18);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  // reflexo
  ctx.beginPath();
  ctx.ellipse(x - r * 0.32, y - r * 0.38, r * 0.18, r * 0.28, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();
}

function drawBouquet(ctx: CanvasRenderingContext2D, g: Game, s: Scene) {
  const inflate =
    g.stage === 'guess' && g.phase !== 'start' ? Math.min(1, g.wordTime / RULES.inflateTime) : 1;
  // os barbantes passam por baixo dos balões e somem atrás dela
  s.balloons.forEach((b, i) => {
    if (i >= g.balloons) {
      return;
    }
    const y = b.y + bobOf(i, g.time);
    ctx.beginPath();
    ctx.moveTo(b.x, y + b.r * inflate);
    ctx.quadraticCurveTo(b.x, (y + s.anchor.y) / 2, s.anchor.x, s.anchor.y);
    outlined(ctx, 'rgba(232, 246, 255, 0.75)', 1.2);
  });
  s.balloons.forEach((b, i) => {
    if (i < g.balloons) {
      drawBalloon(ctx, b.x, b.y + bobOf(i, g.time), b.r * inflate, BALLOON_COLORS[i % BALLOON_COLORS.length]);
    }
  });
  // estouro: um anel que abre e cacos em volta
  for (const p of g.pops) {
    const b = s.balloons[p.index];
    const t = 1 - p.ttl / RULES.popTime;
    const color = BALLOON_COLORS[p.index % BALLOON_COLORS.length];
    ctx.globalAlpha = 1 - t;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * (0.5 + t * 0.7), 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let a = 0; a < 8; a++) {
      const angle = (a / 8) * Math.PI * 2;
      const d = b.r * (0.6 + t * 0.7);
      ctx.fillStyle = color;
      ctx.fillRect(b.x + Math.cos(angle) * d - 2, b.y + Math.sin(angle) * d - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }
}

function drawWord(ctx: CanvasRenderingContext2D, g: Game, s: Scene) {
  const cells = wordCells(s, g.shown.length);
  g.shown.forEach((char, i) => {
    const c = cells[i];
    const cx = c.x + c.width / 2;
    const revealed = isRevealed(g, i);
    const missed = g.stage === 'lost' && !g.tried.has(g.plain[i]);
    const color = missed ? BAD : g.stage === 'solved' ? GOOD : COLORS.hud;
    if (revealed) {
      const font = `700 ${Math.round(Math.min(c.width * 0.85, 46))}px ${MONO}`;
      text(ctx, char, cx, c.y + 10, color, font, 'center');
    }
    ctx.beginPath();
    ctx.moveTo(c.x + 2, c.y + c.height - 6);
    ctx.lineTo(c.x + c.width - 2, c.y + c.height - 6);
    outlined(ctx, color, 3);
  });
}

function drawKey(
  ctx: CanvasRenderingContext2D,
  b: Box,
  label: string,
  o: { tried: boolean | undefined; flash: string | null; hover: boolean; font: string },
) {
  const dimmed = o.tried !== undefined && !o.flash;
  const hover = o.hover && o.tried === undefined;
  if (hover) {
    drawPlayerHalo(ctx, b.x + b.width / 2, b.y + b.height / 2, b.width);
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.width, b.height, 8);
    playerStroke(ctx);
  } else {
    ctx.save();
    if (o.flash) {
      ctx.shadowColor = o.flash;
      ctx.shadowBlur = 22;
    }
    ctx.globalAlpha = dimmed ? 0.35 : 1;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.width, b.height, 8);
    ctx.fillStyle = o.flash ?? 'rgba(8, 12, 34, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = o.tried === true ? GOOD : o.tried === false ? BAD : 'rgba(232, 246, 255, 0.45)';
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = dimmed ? 0.45 : 1;
  ctx.font = o.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.flash ? '#06122a' : hover ? PLAYER.core : COLORS.hud;
  ctx.fillText(label, b.x + b.width / 2, b.y + b.height / 2 + 1);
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
    scene: Scene;
    hover: string | null;
    hoverPause: boolean;
    categories: Record<Category, string>;
    t: ForcaText;
    common: CommonText;
  },
) {
  const { t, common, layout, scene: s, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, 0);
  drawBouquet(ctx, g, s);
  if (g.phase !== 'start' && g.entry) {
    const cx = s.column.x + s.column.width / 2;
    const label = g.stage === 'solved' ? t.solved : t.hint(o.categories[g.entry.category], g.plain.length);
    text(ctx, label, cx, s.hintY + 4, g.stage === 'solved' ? GOOD : COLORS.dim, `600 18px ${MONO}`, 'center');
    drawWord(ctx, g, s);
  }
  if (g.phase === 'playing' || g.phase === 'paused') {
    const font = `700 ${Math.round((s.keys[0]?.height ?? 40) * 0.42)}px ${MONO}`;
    for (const k of s.keys) {
      const flash =
        g.flash?.letter === k.letter
          ? g.flash.kind === 'right'
            ? GOOD
            : g.flash.kind === 'wrong'
              ? BAD
              : REPEAT
          : null;
      drawKey(ctx, k, k.letter, {
        tried: g.tried.get(k.letter),
        flash,
        hover: g.phase === 'playing' && o.hover === k.letter,
        font,
      });
    }
    drawKey(ctx, s.pause, t.pauseButton, {
      tried: undefined,
      flash: null,
      hover: g.phase === 'playing' && o.hoverPause,
      font: `600 14px ${MONO}`,
    });
  }
  ctx.restore();
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${t.hud.words}  ${g.words}`, PLAYER.stroke],
    [`${common.hud.score}  ${g.score}`],
    [`${t.hud.balloons}  ${g.balloons}/${RULES.balloons}`],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best, g.words)}`, COLORS.dim],
  ]);
}
