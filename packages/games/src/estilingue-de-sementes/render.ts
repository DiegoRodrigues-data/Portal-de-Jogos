// Desenho do Estilingue de Sementes: o chão de terra com capim do Cerrado, os buracos
// (com broto quando plantados), o cupinzeiro, o estilingue de forquilha com o elástico
// esticado, a semente voando (com o halo de jogador), os pontos da trajetória nas
// fases fáceis, a mira do teclado, o vento e o placar.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  HUD_FONT,
  HudLine,
  outlined,
  PLAYER,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, groundY, levelCount, previewPoints, RULES, slingPoint, unit } from './engine';
import type { EstilingueText } from './text';

const EARTH = '#7a5230';
const GRASS = '#6f9a3b';
const MOUND = '#b5653a';
const MOUND_DARK = '#7d3f20';
const WOOD = '#8b5a2b';
const BAND = '#e8644a';
const SEED = '#a0662f';
const LEAF = '#7bd35a';
const GOLD = '#ffd27a';

function drawGround(ctx: CanvasRenderingContext2D, g: Game) {
  const gy = groundY(g);
  const k = unit(g);
  ctx.fillStyle = EARTH;
  ctx.fillRect(0, gy, g.width, g.height - gy);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, gy - 4 * k, g.width, 8 * k);
  ctx.strokeStyle = '#a7c957';
  ctx.lineWidth = 2;
  for (let x = 8; x < g.width; x += 23 * k) {
    const h = (6 + ((x * 7) % 9)) * k;
    ctx.beginPath();
    ctx.moveTo(x - 3, gy);
    ctx.lineTo(x, gy - h);
    ctx.lineTo(x + 3, gy);
    ctx.stroke();
  }
}

function drawHoles(ctx: CanvasRenderingContext2D, g: Game) {
  const gy = groundY(g);
  const k = unit(g);
  for (const h of g.holes) {
    ctx.beginPath();
    ctx.ellipse(h.x, gy + 4 * k, h.width / 2, 9 * k, 0, 0, Math.PI * 2);
    ctx.fillStyle = h.planted ? '#5a3a1e' : '#2a1709';
    ctx.fill();
    ctx.strokeStyle = h.planted ? '#7bd35a' : GOLD;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(h.planted ? [] : [6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (h.planted) {
      // broto crescendo: caule e duas folhas
      const s = h.grow;
      const top = gy - 34 * k * s;
      ctx.strokeStyle = LEAF;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x, gy);
      ctx.lineTo(h.x, top);
      ctx.stroke();
      ctx.fillStyle = LEAF;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(
          h.x + side * 9 * k * s,
          top + 4 * k,
          10 * k * s + 0.1,
          5 * k * s + 0.1,
          side * -0.5,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }
}

function drawMound(ctx: CanvasRenderingContext2D, g: Game) {
  const m = g.mound;
  if (m.height <= 0) {
    return;
  }
  const gy = groundY(g);
  ctx.beginPath();
  ctx.moveTo(m.x - m.half, gy);
  ctx.bezierCurveTo(m.x - m.half, gy - m.height * 0.9, m.x - m.half * 0.4, gy - m.height, m.x, gy - m.height);
  ctx.bezierCurveTo(m.x + m.half * 0.4, gy - m.height, m.x + m.half, gy - m.height * 0.9, m.x + m.half, gy);
  ctx.closePath();
  ctx.fillStyle = MOUND;
  ctx.fill();
  ctx.strokeStyle = MOUND_DARK;
  ctx.lineWidth = 3;
  ctx.stroke();
  // furinhos do cupinzeiro
  ctx.fillStyle = MOUND_DARK;
  for (let i = 0; i < 7; i++) {
    const y = gy - m.height * (0.15 + 0.11 * i);
    const x = m.x + Math.sin(i * 2.1) * m.half * 0.45;
    ctx.beginPath();
    ctx.ellipse(x, y, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Onde está o saquinho do elástico: no descanso ou puxado (até a puxada máxima). */
function pouch(g: Game): { x: number; y: number } {
  const p = slingPoint(g);
  if (!g.pull) {
    return p;
  }
  const dx = g.pull.to.x - g.pull.from.x;
  const dy = g.pull.to.y - g.pull.from.y;
  const max = RULES.maxPull * unit(g);
  const len = Math.hypot(dx, dy);
  const k = len > max ? max / len : 1;
  return { x: p.x + dx * k, y: p.y + dy * k };
}

function drawSling(ctx: CanvasRenderingContext2D, g: Game, back: boolean) {
  const p = slingPoint(g);
  const k = unit(g);
  const gy = groundY(g);
  const tipL = { x: p.x - 16 * k, y: p.y - 6 * k };
  const tipR = { x: p.x + 16 * k, y: p.y - 6 * k };
  const at = pouch(g);
  if (back) {
    // elástico de trás, a forquilha
    ctx.strokeStyle = BAND;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tipL.x, tipL.y);
    ctx.lineTo(at.x, at.y);
    ctx.stroke();
    ctx.strokeStyle = WOOD;
    ctx.lineCap = 'round';
    ctx.lineWidth = 9 * k;
    ctx.beginPath();
    ctx.moveTo(p.x, gy);
    ctx.lineTo(p.x, p.y + 26 * k);
    ctx.lineTo(tipL.x, tipL.y);
    ctx.moveTo(p.x, p.y + 26 * k);
    ctx.lineTo(tipR.x, tipR.y);
    ctx.stroke();
    ctx.lineCap = 'butt';
    return;
  }
  // elástico da frente e o saquinho
  ctx.strokeStyle = BAND;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tipR.x, tipR.y);
  ctx.lineTo(at.x, at.y);
  ctx.stroke();
  ctx.fillStyle = '#5b3a1a';
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, 10 * k, 7 * k, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeed(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number) {
  drawPlayerHalo(ctx, x, y, r * 2.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.25, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = SEED;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = PLAYER.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.3, r * 0.35, r * 0.18, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.fill();
  ctx.restore();
}

function drawWind(ctx: CanvasRenderingContext2D, g: Game, t: EstilingueText) {
  if (g.wind === 0) {
    return;
  }
  const k = unit(g);
  const cx = g.width * 0.42;
  const y = 40 * k;
  const strength = Math.abs(g.wind) / (RULES.gravity * (g.her.x - slingPoint(g).x));
  const len = (40 + strength * 600) * k;
  const dir = Math.sign(g.wind);
  text(ctx, t.hud.wind, cx, y - 30 * k, COLORS.hud, HUD_FONT, 'center');
  ctx.beginPath();
  ctx.moveTo(cx - (dir * len) / 2, y);
  ctx.lineTo(cx + (dir * len) / 2, y);
  ctx.lineTo(cx + (dir * len) / 2 - dir * 12 * k, y - 9 * k);
  ctx.moveTo(cx + (dir * len) / 2, y);
  ctx.lineTo(cx + (dir * len) / 2 - dir * 12 * k, y + 9 * k);
  outlined(ctx, '#bde0fe', 3);
  // folhinhas levadas pelo vento
  ctx.fillStyle = LEAF;
  for (let i = 0; i < 5; i++) {
    const span = g.width * 0.6;
    const x = g.width * 0.2 + ((((g.time * 90 * dir + i * 137) % span) + span) % span);
    const yy = y + 20 * k + Math.sin(g.time * 3 + i) * 10 * k + i * 8 * k;
    ctx.beginPath();
    ctx.ellipse(x, yy, 5 * k, 2.5 * k, g.time * 2 + i, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    width: number;
    height: number;
    layout: ArenaLayout;
    stars: Star[];
    keyboard: boolean;
    t: EstilingueText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height } = o;
  const k = unit(g);
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawGround(ctx, g);
  drawHoles(ctx, g);
  drawMound(ctx, g);
  drawSling(ctx, g, true);
  const playing = g.phase === 'playing';
  const ready = playing && !g.shot && g.between === 0 && g.seeds > 0;
  if (ready && (g.pull || o.keyboard)) {
    // pontos da trajetória (nas fases fáceis) ou só a direção
    const pts = previewPoints(g);
    pts.forEach((p, i) => {
      ctx.globalAlpha = 0.9 * (1 - i / (pts.length + 2));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5 * k, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (pts.length === 0) {
      const s = slingPoint(g);
      const a = (g.angle * Math.PI) / 180;
      const len = (30 + 70 * g.power) * k;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + Math.cos(a) * len, s.y - Math.sin(a) * len);
      ctx.setLineDash([6, 6]);
      outlined(ctx, '#ffffff', 2);
      ctx.setLineDash([]);
    }
  }
  if (ready) {
    const at = pouch(g);
    drawSeed(ctx, at.x, at.y, RULES.seed * k, 0);
  }
  drawSling(ctx, g, false);
  if (g.shot) {
    drawSeed(ctx, g.shot.x, g.shot.y, RULES.seed * k, g.shot.t * 8);
  }
  for (const m of g.marks) {
    ctx.globalAlpha = Math.min(1, m.ttl);
    if (m.kind === 'hole') {
      text(ctx, t.hud.planted, m.x, m.y - 70 * k - (1.2 - m.ttl) * 30, GOLD, HUD_FONT, 'center');
    } else {
      // poeirinha onde a semente caiu
      ctx.fillStyle = 'rgba(230, 200, 160, 0.8)';
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i * Math.PI) / 4;
        const d = (1.2 - m.ttl) * 30 * k;
        ctx.beginPath();
        ctx.arc(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.6, 3 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  drawWind(ctx, g, t);
  const left = g.holes.filter((h) => !h.planted).length;
  const herRight = layout.herRight;
  const lines: HudLine[] = [
    [t.hud.level(g.level, levelCount())],
    [`${common.hud.score}  ${g.score}`],
    [`${t.hud.seeds}  ${'●'.repeat(g.seeds)}`, g.seeds <= left ? GOLD : undefined],
    [`${t.hud.holes}  ${left}`],
  ];
  drawHudAt(ctx, herRight ? 24 : g.width - 24, 16, herRight ? 'left' : 'right', lines);
  if (g.between > 0) {
    ctx.globalAlpha = Math.min(1, g.between * 2);
    text(ctx, '⭐', (slingPoint(g).x + g.her.x) / 2, groundY(g) * 0.4, GOLD, BANNER_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (playing && g.between === 0) {
    const herX = layout.arena.x + layout.her.x + layout.her.width / 2;
    drawBanner(ctx, t.hud.banner(g.level), width, height, herX, g.levelTime, 1.6);
  }
}
