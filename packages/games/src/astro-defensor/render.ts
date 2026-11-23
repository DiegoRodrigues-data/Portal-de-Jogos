// Desenho do Astro Defensor num canvas 2D, um quadro por vez. Só formas
// geométricas: nada de imagens. O véu, as estrelas, a nave e o placar vêm de
// shared/draw.ts, comuns aos minijogos.
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHud,
  drawShip,
  drawSparks,
  outlined,
  Star,
} from '../shared/draw';
import type { CommonText } from '../shared/text';
import type { Game, Rock, Spark } from './engine';
import type { AstroText } from './text';

const ROCK = '#ffd27a';
const SHOT = '#ff7ad9';
const SPARK_COLOR = { rock: ROCK, ship: COLORS.ship, shield: '#ff6b6b' } as const;

function drawRock(ctx: CanvasRenderingContext2D, r: Rock) {
  const n = r.shape.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = r.angle + (i / n) * Math.PI * 2;
    const x = r.x + Math.cos(a) * r.r * r.shape[i];
    const y = r.y + Math.sin(a) * r.r * r.shape[i];
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(30, 20, 8, 0.35)';
  ctx.fill();
  outlined(ctx, ROCK);
}

// Bolha em volta dela no modo defesa (ela fica por cima, então aparece a borda):
// a cor vai do verde ao vermelho com o escudo.
function drawShield(ctx: CanvasRenderingContext2D, g: Game, maxShield: number) {
  const t = g.target;
  const ratio = Math.max(0, g.shield / maxShield);
  const hue = Math.round(120 * ratio);
  ctx.beginPath();
  ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
  ctx.fillStyle = `hsla(${hue}, 90%, 60%, 0.08)`;
  ctx.fill();
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -g.time * 20;
  outlined(ctx, `hsla(${hue}, 90%, 60%, 0.8)`, 2.5);
  ctx.setLineDash([]);
}

/** `t`/`common`: textos no idioma em uso (text.ts, shared/text.ts). */
export type DrawOptions = {
  stars: Star[];
  maxShield: number;
  best: number;
  banner: string | null;
  t: AstroText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  drawBackdrop(ctx, g.width, g.height, o.stars);
  if (g.phase === 'start') {
    return;
  }
  if (g.mode === 'defend') {
    drawShield(ctx, g, o.maxShield);
  }
  for (const r of g.rocks) {
    drawRock(ctx, r);
  }
  ctx.fillStyle = SHOT;
  for (const s of g.shots) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
  // piscando enquanto está imune
  const ship = g.ship;
  if (ship.alive && !(g.time < ship.invulnerableUntil && Math.floor(g.time * 8) % 2 === 1)) {
    drawShip(ctx, ship, g.time);
  }
  const hud: [string, string?][] = [
    [`${o.common.hud.score} ${g.score}`],
    [`${o.common.hud.lives}  ${'▲ '.repeat(Math.max(0, g.lives)).trim() || '—'}`, COLORS.ship],
  ];
  if (g.mode === 'defend') {
    hud.push([
      `${o.t.shield} ${'●'.repeat(Math.max(0, g.shield))}${'○'.repeat(Math.max(0, o.maxShield - g.shield))}`,
      '#9dff9d',
    ]);
  }
  hud.push(
    [`${o.common.hud.level}  ${g.level}`],
    [`${o.common.phase[g.phase]} · ${o.t.modes[g.mode].toUpperCase()}`, COLORS.dim],
  );
  if (o.best > 0) {
    hud.push([`${o.common.hud.best} ${o.best}`, COLORS.dim]);
  }
  drawHud(ctx, g.width, g.target.x, hud);
  // nome do modo no começo da partida, sumindo
  if (o.banner && g.phase === 'playing') {
    drawBanner(ctx, o.banner, g.width, g.height, g.target.x, g.time);
  }
}
