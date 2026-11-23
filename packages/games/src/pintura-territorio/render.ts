// Desenho da Pintura de Território: o véu é quase opaco e o que você abriu fica sem
// nada, então é a figura escondida (o cenário colorido do portal, atrás do canvas
// transparente) que aparece.
import {
  BANNER_FONT,
  COLORS,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  outlined,
  PLAYER,
  playerStroke,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, idx, OPEN, RULES, share, TRAIL, VEIL } from './engine';
import type { PinturaText } from './text';

const VEIL_COLOR = 'rgba(10, 16, 44, 0.9)';
const EDGE = 'rgba(125, 249, 255, 0.75)';
const TRAIL_COLOR = '#ffd27a';
const ENEMY = '#ff5a6e';
const HUNTER = '#ff9f43';

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    best: number;
    width: number;
    height: number;
    layout: ArenaLayout;
    t: PinturaText;
    common: CommonText;
    herX: number;
  },
) {
  const { layout, width, height, t, common } = o;
  const C = RULES.cell;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  // o que sobra além da grade também é véu de fora; fica aberto
  if (g.reveal <= 0) {
    ctx.fillStyle = VEIL_COLOR;
    for (let cy = 0; cy < g.rows; cy++) {
      let run = -1;
      for (let cx = 0; cx <= g.cols; cx++) {
        const veil = cx < g.cols && g.cells[idx(g, cx, cy)] !== OPEN;
        if (veil && run < 0) {
          run = cx;
        } else if (!veil && run >= 0) {
          ctx.fillRect(run * C, cy * C, (cx - run) * C, C);
          run = -1;
        }
      }
    }
    // margem do véu
    ctx.fillStyle = EDGE;
    for (let cy = 0; cy < g.rows; cy++) {
      for (let cx = 0; cx < g.cols; cx++) {
        if (g.cells[idx(g, cx, cy)] !== VEIL) {
          continue;
        }
        if (cx > 0 && g.cells[idx(g, cx - 1, cy)] === OPEN) ctx.fillRect(cx * C - 1, cy * C, 2, C);
        if (cx < g.cols - 1 && g.cells[idx(g, cx + 1, cy)] === OPEN)
          ctx.fillRect((cx + 1) * C - 1, cy * C, 2, C);
        if (cy > 0 && g.cells[idx(g, cx, cy - 1)] === OPEN) ctx.fillRect(cx * C, cy * C - 1, C, 2);
        if (cy < g.rows - 1 && g.cells[idx(g, cx, cy + 1)] === OPEN)
          ctx.fillRect(cx * C, (cy + 1) * C - 1, C, 2);
      }
    }
    // rastro
    ctx.fillStyle = TRAIL_COLOR;
    for (const i of g.trail) {
      if (g.cells[i] === TRAIL) {
        ctx.fillRect((i % g.cols) * C + 3, Math.floor(i / g.cols) * C + 3, C - 6, C - 6);
      }
    }
    for (const e of g.enemies) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, RULES.enemyRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 90, 110, 0.35)';
      ctx.fill();
      outlined(ctx, ENEMY, 3);
    }
    for (const h of g.hunters) {
      const x = (h.cx + 0.5) * C;
      const y = (h.cy + 0.5) * C;
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x, y + 9);
      ctx.lineTo(x - 9, y);
      ctx.closePath();
      outlined(ctx, HUNTER, 3);
    }
    if (g.phase !== 'start') {
      const px = (g.cx + 0.5) * C;
      const py = (g.cy + 0.5) * C;
      const blink = g.grace > 0 && Math.floor(g.time * 10) % 2 === 0;
      if (!blink) {
        drawPlayerHalo(ctx, px, py, 18);
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        playerStroke(ctx);
      }
    }
  }
  ctx.restore();
  if (g.reveal > 0) {
    text(
      ctx,
      t.hud.revealed,
      o.herX > width / 2 ? width * 0.3 : width * 0.7,
      height * 0.42,
      PLAYER.stroke,
      BANNER_FONT,
      'center',
    );
  } else if (g.phase === 'playing') {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  const percent = Math.floor(share(g) * 100);
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`],
    [
      `${t.hud.opened}  ${percent}% / ${Math.round(RULES.target * 100)}%`,
      percent >= RULES.target * 100 ? PLAYER.stroke : COLORS.hud,
    ],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
}
