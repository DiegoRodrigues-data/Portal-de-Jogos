// Desenho da Batucada num canvas 2D: noite de festa no cerrado (bandeirinhas no alto,
// capim no pé da tela), as pistas coloridas com as notas descendo, a linha dos tambores
// (surdo, caixa, agogô e ganzá, cada um com seu desenho), os "PERFEITO!/BOM!/ERROU", a
// contagem antes de cada música e o nome da próxima no intervalo.
import { BANNER_FONT, COLORS, drawBackdrop, drawHudAt, HUD_FONT, HudLine, Star, text } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Drum, DRUMS, eighth, Game, multiplier, noteY, RULES, song, SONGS, Stage, stageFor } from './engine';
import type { BatucadaText } from './text';

export const DRUM_COLOR: Record<Drum, string> = {
  surdo: '#ff922b',
  caixa: '#4dabf7',
  agogo: '#ffd43b',
  ganza: '#69db7c',
};
const JUDGE_COLOR = { perfect: '#ffe066', good: '#8ce99a', miss: '#ff8787' } as const;
const FLAGS = ['#ff6b6b', '#ffd43b', '#4dabf7', '#69db7c', '#f783ac', '#ffa94d'];

// Bandeirinhas de festa em dois varais, de ponta a ponta.
function drawFlags(ctx: CanvasRenderingContext2D, x0: number, w: number, time: number) {
  for (const [y, sag, offset] of [
    [14, 26, 0],
    [40, 34, 3],
  ] as const) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo(x0 + w / 2, y + sag * 2, x0 + w, y);
    ctx.stroke();
    const n = Math.max(6, Math.floor(w / 46));
    for (let i = 1; i < n; i++) {
      const f = i / n;
      const fx = x0 + w * f;
      const fy = y + sag * 2 * 2 * f * (1 - f);
      const sway = Math.sin(time * 2 + i) * 2;
      ctx.fillStyle = FLAGS[(i + offset) % FLAGS.length];
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy);
      ctx.lineTo(fx + 9, fy);
      ctx.lineTo(fx + 9 + sway, fy + 20);
      ctx.lineTo(fx + sway, fy + 14);
      ctx.lineTo(fx - 9 + sway, fy + 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawGround(ctx: CanvasRenderingContext2D, x0: number, w: number, bottom: number) {
  ctx.fillStyle = 'rgba(60, 40, 24, 0.55)';
  ctx.fillRect(x0, bottom - 16, w, 16);
  ctx.strokeStyle = 'rgba(140, 190, 90, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = x0 + 4; x < x0 + w; x += 18) {
    const h = 6 + ((x * 13) % 9);
    ctx.moveTo(x, bottom - 16);
    ctx.lineTo(x - 3, bottom - 16 - h);
    ctx.moveTo(x, bottom - 16);
    ctx.lineTo(x + 4, bottom - 16 - h * 0.8);
  }
  ctx.stroke();
}

// Um tambor visto de frente: o corpo na cor da pista e o desenho de cada um.
function drawDrum(ctx: CanvasRenderingContext2D, d: Drum, x: number, y: number, r: number, hit: number) {
  const bump = hit < 0.12 ? 1 + 0.15 * (1 - hit / 0.12) : 1;
  r *= bump;
  const color = DRUM_COLOR[d];
  if (hit < 0.2) {
    const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.8);
    glow.addColorStop(0, `${color}aa`);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  if (d === 'agogo') {
    // dois sinos de metal ligados por um arame
    ctx.fillStyle = color;
    for (const [dx, s] of [
      [-0.38, 0.62],
      [0.38, 0.48],
    ] as const) {
      const bx = x + dx * r;
      ctx.beginPath();
      ctx.moveTo(bx - s * r * 0.35, y - s * r);
      ctx.lineTo(bx + s * r * 0.35, y - s * r);
      ctx.lineTo(bx + s * r * 0.6, y + s * r * 0.8);
      ctx.lineTo(bx - s * r * 0.6, y + s * r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 0.38 * r, y - 0.62 * r);
    ctx.quadraticCurveTo(x, y - r * 1.2, x + 0.38 * r, y - 0.48 * r);
    ctx.stroke();
    return;
  }
  if (d === 'ganza') {
    // chocalho: um tubo com furinhos
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - r * 0.9, y - r * 0.45, r * 1.8, r * 0.9, r * 0.45);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(x + i * r * 0.3, y, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // surdo e caixa: aro colorido e a pele clara
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.beginPath();
  ctx.arc(x, y, r * (d === 'surdo' ? 0.78 : 0.72), 0, Math.PI * 2);
  ctx.fill();
  if (d === 'caixa') {
    // a esteira da caixa
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(x - r * 0.5, y + i * r * 0.12);
      ctx.lineTo(x + r * 0.5, y + i * r * 0.12);
    }
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLanes(
  ctx: CanvasRenderingContext2D,
  g: Game,
  st: Stage,
  ox: number,
  oy: number,
  keys: string[] | null,
) {
  const bottom = st.hitY + st.drumR + 8;
  for (let i = 0; i < st.lanes; i++) {
    const x = ox + st.x + i * st.laneWidth;
    const grad = ctx.createLinearGradient(0, oy + st.top, 0, oy + bottom);
    grad.addColorStop(0, `${DRUM_COLOR[DRUMS[i]]}00`);
    grad.addColorStop(1, `${DRUM_COLOR[DRUMS[i]]}33`);
    ctx.fillStyle = grad;
    ctx.fillRect(x + 3, oy + st.top, st.laneWidth - 6, bottom - st.top);
  }
  // a linha dos tambores
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ox + st.x, oy + st.hitY);
  ctx.lineTo(ox + st.x + st.lanes * st.laneWidth, oy + st.hitY);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < st.lanes; i++) {
    const cx = ox + st.x + (i + 0.5) * st.laneWidth;
    drawDrum(ctx, DRUMS[i], cx, oy + st.hitY, st.drumR, g.flash[i]);
    if (keys) {
      // a tecla no meio do tambor, escura sobre a pele clara
      ctx.font = `800 ${Math.round(Math.max(13, st.drumR * 0.45))}px 'Inter', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2b2116';
      ctx.fillText(keys[i], cx, oy + st.hitY + 1);
    }
  }
}

function drawNotes(ctx: CanvasRenderingContext2D, g: Game, st: Stage, ox: number, oy: number) {
  const r = st.drumR * 0.66;
  for (let i = Math.max(0, g.next - 4); i < g.notes.length; i++) {
    const n = g.notes[i];
    const y = noteY(g, st, n.t);
    if (y < st.top - r) {
      break;
    }
    if (n.judged === 'perfect' || n.judged === 'good' || y > st.hitY + st.drumR * 2) {
      continue;
    }
    const x = ox + st.x + (n.lane + 0.5) * st.laneWidth;
    // aparece aos poucos no topo; a perdida cai apagada
    ctx.globalAlpha = n.judged === 'miss' ? 0.3 : Math.min(1, (y - st.top + r) / (2 * r));
    ctx.fillStyle = DRUM_COLOR[DRUMS[n.lane]];
    ctx.beginPath();
    ctx.arc(x, oy + y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(x, oy + y, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export type DrawOptions = {
  stars: Star[];
  best: number;
  width: number;
  height: number;
  layout: ArenaLayout;
  /** Tecla de cada pista (computador), ou null no toque. */
  keys: (lanes: number) => string[] | null;
  t: BatucadaText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, hud } = o.layout;
  const ox = arena.x;
  const oy = arena.y;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  // as bandeirinhas ficam no lado livre (não passam sob a barra do portal nem sobre o Guará)
  drawFlags(ctx, arena.x + o.layout.free.x, o.layout.free.width, g.time);
  drawGround(ctx, arena.x, arena.width, arena.y + arena.height);
  const st = stageFor(g);
  const s = song(g);
  drawLanes(ctx, g, st, ox, oy, o.keys(s.lanes));
  if (g.phase !== 'start' && g.stage === 'song') {
    drawNotes(ctx, g, st, ox, oy);
  }
  // julgamentos acima de cada tambor
  for (const p of g.popups) {
    const life = p.ttl / RULES.popupLife;
    ctx.globalAlpha = Math.min(1, life * 2);
    const x = ox + st.x + (p.lane + 0.5) * st.laneWidth;
    const y = oy + st.hitY - st.drumR - 34 - (1 - life) * 24;
    text(ctx, o.t.hud.judgement[p.kind], x, y, JUDGE_COLOR[p.kind], HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
  // contagem e nome da música; no intervalo, a próxima
  const cx = ox + st.x + (st.lanes * st.laneWidth) / 2;
  const cy = oy + st.top + (st.hitY - st.top) * 0.3;
  if (g.phase === 'playing' && g.stage === 'song' && g.t < 0) {
    text(
      ctx,
      `${o.t.hud.song} ${g.songIndex + 1}: ${o.t.songs[s.id].toUpperCase()}`,
      cx,
      cy - 50,
      '#ffd27a',
      HUD_FONT,
      'center',
    );
    const beat = 2 * eighth(g.bpm);
    const count = Math.min(RULES.countIn, Math.ceil(-g.t / beat));
    text(ctx, String(RULES.countIn + 1 - count), cx, cy - 10, COLORS.ship, BANNER_FONT, 'center');
  } else if (g.phase === 'playing' && g.stage === 'break') {
    const next = SONGS[g.songIndex + 1];
    text(ctx, o.t.hud.next, cx, cy - 30, '#ffd27a', HUD_FONT, 'center');
    text(ctx, o.t.songs[next.id].toUpperCase(), cx, cy, COLORS.ship, BANNER_FONT, 'center');
  }
  const lines: HudLine[] = [
    [`${o.common.hud.score} ${g.score}`],
    [`${o.t.hud.song} ${g.songIndex + 1}/${SONGS.length} · ${o.t.songs[s.id]}`, '#7dffb2'],
  ];
  if (g.streak >= 3) {
    const m = multiplier(g.streak);
    lines.push([`${o.t.hud.streak} ${g.streak}${m > 1 ? ` · ×${m}` : ''}`, '#ffd27a']);
  }
  if (o.best > 0) {
    lines.push([`${o.common.hud.best} ${o.best}`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y + 56, hud.align, lines);
}
