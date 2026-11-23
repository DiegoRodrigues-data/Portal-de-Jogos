// A Lumi na tela do jogo: fica na caixa `box` (pixels do jogo), olha para onde o jogo
// pede, faz gestos (animações CSS) e muda de careta com os acontecimentos.
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';

import type { Expression, Gesture } from '../core/mascot';
import type { Box } from '../types';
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
.lumi { position:absolute; pointer-events:none; transform-origin: 50% 100%; filter: drop-shadow(0 8px 10px rgba(20,10,60,.35)); transition: left .35s ease, top .35s ease, opacity .25s; }
.lumi-inner { width:100%; height:100%; transform-origin: 50% 100%; animation: lumi-breathe 3.2s ease-in-out infinite; }
@keyframes lumi-breathe { 0%,100% { transform: scale(1,1) } 50% { transform: scale(1.015,.985) } }
.lumi-g-joy, .lumi-g-celebrate { animation: lumi-jump .9s cubic-bezier(.3,1.6,.5,1) 1 !important; }
@keyframes lumi-jump { 0%,100% { transform: translateY(0) } 35% { transform: translateY(-14%) scale(.96,1.05) } 70% { transform: translateY(0) scale(1.06,.94) } }
.lumi-g-celebrate { animation: lumi-spin 1s ease-in-out 1 !important; }
@keyframes lumi-spin { 0% { transform: rotate(0) } 40% { transform: translateY(-12%) rotate(180deg) } 100% { transform: rotate(360deg) } }
.lumi-g-nod { animation: lumi-nod .9s ease-in-out 1 !important; }
@keyframes lumi-nod { 0%,100% { transform: translateY(0) } 25%,75% { transform: translateY(4%) scaleY(.95) } 50% { transform: translateY(-2%) } }
.lumi-g-shake { animation: lumi-shake .8s ease-in-out 1 !important; }
@keyframes lumi-shake { 0%,100% { transform: rotate(0) } 20%,60% { transform: rotate(-8deg) } 40%,80% { transform: rotate(8deg) } }
.lumi-g-laugh, .lumi-g-giggle { animation: lumi-laugh .9s ease-in-out 1 !important; }
@keyframes lumi-laugh { 0%,100% { transform: translateY(0) } 15%,45%,75% { transform: translateY(-4%) } 30%,60%,90% { transform: translateY(0) } }
.lumi-g-surprise { animation: lumi-pop .7s cubic-bezier(.3,1.8,.5,1) 1 !important; }
@keyframes lumi-pop { 0%,100% { transform: scale(1) } 30% { transform: scale(1.12,1.12) translateY(-4%) } }
.lumi-g-tilt { animation: lumi-tilt 1.1s ease-in-out 1 !important; }
@keyframes lumi-tilt { 0%,100% { transform: rotate(0) } 30%,70% { transform: rotate(12deg) } }
.lumi-g-wink { animation: lumi-wink .8s ease-in-out 1 !important; }
@keyframes lumi-wink { 0%,100% { transform: rotate(0) } 40% { transform: rotate(-6deg) scale(1.03) } }
.lumi-g-sway, .lumi-g-groove { animation: lumi-sway 1.2s ease-in-out 1 !important; }
@keyframes lumi-sway { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-9deg) translateX(-3%) } 75% { transform: rotate(9deg) translateX(3%) } }
.lumi-g-dance { animation: lumi-dance 1.2s ease-in-out 1 !important; }
@keyframes lumi-dance { 0%,100% { transform: rotate(0) translateY(0) } 20% { transform: rotate(-12deg) translateY(-6%) } 40% { transform: rotate(0) } 60% { transform: rotate(12deg) translateY(-6%) } 80% { transform: rotate(0) } }
.lumi-g-yawn { animation: lumi-yawn 1.6s ease-in-out 1 !important; }
@keyframes lumi-yawn { 0%,100% { transform: scale(1,1) } 50% { transform: scale(.96,1.07) } }
.lumi-g-greet { animation: lumi-sway 1.2s ease-in-out 1 !important; }
.lumi-arm-wave { animation: lumi-wave .4s ease-in-out infinite alternate; }
@keyframes lumi-wave { from { transform: rotate(-18deg) } to { transform: rotate(22deg) } }
@media (prefers-reduced-motion: reduce) { .lumi, .lumi-inner, .lumi-arm-wave { animation: none !important; transition: none !important; } }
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
        const nx = Math.round(((dx / d) * k) * 10) / 10;
        const ny = Math.round(((dy / d) * k) * 10) / 10;
        setLook((prev) => (prev.x === nx && prev.y === ny ? prev : { x: nx, y: ny }));
      },
    };
  }, []);

  const arm = gesture?.g === 'greet' ? 'wave' : gesture?.g === 'celebrate' || gesture?.g === 'dance' ? 'up' : undefined;
  return (
    <div className="lumi" style={{ left: box.x, top: box.y, width: box.width, height: box.height, opacity: hidden ? 0 : 1 }} aria-hidden="true">
      <div
        key={gesture ? `${gesture.g}-${gesture.n}` : 'idle'}
        className={`lumi-inner${gesture ? ` lumi-g-${gesture.g}` : ''}`}
        dangerouslySetInnerHTML={{ __html: mascotSvg(face, look, { arm, glow: gesture ? 1 : 0.55 }) }}
      />
    </div>
  );
}
