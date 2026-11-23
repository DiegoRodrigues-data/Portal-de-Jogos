// Desenho do Lançamento Orbital num canvas 2D, um quadro por vez, na tela inteira:
// sem moldura, o céu translúcido sobre a área de trabalho rola com o foguete — a
// atmosfera azulada some com a altitude, marcas de quilômetro na borda da faixa
// livre longe dela, a linha da atmosfera densa e a da órbita alvo (verde), camadas de
// turbulência amarelas com setas do vento atravessando a largura toda, detritos
// laranja (vermelhos quando estão no caminho). O chão é uma faixa no pé da tela,
// com a plataforma no meio da faixa livre e a torre do lado dela. O foguete tem o 2º
// estágio ciano e o 1º lilás; o 1º, solto, cai girando e some.
import {
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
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
import {
  airDensity,
  cameraBottom,
  Debris,
  Game,
  laneCenter,
  Layer,
  pxPerMeter,
  RULES,
  screenY,
  tiltLimitAt,
} from './engine';
import type { LancamentoText } from './text';

const STAGE2 = PLAYER.stroke;
const STAGE1 = '#c9a7ff';
const ORBIT = '#7dffb2';
const WIND = '#ffcf5a';
const DEBRIS = '#ff9a59';
const DANGER = '#ff5a6e';
const WARN = '#ffd27a';
const GROUND = '#6fbf73';
const SPARK_COLOR = { flame: COLORS.flame, boom: DANGER, stage: STAGE1 } as const;
const BIG_FONT = '700 64px ui-monospace, Menlo, Consolas, monospace';
const SMALL_FONT = '600 12px ui-monospace, Menlo, Consolas, monospace';

const km = (m: number) => (m / 1000).toFixed(1);

function dashedLine(ctx: CanvasRenderingContext2D, y: number, width: number, color: string) {
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(width, y);
  outlined(ctx, color, 1.5);
  ctx.setLineDash([]);
}

// Atmosfera: um degradê que acompanha a densidade nas altitudes visíveis.
function drawSky(ctx: CanvasRenderingContext2D, g: Game, bottom: number) {
  const top = bottom + RULES.view.meters;
  const grad = ctx.createLinearGradient(0, 0, 0, g.height);
  grad.addColorStop(0, `rgba(90, 160, 255, ${(0.22 * airDensity(top)).toFixed(3)})`);
  grad.addColorStop(1, `rgba(90, 160, 255, ${(0.22 * airDensity(bottom)).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, g.width, g.height);
}

// Marcas de altitude na borda da faixa livre longe dela (abaixo do placar, que fica
// desse lado); as legendas das linhas, na borda do lado dela.
function drawMarks(
  ctx: CanvasRenderingContext2D,
  g: Game,
  bottom: number,
  herRight: boolean,
  t: LancamentoText,
) {
  const { free, hudBox } = g.scene;
  const far = herRight ? free.x + 4 : free.x + free.width - 4;
  const dir = herRight ? 1 : -1;
  const near = herRight ? free.x + free.width - 12 : free.x + 12;
  const nearAlign: CanvasTextAlign = herRight ? 'right' : 'left';
  const step = RULES.view.mark;
  const first = Math.max(step, Math.ceil(bottom / step) * step);
  for (let alt = first; alt <= bottom + RULES.view.meters; alt += step) {
    const y = screenY(g, alt, bottom);
    if (y < hudBox.y + hudBox.height + 8) {
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(far, y);
    ctx.lineTo(far + 12 * dir, y);
    outlined(ctx, COLORS.dim, 1.5);
    text(ctx, `${alt / 1000} km`, far + 16 * dir, y - 7, COLORS.dim, SMALL_FONT, herRight ? 'left' : 'right');
  }
  // fim da atmosfera densa (limite de inclinação) e órbita alvo
  const dense = screenY(g, RULES.denseAir.below, bottom);
  if (dense > -10 && dense < g.height + 10) {
    dashedLine(ctx, dense, g.width, 'rgba(125, 180, 255, 0.8)');
    const max = Math.round((RULES.denseAir.angle * 180) / Math.PI);
    text(ctx, t.denseAir(max), near, dense + 4, 'rgba(160, 200, 255, 0.95)', SMALL_FONT, nearAlign);
  }
  const orbit = screenY(g, g.target.targetAlt, bottom);
  if (orbit > -10 && orbit < g.height + 10) {
    dashedLine(ctx, orbit, g.width, ORBIT);
    text(ctx, t.orbit(g.target.minVx), near, orbit - 18, ORBIT, SMALL_FONT, nearAlign);
  }
}

function drawLayer(ctx: CanvasRenderingContext2D, g: Game, l: Layer, bottom: number, inside: boolean) {
  const y0 = screenY(g, l.top, bottom);
  const y1 = screenY(g, l.bottom, bottom);
  if (y1 < 0 || y0 > g.height) {
    return;
  }
  ctx.fillStyle = inside ? 'rgba(255, 207, 90, 0.2)' : 'rgba(255, 207, 90, 0.09)';
  ctx.fillRect(0, y0, g.width, y1 - y0);
  // setas do vento correndo no sentido do empurrão
  const dir = Math.sign(l.push);
  const gap = 110;
  const shift = (((g.clock * 60 * dir) % gap) + gap) % gap;
  const rows = Math.max(1, Math.floor((y1 - y0) / 34));
  ctx.globalAlpha = inside ? 1 : 0.7;
  for (let row = 0; row < rows; row++) {
    const y = y0 + ((row + 0.5) * (y1 - y0)) / rows;
    for (let x = shift - gap; x < g.width + gap; x += gap) {
      const cx = x + (row % 2) * (gap / 2);
      ctx.beginPath();
      ctx.moveTo(cx - 6 * dir, y - 5);
      ctx.lineTo(cx + 3 * dir, y);
      ctx.lineTo(cx - 6 * dir, y + 5);
      outlined(ctx, WIND, 1.5);
    }
  }
  ctx.globalAlpha = 1;
}

// Chão no pé da tela (ela fica de pé nele) e a plataforma no meio da faixa livre,
// com a torre do lado dela.
function drawGround(ctx: CanvasRenderingContext2D, g: Game, bottom: number, herRight: boolean) {
  const y = screenY(g, 0, bottom) + RULES.rocket.stage1Px; // a plataforma fica no pé do 1º estágio
  if (y > g.height) {
    return;
  }
  ctx.fillStyle = 'rgba(40, 90, 50, 0.4)';
  ctx.fillRect(0, y, g.width, g.height - y);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(g.width, y);
  outlined(ctx, GROUND, 2);
  const cx = laneCenter(g.scene);
  const side = herRight ? 1 : -1;
  ctx.beginPath();
  ctx.rect(cx - 34, y - 5, 68, 5);
  ctx.fillStyle = 'rgba(200, 210, 230, 0.4)';
  ctx.fill();
  outlined(ctx, '#c8d2e6', 1.5);
  // torre com dois braços até o foguete
  const tx = cx + 24 * side;
  ctx.beginPath();
  ctx.moveTo(tx, y - 5);
  ctx.lineTo(tx, y - 66);
  ctx.moveTo(tx + 6 * side, y - 5);
  ctx.lineTo(tx + 6 * side, y - 66);
  ctx.moveTo(tx, y - 60);
  ctx.lineTo(cx + 9 * side, y - 60);
  ctx.moveTo(tx, y - 32);
  ctx.lineTo(cx + 9 * side, y - 32);
  outlined(ctx, '#c8d2e6', 1.5);
}

function drawDebris(ctx: CanvasRenderingContext2D, g: Game, d: Debris, bottom: number) {
  const y = screenY(g, d.alt, bottom);
  if (y < -20 || y > g.height + 20) {
    return;
  }
  // no caminho: logo acima do foguete e perto na horizontal
  const r = g.rocket;
  const above = (d.alt - r.alt) * pxPerMeter(g);
  const danger = g.phase === 'playing' && above > -20 && above < 260 && Math.abs(d.x - r.x) < d.radius + 50;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = d.angle + (i / 7) * Math.PI * 2;
    const k = 0.7 + 0.3 * Math.sin(i * 2.3 + d.radius);
    const px = d.x + Math.cos(a) * d.radius * k;
    const py = y + Math.sin(a) * d.radius * k;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = danger ? 'rgba(255, 90, 110, 0.35)' : 'rgba(255, 154, 89, 0.25)';
  ctx.fill();
  outlined(ctx, danger ? DANGER : DEBRIS);
  // rastro curto mostrando para onde deriva
  ctx.beginPath();
  ctx.moveTo(d.x - Math.sign(d.speed) * (d.radius + 4), y);
  ctx.lineTo(d.x - Math.sign(d.speed) * (d.radius + 4 + Math.abs(d.speed) * 0.4), y);
  outlined(ctx, danger ? DANGER : 'rgba(255, 154, 89, 0.6)', 1);
}

// Corpo de um estágio (de y0 até y1 no eixo do foguete, para baixo positivo).
function stageBody(ctx: CanvasRenderingContext2D, y0: number, y1: number, color: string, fill: string) {
  const w = RULES.rocket.width / 2;
  ctx.beginPath();
  ctx.rect(-w, y0, 2 * w, y1 - y0);
  playerStroke(ctx, 2, fill, color);
}

function drawStage1(ctx: CanvasRenderingContext2D, flame: boolean, time: number) {
  const { stage1Px, width } = RULES.rocket;
  const w = width / 2;
  if (flame && Math.floor(time * 30) % 3 !== 0) {
    ctx.beginPath();
    ctx.moveTo(-w + 2, stage1Px);
    ctx.lineTo(0, stage1Px + 16 + 8 * Math.abs(Math.sin(time * 40)));
    ctx.lineTo(w - 2, stage1Px);
    outlined(ctx, COLORS.flame, 2);
  }
  stageBody(ctx, 2, stage1Px, STAGE1, 'rgba(201, 167, 255, 0.5)');
  // aletas
  ctx.beginPath();
  ctx.moveTo(-w, stage1Px - 9);
  ctx.lineTo(-w - 6, stage1Px + 2);
  ctx.lineTo(-w, stage1Px);
  ctx.moveTo(w, stage1Px - 9);
  ctx.lineTo(w + 6, stage1Px + 2);
  ctx.lineTo(w, stage1Px);
  outlined(ctx, STAGE1, 2);
}

function drawStage2(ctx: CanvasRenderingContext2D, flame: boolean, time: number) {
  const { stage2Px, width } = RULES.rocket;
  const w = width / 2;
  if (flame && Math.floor(time * 30) % 3 !== 0) {
    ctx.beginPath();
    ctx.moveTo(-3, 3);
    ctx.lineTo(0, 12 + 5 * Math.abs(Math.sin(time * 40)));
    ctx.lineTo(3, 3);
    outlined(ctx, COLORS.flame, 2);
  }
  stageBody(ctx, -stage2Px + 9, 0, STAGE2, PLAYER.fill);
  // nariz
  ctx.beginPath();
  ctx.moveTo(-w, -stage2Px + 9);
  ctx.lineTo(0, -stage2Px - 3);
  ctx.lineTo(w, -stage2Px + 9);
  ctx.closePath();
  playerStroke(ctx, 2);
}

function drawRocket(ctx: CanvasRenderingContext2D, g: Game, bottom: number) {
  const r = g.rocket;
  drawPlayerHalo(ctx, r.x, screenY(g, r.alt, bottom) - RULES.rocket.stage2Px / 2, 60);
  ctx.save();
  ctx.translate(r.x, screenY(g, r.alt, bottom));
  ctx.rotate(r.angle);
  if (r.stage === 1) {
    drawStage1(ctx, r.thrusting, g.clock);
  }
  drawStage2(ctx, r.thrusting && r.stage === 2, g.clock);
  ctx.restore();
}

function drawShell(ctx: CanvasRenderingContext2D, g: Game, bottom: number) {
  const s = g.shell;
  if (!s) {
    return;
  }
  ctx.globalAlpha = Math.max(0, s.ttl / s.life);
  ctx.save();
  ctx.translate(s.x, screenY(g, s.alt, bottom));
  ctx.rotate(s.angle);
  drawStage1(ctx, false, 0);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawSparks(ctx: CanvasRenderingContext2D, g: Game, bottom: number) {
  for (const s of g.sparks) {
    const y = screenY(g, s.alt, bottom);
    ctx.globalAlpha = Math.max(0, s.ttl / s.life);
    ctx.beginPath();
    ctx.moveTo(s.x, y);
    ctx.lineTo(s.x - s.vx * 0.04, y + s.vy * 0.04);
    ctx.strokeStyle = SPARK_COLOR[s.color];
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Barra de combustível de texto: 10 blocos. */
function bar(fraction: number) {
  const n = Math.round(Math.max(0, Math.min(1, fraction)) * 10);
  return '█'.repeat(n) + '░'.repeat(10 - n);
}

function hudLines(g: Game, best: number | null, o: DrawOptions): HudLine[] {
  const r = g.rocket;
  const t = g.target;
  const h = o.t.hud;
  // os quatro rótulos de medida alinhados (o placar é monoespaçado)
  const pad = Math.max(h.altitude.length, h.vertical.length, h.horizontal.length, h.tilt.length);
  const label = (s: string) => s.padEnd(pad);
  const phases: Record<Game['phase'], string> = { ...o.common.phase, ...o.t.phase };
  const deg = Math.round((r.angle * 180) / Math.PI);
  const limit = tiltLimitAt(r.alt);
  const tilt = Math.abs(r.angle) / limit; // 0 fora da atmosfera densa
  const tiltColor = tilt > RULES.denseAir.warn ? DANGER : tilt > 0.55 ? WARN : undefined;
  const f1 = r.fuel1 / RULES.stage1.fuel;
  const f2 = r.fuel2 / RULES.stage2.fuel;
  const vy = Math.round(r.vy);
  return [
    [`${formatTime(g.time)}  ${o.common.hud.level} ${t.level}`],
    [`${label(h.altitude)} ${km(r.alt)} / ${km(t.targetAlt)} km`, r.alt >= t.targetAlt ? ORBIT : undefined],
    [`${label(h.vertical)} ${vy > 0 ? '+' : ''}${vy} m/s`, r.lifted && vy < 0 ? DANGER : undefined],
    [
      `${label(h.horizontal)} ${Math.round(Math.abs(r.vx))} / ${t.minVx} m/s`,
      Math.abs(r.vx) >= t.minVx ? ORBIT : undefined,
    ],
    [
      `${label(h.tilt)} ${deg}°${Number.isFinite(limit) ? ` ${h.max(Math.round((limit * 180) / Math.PI))}` : ''}`,
      tiltColor,
    ],
    r.stage === 1
      ? [`${h.stage1} ${bar(f1)} ${Math.round(f1 * 100)}%`, f1 <= 0 ? DANGER : f1 < 0.15 ? WARN : STAGE1]
      : [h.stage1Dropped, COLORS.dim],
    [`${h.stage2} ${bar(f2)} ${Math.round(f2 * 100)}%`, f2 <= 0 ? DANGER : f2 < 0.15 ? WARN : STAGE2],
    [`${phases[g.phase]}${best !== null ? ` · ${h.record} ${formatTime(best)}` : ''}`, COLORS.dim],
  ];
}

/** `t`/`common`: textos no idioma em uso (text.ts, shared/text.ts). */
export type DrawOptions = {
  stars: Star[];
  layout: ArenaLayout;
  best: number | null;
  t: LancamentoText;
  common: CommonText;
};

/** Desenha o quadro inteiro (janela toda). O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, width: number, height: number, o: DrawOptions) {
  drawBackdrop(ctx, width, height, o.stars);
  if (g.phase === 'start') {
    return;
  }
  const { arena, herRight } = o.layout;
  ctx.save();
  ctx.translate(arena.x, arena.y);
  const bottom = cameraBottom(g);
  drawSky(ctx, g, bottom);
  const r = g.rocket;
  for (const l of g.layers) {
    drawLayer(ctx, g, l, bottom, r.alt >= l.bottom && r.alt <= l.top);
  }
  drawMarks(ctx, g, bottom, herRight, o.t);
  drawGround(ctx, g, bottom, herRight);
  for (const d of g.debris) {
    drawDebris(ctx, g, d, bottom);
  }
  drawShell(ctx, g, bottom);
  drawSparks(ctx, g, bottom);
  if (r.alive) {
    drawRocket(ctx, g, bottom);
  }
  // contagem regressiva, "JÁ!", e o lembrete de separar quando o 1º estágio secou
  const cx = laneCenter(g.scene);
  if (g.phase === 'countdown' || (g.phase === 'paused' && g.resume === 'countdown')) {
    text(ctx, String(Math.max(1, Math.ceil(g.countdown))), cx, g.height * 0.3, WARN, BIG_FONT, 'center');
  } else if (g.phase === 'playing' && g.time < 0.9) {
    text(ctx, o.t.go, cx, g.height * 0.3, ORBIT, BIG_FONT, 'center');
  }
  if (g.phase === 'playing' && r.stage === 1 && r.fuel1 <= 0 && Math.floor(g.clock * 3) % 2 === 0) {
    text(ctx, o.t.separateHint, cx, g.height * 0.25, WARN, HUD_FONT, 'center');
  }
  if (g.phase === 'won') {
    text(ctx, o.t.inOrbit, cx, g.height * 0.25, ORBIT, HUD_FONT, 'center');
  }
  ctx.restore();
  const { hud } = o.layout;
  drawHudAt(ctx, hud.x, hud.y, hud.align, hudLines(g, o.best, o));
}
