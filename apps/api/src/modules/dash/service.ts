// Painéis: relatório da criança, da turma e da escola. Carrega as partidas do período,
// recalcula o desempenho com a distribuição real atual (percentis por faixa etária) e
// monta o perfil de habilidades com as funções puras de @portal/shared (telemetry.ts).
import {
  AGE_BANDS,
  ageBand,
  gamesForSkill,
  needs,
  sessionPerformance,
  SKILLS,
  skillProfile,
  strengths,
  unexplored,
  type ChildDto,
  type ChildReportDto,
  type GroupReportDto,
  type OrgOverviewDto,
  type ScoredSession,
  type SessionDto,
  type SkillId,
  type SkillScore,
} from '@portal/shared';
import { and, desc, gte, inArray } from 'drizzle-orm';
import type { Ctx } from '../../context';
import { sessions } from '../../db/schema';
import { getGroup, getOrg, listChildren, listGroups } from '../orgs/service';
import type { AuthUser } from '../../lib/auth';
import { decilesFor, getDeciles } from '../telemetry/service';

const DAY = 86_400_000;
/** Período usado para o perfil (as partidas antigas já pesam pouco). */
export const PROFILE_DAYS = 120;

type Row = typeof sessions.$inferSelect;

async function loadSessions(ctx: Ctx, childIds: string[], since: number): Promise<Row[]> {
  if (childIds.length === 0) return [];
  const out: Row[] = [];
  // em blocos, para turmas grandes não estourarem o limite de parâmetros
  for (let i = 0; i < childIds.length; i += 500) {
    out.push(
      ...(await ctx.db
        .select()
        .from(sessions)
        .where(
          and(
            inArray(sessions.childId, childIds.slice(i, i + 500)),
            gte(sessions.startedAt, new Date(since)),
          ),
        )
        .orderBy(desc(sessions.startedAt))),
    );
  }
  return out;
}

async function scorer(ctx: Ctx) {
  const deciles = await getDeciles(ctx);
  return (r: Row): ScoredSession => {
    const years = Math.floor(r.ageMonths / 12);
    const performance = sessionPerformance(
      {
        gameId: r.gameId,
        result: r.result as 'win',
        durationMs: r.durationMs,
        score: r.score,
        value: r.value,
        events: r.events as never,
      },
      years,
      decilesFor(deciles, r.gameId, ageBand(years), r),
    );
    // partida tocando ao acaso não entra na nota
    return {
      gameId: r.gameId,
      startedAt: r.startedAt.getTime(),
      performance: r.noise || r.mode === 'dois-jogadores' ? null : performance,
      durationMs: r.durationMs,
    };
  };
}

const byChild = (rows: Row[]) => {
  const m = new Map<string, Row[]>();
  for (const r of rows) {
    const list = m.get(r.childId!) ?? [];
    list.push(r);
    m.set(r.childId!, list);
  }
  return m;
};

const dayKey = (t: number) => new Date(t - 3 * 3600_000).toISOString().slice(0, 10); // dia em Brasília

function emptyDays(days: number, now: number) {
  return Array.from({ length: days }, (_, i) => dayKey(now - (days - 1 - i) * DAY));
}

/** Média das notas (ignora quem não tem dados) por habilidade. */
function average(profiles: SkillScore[][]): Partial<Record<SkillId, number>> {
  const out: Partial<Record<SkillId, number>> = {};
  for (const skill of SKILLS) {
    const vals = profiles
      .map((p) => p.find((s) => s.skill === skill))
      .filter((s) => s && s.score !== null && s.sessions >= 2);
    if (vals.length > 0) out[skill] = Math.round(vals.reduce((a, s) => a + s!.score!, 0) / vals.length);
  }
  return out;
}

const toSessionDto = (r: Row, perf: number | null): SessionDto => ({
  id: r.id,
  gameId: r.gameId,
  startedAt: r.startedAt.toISOString(),
  durationMs: r.durationMs,
  result: r.result as SessionDto['result'],
  score: r.score,
  value: r.value,
  level: r.level,
  performance: perf,
});

// ------------------------------------------------------------------ criança

/** Colegas com partidas necessários para mostrar a média da faixa etária. */
const MIN_PEERS = 5;

export async function childReport(ctx: Ctx, child: ChildDto, days = 30): Promise<ChildReportDto> {
  const now = ctx.clock.now();
  const rows = await loadSessions(ctx, [child.id], now - PROFILE_DAYS * DAY);
  const score = await scorer(ctx);
  const scored = rows.map(score);
  const profile = skillProfile(scored, now);

  // colegas da mesma faixa etária na mesma escola
  const band = ageBand(child.age);
  const peers = (await listChildren(ctx, { orgId: child.orgId }, false)).filter(
    (c) => c.id !== child.id && ageBand(c.age) === band,
  );
  const peerRows = byChild(
    await loadSessions(
      ctx,
      peers.map((p) => p.id),
      now - PROFILE_DAYS * DAY,
    ),
  );
  const peerProfiles = [...peerRows.values()].map((list) => skillProfile(list.map(score), now));

  const weak = [...needs(profile).map((s) => s.skill), ...unexplored(profile)].slice(0, 4);
  const since = now - days * DAY;
  const recentRows = rows.filter((r) => r.startedAt.getTime() >= since);
  const activity = emptyDays(days, now).map((day) => {
    const list = recentRows.filter((r) => dayKey(r.startedAt.getTime()) === day);
    return {
      day,
      sessions: list.length,
      minutes: Math.round(list.reduce((a, r) => a + r.durationMs, 0) / 60_000),
    };
  });

  const games = new Map<string, { sessions: number; best: number | null; perf: number[]; lastAt: number }>();
  rows.forEach((r, i) => {
    const g = games.get(r.gameId) ?? { sessions: 0, best: null, perf: [], lastAt: 0 };
    g.sessions++;
    g.lastAt = Math.max(g.lastAt, r.startedAt.getTime());
    if (r.value !== null) g.best = g.best === null ? r.value : Math.max(g.best, r.value);
    const p = scored[i]!.performance;
    if (p !== null) g.perf.push(p);
    games.set(r.gameId, g);
  });

  return {
    child,
    profile,
    strengths: strengths(profile).map((s) => s.skill),
    needs: needs(profile).map((s) => s.skill),
    unexplored: unexplored(profile),
    // a média dos colegas só aparece com 5 ou mais: com poucos, ela mostraria o perfil de uma criança específica
    peers: peerProfiles.length >= MIN_PEERS ? average(peerProfiles) : {},
    recommendations: weak
      .map((skill) => ({ skill, games: gamesForSkill(skill, child.age).map((g) => g.id) }))
      .filter((r) => r.games.length > 0)
      .slice(0, 3),
    activity,
    games: [...games.entries()]
      .map(([gameId, g]) => ({
        gameId,
        sessions: g.sessions,
        best: g.best,
        avgPerformance: g.perf.length
          ? Math.round((100 * g.perf.reduce((a, b) => a + b, 0)) / g.perf.length)
          : null,
        lastAt: new Date(g.lastAt).toISOString(),
      }))
      .sort((a, b) => b.sessions - a.sessions),
    recent: rows.slice(0, 20).map((r, i) => toSessionDto(r, scored[i]!.performance)),
    totals: {
      sessions: recentRows.length,
      minutes: Math.round(recentRows.reduce((a, r) => a + r.durationMs, 0) / 60_000),
      days: new Set(recentRows.map((r) => dayKey(r.startedAt.getTime()))).size,
    },
  };
}

// ------------------------------------------------------------------ turma

export async function groupReport(ctx: Ctx, groupId: string, days = 30): Promise<GroupReportDto> {
  const now = ctx.clock.now();
  const g = await getGroup(ctx, groupId);
  const kids = await listChildren(ctx, { groupId }, false); // sem os códigos de responsável (só a gestão vê)
  const score = await scorer(ctx);
  const rows = byChild(
    await loadSessions(
      ctx,
      kids.map((k) => k.id),
      now - PROFILE_DAYS * DAY,
    ),
  );
  const since = now - days * DAY;
  const list = kids.map((child) => {
    const mine = rows.get(child.id) ?? [];
    const profile = skillProfile(mine.map(score), now);
    return {
      child,
      profile,
      strengths: strengths(profile).map((s) => s.skill),
      needs: needs(profile).map((s) => s.skill),
      minutes: Math.round(
        mine.filter((r) => r.startedAt.getTime() >= since).reduce((a, r) => a + r.durationMs, 0) / 60_000,
      ),
    };
  });
  const groups = await listGroups(ctx, g.orgId);
  return {
    group: groups.find((x) => x.id === groupId)!,
    averages: average(list.map((l) => l.profile)),
    children: list,
  };
}

// ------------------------------------------------------------------ escola

export async function orgOverview(ctx: Ctx, u: AuthUser, orgId: string, days = 30): Promise<OrgOverviewDto> {
  const now = ctx.clock.now();
  const org = await getOrg(ctx, u, orgId);
  const kids = await listChildren(ctx, { orgId }, false);
  const groups = await listGroups(ctx, orgId);
  const score = await scorer(ctx);
  const all = await loadSessions(
    ctx,
    kids.map((k) => k.id),
    now - PROFILE_DAYS * DAY,
  );
  const rows = byChild(all);
  const profiles = new Map(kids.map((k) => [k.id, skillProfile((rows.get(k.id) ?? []).map(score), now)]));
  const since = now - days * DAY;
  const recent = all.filter((r) => r.startedAt.getTime() >= since);
  const active = new Set(recent.map((r) => r.childId));
  const minutes = Math.round(recent.reduce((a, r) => a + r.durationMs, 0) / 60_000);

  const flagged = (pred: (s: SkillScore) => boolean, sort: 1 | -1) =>
    kids
      .map((k) => ({
        childId: k.id,
        name: k.name,
        groupName: k.groupName,
        age: k.age,
        skills: profiles
          .get(k.id)!
          .filter((s) => s.score !== null && s.sessions >= 3 && pred(s))
          .sort((a, b) => sort * (a.score! - b.score!))
          .map((s) => ({ skill: s.skill, score: s.score! })),
      }))
      .filter((k) => k.skills.length > 0)
      .sort((a, b) => sort * (a.skills[0]!.score - b.skills[0]!.score))
      .slice(0, 12);

  const topGames = new Map<string, { sessions: number; minutes: number; children: Set<string> }>();
  for (const r of recent) {
    const g = topGames.get(r.gameId) ?? { sessions: 0, minutes: 0, children: new Set<string>() };
    g.sessions++;
    g.minutes += r.durationMs / 60_000;
    g.children.add(r.childId!);
    topGames.set(r.gameId, g);
  }

  return {
    org,
    days,
    kpis: {
      children: kids.length,
      activeChildren: active.size,
      sessions: recent.length,
      minutes,
      avgMinutesPerChild: active.size ? Math.round(minutes / active.size) : 0,
    },
    averages: average([...profiles.values()]),
    heatmap: groups.map((g) => {
      const ids = kids.filter((k) => k.groupId === g.id).map((k) => k.id);
      return {
        groupId: g.id,
        groupName: g.name,
        children: ids.length,
        scores: average(ids.map((id) => profiles.get(id)!)),
      };
    }),
    byAge: AGE_BANDS.map((b) => {
      const ids = kids.filter((k) => ageBand(k.age) === b.id).map((k) => k.id);
      return { band: b.id, children: ids.length, scores: average(ids.map((id) => profiles.get(id)!)) };
    }),
    attention: flagged((s) => s.score! < 35, 1),
    highlights: flagged((s) => s.score! >= 80, -1),
    activity: emptyDays(days, now).map((day) => {
      const list = recent.filter((r) => dayKey(r.startedAt.getTime()) === day);
      return {
        day,
        sessions: list.length,
        minutes: Math.round(list.reduce((a, r) => a + r.durationMs, 0) / 60_000),
        children: new Set(list.map((r) => r.childId)).size,
      };
    }),
    topGames: [...topGames.entries()]
      .map(([gameId, g]) => ({
        gameId,
        sessions: g.sessions,
        minutes: Math.round(g.minutes),
        children: g.children.size,
      }))
      .sort((a, b) => b.sessions - a.sessions),
  };
}
