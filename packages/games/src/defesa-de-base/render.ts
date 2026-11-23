// Desenho da Defesa de Base num canvas 2D, um quadro por vez, na tela inteira (sem
// moldura: shared/layout.ts → arenaLayout). Mísseis vermelhos com rastro (perigo),
// projéteis amarelos, explosões laranja (a do tiro) e magenta (as da cadeia), a base
// no pé da tela com segmentos que racham a cada míssil, um escudo em volta dela que
// pisca quando é atingida (ela é desenhada por cima do canvas), e o canhão ciano com
// uma linha de mira tracejada. O placar fica no canto de cima oposto ao dela.
import type { ArenaLayout } from '../shared/layout';
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HUD_FONT,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { CommonText } from '../shared/text';
import { baseTop, Explosion, Game, Missile, RULES, Spark } from './engine';
import type { DefesaText } from './text';

const MISSILE = '#ff5a6e';
const SHELL = '#ffe066';
const BLAST = '#ffb347';
const CHAIN = '#ff7df0';
const SPARK_COLOR = { missile: MISSILE, base: BLAST, her: MISSILE } as const;

/** Cor da integridade: verde cheia, amarela no meio, vermelha no fim. */
export function integrityColor(integrity: number) {
  return `hsl(${Math.round((120 * integrity) / RULES.integrity)}, 85%, 58%)`;
}

function drawMissile(ctx: CanvasRenderingContext2D, m: Missile, time: number) {
  // rastro: do ponto de partida até a ponta, mais forte perto dela
  const grad = ctx.createLinearGradient(m.sx, m.sy, m.x, m.y);
  grad.addColorStop(0, 'rgba(255, 90, 110, 0)');
  grad.addColorStop(1, 'rgba(255, 90, 110, 0.75)');
  ctx.beginPath();
  ctx.moveTo(m.sx, m.sy);
  ctx.lineTo(m.x, m.y);
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.stroke();
  // ponta: losango na direção do voo, com o núcleo piscando
  const a = Math.atan2(m.vy, m.vx);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(0, -5);
  ctx.lineTo(-6, 0);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.restore();
  ctx.fillStyle = 'rgba(60, 8, 16, 0.6)';
  ctx.fill();
  outlined(ctx, MISSILE);
  if (Math.floor(time * 6) % 2 === 0) {
    ctx.beginPath();
    ctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1f3';
    ctx.fill();
  }
}

function drawExplosion(ctx: CanvasRenderingContext2D, e: Explosion) {
  if (e.radius <= 0.5) {
    return;
  }
  const color = e.maxRadius === RULES.explosion.chainRadius ? CHAIN : BLAST;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  ctx.fillStyle = color === CHAIN ? 'rgba(255, 125, 240, 0.22)' : 'rgba(255, 179, 71, 0.25)';
  ctx.fill();
  outlined(ctx, color, 2.5);
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 230, 0.35)';
  ctx.fill();
}

// A base: segmentos na cor da integridade; o que levou um míssil racha e escurece, o
// que levou dois ou mais fica apagado. Pisca em branco logo depois de um acerto.
function drawBase(ctx: CanvasRenderingContext2D, g: Game) {
  const top = baseTop(g);
  const n = RULES.baseSegments;
  const gap = 6;
  const bw = (g.baseRight - g.baseLeft - gap * (n - 1)) / n;
  const flash = g.time - g.baseFlashAt < RULES.flash && Math.floor(g.time * 12) % 2 === 0;
  const color = flash ? '#ffffff' : integrityColor(g.integrity);
  // chão: da borda da tela até os pés dela
  ctx.beginPath();
  ctx.moveTo(0, g.height - 3);
  ctx.lineTo(g.width, g.height - 3);
  outlined(ctx, 'rgba(125, 249, 255, 0.3)', 1);
  for (let i = 0; i < n; i++) {
    const hits = g.segmentHits[i];
    const bx = g.baseLeft + i * (bw + gap);
    ctx.beginPath();
    ctx.rect(bx, top + 4, bw, RULES.baseHeight - 10);
    ctx.fillStyle =
      hits === 0
        ? 'rgba(125, 255, 178, 0.18)'
        : hits === 1
          ? 'rgba(80, 60, 40, 0.35)'
          : 'rgba(20, 10, 14, 0.55)';
    ctx.fill();
    outlined(ctx, hits >= 2 ? 'rgba(255, 90, 110, 0.5)' : color, 1.5);
    for (let k = 0; k < Math.min(hits, 3); k++) {
      // uma rachadura por míssil
      const cx = bx + bw * (0.2 + 0.3 * k);
      ctx.beginPath();
      ctx.moveTo(cx, top + 6);
      ctx.lineTo(cx + bw * 0.08, top + 12);
      ctx.lineTo(cx - bw * 0.03, top + 16);
      ctx.lineTo(cx + bw * 0.1, top + RULES.baseHeight - 8);
      outlined(ctx, 'rgba(255, 90, 110, 0.7)', 1);
    }
  }
}

// Escudo em volta dela: uma elipse fina (aparece em volta da silhueta, já que ela é
// desenhada por cima), na cor da integridade, que pisca em vermelho quando a acertam.
function drawShield(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.body;
  const hit = g.time - g.herFlashAt < RULES.flash;
  ctx.beginPath();
  ctx.ellipse(b.x + b.width / 2, b.y + b.height / 2, b.width / 2 + 16, b.height / 2 + 14, 0, 0, Math.PI * 2);
  if (hit) {
    ctx.fillStyle = `rgba(255, 90, 110, ${0.35 * (1 - (g.time - g.herFlashAt) / RULES.flash)})`;
    ctx.fill();
  }
  ctx.globalAlpha = hit ? 1 : 0.55;
  outlined(ctx, hit ? MISSILE : integrityColor(g.integrity), hit ? 3 : 1.5);
  ctx.globalAlpha = 1;
}

function drawCannon(ctx: CanvasRenderingContext2D, g: Game) {
  const c = g.cannon;
  const sin = Math.sin(c.angle);
  const cos = Math.cos(c.angle);
  if (g.phase === 'playing') {
    // mira tracejada na direção do cano
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(c.x + sin * (RULES.barrel + 8), c.y - cos * (RULES.barrel + 8));
    ctx.lineTo(c.x + sin * (RULES.barrel + 130), c.y - cos * (RULES.barrel + 130));
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawPlayerHalo(ctx, c.x, c.y - 8, 52);
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x + sin * RULES.barrel, c.y - cos * RULES.barrel);
  playerStroke(ctx, 7, null);
  ctx.beginPath();
  ctx.arc(c.x, c.y, 18, Math.PI, 0);
  ctx.closePath();
  playerStroke(ctx, 2.5);
  ctx.beginPath();
  ctx.arc(c.x, c.y - 6, 4, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
}

/** `t`/`common`: textos no idioma em uso (text.ts, shared/text.ts). */
export type DrawOptions = {
  stars: Star[];
  best: number;
  layout: ArenaLayout;
  width: number;
  height: number;
  name: string;
  t: DefesaText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, hud } = o.layout;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  ctx.save();
  ctx.translate(arena.x, arena.y);
  drawBase(ctx, g);
  if (g.phase !== 'start') {
    drawShield(ctx, g);
    for (const m of g.missiles) {
      drawMissile(ctx, m, g.time);
    }
    for (const e of g.explosions) {
      drawExplosion(ctx, e);
    }
    for (const s of g.shells) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.012, s.y - s.vy * 0.012);
      outlined(ctx, SHELL, 2.5);
    }
    drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
    for (const p of g.popups) {
      ctx.globalAlpha = Math.max(0, p.ttl / p.life);
      const label = p.wave === null ? p.text : `${o.t.hud.wave} ${p.wave} ${p.text}`;
      text(
        ctx,
        label,
        p.x,
        p.y,
        p.text.startsWith('-') ? MISSILE : p.wave !== null ? COLORS.ship : SHELL,
        HUD_FONT,
        'center',
      );
    }
    ctx.globalAlpha = 1;
  }
  drawCannon(ctx, g);
  // faixa "ONDA n" no intervalo entre ondas, no centro da faixa livre dela (acima do canhão)
  const since = g.time - g.bannerAt;
  if (g.phase === 'playing' && !g.waveActive && since < RULES.bannerTime) {
    ctx.globalAlpha = Math.min(1, (RULES.bannerTime - since) / 0.6);
    text(ctx, `${o.t.hud.wave} ${g.wave}`, g.cannon.x, g.height * 0.38, COLORS.ship, BANNER_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  const left = g.waveActive ? g.waveSize - g.spawned + g.missiles.length : g.waveSize;
  const bars = Math.ceil((g.integrity / RULES.integrity) * 5 - 1e-9);
  const lines: [string, string?][] = [
    [`${o.common.hud.score} ${g.score}`],
    [`${o.t.hud.defense} ${'■'.repeat(bars).padEnd(5, '□')} ${g.integrity}%`, integrityColor(g.integrity)],
    [`${o.t.hud.baseHits} ${g.baseHits} · ${o.name.toUpperCase()} ${g.herHits}`, MISSILE],
    [`${o.t.hud.wave} ${g.wave} · ${o.t.hud.left} ${g.waveActive ? left : '—'}`, COLORS.ship],
    [`${o.t.hud.kills} ${g.kills}${g.bestChain > 1 ? ` · ${o.t.hud.chain} x${g.bestChain}` : ''}`, SHELL],
    [o.common.phase[g.phase], COLORS.dim],
  ];
  if (o.best > 0) {
    lines.push([`${o.common.hud.best} ${o.best}`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
