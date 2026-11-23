// Trilha da criança (motivação), guardada no aparelho por jogador (id da criança ou
// "visitante"): partidas que contam, dias jogados, missão do dia, maior degrau visto em
// cada objetivo, figurinhas ganhas e o último aviso de pausa. As figurinhas vêm de esforço
// e constância (partidas, dias seguidos, subir de degrau, missão cumprida), nunca de
// comparar crianças.
import type { SessionInput } from '@portal/shared';
import { STICKERS, type Sticker } from './stickers';

const pad = (n: number) => String(n).padStart(2, '0');

/** Dia local "AAAA-MM-DD". */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // armazenamento cheio ou bloqueado: segue sem guardar
  }
}

// ------------------------------------------------------------------ figurinhas

export type StickerWhy = 'primeira' | 'partidas' | 'dias' | 'degrau' | 'missao';

export const WHY_INFO: Record<StickerWhy, { icon: string; label: string }> = {
  primeira: { icon: '🌟', label: 'Primeira partida' },
  partidas: { icon: '🎮', label: 'Mais 3 partidas' },
  dias: { icon: '🔥', label: 'Dias seguidos' },
  degrau: { icon: '⬆️', label: 'Subiu de degrau' },
  missao: { icon: '🎯', label: 'Missão do dia' },
};

/** Sequências de dias seguidos que dão figurinha. */
const STREAKS = [2, 3, 5, 7, 10, 14, 21, 30];
/** Figurinhas por subir de degrau num mesmo dia (o motor sobe e desce; não vira farra). */
const STEP_STICKERS_PER_DAY = 2;
/** Uma partida conta quando terminou ou durou pelo menos 1 minuto (e não foi só abrir e sair). */
export const sessionCounts = (s: Pick<SessionInput, 'result' | 'durationMs'>) =>
  (s.result !== 'quit' && s.durationMs >= 10_000) || s.durationMs >= 60_000;

export type Progress = {
  /** Partidas que contam (todas). */
  complete: number;
  /** Jogos já jogados. */
  played: string[];
  /** Dias com partida (os mais recentes). */
  days: string[];
  /** Jogos jogados hoje (marca a missão). */
  today: { day: string; games: string[] };
  /** Maior degrau (0..3) já visto em cada objetivo; null até a primeira foto. */
  best: Record<string, number> | null;
  /** Figurinhas de degrau dadas hoje. */
  steps: { day: string; n: number };
  /** Dias com a missão cumprida. */
  missions: string[];
  stickers: { id: string; why: StickerWhy; at: string }[];
  /** Quantas figurinhas já foram mostradas ("nova figurinha!"). */
  seen: number;
  /** Último aviso de pausa: dia e minutos jogados quando apareceu. */
  pause: { day: string; atMin: number } | null;
};

const progressKey = (player: string) => `guara:trilha:${player}`;

const EMPTY: Progress = {
  complete: 0,
  played: [],
  days: [],
  today: { day: '', games: [] },
  best: null,
  steps: { day: '', n: 0 },
  missions: [],
  stickers: [],
  seen: 0,
  pause: null,
};

export function loadProgress(player: string): Progress {
  return { ...EMPTY, ...readJson<Partial<Progress>>(progressKey(player), {}) };
}

/** Avisado quando uma figurinha nova é ganha (o aviso "nova figurinha!" escuta). */
export const STICKER_EVENT = 'guara:figurinha';

function saveProgress(player: string, p: Progress, before?: number) {
  writeJson(progressKey(player), p);
  if (before !== undefined && p.stickers.length > before && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(STICKER_EVENT));
  }
}

/** Dá a próxima figurinha do álbum (se ainda houver). */
function award(p: Progress, why: StickerWhy) {
  const next = STICKERS[p.stickers.length];
  if (next) p.stickers.push({ id: next.id, why, at: new Date().toISOString() });
}

/** Dias seguidos terminando em `day` (contando ele). */
export function streakOf(days: string[], day = dayKey()): number {
  const set = new Set(days);
  const d = new Date(`${day}T12:00:00`);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Partidas que faltam para a próxima figurinha de partidas. */
export const sessionsToNext = (p: Progress) => (p.complete === 0 ? 1 : 3 - (p.complete % 3));

/** Chamado a cada partida gravada (lib/telemetry). */
export function noteSession(player: string, s: SessionInput) {
  if (!sessionCounts(s)) return;
  const p = loadProgress(player);
  const before = p.stickers.length;
  const day = dayKey(new Date(s.startedAt));
  p.complete++;
  if (!p.played.includes(s.gameId)) p.played.push(s.gameId);
  if (p.today.day !== day) p.today = { day, games: [] };
  if (!p.today.games.includes(s.gameId)) p.today.games.push(s.gameId);
  if (p.complete === 1) award(p, 'primeira');
  else if (p.complete % 3 === 0) award(p, 'partidas');
  if (!p.days.includes(day)) {
    p.days = [...p.days, day].slice(-60);
    if (STREAKS.includes(streakOf(p.days, day))) award(p, 'dias');
  }
  missionCheck(player, p);
  saveProgress(player, p, before);
}

/** Missão de hoje cumprida e ainda sem figurinha: dá a figurinha. */
function missionCheck(player: string, p: Progress): boolean {
  const day = dayKey();
  const mission = loadMission(player);
  if (mission?.day !== day || p.today.day !== day || p.missions.includes(day)) return false;
  if (mission.slots.length === 0 || !missionDone(mission, p.today.games).every(Boolean)) return false;
  p.missions = [...p.missions, day].slice(-60);
  award(p, 'missao');
  return true;
}

/** Confere a missão de hoje fora de uma partida (a página da missão, ao abrir). */
export function checkMission(player: string) {
  const p = loadProgress(player);
  const before = p.stickers.length;
  if (missionCheck(player, p)) saveProgress(player, p, before);
}

/**
 * Nova foto dos degraus (0..3) de cada objetivo. Subir acima do maior já visto, a partir
 * de "quase lá", dá figurinha (começar a aprender não é subir de degrau).
 */
export function noteRanks(player: string, ranks: Record<string, number>) {
  const p = loadProgress(player);
  if (!p.best) {
    p.best = { ...ranks };
    saveProgress(player, p);
    return;
  }
  const before = p.stickers.length;
  let up = 0;
  let changed = false;
  for (const [obj, rank] of Object.entries(ranks)) {
    const prev = p.best[obj] ?? 0;
    if (rank > prev) {
      up += Math.max(0, rank - Math.max(prev, 1));
      p.best[obj] = rank;
      changed = true;
    }
  }
  if (!changed) return;
  const day = dayKey();
  if (p.steps.day !== day) p.steps = { day, n: 0 };
  while (up-- > 0 && p.steps.n < STEP_STICKERS_PER_DAY) {
    award(p, 'degrau');
    p.steps.n++;
  }
  saveProgress(player, p, before);
}

/** Figurinhas ganhas que ainda não apareceram no "nova figurinha!". */
export function unseenStickers(player: string): { sticker: Sticker; why: StickerWhy; index: number }[] {
  const p = loadProgress(player);
  return p.stickers
    .map((s, index) => ({ sticker: STICKERS.find((x) => x.id === s.id)!, why: s.why, index }))
    .filter((s) => s.index >= p.seen && s.sticker);
}

export function markStickerSeen(player: string, index: number) {
  const p = loadProgress(player);
  if (p.seen > index) return;
  p.seen = index + 1;
  saveProgress(player, p);
}

// ------------------------------------------------------------------ pausa

/** Minutos a mais de jogo antes de o aviso de pausa voltar no mesmo dia. */
const PAUSE_AGAIN_MIN = 15;

/** Se o aviso de pausa deve aparecer agora (e, se sim, anota que apareceu). */
export function takePause(player: string, minutesToday: number, limitMin: number): boolean {
  if (minutesToday < limitMin) return false;
  const p = loadProgress(player);
  const day = dayKey();
  if (p.pause?.day === day && minutesToday < p.pause.atMin + PAUSE_AGAIN_MIN) return false;
  p.pause = { day, atMin: Math.floor(minutesToday) };
  saveProgress(player, p);
  return true;
}

// ------------------------------------------------------------------ missão do dia

export type MissionKind = 'tarefa' | 'revisao' | 'novidade' | 'escolha';

/** Uma parada da missão: um jogo, ou (escolha) algumas opções para a criança escolher. */
export type MissionSlot = { kind: MissionKind; game: string | null; options?: string[]; title?: string };
export type Mission = { day: string; slots: MissionSlot[] };

const missionKey = (player: string) => `guara:missao:${player}`;

export function loadMission(player: string): Mission | null {
  return readJson<Mission | null>(missionKey(player), null);
}

export function saveMission(player: string, m: Mission) {
  writeJson(missionKey(player), m);
}

/**
 * O que já foi feito hoje: cada jogo da missão conta quando foi jogado; a escolha conta
 * com qualquer outro jogo (fora os da missão).
 */
export function missionDone(m: Mission, todayGames: string[]): boolean[] {
  const fixed = new Set(m.slots.map((s) => s.game).filter((g): g is string => !!g));
  return m.slots.map((s) => (s.game ? todayGames.includes(s.game) : todayGames.some((g) => !fixed.has(g))));
}

/** Jogos jogados hoje por este jogador. */
export function todayGames(player: string): string[] {
  const p = loadProgress(player);
  return p.today.day === dayKey() ? p.today.games : [];
}
