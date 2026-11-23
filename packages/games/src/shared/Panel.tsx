// Painel dos minijogos (início, pausa, fim de jogo): no lado da tela oposto ao mascote,
// para não ficar atrás dele. Visual infantil, botões grandes e um alto-falante que lê o
// texto do painel em voz alta (para quem ainda não lê). Fica do mesmo tamanho na tela
// qualquer que seja a escala do jogo (o GameHost reduz a área em celulares).
import { createContext, ReactNode, useContext, useRef, useSyncExternalStore } from 'react';

import { isTouch } from '../core/device';
import { getLang, useLang } from '../core/lang';
import type { Box } from '../types';
import { isMuted, subscribeMuted, toggleMuted } from './audio/player';
import { COMMON, stripKeys } from './text';
import { Pressable, StyleSheet, Text, View } from './ui';

const PANEL_WIDTH = 360;
const INK = '#2a1f4a';
const ACCENT = '#6c4cf5';

/** Onde o mascote está: com ele no meio da tela, o painel precisa do tamanho dele para não ficar atrás. */
export const HerBoxContext = createContext<Box | null>(null);

/** Escala com que o GameHost mostra o jogo (1 = tamanho real). O painel desfaz a escala. */
export const HostScaleContext = createContext(1);

const VOICE: Record<string, string> = { 'pt-BR': 'pt-BR', en: 'en-US', es: 'es-ES' };

/** Lê um texto em voz alta no idioma do jogo (Web Speech API); falar de novo interrompe o anterior. */
export function speak(value: string) {
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(value);
    u.lang = VOICE[getLang()] ?? 'pt-BR';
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
    <div style={{ position: 'absolute', top: 0, bottom: 0, left, width: shown, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 5 }}>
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
          borderRadius: 28,
          background: 'linear-gradient(180deg, #fffdf6 0%, #fff3d6 100%)',
          border: '4px solid #ffffff',
          boxShadow: '0 10px 0 0 rgba(108, 76, 245, 0.35), 0 24px 40px -12px rgba(20, 10, 60, 0.55)',
          fontFamily: "'Nunito', 'Baloo 2', system-ui, sans-serif",
        }}
      >
        <button
          type="button"
          aria-label="Ouvir"
          title="Ouvir"
          onMouseDown={(e) => e.preventDefault()}
          onClick={read}
          style={{ position: 'absolute', top: 10, right: 10, width: 44, height: 44, borderRadius: 22, border: 'none', background: '#ffe066', fontSize: 22, cursor: 'pointer', boxShadow: '0 3px 0 0 #e0b400' }}
        >
          🔊
        </button>
        <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 34 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export type PanelAction = { label: string; onPress: () => void };

/** Botão principal, outros opcionais (ex.: "Repetir"), o do som e "Sair", no idioma em uso. */
export function PanelButtons({ primary, onPrimary, onExit, more = [] }: { primary: string; onPrimary: () => void; onExit: () => void; more?: PanelAction[] }) {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, isMuted);
  const t = COMMON[useLang()];
  const label = (value: string) => (isTouch() ? stripKeys(value) : value);
  return (
    <View style={panel.buttons}>
      <Pressable style={[panel.button, panel.primary]} onPress={onPrimary}>
        <Text style={panel.primaryText}>▶ {label(primary)}</Text>
      </Pressable>
      {more.map((a) => (
        <Pressable key={a.label} style={panel.button} onPress={a.onPress}>
          <Text style={panel.buttonText}>{label(a.label)}</Text>
        </Pressable>
      ))}
      <Pressable style={panel.button} onPress={toggleMuted} label={muted ? t.soundOff : t.soundOn}>
        <Text style={panel.buttonText}>{muted ? '🔇' : '🔈'}</Text>
      </Pressable>
      <Pressable style={panel.button} onPress={onExit} label={t.exit}>
        <Text style={panel.buttonText}>✖ {t.exit}</Text>
      </Pressable>
    </View>
  );
}

/** Lista de teclas, uma por linha (a do som, comum a todos, entra no fim). Em aparelhos de toque, uma dica dos botões. */
export function Keys({ lines }: { lines: string[] }) {
  const t = COMMON[useLang()];
  if (isTouch()) {
    return (
      <div data-keys="" style={{ color: 'rgba(42, 31, 74, 0.7)', fontSize: 14 }}>
        {t.touchHint}
      </div>
    );
  }
  return (
    <div data-keys="" style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '4px 0' }}>
      {[...lines, t.keys.sound].map((line) => (
        <div key={line} style={{ color: 'rgba(42, 31, 74, 0.75)', fontSize: 13, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }}>
          {line}
        </div>
      ))}
    </div>
  );
}

export const panel = StyleSheet.create({
  title: { color: ACCENT, fontSize: 28, fontWeight: 800, lineHeight: 32 },
  mode: { color: '#e8590c', fontSize: 16, fontWeight: 700 },
  score: { color: INK, fontSize: 26, fontWeight: 800 },
  body: { color: INK, fontSize: 17, lineHeight: 23 },
  hint: { color: 'rgba(42, 31, 74, 0.65)', fontSize: 14 },
  keys: { gap: 3, paddingVertical: 4 },
  key: { color: 'rgba(42, 31, 74, 0.75)', fontSize: 13 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 0,
    backgroundColor: '#ece6ff',
    boxShadow: '0 4px 0 0 #c9bdf5',
    minHeight: 48,
  },
  primary: { backgroundColor: '#2ec27e', boxShadow: '0 5px 0 0 #1f8f5c', paddingHorizontal: 22 },
  primaryText: { color: '#ffffff', fontWeight: 800, fontSize: 20 },
  buttonText: { color: INK, fontSize: 16, fontWeight: 700 },
});
