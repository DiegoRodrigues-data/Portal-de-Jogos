// Desenho do Canal da Chuva: a nuvem chovendo sobre a saída, a grade de canos num canteiro
// de terra vermelha do Cerrado, a água azul até onde já chega, o cursor, a dica piscando e a
// horta embaixo, que brota quando a água chega.
import { BANNER_FONT, drawBackdrop, drawBanner, drawHudAt, playerStroke, Star, text } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { cellBox, cloudBox, flood, Game, gardenBox, maskOf, opens, RULES } from './engine';
import type { CanalText } from './text';

const SOIL = 'rgba(122, 59, 34, 0.85)';
const TILE = 'rgba(164, 81, 44, 0.55)';
const PIPE = '#d9c08f';
const PIPE_EDGE = '#4a2a17';
const WET = '#7fd6ff';
const WATER = '#2f9bff';
const HINT = '#ffe27a';
const LEAF = '#7cc24a';
const STEM = '#4f8f2f';
const CLOUD = '#eef3ff';
const CLOUD_SHADE = '#b9c6e6';
const RAIN = 'rgba(160, 210, 255, 0.85)';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/** Um cano de aberturas `mask` na caixa de lado `s` em (x, y), na cor `fill`. */
function drawPipe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  mask: number,
  fill: string,
) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const path = () => {
    ctx.beginPath();
    for (let d = 0; d < 4; d++) {
      if (opens(mask, d)) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + [0, 1, 0, -1][d] * s * 0.5, cy + [-1, 0, 1, 0][d] * s * 0.5);
      }
    }
  };
  ctx.lineCap = 'butt';
  path();
  ctx.strokeStyle = PIPE_EDGE;
  ctx.lineWidth = s * 0.36;
  ctx.stroke();
  path();
  ctx.strokeStyle = fill;
  ctx.lineWidth = s * 0.24;
  ctx.stroke();
  // junta no meio
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = PIPE_EDGE;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawCloud(ctx: CanvasRenderingContext2D, g: Game) {
  const b = cloudBox(g);
  const s = g.grid.cell;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height * 0.45;
  // chuva caindo até a boca do primeiro cano
  ctx.strokeStyle = RAIN;
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const t = (g.clock * 1.6 + k / 6) % 1;
    const x = cx + (k - 2.5) * s * 0.1;
    const y = cy + t * (b.y + b.height - cy);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 2, y + 8);
    ctx.stroke();
  }
  // nuvem fofinha (maior que a célula, flutuando de leve)
  const bob = Math.sin(g.clock * 1.5) * 3;
  const puffs: [number, number, number][] = [
    [-0.42, 0.05, 0.26],
    [-0.15, -0.12, 0.34],
    [0.2, -0.08, 0.3],
    [0.45, 0.08, 0.22],
    [0, 0.12, 0.3],
  ];
  for (const [shade, color] of [
    [3, CLOUD_SHADE],
    [0, CLOUD],
  ] as [number, string][]) {
    ctx.fillStyle = color;
    for (const [dx, dy, r] of puffs) {
      ctx.beginPath();
      ctx.arc(cx + dx * s * 0.8, cy + dy * s * 0.8 + bob + shade, r * s * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGarden(ctx: CanvasRenderingContext2D, g: Game) {
  const b = gardenBox(g);
  const s = g.grid.cell;
  // cano que desce da grade até o canteiro
  const ix = g.grid.ox + (g.dst + 0.5) * s;
  const wet = g.flow !== null && g.flow.t >= RULES.flowTime;
  ctx.beginPath();
  ctx.moveTo(ix, b.y);
  ctx.lineTo(ix, b.y + b.height * 0.4);
  ctx.strokeStyle = PIPE_EDGE;
  ctx.lineWidth = s * 0.36;
  ctx.stroke();
  ctx.strokeStyle = wet ? WATER : PIPE;
  ctx.lineWidth = s * 0.24;
  ctx.stroke();
  roundRect(ctx, b.x + 4, b.y + b.height * 0.35, b.width - 8, b.height * 0.6, 10);
  ctx.fillStyle = '#6b3a1f';
  ctx.fill();
  ctx.strokeStyle = '#3d1f0e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // brotinhos: crescem quando a água chega
  const grow = g.flow ? g.flow.grow : 0;
  const n = Math.max(3, Math.round(b.width / (s * 0.42)));
  for (let k = 0; k < n; k++) {
    const x = b.x + ((k + 0.5) / n) * b.width;
    const ground = b.y + b.height * 0.5;
    const h = s * (0.08 + 0.3 * grow) * (0.85 + ((k * 37) % 7) / 20);
    const sway = Math.sin(g.clock * 2 + k) * 2 * grow;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x + sway, ground - h);
    ctx.strokeStyle = STEM;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = LEAF;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        x + sway + side * h * 0.25,
        ground - h,
        h * 0.22 + 2,
        h * 0.1 + 1.5,
        side * 0.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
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
    t: CanalText;
    common: CommonText;
    herX: number;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  if (g.cells.length > 0) {
    ctx.save();
    ctx.translate(layout.arena.x, layout.arena.y);
    const { cols, rows, cell: s, ox, oy } = g.grid;
    // canteiro de terra sob a grade
    roundRect(ctx, ox - 6, oy - 6, cols * s + 12, rows * s + 12, 14);
    ctx.fillStyle = SOIL;
    ctx.fill();
    const wet = g.flow ? null : flood(g).wet;
    const running = new Map<number, number>();
    if (g.flow) {
      // a água anda pelo caminho, célula a célula
      const reach = (g.flow.t / RULES.flowTime) * g.flow.path.length;
      g.flow.path.forEach((c, k) => running.set(c, Math.max(0, Math.min(1, reach - k))));
    }
    for (let i = 0; i < g.cells.length; i++) {
      const b = cellBox(g, i);
      roundRect(ctx, b.x + 3, b.y + 3, s - 6, s - 6, 8);
      ctx.fillStyle = TILE;
      ctx.fill();
      const c = g.cells[i];
      const flow = running.get(i);
      const fill = flow !== undefined && flow > 0 ? WATER : wet?.has(i) ? WET : PIPE;
      drawPipe(ctx, b.x, b.y, s, maskOf(c.kind, c.rot), fill);
    }
    // a dica pisca
    if (g.hint && Math.floor(g.clock * 4) % 2 === 0) {
      const b = cellBox(g, g.hint.cell);
      roundRect(ctx, b.x + 2, b.y + 2, s - 4, s - 4, 9);
      ctx.strokeStyle = HINT;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    // cursor
    if (g.phase === 'playing' && !g.flow) {
      const b = cellBox(g, g.cy * cols + g.cx);
      roundRect(ctx, b.x + 1, b.y + 1, s - 2, s - 2, 10);
      playerStroke(ctx, 3, null);
    }
    drawCloud(ctx, g);
    drawGarden(ctx, g);
    if (g.flow && g.flow.t >= RULES.flowTime) {
      const b = gardenBox(g);
      ctx.globalAlpha = Math.min(1, g.flow.grow * 2);
      text(ctx, t.hud.done, b.x + b.width / 2, b.y - s * 0.9, HINT, BANNER_FONT, 'center');
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  if (g.phase === 'playing') {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, [
    [`${t.hud.stage}  ${g.level}/${RULES.levels}`],
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ]);
}
