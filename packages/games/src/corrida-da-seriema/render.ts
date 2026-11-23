// Desenho da Corrida da Seriema num canvas 2D, um quadro por vez: o cerrado ao
// entardecer em camadas com paralaxe (chapadas ao longe, morros com árvores tortas e
// ipês no meio, capim e chão na frente), os obstáculos (cupinzeiros, buracos e galhos
// baixos), a seriema e o placar. A pista é desenhada em unidades de mundo com uma
// transformação que escala e, com o Guará à esquerda, espelha; os textos vão depois,
// sem espelho. y do mundo cresce para cima; no canvas, `-h`.
import { BANNER_FONT, COLORS, drawBackdrop, drawHudAt, HUD_FONT, HudLine, Star, text } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { Game, meters, Obstacle, RULES, Runner, toArenaX, toArenaY } from './engine';
import type { SeriemaText } from './text';

const BIRD = '#c9b79a';
const BIRD_DARK = '#8a7660';
const LEG = '#ff6b3d';
const BEAK = '#ff4d2e';
const MOUND = '#b5653a';
const MOUND_DARK = '#7a3d22';
const WOOD = '#8b5a2b';
const LEAF = '#3f8f4f';
const SOIL = 'rgba(120, 78, 40, 0.75)';
const GRASS = '#9cc55a';

/** Número pseudoaleatório fixo para o índice `i` (0..1): árvores e pedras sempre no mesmo lugar. */
function hash(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Céu do entardecer: um brilho quente rente ao horizonte, por cima do véu noturno.
function drawSky(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, horizon: number) {
  const grad = ctx.createLinearGradient(0, top, 0, horizon);
  grad.addColorStop(0, 'rgba(255, 150, 80, 0)');
  grad.addColorStop(0.7, 'rgba(255, 150, 80, 0.16)');
  grad.addColorStop(1, 'rgba(255, 190, 110, 0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, top, w, horizon - top);
}

// Chapadas ao longe (topo reto, encostas inclinadas), rolando a 8% da velocidade do chão.
function drawMesas(ctx: CanvasRenderingContext2D, g: Game, span: number) {
  const s = g.distance * 0.08;
  const period = 700;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  for (let x = -20; x <= span + 40; x += 10) {
    const u = x + s;
    const k = Math.floor(u / period);
    const f = (u - k * period) / period;
    const top = 150 + 70 * hash(k);
    // planalto em 60% do trecho, encostas e um vale no resto
    const h =
      f < 0.6
        ? top
        : f < 0.75
          ? top * (1 - (f - 0.6) / 0.15) * 0.6 + 60
          : f < 0.85
            ? 60
            : 60 + (top - 60) * ((f - 0.85) / 0.15);
    ctx.lineTo(x, -h);
  }
  ctx.lineTo(span + 40, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(70, 48, 96, 0.55)';
  ctx.fill();
}

// Árvore do cerrado: tronco torto e copa de bolotas; algumas são ipês floridos.
function drawTree(ctx: CanvasRenderingContext2D, x: number, size: number, seed: number) {
  const lean = (hash(seed + 1) - 0.5) * 30 * size;
  const h = (70 + 40 * hash(seed + 2)) * size;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.bezierCurveTo(x + lean, -h * 0.3, x - lean, -h * 0.6, x + lean * 0.5, -h);
  ctx.strokeStyle = 'rgba(60, 38, 24, 0.85)';
  ctx.lineWidth = 5 * size;
  ctx.lineCap = 'round';
  ctx.stroke();
  const kind = hash(seed + 3);
  const color =
    kind < 0.15
      ? 'rgba(255, 205, 40, 0.8)'
      : kind < 0.25
        ? 'rgba(240, 110, 170, 0.75)'
        : 'rgba(40, 92, 60, 0.85)';
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    const cx = x + lean * 0.5 + (hash(seed + 10 + i) - 0.5) * 40 * size;
    const cy = -h - (hash(seed + 20 + i) - 0.3) * 18 * size;
    ctx.beginPath();
    ctx.arc(cx, cy, (14 + 8 * hash(seed + 30 + i)) * size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Morros e árvores no meio, a 30% da velocidade do chão.
function drawMiddle(ctx: CanvasRenderingContext2D, g: Game, span: number) {
  const s = g.distance * 0.3;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  for (let x = -20; x <= span + 40; x += 20) {
    const u = x + s;
    ctx.lineTo(x, -(40 + 16 * Math.sin(u * 0.006) + 10 * Math.sin(u * 0.017 + 2)));
  }
  ctx.lineTo(span + 40, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(34, 70, 52, 0.6)';
  ctx.fill();
  const gap = 170;
  const first = Math.floor((s - 100) / gap);
  for (let k = first; k * gap - s < span + 100; k++) {
    const x = k * gap - s + hash(k) * 90;
    const y = -(30 + 10 * Math.sin((x + s) * 0.006));
    ctx.save();
    ctx.translate(0, y);
    drawTree(ctx, x, 0.7 + 0.4 * hash(k + 50), k * 7);
    ctx.restore();
  }
}

// Chão de terra até o pé da tela, capim e pedrinhas rolando com a pista; a linha do
// chão se interrompe nos buracos.
function drawGround(ctx: CanvasRenderingContext2D, g: Game, span: number, depth: number) {
  ctx.fillStyle = SOIL;
  ctx.fillRect(-20, 0, span + 60, depth + 2);
  const s = g.distance;
  const gap = 46;
  for (let k = Math.floor(s / gap) - 1; k * gap - s < span + 40; k++) {
    const x = k * gap - s + hash(k) * 30;
    if (hash(k + 7) < 0.5) {
      ctx.fillStyle = 'rgba(70, 44, 24, 0.7)';
      ctx.beginPath();
      ctx.ellipse(x, 12 + hash(k + 9) * 16, 4 + 3 * hash(k + 3), 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  for (const o of g.obstacles) {
    if (o.kind === 'buraco' && o.x < span) {
      ctx.lineTo(o.x, 0);
      ctx.moveTo(o.x + o.width, 0);
    }
  }
  ctx.lineTo(span + 40, 0);
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 4;
  ctx.stroke();
  // tufos de capim
  ctx.strokeStyle = GRASS;
  ctx.lineWidth = 2;
  const tuft = 34;
  for (let k = Math.floor(s / tuft) - 1; k * tuft - s < span + 40; k++) {
    const x = k * tuft - s + hash(k + 100) * 20;
    if (g.obstacles.some((o) => o.kind === 'buraco' && x > o.x - 6 && x < o.x + o.width + 6)) {
      continue;
    }
    const h = 6 + 8 * hash(k + 200);
    ctx.beginPath();
    for (const d of [-4, 0, 4]) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + d * 1.5, -h + Math.abs(d));
    }
    ctx.stroke();
  }
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, depth: number) {
  ctx.globalAlpha = o.hit && o.kind !== 'buraco' ? 0.35 : 1;
  if (o.kind === 'buraco') {
    ctx.fillStyle = 'rgba(12, 6, 2, 0.95)';
    ctx.beginPath();
    ctx.moveTo(o.x, -1);
    ctx.lineTo(o.x + o.width, -1);
    ctx.lineTo(o.x + o.width - 6, Math.min(depth, 40));
    ctx.lineTo(o.x + 6, Math.min(depth, 40));
    ctx.closePath();
    ctx.fill();
    if (o.hit) {
      // pinguela: um tronco atravessado
      ctx.fillStyle = WOOD;
      ctx.fillRect(o.x - 6, -7, o.width + 12, 8);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(o.x - 6, -7, o.width + 12, 8);
    }
  } else if (o.kind === 'cupinzeiro') {
    // monte de barro arredondado, com torrinhas e furinhos
    const top = -o.height;
    ctx.beginPath();
    ctx.moveTo(o.x, 0);
    ctx.bezierCurveTo(o.x, top * 0.4, o.x + o.width * 0.15, top, o.x + o.width * 0.5, top);
    ctx.bezierCurveTo(o.x + o.width * 0.85, top, o.x + o.width, top * 0.4, o.x + o.width, 0);
    ctx.closePath();
    ctx.fillStyle = MOUND;
    ctx.fill();
    ctx.strokeStyle = MOUND_DARK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = MOUND_DARK;
    for (let i = 0; i < 3; i++) {
      const fx = o.x + o.width * (0.25 + 0.25 * i + (hash(o.look * 100 + i) - 0.5) * 0.1);
      const fy = top * (0.3 + 0.35 * hash(o.look * 50 + i));
      ctx.beginPath();
      ctx.ellipse(fx, fy, 2.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // galho baixo: tronco que sobe para fora da tela e o galho com folhas
    const bottom = -RULES.galho.clearance;
    const top = bottom - o.height;
    const trunk = o.x + o.width - 10;
    ctx.fillStyle = WOOD;
    ctx.fillRect(trunk, -1000, 16, 1000 + top + o.height / 2);
    ctx.beginPath();
    ctx.moveTo(o.x, top + o.height * 0.35);
    ctx.lineTo(trunk + 8, top);
    ctx.lineTo(trunk + 8, bottom);
    ctx.lineTo(o.x, top + o.height * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = LEAF;
    for (let i = 0; i < 5; i++) {
      const lx = o.x + (o.width - 10) * (i / 4);
      ctx.beginPath();
      ctx.ellipse(lx, top + 2 + (i % 2) * 6, 10, 7, 0.4 * (i % 2 ? 1 : -1), 0, Math.PI * 2);
      ctx.fill();
    }
    // folhas penduradas: o limite de baixo fica bem visível
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const lx = o.x + 8 + (o.width - 26) * (i / 3);
      ctx.ellipse(lx, bottom + 2, 4, 6, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// A seriema: corpo pardo, cauda comprida, pescoço alto, topete, bico e pernas vermelhas.
// As pernas andam com a distância (no ritmo do chão); abaixada, o pescoço vai à frente.
function drawSeriema(ctx: CanvasRenderingContext2D, r: Runner, g: Game) {
  if (r.blink > 0 && Math.floor(r.blink * 12) % 2 === 0) {
    ctx.globalAlpha = 0.4;
  }
  const x0 = RULES.runnerX;
  const y = -r.h;
  const running = r.onGround && g.phase !== 'start';
  const phase = g.distance / 12;
  const duck = r.ducking;
  const bodyY = y - (duck ? 22 : 38);
  // pernas
  ctx.strokeStyle = LEG;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [1, -1]) {
    const hip = [x0 + 14, bodyY + 8] as const;
    if (running) {
      const s = Math.sin(phase) * side;
      const knee = [hip[0] + 6 + 6 * s, (hip[1] + y) / 2 - 2] as const;
      const foot = [hip[0] + 12 * s, y - Math.max(0, Math.cos(phase) * side) * 8] as const;
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(knee[0], knee[1]);
      ctx.lineTo(foot[0], foot[1]);
      ctx.lineTo(foot[0] + 6, foot[1]);
    } else if (!r.onGround) {
      // no ar: pernas dobradas para trás
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(hip[0] + 8 * side, hip[1] + 12);
      ctx.lineTo(hip[0] - 6, hip[1] + 18 + 4 * side);
    } else {
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(hip[0] + 3 * side, y);
      ctx.lineTo(hip[0] + 3 * side + 6, y);
    }
  }
  ctx.stroke();
  // cauda
  ctx.fillStyle = BIRD_DARK;
  ctx.beginPath();
  ctx.moveTo(x0 + 4, bodyY - 4);
  ctx.lineTo(x0 - 22, bodyY + (duck ? -2 : 6));
  ctx.lineTo(x0 - 18, bodyY + (duck ? 4 : 12));
  ctx.lineTo(x0 + 6, bodyY + 4);
  ctx.closePath();
  ctx.fill();
  // corpo e asa
  ctx.fillStyle = BIRD;
  ctx.beginPath();
  ctx.ellipse(x0 + 15, bodyY, 18, 11, duck ? 0 : -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = BIRD_DARK;
  ctx.beginPath();
  const flap = !r.onGround ? -6 : 0;
  ctx.ellipse(x0 + 12, bodyY - 1 + flap, 11, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // pescoço e cabeça
  const head = duck ? ([x0 + 46, bodyY - 4] as const) : ([x0 + 32, y - 62] as const);
  ctx.strokeStyle = BIRD;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x0 + 26, bodyY - 4);
  ctx.quadraticCurveTo(duck ? x0 + 36 : x0 + 28, duck ? bodyY - 6 : bodyY - 18, head[0], head[1]);
  ctx.stroke();
  ctx.fillStyle = BIRD;
  ctx.beginPath();
  ctx.arc(head[0], head[1], 6.5, 0, Math.PI * 2);
  ctx.fill();
  // topete
  ctx.strokeStyle = BIRD_DARK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(head[0] + 3, head[1] - 4);
    ctx.lineTo(head[0] - 2 + i * 3, head[1] - 15 + i * 2);
  }
  ctx.stroke();
  // bico e olho
  ctx.fillStyle = BEAK;
  ctx.beginPath();
  ctx.moveTo(head[0] + 5, head[1] - 2);
  ctx.lineTo(head[0] + 16, head[1] + 1);
  ctx.lineTo(head[0] + 5, head[1] + 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(head[0] + 2, head[1] - 1.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPuffs(ctx: CanvasRenderingContext2D, g: Game) {
  for (const p of g.puffs) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    ctx.fillStyle = p.dust ? 'rgba(210, 170, 120, 0.8)' : BIRD;
    ctx.beginPath();
    if (p.dust) {
      ctx.arc(p.x, -p.h, 3, 0, Math.PI * 2);
    } else {
      ctx.ellipse(p.x, -p.h, 6, 2.5, p.vx * 0.01, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Penas que sobram, desenhadas no placar.
function drawFeathers(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  align: CanvasTextAlign,
  lives: number,
) {
  const dir = align === 'right' ? -1 : 1;
  for (let i = 0; i < RULES.lives; i++) {
    const cx = x + dir * (12 + i * 26);
    ctx.save();
    ctx.translate(cx, y + 10);
    ctx.rotate(-0.6);
    ctx.globalAlpha = i < lives ? 1 : 0.25;
    ctx.fillStyle = i < lives ? '#e7d3b0' : '#666';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = BIRD_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export type DrawOptions = {
  stars: Star[];
  /** Melhor distância (m), ou null sem registro. */
  best: number | null;
  width: number;
  height: number;
  layout: ArenaLayout;
  t: SeriemaText;
  common: CommonText;
};

/** Desenha o quadro inteiro. O contexto já vem escalado para a densidade da tela. */
export function draw(ctx: CanvasRenderingContext2D, g: Game, o: DrawOptions) {
  const { arena, free, hud } = o.layout;
  const t = g.track;
  drawBackdrop(ctx, o.width, o.height, o.stars);
  drawSky(ctx, arena.x, arena.y + o.layout.hudBox.height * 0.5, arena.width, arena.y + t.groundPx);

  // --- a pista, em unidades de mundo: x = 0 na borda da seriema, crescendo na direção do Guará
  const span = arena.width / t.scale;
  const depth = (arena.height - t.groundPx) / t.scale;
  ctx.save();
  ctx.translate(arena.x + t.originX, arena.y + t.groundPx);
  ctx.scale(t.dir * t.scale, t.scale);
  drawMesas(ctx, g, span);
  drawMiddle(ctx, g, span);
  drawGround(ctx, g, span, depth);
  for (const ob of g.obstacles) {
    if (ob.x < span && ob.x + ob.width > -20) {
      drawObstacle(ctx, ob, depth);
    }
  }
  drawSeriema(ctx, g.runner, g);
  drawPuffs(ctx, g);
  ctx.restore();

  // --- textos, sem espelho
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / RULES.popupLife);
    const ouch = p.kind === 'ouch';
    text(
      ctx,
      ouch ? o.t.hud.ouch : `${p.meters} m`,
      arena.x + toArenaX(g, p.x),
      arena.y + toArenaY(g, p.h),
      ouch ? '#ff8a8a' : '#7dffb2',
      HUD_FONT,
      'center',
    );
  }
  const cx = arena.x + free.x + free.width / 2;
  const cy = arena.y + Math.max(o.layout.hudBox.height + 10, t.groundPx * 0.3);
  if (g.phase === 'playing' && g.time < 2.5) {
    ctx.globalAlpha = Math.min(1, (2.5 - g.time) / 0.6);
    text(ctx, o.t.hud.banner, cx, cy, COLORS.ship, BANNER_FONT, 'center');
  }
  if (g.notice) {
    ctx.globalAlpha = Math.min(1, g.notice.ttl / 0.4);
    text(ctx, o.t.hud.notice[g.notice.kind], cx, cy + 48, '#ffd27a', BANNER_FONT, 'center');
  }
  ctx.globalAlpha = 1;

  // --- placar no canto oposto ao do Guará
  const lines: HudLine[] = [
    [`${o.t.hud.distance} ${meters(g)} m`],
    [`${o.common.hud.level} ${g.level}`, '#7dffb2'],
  ];
  if (o.best !== null) {
    lines.push([`${o.common.hud.best} ${o.best} m`, COLORS.dim]);
  }
  drawHudAt(ctx, hud.x, hud.y, hud.align, lines);
  drawFeathers(ctx, hud.x, hud.y + lines.length * 24 + 6, hud.align, g.lives);
}
