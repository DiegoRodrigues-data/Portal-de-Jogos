// Desenho do Guará, o mascote do GuaráGames: um lobo-guará fofo em vetor plano —
// contorno marrom-avermelhado, laranja chapado com uma sombra de um tom só, pelo claro
// de bordas em zigue-zague (bochechas, peito, ponta da cauda), olhos pequenos e escuros
// com brilho, blush rosa, orelhonas, crina escura e as "meias" marrom-escuras do
// lobo-guará. SVG em texto (puro), para a página (Mascot.tsx) e para imagens de canvas
// (`portrait`, usada pela Memória). A caixa tem a proporção da personagem original
// (137 × 200), e o corpo ocupa a mesma fração dela (herBody), porque vários jogos usam o
// mascote como parede ou alvo.
import type { Expression } from '../core/mascot';

export const VIEW_W = 137;
export const VIEW_H = 200;

/** Rosto dentro da caixa (pixels do viewBox), para recortar a careta numa carta. */
export const FACE_BOX = { x: 12, y: 22, width: 113, height: 113 };

const LINE = '#6b2417';
const FUR = '#f2892e';
const SHADE = '#dc6f1d';
const CREAM = '#fff1df';
const DARK = '#4a2a22';
const NOSE = '#3d2420';
const BLUSH = '#f7a1c4';
const SW = 3.2;

const EYE_Y = 80;
const EYE_L = 48;
const EYE_R = 89;

type EyeKind = 'open' | 'happy' | 'closed' | 'wide' | 'half' | 'star' | 'down' | 'swirl' | 'side';

/** Olho de desenho fofo: oval escuro com dois brilhos (as outras formas para as caretas). */
function eye(cx: number, cy: number, look: { x: number; y: number }, kind: EyeKind) {
  switch (kind) {
    case 'happy':
      return `<path d="M${cx - 8} ${cy + 2} Q${cx} ${cy - 8} ${cx + 8} ${cy + 2}" fill="none" stroke="${LINE}" stroke-width="3.6" stroke-linecap="round"/>`;
    case 'closed':
      return `<path d="M${cx - 8} ${cy - 1} Q${cx} ${cy + 6} ${cx + 8} ${cy - 1}" fill="none" stroke="${LINE}" stroke-width="3.6" stroke-linecap="round"/>`;
    case 'half':
      return `<path d="M${cx - 7} ${cy} a7 6 0 0 0 14 0 Z" fill="${NOSE}"/><path d="M${cx - 8.5} ${cy} L${cx + 8.5} ${cy}" stroke="${LINE}" stroke-width="3.2" stroke-linecap="round"/>`;
    case 'star':
      return `<path d="M${cx} ${cy - 10} L${cx + 3} ${cy - 3} L${cx + 10} ${cy - 2.5} L${cx + 4.6} ${cy + 2.3} L${cx + 6.3} ${cy + 9.6} L${cx} ${cy + 5.6} L${cx - 6.3} ${cy + 9.6} L${cx - 4.6} ${cy + 2.3} L${cx - 10} ${cy - 2.5} L${cx - 3} ${cy - 3} Z" fill="#ffd43b" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>`;
    case 'swirl':
      return `<path d="M${cx} ${cy} m-1 0 a2 2 0 1 1 3 1 a4.5 4.5 0 1 1 -6.5 -3.5 a7.5 7.5 0 1 1 10 8" fill="none" stroke="${NOSE}" stroke-width="2.4" stroke-linecap="round"/>`;
    default: {
      const wide = kind === 'wide';
      const rx = wide ? 7.5 : 6.2;
      const ry = wide ? 9.5 : 8;
      const lx = kind === 'side' ? 2.5 : look.x * 2;
      const ly = kind === 'down' ? 3 : look.y * 2;
      const x = cx + lx;
      const y = cy + ly;
      return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${NOSE}"/><circle cx="${x + rx * 0.35}" cy="${y - ry * 0.4}" r="${rx * 0.42}" fill="#fff"/><circle cx="${x - rx * 0.35}" cy="${y + ry * 0.45}" r="${rx * 0.18}" fill="#fff" opacity="0.9"/>`;
    }
  }
}

// Bocas sob o focinho (nariz em 68.5, 97).
const SMILE = `<path d="M60.5 104 q4 4.5 8 0 q4 4.5 8 0" fill="none" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
const BIG = `<path d="M59 103 Q68.5 118 78 103 Z" fill="${LINE}" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/><path d="M63 110 Q68.5 114 74 110 Q68.5 106.5 63 110 Z" fill="#ff7a93"/>`;
const OPEN_O = `<ellipse cx="68.5" cy="108" rx="4.5" ry="5.5" fill="${LINE}"/>`;
const FLAT = `<path d="M63 106 L74 106" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round"/>`;
const FROWN = `<path d="M61 109 Q68.5 102 76 109" fill="none" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round"/>`;
const WAVY = `<path d="M59 107 q2.4 -3 4.8 0 q2.4 3 4.8 0 q2.4 -3 4.8 0 q2.4 3 4.8 0" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>`;
const TONGUE = `<path d="M65 106 q3.5 9 7 0" fill="#ff7a93" stroke="${LINE}" stroke-width="2"/>`;

type Face = {
  left: EyeKind;
  right: EyeKind;
  mouth: string;
  extra?: string;
  blush?: string;
  brows?: 'up' | 'sad' | 'flat';
};

const FACES: Record<Expression, Face> = {
  neutral: { left: 'open', right: 'open', mouth: SMILE },
  joy: { left: 'happy', right: 'happy', mouth: BIG },
  surprise: { left: 'wide', right: 'wide', mouth: OPEN_O, brows: 'up' },
  sleep: {
    left: 'closed',
    right: 'closed',
    mouth: SMILE,
    extra: `<text x="110" y="46" font-family="sans-serif" font-weight="800" font-size="16" fill="${LINE}">z</text><text x="121" y="34" font-family="sans-serif" font-weight="800" font-size="11" fill="${LINE}">z</text>`,
  },
  wink: { left: 'happy', right: 'open', mouth: `${SMILE}${TONGUE}` },
  sad: {
    left: 'open',
    right: 'open',
    mouth: FROWN,
    brows: 'sad',
    extra: `<path d="M41 89 q-3.5 7 0 9.5 q3.5 -2.5 0 -9.5 Z" fill="#8fd3ff" stroke="#3b8fd6" stroke-width="1.4"/>`,
  },
  laugh: {
    left: 'happy',
    right: 'happy',
    mouth: BIG,
    blush: '#ff8fb8',
    extra: `<path d="M8 70 l-6 -3 M8 78 l-7 0" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  shy: { left: 'down', right: 'down', mouth: WAVY, blush: '#ff7fae' },
  yawn: {
    left: 'closed',
    right: 'closed',
    mouth: `<ellipse cx="68.5" cy="109" rx="6.5" ry="8" fill="${LINE}"/><ellipse cx="68.5" cy="113" rx="4" ry="2.6" fill="#ff7a93"/>`,
  },
  hungry: {
    left: 'wide',
    right: 'wide',
    mouth: `${SMILE}${TONGUE}<path d="M77 106 q2 6 -0.5 8" fill="none" stroke="#8fd3ff" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  sick: { left: 'swirl', right: 'swirl', mouth: WAVY, blush: '#a7e3a1' },
  celebrate: {
    left: 'star',
    right: 'star',
    mouth: BIG,
    extra: `<path d="M5 30 l4 7 M1 41 l8 -2 M132 30 l-4 7 M136 41 l-8 -2" stroke="#ffb02e" stroke-width="2.8" stroke-linecap="round"/>`,
  },
  clock: { left: 'side', right: 'side', mouth: FLAT, brows: 'flat' },
  serious: { left: 'open', right: 'open', mouth: FLAT, brows: 'flat' },
};

function brows(kind: Face['brows']) {
  const y = EYE_Y - 15;
  const s = `fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"`;
  if (kind === 'up') {
    return `<path d="M40 ${y} Q47 ${y - 6} 55 ${y - 1} M82 ${y - 1} Q90 ${y - 6} 97 ${y}" ${s}/>`;
  }
  if (kind === 'sad') {
    return `<path d="M40 ${y + 1} L55 ${y - 3} M82 ${y - 3} L97 ${y + 1}" ${s}/>`;
  }
  if (kind === 'flat') {
    return `<path d="M40 ${y + 2} L55 ${y + 3} M82 ${y + 3} L97 ${y + 2}" ${s}/>`;
  }
  return '';
}

const stroke = `stroke="${LINE}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;

/** Pata dianteira: só a "meia" escura do lobo-guará aparece sob o pelo, com os dedinhos. */
const leg = (x: number) =>
  `<path d="M${x} 156 Q${x + 8} 151 ${x + 16} 156 L${x + 17} 184 Q${x + 18} 194 ${x + 8} 194 Q${x - 2} 194 ${x - 1} 184 Z" fill="${DARK}" ${stroke}/>` +
  `<path d="M${x + 2} 157 Q${x + 8} 153.5 ${x + 14} 157" fill="none" stroke="${FUR}" stroke-width="3" stroke-linecap="round"/>` +
  `<path d="M${x + 4.5} 189 v4 M${x + 11.5} 189 v4" stroke="#2a1612" stroke-width="1.6" stroke-linecap="round"/>`;

/** Pata levantada (aceno ou comemoração), girando no ombro. */
const raised = (side: 'l' | 'r', wave: boolean) => {
  const sx = side === 'r' ? 98 : 39;
  const rot = side === 'r' ? -140 : 140;
  const g = `<g transform="rotate(${rot} ${sx} 136)"><path d="M${sx - 7.5} 136 L${sx - 7.5} 170 Q${sx - 7.5} 178 ${sx} 178 Q${sx + 7.5} 178 ${sx + 7.5} 170 L${sx + 7.5} 136 Z" fill="${DARK}" ${stroke}/></g>`;
  return wave ? `<g class="guara-arm-wave" style="transform-origin:${sx}px 136px">${g}</g>` : g;
};

/**
 * O Guará inteiro em SVG. `look` (-1..1) desloca as pupilas; `arm` 'wave' acena com a
 * pata direita e 'up' levanta as duas (comemoração). `glow` acende um brilho na ponta da cauda.
 */
export function mascotSvg(
  expression: Expression = 'neutral',
  look = { x: 0, y: 0 },
  opts: { arm?: 'wave' | 'up'; glow?: number } = {},
): string {
  const f = FACES[expression] ?? FACES.neutral;
  const blush = f.blush ?? BLUSH;
  const glow = opts.glow ?? 0;
  const rightUp = opts.arm === 'wave' || opts.arm === 'up';
  const leftUp = opts.arm === 'up';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="100%" height="100%">
<ellipse cx="70" cy="194" rx="54" ry="5.5" fill="#000" opacity="0.18"/>
${glow > 0 ? `<circle cx="126" cy="128" r="${8 + glow * 10}" fill="#fff4c2" opacity="${0.25 * glow}"/>` : ''}
<path d="M90 188 C122 190 138 166 133 138 C131 127 121 120 113 126 C119 146 116 164 94 172 Z" fill="${FUR}" ${stroke}/>
<path d="M122 158 C129 150 133 142 132 134 L127 136 L129 129 L123 131 L122 124 L117 128 L113 126 C116 136 118 148 116 158 Z" fill="${CREAM}"/>
<path d="M113 126 C121 120 131 127 133 138" fill="none" ${stroke}/>
<path d="M34 190 C27 160 40 128 68.5 126 C97 128 110 160 103 190 Z" fill="${FUR}" ${stroke}/>
<path d="M86 132 C99 142 106 164 102 189 L90 189 C95 168 92 148 86 132 Z" fill="${SHADE}"/>
<path d="M33 121 L38 130 L44 124 L49 131 L55 125 L68.5 127 L82 125 L88 131 L93 124 L99 130 L104 121 C96 116 41 116 33 121 Z" fill="${DARK}" ${stroke}/>
<path d="M52 136 L57 142 L54 150 L60 156 L58 164 L68.5 172 L79 164 L77 156 L83 150 L80 142 L85 136 C76 140 61 140 52 136 Z" fill="${CREAM}"/>
${leftUp ? raised('l', false) : leg(45)}
${rightUp ? raised('r', opts.arm === 'wave') : leg(76)}
<path d="M30 66 C20 46 16 22 22 6 C38 10 54 24 63 40 Z" fill="${FUR}" ${stroke}/>
<path d="M33 56 C26 42 24 26 27 15 C37 21 46 30 52 40 Z" fill="${CREAM}"/>
<path d="M30 30 l6 4 M29 38 l7 2" stroke="${SHADE}" stroke-width="2" stroke-linecap="round"/>
<path d="M107 66 C117 46 121 22 115 6 C99 10 83 24 74 40 Z" fill="${FUR}" ${stroke}/>
<path d="M104 56 C111 42 113 26 110 15 C100 21 91 30 85 40 Z" fill="${CREAM}"/>
<path d="M107 30 l-6 4 M108 38 l-7 2" stroke="${SHADE}" stroke-width="2" stroke-linecap="round"/>
<path d="M20 86 C18 56 40 34 68.5 34 C97 34 119 56 117 86 C116 106 99 121 68.5 122 C38 121 21 106 20 86 Z" fill="${FUR}" ${stroke}/>
<path d="M96 40 C109 48 117 64 117 84 C114 74 106 62 94 56 Z" fill="${SHADE}" opacity="0.7"/>
<path d="M22 94 L13 97 L20 102 L14 108 L26 109 C38 119 54 122 68.5 122 C83 122 99 119 111 109 L123 108 L117 102 L124 97 L115 94 C106 100 94 103 84 99 C80 89 57 89 53 99 C43 103 31 100 22 94 Z" fill="${CREAM}" ${stroke}/>
<path d="M54 99 C58 89 79 89 83 99" fill="none" stroke="${CREAM}" stroke-width="4.5"/>
<ellipse cx="${EYE_L - 9}" cy="${EYE_Y + 15}" rx="7.5" ry="4.5" fill="${blush}" opacity="0.85"/>
<ellipse cx="${EYE_R + 9}" cy="${EYE_Y + 15}" rx="7.5" ry="4.5" fill="${blush}" opacity="0.85"/>
${brows(f.brows)}
${eye(EYE_L, EYE_Y, look, f.left)}
${eye(EYE_R, EYE_Y, look, f.right)}
<path d="M62 95 Q68.5 91 75 95 Q74 101 68.5 102 Q63 101 62 95 Z" fill="${NOSE}" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
<ellipse cx="66" cy="95" rx="2.2" ry="1.3" fill="#fff" opacity="0.85"/>
${f.mouth}
${f.extra ?? ''}
</svg>`;
}

const cache = new Map<Expression, string>();

/** Escala das imagens de careta (o SVG ganha tamanho fixo para o canvas). */
export const PORTRAIT_SCALE = 4;

/** Careta como imagem (data URL) para desenhar no canvas, com o rosto em pixels da imagem. */
export function portrait(expression: Expression): {
  url: string;
  face: { x: number; y: number; width: number; height: number };
} {
  let url = cache.get(expression);
  if (!url) {
    const svg = mascotSvg(expression).replace(
      'width="100%" height="100%"',
      `width="${VIEW_W * PORTRAIT_SCALE}" height="${VIEW_H * PORTRAIT_SCALE}"`,
    );
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    cache.set(expression, url);
  }
  const k = PORTRAIT_SCALE;
  return {
    url,
    face: { x: FACE_BOX.x * k, y: FACE_BOX.y * k, width: FACE_BOX.width * k, height: FACE_BOX.height * k },
  };
}
