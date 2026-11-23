// Desenho do Siga o Mestre: véu translúcido, quatro botões em cruz (padSpan), o
// aviso de quem joga agora, a barra de tempo e o progresso da sequência.
import { BANNER_FONT, COLORS, drawBackdrop, drawHudAt, HudLine, PLAYER, Star, text } from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, Pad, padBoxes, PADS, RULES } from './engine';
import type { SigaText } from './text';

const ARROW: Record<Pad, string> = { up: '↑', right: '→', down: '↓', left: '←' };
const COLOR: Record<Pad, string> = { up: '#6ee7a8', right: '#ffd27a', down: '#ff8a9a', left: '#7db8ff' };
const WRONG = '#ff5a6e';
const LABEL_FONT = '600 15px ui-monospace, Menlo, Consolas, monospace';

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, r);
}

function drawPad(
  ctx: CanvasRenderingContext2D,
  pad: Pad,
  b: Box,
  label: string,
  lit: boolean,
  wrong: boolean,
  active: boolean,
) {
  const color = wrong ? WRONG : COLOR[pad];
  ctx.save();
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 34;
  }
  roundRect(ctx, b, b.width * 0.16);
  ctx.fillStyle = lit ? color : 'rgba(8, 12, 34, 0.78)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = lit ? 4 : 2.5;
  ctx.strokeStyle = active || lit ? color : 'rgba(232, 246, 255, 0.35)';
  ctx.stroke();
  ctx.restore();
  const cx = b.x + b.width / 2;
  text(
    ctx,
    ARROW[pad],
    cx,
    b.y + b.height * 0.16,
    lit ? '#06122a' : color,
    `700 ${Math.round(b.width * 0.42)}px ui-monospace, Menlo, Consolas, monospace`,
    'center',
  );
  text(ctx, label, cx, b.y + b.height * 0.72, lit ? '#06122a' : COLORS.hud, LABEL_FONT, 'center');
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
    span: { x: number; width: number };
    t: SigaText;
    common: CommonText;
  },
) {
  const { t, common, layout, span, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  const boxes = padBoxes(span, height);
  // botões em coordenadas da arena (a arena fica centrada quando a tela é larga demais)
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  const active = g.phase === 'playing' && g.stage === 'input';
  for (const pad of PADS) {
    const lit = g.lit?.pad === pad;
    drawPad(ctx, pad, boxes[pad], t.pads[pad], lit, lit && !!g.lit?.wrong, active);
  }
  const cx = span.x + span.width / 2;
  const top = boxes.up.y;
  if (g.phase === 'playing' && t.stage[g.stage]) {
    text(ctx, t.stage[g.stage], cx, top - 66, active ? PLAYER.stroke : COLORS.hud, BANNER_FONT, 'center');
  }
  // progresso: uma bolinha por gesto
  const n = g.sequence.length;
  const dot = Math.min(16, (span.width * 0.7) / Math.max(1, n));
  const startX = cx - ((n - 1) * dot) / 2;
  const y = boxes.down.y + boxes.down.height + 34;
  for (let i = 0; i < n; i++) {
    const done = g.stage === 'input' || g.stage === 'show' ? i < g.index : false;
    ctx.beginPath();
    ctx.arc(startX + i * dot, y, Math.min(5, dot * 0.34), 0, Math.PI * 2);
    ctx.fillStyle = done ? PLAYER.stroke : 'rgba(232, 246, 255, 0.3)';
    ctx.fill();
  }
  // tempo para a próxima tecla
  if (active) {
    const w = Math.min(320, span.width * 0.6);
    const frac = Math.max(0, g.timer / RULES.inputTime);
    ctx.fillStyle = 'rgba(232, 246, 255, 0.18)';
    ctx.fillRect(cx - w / 2, y + 18, w, 6);
    ctx.fillStyle = frac < 0.3 ? WRONG : PLAYER.stroke;
    ctx.fillRect(cx - w / 2, y + 18, w * frac, 6);
  }
  ctx.restore();
  const lines: HudLine[] = [
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.lives}  ${'♥'.repeat(Math.max(0, g.lives))}`],
    [`${t.hud.round}  ${g.sequence.length}`],
    [`${common.hud.level}  ${g.level}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ];
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, lines);
}
