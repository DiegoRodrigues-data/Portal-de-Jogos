// Desenho do Desvio Infinito num canvas 2D, um quadro por vez, na tela inteira
// (sem moldura): só o véu de shared/draw, e o corredor delimitado por paredes de
// blocos (os mesmos dos que caem, mais apagados) rolando na velocidade do jogo. Fora
// delas o cenário do portal aparece. Blocos vermelhos (perigo), faixas de bônus
// douradas com setas, a nave ciano de shared/draw, um brilho dourado nas paredes ao
// pegar bônus e o aviso "VELOCIDADE +", centrado no corredor.
import type { ArenaLayout } from '../shared/layout';
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawShip,
  drawSparks,
  HUD_FONT,
  HudLine,
  outlined,
  Star,
  text,
} from '../shared/draw';
import type { CommonText } from '../shared/text';
import { Bonus, Game, meters, Row, RULES, Spark } from './engine';
import type { DesvioText } from './text';

const BLOCK = '#ff5a6e';
const BONUS = '#ffd27a';
const SPARK_COLOR = { bonus: BONUS, crash: BLOCK } as const;

function drawRow(ctx: CanvasRenderingContext2D, r: Row, u: number) {
  for (const b of r.blocks) {
    // um pouco de recuo entre blocos vizinhos, para lerem como peças
    const x = b.x + 1.5 * u;
    const w = Math.max(2, b.w - 3 * u);
    ctx.fillStyle = 'rgba(70, 10, 22, 0.55)';
    ctx.fillRect(x, r.y, w, r.h);
    ctx.beginPath();
    ctx.rect(x, r.y, w, r.h);
    outlined(ctx, BLOCK);
  }
}

function drawBonus(ctx: CanvasRenderingContext2D, b: Bonus, u: number) {
  const glow = 0.25 + 0.15 * Math.sin(b.phase);
  ctx.fillStyle = `rgba(255, 210, 122, ${glow})`;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  outlined(ctx, BONUS, 1.5);
  // setas para baixo dentro da faixa
  ctx.beginPath();
  for (let i = 1; i <= 3; i++) {
    const cx = b.x + (b.w * i) / 4;
    ctx.moveTo(cx - 5 * u, b.y + b.h * 0.3);
    ctx.lineTo(cx, b.y + b.h * 0.75);
    ctx.lineTo(cx + 5 * u, b.y + b.h * 0.3);
  }
  ctx.strokeStyle = BONUS;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// Paredes: uma coluna de blocos de cada lado, logo fora do corredor, descendo com
// ele. No brilho do bônus, o contorno esquenta para o dourado.
function drawWalls(ctx: CanvasRenderingContext2D, g: Game) {
  const u = g.unit;
  const wall = RULES.corridor.wall * u;
  const h = RULES.wallBlock.height * u;
  const period = h + RULES.wallBlock.gap * u;
  const glow = g.flash / RULES.flashLife;
  ctx.beginPath();
  for (let y = (g.scroll % period) - period; y < g.height; y += period) {
    ctx.rect(g.left - wall, y, wall - 3 * u, h);
    ctx.rect(g.left + g.cw + 3 * u, y, wall - 3 * u, h);
  }
  ctx.fillStyle = 'rgba(70, 10, 22, 0.35)';
  ctx.fill();
  outlined(ctx, 'rgba(255, 90, 110, 0.5)', 1.5);
  if (glow > 0) {
    ctx.globalAlpha = glow;
    ctx.strokeStyle = BONUS;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** `t`/`common`: textos no idioma em uso (text.ts, shared/text.ts). */
export type DrawOptions = {
  stars: Star[];
  best: number | null;
  layout: ArenaLayout;
  t: DesvioText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, width: number, height: number, o: DrawOptions) {
  const { arena, hud } = o.layout;
  drawBackdrop(ctx, width, height, o.stars);
  const u = g.unit;
  const mid = g.left + g.cw / 2;

  ctx.save();
  ctx.translate(arena.x, arena.y);
  drawWalls(ctx, g);
  for (const b of g.bonuses) {
    drawBonus(ctx, b, u);
  }
  for (const r of g.rows) {
    drawRow(ctx, r, u);
  }
  drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
  if (g.ship.alive) {
    // a nave de shared/draw tem o tamanho de 1 u: escala com o campo
    ctx.save();
    ctx.translate(g.ship.x, g.ship.y);
    ctx.scale(u, u);
    drawShip(ctx, { x: 0, y: 0, angle: g.ship.angle, thrusting: g.ship.thrusting }, g.time);
    ctx.restore();
  }
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    text(ctx, p.text, p.x, p.y, BONUS, HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
  if (g.notice > 0) {
    ctx.globalAlpha = Math.min(1, g.notice / 0.4);
    text(ctx, o.t.faster, mid, g.height * 0.14, BONUS, HUD_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  if (g.phase === 'playing' && g.time < 2) {
    ctx.globalAlpha = Math.min(1, (2 - g.time) / 0.6);
    text(ctx, o.t.banner, mid, g.height * 0.36, COLORS.ship, BANNER_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  const lines: HudLine[] = [
    [`${o.t.hud.distance} ${meters(g)} m`],
    [
      `${Math.round(g.speed * RULES.metersPerUnit)} m/s · ${o.common.hud.level} ${g.level}${g.level === RULES.maxLevel ? ` (${o.t.hud.max})` : ''}`,
      BLOCK,
    ],
    [`${o.t.hud.bonus} ${g.bonusesTaken}`, BONUS],
    [g.phase === 'playing' ? o.t.running : o.common.phase[g.phase], COLORS.dim],
  ];
  if (o.best !== null) {
    lines.push([`${o.common.hud.best} ${o.best} m`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
