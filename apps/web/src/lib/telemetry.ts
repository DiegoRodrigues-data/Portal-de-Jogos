// Fila de telemetria do aparelho: cada partida que termina entra na fila (localStorage)
// e é enviada em lotes — da criança identificada (token dela) ou do visitante (só a
// idade). Sem rede, fica guardada e vai na próxima vez (e ao reabrir o portal).
import type { SessionInput } from '@portal/shared';
import { api } from './api';
import { useKid } from './kid';
import { dayKey, noteSession } from './trail';

const QUEUE = 'guara:fila';
const MAX = 300;

type Item = { s: SessionInput; kidToken: string | null; guestAge: number | null };

function read(): Item[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) ?? '[]') as Item[];
  } catch {
    return [];
  }
}

function write(items: Item[]) {
  try {
    localStorage.setItem(QUEUE, JSON.stringify(items.slice(-MAX)));
  } catch {
    // armazenamento cheio: segue sem guardar
  }
}

/** Últimas partidas neste aparelho (para "jogue de novo", recordes, missão do dia e aviso de pausa). */
const HISTORY = 'guara:historico';
export type HistoryEntry = {
  gameId: string;
  at: string;
  score: number;
  /** Tempo jogado (ms) e quem jogou (id da criança ou "visitante"); faltam nas partidas antigas. */
  ms?: number;
  p?: string;
};
export function recentGames(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY) ?? '[]');
  } catch {
    return [];
  }
}

/** Tempo jogado hoje (ms) por um jogador neste aparelho. */
export function playedMsToday(player: string): number {
  const today = dayKey();
  return recentGames()
    .filter((h) => h.p === player && dayKey(new Date(h.at)) === today)
    .reduce((sum, h) => sum + (h.ms ?? 0), 0);
}

export function recordSession(s: SessionInput) {
  const { current, guestAge } = useKid.getState();
  if (!current && !guestAge) return;
  const player = current?.kid.id ?? 'visitante';
  write([...read(), { s, kidToken: current?.token ?? null, guestAge: current ? null : guestAge }]);
  try {
    const entry: HistoryEntry = {
      gameId: s.gameId,
      at: s.startedAt,
      score: s.score,
      ms: s.durationMs,
      p: player,
    };
    const h = [entry, ...recentGames()].slice(0, 100);
    localStorage.setItem(HISTORY, JSON.stringify(h));
  } catch {
    // sem histórico
  }
  noteSession(player, s);
  void flush();
}

let flushing = false;

/** Envia a fila (agrupada por quem jogou). Erros de rede deixam tudo para depois; recusas (dados inválidos) descartam. */
export async function flush() {
  if (flushing) return;
  flushing = true;
  try {
    let items = read();
    while (items.length > 0) {
      const head = items[0]!;
      const batch = items
        .filter((i) => i.kidToken === head.kidToken && i.guestAge === head.guestAge)
        .slice(0, 50);
      const ids = new Set(batch.map((b) => b.s.id));
      try {
        if (head.kidToken) {
          await api('/telemetry/sessions', {
            method: 'POST',
            body: { sessions: batch.map((b) => b.s) },
            token: head.kidToken,
          });
        } else {
          await api('/telemetry/guest', {
            method: 'POST',
            body: { ageYears: head.guestAge, sessions: batch.map((b) => b.s) },
            token: null,
          });
        }
      } catch (e) {
        const status = (e as { status?: number }).status ?? 0;
        if (status === 0 || status >= 500 || status === 429) break; // tenta depois
        if (status === 401 && head.kidToken) useKid.getState().signOut();
      }
      items = read().filter((i) => !ids.has(i.s.id));
      write(items);
    }
  } finally {
    flushing = false;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void flush());
}
