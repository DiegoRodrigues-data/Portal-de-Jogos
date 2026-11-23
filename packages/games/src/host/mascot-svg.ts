// Desenho da Lumi, o mascote do portal: um vagalume em forma de ovo, com antena que
// brilha. SVG em texto (puro), para a página (Mascot.tsx) e para imagens de canvas
// (`portraitUrl`, usada pela Memória). A caixa tem a proporção da personagem original
// (137 × 200), e o corpo ocupa a mesma fração dela (herBody).
import type { Expression } from '../core/mascot';

export const VIEW_W = 137;
export const VIEW_H = 200;

/** Rosto dentro da caixa (pixels do viewBox), para recortar a careta numa carta. */
export const FACE_BOX = { x: 18, y: 58, width: 101, height: 101 };

const INK = '#2a1f4a';

type EyeKind = 'open' | 'happy' | 'closed' | 'wide' | 'half' | 'star' | 'down' | 'swirl' | 'side';

function eye(cx: number, cy: number, look: { x: number; y: number }, kind: EyeKind) {
  switch (kind) {
    case 'happy':
      return `<path d="M${cx - 11} ${cy + 3} Q${cx} ${cy - 11} ${cx + 11} ${cy + 3}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    case 'closed':
      return `<path d="M${cx - 10} ${cy + 2} Q${cx} ${cy + 9} ${cx + 10} ${cy + 2}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    case 'half':
      return `<ellipse cx="${cx}" cy="${cy + 2}" rx="12" ry="9" fill="#fff"/><circle cx="${cx + look.x * 3}" cy="${cy + 4}" r="5.5" fill="${INK}"/><path d="M${cx - 13} ${cy - 1} L${cx + 13} ${cy - 1}" stroke="#f7b733" stroke-width="7"/><path d="M${cx - 12} ${cy + 1} L${cx + 12} ${cy + 1}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'star':
      return `<path d="M${cx} ${cy - 12} L${cx + 3.6} ${cy - 3.6} L${cx + 12} ${cy - 3} L${cx + 5.6} ${cy + 2.8} L${cx + 7.6} ${cy + 11.6} L${cx} ${cy + 6.8} L${cx - 7.6} ${cy + 11.6} L${cx - 5.6} ${cy + 2.8} L${cx - 12} ${cy - 3} L${cx - 3.6} ${cy - 3.6} Z" fill="#ffd43b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'swirl':
      return `<circle cx="${cx}" cy="${cy}" r="12" fill="#fff"/><path d="M${cx} ${cy} m-1 0 a2 2 0 1 1 3 1 a5 5 0 1 1 -7 -4 a8 8 0 1 1 11 9" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
    default: {
      const wide = kind === 'wide';
      const rx = wide ? 14 : 12.5;
      const ry = wide ? 16 : 14.5;
      const pr = wide ? 5 : 6.5;
      const lx = kind === 'side' ? 5 : look.x * 4.5;
      const ly = kind === 'down' ? 6 : look.y * 4.5;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff"/><circle cx="${cx + lx}" cy="${cy + ly}" r="${pr}" fill="${INK}"/><circle cx="${cx + lx + 2.2}" cy="${cy + ly - 2.4}" r="2" fill="#fff"/>`;
    }
  }
}

type Face = { left: EyeKind; right: EyeKind; mouth: string; extra?: string; cheeks?: string; brows?: string };

const SMILE = `<path d="M56 126 Q68.5 137 81 126" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const BIG = `<path d="M52 122 Q68.5 146 85 122 Z" fill="${INK}"/><path d="M60 134 Q68.5 140 77 134 Q68.5 129 60 134 Z" fill="#ff6b8a"/>`;
const OPEN_O = `<ellipse cx="68.5" cy="130" rx="7" ry="9" fill="${INK}"/>`;
const FLAT = `<path d="M58 129 L79 129" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const FROWN = `<path d="M57 133 Q68.5 122 80 133" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const WAVY = `<path d="M55 130 q4.5 -5 9 0 q4.5 5 9 0 q4.5 -5 9 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;

const FACES: Record<Expression, Face> = {
  neutral: { left: 'open', right: 'open', mouth: SMILE },
  joy: { left: 'happy', right: 'happy', mouth: BIG },
  surprise: { left: 'wide', right: 'wide', mouth: OPEN_O, brows: 'up' },
  sleep: { left: 'closed', right: 'closed', mouth: FLAT, extra: `<text x="104" y="62" font-family="sans-serif" font-weight="800" font-size="18" fill="${INK}">z</text><text x="116" y="48" font-family="sans-serif" font-weight="800" font-size="13" fill="${INK}">z</text>` },
  wink: { left: 'happy', right: 'open', mouth: `${SMILE}<path d="M66 131 q4 7 8 0" fill="#ff6b8a" stroke="${INK}" stroke-width="2"/>` },
  sad: { left: 'open', right: 'open', mouth: FROWN, brows: 'sad', extra: `<path d="M38 110 q-4 8 0 11 q4 -3 0 -11 Z" fill="#74c0fc" stroke="#1c7ed6" stroke-width="1.5"/>` },
  laugh: { left: 'happy', right: 'happy', mouth: BIG, cheeks: '#ff8fab', extra: `<path d="M22 86 l-8 -4 M24 96 l-9 0" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` },
  shy: { left: 'down', right: 'down', mouth: WAVY, cheeks: '#ff6b8a' },
  yawn: { left: 'closed', right: 'closed', mouth: `<ellipse cx="68.5" cy="131" rx="10" ry="12" fill="${INK}"/><ellipse cx="68.5" cy="137" rx="6" ry="4" fill="#ff6b8a"/>` },
  hungry: { left: 'wide', right: 'wide', mouth: `${SMILE}<path d="M64 131 q4.5 12 9 0" fill="#ff6b8a" stroke="${INK}" stroke-width="2"/><path d="M80 130 q2 7 -1 9" fill="none" stroke="#74c0fc" stroke-width="2.5" stroke-linecap="round"/>` },
  sick: { left: 'swirl', right: 'swirl', mouth: WAVY, cheeks: '#8ce99a', extra: `<rect x="50" y="146" width="37" height="6" rx="3" fill="#ffffff" opacity="0.7"/>` },
  celebrate: { left: 'star', right: 'star', mouth: BIG, extra: `<path d="M14 40 l4 8 M10 52 l9 -2 M122 40 l-4 8 M127 52 l-9 -2" stroke="#ff922b" stroke-width="3" stroke-linecap="round"/>` },
  clock: { left: 'side', right: 'side', mouth: FLAT, brows: 'flat' },
  serious: { left: 'open', right: 'open', mouth: FLAT, brows: 'flat' },
};

function brows(kind: string | undefined) {
  if (kind === 'up') {
    return `<path d="M38 72 Q48 64 58 70 M79 70 Q89 64 99 72" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (kind === 'sad') {
    return `<path d="M38 76 L57 71 M80 71 L99 76" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (kind === 'flat') {
    return `<path d="M38 76 L58 77 M79 77 L99 76" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return '';
}

/**
 * Lumi inteira em SVG. `look` (-1..1) desloca as pupilas; `arm` 'wave' levanta o braço
 * direito (cumprimento); `glow` acende a antena.
 */
export function mascotSvg(expression: Expression = 'neutral', look = { x: 0, y: 0 }, opts: { arm?: 'wave' | 'up'; glow?: number } = {}): string {
  const f = FACES[expression] ?? FACES.neutral;
  const glow = opts.glow ?? 0.6;
  const cheeks = f.cheeks ?? '#ffa8a8';
  const armR =
    opts.arm === 'wave' || opts.arm === 'up'
      ? `<g class="lumi-arm-wave" style="transform-origin:118px 118px"><ellipse cx="128" cy="98" rx="9" ry="16" transform="rotate(25 128 98)" fill="url(#lumiBody)" stroke="${INK}" stroke-width="3"/></g>`
      : `<ellipse cx="128" cy="130" rx="9" ry="15" transform="rotate(-20 128 130)" fill="url(#lumiBody)" stroke="${INK}" stroke-width="3"/>`;
  const armL = opts.arm === 'up' ? `<ellipse cx="9" cy="98" rx="9" ry="16" transform="rotate(-25 9 98)" fill="url(#lumiBody)" stroke="${INK}" stroke-width="3"/>` : `<ellipse cx="9" cy="130" rx="9" ry="15" transform="rotate(20 9 130)" fill="url(#lumiBody)" stroke="${INK}" stroke-width="3"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="100%" height="100%">
<defs>
<radialGradient id="lumiBody" cx="40%" cy="35%" r="75%"><stop offset="0%" stop-color="#fff3bf"/><stop offset="55%" stop-color="#ffd43b"/><stop offset="100%" stop-color="#f08c00"/></radialGradient>
<radialGradient id="lumiBelly" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#fffbe6"/><stop offset="100%" stop-color="#ffe8a1"/></radialGradient>
<radialGradient id="lumiGlow"><stop offset="0%" stop-color="#fff9db" stop-opacity="${glow}"/><stop offset="100%" stop-color="#ffe066" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="84" cy="12" r="${12 + glow * 12}" fill="url(#lumiGlow)"/>
<path d="M66 40 Q66 18 82 12" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
<circle cx="84" cy="12" r="7.5" fill="#fff9db" stroke="${INK}" stroke-width="3"/>
<ellipse cx="46" cy="190" rx="16" ry="8" fill="#f08c00" stroke="${INK}" stroke-width="3"/>
<ellipse cx="91" cy="190" rx="16" ry="8" fill="#f08c00" stroke="${INK}" stroke-width="3"/>
${armL}
<ellipse cx="68.5" cy="112" rx="58" ry="78" fill="url(#lumiBody)" stroke="${INK}" stroke-width="4"/>
<ellipse cx="68.5" cy="150" rx="34" ry="30" fill="url(#lumiBelly)" opacity="0.85"/>
${armR}
<ellipse cx="34" cy="116" rx="10" ry="6" fill="${cheeks}" opacity="0.75"/>
<ellipse cx="103" cy="116" rx="10" ry="6" fill="${cheeks}" opacity="0.75"/>
${brows(f.brows)}
${eye(48, 94, look, f.left)}
${eye(89, 94, look, f.right)}
${f.mouth}
${f.extra ?? ''}
</svg>`;
}

const cache = new Map<Expression, string>();

/** Escala das imagens de careta (o SVG ganha tamanho fixo para o canvas). */
export const PORTRAIT_SCALE = 4;

/** Careta como imagem (data URL) para desenhar no canvas, com o rosto em pixels da imagem. */
export function portrait(expression: Expression): { url: string; face: { x: number; y: number; width: number; height: number } } {
  let url = cache.get(expression);
  if (!url) {
    const svg = mascotSvg(expression).replace('width="100%" height="100%"', `width="${VIEW_W * PORTRAIT_SCALE}" height="${VIEW_H * PORTRAIT_SCALE}"`);
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    cache.set(expression, url);
  }
  const k = PORTRAIT_SCALE;
  return { url, face: { x: FACE_BOX.x * k, y: FACE_BOX.y * k, width: FACE_BOX.width * k, height: FACE_BOX.height * k } };
}
