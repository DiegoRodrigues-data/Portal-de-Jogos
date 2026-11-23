// Desenho do Desliza-Gelo: a lagoa congelada (azul-gelo, com reflexos) na beira de
// capim do Cerrado, as pedras, o vão da saída com a trilha de terra para fora, o Guará
// (o rosto dele num disco, com o halo de jogador) escorregando com rastro, a dica e o
// placar com os botões Recomeçar e Dica.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  drawPlayerHalo,
  HudLine,
  PLAYER,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { cellBox, DX, DY, Game, hudButtons, isRock, leaving, levelCount, playerPoint, RULES } from './engine';
import type { DeslizaGeloText } from './text';

const ICE_A = 'rgba(196, 232, 255, 0.92)';
const ICE_B = 'rgba(172, 216, 248, 0.92)';
const SHINE = 'rgba(255, 255, 255, 0.55)';
const BANK = '#6f9a3b';
const BANK_DARK = '#4b6e26';
const ROCK = '#8a8f9c';
const ROCK_DARK = '#5c6170';
const EXIT = '#ffd27a';
const HINT = '#ffd23f';
const GOLD = '#ffd27a';

export type Face = { image: HTMLImageElement; face: Box } | null;

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, r);
}

function drawLake(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.board;
  const s = g.cell;
  const w = b.cols * s;
  const h = b.rows * s;
  const bank = Math.max(6, s * 0.2);
  // a beira de capim, com o vão da saída
  roundRect(ctx, { x: g.ox - bank, y: g.oy - bank, width: w + 2 * bank, height: h + 2 * bank }, bank * 1.4);
  ctx.fillStyle = BANK;
  ctx.fill();
  ctx.strokeStyle = BANK_DARK;
  ctx.lineWidth = 3;
  ctx.stroke();
  // tufos de capim na beira
  ctx.strokeStyle = '#a7c957';
  ctx.lineWidth = 2;
  for (let i = 0; i < (b.cols + b.rows) * 2; i++) {
    const t = (i * 0.618) % 1;
    const onTop = i % 2 === 0;
    const x = onTop ? g.ox + t * w : i % 4 === 1 ? g.ox - bank / 2 : g.ox + w + bank / 2;
    const y = onTop ? (i % 4 === 0 ? g.oy - bank / 2 : g.oy + h + bank / 2) : g.oy + t * h;
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 3);
    ctx.lineTo(x, y - 4);
    ctx.lineTo(x + 3, y + 3);
    ctx.stroke();
  }
  // o gelo, em xadrez bem leve
  for (let y = 0; y < b.rows; y++) {
    for (let x = 0; x < b.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? ICE_A : ICE_B;
      ctx.fillRect(g.ox + x * s, g.oy + y * s, s + 0.5, s + 0.5);
    }
  }
  // reflexos diagonais
  ctx.save();
  ctx.beginPath();
  ctx.rect(g.ox, g.oy, w, h);
  ctx.clip();
  ctx.strokeStyle = SHINE;
  ctx.lineWidth = Math.max(2, s * 0.06);
  for (let k = -h; k < w; k += s * 2.3) {
    ctx.beginPath();
    ctx.moveTo(g.ox + k, g.oy + h);
    ctx.lineTo(g.ox + k + h * 0.5, g.oy);
    ctx.stroke();
  }
  ctx.restore();
  // o vão da saída: trilha de terra até fora da beira, com a seta
  const e = cellBox(g, b.exit.x, b.exit.y);
  const cx = e.x + s / 2 + DX[b.exit.dir] * (s / 2 + bank / 2);
  const cy = e.y + s / 2 + DY[b.exit.dir] * (s / 2 + bank / 2);
  const along = b.exit.dir % 2 === 0;
  ctx.fillStyle = '#c98b4a';
  ctx.fillRect(
    cx - (along ? s * 0.42 : bank / 2 + 1),
    cy - (along ? bank / 2 + 1 : s * 0.42),
    along ? s * 0.84 : bank + 2,
    along ? bank + 2 : s * 0.84,
  );
  arrow(ctx, e.x + s / 2, e.y + s / 2, b.exit.dir, s * 0.32, EXIT, 0.75);
}

/** Seta (triângulo com haste) apontando para `dir`. */
function arrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  size: number,
  color: string,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate((dir * Math.PI) / 2);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.8, -size * 0.1);
  ctx.lineTo(size * 0.3, -size * 0.1);
  ctx.lineTo(size * 0.3, size * 0.8);
  ctx.lineTo(-size * 0.3, size * 0.8);
  ctx.lineTo(-size * 0.3, -size * 0.1);
  ctx.lineTo(-size * 0.8, -size * 0.1);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawRocks(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.board;
  const s = g.cell;
  for (let y = 0; y < b.rows; y++) {
    for (let x = 0; x < b.cols; x++) {
      if (!isRock(b, x, y)) {
        continue;
      }
      const cx = g.ox + (x + 0.5) * s;
      const cy = g.oy + (y + 0.5) * s;
      // sombra no gelo, pedra arredondada e o brilho de cima
      ctx.fillStyle = 'rgba(40, 70, 110, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + s * 0.05, cy + s * 0.3, s * 0.4, s * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.42, cy + s * 0.25);
      ctx.quadraticCurveTo(cx - s * 0.45, cy - s * 0.3, cx - s * 0.05, cy - s * 0.38);
      ctx.quadraticCurveTo(cx + s * 0.42, cy - s * 0.34, cx + s * 0.42, cy + s * 0.25);
      ctx.closePath();
      ctx.fillStyle = ROCK;
      ctx.fill();
      ctx.strokeStyle = ROCK_DARK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx - s * 0.12, cy - s * 0.18, s * 0.13, s * 0.06, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
    }
  }
}

/** O Guará: o rosto dele num disco (ou um disco laranja com orelhas, sem a imagem). */
function drawPlayer(ctx: CanvasRenderingContext2D, g: Game, face: Face) {
  const p = playerPoint(g);
  const out = leaving(g);
  const x = p.x + DX[g.board.exit.dir] * out * g.cell;
  const y = p.y + DY[g.board.exit.dir] * out * g.cell;
  const r = g.cell * 0.42;
  ctx.globalAlpha = Math.max(0, 1 - out / 3);
  // rastro do escorregão
  if (g.slide) {
    const dx = DX[g.slide.dir];
    const dy = DY[g.slide.dir];
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - dx * r * (0.6 + i * 0.5) - dy * r * 0.6, y - dy * r * (0.6 + i * 0.5) - dx * r * 0.6);
      ctx.lineTo(x - dx * r * (0.6 + i * 0.5) + dy * r * 0.6, y - dy * r * (0.6 + i * 0.5) + dx * r * 0.6);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 - i * 0.18})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  drawPlayerHalo(ctx, x, y, r * 1.6);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e98a3a';
  ctx.fill();
  if (face && face.image.complete && face.image.naturalWidth > 0) {
    ctx.clip();
    const f = face.face;
    // o rosto preenche o disco (um pouco maior, para as orelhas não sobrarem)
    const k = (2.3 * r) / Math.max(f.width, f.height);
    ctx.drawImage(
      face.image,
      x - (f.x + f.width / 2) * k,
      y - (f.y + f.height / 2) * k,
      face.image.naturalWidth * k,
      face.image.naturalHeight * k,
    );
  } else {
    // sem a imagem: focinho e olhos simples
    ctx.fillStyle = '#fff4e6';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.35, r * 0.45, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1a0e';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + sx * r * 0.35, y - r * 0.1, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = PLAYER.stroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawButton(ctx: CanvasRenderingContext2D, b: Box, icon: string, lit: boolean) {
  roundRect(ctx, b, 12);
  ctx.fillStyle = lit ? 'rgba(255, 204, 0, 0.92)' : 'rgba(27, 37, 80, 0.88)';
  ctx.fill();
  ctx.strokeStyle = lit ? '#b38f00' : '#2c3a78';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `${Math.round(b.height * 0.5)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = lit ? '#0b1026' : COLORS.hud;
  ctx.fillText(icon, b.x + b.width / 2, b.y + b.height / 2 + 1);
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    width: number;
    height: number;
    layout: ArenaLayout;
    stars: Star[];
    face: Face;
    t: DeslizaGeloText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawLake(ctx, g);
  drawRocks(ctx, g);
  if (g.phase !== 'start') {
    drawPlayer(ctx, g, o.face);
  }
  // a dica: seta pulsando ao lado dele
  if (g.hint !== null && !g.slide && g.phase === 'playing') {
    const p = playerPoint(g);
    const pulse = 0.75 + 0.25 * Math.sin(g.time * 8);
    arrow(
      ctx,
      p.x + DX[g.hint] * g.cell * 0.95,
      p.y + DY[g.hint] * g.cell * 0.95,
      g.hint,
      g.cell * 0.36 * pulse,
      HINT,
    );
  }
  // o placar e os botões
  const herRight = layout.herRight;
  const hx = herRight ? g.hud.x + 20 : g.hud.x + g.hud.width - 20;
  const stuck = g.stuck && g.phase === 'playing' && !g.slide;
  const lines: HudLine[] = [
    [t.hud.level(g.level, levelCount())],
    [`${common.hud.score}  ${g.score}`],
    [`${t.hud.moves}  ${g.moves}`, g.moves > g.board.best ? GOLD : undefined],
    stuck ? [t.hud.stuck, GOLD] : [`${t.hud.best}  ${g.board.best}`, COLORS.dim],
  ];
  drawHudAt(ctx, hx, 14, herRight ? 'left' : 'right', lines);
  const btn = hudButtons(g);
  const blink = stuck && Math.floor(g.time * 3) % 2 === 0;
  drawButton(ctx, btn.restart, '↺', blink);
  drawButton(ctx, btn.hint, '💡', false);
  // festa ao sair: as estrelas da fase
  if (g.solved > 0) {
    const got = g.stars[g.stars.length - 1] ?? 0;
    const k = Math.min(1, (RULES.solvedPause - g.solved) * 3);
    ctx.globalAlpha = Math.min(1, g.solved * 2);
    text(
      ctx,
      '⭐'.repeat(got) + '☆'.repeat(3 - got),
      g.ox + (g.board.cols * g.cell) / 2,
      g.oy + (g.board.rows * g.cell) / 2 - 20 - 10 * k,
      GOLD,
      BANNER_FONT,
      'center',
    );
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing' && g.solved === 0) {
    const herX = layout.arena.x + layout.her.x + layout.her.width / 2;
    drawBanner(ctx, t.hud.banner(g.level), width, height, herX, g.levelTime, 1.6);
  }
}
