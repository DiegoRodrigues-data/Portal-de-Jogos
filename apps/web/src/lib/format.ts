import { GAME_BY_ID } from '@portal/shared';

export const fmtMinutes = (m: number) =>
  m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
export const fmtDay = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
export const gameName = (id: string) => GAME_BY_ID[id]?.name ?? id;
export const gameIcon = (id: string) => GAME_BY_ID[id]?.icon ?? '🎮';

/** Valor da métrica principal de um jogo, formatado. */
export function fmtValue(gameId: string, v: number | null) {
  if (v === null) return '—';
  const p = GAME_BY_ID[gameId]?.primary;
  if (p === 'time') {
    const m = Math.floor(v / 60);
    const s = Math.round(v % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  if (p === 'distance') return `${Math.round(v)} m`;
  return `${Math.round(v)} pts`;
}
