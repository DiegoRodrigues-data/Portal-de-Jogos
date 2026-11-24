// Desenho dos visuais dos itens (types.ts → Visual). Tudo em SVG/DOM, sem imagens,
// dimensionado pela altura disponível (`h`, em pixels do jogo).
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { REGION_COLOR, STATES } from '../data/brasil';
import { Emo, isFigura } from '../Emo';
import { seeded } from '../gen';
import { T } from '../theme';
import type { ShapeName, Visual } from '../types';

/**
 * Encolhe o conteúdo para caber na largura disponível (celular em pé, opção num cartão),
 * sem mudar a altura reservada.
 */
function Fit({ h, children }: { h: number; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const need = i.scrollWidth;
      const have = o.clientWidth;
      setScale(need > have && have > 0 ? Math.max(0.35, have / need) : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    return () => ro.disconnect();
  }, [h]);
  return (
    <div
      ref={outer}
      style={{
        width: '100%',
        height: h,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        ref={inner}
        style={{
          width: 'max-content',
          maxWidth: scale < 1 ? 'none' : '100%',
          transform: scale < 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'center',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function VisualView({ v, h, hide }: { v: Visual; h: number; hide?: boolean }) {
  if (hide || v.kind === 'big' || v.kind === 'numberline') return <VisualInner v={v} h={h} hide={hide} />;
  return (
    <Fit h={h}>
      <VisualInner v={v} h={h} hide={hide} />
    </Fit>
  );
}

function VisualInner({ v, h, hide }: { v: Visual; h: number; hide?: boolean }) {
  if (hide) {
    return (
      <div
        style={{
          height: h,
          display: 'grid',
          placeItems: 'center',
          color: T.muted,
          fontSize: h * 0.3,
          fontFamily: T.display,
        }}
      >
        ?
      </div>
    );
  }
  switch (v.kind) {
    case 'emojis':
      return <Emojis v={v} h={h} />;
    case 'big':
      return <Big text={v.text} h={h} color={v.color} font={v.font} />;
    case 'tenframe':
      return <TenFrame v={v} h={h} />;
    case 'clock':
      return <Clock h={v.h} m={v.m} size={h} />;
    case 'fraction':
      return <Fraction v={v} h={h} />;
    case 'numberline':
      return <NumberLine v={v} h={h} />;
    case 'coins':
      return <Coins cents={v.cents} h={h} />;
    case 'shape':
      return <Shape v={v} h={h} />;
    case 'bars':
      return <Bars v={v} h={h} />;
    case 'balance':
      return <Balance v={v} h={h} />;
    case 'angle':
      return <Angle deg={v.deg} h={h} />;
    case 'chess':
      return <Chess v={v} h={h} />;
    case 'coords':
      return <Coords v={v} h={h} />;
    case 'map':
      return <MapView v={v} h={h} />;
    case 'pattern':
      return <Pattern v={v} h={h} />;
    case 'scene':
      return <Scene v={v} h={h} />;
    case 'row':
      return <Row v={v} h={h} />;
  }
}

const center: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center' };

export function Big({
  text,
  h,
  color,
  font,
}: {
  text: string;
  h: number;
  color?: string;
  font?: 'display' | 'school';
}) {
  if (isFigura(text)) {
    return (
      <div style={{ ...center, height: h, width: '100%' }}>
        <Emo e={text.trim()} size={h * 0.8} />
      </div>
    );
  }
  const len = [...text].length;
  const long = len > 16;
  const size = long ? Math.min(h * 0.32, 40) : Math.min(h * 0.8, (h * 2.6) / Math.max(1, len * 0.55));
  return (
    <div
      style={{
        ...center,
        height: h,
        width: '100%',
        // a fonte também respeita a largura do espaço (celular em pé)
        containerType: 'inline-size',
        fontFamily: font === 'school' ? T.school : T.display,
        fontSize: long ? size : `min(${size}px, ${Math.max(6, 160 / Math.max(1, len))}cqw)`,
        color: color ?? T.ink,
        lineHeight: long ? 1.2 : 1,
        letterSpacing: font === 'school' ? '0.04em' : 0,
        whiteSpace: long ? 'normal' : 'nowrap',
        textAlign: 'center',
        overflowWrap: 'anywhere',
      }}
    >
      {text}
    </div>
  );
}

const DICE: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  5: [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
  6: [
    [0, 0],
    [2, 0],
    [0, 1],
    [2, 1],
    [0, 2],
    [2, 2],
  ],
};

function Emojis({ v, h }: { v: Extract<Visual, { kind: 'emojis' }>; h: number }) {
  const n = v.count;
  const layout = v.layout ?? 'scatter';
  if (layout === 'dice' && n <= 6) {
    const cell = h / 3.4;
    return (
      <div
        style={{
          position: 'relative',
          width: h,
          height: h,
          margin: '0 auto',
          background: '#fff',
          borderRadius: h * 0.16,
          boxShadow: '0 6px 0 rgba(0,0,0,.35)',
        }}
      >
        {DICE[n].map(([c, r], i) => (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: h * 0.1 + c * cell * 1.05,
              top: h * 0.1 + r * cell * 1.05,
              width: cell,
              height: cell,
              ...center,
              fontSize: cell * 0.8,
            }}
          >
            <Emo e={v.emoji} size={cell * 0.8} />
          </span>
        ))}
      </div>
    );
  }
  if (layout === 'scatter') {
    // grade com folga e deslocamento pequeno: espalhado, mas sem sobrepor
    const cols = Math.ceil(Math.sqrt(n * 1.6));
    const rows = Math.max(1, Math.ceil(n / cols));
    const w = Math.min(h * 1.7, h * (cols / rows) * 1.1);
    const cw = w / cols;
    const ch = h / rows;
    const size = Math.min(cw, ch) * 0.72;
    const rng = seeded(v.seed ?? n * 31 + 7);
    const cells = Array.from({ length: cols * rows }, (_, i) => i)
      .sort(() => rng() - 0.5)
      .slice(0, n);
    return (
      <div style={{ position: 'relative', width: w, height: h, margin: '0 auto' }}>
        {cells.map((cell, i) => {
          const c = cell % cols;
          const r = Math.floor(cell / cols);
          const jx = (rng() - 0.5) * (cw - size) * 0.8;
          const jy = (rng() - 0.5) * (ch - size) * 0.8;
          return (
            <span
              key={i}
              style={{
                position: 'absolute',
                left: c * cw + (cw - size) / 2 + jx,
                top: r * ch + (ch - size) / 2 + jy,
                width: size,
                height: size,
                ...center,
                fontSize: size * 0.9,
              }}
            >
              <Emo e={v.emoji} size={size * 0.9} />
            </span>
          );
        })}
      </div>
    );
  }
  const perRow = layout === 'grid' ? Math.ceil(Math.sqrt(n)) : n <= 10 ? n : Math.ceil(n / 2);
  const rows = Math.max(1, Math.ceil(n / Math.max(1, perRow)));
  const size = Math.min(h / rows, (h * 2.4) / Math.max(1, perRow)) * 0.85;
  return (
    <div
      style={{
        ...center,
        flexWrap: 'wrap',
        // largura exata da fileira: num cartão estreito o Fit encolhe tudo em vez de quebrar a linha
        width: perRow * size * 1.1 + 1,
        height: h,
        margin: '0 auto',
        alignContent: 'center',
      }}
    >
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ width: size * 1.1, height: size, ...center, fontSize: size * 0.9 }}>
          <Emo e={v.emoji} size={size * 0.9} />
        </span>
      ))}
    </div>
  );
}

function TenFrame({ v, h }: { v: Extract<Visual, { kind: 'tenframe' }>; h: number }) {
  const frames = v.size === 20 ? 2 : 1;
  const cell = Math.min(h / (frames * 2 + 0.4), (h * 2.4) / 5);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: cell * 0.2,
        alignItems: 'center',
        justifyContent: 'center',
        height: h,
      }}
    >
      {Array.from({ length: frames }, (_, f) => (
        <div
          key={f}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(5, ${cell}px)`,
            gridAutoRows: cell,
            border: `3px solid ${T.ink}`,
            borderRadius: 8,
            background: '#fff',
          }}
        >
          {Array.from({ length: 10 }, (_, i) => {
            const k = f * 10 + i;
            return (
              <div
                key={i}
                style={{
                  ...center,
                  borderRight: i % 5 < 4 ? '2px solid #b8c0e0' : undefined,
                  borderTop: i >= 5 ? '2px solid #b8c0e0' : undefined,
                  fontSize: cell * 0.62,
                }}
              >
                {k < v.filled ? (
                  v.emoji ? (
                    <Emo e={v.emoji} size={cell * 0.62} />
                  ) : (
                    <span
                      style={{
                        width: cell * 0.62,
                        height: cell * 0.62,
                        borderRadius: '50%',
                        background: '#e03131',
                        display: 'block',
                      }}
                    />
                  )
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function Clock({ h, m, size }: { h: number; m: number; size: number }) {
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} style={{ display: 'block', margin: '0 auto' }}>
      <circle cx="100" cy="100" r="94" fill="#fff" stroke={T.gold2} strokeWidth="8" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const big = i % 5 === 0;
        return (
          <line
            key={i}
            x1={100 + Math.sin(a) * (big ? 76 : 82)}
            y1={100 - Math.cos(a) * (big ? 76 : 82)}
            x2={100 + Math.sin(a) * 87}
            y2={100 - Math.cos(a) * 87}
            stroke="#1b2550"
            strokeWidth={big ? 3 : 1}
          />
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * 30 * Math.PI) / 180;
        return (
          <text
            key={n}
            x={100 + Math.sin(a) * 62}
            y={100 - Math.cos(a) * 62 + 7}
            textAnchor="middle"
            fontSize="20"
            fontFamily={T.display}
            fill="#1b2550"
          >
            {n}
          </text>
        );
      })}
      <line
        x1="100"
        y1="100"
        x2={100 + Math.sin((hourAngle * Math.PI) / 180) * 42}
        y2={100 - Math.cos((hourAngle * Math.PI) / 180) * 42}
        stroke="#e03131"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <line
        x1="100"
        y1="100"
        x2={100 + Math.sin((minAngle * Math.PI) / 180) * 70}
        y2={100 - Math.cos((minAngle * Math.PI) / 180) * 70}
        stroke="#1c7ed6"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="100" cy="100" r="7" fill="#1b2550" />
    </svg>
  );
}

function Fraction({ v, h }: { v: Extract<Visual, { kind: 'fraction' }>; h: number }) {
  const color = v.color ?? '#f08c00';
  const wholes = Math.max(1, Math.ceil(v.num / v.den));
  if ((v.shape ?? 'pie') === 'bar') {
    const w = Math.min(h * 3, 420);
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'center',
          height: h,
        }}
      >
        {Array.from({ length: wholes }, (_, k) => (
          <svg
            key={k}
            viewBox={`0 0 ${v.den * 40} 40`}
            width={w}
            height={Math.min(h / wholes - 8, 60)}
            preserveAspectRatio="none"
          >
            {Array.from({ length: v.den }, (_, i) => (
              <rect
                key={i}
                x={i * 40 + 1}
                y="1"
                width="38"
                height="38"
                rx="4"
                fill={k * v.den + i < v.num ? color : '#fff'}
                stroke="#1b2550"
                strokeWidth="2"
              />
            ))}
          </svg>
        ))}
      </div>
    );
  }
  const size = Math.min(h, (h * 2.6) / wholes);
  return (
    <div style={{ ...center, gap: 10, height: h }}>
      {Array.from({ length: wholes }, (_, k) => (
        <svg key={k} viewBox="-52 -52 104 104" width={size} height={size}>
          {v.den === 1 ? (
            <circle r="48" fill={k * v.den < v.num ? color : '#fff'} stroke="#1b2550" strokeWidth="3" />
          ) : (
            Array.from({ length: v.den }, (_, i) => {
              const a0 = (i / v.den) * Math.PI * 2 - Math.PI / 2;
              const a1 = ((i + 1) / v.den) * Math.PI * 2 - Math.PI / 2;
              const large = a1 - a0 > Math.PI ? 1 : 0;
              const d = `M0 0 L${Math.cos(a0) * 48} ${Math.sin(a0) * 48} A48 48 0 ${large} 1 ${Math.cos(a1) * 48} ${Math.sin(a1) * 48} Z`;
              return (
                <path
                  key={i}
                  d={d}
                  fill={k * v.den + i < v.num ? color : '#fff'}
                  stroke="#1b2550"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              );
            })
          )}
        </svg>
      ))}
    </div>
  );
}

function NumberLine({ v, h }: { v: Extract<Visual, { kind: 'numberline' }>; h: number }) {
  const W = 1000;
  const H = 260;
  const step = v.step ?? 1;
  const ticks: number[] = [];
  for (let x = v.min; x <= v.max + 1e-9; x += step) ticks.push(Math.round(x * 1000) / 1000);
  const X = (n: number) => 40 + ((n - v.min) / (v.max - v.min)) * (W - 80);
  const labels = new Set(
    v.labels ?? (ticks.length <= 21 ? ticks : ticks.filter((_, i) => i % Math.ceil(ticks.length / 11) === 0)),
  );
  const fmt = (n: number) => String(n).replace('.', ',');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height={h}
      style={{ display: 'block', maxWidth: h * 4.2, margin: '0 auto' }}
    >
      {(v.jumps ?? []).map((j, i) => {
        const x0 = X(j.from);
        const x1 = X(j.to);
        const top = 150 - Math.min(110, Math.abs(x1 - x0) * 0.5 + 30);
        return (
          <path
            key={i}
            d={`M${x0} 150 Q${(x0 + x1) / 2} ${top} ${x1} 150`}
            fill="none"
            stroke={T.gold}
            strokeWidth="5"
            markerEnd="url(#nl-arrow)"
          />
        );
      })}
      <defs>
        <marker
          id="nl-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" fill={T.gold} />
        </marker>
      </defs>
      <line x1="20" y1="170" x2={W - 20} y2="170" stroke={T.ink} strokeWidth="5" strokeLinecap="round" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={X(t)} y1="155" x2={X(t)} y2="185" stroke={T.ink} strokeWidth={labels.has(t) ? 5 : 3} />
          {labels.has(t) && t !== v.point && (
            <text x={X(t)} y="228" textAnchor="middle" fontSize="38" fontFamily={T.display} fill={T.ink}>
              {fmt(t)}
            </text>
          )}
        </g>
      ))}
      {(v.marks ?? []).map((mk, i) => (
        <g key={i}>
          <circle cx={X(mk.at)} cy="170" r="13" fill={T.sky} />
          <text x={X(mk.at)} y="120" textAnchor="middle" fontSize="40" fontFamily={T.display} fill={T.sky}>
            {mk.label}
          </text>
        </g>
      ))}
      {v.point !== undefined && (
        <g>
          <circle cx={X(v.point)} cy="170" r="16" fill={T.gold} stroke={T.night} strokeWidth="4" />
          <text x={X(v.point)} y="232" textAnchor="middle" fontSize="44" fontFamily={T.display} fill={T.gold}>
            ?
          </text>
        </g>
      )}
    </svg>
  );
}

const COIN: Record<number, { fill: string; ring?: string; label: string; note?: boolean }> = {
  5: { fill: '#c77d3a', label: '5¢' },
  10: { fill: '#d9a441', label: '10¢' },
  25: { fill: '#e0b84f', label: '25¢' },
  50: { fill: '#c9ccd3', label: '50¢' },
  100: { fill: '#e0b84f', ring: '#c9ccd3', label: 'R$1' },
  200: { fill: '#5c9fd6', label: 'R$2', note: true },
  500: { fill: '#9775c9', label: 'R$5', note: true },
  1000: { fill: '#e06666', label: 'R$10', note: true },
  2000: { fill: '#f2c94c', label: 'R$20', note: true },
  5000: { fill: '#e8954a', label: 'R$50', note: true },
  10000: { fill: '#4fb3bf', label: 'R$100', note: true },
};

function Coins({ cents, h }: { cents: number[]; h: number }) {
  const n = cents.length;
  const coin = Math.min(h * 0.45, (h * 3.4) / Math.max(1, n));
  return (
    <div style={{ ...center, flexWrap: 'wrap', gap: coin * 0.12, height: h, alignContent: 'center' }}>
      {cents.map((c, i) => {
        const k = COIN[c] ?? { fill: '#ccc', label: String(c) };
        return k.note ? (
          <div
            key={i}
            style={{
              width: coin * 1.9,
              height: coin,
              borderRadius: 8,
              background: k.fill,
              border: '3px solid rgba(0,0,0,.25)',
              ...center,
              fontFamily: T.display,
              fontSize: coin * 0.34,
              color: '#1b2550',
              boxShadow: '0 4px 0 rgba(0,0,0,.3)',
            }}
          >
            {k.label}
          </div>
        ) : (
          <div
            key={i}
            style={{
              width: coin,
              height: coin,
              borderRadius: '50%',
              background: k.fill,
              border: `${coin * 0.08}px solid ${k.ring ?? 'rgba(0,0,0,.2)'}`,
              ...center,
              fontFamily: T.display,
              fontSize: coin * 0.28,
              color: '#1b2550',
              boxShadow: '0 4px 0 rgba(0,0,0,.3)',
            }}
          >
            {k.label}
          </div>
        );
      })}
    </div>
  );
}

export function ShapeSvg({
  shape,
  color,
  size,
  rotate = 0,
  outline,
}: {
  shape: ShapeName;
  color: string;
  size: number;
  rotate?: number;
  outline?: boolean;
}) {
  const p = {
    fill: outline ? 'none' : color,
    stroke: outline ? color : 'rgba(0,0,0,.35)',
    strokeWidth: outline ? 8 : 4,
    strokeLinejoin: 'round' as const,
  };
  const poly = (n: number, r = 44) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return `${Math.cos(a) * r},${Math.sin(a) * r}`;
    }).join(' ');
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 20 : 46;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(' ');
  const body: Record<ShapeName, ReactNode> = {
    circle: <circle r="44" {...p} />,
    square: <rect x="-40" y="-40" width="80" height="80" rx="4" {...p} />,
    rectangle: <rect x="-46" y="-28" width="92" height="56" rx="4" {...p} />,
    triangle: <polygon points={poly(3, 48)} transform="translate(0 8)" {...p} />,
    pentagon: <polygon points={poly(5)} {...p} />,
    hexagon: <polygon points={poly(6)} {...p} />,
    star: <polygon points={star} {...p} />,
    oval: <ellipse rx="46" ry="30" {...p} />,
    diamond: <polygon points="0,-46 34,0 0,46 -34,0" {...p} />,
    heart: <path d="M0 40 C-50 5 -40 -40 0 -18 C40 -40 50 5 0 40Z" {...p} />,
  };
  return (
    <svg
      viewBox="-52 -52 104 104"
      width={size}
      height={size}
      style={{ display: 'block', overflow: 'visible' }}
    >
      <g transform={`rotate(${rotate})`}>{body[shape]}</g>
    </svg>
  );
}

function Shape({ v, h }: { v: Extract<Visual, { kind: 'shape' }>; h: number }) {
  const k = v.size === 'sm' ? 0.5 : v.size === 'md' ? 0.72 : 0.95;
  return (
    <div style={{ ...center, height: h }}>
      <ShapeSvg
        shape={v.shape}
        color={v.color ?? '#4cc9f0'}
        size={h * k}
        rotate={v.rotate}
        outline={v.outline}
      />
    </div>
  );
}

function Bars({ v, h }: { v: Extract<Visual, { kind: 'bars' }>; h: number }) {
  const max = v.max ?? Math.max(...v.bars.map((b) => b.value), 1);
  const colW = Math.min(90, (h * 3.2) / v.bars.length);
  const plot = h - 60;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: colW * 0.3,
        height: h,
      }}
    >
      {v.bars.map((b, i) => (
        <div
          key={i}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: colW }}
        >
          <div style={{ fontFamily: T.display, color: T.ink, fontSize: 18 }}>
            {v.pictogram ? '' : b.value}
          </div>
          {v.pictogram ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column-reverse',
                alignItems: 'center',
                height: plot,
                justifyContent: 'flex-start',
              }}
            >
              {Array.from({ length: b.value }, (_, k) => (
                <Emo key={k} e={v.pictogram!} size={Math.min(colW * 0.7, plot / max) * 0.9} />
              ))}
            </div>
          ) : (
            <div
              style={{
                width: colW * 0.7,
                height: Math.max(4, (b.value / max) * plot),
                background: '#3987e5',
                borderRadius: '6px 6px 0 0',
              }}
            />
          )}
          <div
            style={{
              fontSize: Math.min(26, colW * 0.4),
              color: T.ink,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            {isFigura(b.label) ? <Emo e={b.label.trim()} size={Math.min(26, colW * 0.4)} /> : b.label}
          </div>
        </div>
      ))}
    </div>
  );
}

function Balance({ v, h }: { v: Extract<Visual, { kind: 'balance' }>; h: number }) {
  const deg = v.tilt * 12;
  const dy = Math.sin((deg * Math.PI) / 180) * 150;
  return (
    <svg
      viewBox="0 0 400 240"
      height={h}
      width="100%"
      style={{ display: 'block', maxWidth: h * 1.9, margin: '0 auto', overflow: 'visible' }}
    >
      <polygon points="200,90 170,230 230,230" fill="#8d6e63" />
      <rect x="140" y="226" width="120" height="12" rx="6" fill="#6d4c41" />
      <g transform={`rotate(${deg} 200 90)`}>
        <rect x="40" y="84" width="320" height="12" rx="6" fill="#a1887f" />
      </g>
      {[
        { x: 50, y: 90 - dy, text: v.left },
        { x: 350, y: 90 + dy, text: v.right },
      ].map((p, i) => (
        <g key={i}>
          <line x1={p.x} y1={p.y} x2={p.x - 34} y2={p.y + 60} stroke="#6d4c41" strokeWidth="3" />
          <line x1={p.x} y1={p.y} x2={p.x + 34} y2={p.y + 60} stroke="#6d4c41" strokeWidth="3" />
          <path
            d={`M${p.x - 50} ${p.y + 60} Q${p.x} ${p.y + 90} ${p.x + 50} ${p.y + 60} Z`}
            fill="#ffd43b"
            stroke="#b38f00"
            strokeWidth="3"
          />
          <text
            x={p.x}
            y={p.y + 48}
            textAnchor="middle"
            fontSize={[...p.text].length > 6 ? 22 : 32}
            fontFamily={T.display}
            fill={T.ink}
          >
            {p.text}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Angle({ deg, h }: { deg: number; h: number }) {
  const a = (-deg * Math.PI) / 180;
  const x = 30 + Math.cos(a) * 160;
  const y = 180 + Math.sin(a) * 160;
  const r = 50;
  const large = deg > 180 ? 1 : 0;
  return (
    <svg viewBox="0 0 220 200" height={h} width={h * 1.1} style={{ display: 'block', margin: '0 auto' }}>
      <path
        d={`M${30 + r} 180 A${r} ${r} 0 ${large} 0 ${30 + Math.cos(a) * r} ${180 + Math.sin(a) * r}`}
        fill="none"
        stroke={T.gold}
        strokeWidth="5"
      />
      {deg === 90 && (
        <rect x="30" y="150" width="30" height="30" fill="none" stroke={T.gold} strokeWidth="4" />
      )}
      <line x1="30" y1="180" x2="200" y2="180" stroke={T.ink} strokeWidth="7" strokeLinecap="round" />
      <line x1="30" y1="180" x2={x} y2={y} stroke={T.ink} strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

const CHESS: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

function Chess({ v, h }: { v: Extract<Visual, { kind: 'chess' }>; h: number }) {
  const cell = h / 8.4;
  const hl = new Set(v.highlight ?? []);
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `${cell * 0.4}px repeat(8, ${cell}px)`,
        margin: '0 auto',
        width: cell * 8.4,
      }}
    >
      {v.rows.map((row, r) => (
        <div key={r} style={{ display: 'contents' }}>
          <div style={{ ...center, color: T.muted, fontSize: cell * 0.3 }}>{8 - r}</div>
          {[...row].map((ch, c) => {
            const sq = `${'abcdefgh'[c]}${8 - r}`;
            return (
              <div
                key={c}
                style={{
                  width: cell,
                  height: cell,
                  ...center,
                  background: hl.has(sq) ? '#ffd43b' : (r + c) % 2 ? '#b58863' : '#f0d9b5',
                  fontSize: cell * 0.78,
                  lineHeight: 1,
                  color: ch === ch.toUpperCase() ? '#fff' : '#111',
                  textShadow: ch === ch.toUpperCase() ? '0 0 2px #000, 0 0 2px #000' : 'none',
                }}
              >
                {CHESS[ch] ?? ''}
              </div>
            );
          })}
        </div>
      ))}
      <div />
      {'abcdefgh'.split('').map((l) => (
        <div key={l} style={{ ...center, color: T.muted, fontSize: cell * 0.3, height: cell * 0.4 }}>
          {l}
        </div>
      ))}
    </div>
  );
}

const LETTERS = 'ABCDEFGHIJKLMNOP';

function Coords({ v, h }: { v: Extract<Visual, { kind: 'coords' }>; h: number }) {
  const cell = Math.min((h - 30) / v.rows, ((h - 30) * 1.8) / v.cols);
  const at = new Map(v.marks.map((m) => [`${m.c},${m.r}`, m.text]));
  return (
    <div style={{ position: 'relative', width: cell * v.cols + 30, margin: '0 auto' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `30px repeat(${v.cols}, ${cell}px)`,
          gridAutoRows: cell,
        }}
      >
        <div style={{ height: 30 }} />
        {Array.from({ length: v.cols }, (_, c) => (
          <div key={c} style={{ ...center, height: 30, color: T.gold, fontFamily: T.display, fontSize: 18 }}>
            {LETTERS[c]}
          </div>
        ))}
        {Array.from({ length: v.rows }, (_, r) => (
          <div key={r} style={{ display: 'contents' }}>
            <div style={{ ...center, color: T.gold, fontFamily: T.display, fontSize: 18 }}>{r + 1}</div>
            {Array.from({ length: v.cols }, (_, c) => (
              <div
                key={c}
                style={{
                  border: `1px solid ${T.line}`,
                  background: 'rgba(255,255,255,.06)',
                  ...center,
                  fontSize: cell * 0.7,
                }}
              >
                {at.get(`${c},${r}`) ?? ''}
              </div>
            ))}
          </div>
        ))}
      </div>
      {v.path && v.path.length > 1 && (
        <svg
          style={{ position: 'absolute', left: 30, top: 30, pointerEvents: 'none' }}
          width={cell * v.cols}
          height={cell * v.rows}
        >
          <polyline
            points={v.path.map(([c, r]) => `${c * cell + cell / 2},${r * cell + cell / 2}`).join(' ')}
            fill="none"
            stroke={T.gold}
            strokeWidth="4"
            strokeDasharray="8 6"
          />
        </svg>
      )}
    </div>
  );
}

function MapView({ v, h }: { v: Extract<Visual, { kind: 'map' }>; h: number }) {
  const cell = h / 9.3;
  const hl = new Set(v.highlight ?? []);
  return (
    <div style={{ position: 'relative', width: cell * 8.2, height: h, margin: '0 auto' }}>
      {STATES.map((s) => {
        const on = hl.has(s.uf);
        const base = v.regions ? REGION_COLOR[s.region] : '#2f9e44';
        return (
          <div
            key={s.uf}
            style={{
              position: 'absolute',
              left: s.tile[0] * cell * 1.02,
              top: s.tile[1] * cell * 1.02,
              width: cell,
              height: cell,
              borderRadius: cell * 0.18,
              background: on ? T.gold : base,
              opacity: hl.size && !on ? 0.55 : 1,
              ...center,
              fontFamily: T.display,
              fontSize: cell * 0.34,
              color: on ? T.night : '#fff',
              boxShadow: on ? `0 0 0 3px ${T.night}, 0 0 16px ${T.gold}` : 'inset 0 -3px 0 rgba(0,0,0,.25)',
            }}
          >
            {v.labels === 'none' ? (on ? '?' : '') : s.uf}
          </div>
        );
      })}
    </div>
  );
}

function PatternCell({ token, size }: { token: string; size: number }) {
  if (token.startsWith('#')) {
    return (
      <span
        style={{
          width: size * 0.8,
          height: size * 0.8,
          borderRadius: '50%',
          background: token,
          display: 'block',
          boxShadow: 'inset 0 -4px 0 rgba(0,0,0,.25)',
        }}
      />
    );
  }
  const m =
    /^(circle|square|triangle|rectangle|star|heart|hexagon|pentagon|oval|diamond):(#[0-9a-fA-F]{6})(?::(sm|md|lg))?$/.exec(
      token,
    );
  if (m) {
    const k = m[3] === 'sm' ? 0.5 : m[3] === 'md' ? 0.7 : 0.9;
    return <ShapeSvg shape={m[1] as ShapeName} color={m[2]} size={size * k} />;
  }
  return <Emo e={token} size={size * 0.75} />;
}

function Pattern({ v, h }: { v: Extract<Visual, { kind: 'pattern' }>; h: number }) {
  const size = Math.min(h * 0.8, (h * 5) / v.items.length);
  return (
    <div style={{ ...center, gap: size * 0.12, height: h, flexWrap: 'wrap' }}>
      {v.items.map((t, i) => (
        <div
          key={i}
          style={{
            width: size,
            height: size,
            ...center,
            borderRadius: 14,
            background: i === v.missing ? 'rgba(255,204,0,.12)' : 'rgba(255,255,255,.06)',
            border: i === v.missing ? `3px dashed ${T.gold}` : `2px solid ${T.line}`,
          }}
        >
          {i === v.missing ? (
            <span style={{ fontFamily: T.display, fontSize: size * 0.5, color: T.gold }}>?</span>
          ) : (
            <PatternCell token={t} size={size} />
          )}
        </div>
      ))}
    </div>
  );
}

export { PatternCell };

function Scene({ v, h }: { v: Extract<Visual, { kind: 'scene' }>; h: number }) {
  const w = h * 1.6;
  const bg =
    v.sky === 'night'
      ? 'linear-gradient(#0b1026, #24306a)'
      : v.sky === 'day'
        ? 'linear-gradient(#8fd3fe, #d0efff)'
        : 'rgba(255,255,255,.05)';
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        // dentro de um cartão (opção) a cena encolhe na largura; as posições são em %
        maxWidth: '100%',
        height: h,
        margin: '0 auto',
        borderRadius: 18,
        overflow: 'hidden',
        background: bg,
      }}
    >
      {v.ground && (
        <div
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '22%', background: '#5c940d' }}
        />
      )}
      {v.items.map((it, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: `${it.x}%`,
            top: `${it.y}%`,
            transform: `translate(-50%, -50%) ${it.flip ? 'scaleX(-1)' : ''}`,
            fontSize: h * 0.16 * (it.s ?? 1),
            lineHeight: 1,
          }}
        >
          <Emo e={it.e} size={h * 0.16 * (it.s ?? 1)} />
        </span>
      ))}
    </div>
  );
}

function Row({ v, h }: { v: Extract<Visual, { kind: 'row' }>; h: number }) {
  const n = v.items.length;
  const ih = Math.min(h, (h * 3.2) / Math.max(1, n));
  return (
    <div style={{ ...center, gap: 12, height: h }}>
      {v.items.map((it, i) => (
        <div key={i} style={{ ...center, gap: 12 }}>
          <div style={{ minWidth: ih * 0.5 }}>
            <VisualView v={it} h={ih} />
          </div>
          {i < n - 1 && v.sep?.[i] && (
            <span style={{ fontFamily: T.display, fontSize: ih * 0.45, color: T.gold }}>{v.sep[i]}</span>
          )}
        </div>
      ))}
    </div>
  );
}
