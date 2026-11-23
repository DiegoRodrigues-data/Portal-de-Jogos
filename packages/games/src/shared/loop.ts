// Laço de quadros e teclado comuns aos minijogos.
import { MutableRefObject, useEffect, useRef } from 'react';

import { toggleMuted } from './audio/player';

/** Chama `frame(dt)` (segundos) a cada quadro: um só laço, cancelado ao desmontar. */
export function useFrameLoop(frame: (dt: number) => void) {
  const latest = useRef(frame);
  latest.current = frame;
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      latest.current(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/**
 * Teclado do jogo. As teclas de `held` (código → campo de `input`) ficam ligadas
 * enquanto seguradas; as outras vão para `onPress`, sem repetição. Perder o foco
 * (clicou noutro app) solta tudo e chama `onBlur`, que costuma pausar. M liga e
 * desliga o som em todos os jogos.
 */
export function useGameKeys<I extends Record<string, boolean>>(
  held: Record<string, keyof I>,
  input: MutableRefObject<I>,
  onPress: (code: string) => void,
  onBlur: () => void,
  /** Verdadeiro enquanto M é letra e não som (quem digita, como na Forca). */
  typing?: () => boolean,
) {
  const handlers = useRef({ onPress, onBlur, typing });
  handlers.current = { onPress, onBlur, typing };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Na captura e sem seguir adiante: com o foco nela (depois do clique direito que abre
      // o menu) ou num botão do painel, o Pressable engoliria Enter e Espaço.
      e.stopPropagation();
      if (e.code === 'KeyM' && !handlers.current.typing?.()) {
        if (!e.repeat) {
          toggleMuted();
        }
        return;
      }
      const key = held[e.code];
      if (key) {
        input.current[key] = true as I[keyof I];
        e.preventDefault();
      }
      if (!e.repeat) {
        handlers.current.onPress(e.code);
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = held[e.code];
      if (key) {
        input.current[key] = false as I[keyof I];
      }
    };
    const blur = () => {
      for (const key of Object.values(held)) {
        input.current[key] = false as I[keyof I];
      }
      handlers.current.onBlur();
    };
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', blur);
    };
  }, [held, input]);
}

/** Recorde local de um jogo (localStorage da origem fixa do app); 0 sem registro. */
export function loadBest(key: string): number {
  try {
    return Number(window.localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(key: string, score: number) {
  try {
    window.localStorage.setItem(key, String(score));
  } catch {
    // segue sem guardar o recorde
  }
}

/** Melhor resultado e os últimos (mais recente primeiro), para jogos de tempo ou distância. */
export type Results = { best: number | null; recent: number[] };

const RECENT = 5;

export function loadResults(key: string): Results {
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? 'null') as Results | null;
    if (raw && Array.isArray(raw.recent)) {
      return { best: typeof raw.best === 'number' ? raw.best : null, recent: raw.recent.slice(0, RECENT) };
    }
  } catch {
    // sem registro legível
  }
  return { best: null, recent: [] };
}

/**
 * Registra um resultado (guarda os 5 últimos) e diz se é recorde. `lowerIsBetter`
 * para tempos. A chave pode levar o nível ou o tamanho (ex.: "labirinto:11x15").
 */
export function recordResult(
  key: string,
  value: number,
  lowerIsBetter: boolean,
): { results: Results; record: boolean } {
  const prev = loadResults(key);
  const record = prev.best === null || (lowerIsBetter ? value < prev.best : value > prev.best);
  const results = { best: record ? value : prev.best, recent: [value, ...prev.recent].slice(0, RECENT) };
  try {
    window.localStorage.setItem(key, JSON.stringify(results));
  } catch {
    // segue sem guardar
  }
  return { results, record };
}
