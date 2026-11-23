// Desenho do Dominó de Pedras: a trilha de terra com as casas (livres pontilhadas, de
// lama), as pedras em pé (fixas cinza com musgo; as soltas cor de arenito com o
// contorno ciano do jogador), a corrente caindo (cada pedra gira pela quina de baixo),
// o sino no poste perto do Guará, o cesto das pedras soltas, a pedra sendo arrastada,
// o cursor do teclado e o placar com o botão Empurrar.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawBanner,
  drawHudAt,
  HUD_FONT,
  HudLine,
  PLAYER,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout, Box } from '../shared/layout';
import type { CommonText } from '../shared/text';
import {
  canPlace,
  Game,
  groundY,
  levelCount,
  pushButton,
  RULES,
  RunStone,
  slotX,
  standing,
  THICK,
  TRAY_SCALE,
  trayPoint,
} from './engine';
import type { DominoText } from './text';

const EARTH = '#9a6a3f';
const EARTH_DARK = '#6b4526';
const FIXED = '#8d93a1';
const FIXED_DARK = '#4f5463';
const LOOSE = '#e0ad6e';
const LOOSE_DARK = '#8a5a2b';
const MOSS = '#7fb24a';
const BELL = '#ffcc33';
const GOLD = '#ffd27a';
const OK = '#7dffb2';
const BAD = '#ff6b6b';

export type Drag = { i: number; x: number; y: number } | null;

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, r);
}

const thick = (g: Game) => g.cell * THICK;

/** Uma pedra de altura `h` (em casas) com a base em (x, y), girada `angle` graus pela quina de baixo à direita. */
function drawStone(
  ctx: CanvasRenderingContext2D,
  g: Game,
  x: number,
  y: number,
  h: number,
  angle: number,
  loose: boolean,
  scale = 1,
  glow = false,
) {
  const w = thick(g) * scale;
  const hh = h * g.cell * 0.96 * scale;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.rotate((angle * Math.PI) / 180);
  const body = { x: -w, y: -hh, width: w, height: hh };
  if (glow) {
    ctx.shadowColor = PLAYER.glow;
    ctx.shadowBlur = 16;
  }
  roundRect(ctx, body, Math.min(8, w * 0.35));
  ctx.fillStyle = loose ? LOOSE : FIXED;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = loose ? 3 : 2.5;
  ctx.strokeStyle = loose ? PLAYER.stroke : FIXED_DARK;
  ctx.stroke();
  // riscos da pedra e musgo nas fixas
  ctx.strokeStyle = loose ? LOOSE_DARK : FIXED_DARK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w * 0.75, -hh * 0.35);
  ctx.lineTo(-w * 0.35, -hh * 0.42);
  ctx.moveTo(-w * 0.6, -hh * 0.7);
  ctx.lineTo(-w * 0.25, -hh * 0.66);
  ctx.stroke();
  if (!loose) {
    ctx.fillStyle = MOSS;
    ctx.beginPath();
    ctx.ellipse(-w / 2, -hh + 3, w * 0.48, Math.max(3, w * 0.18), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // a altura escrita em pontinhos na base (1, 2 ou 3)
  ctx.fillStyle = loose ? LOOSE_DARK : '#e8ecf5';
  for (let k = 0; k < h; k++) {
    ctx.beginPath();
    ctx.arc(-w / 2, -w * 0.45 - k * w * 0.45, Math.max(1.5, w * 0.11), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTrack(ctx: CanvasRenderingContext2D, g: Game, o: { drag: Drag; keyboard: boolean }) {
  const b = g.board;
  const s = g.cell;
  const gy = groundY(g);
  const left = slotX(g, 0) - s * 0.7;
  const right = slotX(g, b.slots) + s * 0.6;
  // chão
  roundRect(ctx, { x: left, y: gy, width: right - left, height: s * 0.34 }, 6);
  ctx.fillStyle = EARTH;
  ctx.fill();
  ctx.strokeStyle = EARTH_DARK;
  ctx.lineWidth = 2;
  ctx.stroke();
  const taken = new Set(standing(b, g.placed).map((r) => r.pos));
  for (let i = 1; i < b.slots; i++) {
    const x = slotX(g, i);
    if (b.mud[i]) {
      ctx.fillStyle = '#5a3a1e';
      ctx.beginPath();
      ctx.ellipse(x, gy + 3, s * 0.42, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x - s * 0.12, gy + 1, s * 0.1, s * 0.03, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (!taken.has(i)) {
      // casa livre: marca no chão e um contorno pontilhado de pedra
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - thick(g) / 2, gy - s * 0.96, thick(g), s * 0.96);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillRect(x - s * 0.2, gy + s * 0.12, s * 0.4, 3);
    }
  }
  // cursor do teclado
  if (o.keyboard && !g.run && g.solved === 0) {
    const x = slotX(g, g.cursor);
    roundRect(ctx, { x: x - s * 0.45, y: gy - s * 3.1, width: s * 0.9, height: s * 3.5 }, 10);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = PLAYER.stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // onde a pedra arrastada vai cair
  if (o.drag) {
    const i = Math.round((o.drag.x - g.ox) / s - 1.5);
    if (i >= 1 && i < b.slots && Math.abs(o.drag.y - (gy - s)) < s * 2.5) {
      const ok = canPlace(g, o.drag.i, i);
      ctx.fillStyle = ok ? 'rgba(125, 255, 178, 0.25)' : 'rgba(255, 107, 107, 0.25)';
      ctx.fillRect(slotX(g, i) - s * 0.45, gy - s * 3, s * 0.9, s * 3);
      ctx.strokeStyle = ok ? OK : BAD;
      ctx.lineWidth = 2;
      ctx.strokeRect(slotX(g, i) - s * 0.45, gy - s * 3, s * 0.9, s * 3);
    }
  }
}

function drawBell(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.cell;
  const x = slotX(g, g.board.slots);
  const gy = groundY(g);
  const ringing = g.run?.bell ?? false;
  // poste com o braço
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x + s * 0.2, gy - s * 2.6, s * 0.14, s * 2.6);
  ctx.fillRect(x - s * 0.3, gy - s * 2.6, s * 0.64, s * 0.1);
  const swing = ringing ? Math.sin(g.time * 18) * 0.5 : 0;
  ctx.save();
  ctx.translate(x - s * 0.15, gy - s * 2.5);
  ctx.rotate(swing);
  if (ringing) {
    ctx.shadowColor = 'rgba(255, 214, 80, 0.95)';
    ctx.shadowBlur = 22;
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.08, 0);
  ctx.quadraticCurveTo(-s * 0.32, s * 0.15, -s * 0.36, s * 0.7);
  ctx.lineTo(s * 0.36, s * 0.7);
  ctx.quadraticCurveTo(s * 0.32, s * 0.15, s * 0.08, 0);
  ctx.closePath();
  ctx.fillStyle = BELL;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, s * 0.76, s * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#b8860b';
  ctx.fill();
  ctx.restore();
  // a corda que a última pedra puxa: até a altura de uma pedra
  ctx.strokeStyle = '#d9c7a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.15, gy - s * 1.8);
  ctx.lineTo(x - s * 0.15, gy - s * 0.2);
  ctx.stroke();
  if (ringing) {
    for (let k = 1; k <= 3; k++) {
      ctx.globalAlpha = 0.6 / k;
      ctx.beginPath();
      ctx.arc(x - s * 0.15, gy - s * 2.1, s * (0.5 + k * 0.3 + ((g.time * 2) % 0.3)), -2.4, -0.7);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBasket(ctx: CanvasRenderingContext2D, g: Game) {
  const n = g.board.tray.length;
  if (n === 0) {
    return;
  }
  const first = trayPoint(g, 0);
  const last = trayPoint(g, n - 1);
  const s = g.cell;
  const box = {
    x: first.x - s * 1.2,
    y: first.y - s * 0.05,
    width: last.x - first.x + s * 2.4,
    height: s * 0.5,
  };
  roundRect(ctx, box, s * 0.25);
  ctx.fillStyle = '#b07d45';
  ctx.fill();
  ctx.strokeStyle = '#6b4526';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80, 50, 20, 0.6)';
  ctx.lineWidth = 1.5;
  for (let x = box.x + 8; x < box.x + box.width - 4; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, box.y + 3);
    ctx.lineTo(x + 4, box.y + box.height - 3);
    ctx.stroke();
  }
}

/** As pedras da corrente (durante e depois do empurrão), com o aviso de onde parou. */
function drawRun(ctx: CanvasRenderingContext2D, g: Game, t: DominoText) {
  const run = g.run!;
  const looseAt = new Set(g.placed.filter((p) => p !== null));
  // as de trás primeiro: a que cai fica por cima da seguinte
  for (const s of run.stones) {
    drawStone(ctx, g, slotX(g, s.pos), groundY(g), s.h, s.angle, looseAt.has(s.pos));
  }
  if (run.ended !== null && !run.bell) {
    const last = [...run.stones].reverse().find((k: RunStone) => k.state !== 'up') ?? run.stones[0];
    const heavy = last.blocked;
    ctx.globalAlpha = Math.min(1, (RULES.afterRun - run.ended) * 3);
    text(
      ctx,
      heavy ? t.hud.heavy : t.hud.stopped,
      slotX(g, last.pos) + g.cell * 0.5,
      groundY(g) - (last.h + 0.9) * g.cell,
      BAD,
      HUD_FONT,
      'center',
    );
    ctx.globalAlpha = 1;
  }
}

function drawButton(ctx: CanvasRenderingContext2D, b: Box, label: string, on: boolean) {
  roundRect(ctx, b, 14);
  ctx.fillStyle = on ? '#ffcc00' : 'rgba(27, 37, 80, 0.88)';
  ctx.fill();
  ctx.strokeStyle = on ? '#b38f00' : '#2c3a78';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "800 18px 'Inter', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = on ? '#0b1026' : COLORS.dim;
  ctx.fillText(`👉 ${label}`, b.x + b.width / 2, b.y + b.height / 2 + 1);
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: {
    width: number;
    height: number;
    layout: ArenaLayout;
    stars: Star[];
    drag: Drag;
    keyboard: boolean;
    t: DominoText;
    common: CommonText;
  },
) {
  const { t, common, layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawTrack(ctx, g, o);
  drawBell(ctx, g);
  drawBasket(ctx, g);
  const gy = groundY(g);
  if (g.run) {
    drawRun(ctx, g, t);
  } else {
    for (const r of g.board.fixed) {
      drawStone(ctx, g, slotX(g, r.pos), gy, r.h, 0, false);
    }
    g.placed.forEach((pos, i) => {
      if (pos !== null && o.drag?.i !== i) {
        drawStone(ctx, g, slotX(g, pos), gy, g.board.tray[i], 0, true, 1, o.keyboard && g.pick === i);
      }
    });
    // a mãozinha que vai empurrar a primeira
    if (g.phase === 'playing' && g.solved === 0) {
      const bob = Math.sin(g.time * 5) * 4;
      ctx.font = `${Math.round(g.cell * 0.6)}px system-ui, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('👉', slotX(g, 0) - g.cell * 0.15 + bob, gy - g.cell * 0.6);
    }
  }
  // as soltas no cesto (a arrastada vai no dedo)
  g.placed.forEach((pos, i) => {
    if (pos === null && o.drag?.i !== i) {
      // deitada no cesto: gira 90° pela quina, então a quina fica à esquerda e embaixo do centro
      const p = trayPoint(g, i);
      const len = g.board.tray[i] * g.cell * 0.96 * TRAY_SCALE;
      const w = thick(g) * TRAY_SCALE;
      drawStone(
        ctx,
        g,
        p.x - len / 2 - w / 2,
        p.y + w / 2,
        g.board.tray[i],
        90,
        true,
        TRAY_SCALE,
        o.keyboard && g.pick === i,
      );
    }
  });
  if (o.drag) {
    drawStone(ctx, g, o.drag.x, o.drag.y + g.cell * 0.4, g.board.tray[o.drag.i], 0, true, 1, true);
  }
  // placar e o botão
  const herRight = layout.herRight;
  const lines: HudLine[] = [
    [t.hud.level(g.level, levelCount())],
    [`${common.hud.score}  ${g.score}`],
    [`${t.hud.tries}  ${g.tries}`, g.tries > 1 ? GOLD : undefined],
  ];
  drawHudAt(
    ctx,
    herRight ? g.hud.x + 20 : g.hud.x + g.hud.width - 20,
    14,
    herRight ? 'left' : 'right',
    lines,
  );
  drawButton(ctx, pushButton(g), t.hud.push, g.phase === 'playing' && !g.run && g.solved === 0);
  if (g.solved > 0) {
    const got = g.stars[g.stars.length - 1] ?? 0;
    ctx.globalAlpha = Math.min(1, g.solved * 2);
    text(
      ctx,
      '⭐'.repeat(got) + '☆'.repeat(3 - got),
      g.ox + ((g.board.slots + 2) * g.cell) / 2,
      g.oy + g.cell * 0.2,
      GOLD,
      BANNER_FONT,
      'center',
    );
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'playing' && g.solved === 0 && !g.run) {
    const herX = layout.arena.x + layout.her.x + layout.her.width / 2;
    drawBanner(ctx, t.hud.banner(g.level), width, height, herX, g.levelTime, 1.6);
  }
}
