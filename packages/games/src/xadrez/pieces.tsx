// Peças em SVG, copiadas do Peão Brabo (../Xadrez/apps/web/src/game/Pieces.tsx) em 2026-11-23:
// mesmo desenho cartum (contorno grosso, degradê da luz para a sombra, anéis na base, brilho),
// com as cores do GuaráGames: brancas cor de marfim e pretas cor de carvão, bem contrastadas
// nas casas claras e escuras do tabuleiro noturno.
import { memo } from 'react';

import type { Color, PieceType } from './engine';

type Palette = { fill: string; shade: string; line: string; shine: string };

export const PALETTE: Record<Color, Palette> = {
  w: { fill: '#fff8e6', shade: '#e2c98f', line: '#3d3220', shine: '#ffffff' },
  b: { fill: '#3a3f55', shade: '#1d2133', line: '#0a0c14', shine: '#a9b2d6' },
};

const gradId = (c: Color) => `guara-peca-${c}`;

/** Degradês das peças: uma vez por tabuleiro (as peças referenciam pelo id). */
export function PieceDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {(['w', 'b'] as Color[]).map((c) => (
          <linearGradient key={c} id={gradId(c)} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={PALETTE[c].fill} />
            <stop offset="0.55" stopColor={PALETTE[c].fill} />
            <stop offset="1" stopColor={PALETTE[c].shade} />
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

function Base() {
  return (
    <>
      <rect x="27" y="73" width="46" height="9" rx="3.5" />
      <rect x="21" y="80" width="58" height="10" rx="4.5" />
    </>
  );
}

function Shape({ type }: { type: PieceType }) {
  switch (type) {
    case 'p':
      return (
        <>
          <path d="M41 45C41 58 37 67 31 74H69C63 67 59 58 59 45Z" />
          <rect x="35" y="39" width="30" height="7.5" rx="3.75" />
          <circle cx="50" cy="26.5" r="12.5" />
          <Base />
        </>
      );
    case 'r':
      return (
        <>
          <path d="M37 39L35 66H65L63 39Z" />
          <rect x="31" y="63" width="38" height="11" rx="3.5" />
          <rect x="33" y="33" width="34" height="7.5" rx="3" />
          <path d="M29 14H38V20.5H45V14H55V20.5H62V14H71V33.5H29Z" />
          <Base />
        </>
      );
    case 'b':
      return (
        <>
          <path d="M42 53C42 63 38 69 32 74H68C62 69 58 63 58 53Z" />
          <rect x="36" y="46" width="28" height="7.5" rx="3.75" />
          <path d="M50 18C39 25 35 37 40 47H60C65 37 61 25 50 18Z" />
          <circle cx="50" cy="13" r="5.5" />
          <Base />
        </>
      );
    case 'q':
      return (
        <>
          <path d="M39 50C40 62 36 69 30 74H70C64 69 60 62 61 50Z" />
          <rect x="34" y="43" width="32" height="7.5" rx="3.75" />
          <path d="M29 22L37 44H63L71 22L60 32L50 17L40 32Z" />
          <circle cx="50" cy="12.5" r="5" />
          <circle cx="29" cy="20" r="3.6" />
          <circle cx="71" cy="20" r="3.6" />
          <Base />
        </>
      );
    case 'k':
      return (
        <>
          <path d="M39 51C40 62 36 69 30 74H70C64 69 60 62 61 51Z" />
          <rect x="34" y="44" width="32" height="7.5" rx="3.75" />
          <path d="M35 27H65C65 35 62 41 60 45H40C38 41 35 35 35 27Z" />
          <path d="M46 5H54V11H60V18H54V27H46V18H40V11H46Z" />
          <Base />
        </>
      );
    case 'n':
      return (
        <>
          <path d="M33 73C33 63 38 58 45 54C41 53 36 54 32 56C25 58 21 53 23 47C25 40 33 32 41 26L45 13L53 21C65 22 72 36 72 52C72 61 69 68 67 73Z" />
          <rect x="29" y="66" width="42" height="9" rx="3.5" />
          <Base />
        </>
      );
  }
}

/** Detalhes por cima do corpo: brilho, olho do cavalo, fenda do bispo, crina. */
function Details({ type, p }: { type: PieceType; p: Palette }) {
  const shine = {
    stroke: p.shine,
    strokeWidth: 3,
    strokeLinecap: 'round' as const,
    fill: 'none',
    opacity: 0.85,
  };
  const line = { stroke: p.line, strokeWidth: 2.6, strokeLinecap: 'round' as const, fill: 'none' };
  switch (type) {
    case 'p':
      return (
        <>
          <path d="M43.5 21C42 23.5 41.8 27 42.8 29.5" {...shine} />
          <path d="M45 50C45 57 43.5 63 40.5 68" {...shine} />
        </>
      );
    case 'r':
      return (
        <>
          <path d="M41 43L40 60" {...shine} />
          <path d="M33 19V29" {...shine} />
        </>
      );
    case 'b':
      return (
        <>
          <path d="M55.5 27L47 38.5" {...line} strokeWidth={3} />
          <path d="M44 28C41.5 32 41 37 42.2 41.5" {...shine} />
          <path d="M45.5 57C45.5 62 44 66 41.5 70" {...shine} />
        </>
      );
    case 'q':
      return (
        <>
          <path d="M37.5 29L41 39" {...shine} />
          <path d="M43.5 54C43.5 61 41.8 66 38.5 70" {...shine} />
        </>
      );
    case 'k':
      return (
        <>
          <path d="M39.5 31C40 35.5 41 38.5 42.5 41" {...shine} />
          <path d="M43.5 55C43.5 61.5 41.8 66 38.5 70" {...shine} />
        </>
      );
    case 'n':
      return (
        <>
          <path d="M55 23.5C63.5 28 67.5 39 67.5 53" {...line} stroke={p.shade} strokeWidth={4} />
          <path
            d="M58.5 27.5L62 25M62.5 33.5L66.5 31.5M65 40.5L69 39.5M66 48L70 48"
            {...line}
            strokeWidth={2}
          />
          <circle cx="41.5" cy="35" r="2.8" fill={p.line} />
          <circle cx="42.4" cy="34.1" r="0.9" fill={p.shine} />
          <circle cx="27.2" cy="49.5" r="1.7" fill={p.line} />
          <path d="M36 33C32.5 36.5 29.5 40.5 28.2 44" {...shine} />
          <path d="M39 61C38.5 65 37.6 68 36.5 70" {...shine} />
        </>
      );
  }
}

export const PieceSvg = memo(function PieceSvg({
  type,
  color,
  size,
}: {
  type: PieceType;
  color: Color;
  size?: number | string;
}) {
  const p = PALETTE[color];
  return (
    <svg
      viewBox="0 0 100 100"
      width={size ?? '100%'}
      height={size ?? '100%'}
      aria-hidden
      style={{ display: 'block' }}
    >
      <ellipse cx="50" cy="91" rx="31" ry="3.5" fill="#000" opacity="0.25" />
      <g fill={`url(#${gradId(color)})`} stroke={p.line} strokeWidth={3.4} strokeLinejoin="round">
        <Shape type={type} />
      </g>
      <Details type={type} p={p} />
    </svg>
  );
});
