// Tela de jogo do portal: mostra um MiniGame em tela cheia sobre um cenário colorido,
// com a Lumi no canto, a barra (pausa, som, tela cheia, sair), os botões de toque nos
// celulares e a telemetria de cada partida (SessionRecorder → onSession).
//
// Escala: o jogo trabalha numa área de pelo menos 640 px de altura (paisagem) ou 480 px
// de largura (retrato), como nos monitores para que os motores foram afinados; em telas
// menores a área é desenhada reduzida (transform: scale), e o painel e os botões de
// toque ficam do tamanho certo para o dedo.
import type { SessionInput } from '@portal/shared';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { isTouch, setRenderRatio } from '../core/device';
import type { Lang } from '../core/i18n';
import { getLang, setLang } from '../core/lang';
import type { Gesture } from '../core/mascot';
import type { GameEvent, GamePhase } from '../core/signals';
import { isMuted, subscribeMuted, toggleMuted } from '../shared/audio/player';
import { HerBoxContext, HostScaleContext } from '../shared/Panel';
import { hostLayout } from '../shared/screens';
import type { Box, GameEventInfo, MiniGame } from '../types';
import { Mascot, type MascotHandle } from './Mascot';
import { portrait } from './mascot-svg';
import { SessionRecorder } from './recorder';
import { pressKey, TouchControls } from './TouchControls';

export { hostLayout };

const SCENE = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'>
<defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#5b7cfa'/><stop offset='.55' stop-color='#9775fa'/><stop offset='1' stop-color='#f783ac'/></linearGradient>
<radialGradient id='sun'><stop offset='0' stop-color='#fff3bf'/><stop offset='.6' stop-color='#ffd43b'/><stop offset='1' stop-color='#ffd43b' stop-opacity='0'/></radialGradient></defs>
<rect width='1600' height='900' fill='url(#s)'/>
<circle cx='1240' cy='210' r='150' fill='url(#sun)'/>
<g fill='#fff' opacity='.75'><ellipse cx='260' cy='170' rx='110' ry='38'/><ellipse cx='330' cy='150' rx='70' ry='40'/><ellipse cx='820' cy='110' rx='90' ry='30'/><ellipse cx='880' cy='95' rx='55' ry='32'/></g>
<path d='M0 640 Q260 520 520 610 T1040 600 T1600 560 V900 H0Z' fill='#63e6be'/>
<path d='M0 720 Q300 640 640 710 T1260 690 T1600 680 V900 H0Z' fill='#38d9a9'/>
<path d='M0 800 Q400 740 800 790 T1600 770 V900 H0Z' fill='#20c997'/>
<g fill='#ffe066'><circle cx='180' cy='770' r='9'/><circle cx='420' cy='812' r='7'/><circle cx='980' cy='800' r='8'/><circle cx='1380' cy='760' r='9'/></g>
<g fill='#ff8787'><circle cx='300' cy='830' r='8'/><circle cx='1150' cy='840' r='7'/><circle cx='700' cy='760' r='6'/></g>
</svg>`)}")`;

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const on = () => setSize(read());
    window.addEventListener('resize', on);
    window.visualViewport?.addEventListener('resize', on);
    return () => {
      window.removeEventListener('resize', on);
      window.visualViewport?.removeEventListener('resize', on);
    };
  }, []);
  return size;
}

export type GameHostProps = {
  game: MiniGame;
  onExit: () => void;
  /** Uma partida terminou (ou foi abandonada): resumo para a telemetria. */
  onSession?: (s: SessionInput) => void;
  lang?: Lang;
  mascotName?: string;
};

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      style={{ width: 46, height: 46, borderRadius: 23, border: '3px solid #fff', background: 'rgba(42, 31, 74, 0.55)', color: '#fff', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backdropFilter: 'blur(4px)', pointerEvents: 'auto' }}
    >
      {children}
    </button>
  );
}

export function GameHost({ game, onExit, onSession, lang = 'pt-BR', mascotName = 'Lumi' }: GameHostProps) {
  const { w, h } = useViewport();
  const layout = useMemo(() => hostLayout(w, h), [w, h]);
  const [placed, setPlaced] = useState<{ x: number; y: number } | null | undefined>(undefined);
  const [rotateOk, setRotateOk] = useState(false);
  const mascot = useRef<MascotHandle | null>(null);
  const muted = useSyncExternalStore(subscribeMuted, isMuted, isMuted);
  const touch = isTouch();

  setLang(lang);
  setRenderRatio(Math.min(2, window.devicePixelRatio || 1) * layout.scale);
  useEffect(() => () => setRenderRatio(null), []);

  const sessionCb = useRef(onSession);
  sessionCb.current = onSession;
  const recorder = useMemo(() => new SessionRecorder({ gameId: game.id, onSession: (s) => sessionCb.current?.(s), lang: getLang }), [game.id]);

  // entrada do jogador: toque, mouse ou teclado de verdade (os botões de toque geram teclas sintéticas)
  useEffect(() => {
    const pointer = (e: PointerEvent) => recorder.input(e.pointerType === 'touch' || e.pointerType === 'pen' ? 'touch' : 'mouse');
    const key = (e: KeyboardEvent) => {
      if (e.isTrusted) {
        recorder.input('keyboard');
      }
    };
    window.addEventListener('pointerdown', pointer, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointerdown', pointer, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [recorder]);

  // fechar a aba no meio da partida a registra como abandono (trocar de app pausa sozinho: useGameKeys pausa no blur)
  useEffect(() => {
    const leave = () => recorder.exit();
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      recorder.exit();
    };
  }, [recorder]);

  const box: Box = useMemo(() => (placed ? { ...layout.mascot, x: placed.x, y: placed.y } : layout.mascot), [placed, layout.mascot]);

  const onEvent = useCallback(
    (event: GameEvent, info: GameEventInfo) => {
      recorder.event(event, info);
      if (game.directsHer) {
        return;
      }
      const m = mascot.current;
      switch (event) {
        case 'combo':
          m?.gesture('laugh');
          break;
        case 'hit':
          m?.express('joy', 0.8);
          break;
        case 'missed':
          m?.express('surprise', 0.9);
          break;
        case 'lifeLost':
          m?.express('sad', 1.6);
          break;
        case 'struck':
          m?.gesture('surprise');
          break;
        case 'levelUp':
          m?.gesture('joy');
          break;
        case 'win':
        case 'record':
          m?.gesture('celebrate');
          break;
        case 'over':
          m?.express('sad', 2.2);
          break;
      }
    },
    [recorder, game.directsHer],
  );
  const onPhase = useCallback((p: GamePhase) => recorder.setPhase(p), [recorder]);
  const onGesture = useCallback((g: Gesture) => mascot.current?.gesture(g), []);
  const onLook = useCallback((x: number, y: number) => mascot.current?.look(x, y), []);
  const onPlaceHer = useCallback((at: { x: number; y: number } | null) => setPlaced(at), []);
  const exit = useCallback(() => {
    recorder.exit();
    onExit();
  }, [recorder, onExit]);

  const fullscreen = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void el.requestFullscreen?.().catch(() => undefined);
    }
  };

  const Game = game.Component;
  const needsRotate = game.orientation === 'landscape' && layout.portrait && !rotateOk;

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: '#5b7cfa', backgroundImage: SCENE, backgroundSize: 'cover', backgroundPosition: 'center', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: layout.width, height: layout.height, transform: `scale(${layout.scale})`, transformOrigin: '0 0' }}>
        <HostScaleContext.Provider value={layout.scale}>
          <HerBoxContext.Provider value={box}>
            <Game
              width={layout.width}
              height={layout.height}
              character={box}
              characterName={mascotName}
              onEvent={onEvent}
              onPhase={onPhase}
              onLook={onLook}
              onExit={exit}
              onGesture={onGesture}
              portrait={portrait}
              onPlaceHer={onPlaceHer}
            />
          </HerBoxContext.Provider>
        </HostScaleContext.Provider>
        <Mascot box={box} hidden={placed === null} handle={mascot} />
      </div>
      <div style={{ position: 'absolute', top: 'max(10px, env(safe-area-inset-top))', right: 'max(10px, env(safe-area-inset-right))', display: 'flex', gap: 8, zIndex: 30 }}>
        <RoundButton
          label="Pausar"
          onPress={() => {
            pressKey(game.pauseKey ?? 'KeyP', 'keydown');
            pressKey(game.pauseKey ?? 'KeyP', 'keyup');
          }}
        >
          ⏸
        </RoundButton>
        <RoundButton label={muted ? 'Ligar o som' : 'Desligar o som'} onPress={toggleMuted}>
          {muted ? '🔇' : '🔊'}
        </RoundButton>
        {touch && (
          <RoundButton label="Tela cheia" onPress={fullscreen}>
            ⛶
          </RoundButton>
        )}
        <RoundButton label="Sair do jogo" onPress={exit}>
          ✖
        </RoundButton>
      </div>
      {touch && game.touch && <TouchControls layout={game.touch} size={Math.max(56, Math.min(76, Math.min(w, h) * 0.17))} />}
      {needsRotate && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 40, background: 'rgba(42, 31, 74, 0.92)', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: 24, textAlign: 'center', fontFamily: "'Nunito', system-ui, sans-serif" }}>
          <div style={{ fontSize: 72, animation: 'lumi-tilt 1.6s ease-in-out infinite' }}>📱↻</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>Gire o aparelho para jogar deitado</div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" onClick={() => setRotateOk(true)} style={{ padding: '12px 18px', borderRadius: 16, border: 'none', background: '#ece6ff', color: '#2a1f4a', fontWeight: 800, fontSize: 16 }}>
              Jogar assim mesmo
            </button>
            <button type="button" onClick={exit} style={{ padding: '12px 18px', borderRadius: 16, border: '2px solid #fff', background: 'transparent', color: '#fff', fontWeight: 800, fontSize: 16 }}>
              Voltar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
