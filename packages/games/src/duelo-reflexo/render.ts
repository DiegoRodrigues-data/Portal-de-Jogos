// Desenho do Duelo de Reflexo: véu translúcido, placar de duelos, o estado, a barra e o
// gatilho (o jogador). No sinal, a tela inteira muda de cor e o JÁ! ocupa o espaço livre.
import {
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  HudLine,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { DuelLayout, duelLayoutOn, DuelResult, Game, RULES } from './engine';
import type { DueloText } from './text';

const FONT = 'ui-monospace, Menlo, Consolas, monospace';
const SIGNAL_BG = 'rgba(255, 214, 40, 0.94)';
const SIGNAL_INK = '#0b1030';
const WAIT = '#ff8a9a';
const BLUFF = '#ffd27a';
const WON = PLAYER.stroke;
const LOST = '#ff5a6e';
const HER = '#ffd27a';
const TRACK = 'rgba(232, 246, 255, 0.18)';
const PIP = 14;

const toMs = (seconds: number) => Math.round(seconds * 1000);

/** Texto centrado no ponto, do maior tamanho que caiba em `maxWidth` sem passar de `maxPx`. */
function fitted(
  ctx: CanvasRenderingContext2D,
  value: string,
  cx: number,
  cy: number,
  maxWidth: number,
  maxPx: number,
  color: string,
  outline = COLORS.outline,
  weight = 800,
) {
  ctx.font = `${weight} 100px ${FONT}`;
  const px = Math.min(maxPx, (100 * maxWidth) / Math.max(1, ctx.measureText(value).width));
  ctx.font = `${weight} ${px}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, px * 0.07);
  ctx.strokeStyle = outline;
  ctx.strokeText(value, cx, cy);
  ctx.fillStyle = color;
  ctx.fillText(value, cx, cy);
}

/** "VOCÊ 3 × 2 NOME" e uma bolinha por duelo decidido (os mais recentes, se não couberem). */
function drawScore(ctx: CanvasRenderingContext2D, g: Game, b: Box, you: string, her: string, ink: string) {
  const line = `${you.toUpperCase()}  ${g.won} × ${g.history.length - g.won}  ${her.toUpperCase()}`;
  fitted(ctx, line, b.x + b.width / 2, b.y + b.height * 0.32, b.width, Math.min(46, b.height * 0.5), ink);
  const shown = g.history.slice(-Math.floor(b.width / PIP));
  const start = b.x + b.width / 2 - ((shown.length - 1) * PIP) / 2;
  shown.forEach((h, i) => {
    ctx.beginPath();
    ctx.arc(start + i * PIP, b.y + b.height * 0.8, 5, 0, Math.PI * 2);
    ctx.fillStyle = h === 'won' ? WON : LOST;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();
  });
}

/** A barra da espera: um trecho vai e volta, sem dizer nada sobre quando vem o sinal. */
function drawWaitBar(ctx: CanvasRenderingContext2D, g: Game, b: Box) {
  const h = Math.min(14, b.height * 0.2);
  const y = b.y + (b.height - h) / 2;
  ctx.fillStyle = TRACK;
  ctx.fillRect(b.x, y, b.width, h);
  const seg = b.width * 0.16;
  ctx.fillStyle = WAIT;
  ctx.fillRect(b.x + (b.width - seg) * (0.5 + 0.5 * Math.sin(g.time * 2.2)), y, seg, h);
}

/** Com o sinal na tela, a barra enche com o relógio do duelo. */
function drawClockBar(ctx: CanvasRenderingContext2D, g: Game, b: Box) {
  const h = Math.min(22, b.height * 0.3);
  const y = b.y + (b.height - h) / 2;
  ctx.fillStyle = 'rgba(11, 16, 48, 0.25)';
  ctx.fillRect(b.x, y, b.width, h);
  ctx.fillStyle = SIGNAL_INK;
  ctx.fillRect(b.x, y, b.width * Math.min(1, g.clock / RULES.barScale), h);
}

/** Uma linha do resultado: nome e tempo em cima, a barra do tempo embaixo. */
function drawTimeRow(
  ctx: CanvasRenderingContext2D,
  b: Box,
  label: string,
  value: string,
  seconds: number | null,
  color: string,
) {
  const font = `700 ${Math.round(Math.min(22, b.height * 0.42))}px ${FONT}`;
  text(ctx, label, b.x, b.y, color, font, 'left');
  text(ctx, value, b.x + b.width, b.y, color, font, 'right');
  const h = Math.max(8, b.height * 0.2);
  const y = b.y + b.height - h - 4;
  ctx.fillStyle = TRACK;
  ctx.fillRect(b.x, y, b.width, h);
  if (seconds !== null) {
    ctx.fillStyle = color;
    ctx.fillRect(b.x, y, b.width * Math.min(1, seconds / RULES.barScale), h);
  }
}

function yourTime(r: DuelResult, t: DueloText) {
  if (r.earlyBy !== null) {
    return t.early(toMs(r.earlyBy));
  }
  return r.you === null ? t.noPress : t.ms(toMs(r.you));
}

function drawResult(ctx: CanvasRenderingContext2D, r: DuelResult, d: DuelLayout, t: DueloText, name: string) {
  const won = r.outcome === 'won';
  const cx = d.state.x + d.state.width / 2;
  const cy = d.state.y + d.state.height / 2;
  fitted(ctx, t.outcome[r.outcome](name), cx, cy, d.state.width, d.state.height * 0.34, won ? WON : LOST);
  if (won) {
    fitted(
      ctx,
      `+${r.points}`,
      cx,
      cy + d.state.height * 0.3,
      d.state.width,
      d.state.height * 0.14,
      COLORS.hud,
    );
  }
  const row = d.bar.height / 2;
  drawTimeRow(ctx, { ...d.bar, height: row }, t.you, yourTime(r, t), r.you, won ? WON : LOST);
  drawTimeRow(ctx, { ...d.bar, y: d.bar.y + row, height: row }, name, t.ms(toMs(r.her)), r.her, HER);
}

/** O gatilho: o jogador, com o visual comum; pisca ao apertar, fica vermelho se você perdeu. */
function drawTrigger(ctx: CanvasRenderingContext2D, g: Game, b: Box, t: DueloText, ink: string) {
  const r = Math.min(46, b.height * 0.36);
  const cx = b.x + b.width / 2;
  const cy = b.y + r + 4;
  const lost = g.stage === 'result' && g.last !== null && g.last.outcome !== 'won';
  drawPlayerHalo(ctx, cx, cy, r * 2.1);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  playerStroke(ctx, 3.5, PLAYER.fill, lost ? LOST : PLAYER.stroke);
  ctx.beginPath();
  ctx.arc(cx, cy, g.pressTtl > 0 ? r * 0.8 : r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
  text(ctx, t.trigger, cx, cy + r + 8, ink, `600 13px ${FONT}`, 'center');
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    bestDuels: number;
    bestMs: number | null;
    width: number;
    height: number;
    layout: ArenaLayout;
    name: string;
    t: DueloText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height, name } = o;
  drawBackdrop(ctx, width, height, o.stars);
  const playing = g.phase === 'playing';
  const signal = playing && g.stage === 'signal';
  if (signal) {
    // a tela toda, por trás dela também: impossível de perder
    ctx.fillStyle = SIGNAL_BG;
    ctx.fillRect(0, 0, width, height);
  }
  const d = duelLayoutOn(layout.arena.width, height, layout.her, layout.free, layout.hudBox);
  const ink = signal ? SIGNAL_INK : COLORS.hud;
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  if (signal) {
    const top = d.score.y;
    const bottom = d.state.y + d.state.height;
    fitted(
      ctx,
      t.signal,
      d.state.x + d.state.width / 2,
      (top + bottom) / 2,
      d.state.width,
      bottom - top,
      SIGNAL_INK,
      'rgba(255, 255, 255, 0.9)',
      900,
    );
    drawClockBar(ctx, g, d.bar);
  } else {
    drawScore(ctx, g, d.score, t.you, name, ink);
    if (playing && g.stage === 'wait') {
      const cx = d.state.x + d.state.width / 2;
      const cy = d.state.y + d.state.height * 0.45;
      fitted(ctx, t.wait, cx, cy, d.state.width * 0.7, d.state.height * 0.26, WAIT);
      if (g.bluffTtl > 0) {
        ctx.globalAlpha = Math.min(1, g.bluffTtl / (RULES.bluffShow * 0.5));
        fitted(
          ctx,
          t.bluff,
          cx,
          cy + d.state.height * 0.28,
          d.state.width * 0.3,
          24,
          BLUFF,
          COLORS.outline,
          600,
        );
        ctx.globalAlpha = 1;
      }
      drawWaitBar(ctx, g, d.bar);
    } else if (playing && g.last) {
      drawResult(ctx, g.last, d, t, name);
    }
  }
  drawTrigger(ctx, g, d.trigger, t, ink);
  ctx.restore();
  const reaction = [o.bestMs, g.bestReaction === null ? null : toMs(g.bestReaction)].filter(
    (v): v is number => v !== null,
  );
  const lines: HudLine[] = [
    [`${t.hud.duels}  ${g.won}`, ink],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`, ink],
    [`${common.hud.score}  ${g.score}`, ink],
    [`${common.hud.best}  ${Math.max(o.bestDuels, g.won)}`, ink],
    [`${t.hud.reaction}  ${reaction.length > 0 ? t.ms(Math.min(...reaction)) : '—'}`, ink],
  ];
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, lines);
}
