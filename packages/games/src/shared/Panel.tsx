// Painel dos minijogos (início, pausa, fim de jogo): no lado da tela oposto ao mascote,
// para não ficar atrás dele. Visual do GuaráGames (o mesmo do Peão Brabo: cartão noturno,
// destaque dourado, ícones lucide), botões grandes e um alto-falante que lê o texto do
// painel em voz alta (para quem ainda não lê; desligado por `VOICE_ENABLED`). Fica do mesmo tamanho na tela qualquer
// que seja a escala do jogo (o GameHost reduz a área em celulares).
import { LogOut, Play, Volume2, VolumeX } from 'lucide-react';
import { VOICE_ENABLED } from '@portal/shared';
import { createContext, ReactNode, useContext, useRef, useSyncExternalStore } from 'react';

import { isTouch } from '../core/device';
import { getLang, useLang } from '../core/lang';
import type { Box } from '../types';
import { isMuted, subscribeMuted, toggleMuted } from './audio/player';
import { COMMON, stripKeys } from './text';
import { Pressable, StyleSheet, Text, View } from './ui';

const PANEL_WIDTH = 360;
const INK = '#eef2ff';
const ACCENT = '#ffcc00';
const MUTED = '#aab4dc';
const DISPLAY = "'Russo One', system-ui, sans-serif";

/** Onde o mascote está: com ele no meio da tela, o painel precisa do tamanho dele para não ficar atrás. */
export const HerBoxContext = createContext<Box | null>(null);

/** Escala com que o GameHost mostra o jogo (1 = tamanho real). O painel desfaz a escala. */
export const HostScaleContext = createContext(1);

const VOICE: Record<string, string> = { 'pt-BR': 'pt-BR', en: 'en-US', es: 'es-ES' };

/** Lê um texto em voz alta no idioma do jogo (Web Speech API); falar de novo interrompe o anterior. */
export function speak(value: string, lang?: 'pt-BR' | 'en' | 'es') {
  if (!VOICE_ENABLED) {
    return;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(value);
    u.lang = VOICE[lang ?? getLang()] ?? 'pt-BR';
    u.rate = 0.95;
    synth.speak(u);
  } catch {
    // sem voz no navegador
  }
}

export function Panel({ width, herX, children }: { width: number; herX: number; children: ReactNode }) {
  const her = useContext(HerBoxContext);
  const scale = useContext(HostScaleContext);
  const box = useRef<HTMLDivElement | null>(null);
  // no meio do maior lado livre do mascote
  const span = her
    ? her.x > width - her.x - her.width
      ? { x: 0, width: her.x }
      : { x: her.x + her.width, width: width - her.x - her.width }
    : herX > width / 2
      ? { x: 0, width: width * 0.6 }
      : { x: width * 0.4, width: width * 0.6 };
  const center = span.x + span.width / 2;
  const shown = PANEL_WIDTH / scale;
  const left = Math.max(8, Math.min(width - shown - 8, center - shown / 2));
  const read = () => {
    const el = box.current?.cloneNode(true) as HTMLElement | undefined;
    if (!el) {
      return;
    }
    el.querySelectorAll('button, [data-keys]').forEach((b) => b.remove());
    speak(el.innerText || el.textContent || '');
  };
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left,
        width: shown,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 5,
      }}
    >
      <div
        style={{
          transform: `scale(${1 / scale})`,
          width: PANEL_WIDTH,
          maxHeight: `${100 * scale}%`,
          overflowY: 'auto',
          pointerEvents: 'auto',
          position: 'relative',
          boxSizing: 'border-box',
          padding: '22px 22px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          borderRadius: 20,
          background: 'rgba(18, 26, 58, 0.94)',
          border: '1px solid #2c3a78',
          boxShadow: '0 10px 30px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
          backdropFilter: 'blur(6px)',
          color: INK,
          fontFamily: "'Inter', system-ui, sans-serif",
        }}
      >
        {VOICE_ENABLED && (
          <button
            type="button"
            aria-label="Ouvir"
            title="Ouvir"
            onMouseDown={(e) => e.preventDefault()}
            onClick={read}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 40,
              height: 40,
              borderRadius: 20,
              border: 'none',
              background: ACCENT,
              color: '#0b1026',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              boxShadow: '0 3px 0 0 #b38f00',
            }}
          >
            <Volume2 size={20} strokeWidth={2.5} />
          </button>
        )}
        <div
          ref={box}
          style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingRight: VOICE_ENABLED ? 34 : 0 }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export type PanelAction = { label: string; onPress: () => void };

/** Botão principal, outros opcionais (ex.: "Repetir"), o do som e "Sair", no idioma em uso. */
export function PanelButtons({
  primary,
  onPrimary,
  onExit,
  more = [],
}: {
  primary: string;
  onPrimary: () => void;
  onExit: () => void;
  more?: PanelAction[];
}) {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, isMuted);
  const t = COMMON[useLang()];
  const label = (value: string) => (isTouch() ? stripKeys(value) : value);
  return (
    <View style={panel.buttons}>
      <Pressable style={[panel.button, panel.primary]} onPress={onPrimary}>
        <Play size={18} fill="currentColor" style={{ marginRight: 6, color: '#0b1026' }} />
        <Text style={panel.primaryText}>{label(primary)}</Text>
      </Pressable>
      {more.map((a) => (
        <Pressable key={a.label} style={panel.button} onPress={a.onPress}>
          <Text style={panel.buttonText}>{label(a.label)}</Text>
        </Pressable>
      ))}
      <Pressable style={panel.button} onPress={toggleMuted} label={muted ? t.soundOff : t.soundOn}>
        {muted ? <VolumeX size={18} color={INK} /> : <Volume2 size={18} color={INK} />}
      </Pressable>
      <Pressable style={panel.button} onPress={onExit} label={t.exit}>
        <LogOut size={16} color={MUTED} style={{ marginRight: 6 }} />
        <Text style={panel.buttonText}>{t.exit}</Text>
      </Pressable>
    </View>
  );
}

/** Lista de teclas, uma por linha (a do som, comum a todos, entra no fim). Em aparelhos de toque, uma dica dos botões. */
export function Keys({ lines }: { lines: string[] }) {
  const t = COMMON[useLang()];
  if (isTouch()) {
    return (
      <div data-keys="" style={{ color: MUTED, fontSize: 14 }}>
        {t.touchHint}
      </div>
    );
  }
  return (
    <div data-keys="" style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '4px 0' }}>
      {[...lines, t.keys.sound].map((line) => (
        <div
          key={line}
          style={{
            color: MUTED,
            fontSize: 12.5,
            fontFamily: "'JetBrains Mono', ui-monospace, Menlo, monospace",
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
}

export const panel = StyleSheet.create({
  title: {
    color: ACCENT,
    fontSize: 26,
    fontWeight: 400,
    lineHeight: 30,
    fontFamily: DISPLAY,
    letterSpacing: 0.5,
  },
  mode: { color: '#4cc9f0', fontSize: 15, fontWeight: 700 },
  score: { color: INK, fontSize: 26, fontFamily: DISPLAY },
  body: { color: INK, fontSize: 16, lineHeight: 23 },
  hint: { color: MUTED, fontSize: 14 },
  keys: { gap: 3, paddingVertical: 4 },
  key: { color: MUTED, fontSize: 13 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c3a78',
    backgroundColor: 'rgba(27, 37, 80, 0.8)',
    minHeight: 46,
  },
  primary: {
    backgroundColor: ACCENT,
    borderColor: ACCENT,
    boxShadow: '0 5px 0 0 #b38f00',
    paddingHorizontal: 20,
  },
  primaryText: { color: '#0b1026', fontWeight: 800, fontSize: 18 },
  buttonText: { color: INK, fontSize: 15, fontWeight: 700 },
});
