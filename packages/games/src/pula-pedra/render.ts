// Desenho do Pula-Pedra: o riacho atravessando a tela, as margens com capim, as pedras
// (a próxima pulsa e um anel fecha sobre ela até a batida), a fruta-do-lobo na outra
// margem, o Guará pulando (a arte dele, com a careta do momento) e o placar com figuras.
import type { Expression } from '../core/mascot';
import { drawBackdrop, drawHudAt, outlined, Star } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { chanceTime, Game, guaraPoint, HUD_BOX, hopEvery, nearestChance, partying, RULES } from './engine';

const WATER = '#1c5d8c';
const WATER_LIGHT = '#3d8fc4';
const BANK = '#2f5d34';
const GRASS = '#3f7d45';
const STONE = '#8a8f99';
const STONE_DARK = '#5d626b';
const RING = '#ffd23f';
const WAIT = '#aab4dc';

export type GuaraArt = Partial<Record<Expression, HTMLImageElement>>;

function emoji(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  ctx.font = `${Math.round(size)}px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a cor do preenchimento (e a transparência dela) vale também para o emoji
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y);
}

function drawRiver(ctx: CanvasRenderingContext2D, g: Game, w: number) {
  const r = g.stoneRadius;
  const first = g.path[0];
  const last = g.path[g.path.length - 1];
  const top = last.y + r * 0.4;
  const bottom = first.y - r * 0.4;
  // margens
  ctx.fillStyle = BANK;
  ctx.fillRect(0, top - g.guaraHeight * 0.8, w, g.guaraHeight * 0.8);
  ctx.fillRect(0, bottom, w, g.height - bottom);
  // água com ondinhas correndo para o lado
  ctx.fillStyle = WATER;
  ctx.fillRect(0, top, w, bottom - top);
  ctx.strokeStyle = WATER_LIGHT;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.45;
  for (let y = top + 18; y < bottom - 8; y += 34) {
    ctx.beginPath();
    for (let x = -40; x <= w + 40; x += 10) {
      const xx = x + ((g.clock * 50 + y * 3) % 40);
      const yy = y + Math.sin(xx / 30) * 4;
      if (x === -40) {
        ctx.moveTo(xx, yy);
      } else {
        ctx.lineTo(xx, yy);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // capim nas bordas da água
  ctx.fillStyle = GRASS;
  for (let x = 0; x < w; x += 16) {
    const h = 10 + ((x * 7) % 13);
    for (const [y, dir] of [
      [top, -1],
      [bottom, 1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 5, y + dir * h);
      ctx.lineTo(x + 10, y);
      ctx.fill();
    }
  }
}

function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, glow: number) {
  if (glow > 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 210, 63, ${0.35 * glow})`;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 5, r, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fillStyle = STONE_DARK;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = STONE;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.2, r * 0.3, r * 0.14, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();
}

/** O anel que fecha sobre a próxima pedra e encosta nela na batida. */
function drawApproach(ctx: CanvasRenderingContext2D, g: Game) {
  const next = g.path[g.at + 1];
  if (!next || g.phase !== 'playing' || partying(g) || g.hop) {
    return;
  }
  // a próxima chance que ainda pode valer
  let j = nearestChance(g);
  if (g.clock > chanceTime(g, j)) {
    j += 1;
  }
  const until = chanceTime(g, j) - g.clock;
  const k = Math.max(0, Math.min(1, until / hopEvery(g)));
  const r = g.stoneRadius * (1 + 1.4 * k);
  const waiting = j <= g.waitUntil;
  ctx.globalAlpha = 0.35 + 0.65 * (1 - k);
  ctx.beginPath();
  ctx.ellipse(next.x, next.y, r, r * 0.6, 0, 0, Math.PI * 2);
  outlined(ctx, waiting ? WAIT : RING, waiting ? 2 : 4);
  ctx.globalAlpha = 1;
}

function drawGuara(ctx: CanvasRenderingContext2D, g: Game, art: GuaraArt) {
  const p = guaraPoint(g);
  const party = partying(g) && g.at === g.path.length - 1;
  const expression: Expression = party
    ? 'celebrate'
    : g.wobble > 0
      ? 'surprise'
      : p.air > 0
        ? 'joy'
        : 'neutral';
  const img = art[expression] ?? art.neutral;
  const h = g.guaraHeight;
  // bate o pé na batida enquanto espera
  const beatPhase = ((g.clock - RULES.musicLead) / RULES.beat) % 1;
  const bob = p.air > 0 ? 0 : Math.max(0, 1 - beatPhase * 4) * 4;
  ctx.save();
  ctx.translate(p.x, p.y + g.stoneRadius * 0.2 - bob);
  if (g.wobble > 0) {
    ctx.rotate(Math.sin(g.wobble * 30) * 0.12);
  }
  if (img && img.complete && img.naturalWidth > 0) {
    const w = (h * img.naturalWidth) / img.naturalHeight;
    ctx.drawImage(img, -w / 2, -h, w, h);
  } else {
    // sem a arte (carregando): um lobinho de formas simples
    ctx.fillStyle = '#d9772b';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.35, h * 0.22, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -h * 0.78, h * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: { stars: Star[]; best: number; width: number; height: number; layout: ArenaLayout; art: GuaraArt },
) {
  const { layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawRiver(ctx, g, layout.arena.width);
  const beatPhase = ((g.clock - RULES.musicLead) / RULES.beat) % 1;
  const pulse = g.phase === 'playing' ? Math.max(0, 1 - beatPhase * 3) : 0;
  const last = g.path.length - 1;
  g.path.forEach((p, i) => {
    if (i === 0 || i === last) {
      return; // as margens
    }
    drawStone(ctx, p.x, p.y, g.stoneRadius, i === g.at + 1 ? 0.4 + 0.6 * pulse : 0);
  });
  // a fruta-do-lobo espera do outro lado
  const goal = g.path[last];
  emoji(ctx, '🍈', goal.x + g.guaraHeight * 0.55, goal.y - g.stoneRadius * 0.3, g.stoneRadius * 1.1);
  drawApproach(ctx, g);
  drawGuara(ctx, g, o.art);
  if (partying(g) && g.at === last) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + g.clock * 3;
      emoji(
        ctx,
        i % 2 ? '✨' : '🎉',
        goal.x + Math.cos(a) * g.guaraHeight * 0.8,
        goal.y - g.guaraHeight * 0.5 + Math.sin(a) * g.guaraHeight * 0.5,
        26,
      );
    }
  }
  ctx.restore();

  drawHudAt(ctx, layout.arena.x + HUD_BOX.x + 20, HUD_BOX.y + 16, 'left', [
    [`⏱ ${Math.ceil(g.timeLeft)}`, g.timeLeft <= 10 ? '#ffd27a' : undefined],
    [`⭐ ${g.score}`],
    [`🌊 ${g.crossings}`],
    ...(o.best > 0 ? ([[`🏆 ${o.best}`, 'rgba(232, 246, 255, 0.6)']] as [string, string][]) : []),
  ]);
}
