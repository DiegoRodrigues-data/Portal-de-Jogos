// Peças de interface dos jogos de tabuleiro (Xadrez do Guará e Xadrez dos Peões), em DOM:
// o tabuleiro (casas, peças em SVG, destaques, escolha da promoção, animação do último
// lance), a coluna de controles (vez de quem, aviso, botões grandes, peças capturadas) e os
// botões de opção dos painéis. Tudo em pixels do jogo; `k` (1 / escala do portal) mantém
// textos e botões do tamanho certo para o dedo em telas pequenas.
import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react';

import { localPoint } from '../core/device';
import { HostScaleContext } from '../shared/Panel';
import type { Color, PieceType } from './engine';
import { squareAt, squareXY, type TableLayout } from './layout';
import { PieceDefs, PieceSvg } from './pieces';

export const TONES = {
  light: '#efe0bb',
  dark: '#7d8fcf',
  frame: '#121a3a',
  gold: '#ffcc00',
  ink: '#eef2ff',
  muted: '#aab4dc',
  danger: '#ff6b6b',
  good: '#51cf66',
  sky: '#4cc9f0',
  card: 'rgba(18, 26, 58, 0.92)',
  border: '#2c3a78',
};
const DISPLAY = "'Russo One', system-ui, sans-serif";
const BODY = "'Inter', system-ui, sans-serif";

/** 1 / escala do portal: multiplica tamanhos de texto e botões (px da tela → px do jogo). */
export function useUiScale(): number {
  return 1 / (useContext(HostScaleContext) || 1);
}

export type BoardPiece = { type: PieceType; color: Color } | null;

export type BoardViewProps = {
  layout: TableLayout;
  flipped: boolean;
  pieces: BoardPiece[];
  selected: number | null;
  targets: { to: number; capture: boolean }[];
  last: { from: number; to: number } | null;
  /** Quantos lances já foram feitos: anima o último quando cresce. */
  moveCount: number;
  check?: number | null;
  hint?: { from: number; to: number } | null;
  /** Cursor do teclado (null: escondido). */
  cursor: number | null;
  /** Escolha da peça da promoção, sobre a casa de destino. */
  promo?: { to: number; color: Color } | null;
  onPromo?: (type: PieceType) => void;
  onCancelPromo?: () => void;
  onSquare: (sq: number) => void;
  /** Peças que pulsam (ex.: o peão que está perto de chegar). */
  glow?: number[];
};

const PROMO_TYPES: PieceType[] = ['q', 'r', 'b', 'n'];

export function BoardView(p: BoardViewProps) {
  const { layout, flipped, cursor } = p;
  const cell = layout.cell;
  const b = layout.board;
  const refs = useRef(new Map<number, HTMLDivElement>());
  const prevCount = useRef(p.moveCount);

  // o último lance escorrega da casa de origem até a de destino
  useLayoutEffect(() => {
    const grew = p.moveCount > prevCount.current;
    prevCount.current = p.moveCount;
    if (!grew || !p.last) {
      return;
    }
    const el = refs.current.get(p.last.to);
    if (!el || typeof el.animate !== 'function') {
      return;
    }
    const a = squareXY(layout, p.last.from, flipped);
    const z = squareXY(layout, p.last.to, flipped);
    el.animate(
      [{ transform: `translate(${a.x - z.x}px, ${a.y - z.y}px)` }, { transform: 'translate(0, 0)' }],
      { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)' },
    );
  }, [p.moveCount, p.last, layout, flipped]);

  const at = (sq: number) => squareXY(layout, sq, flipped);
  const squares: ReactNode[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const { x, y } = at(sq);
    const light = ((sq >> 3) + (sq & 7)) % 2 === 1;
    const isLast = p.last && (p.last.from === sq || p.last.to === sq);
    const isHint = p.hint && (p.hint.from === sq || p.hint.to === sq);
    squares.push(
      <div
        key={sq}
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: cell,
          height: cell,
          // último lance em dourado: claro nas casas claras, mais escuro nas azuis (sem virar verde-oliva)
          background: isLast ? (light ? '#f7d77a' : '#d6b54e') : light ? TONES.light : TONES.dark,
          boxShadow: [
            p.selected === sq ? `inset 0 0 0 ${Math.max(3, cell * 0.07)}px ${TONES.gold}` : '',
            isHint ? `inset 0 0 0 ${Math.max(3, cell * 0.08)}px ${TONES.good}` : '',
          ]
            .filter(Boolean)
            .join(', '),
        }}
      >
        {p.check === sq && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle, rgba(255,60,60,0.95) 0%, rgba(255,60,60,0.55) 45%, rgba(255,60,60,0) 72%)',
              animation: 'guara-xeque 0.9s ease-in-out infinite alternate',
            }}
          />
        )}
      </div>,
    );
  }

  const coords: ReactNode[] = [];
  const font = Math.max(10, cell * 0.17);
  for (let i = 0; i < 8; i++) {
    const file = flipped ? 7 - i : i;
    const rank = flipped ? i : 7 - i;
    // texto na cor da casa oposta: a de baixo (letras) e a da coluna da esquerda (números)
    const ink = (sq: number) => (((sq >> 3) + (sq & 7)) % 2 === 1 ? TONES.dark : TONES.light);
    const bottom = (flipped ? 7 : 0) * 8 + file;
    const leftSq = rank * 8 + (flipped ? 7 : 0);
    coords.push(
      <span
        key={`f${i}`}
        style={{
          position: 'absolute',
          left: i * cell + cell - font * 0.8,
          top: 7 * cell + cell - font * 1.2,
          fontSize: font,
          fontWeight: 800,
          color: ink(bottom),
          opacity: 0.9,
          pointerEvents: 'none',
        }}
      >
        {'abcdefgh'[file]}
      </span>,
      <span
        key={`r${i}`}
        style={{
          position: 'absolute',
          left: font * 0.3,
          top: i * cell + font * 0.2,
          fontSize: font,
          fontWeight: 800,
          color: ink(leftSq),
          opacity: 0.9,
          pointerEvents: 'none',
        }}
      >
        {rank + 1}
      </span>,
    );
  }

  const pieces: ReactNode[] = [];
  p.pieces.forEach((piece, sq) => {
    if (!piece) {
      return;
    }
    const { x, y } = at(sq);
    const glow = p.glow?.includes(sq);
    pieces.push(
      <div
        key={`p${sq}`}
        ref={(el) => {
          if (el) {
            refs.current.set(sq, el);
          } else {
            refs.current.delete(sq);
          }
        }}
        style={{
          position: 'absolute',
          left: x + cell * 0.04,
          top: y + cell * 0.02,
          width: cell * 0.92,
          height: cell * 0.92,
          pointerEvents: 'none',
          filter: glow ? 'drop-shadow(0 0 6px #ffcc00)' : undefined,
          transform: p.selected === sq ? 'translateY(-4%) scale(1.06)' : undefined,
          transition: 'transform 120ms',
        }}
      >
        <PieceSvg type={piece.type} color={piece.color} />
      </div>,
    );
  });

  const marks = p.targets.map((t) => {
    const { x, y } = at(t.to);
    return t.capture ? (
      <div
        key={`t${t.to}`}
        style={{
          position: 'absolute',
          left: x + cell * 0.05,
          top: y + cell * 0.05,
          width: cell * 0.9,
          height: cell * 0.9,
          borderRadius: '50%',
          border: `${Math.max(3, cell * 0.08)}px solid rgba(255, 107, 107, 0.85)`,
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      />
    ) : (
      <div
        key={`t${t.to}`}
        style={{
          position: 'absolute',
          left: x + cell * 0.32,
          top: y + cell * 0.32,
          width: cell * 0.36,
          height: cell * 0.36,
          borderRadius: '50%',
          background: 'rgba(18, 26, 58, 0.5)',
          boxShadow: '0 0 0 3px rgba(255, 204, 0, 0.55)',
          pointerEvents: 'none',
        }}
      />
    );
  });

  let promo: ReactNode = null;
  if (p.promo && p.onPromo) {
    const { x, y } = at(p.promo.to);
    const down = y < cell * 4; // abre para o meio do tabuleiro
    promo = (
      <div
        style={{
          position: 'absolute',
          left: x - cell * 0.05,
          top: down ? y : y - cell * 3,
          width: cell * 1.1,
          display: 'flex',
          flexDirection: down ? 'column' : 'column-reverse',
          background: TONES.card,
          border: `3px solid ${TONES.gold}`,
          borderRadius: cell * 0.2,
          boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
          zIndex: 3,
        }}
      >
        {PROMO_TYPES.map((t, i) => (
          <button
            key={t}
            type="button"
            aria-label={t}
            onPointerDown={(e) => {
              e.stopPropagation();
              p.onPromo!(t);
            }}
            style={{
              width: cell * 1.04,
              height: cell,
              padding: cell * 0.06,
              border: 'none',
              background: i === 0 ? 'rgba(255, 204, 0, 0.3)' : 'transparent',
              borderRadius: cell * 0.16,
              cursor: 'pointer',
            }}
          >
            <PieceSvg type={t} color={p.promo!.color} />
          </button>
        ))}
      </div>
    );
  }

  const cur = cursor !== null ? at(cursor) : null;
  return (
    <div
      onPointerDown={(e) => {
        const pt = localPoint(e, b.width, b.height);
        const sq = squareAt({ ...layout, board: { ...b, x: 0, y: 0 } }, pt.x, pt.y, flipped);
        if (p.promo) {
          p.onCancelPromo?.();
          return;
        }
        if (sq >= 0) {
          p.onSquare(sq);
        }
      }}
      style={{
        position: 'absolute',
        left: b.x,
        top: b.y,
        width: b.width,
        height: b.height,
        cursor: 'pointer',
        borderRadius: Math.max(6, cell * 0.12),
        outline: `${Math.max(4, cell * 0.09)}px solid ${TONES.frame}`,
        boxShadow: `0 0 0 ${Math.max(6, cell * 0.13)}px ${TONES.gold}, 0 18px 40px rgba(0,0,0,0.55)`,
        overflow: 'visible',
        touchAction: 'none',
      }}
    >
      <style>{'@keyframes guara-xeque { from { opacity: .55 } to { opacity: 1 } }'}</style>
      <PieceDefs />
      <div
        style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: Math.max(6, cell * 0.12) }}
      >
        {squares}
        {coords}
      </div>
      {marks}
      {pieces}
      {cur && (
        <div
          style={{
            position: 'absolute',
            left: cur.x + 2,
            top: cur.y + 2,
            width: cell - 4,
            height: cell - 4,
            border: `3px dashed ${TONES.sky}`,
            borderRadius: cell * 0.1,
            boxSizing: 'border-box',
            pointerEvents: 'none',
          }}
        />
      )}
      {promo}
    </div>
  );
}

export type ControlButton = {
  id: string;
  emoji: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

/** Coluna (deitado) ou faixa (em pé) com a vez, o aviso, os botões e as peças capturadas. */
export function SideControls({
  box,
  portrait,
  status,
  message,
  tone,
  buttons,
  captured,
}: {
  box: { x: number; y: number; width: number; height: number };
  portrait: boolean;
  status: { emoji: string; text: string; color?: Color | null };
  message: string | null;
  tone: 'danger' | 'good' | 'info';
  buttons: ControlButton[];
  captured?: { label: string; color: Color; pieces: PieceType[] }[];
}) {
  const k = useUiScale();
  const toneColor = tone === 'danger' ? TONES.danger : tone === 'good' ? TONES.good : TONES.sky;
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: portrait ? 'flex-start' : 'center',
        gap: 10 * k,
        fontFamily: BODY,
        color: TONES.ink,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: TONES.card,
          border: `1px solid ${TONES.border}`,
          borderRadius: 16 * k,
          padding: `${10 * k}px ${12 * k}px`,
          display: 'flex',
          flexDirection: 'column',
          gap: 6 * k,
          boxShadow: '0 10px 24px -14px rgba(0,0,0,0.8)',
          // altura fixa para os botões não pularem quando aparece um aviso
          minHeight: portrait ? undefined : 132 * k,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 * k }}>
          {status.color ? (
            <div style={{ width: 30 * k, height: 30 * k, flex: 'none' }}>
              <PieceSvg type="k" color={status.color} />
            </div>
          ) : (
            <span style={{ fontSize: 24 * k }}>{status.emoji}</span>
          )}
          <span style={{ fontFamily: DISPLAY, fontSize: 18 * k, color: TONES.gold, lineHeight: 1.15 }}>
            {status.text}
          </span>
        </div>
        {message && (
          <div
            role="status"
            style={{
              fontSize: 15 * k,
              lineHeight: 1.3,
              fontWeight: 700,
              color: toneColor,
              borderLeft: `${4 * k}px solid ${toneColor}`,
              paddingLeft: 8 * k,
            }}
          >
            {message}
          </div>
        )}
      </div>
      <div
        style={{ display: 'flex', flexDirection: portrait ? 'row' : 'column', gap: 8 * k, flexWrap: 'wrap' }}
      >
        {buttons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            disabled={btn.disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={btn.onPress}
            style={{
              pointerEvents: 'auto',
              minHeight: 50 * k,
              flex: portrait ? '1 1 0' : undefined,
              padding: `${6 * k}px ${12 * k}px`,
              borderRadius: 14 * k,
              border: `1px solid ${TONES.border}`,
              background: btn.disabled ? 'rgba(27, 37, 80, 0.45)' : 'rgba(27, 37, 80, 0.92)',
              color: btn.disabled ? 'rgba(238, 242, 255, 0.4)' : TONES.ink,
              fontWeight: 800,
              fontSize: 16 * k,
              fontFamily: BODY,
              display: 'flex',
              alignItems: 'center',
              justifyContent: portrait ? 'center' : 'flex-start',
              gap: 8 * k,
              cursor: btn.disabled ? 'default' : 'pointer',
              boxShadow: btn.disabled ? 'none' : '0 4px 0 0 #0b1026',
            }}
          >
            <span style={{ fontSize: 22 * k, opacity: btn.disabled ? 0.45 : 1 }}>{btn.emoji}</span>
            {btn.label}
          </button>
        ))}
      </div>
      {captured && captured.some((c) => c.pieces.length > 0) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 * k }}>
          {captured.map((c) => (
            <div
              key={c.label}
              style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', minHeight: 24 * k }}
            >
              <span style={{ fontSize: 12 * k, color: TONES.muted, marginRight: 6 * k }}>{c.label}</span>
              {c.pieces.map((t, i) => (
                <div key={i} style={{ width: 22 * k, height: 22 * k, marginRight: -4 * k }}>
                  <PieceSvg type={t} color={c.color} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Botão de opção dos painéis (nível, modo, cor): aceso quando escolhido. */
export function OptionButton({
  active,
  onPress,
  children,
  wide,
}: {
  active: boolean;
  onPress: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      style={{
        flex: wide ? '1 1 100%' : '1 1 0',
        minWidth: 0,
        minHeight: 44,
        padding: '6px 8px',
        borderRadius: 12,
        border: `2px solid ${active ? TONES.gold : TONES.border}`,
        background: active ? 'rgba(255, 204, 0, 0.18)' : 'rgba(27, 37, 80, 0.8)',
        color: TONES.ink,
        fontWeight: 800,
        fontSize: 14,
        fontFamily: BODY,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        lineHeight: 1.1,
      }}
    >
      {children}
    </button>
  );
}

/** Linha de opções com um rótulo em cima. */
export function OptionRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ color: TONES.muted, fontSize: 13, fontWeight: 700 }}>{label}</span>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{children}</div>
    </div>
  );
}
