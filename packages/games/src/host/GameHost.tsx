// Tela de jogo do portal: mostra um MiniGame em tela cheia sobre um cenário colorido,
// com o Guará no canto, a barra (pausa, som, tela cheia, sair), os botões de toque nos
// celulares e a telemetria de cada partida (SessionRecorder → onSession).
//
// Escala: o jogo trabalha numa área de pelo menos 640 px de altura (paisagem) ou 480 px
// de largura (retrato), como nos monitores para que os motores foram afinados; em telas
// menores a área é desenhada reduzida (transform: scale), e o painel e os botões de
// toque ficam do tamanho certo para o dedo.
import type { SessionInput } from '@portal/shared';
import { LogOut, Maximize, Pause, RotateCw, Smartphone, Volume2, VolumeX } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { isTouch, setRenderRatio } from '../core/device';
import type { Lang } from '../core/i18n';
import { getLang, setLang } from '../core/lang';
import type { Gesture } from '../core/mascot';
import type { GameEvent, GamePhase } from '../core/signals';
import { isMuted, subscribeMuted, toggleMuted } from '../shared/audio/player';
import { HerBoxContext, HostScaleContext } from '../shared/Panel';
import { hostLayout, touchButtonSize } from '../shared/screens';
import type { Box, GameEventInfo, MiniGame } from '../types';
import { Mascot, type MascotHandle } from './Mascot';
import { artPortrait } from './mascot-art';
import { portrait as svgPortrait } from './mascot-svg';
import { SessionRecorder } from './recorder';
import { pressKey, TouchControls } from './TouchControls';

export { hostLayout };

/** Cenário atrás dos jogos: uma noite no Cerrado (o lobo-guará é noturno), no tom "night" do portal. */
const SCENE = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'>
<defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#070b1f'/><stop offset='.6' stop-color='#121a3a'/><stop offset='1' stop-color='#24306a'/></linearGradient>
<radialGradient id='m'><stop offset='0' stop-color='#fff6d6'/><stop offset='.35' stop-color='#ffe9a8' stop-opacity='.55'/><stop offset='1' stop-color='#ffcc00' stop-opacity='0'/></radialGradient></defs>
<rect width='1600' height='900' fill='url(#s)'/>
<circle cx='1260' cy='170' r='170' fill='url(#m)'/><circle cx='1260' cy='170' r='46' fill='#fff3cf'/>
<g fill='#fff' opacity='.7'><circle cx='120' cy='90' r='1.6'/><circle cx='260' cy='200' r='1.2'/><circle cx='420' cy='70' r='1.8'/><circle cx='610' cy='160' r='1.2'/><circle cx='760' cy='60' r='1.5'/><circle cx='900' cy='210' r='1.1'/><circle cx='1030' cy='110' r='1.7'/><circle cx='1440' cy='300' r='1.3'/><circle cx='1520' cy='90' r='1.5'/><circle cx='330' cy='330' r='1'/><circle cx='980' cy='330' r='1.2'/><circle cx='60' cy='280' r='1.4'/></g>
<path d='M0 650 Q300 560 620 630 T1240 610 T1600 590 V900 H0Z' fill='#1b2550'/>
<path d='M0 740 Q360 680 760 730 T1600 720 V900 H0Z' fill='#151d42'/>
<g stroke='#0e1433' stroke-width='9' stroke-linecap='round' fill='none'><path d='M210 700 q-10 -60 20 -110 q20 -30 -10 -70'/><path d='M230 600 q40 -20 60 -60'/><path d='M1380 690 q15 -70 -15 -120 q-20 -35 10 -80'/><path d='M1370 580 q-45 -15 -70 -50'/></g>
<g fill='#0e1433'><ellipse cx='225' cy='520' rx='70' ry='34'/><ellipse cx='292' cy='540' rx='44' ry='22'/><ellipse cx='1375' cy='500' rx='74' ry='34'/><ellipse cx='1300' cy='525' rx='46' ry='22'/></g>
<path d='M0 820 Q420 780 820 815 T1600 805 V900 H0Z' fill='#0e1433'/>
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
  /** Idade de quem joga (anos): os jogos para os menores ajustam velocidades e tempos. Sem ela, o jogo fica como sempre. */
  age?: number;
};

function RoundButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        border: '1px solid #2c3a78',
        background: 'rgba(18, 26, 58, 0.78)',
        color: '#eef2ff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        backdropFilter: 'blur(6px)',
        boxShadow: '0 4px 12px -4px rgba(0,0,0,0.6)',
        pointerEvents: 'auto',
      }}
    >
      {children}
    </button>
  );
}

const portrait = (e: Parameters<typeof svgPortrait>[0]) => artPortrait(e) ?? svgPortrait(e);

export function GameHost({
  game,
  onExit,
  onSession,
  lang = 'pt-BR',
  mascotName = 'Guará',
  age,
}: GameHostProps) {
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
  const recorder = useMemo(
    () => new SessionRecorder({ gameId: game.id, onSession: (s) => sessionCb.current?.(s), lang: getLang }),
    [game.id],
  );

  // entrada do jogador: toque, mouse ou teclado de verdade (os botões de toque geram teclas sintéticas)
  useEffect(() => {
    const pointer = (e: PointerEvent) =>
      recorder.input(e.pointerType === 'touch' || e.pointerType === 'pen' ? 'touch' : 'mouse');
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

  const box: Box = useMemo(
    () => (placed ? { ...layout.mascot, x: placed.x, y: placed.y } : layout.mascot),
    [placed, layout.mascot],
  );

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
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: '#0b1026',
        backgroundImage: SCENE,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: layout.width,
          height: layout.height,
          transform: `scale(${layout.scale})`,
          transformOrigin: '0 0',
        }}
      >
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
              age={age}
            />
          </HerBoxContext.Provider>
        </HostScaleContext.Provider>
        <Mascot box={box} hidden={placed === null} handle={mascot} />
      </div>
      <div
        style={{
          position: 'absolute',
          top: 'max(10px, env(safe-area-inset-top))',
          right: 'max(10px, env(safe-area-inset-right))',
          display: 'flex',
          gap: 8,
          zIndex: 30,
        }}
      >
        <RoundButton
          label="Pausar"
          onPress={() => {
            pressKey(game.pauseKey ?? 'KeyP', 'keydown');
            pressKey(game.pauseKey ?? 'KeyP', 'keyup');
          }}
        >
          <Pause size={20} fill="currentColor" />
        </RoundButton>
        <RoundButton label={muted ? 'Ligar o som' : 'Desligar o som'} onPress={toggleMuted}>
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </RoundButton>
        {touch && (
          <RoundButton label="Tela cheia" onPress={fullscreen}>
            <Maximize size={19} />
          </RoundButton>
        )}
        <RoundButton label="Sair do jogo" onPress={exit}>
          <LogOut size={19} />
        </RoundButton>
      </div>
      {touch && game.touch && <TouchControls layout={game.touch} size={touchButtonSize(w, h)} />}
      {needsRotate && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 40,
            background: 'rgba(11, 16, 38, 0.95)',
            color: '#eef2ff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            padding: 24,
            textAlign: 'center',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: '#ffcc00',
              animation: 'guara-tilt 1.6s ease-in-out infinite',
            }}
          >
            <Smartphone size={64} strokeWidth={1.8} />
            <RotateCw size={40} strokeWidth={2.2} />
          </div>
          <div style={{ fontSize: 22, fontFamily: "'Russo One', system-ui, sans-serif" }}>
            Gire o aparelho para jogar deitado
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              type="button"
              onClick={() => setRotateOk(true)}
              style={{
                padding: '12px 18px',
                borderRadius: 12,
                border: 'none',
                background: '#ffcc00',
                color: '#0b1026',
                fontWeight: 800,
                fontSize: 16,
                boxShadow: '0 5px 0 0 #b38f00',
              }}
            >
              Jogar assim mesmo
            </button>
            <button
              type="button"
              onClick={exit}
              style={{
                padding: '12px 18px',
                borderRadius: 12,
                border: '1px solid #2c3a78',
                background: '#1b2550',
                color: '#eef2ff',
                fontWeight: 800,
                fontSize: 16,
              }}
            >
              Voltar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
