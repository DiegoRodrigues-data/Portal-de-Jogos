// Desenho da Serpente Orbital: véu translúcido, pontinhos da grade, áreas bloqueadas e
// a serpente. A lógica anda de célula em célula e o desenho desliza entre elas: a cabeça
// vai de body[1] até body[0], o rabo da célula deixada até o fim do corpo.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  HudLine,
  HUD_FONT,
  PLAYER,
  playerStroke,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { cellX, cellY, DIRS, FREE, Game, idx, RULES } from './engine';
import type { SerpenteText } from './text';

const FOOD = '#a6ff6b';
const GOLD = '#ffd24a';
const DANGER = '#ff5a6e';
const SOLID = 'rgba(14, 20, 50, 0.62)';
const SOLID_EDGE = 'rgba(255, 130, 150, 0.6)';
const DOT = 'rgba(232, 246, 255, 0.16)';
const BODY = '#27b6c9';
const BODY_CORE = 'rgba(190, 252, 255, 0.55)';
const BORDER = 'rgba(125, 249, 255, 0.35)';
const MARK = 4; // largura da marca nas bordas sem volta

type Scenery = { solid: Path2D; edges: Path2D; dots: Path2D; marks: Path2D };

// O cenário só muda quando a grade é refeita: um Path2D por grade, em vez de refazer a cada quadro.
const SCENERY = new WeakMap<Uint8Array, Scenery>();

function scenery(g: Game): Scenery {
  const cached = SCENERY.get(g.blocked);
  if (cached) {
    return cached;
  }
  const { cw, ch, cols, rows } = g;
  const open = (cx: number, cy: number) => g.blocked[idx(g, cx, cy)] === FREE;
  const solid = new Path2D();
  const edges = new Path2D();
  const dots = new Path2D();
  const marks = new Path2D();
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    edges.moveTo(x0, y0);
    edges.lineTo(x1, y1);
  };
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const x = cx * cw;
      const y = cy * ch;
      if (open(cx, cy)) {
        dots.rect(x + cw / 2 - 1, y + ch / 2 - 1, 2, 2);
        continue;
      }
      solid.rect(x, y, cw, ch);
      if (cx > 0 && open(cx - 1, cy)) line(x, y, x, y + ch);
      if (cx < cols - 1 && open(cx + 1, cy)) line(x + cw, y, x + cw, y + ch);
      if (cy > 0 && open(cx, cy - 1)) line(x, y, x + cw, y);
      if (cy < rows - 1 && open(cx, cy + 1)) line(x, y + ch, x + cw, y + ch);
    }
  }
  // borda sem volta: quem sai por aqui reaparece dentro de um bloqueio
  for (let cx = 0; cx < cols; cx++) {
    if (open(cx, 0) && !open(cx, rows - 1)) marks.rect(cx * cw, 0, cw, MARK);
    if (open(cx, rows - 1) && !open(cx, 0)) marks.rect(cx * cw, g.height - MARK, cw, MARK);
  }
  for (let cy = 0; cy < rows; cy++) {
    if (open(0, cy) && !open(cols - 1, cy)) marks.rect(0, cy * ch, MARK, ch);
    if (open(cols - 1, cy) && !open(0, cy)) marks.rect(g.width - MARK, cy * ch, MARK, ch);
  }
  const made = { solid, edges, dots, marks };
  SCENERY.set(g.blocked, made);
  return made;
}

function center(g: Game, cell: number): [number, number] {
  return [(cellX(g, cell) + 0.5) * g.cw, (cellY(g, cell) + 0.5) * g.ch];
}

/** Direção de `a` para a vizinha `b`, em células, descontando a volta pela borda. */
function delta(g: Game, a: number, b: number): [number, number] {
  let dx = cellX(g, b) - cellX(g, a);
  let dy = cellY(g, b) - cellY(g, a);
  if (Math.abs(dx) > 1) dx = -Math.sign(dx);
  if (Math.abs(dy) > 1) dy = -Math.sign(dy);
  return [dx, dy];
}

/** Quanto do passo atual o desenho já andou (parado, ele está sobre a célula da lógica). */
function slide(g: Game): number {
  return g.delay > 0 || g.crash || g.phase === 'over' || g.phase === 'start' ? 1 : g.progress;
}

/** O corpo como um caminho só, do rabo à cabeça; os trechos que cruzam a borda aparecem nos dois lados. */
function tracePath(ctx: CanvasRenderingContext2D, g: Game, p: number) {
  let lastX = NaN;
  let lastY = NaN;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    if (x0 !== lastX || y0 !== lastY) {
      ctx.moveTo(x0, y0);
    }
    ctx.lineTo(x1, y1);
    lastX = x1;
    lastY = y1;
  };
  const segment = (a: number, b: number, t0: number, t1: number) => {
    const [ax, ay] = center(g, a);
    const [bx, by] = center(g, b);
    const [dx, dy] = delta(g, a, b);
    const sx = dx * g.cw;
    const sy = dy * g.ch;
    line(ax + sx * t0, ay + sy * t0, ax + sx * t1, ay + sy * t1);
    if (Math.abs(ax + sx - bx) > 1 || Math.abs(ay + sy - by) > 1) {
      line(bx - sx + sx * t0, by - sy + sy * t0, bx - sx + sx * t1, by - sy + sy * t1);
    }
  };
  const { body } = g;
  ctx.beginPath();
  if (g.vacated >= 0 && p < 1) {
    segment(g.vacated, body[body.length - 1], p, 1);
  }
  for (let i = body.length - 1; i >= 2; i--) {
    segment(body[i], body[i - 1], 0, 1);
  }
  segment(body[1], body[0], 0, p);
}

function drawHeadAt(ctx: CanvasRenderingContext2D, g: Game, x: number, y: number, color: string) {
  const r = Math.min(g.cw, g.ch) * 0.46;
  drawPlayerHalo(ctx, x, y, r * 3.2);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  playerStroke(ctx, 2.5, color === PLAYER.stroke ? PLAYER.fill : 'rgba(255, 90, 110, 0.55)', color);
  // olhos: dão a direção
  const [dx, dy] = DIRS[g.dir];
  for (const side of [-1, 1]) {
    const ex = x + dx * r * 0.35 - dy * side * r * 0.45;
    const ey = y + dy * r * 0.35 + dx * side * r * 0.45;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = PLAYER.core;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + dx * r * 0.1, ey + dy * r * 0.1, r * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = '#06122a';
    ctx.fill();
  }
}

function drawSnake(ctx: CanvasRenderingContext2D, g: Game) {
  const p = slide(g);
  const dead = g.crash !== null;
  const width = Math.min(g.cw, g.ch) * 0.68;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tracePath(ctx, g, p);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.lineWidth = width + 4;
  ctx.stroke();
  ctx.strokeStyle = dead ? DANGER : BODY;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = BODY_CORE;
  ctx.lineWidth = width * 0.22;
  ctx.stroke();

  const [ax, ay] = center(g, g.body[1]);
  const [bx, by] = center(g, g.body[0]);
  const [dx, dy] = delta(g, g.body[1], g.body[0]);
  const color = dead ? DANGER : PLAYER.stroke;
  drawHeadAt(ctx, g, ax + dx * g.cw * p, ay + dy * g.ch * p, color);
  // cruzando a borda: a outra metade já aparece do lado oposto
  if (Math.abs(ax + dx * g.cw - bx) > 1 || Math.abs(ay + dy * g.ch - by) > 1) {
    drawHeadAt(ctx, g, bx - dx * g.cw * (1 - p), by - dy * g.ch * (1 - p), color);
  }
}

function drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, `rgba(${rgb}, 0.55)`);
  glow.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function outlinedFill(ctx: CanvasRenderingContext2D, color: string) {
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.outline;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawFood(ctx: CanvasRenderingContext2D, g: Game) {
  if (g.food === null) {
    return;
  }
  const [x, y] = center(g, g.food);
  const pulse = 1 + 0.14 * Math.sin(g.time * 7);
  drawGlow(ctx, x, y, 26 * pulse, '166, 255, 107');
  ctx.beginPath();
  ctx.arc(x, y, 8 * pulse, 0, Math.PI * 2);
  outlinedFill(ctx, FOOD);
}

function drawGolden(ctx: CanvasRenderingContext2D, g: Game) {
  if (!g.golden) {
    return;
  }
  const [x, y] = center(g, g.golden.cell);
  const left = g.golden.ttl / RULES.goldenLife;
  // pisca quando está para sumir
  if (g.golden.ttl < 2 && Math.floor(g.time * 8) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  const pulse = 1 + 0.12 * Math.sin(g.time * 10);
  drawGlow(ctx, x, y, 40 * pulse, '255, 210, 74');
  const r = 11 * pulse;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  outlinedFill(ctx, GOLD);
  // anel do tempo que resta
  ctx.beginPath();
  ctx.arc(x, y, 17, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPops(ctx: CanvasRenderingContext2D, g: Game) {
  for (const pop of g.pops) {
    const [x, y] = center(g, pop.cell);
    const age = 1 - pop.ttl / RULES.popLife;
    const color = pop.golden ? GOLD : FOOD;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath();
    ctx.arc(x, y, 8 + age * 26, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    text(ctx, `+${pop.points}`, x, y - 26 - age * 24, color, pop.golden ? BANNER_FONT : HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    best: number;
    width: number;
    height: number;
    layout: ArenaLayout;
    t: SerpenteText;
    common: CommonText;
    herX: number;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, []);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  const s = scenery(g);
  ctx.fillStyle = DOT;
  ctx.fill(s.dots);
  ctx.fillStyle = SOLID;
  ctx.fill(s.solid);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = SOLID_EDGE;
  ctx.stroke(s.edges);
  ctx.fillStyle = DANGER;
  ctx.fill(s.marks);
  // em monitor ultrawide a arena não chega à borda da tela (e no toque o mundo termina acima
  // dos botões): mostra onde o mundo dá a volta
  if (layout.arena.x > 0 || g.height < layout.arena.height - 1) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = BORDER;
    ctx.strokeRect(0, 0, g.width, g.height);
  }
  drawFood(ctx, g);
  drawGolden(ctx, g);
  drawSnake(ctx, g);
  drawPops(ctx, g);
  if (g.delay > 0 && g.phase === 'playing') {
    // anel que fecha na cabeça até ela sair andando
    const [x, y] = center(g, g.body[0]);
    ctx.beginPath();
    ctx.arc(x, y, 18 + (g.delay / RULES.startDelay) * 60, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = PLAYER.stroke;
    ctx.stroke();
  }
  ctx.restore();
  if (g.phase === 'playing' && !g.crash) {
    drawBanner(ctx, t.hud.banner, width, height, o.herX, g.time);
  }
  const lines: HudLine[] = [
    [`${common.hud.score}  ${g.score}`],
    [`${common.hud.level}  ${g.level}`],
    [`${t.hud.length}  ${g.body.length}`],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ];
  if (g.streak >= RULES.comboMin && g.time - g.lastEat <= RULES.comboWindow) {
    lines.push([`${t.hud.combo}  x${g.streak}`, FOOD]);
  }
  if (g.golden) {
    lines.push([`${t.hud.golden}  ${Math.ceil(g.golden.ttl)}s`, GOLD]);
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, lines);
}
