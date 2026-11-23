// Desenho do Labirinto Cronometrado num canvas 2D, um quadro por vez, sobre a área
// de trabalho inteira (só o véu de drawBackdrop, sem moldura). Paredes lilases
// translúcidas, contornando também o bloco dela e o do placar; o marcador ciano (a
// mesma cor da nave dos outros jogos) com a célula dele destacada e um rastro de
// pontinhos; a chave dourada; a porta da saída vermelha com cadeado enquanto fechada,
// verde e aberta depois da chave.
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
import { canMove, Dir, DX, DY, Game, idx, playerPoint, RULES, timeLimitFor } from './engine';
import type { LabirintoText } from './text';

const WALL = 'rgba(201, 194, 255, 0.8)';
const KEY = '#ffd27a';
const LOCKED = '#ff5a6e';
const OPEN = '#7dffb2';
const ENTRY = 'rgba(201, 194, 255, 0.5)';

// Relógio dos efeitos: anda na contagem e no jogo, para na pausa.
const clock = (g: Game) => g.time + (RULES.countdown - g.countdown);

// Ponta a ponta da borda `d` da célula (x, y), em pixels.
function edge(g: Game, x: number, y: number, d: Dir) {
  const s = g.cell;
  const left = g.ox + x * s;
  const top = g.oy + y * s;
  const ax = d === 1 ? left + s : left;
  const ay = d === 2 ? top + s : top;
  return { ax, ay, bx: d === 0 || d === 2 ? ax + s : ax, by: d === 1 || d === 3 ? ay + s : ay };
}

// Todas as paredes num caminho só (dois traços por quadro), menos a borda da porta.
// Cada célula traça as paredes de cima e da esquerda; as de baixo e da direita só
// quando do outro lado não há célula (a borda da tela, ela ou o placar).
function drawWalls(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.beginPath();
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      if (!g.allowed[idx(g, x, y)]) {
        continue;
      }
      for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
        if (canMove(g, x, y, d) || (x === g.exit.x && y === g.exit.y && d === g.doorSide)) {
          continue;
        }
        const nx = x + DX[d];
        const ny = y + DY[d];
        const neighbour = nx >= 0 && ny >= 0 && nx < g.cols && ny < g.rows && g.allowed[idx(g, nx, ny)] === 1;
        if ((d === 1 || d === 2) && neighbour) {
          continue;
        }
        const e = edge(g, x, y, d);
        ctx.moveTo(e.ax, e.ay);
        ctx.lineTo(e.bx, e.by);
      }
    }
  }
  outlined(ctx, WALL, Math.max(1.5, Math.min(4, g.cell * 0.08)));
}

// Porta na borda de fora da célula de saída: barra vermelha com cadeado, ou aberta
// (girada para fora, verde, pulsando) depois da chave. Pisca quando chega sem a chave.
function drawDoor(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.cell;
  // a célula da saída levemente tingida
  ctx.fillStyle = g.hasKey ? 'rgba(125, 255, 178, 0.2)' : 'rgba(255, 90, 110, 0.16)';
  ctx.fillRect(g.ox + g.exit.x * s + 1, g.oy + g.exit.y * s + 1, s - 2, s - 2);
  const d = g.doorSide;
  if (d === null) {
    return;
  }
  const e = edge(g, g.exit.x, g.exit.y, d);
  // para fora da grade e ao longo da borda
  const outX = DX[d];
  const outY = DY[d];
  const alongX = (e.bx - e.ax) / s;
  const alongY = (e.by - e.ay) / s;
  if (g.hasKey) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock(g) * 5);
    ctx.beginPath();
    ctx.moveTo(e.ax, e.ay);
    ctx.lineTo(e.ax + (outX * 0.75 + alongX * 0.18) * s, e.ay + (outY * 0.75 + alongY * 0.18) * s);
    outlined(ctx, OPEN, Math.max(2, s * 0.12));
    ctx.globalAlpha = 1;
    return;
  }
  const flash = g.lockedAt < 0.8 && Math.floor(g.lockedAt * 8) % 2 === 0;
  ctx.beginPath();
  ctx.moveTo(e.ax, e.ay);
  ctx.lineTo(e.bx, e.by);
  outlined(ctx, flash ? '#ffffff' : LOCKED, Math.max(2.5, s * 0.14));
  // cadeado: arco e corpo, do lado de dentro da porta
  const cx = (e.ax + e.bx) / 2 - outX * s * 0.3;
  const cy = (e.ay + e.by) / 2 - outY * s * 0.3 + s * 0.05;
  const r = s * 0.12;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.6, r, Math.PI, 0);
  outlined(ctx, LOCKED, Math.max(1.2, s * 0.05));
  ctx.fillStyle = LOCKED;
  ctx.fillRect(cx - r * 1.3, cy - r * 0.6, r * 2.6, r * 2);
}

function drawKey(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.cell;
  const cx = g.ox + (g.key.x + 0.5) * s;
  const cy = g.oy + (g.key.y + 0.5) * s + Math.sin(clock(g) * 3) * s * 0.05;
  const r = s * 0.14;
  const w = Math.max(1.5, s * 0.08);
  ctx.beginPath();
  ctx.arc(cx - s * 0.16, cy, r, 0, Math.PI * 2);
  ctx.moveTo(cx - s * 0.16 + r, cy);
  ctx.lineTo(cx + s * 0.3, cy);
  ctx.moveTo(cx + s * 0.3, cy);
  ctx.lineTo(cx + s * 0.3, cy + s * 0.13);
  ctx.moveTo(cx + s * 0.18, cy);
  ctx.lineTo(cx + s * 0.18, cy + s * 0.1);
  outlined(ctx, KEY, w);
}

// Anel que se abre onde a chave estava, logo depois de pegá-la.
function drawKeyBurst(ctx: CanvasRenderingContext2D, g: Game) {
  if (g.keyAt > 0.6) {
    return;
  }
  const s = g.cell;
  ctx.globalAlpha = 1 - g.keyAt / 0.6;
  ctx.beginPath();
  ctx.arc(g.ox + (g.key.x + 0.5) * s, g.oy + (g.key.y + 0.5) * s, s * (0.3 + g.keyAt * 2.5), 0, Math.PI * 2);
  outlined(ctx, KEY, 2);
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.cell;
  // destaque da célula lógica (onde ele já "está", mesmo durante o deslize)
  ctx.fillStyle = 'rgba(125, 249, 255, 0.2)';
  ctx.fillRect(g.ox + g.player.x * s + 2, g.oy + g.player.y * s + 2, s - 4, s - 4);
  const p = playerPoint(g);
  drawPlayerHalo(ctx, p.x, p.y, s * 0.75);
  ctx.beginPath();
  ctx.arc(p.x, p.y, s * 0.32, 0, Math.PI * 2);
  playerStroke(ctx, Math.max(2.5, s * 0.08));
  ctx.beginPath();
  ctx.arc(p.x, p.y, s * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
  if (g.hasKey) {
    // um pontinho dourado no marcador: está levando a chave
    ctx.beginPath();
    ctx.arc(p.x, p.y, s * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = KEY;
    ctx.fill();
  }
}

function drawTrail(ctx: CanvasRenderingContext2D, g: Game) {
  const s = g.cell;
  const r = Math.max(1, s * 0.06);
  ctx.fillStyle = 'rgba(125, 249, 255, 0.4)';
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      if (g.visited[idx(g, x, y)]) {
        ctx.fillRect(g.ox + (x + 0.5) * s - r, g.oy + (y + 0.5) * s - r, 2 * r, 2 * r);
      }
    }
  }
}

// 3-2-1 e "JÁ!" grandes no meio do lado livre dela.
function drawCountdown(ctx: CanvasRenderingContext2D, g: Game, cx: number, go: string) {
  let label = '';
  if (g.phase === 'countdown' || (g.phase === 'paused' && g.resume === 'countdown')) {
    label = String(Math.max(1, Math.ceil(g.countdown)));
  } else if (g.phase === 'playing' && g.time < 0.6) {
    label = go;
  }
  if (!label) {
    return;
  }
  const size = Math.round(Math.max(48, Math.min(150, g.height * 0.16)));
  const font = `800 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  text(ctx, label, cx, g.height / 2 - size / 2, g.phase === 'playing' ? OPEN : KEY, font, 'center');
}

export type DrawOptions = {
  /** Tamanho da janela (o canvas inteiro) e a arena, ela e o placar dentro dela. */
  width: number;
  height: number;
  layout: ArenaLayout;
  stars: Star[];
  /** Melhor tempo neste nível, ou null. */
  best: number | null;
  level: number;
  /** Textos no idioma em uso (text.ts, shared/text.ts). */
  t: LabirintoText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, hud, free } = o.layout;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  if (g.phase === 'start' || g.open.length === 0) {
    return;
  }
  ctx.save();
  ctx.translate(arena.x, arena.y);
  // entrada: um quadrado fino de onde ele saiu
  ctx.strokeStyle = ENTRY;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(g.ox + g.entry.x * g.cell + 4, g.oy + g.entry.y * g.cell + 4, g.cell - 8, g.cell - 8);
  drawTrail(ctx, g);
  drawDoor(ctx, g);
  drawWalls(ctx, g);
  if (!g.hasKey) {
    drawKey(ctx, g);
  }
  drawKeyBurst(ctx, g);
  drawPlayer(ctx, g);
  if (g.lockedAt < 1.2 && !g.hasKey) {
    // aviso perto da porta, do lado de dentro da grade
    ctx.globalAlpha = Math.min(1, (1.2 - g.lockedAt) / 0.4);
    const x = Math.min(g.width - 120, Math.max(120, g.ox + (g.exit.x + 0.5) * g.cell));
    const y = g.oy + (g.exit.y + (g.exit.y < g.rows / 2 ? 1.3 : -0.8)) * g.cell;
    text(ctx, o.t.missingKey, x, y, LOCKED, HUD_FONT, 'center');
    ctx.globalAlpha = 1;
  }
  drawCountdown(ctx, g, free.x + free.width / 2, o.t.go);
  ctx.restore();

  const lines: HudLine[] = [[`${o.common.hud.time} ${formatTime(g.time)}`]];
  const limit = timeLimitFor(g.tuning);
  if (limit > 0) {
    lines.push([`${o.t.hud.left} ${formatTime(Math.max(0, limit - g.time))}`, LOCKED]);
  }
  lines.push(g.hasKey ? [o.t.hud.keyTaken, KEY] : [o.t.hud.keyMissing, COLORS.dim]);
  lines.push([`${o.common.hud.level} ${o.level} · ${o.t.hud.rows(g.rows)}`, WALL]);
  lines.push([`${o.t.hud.moves} ${g.moves}`, COLORS.dim]);
  const phases: Record<Game['phase'], string> = { ...o.common.phase, ...o.t.phase };
  lines.push([phases[g.phase], COLORS.dim]);
  if (o.best !== null) {
    lines.push([`${o.common.hud.best} ${formatTime(o.best)}`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
