// Botões de toque dos jogos de teclado: cada botão aperta uma tecla (KeyboardEvent
// sintético na janela), e o jogo, que já escuta o teclado (useGameKeys), não precisa
// saber de toque. `hold` segura a tecla enquanto o dedo estiver no botão.
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronUp,
  Crosshair,
  Flag,
  RotateCw,
  Scissors,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

import { type Arrow, dpadArrow, dpadButtonSize, PORTAL_CONTROLS } from '../shared/screens';
import type { TouchButton, TouchDpad, TouchLayout } from '../types';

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

// Estado dos botões liga/desliga: o jogo diz se está ligado, o botão só mostra.
const toggles = new Map<string, boolean>();
const listeners = new Set<() => void>();

/** O jogo avisa se o botão liga/desliga da tecla `code` está ligado (o botão fica aceso). */
export function setTouchToggle(code: string, on: boolean) {
  if ((toggles.get(code) ?? false) !== on) {
    toggles.set(code, on);
    listeners.forEach((l) => l());
  }
}

function subscribeToggles(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function useToggle(code: string, enabled: boolean): boolean {
  const on = useSyncExternalStore(subscribeToggles, () => toggles.get(code) ?? false);
  return enabled && on;
}

function Button({ b, size }: { b: TouchButton; size: number }) {
  const held = useRef(false);
  const on = useToggle(b.code, !!b.toggle);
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
      aria-pressed={b.toggle ? on : undefined}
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
        // ligado: aceso (cor cheia, borda branca grossa e brilho); desligado: apagado
        border: on
          ? '4px solid #fff'
          : `2px solid ${b.color ? 'rgba(255,255,255,0.55)' : 'rgba(255, 204, 0, 0.75)'}`,
        background: b.toggle && !on ? 'rgba(18, 26, 58, 0.62)' : (b.color ?? 'rgba(18, 26, 58, 0.62)'),
        color: b.color ? '#fff' : '#ffcc00',
        opacity: b.toggle && !on ? 0.85 : 1,
        fontSize: size * 0.42,
        fontWeight: 800,
        lineHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(4px)',
        boxShadow: on
          ? '0 0 18px 4px rgba(255,255,255,0.55), 0 4px 0 rgba(0,0,0,0.35)'
          : '0 4px 0 rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
        transform: on ? 'scale(1.06)' : undefined,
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

const ARROWS: { code: Arrow; Icon: LucideIcon; col: number; row: number }[] = [
  { code: 'ArrowUp', Icon: ChevronUp, col: 2, row: 1 },
  { code: 'ArrowLeft', Icon: ChevronLeft, col: 1, row: 2 },
  { code: 'ArrowRight', Icon: ChevronRight, col: 3, row: 2 },
  { code: 'ArrowDown', Icon: ChevronDown, col: 2, row: 3 },
];

/**
 * Cruz direcional: uma área só, e a seta sai da direção do dedo em relação ao centro,
 * então dá para deslizar de um braço ao outro sem levantar o dedo.
 */
function Dpad({ dpad, size }: { dpad: TouchDpad; size: number }) {
  const hold = dpad.hold ?? true;
  const cell = dpadButtonSize(size);
  const gap = PORTAL_CONTROLS.dpadGap;
  const side = 3 * cell + 2 * gap;
  const current = useRef<Arrow | null>(null);
  const pressed = useRef(false);
  const [lit, setLit] = useState<Arrow | null>(null);
  const go = (next: Arrow | null) => {
    const prev = current.current;
    if (next === prev) {
      return;
    }
    if (prev && hold) {
      pressKey(prev, 'keyup');
    }
    current.current = next;
    setLit(next);
    if (next) {
      pressKey(next, 'keydown');
      if (!hold) {
        pressKey(next, 'keyup');
      }
    }
  };
  const track = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    go(
      dpadArrow(
        e.clientX - (r.left + r.width / 2),
        e.clientY - (r.top + r.height / 2),
        (cell / 2) * (r.width / side),
      ),
    );
  };
  const release = () => {
    pressed.current = false;
    go(null);
  };
  // soltar a seta se a cruz sumir com o dedo em cima
  useEffect(() => release, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      role="group"
      aria-label="setas"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pressed.current = true;
        track(e);
      }}
      onPointerMove={(e) => {
        if (pressed.current) {
          track(e);
        }
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        width: side,
        height: side,
        display: 'grid',
        gridTemplateColumns: `repeat(3, ${cell}px)`,
        gridTemplateRows: `repeat(3, ${cell}px)`,
        gap,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        pointerEvents: 'auto',
        cursor: 'pointer',
      }}
    >
      {ARROWS.map(({ code, Icon, col, row }) => (
        <div
          key={code}
          style={{
            gridColumn: col,
            gridRow: row,
            borderRadius: cell * 0.28,
            border: `2px solid ${lit === code ? '#fff' : 'rgba(255, 204, 0, 0.75)'}`,
            background: lit === code ? 'rgba(255, 204, 0, 0.55)' : 'rgba(18, 26, 58, 0.62)',
            color: lit === code ? '#fff' : '#ffcc00',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)',
            boxShadow: '0 4px 0 rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
            pointerEvents: 'none',
          }}
        >
          <Icon size={cell * 0.6} strokeWidth={2.8} />
        </div>
      ))}
      <div
        style={{
          gridColumn: 2,
          gridRow: 2,
          borderRadius: '50%',
          margin: cell * 0.28,
          background: 'rgba(18, 26, 58, 0.45)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

/**
 * Dois grupos de botões nos cantos de baixo (polegares), ou a cruz direcional num deles.
 * `size` em pixels da tela (`touchButtonSize` de shared/screens: as medidas que os jogos
 * usam para não pôr nada embaixo dos botões).
 */
export function TouchControls({ layout, size = 68 }: { layout: TouchLayout; size?: number }) {
  const { edge, gap } = PORTAL_CONTROLS;
  const dpadSide = layout.dpad ? (layout.dpad.side ?? 'left') : null;
  const corner = (side: 'left' | 'right', children: ReactNode, maxWidth?: number) => (
    <div
      style={{
        position: 'absolute',
        bottom: `max(${edge}px, env(safe-area-inset-bottom))`,
        [side]: `max(${edge}px, env(safe-area-inset-${side}))`,
        display: 'flex',
        gap,
        flexWrap: 'wrap',
        maxWidth,
        justifyContent: side === 'left' ? 'flex-start' : 'flex-end',
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      {children}
    </div>
  );
  const group = (buttons: TouchButton[] | undefined, side: 'left' | 'right') =>
    dpadSide === side
      ? corner(side, <Dpad dpad={layout.dpad!} size={size} />)
      : buttons && buttons.length > 0
        ? corner(
            side,
            buttons.map((b) => <Button key={b.code + b.label} b={b} size={size} />),
            size * 2 + gap,
          )
        : null;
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
