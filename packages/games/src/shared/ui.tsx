// Blocos de interface dos minijogos em DOM puro, com a mesma forma dos do React Native
// (View, Text, Pressable, StyleSheet) que os jogos usavam no app de desktop. Estilos em
// objeto (números viram px; View é flex em coluna, como no React Native).
import type { CSSProperties, ReactNode } from 'react';

export type Style = Record<string, string | number | undefined>;
export type StyleProp = Style | false | null | undefined | StyleProp[];

const UNITLESS = new Set(['flex', 'flexGrow', 'flexShrink', 'opacity', 'zIndex', 'fontWeight', 'lineHeight']);

function flatten(style: StyleProp, into: Style = {}): Style {
  if (Array.isArray(style)) {
    for (const s of style) {
      flatten(s, into);
    }
  } else if (style) {
    Object.assign(into, style);
  }
  return into;
}

/** Estilo no formato do React Native → CSS do navegador. */
export function css(style: StyleProp, base: CSSProperties = {}): CSSProperties {
  const s = flatten(style);
  const out: Record<string, string | number> = { ...(base as Record<string, string | number>) };
  for (const [key, value] of Object.entries(s)) {
    if (value === undefined) {
      continue;
    }
    const v = typeof value === 'number' && !UNITLESS.has(key) ? `${value}px` : value;
    switch (key) {
      case 'paddingHorizontal':
        out.paddingLeft = v;
        out.paddingRight = v;
        break;
      case 'paddingVertical':
        out.paddingTop = v;
        out.paddingBottom = v;
        break;
      case 'marginHorizontal':
        out.marginLeft = v;
        out.marginRight = v;
        break;
      case 'marginVertical':
        out.marginTop = v;
        out.marginBottom = v;
        break;
      case 'lineHeight':
        out.lineHeight = typeof value === 'number' ? `${value}px` : value;
        break;
      case 'borderWidth':
        out.borderWidth = v;
        out.borderStyle = 'solid';
        break;
      default:
        out[key] = v;
    }
  }
  return out as CSSProperties;
}

export const StyleSheet = {
  create<T extends Record<string, Style>>(styles: T): T {
    return styles;
  },
  absoluteFill: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as Style,
};

const VIEW: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  position: 'relative',
};

export function View({
  style,
  children,
  pointerEvents,
  className,
}: {
  style?: StyleProp;
  children?: ReactNode;
  pointerEvents?: 'none' | 'box-none' | 'auto';
  className?: string;
}) {
  const s = css(style, VIEW);
  if (pointerEvents === 'none' || pointerEvents === 'box-none') {
    s.pointerEvents = 'none';
  }
  return (
    <div style={s} className={className} data-box-none={pointerEvents === 'box-none' ? '' : undefined}>
      {children}
    </div>
  );
}

export function Text({
  style,
  children,
  className,
}: {
  style?: StyleProp;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div style={css(style, { pointerEvents: 'auto' })} className={className}>
      {children}
    </div>
  );
}

export function Pressable({
  style,
  children,
  onPress,
  className,
  label,
}: {
  style?: StyleProp;
  children?: ReactNode;
  onPress?: () => void;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onPress}
      // o jogo escuta o teclado: o botão não fica com o foco (Enter/espaço não o apertariam de novo)
      onMouseDown={(e) => e.preventDefault()}
      style={css(style, {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        background: 'none',
        font: 'inherit',
        pointerEvents: 'auto',
      })}
      className={className}
    >
      {children}
    </button>
  );
}
