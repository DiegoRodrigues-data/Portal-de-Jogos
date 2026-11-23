// Desenho da Guardiã: véu, ela com um aro que acende quando leva um toque, monstrinhos
// com olhos que olham para onde vão, o orbe com o visual comum de jogador e a recarga
// do pulso em volta dele.
import {
  BANNER_FONT,
  COLORS,
  drawBackdrop,
  drawHudAt,
  drawPlayerHalo,
  drawSparks,
  HudLine,
  HUD_FONT,
  outlined,
  PLAYER,
  playerStroke,
  Star,
  text,
} from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import type { CommonText } from '../shared/text';
import { comboMult, currentPulseRadius, Game, Monster, MonsterKind, newKindAt, RULES, Spark } from './engine';
import type { GuardiaText } from './text';

const KIND_COLOR: Record<MonsterKind, string> = { walker: '#a8ff60', tough: '#ffa640', darter: '#ff6ad5' };
const HER_RING = '#ff5a6e';

const sparkColor = (s: Spark) => (s.color === 'her' ? HER_RING : KIND_COLOR[s.color]);

function drawEyes(ctx: CanvasRenderingContext2D, r: number, angle: number) {
  const look = 0.14 * r;
  const lx = Math.cos(angle) * look;
  const ly = Math.sin(angle) * look;
  for (const side of [-1, 1]) {
    const ex = side * r * 0.36;
    const ey = -r * 0.16;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + lx, ey + ly, r * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = '#10131f';
    ctx.fill();
  }
}

function drawMonster(ctx: CanvasRenderingContext2D, m: Monster) {
  const color = m.hurt > 0 && Math.floor(m.age * 24) % 2 === 0 ? '#ffffff' : KIND_COLOR[m.kind];
  const r = m.radius;
  const pop = Math.min(1, m.age / 0.25);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(0.4 + 0.6 * pop, 0.4 + 0.6 * pop);
  if (m.kind === 'darter') {
    // cauda atrás da corrida
    ctx.beginPath();
    ctx.moveTo(-Math.cos(m.angle) * r, -Math.sin(m.angle) * r);
    ctx.lineTo(-Math.cos(m.angle) * r * 2.4, -Math.sin(m.angle) * r * 2.4);
    outlined(ctx, color, 2.5);
    ctx.beginPath();
    const a = m.angle;
    ctx.moveTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
    ctx.lineTo(Math.cos(a + 2.3) * r * 1.15, Math.sin(a + 2.3) * r * 1.15);
    ctx.lineTo(Math.cos(a - 2.3) * r * 1.15, Math.sin(a - 2.3) * r * 1.15);
    ctx.closePath();
  } else {
    // pernas andando
    const swing = Math.sin(m.age * 11) * r * 0.3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.45, r * 0.8);
      ctx.lineTo(side * r * 0.45 + side * swing, r * 1.3);
      outlined(ctx, color, 2.5);
    }
    if (m.kind === 'tough') {
      // casca com espinhos; perde os espinhos no primeiro toque
      const spikes = m.hp > 1 ? 9 : 0;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * r * 1.32, Math.sin(a) * r * 1.32);
        outlined(ctx, color, 2.5);
      }
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
  ctx.fillStyle =
    m.kind === 'tough' && m.hp <= 1
      ? 'rgba(255, 166, 64, 0.32)'
      : color === '#ffffff'
        ? 'rgba(255, 255, 255, 0.8)'
        : `${color}b8`;
  ctx.fill();
  outlined(ctx, color, m.kind === 'tough' && m.hp > 1 ? 3.5 : 2.5);
  if (m.kind === 'tough' && m.hp <= 1) {
    // rachadura: falta um toque
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.5);
    ctx.lineTo(-r * 0.1, r * 0.2);
    ctx.lineTo(0, r * 0.55);
    ctx.lineTo(r * 0.45, r * 0.25);
    outlined(ctx, '#fff0d0', 1.5);
  }
  drawEyes(ctx, m.kind === 'darter' ? r * 0.85 : r, m.angle);
  ctx.restore();
}

function drawOrb(ctx: CanvasRenderingContext2D, g: Game) {
  drawPlayerHalo(ctx, g.x, g.y, 58);
  ctx.beginPath();
  ctx.arc(g.x, g.y, RULES.orbRadius - 2, 0, Math.PI * 2);
  playerStroke(ctx);
  ctx.beginPath();
  ctx.arc(g.x, g.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = PLAYER.core;
  ctx.fill();
  // recarga do pulso: o aro se fecha; fechado, ele gira para mostrar que está pronto
  const r = RULES.orbRadius + 9;
  if (g.pulseCd > 0) {
    const k = 1 - g.pulseCd / RULES.pulseCooldown;
    ctx.beginPath();
    ctx.arc(g.x, g.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
    outlined(ctx, COLORS.dim, 2);
  } else {
    for (let i = 0; i < 3; i++) {
      const a = g.time * 2.4 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(g.x, g.y, r, a, a + 1.2);
      outlined(ctx, PLAYER.stroke, 2);
    }
  }
}

function drawPulse(ctx: CanvasRenderingContext2D, g: Game) {
  const r = currentPulseRadius(g);
  if (r <= 0 || g.pulse === null) {
    return;
  }
  const k = Math.min(1, g.pulse / RULES.pulseTime);
  ctx.beginPath();
  ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(79, 248, 255, ${0.28 * (1 - k)})`;
  ctx.fill();
  outlined(ctx, PLAYER.stroke, 4);
}

/** Aro em volta dela: fraco com folga, avermelha com a integridade baixa, acende no toque. */
function drawHerRing(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.her;
  const flash = g.flash / RULES.flashTime;
  const low = 1 - g.integrity / RULES.integrity;
  ctx.save();
  ctx.globalAlpha = 0.16 + 0.2 * low + 0.64 * flash;
  ctx.beginPath();
  ctx.ellipse(
    b.x + b.width / 2,
    b.y + b.height / 2,
    (b.width / 2) * 1.32,
    (b.height / 2) * 1.16,
    0,
    0,
    Math.PI * 2,
  );
  outlined(ctx, flash > 0 || low > 0.5 ? HER_RING : PLAYER.stroke, 2 + 4 * flash);
  ctx.restore();
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: { t: GuardiaText; width: number; height: number; herX: number; characterName: string },
) {
  if (g.banner <= 0) {
    return;
  }
  const x = o.herX > o.width / 2 ? o.width * 0.3 : o.width * 0.7;
  let y = o.height * 0.36;
  ctx.globalAlpha = Math.min(1, g.banner / 0.5);
  text(ctx, o.t.hud.wave(g.level), x, y, COLORS.ship, BANNER_FONT, 'center');
  y += 46;
  const kind = newKindAt(g.level);
  if (g.level === 1) {
    text(ctx, o.t.hud.protect(o.characterName), x, y, COLORS.hud, HUD_FONT, 'center');
    y += 26;
  } else if (g.bonus > 0) {
    text(ctx, o.t.hud.bonus(g.bonus), x, y, COLORS.flame, HUD_FONT, 'center');
    y += 26;
  }
  if (kind) {
    text(ctx, kind === 'tough' ? o.t.hud.tough : o.t.hud.darter, x, y, KIND_COLOR[kind], HUD_FONT, 'center');
  }
  ctx.globalAlpha = 1;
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
    t: GuardiaText;
    common: CommonText;
    herX: number;
    characterName: string;
  },
) {
  const { layout, width, height, t, common } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  drawHerRing(ctx, g);
  for (const m of g.monsters) {
    drawMonster(ctx, m);
  }
  drawSparks(ctx, g.sparks, (s) => sparkColor(s as Spark));
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl / p.life);
    text(
      ctx,
      p.mult > 1 ? `+${p.points} ×${p.mult}` : `+${p.points}`,
      p.x,
      p.y - 26,
      p.mult > 1 ? COLORS.flame : COLORS.hud,
      HUD_FONT,
      'center',
    );
  }
  ctx.globalAlpha = 1;
  if (g.phase !== 'start') {
    drawPulse(ctx, g);
    drawOrb(ctx, g);
  }
  ctx.restore();
  if (g.phase === 'playing') {
    drawBanner(ctx, g, { t, width, height, herX: o.herX, characterName: o.characterName });
  }
  const hud: HudLine[] = [
    [`${common.hud.score}  ${g.score}`],
    [
      `${t.hud.integrity}  ${'♥'.repeat(Math.max(0, g.integrity))}${'♡'.repeat(Math.max(0, RULES.integrity - g.integrity))}`,
      g.integrity <= 2 ? HER_RING : COLORS.hud,
    ],
    [`${common.hud.level}  ${g.level} · ${t.hud.left} ${g.left + g.monsters.length}`],
    g.pulseCd > 0
      ? [`${t.hud.pulse}  ${g.pulseCd.toFixed(1)}s`, COLORS.dim]
      : [`${t.hud.pulse}  ${t.hud.ready}`, PLAYER.stroke],
    [`${common.hud.best}  ${Math.max(o.best, g.score)}`],
  ];
  if (g.streak >= 2) {
    hud.push([`${t.hud.combo}  ${g.streak} ×${comboMult(g.streak)}`, COLORS.flame]);
  }
  drawHudAt(ctx, layout.hud.x, layout.hud.y, layout.hud.align, hud);
}
