// Desenho do Cabo de Guerra: o chão de terra do Cerrado, as duas bandeiras, a corda com o
// lenço no meio, as áreas de toque de cada time (com a cor e o placar dele) e os avisos
// da rodada. Contra o Guará, a corda termina na mão dele.
import {
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  HudLine,
  outlined,
  PLAYER,
  playerStroke,
  Star,
} from '../shared/draw';
import type { Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, RULES, Side, TugLayout } from './engine';
import type { CaboText } from './text';

const FONT = "'Russo One', system-ui, sans-serif";
/** Cor de cada time: o jogador 1 com o ciano de jogador; o 2 (ou o Guará) laranja. */
export const TEAM = [PLAYER.stroke, '#ff9f43'] as const;
const TEAM_FILL = ['rgba(79, 248, 255, 0.10)', 'rgba(255, 159, 67, 0.10)'] as const;
const TEAM_FLASH = ['rgba(79, 248, 255, 0.30)', 'rgba(255, 159, 67, 0.30)'] as const;
const EARTH = 'rgba(150, 92, 48, 0.55)';
const GRASS = '#8fbf4a';
const ROPE = '#d9b77a';
const ROPE_DARK = '#8a6a3a';
const SCARF = '#ff4d6d';

/** Texto centrado do maior tamanho que caiba em `maxWidth`, até `maxPx`. */
function fitted(
  ctx: CanvasRenderingContext2D,
  value: string,
  cx: number,
  cy: number,
  maxWidth: number,
  maxPx: number,
  color: string,
) {
  ctx.font = `400 100px ${FONT}`;
  const px = Math.min(maxPx, (100 * maxWidth) / Math.max(1, ctx.measureText(value).width));
  ctx.font = `400 ${px}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, px * 0.1);
  ctx.strokeStyle = COLORS.outline;
  ctx.strokeText(value, cx, cy);
  ctx.fillStyle = color;
  ctx.fillText(value, cx, cy);
}

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, r);
}

/** Chão de terra com tufos de capim, do pé da corda para baixo. */
function drawGround(ctx: CanvasRenderingContext2D, l: TugLayout, width: number, height: number) {
  const top = l.ropeY + 46;
  ctx.fillStyle = EARTH;
  ctx.fillRect(0, top, width, height - top);
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let x = 12; x < width; x += 37) {
    const h = 9 + ((x * 7) % 11);
    ctx.beginPath();
    ctx.moveTo(x - 5, top - h * 0.6);
    ctx.lineTo(x, top + 2);
    ctx.lineTo(x + 2, top - h);
    ctx.moveTo(x + 7, top - h * 0.7);
    ctx.lineTo(x + 2, top + 2);
    ctx.stroke();
  }
}

/** Bandeirinha de um time na marca dele. */
function drawFlag(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, side: Side) {
  ctx.beginPath();
  ctx.moveTo(x, y + 44);
  ctx.lineTo(x, y - 46);
  outlined(ctx, '#f1e6cf', 3);
  const dir = side === 0 ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(x, y - 46);
  ctx.lineTo(x + dir * 30, y - 36);
  ctx.lineTo(x, y - 26);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  outlined(ctx, color, 2);
}

/** A corda trançada, com uma barriguinha que some quando ela está esticada. */
function drawRope(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, sag: number) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y + sag, x1, y);
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = ROPE;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = ROPE_DARK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
}

/** O lenço amarrado no meio da corda. */
function drawScarf(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const wave = Math.sin(time * 9) * 4;
  ctx.beginPath();
  ctx.moveTo(x - 9, y);
  ctx.lineTo(x + 9, y);
  ctx.lineTo(x + 4 + wave, y + 38);
  ctx.lineTo(x - 6 + wave, y + 30);
  ctx.closePath();
  ctx.fillStyle = SCARF;
  ctx.fill();
  outlined(ctx, '#ffd0d8', 2);
}

/** As mãos de um time na ponta da corda: o "jogador", que pisca a cada puxão. */
function drawHands(ctx: CanvasRenderingContext2D, x: number, y: number, side: Side, flash: number) {
  const r = 20 + (flash > 0 ? 5 : 0);
  if (side === 0) {
    drawPlayerHalo(ctx, x, y, r * 2.2);
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  playerStroke(ctx, 3.5, side === 0 ? PLAYER.fill : 'rgba(255, 159, 67, 0.55)', TEAM[side]);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = side === 0 ? PLAYER.core : '#fff1e0';
  ctx.fill();
}

/** Área de toque de um time: cor dele, acende a cada toque, com o convite "TOQUE!". */
function drawPad(
  ctx: CanvasRenderingContext2D,
  b: Box,
  side: Side,
  flash: number,
  label: string,
  active: boolean,
  ropeY: number,
) {
  roundRect(ctx, b, 22);
  ctx.fillStyle = flash > 0 ? TEAM_FLASH[side] : TEAM_FILL[side];
  ctx.fill();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = TEAM[side];
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  if (active) {
    // o convite fica embaixo da corda, onde cabe o dedo
    const cy = Math.min(b.y + b.height - 40, ropeY + 120);
    fitted(ctx, label, b.x + b.width / 2, cy, b.width * 0.6, flash > 0 ? 54 : 46, TEAM[side]);
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    width: number;
    height: number;
    layout: TugLayout;
    best: number;
    names: [string, string];
    t: CaboText;
    common: CommonText;
  },
) {
  const { layout: l, t, width, height, names } = o;
  drawBackdrop(ctx, width, height, o.stars);
  drawGround(ctx, l, width, height);
  const playing = g.phase === 'playing';
  const pulling = playing && g.stage === 'pull';
  drawPad(ctx, l.pads[0], 0, g.flash[0], t.tap, pulling, l.ropeY);
  if (l.pads[1]) {
    drawPad(ctx, l.pads[1], 1, g.flash[1], t.tap, pulling, l.ropeY);
  }
  // as marcas: o lenço que chegar a uma bandeira dá a rodada para aquele time
  drawFlag(ctx, l.center - l.travel, l.ropeY, TEAM[0], 0);
  drawFlag(ctx, l.center + l.travel, l.ropeY, TEAM[1], 1);
  ctx.beginPath();
  ctx.moveTo(l.center, l.ropeY + 30);
  ctx.lineTo(l.center, l.ropeY + 62);
  outlined(ctx, 'rgba(241, 230, 207, 0.7)', 3);
  // a corda anda com o lenço; contra o Guará a ponta dele fica na mão dele
  const shift = g.pos * l.travel;
  const x0 = l.ropeX0 + shift;
  const x1 = g.mode === 'solo' ? l.ropeX1 : l.ropeX1 + shift;
  const taut = Math.min(1, Math.abs(g.vel) / 0.5);
  drawRope(ctx, x0, x1, l.ropeY, 14 * (1 - taut) + 2);
  drawScarf(ctx, l.center + shift, l.ropeY, g.time);
  drawHands(ctx, x0, l.ropeY, 0, g.flash[0]);
  if (g.mode === 'duo') {
    drawHands(ctx, x1, l.ropeY, 1, g.flash[1]);
  }

  // placar de cada time no alto da sua metade
  const field = { x: l.score[0].x, width: l.score[1].x + l.score[1].width - l.score[0].x };
  if (g.mode === 'duo') {
    for (const side of [0, 1] as Side[]) {
      const b = l.score[side];
      fitted(ctx, names[side], b.x + b.width / 2, b.y + b.height * 0.25, b.width * 0.7, 24, TEAM[side]);
      fitted(
        ctx,
        String(g.wins[side]),
        b.x + b.width / 2,
        b.y + b.height * 0.7,
        b.width,
        b.height * 0.55,
        TEAM[side],
      );
    }
  } else {
    const lines: HudLine[] = [
      [`${t.hud.round}  ${g.round}`],
      [`${o.common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`],
      [`${o.common.hud.score}  ${g.score}`],
      [`${o.common.hud.best}  ${Math.max(o.best, g.score)}`],
    ];
    drawHudAt(ctx, l.score[0].x + 8, l.score[0].y, 'left', lines);
  }

  if (!playing) {
    return;
  }
  // avisos da rodada, no meio do campo, acima da corda
  const cx = l.center;
  const cy = (l.score[0].y + l.score[0].height + l.ropeY - 50) / 2;
  const room = Math.max(40, l.ropeY - 60 - (l.score[0].y + l.score[0].height));
  if (g.stage === 'ready') {
    fitted(ctx, t.round(g.round), cx, cy - room * 0.22, field.width * 0.5, room * 0.22, COLORS.hud);
    fitted(ctx, t.ready, cx, cy + room * 0.12, field.width * 0.6, room * 0.32, '#ffd27a');
  } else if (g.stage === 'pull' && g.clock < 0.7) {
    ctx.globalAlpha = Math.min(1, (0.7 - g.clock) / 0.3);
    fitted(ctx, t.go, cx, cy, field.width * 0.6, room * 0.5, '#ffd27a');
    ctx.globalAlpha = 1;
  } else if (g.stage === 'result' && g.last) {
    const w = g.last.winner;
    fitted(
      ctx,
      w === null ? t.tie : t.roundWon(names[w]),
      cx,
      cy,
      field.width * 0.8,
      room * 0.36,
      w === null ? COLORS.hud : TEAM[w],
    );
    if (g.last.points > 0) {
      fitted(ctx, `+${g.last.points}`, cx, cy + room * 0.3, field.width * 0.3, room * 0.2, COLORS.hud);
    }
  } else if (g.stage === 'pull' && g.clock > RULES.roundTime - 3) {
    // os últimos segundos de uma rodada empatada
    fitted(ctx, String(Math.ceil(RULES.roundTime - g.clock)), cx, cy, 120, room * 0.4, '#ffd27a');
  }
}
