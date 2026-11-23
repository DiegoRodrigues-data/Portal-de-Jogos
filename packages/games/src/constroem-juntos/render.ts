// Desenho do Constroem Juntos: o chão de terra, o contorno da casa do joão-de-barro (cada
// vaga tracejada; as já encaixadas viram tijolos de barro), o cesto do jogador 1 com a peça,
// os botões de girar do jogador 2 (acima do Guará) e o placar no canto de cima à esquerda.
import {
  COLORS,
  drawBackdrop,
  drawPlayerHalo,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import { formatTime } from '../shared/random';
import { BuildLayout, Cell, dims, Game, LEVELS, pieceCells, PieceType, RULES } from './engine';
import type { ConstroemText } from './text';

const FONT = "'Russo One', system-ui, sans-serif";
const HUD = "700 17px 'Inter', system-ui, sans-serif";
const TURN = '#ff9f43';
const CLAY = '#c8743c';
const CLAY_DARK = '#8a4a22';
const EARTH = 'rgba(150, 92, 48, 0.5)';
const HINT = '#ffd27a';
/** Uma cor por peça, todas claras sobre o véu escuro. */
const PIECE: Record<PieceType, string> = {
  I3: '#7df9ff',
  L3: '#9cff8a',
  O: '#ffe27a',
  I: '#7df9ff',
  L: '#ffb86b',
  J: '#b9a6ff',
  T: '#ff8ad8',
  S: '#9cff8a',
  Z: '#ff7a8a',
};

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

/** Caminho das bordas de fora de um conjunto de células (as de dentro ficam de fora). */
function outline(ctx: CanvasRenderingContext2D, cells: Cell[], x0: number, y0: number, c: number) {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  ctx.beginPath();
  for (const [x, y] of cells) {
    const X = x0 + x * c;
    const Y = y0 + y * c;
    if (!has.has(`${x},${y - 1}`)) {
      ctx.moveTo(X, Y);
      ctx.lineTo(X + c, Y);
    }
    if (!has.has(`${x},${y + 1}`)) {
      ctx.moveTo(X, Y + c);
      ctx.lineTo(X + c, Y + c);
    }
    if (!has.has(`${x - 1},${y}`)) {
      ctx.moveTo(X, Y);
      ctx.lineTo(X, Y + c);
    }
    if (!has.has(`${x + 1},${y}`)) {
      ctx.moveTo(X + c, Y);
      ctx.lineTo(X + c, Y + c);
    }
  }
}

function fillCells(
  ctx: CanvasRenderingContext2D,
  cells: Cell[],
  x0: number,
  y0: number,
  c: number,
  inset = 0,
) {
  ctx.beginPath();
  for (const [x, y] of cells) {
    ctx.rect(x0 + x * c + inset, y0 + y * c + inset, c - 2 * inset, c - 2 * inset);
  }
}

/** Tijolos de barro numa vaga encaixada. */
function drawBricks(ctx: CanvasRenderingContext2D, cells: Cell[], x0: number, y0: number, c: number) {
  fillCells(ctx, cells, x0, y0, c);
  ctx.fillStyle = CLAY;
  ctx.fill();
  ctx.strokeStyle = CLAY_DARK;
  ctx.lineWidth = 2;
  for (const [x, y] of cells) {
    const X = x0 + x * c;
    const Y = y0 + y * c;
    ctx.beginPath();
    ctx.moveTo(X, Y + c / 2);
    ctx.lineTo(X + c, Y + c / 2);
    ctx.moveTo(X + c / 2, Y);
    ctx.lineTo(X + c / 2, Y + c / 2);
    ctx.moveTo(X + c / 4, Y + c / 2);
    ctx.lineTo(X + c / 4, Y + c);
    ctx.moveTo(X + (3 * c) / 4, Y + c / 2);
    ctx.lineTo(X + (3 * c) / 4, Y + c);
    ctx.stroke();
  }
  outline(ctx, cells, x0, y0, c);
  outlined(ctx, '#f0b27a', 2.5);
}

/** Seta curva de girar, no sentido `dir` (1: do relógio). */
function drawTurnButton(
  ctx: CanvasRenderingContext2D,
  b: { x: number; y: number; r: number },
  dir: 1 | -1,
  lit: boolean,
) {
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fillStyle = lit ? 'rgba(255, 159, 67, 0.85)' : 'rgba(255, 159, 67, 0.4)';
  ctx.fill();
  outlined(ctx, TURN, 3);
  const a = b.r * 0.5;
  const start = dir === 1 ? -Math.PI * 0.85 : -Math.PI * 0.15;
  const end = dir === 1 ? Math.PI * 0.35 : -Math.PI * 1.35;
  ctx.beginPath();
  ctx.arc(b.x, b.y, a, start, end, dir === -1);
  outlined(ctx, '#fff4e6', 5);
  // ponta da seta
  const tx = b.x + a * Math.cos(end);
  const ty = b.y + a * Math.sin(end);
  const tangent = end + (dir === 1 ? Math.PI / 2 : -Math.PI / 2);
  const s = b.r * 0.24;
  ctx.beginPath();
  ctx.moveTo(tx + s * Math.cos(tangent), ty + s * Math.sin(tangent));
  ctx.lineTo(tx + s * Math.cos(tangent + 2.3), ty + s * Math.sin(tangent + 2.3));
  ctx.lineTo(tx + s * Math.cos(tangent - 2.3), ty + s * Math.sin(tangent - 2.3));
  ctx.closePath();
  ctx.fillStyle = '#fff4e6';
  ctx.fill();
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    stars: Star[];
    width: number;
    height: number;
    layout: BuildLayout;
    best: number | null;
    t: ConstroemText;
    /** Instante (relógio do jogo) do último giro, para acender o botão. */
    turned: { dir: -1 | 1; at: number } | null;
  },
) {
  const { layout: l, t } = o;
  const c = l.cell;
  const B = l.board;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  // chão de terra sob a obra e o cesto
  const ground = B.y + B.height;
  ctx.fillStyle = EARTH;
  ctx.fillRect(0, ground, o.width, o.height - ground);
  ctx.beginPath();
  ctx.moveTo(0, ground);
  ctx.lineTo(o.width, ground);
  outlined(ctx, '#a6d15a', 3);

  // a grade da obra, bem de leve
  ctx.fillStyle = 'rgba(232, 246, 255, 0.18)';
  for (let x = 0; x <= g.cols; x++) {
    for (let y = 0; y <= g.rows; y++) {
      ctx.fillRect(B.x + x * c - 1.5, B.y + y * c - 1.5, 3, 3);
    }
  }

  // as vagas: encaixadas viram tijolos; as livres, contorno tracejado; a da dica pisca
  const playing = g.phase === 'playing' || g.phase === 'paused';
  g.slots.forEach((s, i) => {
    if (s.filled) {
      drawBricks(ctx, s.cells, B.x, B.y, c);
      return;
    }
    fillCells(ctx, s.cells, B.x, B.y, c);
    const hinted = playing && g.hint && g.piece?.slot === i;
    ctx.fillStyle = hinted
      ? `rgba(255, 210, 122, ${0.25 + 0.2 * Math.sin(g.clock * 6)})`
      : 'rgba(232, 246, 255, 0.07)';
    ctx.fill();
    outline(ctx, s.cells, B.x, B.y, c);
    ctx.setLineDash([8, 7]);
    outlined(ctx, hinted ? HINT : 'rgba(232, 246, 255, 0.75)', 2.5);
    ctx.setLineDash([]);
  });

  // o cesto do jogador 1
  ctx.beginPath();
  ctx.roundRect(l.tray.x, l.tray.y, l.tray.width, l.tray.height, 20);
  ctx.fillStyle = 'rgba(79, 248, 255, 0.08)';
  ctx.fill();
  ctx.setLineDash([10, 9]);
  outlined(ctx, PLAYER.stroke, 2.5);
  ctx.setLineDash([]);
  const duo = g.mode === 'duo';
  fitted(ctx, t.drag(duo), l.tray.x + l.tray.width / 2, l.tray.y - 18, l.tray.width, 20, PLAYER.stroke);

  // os botões de girar do jogador 2
  const lit = (dir: -1 | 1) => o.turned !== null && o.turned.dir === dir && g.clock - o.turned.at < 0.15;
  drawTurnButton(ctx, l.turnLeft, -1, lit(-1));
  drawTurnButton(ctx, l.turnRight, 1, lit(1));
  fitted(
    ctx,
    t.turn(duo),
    (l.turnLeft.x + l.turnRight.x) / 2,
    l.turnLeft.y - l.turnLeft.r - 18,
    l.turnRight.x - l.turnLeft.x + 2 * l.turnLeft.r,
    20,
    TURN,
  );

  // a peça
  const p = g.piece;
  if (p && playing && g.stage === 'build') {
    const cells = pieceCells(p.type, p.rot);
    const { w, h } = dims(cells);
    const wobble = g.shake > 0 ? Math.sin(g.shake * 60) * 6 * (g.shake / RULES.shakeTime) : 0;
    const x0 = B.x + (p.x - w / 2) * c + wobble;
    const y0 = B.y + (p.y - h / 2) * c;
    drawPlayerHalo(ctx, x0 + (w * c) / 2, y0 + (h * c) / 2, Math.max(w, h) * c * (p.held ? 0.85 : 0.65));
    fillCells(ctx, cells, x0, y0, c, 2);
    ctx.fillStyle = PIECE[p.type];
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    outline(ctx, cells, x0, y0, c);
    playerStroke(ctx, 3, null);
    // as juntas entre os blocos da peça
    fillCells(ctx, cells, x0, y0, c, c * 0.3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
  }

  // placar: casa, tempo e recorde, no canto de cima à esquerda (a barra fica à direita)
  const line = `${t.house(g.level, LEVELS.length)}   ${t.time} ${formatTime(g.time)}`;
  text(ctx, line, 16, 14, COLORS.hud, HUD, 'left');
  if (o.best !== null) {
    text(ctx, `${t.best} ${formatTime(o.best)}`, 16, 38, COLORS.dim, HUD, 'left');
  }

  if (g.phase === 'playing' && g.stage === 'done') {
    fitted(ctx, t.built, B.x + B.width / 2, B.y + B.height * 0.35, Math.max(B.width, 300), 64, HINT);
  }
}
