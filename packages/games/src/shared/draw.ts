// Desenho comum aos minijogos num canvas 2D: o véu translúcido sobre a área de
// trabalho, estrelas, traços com contorno escuro (legíveis sobre qualquer papel de
// parede), texto do placar e a nave.

export const COLORS = {
  veil: 'rgba(6, 10, 30, 0.38)',
  star: 'rgba(255, 255, 255, 0.55)',
  outline: 'rgba(0, 0, 0, 0.55)',
  ship: '#7df9ff',
  flame: '#ffb347',
  hud: '#e8f6ff',
  dim: 'rgba(232, 246, 255, 0.6)',
};

export const HUD_FONT = "700 17px 'Inter', system-ui, sans-serif";
export const BANNER_FONT = "400 34px 'Russo One', system-ui, sans-serif";

/** Estrelas em posições relativas (0..1), fixas durante o jogo. */
export type Star = { x: number; y: number; size: number };

export function makeStars(count: number, rng: () => number = Math.random): Star[] {
  return Array.from({ length: count }, () => ({ x: rng(), y: rng(), size: rng() < 0.15 ? 2 : 1 }));
}

/** Limpa o quadro e pinta o véu e as estrelas. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number, stars: Star[]) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.veil;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = COLORS.star;
  for (const s of stars) {
    ctx.fillRect(Math.round(s.x * width), Math.round(s.y * height), s.size, s.size);
  }
}

/** Traça o caminho atual com contorno: escuro e grosso por baixo, colorido e fino por cima. */
export function outlined(ctx: CanvasRenderingContext2D, color: string, width = 2) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = width + 3;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  color: string,
  font: string,
  align: CanvasTextAlign,
) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.outline;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export type HudLine = [string, string?];

/** Placar: uma linha por item (texto e cor), a partir de (x, y). */
export function drawHudAt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  align: CanvasTextAlign,
  lines: HudLine[],
) {
  for (const [value, color] of lines) {
    text(ctx, value, x, y, color ?? COLORS.hud, HUD_FONT, align);
    y += 24;
  }
}

/** Placar no canto de cima do lado oposto ao dela. */
export function drawHud(ctx: CanvasRenderingContext2D, width: number, herX: number, lines: HudLine[]) {
  const left = herX > width / 2;
  drawHudAt(ctx, left ? 24 : width - 24, 20, left ? 'left' : 'right', lines);
}

/** Retângulo que o placar ocupa (para nada importante nascer embaixo dele). */
export function hudBox(width: number, herX: number, lines = 7) {
  const w = 300;
  return { x: herX > width / 2 ? 0 : width - w, y: 0, width: w, height: 24 + lines * 24 };
}

/** Faixa no meio do lado livre da tela, sumindo em `fade` s, para o nome do objetivo no começo. */
export function drawBanner(
  ctx: CanvasRenderingContext2D,
  value: string,
  width: number,
  height: number,
  herX: number,
  time: number,
  fade = 2.5,
) {
  if (time >= fade) {
    return;
  }
  ctx.globalAlpha = Math.min(1, (fade - time) / 0.6);
  text(
    ctx,
    value,
    herX > width / 2 ? width * 0.3 : width * 0.7,
    height * 0.38,
    COLORS.ship,
    BANNER_FONT,
    'center',
  );
  ctx.globalAlpha = 1;
}

// O jogador é o que mais precisa aparecer, sobre qualquer papel de parede: em todos
// os jogos ele tem o mesmo tratamento — halo atrás, preenchimento forte, contorno
// escuro grosso e traço ciano com brilho.
export const PLAYER = {
  stroke: '#4ff8ff',
  fill: 'rgba(79, 248, 255, 0.55)',
  core: '#effeff',
  glow: 'rgba(79, 248, 255, 0.95)',
};

/** Brilho radial atrás do jogador, de raio `r`, centrado em (x, y). */
export function drawPlayerHalo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(79, 248, 255, 0.38)');
  g.addColorStop(0.55, 'rgba(79, 248, 255, 0.14)');
  g.addColorStop(1, 'rgba(79, 248, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Preenche e traça o caminho atual como jogador. `fill` null para traços sem área
 * (cano, pernas); `color` troca o ciano (ex.: vermelho quando ele morreu).
 */
export function playerStroke(
  ctx: CanvasRenderingContext2D,
  width = 2.5,
  fill: string | null = PLAYER.fill,
  color = PLAYER.stroke,
) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.lineWidth = width + 4;
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = color === PLAYER.stroke ? PLAYER.glow : color;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

export type ShipLike = { x: number; y: number; angle: number; thrusting: boolean };

/** A nave (0 rad aponta para cima), com chama enquanto acelera. `time` faz a chama tremular. */
export function drawShip(ctx: CanvasRenderingContext2D, ship: ShipLike, time: number) {
  drawPlayerHalo(ctx, ship.x, ship.y, 34);
  if (ship.thrusting && Math.floor(time * 30) % 3 !== 0) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(0, 26 + Math.random() * 7);
    ctx.lineTo(7, 12);
    ctx.restore();
    outlined(ctx, COLORS.flame, 2.5);
  }
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // um pouco maior que a caixa de colisão (raio ~14): a forma é fina
  ctx.scale(1.2, 1.2);
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 7);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.restore();
  playerStroke(ctx);
  // miolo claro: dá direção e contraste
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(3.5, 2);
  ctx.lineTo(-3.5, 2);
  ctx.closePath();
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
  ctx.restore();
}

export type SparkLike = { x: number; y: number; vx: number; vy: number; ttl: number; life: number };

/** Fagulhas: risquinhos que somem com o tempo de vida. */
export function drawSparks(
  ctx: CanvasRenderingContext2D,
  sparks: SparkLike[],
  color: (s: SparkLike) => string,
) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.ttl / s.life);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
    ctx.strokeStyle = color(s);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
