// Fila de telemetria do aparelho: cada partida que termina entra na fila (localStorage)
// e é enviada em lotes — da criança identificada (token dela) ou do visitante (só a
// idade). Sem rede, fica guardada e vai na próxima vez (e ao reabrir o portal).
import type { SessionInput } from '@portal/shared';
import { api } from './api';
import { useKid } from './kid';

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

/** Últimas partidas neste aparelho (para "jogue de novo" e recordes da criança). */
const HISTORY = 'guara:historico';
export function recentGames(): { gameId: string; at: string; score: number }[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY) ?? '[]');
  } catch {
    return [];
  }
}

export function recordSession(s: SessionInput) {
  const { current, guestAge } = useKid.getState();
  if (!current && !guestAge) return;
  write([...read(), { s, kidToken: current?.token ?? null, guestAge: current ? null : guestAge }]);
  try {
    const h = [{ gameId: s.gameId, at: s.startedAt, score: s.score }, ...recentGames()].slice(0, 30);
    localStorage.setItem(HISTORY, JSON.stringify(h));
  } catch {
    // sem histórico
  }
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
      const batch = items.filter((i) => i.kidToken === head.kidToken && i.guestAge === head.guestAge).slice(0, 50);
      const ids = new Set(batch.map((b) => b.s.id));
      try {
        if (head.kidToken) {
          await api('/telemetry/sessions', { method: 'POST', body: { sessions: batch.map((b) => b.s) }, token: head.kidToken });
        } else {
          await api('/telemetry/guest', { method: 'POST', body: { ageYears: head.guestAge, sessions: batch.map((b) => b.s) }, token: null });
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
