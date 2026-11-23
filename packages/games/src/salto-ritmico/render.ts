// Desenho do Salto Rítmico num canvas 2D, um quadro por vez, na tela inteira: só o
// véu translúcido, e a pista atravessando a área de trabalho no pé da tela, na altura
// dela (ela é desenhada por cima, e os obstáculos saem de trás dela). A pista é
// desenhada em unidades de mundo, com uma transformação que escala e, com ela à
// esquerda, espelha; os textos vão depois, sem espelho. Corredor ciano de traços (as
// pernas andam com a distância), blocos vermelhos no chão, peças aéreas laranja,
// buracos escuros com beiradas vermelhas, chão translúcido com marcas que rolam e
// morros ao fundo com paralaxe leve.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HUD_FONT,
  HudLine,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, meters, Obstacle, RULES, Runner, runnerHeight, Spark, toArenaX, toArenaY } from './engine';
import type { SaltoText } from './text';

const RUNNER = PLAYER.stroke;
const DEAD = '#ff9aa8';
const BLOCK = '#ff5a6e';
const AIR = '#ffb347';
const GROUND = 'rgba(232, 246, 255, 0.85)';
const MARK = 'rgba(232, 246, 255, 0.3)';
const HILLS = 'rgba(125, 249, 255, 0.22)';
const SOIL = 'rgba(125, 249, 255, 0.07)';
const SPARK_COLOR = { hit: BLOCK, dust: 'rgba(232, 246, 255, 0.6)' } as const;

// Morros ao fundo: soma de senos, rolando a 20% da velocidade do chão.
function drawHills(ctx: CanvasRenderingContext2D, g: Game, span: number) {
  const s = g.distance * 0.2;
  const base = RULES.groundY - 26;
  ctx.beginPath();
  for (let x = 0; x <= span + 20; x += 20) {
    const u = x + s;
    const y = base - 34 - 22 * Math.sin(u * 0.009) - 12 * Math.sin(u * 0.023 + 1.3);
    if (x === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  outlined(ctx, HILLS, 1.5);
}

// Faixa translúcida do chão até o pé da tela, duas fileiras de marcas que rolam e a
// linha do chão, interrompida nos buracos. Atravessa a tela toda (passa atrás dela).
function drawGround(ctx: CanvasRenderingContext2D, g: Game, span: number, depth: number) {
  const y = RULES.groundY;
  ctx.fillStyle = SOIL;
  ctx.fillRect(0, y, span, depth);
  ctx.fillStyle = MARK;
  for (const [row, spacing, len] of [
    [16, 64, 16],
    [40, 92, 26],
  ] as const) {
    const offset = -(g.distance % spacing);
    for (let x = offset; x < span; x += spacing) {
      ctx.fillRect(x, y + row, len, 3);
    }
  }
  ctx.beginPath();
  ctx.moveTo(0, y);
  for (const o of g.obstacles) {
    if (o.kind === 'pit' && o.x < span) {
      ctx.lineTo(Math.max(0, o.x), y);
      ctx.moveTo(o.x + o.width, y);
    }
  }
  ctx.lineTo(span, y);
  outlined(ctx, GROUND, 2);
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, g: Game, depth: number) {
  const ground = RULES.groundY;
  if (o.kind === 'pit') {
    ctx.fillStyle = 'rgba(2, 4, 14, 0.92)';
    ctx.fillRect(o.x, ground - 1, o.width, depth + 2);
    ctx.beginPath();
    ctx.moveTo(o.x, ground);
    ctx.lineTo(o.x, ground + 24);
    ctx.moveTo(o.x + o.width, ground);
    ctx.lineTo(o.x + o.width, ground + 24);
    outlined(ctx, BLOCK, 2);
    return;
  }
  if (o.kind === 'block') {
    const top = ground - o.height;
    ctx.beginPath();
    ctx.rect(o.x, top, o.width, o.height);
    ctx.fillStyle = 'rgba(255, 90, 110, 0.28)';
    ctx.fill();
    outlined(ctx, BLOCK, 2);
    // listras internas, para ler como obstáculo sólido
    ctx.beginPath();
    for (let x = o.x + 9; x < o.x + o.width - 4; x += 10) {
      ctx.moveTo(x, top + 6);
      ctx.lineTo(x, ground - 6);
    }
    ctx.strokeStyle = 'rgba(255, 90, 110, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }
  // aéreo: um hexágono alongado com hélices que piscam
  const bottom = ground - RULES.air.clearance;
  const top = bottom - o.height;
  const mid = (top + bottom) / 2;
  const nose = Math.min(12, o.width / 4);
  ctx.beginPath();
  ctx.moveTo(o.x, mid);
  ctx.lineTo(o.x + nose, top);
  ctx.lineTo(o.x + o.width - nose, top);
  ctx.lineTo(o.x + o.width, mid);
  ctx.lineTo(o.x + o.width - nose, bottom);
  ctx.lineTo(o.x + nose, bottom);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 179, 71, 0.28)';
  ctx.fill();
  outlined(ctx, AIR, 2);
  const blade = Math.floor(g.time * 20) % 2 === 0 ? 10 : 5;
  ctx.beginPath();
  for (const cx of [o.x + nose + 4, o.x + o.width - nose - 4]) {
    ctx.moveTo(cx - blade, top - 5);
    ctx.lineTo(cx + blade, top - 5);
  }
  outlined(ctx, AIR, 1.5);
}

// Corredor de traços: cabeça, tronco, braços e pernas. As pernas balançam pela
// distância percorrida (não pelo tempo), então andam no ritmo do chão.
function drawRunner(ctx: CanvasRenderingContext2D, r: Runner, g: Game) {
  const x0 = RULES.runnerX;
  const y = r.y;
  const color = r.alive ? RUNNER : DEAD;
  const phase = g.distance / 16;
  const swing = r.onGround && g.phase !== 'start' ? Math.sin(phase) : 0;
  if (r.alive) {
    drawPlayerHalo(ctx, x0 + 14, y - runnerHeight(r) / 2, 46);
  }
  ctx.beginPath();
  let head: [number, number, number];
  if (r.crouching) {
    // agachado: tronco quase deitado, cabeça à frente e baixa
    const hip = [x0 + 7, y - 13] as const;
    head = [x0 + 26, y - runnerHeight(r) + 8, 7];
    ctx.moveTo(hip[0], hip[1]);
    ctx.lineTo(x0 + 20, y - 21);
    ctx.moveTo(x0 + 18, y - 19);
    ctx.lineTo(x0 + 24 + swing * 3, y - 8);
    ctx.moveTo(hip[0], hip[1]);
    ctx.lineTo(hip[0] + 6 + swing * 6, y);
    ctx.moveTo(hip[0], hip[1]);
    ctx.lineTo(hip[0] - 4 - swing * 6, y);
  } else {
    const hip = [x0 + 13, y - 24] as const;
    const neck = [x0 + 16, y - 39] as const;
    head = [x0 + 17, y - 47, 8];
    ctx.moveTo(neck[0], neck[1]);
    ctx.lineTo(hip[0], hip[1]);
    // braços em oposição às pernas
    ctx.moveTo(neck[0], neck[1] + 4);
    ctx.lineTo(neck[0] + 8 * swing + 2, neck[1] + 16);
    ctx.moveTo(neck[0], neck[1] + 4);
    ctx.lineTo(neck[0] - 8 * swing - 2, neck[1] + 16);
    if (r.onGround || g.phase === 'start') {
      for (const side of [1, -1]) {
        const s = swing * side;
        const foot = [hip[0] + 10 * s, y - Math.max(0, -Math.cos(phase) * side) * 5] as const;
        ctx.moveTo(hip[0], hip[1]);
        ctx.lineTo(hip[0] + 5 * s + 3, hip[1] + 12);
        ctx.lineTo(foot[0], foot[1]);
      }
    } else {
      // no ar: pernas encolhidas
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(hip[0] + 9, hip[1] + 9);
      ctx.lineTo(hip[0] + 4, y - 3);
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(hip[0] - 3, hip[1] + 12);
      ctx.lineTo(hip[0] - 9, y - 6);
    }
  }
  playerStroke(ctx, 4.5, null, color);
  ctx.beginPath();
  ctx.arc(head[0], head[1], head[2], 0, Math.PI * 2);
  playerStroke(ctx, 2.5, r.alive ? PLAYER.fill : 'rgba(255, 154, 168, 0.45)', color);
}

export type DrawOptions = {
  stars: Star[];
  /** Melhor distância (m), ou null sem registro. */
  best: number | null;
  /** Tamanho da janela (px). */
  width: number;
  height: number;
  layout: ArenaLayout;
  /** Textos no idioma em uso (text.ts, shared/text.ts). */
  t: SaltoText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, free, hud } = o.layout;
  const t = g.track;
  drawBackdrop(ctx, o.width, o.height, o.stars);

  // --- a pista, em unidades de mundo: x = 0 na borda da tela do corredor, crescendo na direção dela
  const span = arena.width / t.scale;
  const depth = (arena.height - t.groundPx) / t.scale;
  ctx.save();
  ctx.translate(arena.x + t.originX, arena.y + t.groundPx);
  ctx.scale(t.dir * t.scale, t.scale);
  ctx.translate(0, -RULES.groundY);
  drawHills(ctx, g, span);
  drawGround(ctx, g, span, depth);
  for (const ob of g.obstacles) {
    if (ob.x < span && ob.x + ob.width > 0) {
      drawObstacle(ctx, ob, g, depth);
    }
  }
  drawRunner(ctx, g.runner, g);
  drawSparks(ctx, g.sparks, (s) => SPARK_COLOR[(s as Spark).color]);
  ctx.restore();

  // --- textos, sem espelho: os que sobem do corredor, e os avisos no meio do lado livre
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    const near = p.kind === 'nearMiss';
    text(
      ctx,
      near ? o.t.hud.nearMiss : `${p.meters} m`,
      arena.x + toArenaX(g, p.x),
      arena.y + toArenaY(g, p.y),
      near ? AIR : '#7dffb2',
      HUD_FONT,
      'center',
    );
  }
  const cx = arena.x + free.x + free.width / 2;
  const cy = arena.y + arena.height * 0.38;
  if (g.phase === 'playing' && g.time < 2.5) {
    ctx.globalAlpha = Math.min(1, (2.5 - g.time) / 0.6);
    text(ctx, o.t.hud.banner, cx, cy, COLORS.ship, BANNER_FONT, 'center');
  }
  if (g.notice) {
    ctx.globalAlpha = Math.min(1, g.notice.ttl / 0.4);
    text(ctx, o.t.hud.notice[g.notice.kind], cx, cy + 48, '#ffd27a', HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;

  // --- placar no canto oposto ao dela
  const lines: HudLine[] = [
    [`${o.t.hud.distance} ${meters(g)} m`],
    [
      `${o.t.hud.speed} ${Math.round(g.speed / RULES.unitsPerMeter)} m/s · ${o.common.hud.level} ${g.level}`,
      '#7dffb2',
    ],
    [`${o.t.hud.obstacles} ${g.cleared}`, AIR],
    [o.t.phase[g.phase], COLORS.dim],
  ];
  if (o.best !== null) {
    lines.push([`${o.common.hud.best} ${o.best} m`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
}
