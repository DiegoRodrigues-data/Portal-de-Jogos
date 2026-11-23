// Desenho do Esconde no Ipê: o ipê-amarelo florido no fim de tarde do Cerrado, os bichos
// espiando entre os cachos de flores, as flores que incham e cobrem tudo, as figuras de
// escolha embaixo e o placar com figuras.
import { drawBackdrop, drawHudAt, outlined, PLAYER, Star } from '../shared/draw';
import type { ArenaLayout } from '../shared/layout';
import { Game, RULES, visible } from './engine';

/** Os bichos, pela ordem do motor (ANIMALS). */
export const ANIMAL_ART = ['🦜', '🦉', '🐒', '🦋', '🐝', '🦎', '🐞', '🐿️', '🐦', '🐌'];
const FLOWER = '#ffd23f';
const FLOWER_DARK = '#e0a800';
const TRUNK = '#5a3b22';
const GROUND = '#24452c';
const CARD = 'rgba(27, 37, 80, 0.88)';
const GOOD = '#5be36f';
const BAD = '#ff8a5b';

function emoji(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
  ctx.font = `${Math.round(size)}px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a cor do preenchimento (e a transparência dela) vale também para o emoji
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x, y);
}

/** Um cacho de flores de ipê: pétalas amarelas em volta de um miolo. */
function flowerPuff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number) {
  for (let i = 0; i < 7; i++) {
    const a = spin + (i * Math.PI * 2) / 7;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? FLOWER : FLOWER_DARK;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe98a';
  ctx.fill();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTree(ctx: CanvasRenderingContext2D, g: Game) {
  const sc = g.scene;
  const { trunk } = sc;
  // chão
  ctx.fillStyle = GROUND;
  ctx.beginPath();
  ctx.ellipse(trunk.x, trunk.bottom, Math.max(120, sc.crown.width * 0.3), 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // tronco e galhos até cada cacho
  ctx.strokeStyle = TRUNK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(trunk.x, trunk.bottom);
  ctx.quadraticCurveTo(trunk.x + 18, (trunk.top + trunk.bottom) / 2, trunk.x, trunk.top);
  ctx.stroke();
  ctx.lineWidth = 7;
  for (const p of sc.spots) {
    ctx.beginPath();
    ctx.moveTo(trunk.x, trunk.top + 10);
    ctx.quadraticCurveTo((trunk.x + p.x) / 2, p.y + 30, p.x, p.y);
    ctx.stroke();
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  g: Game,
  o: { stars: Star[]; best: number; width: number; height: number; layout: ArenaLayout; keyboard: boolean },
) {
  const { layout, width, height } = o;
  drawBackdrop(ctx, width, height, o.stars);
  ctx.save();
  ctx.translate(layout.arena.x, layout.arena.y);
  // fim de tarde: um brilho quente atrás da árvore
  const sc = g.scene;
  const glow = ctx.createRadialGradient(
    sc.trunk.x,
    sc.trunk.top,
    0,
    sc.trunk.x,
    sc.trunk.top,
    sc.crown.height,
  );
  glow.addColorStop(0, 'rgba(255, 170, 90, 0.25)');
  glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sc.crown.x, sc.crown.y - 40, sc.crown.width, sc.crown.height + 80);
  drawTree(ctx, g);

  const r = sc.spotRadius;
  const playing = g.phase === 'playing' || g.phase === 'paused';
  // as flores incham para cobrir os bichos, e desincham depois
  let swell = 0;
  if (playing && g.stage === 'hide') {
    const t = 1 - g.timer / RULES.hide;
    swell = Math.sin(Math.min(1, t) * Math.PI);
  }
  const spin = g.time * 0.2;
  // cachos de trás
  sc.spots.forEach((p, i) => flowerPuff(ctx, p.x, p.y - r * 0.2, r * (1.05 + swell * 0.5), spin + i));
  if (playing) {
    g.animals.forEach((a, i) => {
      const p = sc.spots[a.spot];
      if (!visible(g, i)) {
        if (i === g.gone && g.stage === 'answer') {
          emoji(ctx, '❓', p.x, p.y, r * 0.9);
        }
        return;
      }
      const back = i === g.gone && g.stage === 'feedback';
      const hop = back ? Math.abs(Math.sin(g.time * 8)) * 10 : Math.sin(g.time * 2 + i) * 2;
      // um oco escuro na copa, para o bicho aparecer bem
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.95, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(70, 40, 10, 0.55)';
      ctx.fill();
      emoji(ctx, ANIMAL_ART[a.animal], p.x, p.y - hop - r * 0.1, r * 1.5);
      if (back) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
        outlined(ctx, g.last === 'good' ? GOOD : BAD, 4);
      }
    });
  }
  // pétalas da frente: os bichos ficam "atrás" das flores
  sc.spots.forEach((p, i) => {
    const pr = r * (0.36 + swell * 1.3);
    for (const side of [-1, 1]) {
      flowerPuff(ctx, p.x + side * r * 0.6, p.y + r * 0.85, pr, spin * 2 + i + side);
    }
  });
  if (swell > 0) {
    // pétalas caindo enquanto fecha
    for (let k = 0; k < 18; k++) {
      const x = sc.crown.x + ((k * 97) % Math.max(1, sc.crown.width));
      const y = sc.crown.y + ((g.time * 90 + k * 53) % Math.max(1, sc.crown.height));
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 3, k, 0, Math.PI * 2);
      ctx.fillStyle = FLOWER;
      ctx.fill();
    }
  }

  if (playing) {
    // de quem é a vez, sem palavras: 👀 olhar, 🙈 fecha, ❓ quem saiu?
    const icon =
      g.stage === 'look'
        ? '👀'
        : g.stage === 'hide'
          ? '🙈'
          : g.stage === 'answer'
            ? '❓'
            : g.last === 'good'
              ? '🌟'
              : '👉';
    emoji(ctx, icon, sc.trunk.x, Math.max(30, sc.crown.y - 40), 44);
  }

  // figuras de escolha (só com as flores abertas)
  if (playing && (g.stage === 'answer' || g.stage === 'feedback')) {
    const missing = g.animals[g.gone].animal;
    sc.choices.forEach((c, i) => {
      const option = g.options[i];
      const isRight = option === missing;
      const chosen = g.chosen === i;
      const dim = g.stage === 'feedback' && !isRight && !chosen;
      ctx.globalAlpha = dim ? 0.4 : 1;
      roundRect(ctx, c.x, c.y, c.width, c.height, 18);
      ctx.fillStyle = CARD;
      ctx.fill();
      let border = '#2c3a78';
      if (g.stage === 'feedback' && isRight) {
        border = GOOD;
      } else if (g.stage === 'feedback' && chosen) {
        border = BAD;
      } else if (o.keyboard && g.focus === i) {
        border = PLAYER.stroke;
      }
      outlined(ctx, border, 4);
      emoji(ctx, ANIMAL_ART[option], c.x + c.width / 2, c.y + c.height / 2 + 2, c.width * 0.62);
      ctx.globalAlpha = 1;
    });
  }
  ctx.restore();

  const { x, y, align } = layout.hud;
  drawHudAt(ctx, x, y, align, [
    [`⭐ ${g.score}`],
    [`🐾 ${g.count}`],
    [`🌼 ${Math.min(g.round, RULES.rounds)}/${RULES.rounds}`],
    ...(o.best > 0 ? ([[`🏆 ${o.best}`, 'rgba(232, 246, 255, 0.6)']] as [string, string][]) : []),
  ]);
}
