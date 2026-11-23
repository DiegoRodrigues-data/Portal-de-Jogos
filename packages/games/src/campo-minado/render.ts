// Desenho do Campo Minado Orbital: véu translúcido e a grade por cima, com fundo quase
// opaco em cada célula para os números serem legíveis sobre qualquer papel de parede.
// No buraco não se desenha nada: ali está ela.
import { COLORS, drawBackdrop, drawHudAt, drawPlayerHalo, PLAYER, playerStroke, Star } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { formatTime } from '../shared/random';
import type { CommonText } from '../shared/text';
import { cellBox, cursorCell, FLAG, Game, minesLeft, OPEN } from './engine';
import type { CampoText } from './text';

const CLOSED = 'rgba(52, 78, 142, 0.93)';
const BEVEL_LIGHT = 'rgba(170, 205, 255, 0.4)';
const BEVEL_DARK = 'rgba(0, 0, 0, 0.32)';
const OPENED = 'rgba(8, 12, 30, 0.88)';
const MINE_CELL = 'rgba(150, 40, 62, 0.93)';
const EXPLODED = '#ff3b52';
const FLAG_COLOR = '#ff5a6e';
const FLAG_WON = '#6ee7a8';
const POLE = '#e8f6ff';
const FONT = 'ui-monospace, Menlo, Consolas, monospace';
/** Cor de cada número (índice = número): claras e distintas, todas com bom contraste sobre OPENED. */
const NUMBERS = ['', '#7cc4ff', '#6ee7a8', '#ff8a8a', '#d0a8ff', '#ffb867', '#5fe8e0', '#ffe066', '#f2f2f2'];
/** Folga entre as células. */
const GAP = 1;

function drawFlag(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  const cx = x + s / 2;
  const top = y + s * 0.2;
  const bottom = y + s * 0.8;
  ctx.strokeStyle = POLE;
  ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.12, top);
  ctx.lineTo(cx - s * 0.12, bottom);
  ctx.moveTo(cx - s * 0.26, bottom);
  ctx.lineTo(cx + s * 0.02, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.1, top);
  ctx.lineTo(cx + s * 0.26, top + s * 0.14);
  ctx.lineTo(cx - s * 0.1, top + s * 0.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawMine(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const r = s * 0.22;
  const spike = r * 1.5;
  ctx.strokeStyle = POLE;
  ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < 4; a++) {
    const dx = Math.cos((a * Math.PI) / 4) * spike;
    const dy = Math.sin((a * Math.PI) / 4) * spike;
    ctx.moveTo(cx - dx, cy - dy);
    ctx.lineTo(cx + dx, cy + dy);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#10131f';
  ctx.fill();
  ctx.strokeStyle = POLE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - r * 0.35, cy - r * 0.35, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = POLE;
  ctx.fill();
}

function drawCross(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(3, s * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.2, y + s * 0.2);
  ctx.lineTo(x + s * 0.8, y + s * 0.8);
  ctx.moveTo(x + s * 0.8, y + s * 0.2);
  ctx.lineTo(x + s * 0.2, y + s * 0.8);
  ctx.stroke();
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    best: number | null;
    width: number;
    height: number;
    layout: ArenaLayout;
    t: CampoText;
    common: CommonText;
    /** O que o toque faz agora (só em aparelhos de toque e no modo bandeira): vira uma linha do placar. */
    tapMode?: 'open' | 'flag' | null;
    /** Dedo segurando uma célula: anel que enche até virar bandeira (0 a 1). */
    press?: { cell: number; t: number } | null;
  },
) {
  const { t, common, layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  const s = g.cell - GAP;
  // na pausa o campo fica fechado: o relógio parado não pode dar tempo para pensar
  const hidden = g.phase === 'paused';
  const lost = g.phase === 'over' && !g.won;
  const opened = (i: number) => !hidden && g.state[i] === OPEN && g.clock >= g.reveal[i];
  const mineShown = (i: number) => lost && g.mine[i] === 1 && g.state[i] !== FLAG && g.clock >= g.reveal[i];

  // os fundos vão em lotes, um caminho por cor
  const fills: [string, (i: number) => boolean][] = [
    [CLOSED, (i) => !opened(i) && !mineShown(i)],
    [OPENED, (i) => opened(i) && !g.mine[i]],
    [MINE_CELL, (i) => i !== g.exploded && mineShown(i)],
    [EXPLODED, (i) => i === g.exploded],
  ];
  for (const [color, wanted] of fills) {
    ctx.beginPath();
    for (let i = 0; i < g.exists.length; i++) {
      if (g.exists[i] && wanted(i)) {
        const b = cellBox(g, i);
        ctx.rect(b.x, b.y, s, s);
      }
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
  // relevo das células fechadas: luz em cima e à esquerda, sombra embaixo e à direita
  const bevel = Math.max(2, Math.round(g.cell * 0.05));
  const edges: [string, (x: number, y: number) => void][] = [
    [
      BEVEL_LIGHT,
      (x, y) => {
        ctx.rect(x, y, s, bevel);
        ctx.rect(x, y + bevel, bevel, s - bevel);
      },
    ],
    [
      BEVEL_DARK,
      (x, y) => {
        ctx.rect(x, y + s - bevel, s, bevel);
        ctx.rect(x + s - bevel, y, bevel, s - bevel);
      },
    ],
  ];
  for (const [color, edge] of edges) {
    ctx.beginPath();
    for (let i = 0; i < g.exists.length; i++) {
      if (g.exists[i] && !opened(i) && !mineShown(i)) {
        const b = cellBox(g, i);
        edge(b.x, b.y);
      }
    }
    ctx.fillStyle = color;
    ctx.fill();
  }

  // números, bandeiras e minas
  ctx.font = `700 ${Math.round(g.cell * 0.58)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < g.exists.length; i++) {
    if (!g.exists[i]) {
      continue;
    }
    const b = cellBox(g, i);
    if (opened(i) && !g.mine[i] && g.count[i] > 0) {
      ctx.fillStyle = NUMBERS[g.count[i]];
      ctx.fillText(String(g.count[i]), b.x + s / 2, b.y + s / 2 + 1);
    } else if (mineShown(i) || i === g.exploded) {
      drawMine(ctx, b.x, b.y, s);
    } else if (g.state[i] === FLAG && !hidden) {
      drawFlag(ctx, b.x, b.y, s, g.won ? FLAG_WON : FLAG_COLOR);
      if (lost && !g.mine[i]) {
        drawCross(ctx, b.x, b.y, s);
      }
    }
  }

  if (g.phase === 'playing') {
    const b = cellBox(g, cursorCell(g));
    drawPlayerHalo(ctx, b.x + s / 2, b.y + s / 2, g.cell * 1.15);
    ctx.beginPath();
    ctx.roundRect(b.x - 1, b.y - 1, s + 2, s + 2, 4);
    playerStroke(ctx, 3, null, PLAYER.stroke);
  }
  if (g.phase === 'playing' && o.press && o.press.t > 0.15 && g.exists[o.press.cell]) {
    const b = cellBox(g, o.press.cell);
    ctx.beginPath();
    ctx.arc(
      b.x + s / 2,
      b.y + s / 2,
      s * 0.42,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, o.press.t),
    );
    ctx.strokeStyle = FLAG_COLOR;
    ctx.lineWidth = Math.max(3, s * 0.08);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();

  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.time}  ${formatTime(g.time)}`],
    [`${t.hud.mines}  ${minesLeft(g)}`],
    [t.sizes[g.size], COLORS.dim],
    ...(o.best !== null
      ? ([[`${common.hud.best}  ${formatTime(o.best)}`, COLORS.dim]] as [string, string][])
      : []),
    ...(o.tapMode
      ? ([
          [
            o.tapMode === 'flag' ? t.hud.tapFlag : t.hud.tapOpen,
            o.tapMode === 'flag' ? FLAG_COLOR : COLORS.hud,
          ],
        ] as [string, string][])
      : []),
  ]);
}
