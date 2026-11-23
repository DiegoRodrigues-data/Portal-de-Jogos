// Desenho do NotEco num canvas 2D, um quadro por vez, na tela inteira: só o véu
// translúcido (o cenário do portal aparece), sem moldura; a arena é transladada para
// (arena.x, arena.y) e o placar fica no canto de cima oposto ao dela. Ela é desenhada
// por cima do canvas, então nada importante fica atrás dela. Pontos: o ativo
// dourado e pulsando, os pendentes em anéis discretos, os concluídos verdes e cheios
// (a chegada tem anel duplo); obstáculos estáticos laranja (rochas), móveis rosa com
// rastro; o foguete ciano, o mesmo dos outros jogos, piscando enquanto invulnerável.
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
import { formatTime } from '../shared/random';
import type { CommonText } from '../shared/text';
import { captureRadius, Game, letter, nextPoint, Obstacle, RULES, Spark, totalTime } from './engine';
import type { NotEcoText } from './text';

const ACTIVE = '#ffd27a';
const DONE = '#7dffb2';
const PENDING = 'rgba(232, 246, 255, 0.5)';
const ROCK = '#ff9a5c';
const DRIFTER = '#ff5a8a';
const CRASH = '#ff5a6e';
const SPARK_COLOR = { point: DONE, crash: CRASH } as const;
const LETTER_FONT = '700 15px ui-monospace, Menlo, Consolas, monospace';

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

// Linha tracejada fraca ligando os pontos que faltam, na ordem.
function drawRoute(ctx: CanvasRenderingContext2D, g: Game) {
  if (g.reached >= g.points.length) {
    return;
  }
  ctx.beginPath();
  ctx.moveTo(g.points[g.reached - 1].x, g.points[g.reached - 1].y);
  for (let i = g.reached; i < g.points.length; i++) {
    ctx.lineTo(g.points[i].x, g.points[i].y);
  }
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPoints(ctx: CanvasRenderingContext2D, g: Game, clock: number) {
  const r = captureRadius(g);
  const last = g.points.length - 1;
  for (let i = 0; i < g.points.length; i++) {
    const p = g.points[i];
    if (i < g.reached) {
      // concluído: disco verde cheio, menor
      circle(ctx, p.x, p.y, r * 0.55);
      ctx.fillStyle = 'rgba(125, 255, 178, 0.35)';
      ctx.fill();
      outlined(ctx, DONE, 2);
      text(ctx, letter(i), p.x, p.y - 8, DONE, LETTER_FONT, 'center');
      continue;
    }
    const active = i === g.reached;
    const color = active ? ACTIVE : PENDING;
    const pulse = active ? 1 + 0.12 * Math.sin(clock * 6) : 1;
    if (active) {
      circle(ctx, p.x, p.y, r * pulse);
      ctx.fillStyle = 'rgba(255, 210, 122, 0.16)';
      ctx.fill();
    }
    circle(ctx, p.x, p.y, r * pulse);
    outlined(ctx, color, active ? 3 : 1.5);
    if (i === last) {
      circle(ctx, p.x, p.y, r * pulse + 6);
      outlined(ctx, color, active ? 2 : 1);
    }
    text(ctx, letter(i), p.x, p.y - 8, color, LETTER_FONT, 'center');
  }
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle) {
  const r = o.radius;
  if (o.moving) {
    // rastro curto atrás, na direção oposta à deriva
    const v = Math.hypot(o.vx, o.vy) || 1;
    ctx.beginPath();
    ctx.moveTo(o.px - (o.vx / v) * r * 1.1, o.py - (o.vy / v) * r * 1.1);
    ctx.lineTo(o.px - (o.vx / v) * r * 2.2, o.py - (o.vy / v) * r * 2.2);
    outlined(ctx, 'rgba(255, 90, 138, 0.5)', 2);
  }
  // rocha irregular: raio de cada vértice fixo por obstáculo, girando devagar
  const sides = 9;
  const seed = o.r * 997;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = o.spin + (i / sides) * Math.PI * 2;
    const k = 0.84 + 0.16 * Math.sin(seed + i * 2.3);
    const x = o.px + Math.cos(a) * r * k;
    const y = o.py + Math.sin(a) * r * k;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = o.moving ? 'rgba(90, 10, 40, 0.45)' : 'rgba(80, 30, 8, 0.45)';
  ctx.fill();
  outlined(ctx, o.moving ? DRIFTER : ROCK);
}

// Seta perto do foguete apontando o próximo ponto, quando ele está longe.
function drawPointer(ctx: CanvasRenderingContext2D, g: Game) {
  const p = nextPoint(g);
  if (!p || Math.hypot(p.x - g.ship.x, p.y - g.ship.y) < RULES.pointerDistance) {
    return;
  }
  const a = Math.atan2(p.y - g.ship.y, p.x - g.ship.x);
  ctx.save();
  ctx.translate(g.ship.x + Math.cos(a) * 38, g.ship.y + Math.sin(a) * 38);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -7);
  ctx.lineTo(-5, 7);
  ctx.closePath();
  ctx.restore();
  ctx.fillStyle = ACTIVE;
  ctx.fill();
  outlined(ctx, ACTIVE, 1);
}

// Contagem 3-2-1 e o "VAI!" no meio do lado livre dela.
function drawCountdown(
  ctx: CanvasRenderingContext2D,
  g: Game,
  free: { x: number; width: number },
  go: string,
) {
  let value = '';
  if (g.phase === 'countdown' || (g.phase === 'paused' && g.resumeTo === 'countdown')) {
    value = String(Math.max(1, Math.ceil(g.countdown)));
  } else if (g.phase === 'playing' && g.sinceGo < 0.8) {
    value = go;
  }
  if (value) {
    text(ctx, value, free.x + free.width / 2, g.height * 0.42, ACTIVE, BANNER_FONT, 'center');
  }
}

export type DrawOptions = {
  stars: Star[];
  /** Melhor tempo (s) ou null. */
  best: number | null;
  layout: ArenaLayout;
  /** Tamanho da janela (o véu cobre tudo). */
  width: number;
  height: number;
  /** Relógio de desenho (s), para pulsar mesmo na contagem. */
  clock: number;
  /** Textos no idioma em uso (text.ts, shared/text.ts). */
  t: NotEcoText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, hud, free } = o.layout;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  if (g.phase === 'start') {
    return;
  }
  ctx.save();
  ctx.translate(arena.x, arena.y);
  ctx.beginPath();
  ctx.rect(0, 0, g.width, g.height);
  ctx.clip();
  drawRoute(ctx, g);
  drawPoints(ctx, g, o.clock);
  for (const ob of g.obstacles) {
    drawObstacle(ctx, ob);
  }
  drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
  // piscando enquanto invulnerável
  if (g.invulnerable <= 0 || Math.floor(g.invulnerable * 10) % 2 === 0) {
    drawShip(ctx, g.ship, o.clock);
  }
  if (g.phase === 'playing') {
    drawPointer(ctx, g);
  }
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.ttl / 0.4));
    text(ctx, p.text, p.x, p.y, p.color === 'crash' ? CRASH : DONE, HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
  drawCountdown(ctx, g, free, o.t.go);
  ctx.restore();

  const next = nextPoint(g);
  const lines: HudLine[] = [
    [`${o.common.hud.time} ${formatTime(totalTime(g))}`],
    [
      `${next ? `${o.t.hud.next} ${letter(g.reached)}` : o.t.hud.finish} · ${g.reached}/${g.points.length}`,
      ACTIVE,
    ],
    [`${o.t.hud.collisions} ${g.collisions} · +${g.penalty} s`, g.collisions > 0 ? CRASH : COLORS.dim],
  ];
  if (g.flash) {
    lines.push([`${o.t.hud.split} ${g.flash.text}`, DONE]);
  }
  const phases: Record<Game['phase'], string> = { ...o.common.phase, ...o.t.phase };
  lines.push([phases[g.phase], COLORS.dim]);
  if (o.best !== null) {
    lines.push([`${o.common.hud.best} ${formatTime(o.best)}`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
