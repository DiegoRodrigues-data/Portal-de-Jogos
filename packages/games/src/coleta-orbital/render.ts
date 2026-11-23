// Desenho da Coleta Orbital num canvas 2D, um quadro por vez. Cristais verdes
// (coletáveis) com um anel que encolhe com a vida e esquenta para o vermelho;
// minas vermelhas com espinhos (perigo); a nave ciano, a mesma do Astro Defensor.
import {
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHud,
  drawShip,
  drawSparks,
  HUD_FONT,
  outlined,
  Star,
  text,
} from '../shared/draw';
import type { CommonText } from '../shared/text';
import { Crystal, Game, Mine, nearestCrystal, RULES, Spark } from './engine';
import type { ColetaText } from './text';

const CRYSTAL = '#7dffb2';
const MINE = '#ff5a6e';
const SPARK_COLOR = { crystal: CRYSTAL, mine: MINE, lost: 'rgba(232, 246, 255, 0.7)' } as const;

function drawCrystal(ctx: CanvasRenderingContext2D, c: Crystal) {
  const r = RULES.crystalRadius;
  const left = Math.max(0, c.ttl / c.life);
  // anel da vida: começa cheio e verde, encolhe e esquenta até o vermelho
  ctx.beginPath();
  ctx.arc(c.x, c.y, r + 9, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
  outlined(ctx, `hsl(${Math.round(140 * left)}, 90%, 60%)`, 3);
  // a gema: losango girando devagar, piscando no último segundo
  if (c.ttl < 1 && Math.floor(c.ttl * 8) % 2 === 1) {
    return;
  }
  const s = r * (0.9 + 0.1 * Math.sin(c.spin * 3));
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = c.spin * 0.5 + (i * Math.PI) / 2;
    const k = i % 2 === 0 ? 1 : 0.62;
    const x = c.x + Math.sin(a) * s * k;
    const y = c.y - Math.cos(a) * s * k;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(125, 255, 178, 0.3)';
  ctx.fill();
  outlined(ctx, CRYSTAL);
}

function drawMine(ctx: CanvasRenderingContext2D, m: Mine) {
  const r = RULES.mineRadius;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const k = i % 2 === 0 ? 1.25 : 0.8;
    const x = m.x + Math.cos(a) * r * k;
    const y = m.y + Math.sin(a) * r * k;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(60, 8, 16, 0.45)';
  ctx.fill();
  outlined(ctx, MINE);
  // núcleo pulsando
  ctx.beginPath();
  ctx.arc(m.x, m.y, 3.5 + 1.5 * Math.sin(m.phase), 0, Math.PI * 2);
  ctx.fillStyle = MINE;
  ctx.fill();
}

// Seta perto da nave apontando o cristal mais próximo, quando ele está longe.
function drawPointer(ctx: CanvasRenderingContext2D, g: Game) {
  const c = nearestCrystal(g);
  if (!c || Math.hypot(c.x - g.ship.x, c.y - g.ship.y) < RULES.pointerDistance) {
    return;
  }
  const a = Math.atan2(c.y - g.ship.y, c.x - g.ship.x);
  const x = g.ship.x + Math.cos(a) * 38;
  const y = g.ship.y + Math.sin(a) * 38;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.restore();
  ctx.fillStyle = CRYSTAL;
  ctx.fill();
  outlined(ctx, CRYSTAL, 1);
}

/** `t`/`common`: textos no idioma em uso (text.ts, shared/text.ts). */
export type DrawOptions = { stars: Star[]; best: number; herX: number; t: ColetaText; common: CommonText };

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  drawBackdrop(ctx, g.width, g.height, o.stars);
  if (g.phase === 'start') {
    return;
  }
  for (const m of g.mines) {
    drawMine(ctx, m);
  }
  for (const c of g.crystals) {
    drawCrystal(ctx, c);
  }
  drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
  if (g.ship.alive) {
    drawShip(ctx, g.ship, g.time);
    if (g.phase === 'playing') {
      drawPointer(ctx, g);
    }
  }
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    text(ctx, p.lost ? o.t.lost : p.text, p.x, p.y, p.lost ? MINE : CRYSTAL, HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
  const hud: [string, string?][] = [
    [`${o.common.hud.score} ${g.score}`],
    [
      `${o.t.hud.misses} ${'✕ '.repeat(g.misses)}${'○ '.repeat(Math.max(0, RULES.maxMisses - g.misses))}`.trim(),
      MINE,
    ],
    [`${o.t.hud.crystals} ${g.collected} · ${o.common.hud.level} ${g.level}`, CRYSTAL],
  ];
  if (g.combo > 1) {
    hud.push([`${o.t.hud.combo} x${g.combo}`, '#ffd27a']);
  }
  hud.push([o.common.phase[g.phase], COLORS.dim]);
  if (o.best > 0) {
    hud.push([`${o.common.hud.best} ${o.best}`, COLORS.dim]);
  }
  drawHud(ctx, g.width, o.herX, hud);
  if (g.phase === 'playing') {
    drawBanner(ctx, o.t.banner, g.width, g.height, o.herX, g.time);
  }
}
