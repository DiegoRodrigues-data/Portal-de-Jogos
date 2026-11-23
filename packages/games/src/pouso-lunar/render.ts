// Desenho do Pouso Lunar num canvas 2D, um quadro por vez. Relevo cinza-claro
// (perigo ao tocar), a plataforma amarela com listras e luzes nas pontas (o alvo), a
// cápsula ciano com as patas verdes quando o pouso seria bom ali e agora, vermelhas
// quando não; fagulhas laranja na queda. Tela inteira, sem moldura: o relevo
// translúcido atravessa o pé da área de trabalho e ela fica de pé no platô dela (o
// canvas fica atrás dela, então o trecho debaixo dela não aparece).
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HUD_FONT,
  HudLine,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { formatTime } from '../shared/random';
import type { CommonText } from '../shared/text';
import { altitude, Game, overPad, readings, RULES, Spark, withinLimits } from './engine';
import type { PousoText } from './text';

const ROCK = '#c9d1e0';
const PAD = '#ffd27a';
const OK = '#7dffb2';
const ALERT = '#ff5a6e';
const SPARK_COLOR = { fire: COLORS.flame, dust: ROCK } as const;

function drawTerrain(ctx: CanvasRenderingContext2D, g: Game) {
  const pts = g.terrain.points;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.lineTo(g.width, g.height);
  ctx.lineTo(0, g.height);
  ctx.closePath();
  // preenchimento leve: a área de trabalho continua aparecendo
  ctx.fillStyle = 'rgba(40, 46, 62, 0.32)';
  ctx.fill();
  // o contorno só por cima (sem as bordas da tela)
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  outlined(ctx, ROCK, 2);
}

// Plataforma: faixa amarela com listras escuras, luzes piscando nas pontas (verdes
// depois do pouso) e uma seta acima enquanto a cápsula está alta.
function drawPad(ctx: CanvasRenderingContext2D, g: Game) {
  const { x0, x1, y } = g.terrain.pad;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  outlined(ctx, PAD, 5);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(20, 16, 4, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  const landed = g.outcome === 'landed';
  const on = landed || Math.floor(g.time * 2.5) % 2 === 0;
  for (const x of [x0, x1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 8);
    outlined(ctx, ROCK, 1.5);
    ctx.beginPath();
    ctx.arc(x, y - 10, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = landed ? OK : on ? PAD : 'rgba(255, 210, 122, 0.25)';
    ctx.fill();
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (g.phase === 'playing' && altitude(g) > 15) {
    const cx = (x0 + x1) / 2;
    const bob = Math.sin(g.time * 4) * 4;
    ctx.beginPath();
    ctx.moveTo(cx - 8, y - 34 + bob);
    ctx.lineTo(cx, y - 24 + bob);
    ctx.lineTo(cx + 8, y - 34 + bob);
    outlined(ctx, PAD, 2.5);
  }
}

// Cápsula no referencial dela (metros × ppm): corpo, janela, patas e a chama do propulsor.
function drawCapsule(ctx: CanvasRenderingContext2D, g: Game) {
  const c = g.capsule;
  const m = g.ppm;
  // patas: verdes se, ali e agora, o pouso seria bom
  const good = withinLimits(g).all && overPad(g);
  const legs = c.landed || good ? OK : ALERT;
  drawPlayerHalo(ctx, c.x, c.y - 0.3 * m, 3.4 * m);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  if (c.thrusting && Math.floor(g.time * 30) % 3 !== 0) {
    ctx.beginPath();
    ctx.moveTo(-0.55 * m, 0.45 * m);
    ctx.lineTo(0, (1.9 + Math.random() * 0.8) * m);
    ctx.lineTo(0.55 * m, 0.45 * m);
    outlined(ctx, COLORS.flame);
  }
  // patas
  ctx.beginPath();
  ctx.moveTo(-0.9 * m, 0.2 * m);
  ctx.lineTo(-1.6 * m, 1.3 * m);
  ctx.moveTo(-1.9 * m, 1.3 * m);
  ctx.lineTo(-1.3 * m, 1.3 * m);
  ctx.moveTo(0.9 * m, 0.2 * m);
  ctx.lineTo(1.6 * m, 1.3 * m);
  ctx.moveTo(1.3 * m, 1.3 * m);
  ctx.lineTo(1.9 * m, 1.3 * m);
  outlined(ctx, legs, 3);
  // corpo: cúpula e base
  ctx.beginPath();
  ctx.moveTo(-1.25 * m, 0.3 * m);
  ctx.lineTo(-1 * m, -0.9 * m);
  ctx.quadraticCurveTo(0, -2.1 * m, 1 * m, -0.9 * m);
  ctx.lineTo(1.25 * m, 0.3 * m);
  ctx.closePath();
  playerStroke(ctx, 2.5);
  // janela
  ctx.beginPath();
  ctx.arc(0, -0.7 * m, 0.38 * m, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
  ctx.restore();
}

export type DrawOptions = {
  stars: Star[];
  layout: ArenaLayout;
  /** Tamanho da janela (o véu cobre tudo). */
  width: number;
  height: number;
  herX: number;
  /** Recorde do nível atual (segundos), ou null. */
  best: number | null;
  /** Textos no idioma em uso (text.ts, shared/text.ts). */
  t: PousoText;
  common: CommonText;
};

function hudLines(g: Game, o: DrawOptions): HudLine[] {
  const { t, common } = o;
  const L = RULES.landing;
  const r = readings(g);
  const ok = withinLimits(g);
  const flying = g.phase === 'playing' || g.phase === 'paused';
  const color = (good: boolean) => (!flying && !g.capsule.landed ? COLORS.dim : good ? OK : ALERT);
  const fuel = g.fuelMax > 0 ? g.fuel / g.fuelMax : 0;
  const bars = Math.round(fuel * 10);
  const lines: HudLine[] = [
    [`${common.hud.time} ${formatTime(g.time)}`],
    [
      `${common.hud.level} ${g.level} · ${t.hud.platform} ${Math.round((g.terrain.pad.x1 - g.terrain.pad.x0) / g.ppm)} m`,
      COLORS.dim,
    ],
    [
      `${r.vy >= 0 ? '↓' : '↑'} ${t.hud.vertical} ${Math.abs(r.vy).toFixed(1)} m/s (${t.hud.max} ${L.vy})`,
      color(ok.vy),
    ],
    [
      `${r.vx >= 0 ? '→' : '←'} ${t.hud.horizontal} ${Math.abs(r.vx).toFixed(1)} m/s (${t.hud.max} ${L.vx})`,
      color(ok.vx),
    ],
    [`${t.hud.tilt} ${Math.round(r.tilt)}° (${t.hud.max} ${L.tilt}°)`, color(ok.tilt)],
    [
      g.fuel > 0
        ? `${t.hud.fuel} ${Math.round(fuel * 100)}% ${'▮'.repeat(bars)}${'▯'.repeat(10 - bars)}`
        : t.hud.noFuel,
      fuel < 0.2 ? ALERT : COLORS.hud,
    ],
    [`${t.hud.altitude} ${Math.round(altitude(g))} m`, COLORS.dim],
    [t.phase[g.phase], COLORS.dim],
  ];
  if (o.best !== null) {
    lines.push([`${common.hud.best} ${formatTime(o.best)}`, COLORS.dim]);
  }
  return lines;
}

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  drawBackdrop(ctx, o.width, o.height, o.stars);
  const { arena, hud } = o.layout;
  if (g.phase === 'start') {
    return;
  }
  ctx.save();
  ctx.translate(arena.x, arena.y);
  ctx.beginPath();
  ctx.rect(0, 0, arena.width, arena.height);
  ctx.clip();
  drawTerrain(ctx, g);
  drawPad(ctx, g);
  if (g.capsule.alive) {
    drawCapsule(ctx, g);
  }
  drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
  if (g.capsule.landed) {
    text(ctx, o.t.hud.landed, g.capsule.x, g.capsule.y - 3.5 * g.ppm, OK, HUD_FONT, 'center');
  } else if (g.phase === 'playing' && g.fuel <= 0 && Math.floor(g.time * 3) % 2 === 0) {
    text(ctx, o.t.hud.noFuel, arena.width / 2, 16, ALERT, HUD_FONT, 'center');
  }
  ctx.restore();
  drawHudAt(ctx, hud.x, hud.y, hud.align, hudLines(g, o));
  if (g.phase === 'playing') {
    drawBanner(
      ctx,
      g.level > 1 ? `${o.common.hud.level} ${g.level}` : o.t.hud.banner,
      o.width,
      o.height,
      o.herX,
      g.time,
    );
  }
}
