// Desenho do Blocos Caindo: poço de fundo sólido e semi-opaco, para ler bem sobre
// qualquer papel de parede, e a peça em jogo com o visual comum do jogador.
import {
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  outlined,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { boxSize, cellIndex, cellsOf, Game, ghostY, Piece, RULES, WellLayout } from './engine';
import type { BlocosText } from './text';

const WELL_BG = 'rgba(8, 12, 30, 0.9)';
const GRID = 'rgba(232, 246, 255, 0.07)';
const FRAME = 'rgba(125, 249, 255, 0.7)';
const LABEL = '#ffd27a';
/** Cor de cada forma, na ordem dos tipos do motor (I, O, T, S, Z, J, L). */
const PIECE_COLORS = ['#38e1ff', '#ffd84a', '#b76bff', '#5fe06a', '#ff5a6e', '#4f8dff', '#ff9f43'];

/** Um bloco, com luz em cima e sombra embaixo para os vizinhos não se fundirem. */
function block(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const edge = Math.max(1, Math.round(size * 0.12));
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(x + 1, y + 1, size - 2, edge);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(x + 1, y + size - 1 - edge, size - 2, edge);
}

/** Caminho do contorno de uma peça: só as arestas sem vizinho. */
function pieceOutline(ctx: CanvasRenderingContext2D, p: Piece, y: number, well: Box, cell: number) {
  const cells = cellsOf(p.type, p.rot);
  const has = (cx: number, cy: number) => cells.some(([ox, oy]) => ox === cx && oy === cy);
  ctx.beginPath();
  for (const [cx, cy] of cells) {
    const left = well.x + (p.x + cx) * cell;
    const top = well.y + (y + cy) * cell;
    const edges: [boolean, number, number, number, number][] = [
      [!has(cx, cy - 1), left, top, left + cell, top],
      [!has(cx, cy + 1), left, top + cell, left + cell, top + cell],
      [!has(cx - 1, cy), left, top, left, top + cell],
      [!has(cx + 1, cy), left + cell, top, left + cell, top + cell],
    ];
    for (const [open, x1, y1, x2, y2] of edges) {
      if (open) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
    }
  }
}

function drawStack(ctx: CanvasRenderingContext2D, g: Game, well: Box, cell: number) {
  const flashing = g.clearing && Math.floor(g.clearing.time / RULES.clearBlink) % 2 === 0;
  for (let y = 0; y < RULES.rows; y++) {
    const clearing = g.clearing?.rows.includes(y);
    for (let x = 0; x < RULES.cols; x++) {
      const v = g.board[cellIndex(x, y)];
      if (v === 0) {
        continue;
      }
      block(
        ctx,
        well.x + x * cell,
        well.y + y * cell,
        cell,
        clearing && flashing ? '#ffffff' : PIECE_COLORS[v - 1],
      );
    }
  }
}

function drawPiece(ctx: CanvasRenderingContext2D, g: Game, p: Piece, well: Box, cell: number) {
  const color = PIECE_COLORS[p.type];
  if (g.phase !== 'over') {
    // sombra da queda
    const shadow = ghostY(g);
    if (shadow !== p.y) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = color;
      for (const [cx, cy] of cellsOf(p.type, p.rot)) {
        ctx.fillRect(well.x + (p.x + cx) * cell, well.y + (shadow + cy) * cell, cell, cell);
      }
      ctx.globalAlpha = 1;
      pieceOutline(ctx, p, shadow, well, cell);
      outlined(ctx, color, 1.5);
    }
  }
  for (const [cx, cy] of cellsOf(p.type, p.rot)) {
    block(ctx, well.x + (p.x + cx) * cell, well.y + (p.y + cy) * cell, cell, color);
  }
  if (g.phase !== 'over') {
    pieceOutline(ctx, p, p.y, well, cell);
    playerStroke(ctx, 2, null);
  }
}

/** Caixa da peça seguinte ou da guardada: rótulo no alto e a peça em tamanho menor. */
function sideBox(
  ctx: CanvasRenderingContext2D,
  box: Box,
  label: string,
  type: number | null,
  cell: number,
  dim: boolean,
) {
  ctx.fillStyle = WELL_BG;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  outlined(ctx, FRAME, 1.5);
  const font = Math.max(9, Math.min(15, Math.round(cell * 0.42)));
  text(
    ctx,
    label,
    box.x + box.width / 2,
    box.y + cell * 0.2,
    LABEL,
    `600 ${font}px ui-monospace, Menlo, Consolas, monospace`,
    'center',
  );
  if (type === null) {
    return;
  }
  const cells = cellsOf(type, 0);
  const size = Math.round(cell * 0.8);
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const widthCells = Math.max(...xs) - minX + 1;
  const heightCells = Math.max(...ys) - minY + 1;
  const top = box.y + font + cell * 0.2;
  const left = box.x + (box.width - widthCells * size) / 2;
  const y0 = top + (box.y + box.height - top - heightCells * size) / 2;
  ctx.globalAlpha = dim ? 0.4 : 1;
  for (const [x, y] of cells) {
    block(ctx, left + (x - minX) * size, y0 + (y - minY) * size, size, PIECE_COLORS[type]);
  }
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
    well: WellLayout;
    t: BlocosText;
    common: CommonText;
  },
) {
  const { layout, t, common } = o;
  const { cell, well } = o.well;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  ctx.fillStyle = WELL_BG;
  ctx.fillRect(well.x, well.y, well.width, well.height);
  ctx.beginPath();
  for (let x = 1; x < RULES.cols; x++) {
    ctx.moveTo(well.x + x * cell, well.y);
    ctx.lineTo(well.x + x * cell, well.y + well.height);
  }
  for (let y = 1; y < RULES.rows; y++) {
    ctx.moveTo(well.x, well.y + y * cell);
    ctx.lineTo(well.x + well.width, well.y + y * cell);
  }
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.stroke();

  // pausado, o poço fica vazio: a pausa não serve para estudar a jogada
  if (g.phase !== 'paused') {
    const p = g.piece;
    if (p && g.phase === 'playing') {
      const size = boxSize(p.type);
      drawPlayerHalo(ctx, well.x + (p.x + size / 2) * cell, well.y + (p.y + size / 2) * cell, cell * 3);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(well.x, well.y, well.width, well.height);
    ctx.clip();
    drawStack(ctx, g, well, cell);
    if (p) {
      drawPiece(ctx, g, p, well, cell);
    }
    ctx.restore();
    if (g.clearing) {
      const y = well.y + g.clearing.rows[0] * cell;
      const label =
        g.clearing.rows.length === RULES.linePoints.length
          ? `${t.hud.four} +${g.clearing.gain}`
          : `+${g.clearing.gain}`;
      const font = `700 ${Math.max(14, Math.round(cell * 0.8))}px ui-monospace, Menlo, Consolas, monospace`;
      text(ctx, label, well.x + well.width / 2, Math.max(well.y, y - cell), LABEL, font, 'center');
    }
  }
  ctx.beginPath();
  ctx.rect(well.x, well.y, well.width, well.height);
  outlined(ctx, FRAME, 2);

  sideBox(ctx, o.well.hold, t.hud.hold, g.hold, cell, !g.canHold);
  sideBox(ctx, o.well.next, t.hud.next, g.queue[0] ?? null, cell, false);
  ctx.restore();

  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.level}  ${g.level}`],
    [`${t.hud.lines}  ${g.lines}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`, COLORS.dim],
  ]);
}
