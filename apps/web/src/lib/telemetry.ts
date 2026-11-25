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

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo;

/**
 * Deixa a partida dentro dos limites que a API aceita (sessionInputSchema): uma pergunta esquecida na tela
 * por mais de 10 min (lanche, tablet dormindo) ou uma partida de mais de 4 h não podem fazer a API recusar.
 */
export function withinLimits(s: SessionInput): SessionInput {
  const metrics = Object.fromEntries(
    Object.entries(s.metrics ?? {})
      .filter(([, v]) => Number.isFinite(v))
      .slice(0, 30),
  );
  return {
    ...s,
    durationMs: clamp(s.durationMs, 0, 4 * 3600_000),
    level: clamp(s.level, 1, 999),
    metrics,
    items: (s.items ?? [])
      .slice(-200)
      .map((i) => ({
        ...i,
        ms: clamp(i.ms, 0, 600_000),
        tries: clamp(i.tries, 1, 20),
        hints: clamp(i.hints, 0, 3),
      })),
  };
}

export function recordSession(raw: SessionInput) {
  const s = withinLimits(raw);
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

async function post(head: Item, list: Item[]) {
  const sessions = list.map((b) => withinLimits(b.s)); // partidas antigas da fila também
  if (head.kidToken)
    await api('/telemetry/sessions', { method: 'POST', body: { sessions }, token: head.kidToken });
  else
    await api('/telemetry/guest', {
      method: 'POST',
      body: { ageYears: head.guestAge, sessions },
      token: null,
    });
}

/**
 * Envia um lote. Se a API recusa o lote (400: alguma partida inválida; 413: grande demais), divide ao meio e
 * tenta cada metade: só a partida recusada sozinha é descartada, as outras chegam.
 */
async function sendBatch(head: Item, list: Item[]): Promise<void> {
  try {
    await post(head, list);
  } catch (e) {
    const status = (e as { status?: number }).status ?? 0;
    if ((status !== 400 && status !== 413) || list.length === 1) throw e;
    const mid = Math.ceil(list.length / 2);
    const results = await Promise.allSettled([
      sendBatch(head, list.slice(0, mid)),
      sendBatch(head, list.slice(mid)),
    ]);
    // erro que não é de dado (rede, 5xx, 429, 401) sobe para a fila tentar depois
    const retry = results.find(
      (r) => r.status === 'rejected' && ![400, 413].includes((r.reason as { status?: number }).status ?? 0),
    );
    if (retry) throw (retry as PromiseRejectedResult).reason;
  }
}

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
        await sendBatch(head, batch);
      } catch (e) {
        const status = (e as { status?: number }).status ?? 0;
        if (status === 0 || status >= 500 || status === 429) break; // tenta depois
        // token recusado: só desconecta se for o da criança que está usando o aparelho agora
        if (status === 401 && head.kidToken && useKid.getState().current?.token === head.kidToken)
          useKid.getState().signOut();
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
