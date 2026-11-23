// Peças comuns dos moldes: props, cartão de opção, botão grande e sons curtos.
import type { CSSProperties, ReactNode } from 'react';

import { isMuted } from '../../shared/audio/player';
import { textScale } from '../store';
import { T } from '../theme';
import type { Item, Option } from '../types';
import { VisualView } from '../visuals/Visual';

export type MoldProps<I extends Item = Item> = {
  item: I;
  /** Degrau de dica pedido (0 = nenhuma). */
  hint: 0 | 1 | 2 | 3;
  /** Errou duas vezes: mostrar a resposta. */
  reveal: boolean;
  /** Esperando o retorno (não aceita toques). */
  locked: boolean;
  /** Área disponível (pixels do jogo). */
  w: number;
  h: number;
  /** Criança pequena (4–5): alvos maiores. */
  big: boolean;
  /** Muda a cada resposta errada (o molde pode limpar o que a criança montou). */
  attempt: number;
  /** Resposta única com nova tentativa (motor: answer). */
  answer: (correct: boolean, error?: string | null) => void;
  /** Tarefa de vários passos concluída (motor: complete). */
  complete: (correct: boolean, info?: { tries?: number; error?: string | null }) => void;
};

/** Ordem embaralhada estável para um item (não muda a cada render). */
export function stableShuffle<T>(key: string, list: readonly T[]): T[] {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
    const j = (h >>> 0) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const optionKey = (o: Option) =>
  `${o.text ?? ''}|${o.emoji ?? ''}|${o.color ?? ''}|${o.visual ? JSON.stringify(o.visual) : ''}`;

export function OptionFace({ o, size }: { o: Option; size: number }) {
  if (o.visual) {
    return <VisualView v={o.visual} h={size * 0.82} />;
  }
  const parts: ReactNode[] = [];
  if (o.color && !o.emoji) {
    // bolinha de cor; com texto, o nome vai embaixo
    parts.push(
      <span
        key="c"
        style={{
          width: size * (o.text ? 0.42 : 0.6),
          height: size * (o.text ? 0.42 : 0.6),
          borderRadius: '50%',
          background: o.color,
          display: 'block',
          boxShadow: 'inset 0 -5px 0 rgba(0,0,0,.25)',
        }}
      />,
    );
  }
  if (o.emoji) {
    parts.push(
      <span key="e" style={{ fontSize: o.text ? size * 0.42 : size * 0.62, lineHeight: 1 }}>
        {o.emoji}
      </span>,
    );
  }
  if (o.text) {
    const len = [...o.text].length;
    // palavra curta: cabe numa linha na largura do cartão; frase: quebra em linhas pela área
    const short = len <= 10;
    const room = o.emoji || o.color ? 0.55 : 1;
    const fs0 = short
      ? Math.max(15, Math.min(size * 0.5 * room, (size * 0.86) / Math.max(1, len * 0.7)))
      : Math.max(14, Math.min(30, Math.sqrt((size * size * 0.5 * room) / (len * 0.8))));
    // letra maior: cresce até onde o cartão deixa
    const fs = Math.min(fs0 * textScale(), short ? (size * 0.95) / Math.max(1, len * 0.62) : fs0 * 1.25);
    parts.push(
      <span
        key="t"
        style={{
          fontFamily: len <= 6 ? T.display : T.sans,
          fontWeight: 800,
          fontSize: fs,
          lineHeight: 1.15,
          whiteSpace: short ? 'nowrap' : 'normal',
          overflowWrap: 'anywhere',
          maxWidth: '100%',
          color: o.color && o.emoji ? o.color : T.ink,
          textAlign: 'center',
        }}
      >
        {o.text}
      </span>,
    );
  }
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
      }}
    >
      {parts}
    </div>
  );
}

export type CardState = 'idle' | 'selected' | 'right' | 'wrong' | 'dim' | 'glow' | 'done';

export function cardStyle(state: CardState, w: number, h: number): CSSProperties {
  const border =
    state === 'selected'
      ? T.gold
      : state === 'right' || state === 'glow' || state === 'done'
        ? T.go
        : state === 'wrong'
          ? T.hot
          : T.line;
  return {
    width: w,
    height: h,
    borderRadius: Math.min(26, h * 0.22),
    border: `4px solid ${border}`,
    background:
      state === 'right' || state === 'done'
        ? 'rgba(46,229,157,.16)'
        : state === 'wrong'
          ? 'rgba(255,90,90,.14)'
          : T.night3,
    boxShadow: '0 6px 0 rgba(0,0,0,.35)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    cursor: 'pointer',
    opacity: state === 'dim' ? 0.28 : 1,
    color: T.ink,
    overflow: 'hidden',
  };
}

export function Card({
  o,
  state,
  w,
  h,
  onTap,
  disabled,
}: {
  o: Option;
  state: CardState;
  w: number;
  h: number;
  onTap?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onTap}
      className={`lg-btn ${state === 'wrong' ? 'lg-shake' : ''} ${state === 'glow' ? 'lg-glow' : ''}`}
      style={cardStyle(state, w, h)}
    >
      <OptionFace o={o} size={Math.min(w, h)} />
    </button>
  );
}

export function BigButton({
  children,
  onTap,
  color = T.gold,
  disabled,
  style,
}: {
  children: ReactNode;
  onTap: () => void;
  color?: string;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      className="lg-btn"
      disabled={disabled}
      onClick={onTap}
      style={{
        padding: '12px 26px',
        borderRadius: 20,
        border: 'none',
        background: color,
        color: T.night,
        fontFamily: T.display,
        fontSize: 24,
        boxShadow: '0 6px 0 rgba(0,0,0,.35)',
        cursor: 'pointer',
        opacity: disabled ? 0.45 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

// ------------------------------------------------------------------ sons curtos (efeitos, não voz)

let ctx: AudioContext | null = null;
export function tone(freq: number, ms = 140, type: OscillatorType = 'sine', gain = 0.16) {
  if (isMuted()) return;
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.02);
  } catch {
    // sem som
  }
}
