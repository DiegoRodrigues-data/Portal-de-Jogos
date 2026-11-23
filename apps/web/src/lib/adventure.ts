// Dados da trilha da criança: o que vem do servidor (degraus e limite diário da criança
// identificada, tarefas da turma), os degraus estimados no aparelho para o visitante e a
// escolha dos jogos da missão do dia.
import { dueByGame, levelsByGame, setLearnPlayer } from '@portal/games/learn-store';
import {
  GAME_BY_ID,
  gamesForAge,
  masteryRank,
  MASTERY_LEVELS,
  OBJECTIVES,
  PLAYABLE_GAMES,
  type AssignmentDto,
  type GameMeta,
  type MasteryLevel,
  type Objective,
} from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { useKid } from './kid';
import { recentGames } from './telemetry';
import { dayKey, loadProgress, type MissionSlot } from './trail';

/** Limite diário padrão (minutos) quando a escola ou a família não definiu. */
export const DEFAULT_DAILY_LIMIT_MIN = 30;

export type KidLearning = {
  dailyLimitMin: number | null;
  mastery: { objective: string; level: MasteryLevel }[];
};
export type KidAssignment = AssignmentDto & { mine: number };

/** Quem joga: id da criança ou "visitante" (a mesma chave dos níveis dos jogos de conteúdo). */
export function usePlayer() {
  const current = useKid((s) => s.current);
  const guestAge = useKid((s) => s.guestAge);
  const age = current?.kid.age ?? guestAge;
  return { key: current?.kid.id ?? 'visitante', age, current };
}

/** Degraus e limite diário da criança identificada (GET /kids/me/learning, token dela). */
export function useKidLearning() {
  const current = useKid((s) => s.current);
  return useQuery({
    queryKey: ['kid-learning', current?.kid.id],
    queryFn: () => api<KidLearning>('/kids/me/learning', { token: current!.token }),
    enabled: !!current,
    staleTime: 60_000,
    retry: false,
  });
}

/** Tarefas abertas da turma (GET /kids/me/assignments, token da criança). */
export function useKidAssignments() {
  const current = useKid((s) => s.current);
  return useQuery({
    queryKey: ['kid-assignments', current?.kid.id],
    queryFn: () => api<KidAssignment[]>('/kids/me/assignments', { token: current!.token }),
    enabled: !!current,
    staleTime: 60_000,
    retry: false,
  });
}

const PLAYABLE = new Set(PLAYABLE_GAMES.map((g) => g.id));
const inAge = (g: GameMeta, age: number) => age >= g.ages[0] && age <= g.ages[1];

/** Jogos que treinam um objetivo e dá para jogar agora (os da idade primeiro). */
export function gamesForObjective(objective: string, age: number): GameMeta[] {
  return PLAYABLE_GAMES.filter((g) => g.objectives?.includes(objective)).sort(
    (a, b) => Number(inAge(b, age)) - Number(inAge(a, age)),
  );
}

/** Objetivos da idade que algum jogo disponível treina. */
export function objectivesForAge(age: number): Objective[] {
  return OBJECTIVES.filter(
    (o) => age >= o.ages[0] && age <= o.ages[1] && gamesForObjective(o.id, age).length > 0,
  );
}

/** Níveis dos jogos de conteúdo guardados no aparelho para este jogador. */
function localMemory(player: string, age: number): Record<string, number> {
  setLearnPlayer(player, age);
  return levelsByGame();
}

/**
 * Degrau estimado pelo nível alcançado nos jogos que treinam o objetivo (visitante, ou
 * enquanto o servidor não responde): jogou = aprendendo; nível 2 = quase lá; nível 3+ = já sabe.
 */
function estimate(objective: string, levels: Record<string, number>): MasteryLevel {
  let best = 0;
  for (const g of PLAYABLE_GAMES) {
    if (g.objectives?.includes(objective) && levels[g.id] !== undefined) {
      best = Math.max(best, Math.min(3, levels[g.id]!));
    }
  }
  return MASTERY_LEVELS[best]!;
}

/** Degrau de cada objetivo: do servidor quando houver (criança identificada), senão estimado no aparelho. */
export function objectiveLevels(
  player: string,
  age: number,
  server: KidLearning['mastery'] | undefined,
): Record<string, MasteryLevel> {
  const levels = localMemory(player, age);
  const fromServer = server ? new Map(server.map((m) => [m.objective, m.level])) : null;
  return Object.fromEntries(
    objectivesForAge(age).map((o) => [
      o.id,
      fromServer ? (fromServer.get(o.id) ?? 'nao-iniciado') : estimate(o.id, levels),
    ]),
  );
}

/** O mesmo, em números (0..3), para "subiu de degrau". Usa o maior entre servidor e aparelho. */
export function objectiveRanks(
  player: string,
  age: number,
  server: KidLearning['mastery'] | undefined,
): Record<string, number> {
  const local = objectiveLevels(player, age, undefined);
  const remote = server ? objectiveLevels(player, age, server) : {};
  return Object.fromEntries(
    Object.keys(local).map((id) => [
      id,
      Math.max(masteryRank(local[id]!), masteryRank(remote[id] ?? 'nao-iniciado')),
    ]),
  );
}

// ------------------------------------------------------------------ missão do dia

/** Sorteio estável por jogador e dia (a missão não muda ao recarregar). */
function seeded(seedText: string) {
  let seed = 0;
  for (const ch of seedText) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Três jogos para hoje: as tarefas da turma ainda não feitas vêm primeiro; depois uma
 * revisão (jogo de conteúdo com revisões vencidas, ou o jogo de conteúdo jogado há mais
 * tempo), uma novidade (jogo da idade ainda não jogado) e uma escolha (três opções).
 */
export function buildMission(player: string, age: number, assignments: KidAssignment[]): MissionSlot[] {
  const rand = seeded(`${player}:${dayKey()}`);
  const forAge = gamesForAge(age);
  const slots: MissionSlot[] = [];
  const used = new Set<string>();
  const add = (slot: MissionSlot) => {
    slots.push(slot);
    if (slot.game) used.add(slot.game);
  };

  // tarefas da turma (as que vencem antes primeiro)
  const pending = assignments
    .filter((a) => a.mine === 0)
    .sort((a, b) => (a.dueAt ?? '9').localeCompare(b.dueAt ?? '9'));
  for (const a of pending) {
    for (const g of a.games) {
      if (slots.length < 3 && PLAYABLE.has(g) && !used.has(g))
        add({ kind: 'tarefa', game: g, title: a.title });
    }
  }

  // o que já jogou: progresso, histórico do aparelho e memória dos jogos de conteúdo
  const levels = localMemory(player, age);
  const history = recentGames().filter((h) => !h.p || h.p === player);
  const played = new Set([
    ...loadProgress(player).played,
    ...history.map((h) => h.gameId),
    ...Object.keys(levels),
  ]);

  // revisão
  if (slots.length < 3) {
    const due = Object.entries(dueByGame())
      .filter(([id, n]) => n > 0 && PLAYABLE.has(id) && !used.has(id))
      .sort((a, b) => b[1] - a[1]);
    let review = due[0]?.[0];
    if (!review) {
      // o jogo de conteúdo jogado há mais tempo (ou, sem nenhum, o jogo jogado há mais tempo)
      const lastPlay = new Map<string, string>();
      for (const h of history) if (!lastPlay.has(h.gameId)) lastPlay.set(h.gameId, h.at);
      const candidates = [...played].filter(
        (id) => PLAYABLE.has(id) && !used.has(id) && forAge.some((g) => g.id === id),
      );
      const byAge = (id: string) => lastPlay.get(id) ?? '';
      const learn = candidates.filter((id) => GAME_BY_ID[id]?.kind === 'aprendizagem');
      review = (learn.length ? learn : candidates).sort((a, b) => byAge(a).localeCompare(byAge(b)))[0];
    }
    if (review) add({ kind: 'revisao', game: review });
  }

  // novidade (prefere os jogos de conteúdo e os educativos)
  const fresh = shuffle(
    forAge.filter((g) => !played.has(g.id)),
    rand,
  ).sort((a, b) => Number(b.kind !== 'casual') - Number(a.kind !== 'casual'));
  for (const g of fresh) {
    if (slots.length >= 2) break;
    if (!used.has(g.id)) add({ kind: 'novidade', game: g.id });
  }
  // sem novidade nem revisão suficientes: completa com qualquer jogo da idade
  for (const g of shuffle(forAge, rand)) {
    if (slots.length >= 2) break;
    if (!used.has(g.id)) add({ kind: 'novidade', game: g.id });
  }

  // escolha: o preferido (mais jogado) e outros da idade
  if (slots.length < 3) {
    const counts = new Map<string, number>();
    for (const h of history) counts.set(h.gameId, (counts.get(h.gameId) ?? 0) + 1);
    const favorite = [...counts.entries()]
      .filter(([id]) => PLAYABLE.has(id) && !used.has(id) && forAge.some((g) => g.id === id))
      .sort((a, b) => b[1] - a[1])[0]?.[0];
    const options = [
      ...(favorite ? [favorite] : []),
      ...shuffle(forAge, rand)
        .map((g) => g.id)
        .filter((id) => id !== favorite && !used.has(id)),
    ].slice(0, 3);
    if (options.length > 0) add({ kind: 'escolha', game: null, options });
  }
  return slots.slice(0, 3);
}
