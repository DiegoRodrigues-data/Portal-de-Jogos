// Desenho do Esconde-Esconde: caixas e baús sobre o véu, uma penumbra com o círculo da
// lanterna aberto nela, o balãozinho da pista e o placar.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HudLine,
  HUD_FONT,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { centerOf, Game, Hideout, hideoutAt, HINTS, RULES, spotFor } from './engine';
import type { EscondeText } from './text';

/** Cor de cada pista, do gelo ao fogo. */
const HINT_COLORS = ['#a9e6ff', '#5fb0ff', '#ffd27a', '#ff9a4a', '#ff4d4d'];
const WOOD = { crate: '#a9773f', chest: '#8a4f2b', dark: '#4a2d16', band: '#d9b45a' };
const GOLD = '#ffe08a';
const DANGER = '#ff6b6b';
const INTERIOR = '#1a0f08';
const SPARK_COLORS = [GOLD, '#ff9a4a', PLAYER.stroke];

function drawHideout(
  ctx: CanvasRenderingContext2D,
  h: Hideout,
  selected: boolean,
  glow: boolean,
  pop: number,
) {
  const { x, y, width: w, height: b } = h;
  ctx.save();
  // cresce a partir do pé ao surgir
  ctx.translate(x + w / 2, y + b);
  ctx.scale(pop, pop);
  ctx.translate(-w / 2, -b);
  if (glow) {
    const g = ctx.createRadialGradient(w / 2, b / 2, 0, w / 2, b / 2, w);
    g.addColorStop(0, 'rgba(255, 224, 138, 0.75)');
    g.addColorStop(1, 'rgba(255, 224, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, b / 2, w, 0, Math.PI * 2);
    ctx.fill();
  }
  const lidH = b * 0.32;
  // corpo
  ctx.beginPath();
  ctx.roundRect(0, lidH, w, b - lidH, 4);
  ctx.fillStyle = h.kind === 'crate' ? WOOD.crate : WOOD.chest;
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = WOOD.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (h.kind === 'crate') {
    // tábuas em X
    ctx.moveTo(4, lidH + 4);
    ctx.lineTo(w - 4, b - 4);
    ctx.moveTo(w - 4, lidH + 4);
    ctx.lineTo(4, b - 4);
  } else {
    ctx.moveTo(0, lidH + (b - lidH) * 0.5);
    ctx.lineTo(w, lidH + (b - lidH) * 0.5);
  }
  ctx.stroke();
  if (h.kind === 'chest') {
    ctx.fillStyle = WOOD.band;
    ctx.fillRect(w * 0.14, lidH, w * 0.08, b - lidH);
    ctx.fillRect(w * 0.78, lidH, w * 0.08, b - lidH);
  }
  // tampa: gira para trás, achatando e subindo; embaixo dela aparece o oco
  const lift = h.lid;
  const hinge = lidH * (1 - lift);
  const lidHeight = lidH * (1 - lift * 0.55);
  if (lift > 0) {
    ctx.fillStyle = INTERIOR;
    ctx.fillRect(3, hinge, w - 6, lift * lidH + (b - lidH) * 0.2);
  }
  ctx.beginPath();
  ctx.roundRect(
    -2,
    hinge - lidHeight,
    w + 4,
    lidHeight,
    h.kind === 'chest' ? [lidHeight * 0.45, lidHeight * 0.45, 3, 3] : 3,
  );
  ctx.fillStyle = h.kind === 'crate' ? '#bd8a4e' : '#9c5c33';
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (h.kind === 'chest' && lift < 0.5) {
    ctx.fillStyle = WOOD.band;
    ctx.fillRect(w * 0.44, lidH - b * 0.08, w * 0.12, b * 0.17);
  }
  if (selected) {
    ctx.beginPath();
    ctx.roundRect(-5, -5, w + 10, b + 10, 8);
    playerStroke(ctx, 2.5, null);
  }
  ctx.restore();
}

/** A lanterna: halo, círculo do facho, relógio em arco, cabo e o ponto de mira. */
function drawLamp(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number) {
  drawPlayerHalo(ctx, x, y, r);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  playerStroke(ctx, 2, null);
  if (time < 1) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, time));
    playerStroke(ctx, 3, null, time < 0.3 ? DANGER : PLAYER.stroke);
  }
  const a = Math.PI / 4;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12));
  ctx.lineTo(x + Math.cos(a) * (r + 38), y + Math.sin(a) * (r + 38));
  playerStroke(ctx, 7, null);
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  playerStroke(ctx, 2);
  ctx.beginPath();
  ctx.arc(x, y, 2, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
}

/** O balãozinho da pista, do lado da lanterna que couber na tela. */
function drawHintBubble(
  ctx: CanvasRenderingContext2D,
  value: string,
  color: string,
  lampX: number,
  lampY: number,
  r: number,
  left: number,
  right: number,
) {
  ctx.font = HUD_FONT;
  const w = ctx.measureText(value).width + 28;
  const h = 36;
  const reach = r * 0.72;
  const toRight = lampX + reach + w + 8 <= right;
  const above = lampY - reach - h - 14 >= 8;
  const bx = Math.max(left + 8, Math.min(right - w - 8, toRight ? lampX + reach : lampX - reach - w));
  const by = above ? lampY - reach - h - 10 : lampY + reach + 10;
  // a ponta sai do canto mais perto da lanterna
  const tx = Math.max(bx + 12, Math.min(bx + w - 12, lampX + (toRight ? reach * 0.6 : -reach * 0.6)));
  const ty = above ? by + h : by;
  ctx.beginPath();
  ctx.moveTo(tx - 8, ty);
  ctx.lineTo(
    lampX + (toRight ? reach * 0.55 : -reach * 0.55),
    lampY + (above ? -reach * 0.55 : reach * 0.55),
  );
  ctx.lineTo(tx + 8, ty);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 10);
  ctx.fillStyle = 'rgba(8, 12, 34, 0.92)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, value, bx + w / 2, by + 9, color, HUD_FONT, 'center');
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
    characterName: string;
    t: EscondeText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height } = o;
  const ox = layout.arena.x;
  const oy = layout.arena.y;
  const stage = g.stage;
  const lit = g.phase !== 'start' && g.phase !== 'over' && stage !== 'found';
  const r = RULES.lampRadius * g.diag;
  drawBackdrop(ctx, width, height, o.stars);

  if (g.phase !== 'start') {
    const hover = g.phase === 'playing' && stage === 'seek' ? hideoutAt(g, g.lamp.x, g.lamp.y) : -1;
    ctx.save();
    ctx.translate(ox, oy);
    g.hideouts.forEach((h, i) => {
      // na etapa `hide` eles surgem um a um
      const pop = stage === 'hide' ? Math.max(0.01, Math.min(1, (g.stageTime - i * 0.025) / 0.18)) : 1;
      drawHideout(ctx, h, i === hover, i === g.target && (g.phase === 'over' || stage === 'found'), pop);
    });
    ctx.restore();
  }

  if (lit) {
    // penumbra aberta em volta da lanterna, por cima dos esconderijos
    const lx = g.lamp.x + ox;
    const ly = g.lamp.y + oy;
    const dark = ctx.createRadialGradient(lx, ly, r * 0.8, lx, ly, r * 1.6);
    dark.addColorStop(0, 'rgba(2, 4, 14, 0)');
    dark.addColorStop(1, 'rgba(2, 4, 14, 0.55)');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);
  }

  if (g.phase !== 'start') {
    ctx.save();
    ctx.translate(ox, oy);
    drawSparks(ctx, g.sparks, (s) => SPARK_COLORS[Math.floor(s.life * 97) % SPARK_COLORS.length]);
    if (g.penalty) {
      const f = g.penalty;
      ctx.globalAlpha = Math.max(0, f.ttl / RULES.penaltyFloat);
      text(
        ctx,
        `-${RULES.wrongPenalty} s`,
        f.x,
        f.y - 26 - (RULES.penaltyFloat - f.ttl) * 50,
        DANGER,
        BANNER_FONT,
        'center',
      );
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  if (lit) {
    const lx = g.lamp.x + ox;
    const ly = g.lamp.y + oy;
    drawLamp(ctx, lx, ly, r, stage === 'seek' ? g.timeLeft / g.roundTime : 1);
    if (stage === 'seek') {
      drawHintBubble(
        ctx,
        t.hints[HINTS[g.hint]],
        HINT_COLORS[g.hint],
        lx,
        ly,
        r,
        ox,
        ox + layout.arena.width,
      );
    }
  }

  if (g.phase === 'playing' && stage === 'hide') {
    text(
      ctx,
      t.hiding(o.characterName),
      ox + layout.arena.width / 2,
      height * 0.38,
      COLORS.ship,
      BANNER_FONT,
      'center',
    );
  }
  if (g.phase === 'playing' && stage === 'found') {
    // no lado livre dela, que acabou de aparecer no esconderijo
    const spot = spotFor(g, g.target);
    const c = centerOf({ x: spot.x, y: spot.y, width: g.her.width, height: g.her.height });
    const x = c.x > g.width / 2 ? spot.x / 2 : (spot.x + g.her.width + g.width) / 2;
    text(ctx, t.found(o.characterName), ox + x, height * 0.38, GOLD, BANNER_FONT, 'center');
    text(ctx, `+${g.lastPoints}`, ox + x, height * 0.38 + 44, COLORS.ship, BANNER_FONT, 'center');
  }

  const showTime = stage === 'hide' ? g.roundTime : g.timeLeft;
  const lines: HudLine[] = [
    [
      `${common.hud.time}  ${showTime.toFixed(1)} s`,
      g.phase !== 'start' && stage === 'seek' && g.timeLeft <= RULES.tickFrom ? DANGER : undefined,
    ],
    [`${t.hud.round}  ${g.round}`],
    [`${t.hud.spots}  ${g.hideouts.length}`],
    [`${common.hud.score}  ${g.score}`],
  ];
  if (o.best > 0) {
    lines.push([`${common.hud.best}  ${o.best}`, COLORS.dim]);
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, lines);
}
