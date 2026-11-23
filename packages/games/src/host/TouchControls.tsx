// Botões de toque dos jogos de teclado: cada botão aperta uma tecla (KeyboardEvent
// sintético na janela), e o jogo, que já escuta o teclado (useGameKeys), não precisa
// saber de toque. `hold` segura a tecla enquanto o dedo estiver no botão.
import { ArrowDownToLine, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsDown, ChevronUp, Crosshair, Flag, RotateCw, Scissors, Sparkles, type LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';

import type { TouchButton, TouchLayout } from '../types';

/** Os rótulos dos botões (símbolos curtos definidos pelos jogos) viram ícones lucide. */
const GLYPHS: Record<string, LucideIcon> = {
  '◀': ChevronLeft,
  '▶': ChevronRight,
  '▲': ChevronUp,
  '▼': ChevronDown,
  '●': Crosshair,
  '★': Sparkles,
  '✔': Check,
  '↻': RotateCw,
  '⇓': ChevronsDown,
  '⬇': ArrowDownToLine,
  '✂': Scissors,
  '🚩': Flag,
};

export function pressKey(code: string, type: 'keydown' | 'keyup') {
  window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
}

function Button({ b, size }: { b: TouchButton; size: number }) {
  const held = useRef(false);
  const Icon = GLYPHS[b.label];
  const release = () => {
    if (held.current) {
      held.current = false;
      pressKey(b.code, 'keyup');
    }
  };
  // soltar a tecla se o botão sumir com o dedo em cima
  useEffect(() => release, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button
      type="button"
      aria-label={b.label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        if (b.hold) {
          held.current = true;
          pressKey(b.code, 'keydown');
        } else {
          pressKey(b.code, 'keydown');
          pressKey(b.code, 'keyup');
        }
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        border: `2px solid ${b.color ? 'rgba(255,255,255,0.55)' : 'rgba(255, 204, 0, 0.75)'}`,
        background: b.color ?? 'rgba(18, 26, 58, 0.62)',
        color: b.color ? '#fff' : '#ffcc00',
        fontSize: size * 0.42,
        fontWeight: 800,
        lineHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(4px)',
        boxShadow: '0 4px 0 rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        pointerEvents: 'auto',
        cursor: 'pointer',
      }}
    >
      {Icon ? <Icon size={size * 0.5} strokeWidth={2.6} /> : b.label}
    </button>
  );
}

/** Dois grupos de botões nos cantos de baixo (polegares). `size` em pixels da tela. */
export function TouchControls({ layout, size = 68 }: { layout: TouchLayout; size?: number }) {
  const group = (buttons: TouchButton[] | undefined, side: 'left' | 'right') =>
    buttons && buttons.length > 0 ? (
      <div
        style={{
          position: 'absolute',
          bottom: 'max(14px, env(safe-area-inset-bottom))',
          [side]: 'max(14px, env(safe-area-inset-' + side + '))',
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          maxWidth: size * 2 + 12,
          justifyContent: side === 'left' ? 'flex-start' : 'flex-end',
          pointerEvents: 'none',
          zIndex: 20,
        }}
      >
        {buttons.map((b) => (
          <Button key={b.code + b.label} b={b} size={size} />
        ))}
      </div>
    ) : null;
  return (
    <>
      {group(layout.left, 'left')}
      {group(layout.right, 'right')}
    </>
  );
}

/** Botões prontos para os layouts mais comuns. */
export const TOUCH = {
  left: { code: 'ArrowLeft', label: '◀', hold: true },
  right: { code: 'ArrowRight', label: '▶', hold: true },
  up: { code: 'ArrowUp', label: '▲', hold: true },
  down: { code: 'ArrowDown', label: '▼', hold: true },
  fire: { code: 'Space', label: '●', hold: true, color: 'rgba(240, 62, 62, 0.65)' },
  action: { code: 'Space', label: '★', color: 'rgba(240, 140, 0, 0.7)' },
  enter: { code: 'Enter', label: '✔', color: 'rgba(46, 194, 126, 0.7)' },
} satisfies Record<string, TouchButton>;
