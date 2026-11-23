// Desenho do Guará, o mascote do GuaráGames: um lobo-guará em estilo cartoon, sentado
// de frente — pelagem laranja-avermelhada, orelhonas com o interior claro, crina escura
// no pescoço, peito e ponta da cauda brancos e as "meias" pretas nas patas. SVG em texto
// (puro), para a página (Mascot.tsx) e para imagens de canvas (`portrait`, usada pela
// Memória). A caixa tem a proporção da personagem original (137 × 200), e o corpo ocupa
// a mesma fração dela (herBody), porque vários jogos usam o mascote como parede ou alvo.
import type { Expression } from '../core/mascot';

export const VIEW_W = 137;
export const VIEW_H = 200;

/** Rosto dentro da caixa (pixels do viewBox), para recortar a careta numa carta. */
export const FACE_BOX = { x: 18, y: 28, width: 101, height: 101 };

const INK = '#2a1f2a';
const FUR = '#e8732c';
const CREAM = '#fff4e2';
const MANE = '#3b2a26';
const LEGS = '#2b2024';
const EAR_IN = '#ffd9c4';

/** Centro dos olhos. */
const EYE_Y = 67;
const EYE_L = 50;
const EYE_R = 87;

type EyeKind = 'open' | 'happy' | 'closed' | 'wide' | 'half' | 'star' | 'down' | 'swirl' | 'side';

function eye(cx: number, cy: number, look: { x: number; y: number }, kind: EyeKind) {
  switch (kind) {
    case 'happy':
      return `<path d="M${cx - 10} ${cy + 3} Q${cx} ${cy - 10} ${cx + 10} ${cy + 3}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    case 'closed':
      return `<path d="M${cx - 9} ${cy + 1} Q${cx} ${cy + 8} ${cx + 9} ${cy + 1}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    case 'half':
      return `<ellipse cx="${cx}" cy="${cy + 2}" rx="11" ry="8" fill="#fff"/><circle cx="${cx + look.x * 3}" cy="${cy + 4}" r="5" fill="${INK}"/><path d="M${cx - 12} ${cy - 1} L${cx + 12} ${cy - 1}" stroke="${FUR}" stroke-width="7"/><path d="M${cx - 11} ${cy + 1} L${cx + 11} ${cy + 1}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'star':
      return `<path d="M${cx} ${cy - 11} L${cx + 3.3} ${cy - 3.3} L${cx + 11} ${cy - 2.7} L${cx + 5.1} ${cy + 2.6} L${cx + 7} ${cy + 10.6} L${cx} ${cy + 6.2} L${cx - 7} ${cy + 10.6} L${cx - 5.1} ${cy + 2.6} L${cx - 11} ${cy - 2.7} L${cx - 3.3} ${cy - 3.3} Z" fill="#ffd43b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'swirl':
      return `<circle cx="${cx}" cy="${cy}" r="11" fill="#fff"/><path d="M${cx} ${cy} m-1 0 a2 2 0 1 1 3 1 a5 5 0 1 1 -7 -4 a8 8 0 1 1 11 9" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
    default: {
      const wide = kind === 'wide';
      const rx = wide ? 13 : 11.5;
      const ry = wide ? 15 : 13.5;
      const pr = wide ? 4.8 : 6.3;
      const lx = kind === 'side' ? 4.5 : look.x * 4;
      const ly = kind === 'down' ? 5.5 : look.y * 4;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${cx + lx}" cy="${cy + ly}" r="${pr}" fill="${INK}"/><circle cx="${cx + lx + 2.2}" cy="${cy + ly - 2.4}" r="2" fill="#fff"/>`;
    }
  }
}

// Bocas desenhadas em torno de (68.5, 129) e levadas para baixo do focinho (mouthAt).
const SMILE = `<path d="M58 126 Q68.5 135 79 126" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const BIG = `<path d="M54 122 Q68.5 146 83 122 Z" fill="${INK}"/><path d="M60 134 Q68.5 140 77 134 Q68.5 129 60 134 Z" fill="#ff6b8a"/>`;
const OPEN_O = `<ellipse cx="68.5" cy="130" rx="6.5" ry="8" fill="${INK}"/>`;
const FLAT = `<path d="M60 129 L77 129" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const FROWN = `<path d="M58 133 Q68.5 123 79 133" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const WAVY = `<path d="M56 130 q4 -5 8.2 0 q4 5 8.2 0 q4 -5 8.2 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
const TONGUE = `<path d="M64 131 q4.5 13 9 0" fill="#ff6b8a" stroke="${INK}" stroke-width="2"/>`;

const mouthAt = (svg: string) => `<g transform="translate(68.5 105) scale(0.85) translate(-68.5 -129)">${svg}</g>`;

type Face = { left: EyeKind; right: EyeKind; mouth: string; extra?: string; cheeks?: string; brows?: 'up' | 'sad' | 'flat' };

const FACES: Record<Expression, Face> = {
  neutral: { left: 'open', right: 'open', mouth: SMILE },
  joy: { left: 'happy', right: 'happy', mouth: BIG },
  surprise: { left: 'wide', right: 'wide', mouth: OPEN_O, brows: 'up' },
  sleep: {
    left: 'closed',
    right: 'closed',
    mouth: FLAT,
    extra: `<text x="112" y="58" font-family="sans-serif" font-weight="800" font-size="18" fill="${INK}">z</text><text x="124" y="44" font-family="sans-serif" font-weight="800" font-size="13" fill="${INK}">z</text>`,
  },
  wink: { left: 'happy', right: 'open', mouth: `${SMILE}<path d="M66 130 q3.5 7 7 0" fill="#ff6b8a" stroke="${INK}" stroke-width="2"/>` },
  sad: { left: 'open', right: 'open', mouth: FROWN, brows: 'sad', extra: `<path d="M39 79 q-4 8 0 11 q4 -3 0 -11 Z" fill="#74c0fc" stroke="#1c7ed6" stroke-width="1.5"/>` },
  laugh: { left: 'happy', right: 'happy', mouth: BIG, cheeks: '#ff8fab', extra: `<path d="M14 60 l-8 -4 M15 70 l-9 0" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` },
  shy: { left: 'down', right: 'down', mouth: WAVY, cheeks: '#ff6b8a' },
  yawn: { left: 'closed', right: 'closed', mouth: `<ellipse cx="68.5" cy="131" rx="9" ry="11" fill="${INK}"/><ellipse cx="68.5" cy="137" rx="5.5" ry="3.5" fill="#ff6b8a"/>` },
  hungry: { left: 'wide', right: 'wide', mouth: `${SMILE}${TONGUE}<path d="M79 130 q2 7 -1 9" fill="none" stroke="#74c0fc" stroke-width="2.5" stroke-linecap="round"/>` },
  sick: { left: 'swirl', right: 'swirl', mouth: WAVY, cheeks: '#8ce99a' },
  celebrate: { left: 'star', right: 'star', mouth: BIG, extra: `<path d="M6 34 l4 8 M2 46 l9 -2 M131 34 l-4 8 M135 46 l-9 -2" stroke="#ff922b" stroke-width="3" stroke-linecap="round"/>` },
  clock: { left: 'side', right: 'side', mouth: FLAT, brows: 'flat' },
  serious: { left: 'open', right: 'open', mouth: FLAT, brows: 'flat' },
};

function brows(kind: Face['brows']) {
  const y = EYE_Y - 18;
  if (kind === 'up') {
    return `<path d="M40 ${y} Q50 ${y - 8} 60 ${y - 2} M77 ${y - 2} Q87 ${y - 8} 97 ${y}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (kind === 'sad') {
    return `<path d="M40 ${y + 2} L59 ${y - 3} M78 ${y - 3} L97 ${y + 2}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (kind === 'flat') {
    return `<path d="M40 ${y + 3} L60 ${y + 4} M77 ${y + 4} L97 ${y + 3}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return '';
}

/** Pata dianteira apoiada (perna preta comprida: a "meia" do lobo-guará). */
const leg = (x: number) =>
  `<rect x="${x}" y="138" width="15" height="54" rx="7.5" fill="${LEGS}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${x + 7.5}" cy="192" rx="11" ry="6" fill="${LEGS}" stroke="${INK}" stroke-width="2.5"/>`;

/** Pata levantada (aceno ou comemoração), girando no ombro. */
const raised = (side: 'l' | 'r', wave: boolean) => {
  const sx = side === 'r' ? 100 : 37;
  const rot = side === 'r' ? -150 : 150;
  const g = `<g transform="rotate(${rot} ${sx} 128)"><rect x="${sx - 7}" y="128" width="14" height="44" rx="7" fill="${LEGS}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${sx}" cy="172" rx="9" ry="7" fill="${LEGS}" stroke="${INK}" stroke-width="2.5"/></g>`;
  return wave ? `<g class="guara-arm-wave" style="transform-origin:${sx}px 128px">${g}</g>` : g;
};

/**
 * O Guará inteiro em SVG. `look` (-1..1) desloca as pupilas; `arm` 'wave' acena com a
 * pata direita e 'up' levanta as duas (comemoração). `glow` faz brilhar a ponta da cauda.
 */
export function mascotSvg(expression: Expression = 'neutral', look = { x: 0, y: 0 }, opts: { arm?: 'wave' | 'up'; glow?: number } = {}): string {
  const f = FACES[expression] ?? FACES.neutral;
  const cheeks = f.cheeks ?? '#ff9f8a';
  const glow = opts.glow ?? 0.5;
  const rightUp = opts.arm === 'wave' || opts.arm === 'up';
  const leftUp = opts.arm === 'up';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="100%" height="100%">
<defs>
<radialGradient id="guaraFur" cx="40%" cy="30%" r="80%"><stop offset="0%" stop-color="#ffb46b"/><stop offset="55%" stop-color="${FUR}"/><stop offset="100%" stop-color="#c4531a"/></radialGradient>
<radialGradient id="guaraGlow"><stop offset="0%" stop-color="#fff9db" stop-opacity="${glow}"/><stop offset="100%" stop-color="#ffe066" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="124" cy="118" r="${10 + glow * 14}" fill="url(#guaraGlow)"/>
<path d="M98 182 C126 178 136 150 128 122 C125 112 114 112 115 124 C118 146 112 160 96 166 Z" fill="url(#guaraFur)" stroke="${INK}" stroke-width="3"/>
<path d="M128 122 C125 111 114 112 115 124 C118 128 126 129 128 122 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
<path d="M28 192 C22 152 38 116 68.5 114 C99 116 115 152 109 192 Z" fill="url(#guaraFur)" stroke="${INK}" stroke-width="3.5"/>
<path d="M32 112 Q68.5 140 105 112 Q106 128 68.5 134 Q31 128 32 112 Z" fill="${MANE}"/>
<path d="M53 124 C55 146 62 160 68.5 164 C75 160 82 146 84 124 Q68.5 132 53 124 Z" fill="${CREAM}"/>
${leftUp ? raised('l', false) : leg(43)}
${rightUp ? raised('r', opts.arm === 'wave') : leg(79)}
<path d="M30 66 L18 8 Q21 2 28 6 L64 44 Z" fill="url(#guaraFur)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M33 56 L23 15 L53 44 Z" fill="${EAR_IN}"/>
<path d="M107 66 L119 8 Q116 2 109 6 L73 44 Z" fill="url(#guaraFur)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M104 56 L114 15 L84 44 Z" fill="${EAR_IN}"/>
<ellipse cx="68.5" cy="76" rx="47" ry="40" fill="url(#guaraFur)" stroke="${INK}" stroke-width="4"/>
<path d="M22 84 Q16 94 26 100 Q24 92 30 90 Z M115 84 Q121 94 111 100 Q113 92 107 90 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
<ellipse cx="68.5" cy="98" rx="24" ry="17" fill="${CREAM}"/>
<ellipse cx="${EYE_L - 12}" cy="${EYE_Y + 20}" rx="8" ry="5" fill="${cheeks}" opacity="0.7"/>
<ellipse cx="${EYE_R + 12}" cy="${EYE_Y + 20}" rx="8" ry="5" fill="${cheeks}" opacity="0.7"/>
${brows(f.brows)}
${eye(EYE_L, EYE_Y, look, f.left)}
${eye(EYE_R, EYE_Y, look, f.right)}
<path d="M60 87 Q68.5 82 77 87 Q75 95 68.5 96 Q62 95 60 87 Z" fill="${INK}"/>
<ellipse cx="65" cy="87" rx="2.5" ry="1.5" fill="#fff" opacity="0.8"/>
${mouthAt(f.mouth)}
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
