// Desenho do Sinal Verde num canvas 2D: a noite do cerrado com capim e vaga-lumes no pé
// da tela, a placa de madeira com a regra (presa num poste que desce até o Guará), a
// figura no palco com o anel do tempo, os sinais de certo e errado e o aviso de regra
// nova (a regra antiga riscada, uma seta e a nova).
import {
  BANNER_FONT,
  COLORS as UI,
  drawBackdrop,
  drawHudAt,
  HUD_FONT,
  HudLine,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Color, Figure, Game, RULES, Shape } from './engine';
import type { SinalText } from './text';

export const FILL: Record<Color, string> = {
  verde: '#40c057',
  vermelho: '#fa5252',
  azul: '#4dabf7',
  amarelo: '#ffd43b',
};
const WOOD = '#8b5a2b';
const WOOD_DARK = '#5c3a1a';
const PAPER = '#fbf3df';
const INK = '#2b2116';

/** Desenha a figura com o centro em (x, y) e lado `size`. */
export function drawShape(
  ctx: CanvasRenderingContext2D,
  shape: Shape,
  color: Color,
  x: number,
  y: number,
  size: number,
) {
  const r = size / 2;
  ctx.beginPath();
  if (shape === 'circulo') {
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
  } else if (shape === 'quadrado') {
    const s = r * 0.82;
    ctx.roundRect(x - s, y - s, 2 * s, 2 * s, s * 0.12);
  } else if (shape === 'triangulo') {
    ctx.moveTo(x, y - r * 0.95);
    ctx.lineTo(x + r * 0.95, y + r * 0.75);
    ctx.lineTo(x - r * 0.95, y + r * 0.75);
    ctx.closePath();
  } else {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const d = i % 2 === 0 ? r : r * 0.45;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
  }
  ctx.fillStyle = FILL[color];
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.stroke();
  // brilho, para parecer uma peça e não um buraco
  ctx.save();
  ctx.clip();
  drawPattern(ctx, color, x, y, r);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.45, r * 0.45, r * 0.22, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Cada cor tem também uma textura (verde: bolinhas; vermelho: listras inclinadas; azul: listras
 * deitadas; amarelo: lisa), para a criança daltônica não depender só da cor. A placa da regra usa
 * o mesmo desenho, então a textura também vira pista.
 */
export const PATTERN: Record<Color, 'bolinhas' | 'inclinadas' | 'deitadas' | 'lisa'> = {
  verde: 'bolinhas',
  vermelho: 'inclinadas',
  azul: 'deitadas',
  amarelo: 'lisa',
};

function drawPattern(ctx: CanvasRenderingContext2D, color: Color, x: number, y: number, r: number) {
  const kind = PATTERN[color];
  if (kind === 'lisa') {
    return;
  }
  ctx.fillStyle = ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  const gap = Math.max(5, r * 0.32);
  if (kind === 'bolinhas') {
    const dot = Math.max(1.5, r * 0.08);
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        ctx.beginPath();
        ctx.arc(x + i * gap + (j % 2 ? gap / 2 : 0), y + j * gap * 0.87, dot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  ctx.beginPath();
  for (let i = -6; i <= 6; i++) {
    if (kind === 'deitadas') {
      ctx.moveTo(x - r, y + i * gap);
      ctx.lineTo(x + r, y + i * gap);
    } else {
      ctx.moveTo(x - r + i * gap, y + r);
      ctx.lineTo(x + r + i * gap, y - r);
    }
  }
  ctx.stroke();
}

// Capim, pedrinhas e vaga-lumes no pé da tela.
function drawGround(ctx: CanvasRenderingContext2D, x0: number, w: number, bottom: number, time: number) {
  ctx.fillStyle = 'rgba(30, 60, 40, 0.55)';
  ctx.fillRect(x0, bottom - 28, w, 28);
  ctx.strokeStyle = 'rgba(140, 190, 90, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = x0 + 6; x < x0 + w; x += 22) {
    const h = 10 + ((x * 7) % 13);
    ctx.moveTo(x, bottom - 26);
    ctx.lineTo(x - 4, bottom - 26 - h);
    ctx.moveTo(x, bottom - 26);
    ctx.lineTo(x + 5, bottom - 26 - h * 0.8);
  }
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const fx = x0 + ((i * 0.137 + 0.05) % 1) * w + Math.sin(time * 0.7 + i) * 20;
    const fy = bottom - 60 - ((i * 37) % 90) + Math.cos(time * 0.9 + i * 2) * 12;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2 + i * 1.7);
    ctx.fillStyle = '#e8ff7a';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// A placa: tábua com moldura, poste que desce até o Guará, "SÓ TOQUE:", a figura e o nome.
function drawCard(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions, ox: number, oy: number) {
  const c = g.board.card;
  const x = ox + c.x;
  const y = oy + c.y;
  const her = o.layout.her;
  // poste até atrás do Guará
  ctx.fillStyle = WOOD_DARK;
  const postX = Math.max(x + 20, Math.min(x + c.width - 34, ox + her.x + her.width / 2 - 7));
  ctx.fillRect(postX, y + c.height - 4, 14, Math.max(0, oy + her.y + her.height * 0.4 - y - c.height));
  const warn = g.stage === 'announce' && Math.floor(g.time * 4) % 2 === 0;
  ctx.fillStyle = WOOD;
  ctx.beginPath();
  ctx.roundRect(x, y, c.width, c.height, 14);
  ctx.fill();
  ctx.lineWidth = warn ? 6 : 3;
  ctx.strokeStyle = warn ? '#ffd43b' : WOOD_DARK;
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.roundRect(x + 9, y + 9, c.width - 18, c.height - 18, 9);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = "800 15px 'Inter', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(o.t.hud.only, x + c.width / 2, y + 16);
  const size = Math.min(70, c.height - 70);
  drawShape(ctx, g.rule.shape, g.rule.color, x + c.width / 2, y + 36 + size / 2 + 2, size);
  ctx.fillStyle = INK;
  ctx.font = "700 15px 'Inter', system-ui, sans-serif";
  ctx.fillText(o.t.rule(g.rule).toUpperCase(), x + c.width / 2, y + c.height - 32);
}

// Aviso de regra nova no meio do palco: a antiga riscada, uma seta e a nova (grande).
function drawAnnounce(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions, ox: number, oy: number) {
  const s = g.board.stage;
  const cx = ox + s.x + s.width / 2;
  const cy = oy + s.y + s.height / 2;
  const pulse = 1 + 0.06 * Math.sin(g.time * 8);
  const size = Math.min(130, s.height * 0.45, s.width * 0.35);
  text(
    ctx,
    g.prevRule ? o.t.hud.newRule : o.t.hud.firstRule,
    cx,
    cy - size / 2 - 64,
    '#ffd43b',
    BANNER_FONT,
    'center',
  );
  if (g.prevRule) {
    const px = cx - size * 0.95;
    const small = size * 0.55;
    ctx.globalAlpha = 0.6;
    drawShape(ctx, g.prevRule.shape, g.prevRule.color, px, cy, small);
    ctx.globalAlpha = 1;
    cross(ctx, px, cy, small * 0.55, '#ff6b6b');
    ctx.beginPath();
    ctx.moveTo(px + small * 0.7, cy);
    ctx.lineTo(cx + size * 0.05 - 4, cy);
    ctx.moveTo(cx + size * 0.05 - 16, cy - 10);
    ctx.lineTo(cx + size * 0.05 - 4, cy);
    ctx.lineTo(cx + size * 0.05 - 16, cy + 10);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    drawShape(ctx, g.rule.shape, g.rule.color, cx + size * 0.6, cy, size * pulse);
    text(
      ctx,
      o.t.rule(g.rule).toUpperCase(),
      cx + size * 0.6,
      cy + size / 2 + 16,
      '#ffffff',
      HUD_FONT,
      'center',
    );
  } else {
    drawShape(ctx, g.rule.shape, g.rule.color, cx, cy, size * pulse);
    text(ctx, o.t.rule(g.rule).toUpperCase(), cx, cy + size / 2 + 16, '#ffffff', HUD_FONT, 'center');
  }
}

function cross(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r);
  ctx.lineTo(x - r, y + r);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = r * 0.42 + 4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.42;
  ctx.stroke();
}

// A figura, o anel do tempo que falta e o sinal da resposta.
function drawFigure(ctx: CanvasRenderingContext2D, f: Figure, o: DrawOptions, ox: number, oy: number) {
  const x = ox + f.x;
  const y = oy + f.y;
  const after = f.answer
    ? f.age - (f.leave - (f.answer === 'reject' ? RULES.rejectLeave : RULES.feedback))
    : 0;
  const pop = Math.min(1, f.age / 0.12);
  let scale = 0.6 + 0.4 * pop;
  if (f.answer === 'hit') {
    scale *= 1 + after * 0.5;
    ctx.globalAlpha = Math.max(0, 1 - after / RULES.feedback);
  } else if (f.answer === 'reject') {
    ctx.globalAlpha = Math.max(0, 1 - after / RULES.rejectLeave);
  } else if (f.answer === 'omission') {
    scale *= 1 + 0.08 * Math.sin(after * 30);
  }
  drawShape(ctx, f.shape, f.color, x, y, f.size * scale);
  ctx.globalAlpha = 1;
  if (!f.answer) {
    // anel do tempo: some aos poucos
    const left = Math.max(0, 1 - f.age / f.window);
    ctx.beginPath();
    ctx.arc(x, y, f.size * 0.62, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }
  const top = y - f.size / 2 - 34;
  if (f.answer === 'hit') {
    ctx.beginPath();
    ctx.arc(x, y, f.size * (0.6 + after), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(105, 219, 124, ${Math.max(0, 1 - after / RULES.feedback)})`;
    ctx.lineWidth = 6;
    ctx.stroke();
    text(ctx, `+${f.points}`, x, top - after * 40, '#8ce99a', BANNER_FONT, 'center');
  } else if (f.answer === 'falseAlarm') {
    cross(ctx, x, y, f.size * 0.38, '#ff6b6b');
    text(ctx, o.t.hud.oops, x, top, '#ff8787', BANNER_FONT, 'center');
  } else if (f.answer === 'omission') {
    ctx.beginPath();
    ctx.arc(x, y, f.size * 0.66, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 6;
    ctx.stroke();
    text(ctx, o.t.hud.missed, x, top, '#ffd43b', BANNER_FONT, 'center');
  }
}

export type DrawOptions = {
  stars: Star[];
  best: number;
  width: number;
  height: number;
  layout: ArenaLayout;
  t: SinalText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, hud } = o.layout;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  drawGround(ctx, arena.x, arena.width, arena.y + arena.height, g.time);
  drawCard(ctx, g, o, arena.x, arena.y);
  if (g.phase !== 'start') {
    if (g.stage === 'announce') {
      drawAnnounce(ctx, g, o, arena.x, arena.y);
    } else if (g.figure) {
      drawFigure(ctx, g.figure, o, arena.x, arena.y);
    }
  }
  const done = RULES.perRule - g.queue.length;
  const lines: HudLine[] = [
    [`${o.common.hud.score} ${g.score}`],
    [
      `${o.t.hud.rule} ${g.level}/${RULES.rules} · ${o.t.hud.figure} ${Math.max(0, done)}/${RULES.perRule}`,
      '#7dffb2',
    ],
  ];
  if (g.streak >= 3) {
    lines.push([`${o.t.hud.streak} ${g.streak}`, '#ffd27a']);
  }
  if (o.best > 0) {
    lines.push([`${o.common.hud.best} ${o.best}`, UI.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
