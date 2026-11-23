// Desenho dos Vaga-lumes: noite do Cerrado (estrelas, capim e a silhueta de um pequizeiro),
// os vaga-lumes voando parados no lugar, a luz de quem pisca, a vez de quem joga
// (👀 olhar, 👆 tocar) com bolinhas do tamanho da sequência e o placar com figuras.
import { drawBackdrop, drawHudAt, outlined, PLAYER, Star } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { Game, RULES } from './engine';

const GLOW = '255, 236, 110';
const HINT = '255, 170, 80';
const SILHOUETTE = '#0d2418';
const BUG = '#3b2a1a';

function emoji(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  ctx.font = `${Math.round(size)}px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a cor do preenchimento (e a transparência dela) vale também para o emoji
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y);
}

/** Capim no pé da tela e um pequizeiro torto do lado livre, em silhueta. */
function drawCerrado(ctx: CanvasRenderingContext2D, w: number, h: number, treeX: number) {
  ctx.fillStyle = SILHOUETTE;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 12) {
    ctx.lineTo(x, h - 26 - ((x * 13) % 23));
    ctx.lineTo(x + 6, h - 14);
  }
  ctx.lineTo(w, h);
  ctx.fill();
  // tronco torto e copa em nuvens
  const base = h - 20;
  const th = Math.min(260, h * 0.32);
  ctx.strokeStyle = SILHOUETTE;
  ctx.lineCap = 'round';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(treeX, base);
  ctx.quadraticCurveTo(treeX - 30, base - th * 0.5, treeX + 10, base - th);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(treeX - 8, base - th * 0.55);
  ctx.quadraticCurveTo(treeX - 60, base - th * 0.7, treeX - 70, base - th * 0.95);
  ctx.stroke();
  for (const [dx, dy, r] of [
    [10, -1, 0.26],
    [-60, -0.95, 0.2],
    [55, -0.9, 0.2],
    [-20, -1.12, 0.2],
  ]) {
    ctx.beginPath();
    ctx.arc(treeX + dx, base + dy * th, r * th, 0, Math.PI * 2);
    ctx.fillStyle = SILHOUETTE;
    ctx.fill();
  }
}

function drawFirefly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  light: number,
  color: string,
  time: number,
) {
  // luz: um halo que cresce com a piscada
  const halo = r * (0.7 + light * 1.4);
  const grad = ctx.createRadialGradient(x, y + r * 0.2, 0, x, y + r * 0.2, halo);
  grad.addColorStop(0, `rgba(${color}, ${0.12 + light * 0.88})`);
  grad.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, halo, 0, Math.PI * 2);
  ctx.fill();
  // asas batendo
  const flap = Math.sin(time * 30) * 0.3;
  ctx.fillStyle = 'rgba(220, 235, 255, 0.55)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * r * 0.32, y - r * 0.25, r * 0.32, r * 0.15, side * (0.6 + flap), 0, Math.PI * 2);
    ctx.fill();
  }
  // corpo e a lanterninha
  ctx.fillStyle = BUG;
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.05, r * 0.16, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(${color}, ${0.4 + light * 0.6})`;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 0.17, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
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
    /** O teclado foi usado: mostra o foco. */
    keyboard: boolean;
  },
) {
  const { layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  const free = layout.free;
  drawCerrado(ctx, layout.arena.width, layout.arena.height, free.x + free.width * 0.5);

  g.fireflies.forEach((f, i) => {
    const bob = Math.sin(g.time * 2 + f.phase) * 5;
    const lit = g.lit && g.lit.index === i ? g.lit : null;
    let light = 0;
    if (lit) {
      // a piscada acende rápido e apaga devagar; a dica do erro pulsa
      light = lit.hint ? 0.6 + 0.4 * Math.sin(g.time * 14) : 1;
    }
    drawFirefly(ctx, f.x, f.y + bob, f.r, light, lit?.hint ? HINT : GLOW, g.time + f.phase);
    if (o.keyboard && g.phase === 'playing' && g.stage === 'input' && g.focus === i) {
      ctx.beginPath();
      ctx.arc(f.x, f.y + bob, f.r + 6, 0, Math.PI * 2);
      outlined(ctx, PLAYER.stroke, 3);
    }
  });

  if (g.phase === 'playing') {
    // de quem é a vez, sem palavras, e quantos faltam
    const cx = free.x + free.width / 2;
    const top = 18;
    const icon =
      g.stage === 'input' ? '👆' : g.stage === 'feedback' ? (g.last === 'good' ? '🌟' : '🔁') : '👀';
    emoji(ctx, icon, cx, top + 10, 40);
    const n = g.sequence.length;
    const gap = 26;
    for (let i = 0; i < n; i++) {
      const done = g.stage === 'input' ? i < g.index : g.stage === 'show' ? i < g.index : false;
      ctx.beginPath();
      ctx.arc(cx + (i - (n - 1) / 2) * gap, top + 50, 8, 0, Math.PI * 2);
      ctx.fillStyle = done ? `rgb(${GLOW})` : 'rgba(255, 255, 255, 0.2)';
      ctx.fill();
    }
    if (g.stage === 'feedback' && g.last === 'good') {
      for (const f of g.fireflies) {
        const a = g.time * 5 + f.phase;
        emoji(ctx, '✨', f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, 20);
      }
    }
  }
  ctx.restore();

  const { x, y, align } = layout.hud;
  const done = Math.min(g.round, RULES.rounds);
  drawHudAt(ctx, x, y, align, [
    [`⭐ ${g.score}`],
    [`🔗 ${g.longest}`],
    [`🌙 ${done}/${RULES.rounds}`],
    ...(o.best > 0 ? ([[`🏆 ${o.best}`, 'rgba(232, 246, 255, 0.6)']] as [string, string][]) : []),
  ]);
}
