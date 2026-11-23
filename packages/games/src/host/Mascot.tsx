// O Guará na tela do jogo: fica na caixa `box` (pixels do jogo), faz gestos (animações
// CSS) e muda de careta com os acontecimentos. Usa a arte final (mascot-art.ts) e, se ela
// não carregar, o desenho em SVG (que também acompanha com o olhar onde o jogo pede).
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';

import type { Expression, Gesture } from '../core/mascot';
import type { Box } from '../types';
import { artUrl, preloadArt, type Pose } from './mascot-art';
import { mascotSvg } from './mascot-svg';

export type MascotHandle = {
  gesture: (g: Gesture) => void;
  /** Careta por um tempo (s), depois volta à neutra. */
  express: (e: Expression, seconds?: number) => void;
  /** Ponto (pixels do jogo) para onde olhar. */
  look: (x: number, y: number) => void;
};

const GESTURE_FACE: Record<Gesture, Expression> = {
  laugh: 'laugh',
  giggle: 'laugh',
  joy: 'joy',
  nod: 'joy',
  shake: 'serious',
  greet: 'joy',
  surprise: 'surprise',
  wink: 'wink',
  tilt: 'neutral',
  sway: 'joy',
  dance: 'celebrate',
  yawn: 'yawn',
  celebrate: 'celebrate',
  groove: 'joy',
};

const STYLE = `
.guara { position:absolute; pointer-events:none; transform-origin: 50% 100%; filter: drop-shadow(0 8px 10px rgba(20,10,60,.35)); transition: left .35s ease, top .35s ease, opacity .25s; }
.guara-inner { width:100%; height:100%; transform-origin: 50% 100%; animation: guara-breathe 3.2s ease-in-out infinite; }
@keyframes guara-breathe { 0%,100% { transform: scale(1,1) } 50% { transform: scale(1.015,.985) } }
.guara-g-joy, .guara-g-celebrate { animation: guara-jump .9s cubic-bezier(.3,1.6,.5,1) 1 !important; }
@keyframes guara-jump { 0%,100% { transform: translateY(0) } 35% { transform: translateY(-14%) scale(.96,1.05) } 70% { transform: translateY(0) scale(1.06,.94) } }
.guara-g-celebrate { animation: guara-spin 1s ease-in-out 1 !important; }
@keyframes guara-spin { 0% { transform: rotate(0) } 40% { transform: translateY(-12%) rotate(180deg) } 100% { transform: rotate(360deg) } }
.guara-g-nod { animation: guara-nod .9s ease-in-out 1 !important; }
@keyframes guara-nod { 0%,100% { transform: translateY(0) } 25%,75% { transform: translateY(4%) scaleY(.95) } 50% { transform: translateY(-2%) } }
.guara-g-shake { animation: guara-shake .8s ease-in-out 1 !important; }
@keyframes guara-shake { 0%,100% { transform: rotate(0) } 20%,60% { transform: rotate(-8deg) } 40%,80% { transform: rotate(8deg) } }
.guara-g-laugh, .guara-g-giggle { animation: guara-laugh .9s ease-in-out 1 !important; }
@keyframes guara-laugh { 0%,100% { transform: translateY(0) } 15%,45%,75% { transform: translateY(-4%) } 30%,60%,90% { transform: translateY(0) } }
.guara-g-surprise { animation: guara-pop .7s cubic-bezier(.3,1.8,.5,1) 1 !important; }
@keyframes guara-pop { 0%,100% { transform: scale(1) } 30% { transform: scale(1.12,1.12) translateY(-4%) } }
.guara-g-tilt { animation: guara-tilt 1.1s ease-in-out 1 !important; }
@keyframes guara-tilt { 0%,100% { transform: rotate(0) } 30%,70% { transform: rotate(12deg) } }
.guara-g-wink { animation: guara-wink .8s ease-in-out 1 !important; }
@keyframes guara-wink { 0%,100% { transform: rotate(0) } 40% { transform: rotate(-6deg) scale(1.03) } }
.guara-g-sway, .guara-g-groove { animation: guara-sway 1.2s ease-in-out 1 !important; }
@keyframes guara-sway { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-9deg) translateX(-3%) } 75% { transform: rotate(9deg) translateX(3%) } }
.guara-g-dance { animation: guara-dance 1.2s ease-in-out 1 !important; }
@keyframes guara-dance { 0%,100% { transform: rotate(0) translateY(0) } 20% { transform: rotate(-12deg) translateY(-6%) } 40% { transform: rotate(0) } 60% { transform: rotate(12deg) translateY(-6%) } 80% { transform: rotate(0) } }
.guara-g-yawn { animation: guara-yawn 1.6s ease-in-out 1 !important; }
@keyframes guara-yawn { 0%,100% { transform: scale(1,1) } 50% { transform: scale(.96,1.07) } }
.guara-g-greet { animation: guara-sway 1.2s ease-in-out 1 !important; }
.guara-arm-wave { animation: guara-wave .4s ease-in-out infinite alternate; }
@keyframes guara-wave { from { transform: rotate(-18deg) } to { transform: rotate(22deg) } }
@media (prefers-reduced-motion: reduce) { .guara, .guara-inner, .guara-arm-wave { animation: none !important; transition: none !important; } }
`;

let styled = false;
function ensureStyle() {
  if (styled || typeof document === 'undefined') {
    return;
  }
  styled = true;
  const el = document.createElement('style');
  el.textContent = STYLE;
  document.head.appendChild(el);
}

export function Mascot({ box, hidden, handle }: { box: Box; hidden?: boolean; handle: Ref<MascotHandle> }) {
  ensureStyle();
  const [face, setFace] = useState<Expression>('neutral');
  const [gesture, setGesture] = useState<{ g: Gesture; n: number } | null>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [artFailed, setArtFailed] = useState(false);
  useEffect(
    () =>
      preloadArt([
        'neutral',
        'joy',
        'surprise',
        'sad',
        'laugh',
        'celebrate',
        'greet',
        'serious',
        'wink',
        'shy',
      ]),
    [],
  );
  const faceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef = useRef(box);
  boxRef.current = box;

  useEffect(
    () => () => {
      if (faceTimer.current) {
        clearTimeout(faceTimer.current);
      }
      if (gestureTimer.current) {
        clearTimeout(gestureTimer.current);
      }
    },
    [],
  );

  useImperativeHandle(handle, () => {
    const express = (e: Expression, seconds = 1.4) => {
      setFace(e);
      if (faceTimer.current) {
        clearTimeout(faceTimer.current);
      }
      faceTimer.current = setTimeout(() => setFace('neutral'), seconds * 1000);
    };
    return {
      express,
      gesture: (g) => {
        setGesture((prev) => ({ g, n: (prev?.n ?? 0) + 1 }));
        express(GESTURE_FACE[g], 1.3);
        if (gestureTimer.current) {
          clearTimeout(gestureTimer.current);
        }
        gestureTimer.current = setTimeout(() => setGesture(null), 1600);
      },
      look: (x, y) => {
        const b = boxRef.current;
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height * 0.47;
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 200);
        const nx = Math.round((dx / d) * k * 10) / 10;
        const ny = Math.round((dy / d) * k * 10) / 10;
        setLook((prev) => (prev.x === nx && prev.y === ny ? prev : { x: nx, y: ny }));
      },
    };
  }, []);

  const arm =
    gesture?.g === 'greet' ? 'wave' : gesture?.g === 'celebrate' || gesture?.g === 'dance' ? 'up' : undefined;
  const pose: Pose =
    gesture?.g === 'greet'
      ? 'greet'
      : gesture?.g === 'celebrate' || gesture?.g === 'dance'
        ? 'celebrate'
        : face;
  const url = artUrl(pose);
  const useArt = url !== null && !artFailed;
  return (
    <div
      className="guara"
      style={{ left: box.x, top: box.y, width: box.width, height: box.height, opacity: hidden ? 0 : 1 }}
      aria-hidden="true"
    >
      {useArt ? (
        <div
          key={gesture ? `${gesture.g}-${gesture.n}` : 'idle'}
          className={`guara-inner${gesture ? ` guara-g-${gesture.g}` : ''}`}
        >
          <img
            src={url}
            alt=""
            draggable={false}
            onError={() => setArtFailed(true)}
            style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'bottom' }}
          />
        </div>
      ) : (
        <div
          key={gesture ? `${gesture.g}-${gesture.n}` : 'idle'}
          className={`guara-inner${gesture ? ` guara-g-${gesture.g}` : ''}`}
          dangerouslySetInnerHTML={{ __html: mascotSvg(face, look, { arm, glow: gesture ? 1 : 0 }) }}
        />
      )}
    </div>
  );
}
