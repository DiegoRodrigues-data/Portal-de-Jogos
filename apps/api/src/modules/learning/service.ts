// Aprendizagem por objetivo: grava as respostas item a item, recalcula o domínio de cada
// objetivo (regra em @portal/shared, learn/mastery.ts) e monta os painéis de família,
// professor e gestor em linguagem simples.
import {
  bimesterOf,
  childSentence,
  GAME_BY_ID,
  gamesForAge,
  isNoise,
  listPt,
  mastery as computeMastery,
  MASTERY_WINDOW,
  MASTERY_LEVELS,
  masteryRank,
  OBJECTIVE_BY_ID,
  OBJECTIVES,
  objectiveText,
  SKILLS,
  type AssignmentDto,
  type ChildDto,
  type ChildLearningDto,
  type GroupMapDto,
  type MasteryDto,
  type MasteryLevel,
  type OrgLearningDto,
  type PilotReportDto,
  type VerdictCounts,
  type SessionInput,
  type WeekDto,
  type SkillId,
} from '@portal/shared';
import { and, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import type { Ctx } from '../../context';
import {
  assignments,
  children,
  groups,
  itemAttempts,
  mastery,
  masteryEvents,
  masteryFeedback,
  orgs,
  sessions,
} from '../../db/schema';
import { listChildren, listGroups } from '../orgs/service';

const DAY = 86_400_000;
/** Respostas guardadas por 12 meses; depois só fica o domínio resumido. */
export const ATTEMPTS_RETENTION_DAYS = 365;

const dayKey = (t: number) => new Date(t - 3 * 3600_000).toISOString().slice(0, 10);

// ------------------------------------------------------------------ chegada

/** Grava as respostas das partidas novas de uma criança e recalcula o domínio dos objetivos tocados. */
export async function recordAttempts(ctx: Ctx, childId: string, orgId: string, list: SessionInput[]) {
  const rows: (typeof itemAttempts.$inferInsert)[] = [];
  for (const s of list) {
    if (isNoise(s.items)) continue;
    const start = Date.parse(s.startedAt);
    let t = start;
    for (const it of s.items) {
      if (!OBJECTIVE_BY_ID[it.objective]) continue;
      t += Math.max(1000, it.ms);
      rows.push({
        sessionId: s.id,
        childId,
        orgId,
        gameId: s.gameId,
        objective: it.objective,
        item: it.item,
        correct: it.correct,
        tries: it.tries,
        ms: it.ms,
        hints: it.hints,
        error: it.error,
        at: new Date(t),
      });
    }
  }
  if (!rows.length) return;
  for (let i = 0; i < rows.length; i += 400) await ctx.db.insert(itemAttempts).values(rows.slice(i, i + 400));
  await updateMastery(ctx, childId, [...new Set(rows.map((r) => r.objective))]);
}

/** Recalcula o domínio de uma criança nos objetivos dados (últimas respostas de cada um). */
export async function updateMastery(ctx: Ctx, childId: string, objectives: string[]) {
  const now = ctx.clock.now();
  for (const objective of objectives) {
    const last = await ctx.db
      .select({ at: itemAttempts.at, correct: itemAttempts.correct, hints: itemAttempts.hints })
      .from(itemAttempts)
      .where(and(eq(itemAttempts.childId, childId), eq(itemAttempts.objective, objective)))
      .orderBy(desc(itemAttempts.at))
      .limit(MASTERY_WINDOW);
    const [prev] = await ctx.db
      .select()
      .from(mastery)
      .where(and(eq(mastery.childId, childId), eq(mastery.objective, objective)));
    const m = computeMastery(
      last.map((a) => ({ at: a.at.getTime(), correct: a.correct, hints: a.hints })),
      now,
      prev?.level as MasteryLevel | undefined,
    );
    const reachedAt = prev?.reachedAt ?? (m.level === 'sabe' ? new Date(m.lastAt ?? now) : null);
    const values = {
      childId,
      objective,
      level: m.level,
      attempts: m.attempts,
      accuracy: m.accuracy,
      cleanDays: m.cleanDays,
      lastAt: m.lastAt ? new Date(m.lastAt) : null,
      reachedAt,
      updatedAt: new Date(now),
    };
    await ctx.db
      .insert(mastery)
      .values(values)
      .onConflictDoUpdate({ target: [mastery.childId, mastery.objective], set: values });
    const from = (prev?.level ?? 'nao-iniciado') as MasteryLevel;
    if (from !== m.level) {
      await ctx.db
        .insert(masteryEvents)
        .values({ childId, objective, fromLevel: from, toLevel: m.level, at: new Date(m.lastAt ?? now) });
    }
  }
}

/** Apaga as respostas com mais de 12 meses (o domínio resumido fica). */
export async function pruneAttempts(ctx: Ctx) {
  await ctx.db
    .delete(itemAttempts)
    .where(lt(itemAttempts.at, new Date(ctx.clock.now() - ATTEMPTS_RETENTION_DAYS * DAY)));
}

// ------------------------------------------------------------------ criança

async function masteryOf(ctx: Ctx, childIds: string[]) {
  if (!childIds.length) return [];
  return ctx.db.select().from(mastery).where(inArray(mastery.childId, childIds));
}

const RUSTY_DAYS = 45;

function toDto(r: typeof mastery.$inferSelect, feedback: MasteryDto['feedback'], now: number): MasteryDto {
  const lastAt = r.lastAt?.getTime() ?? null;
  return {
    objective: r.objective,
    level: r.level as MasteryLevel,
    attempts: r.attempts,
    accuracy: r.accuracy,
    lastAt: r.lastAt?.toISOString() ?? null,
    reachedAt: r.reachedAt?.toISOString() ?? null,
    rusty: r.level === 'sabe' && lastAt !== null && now - lastAt > RUSTY_DAYS * DAY,
    feedback,
  };
}

/** O próximo a praticar: o que está mais perto de "já sabe"; senão, o primeiro objetivo da idade com pré-requisitos vencidos. */
function nextObjective(list: MasteryDto[], age: number): string | null {
  const open = list.filter((m) => m.level === 'quase' || m.level === 'aprendendo' || m.rusty);
  if (open.length)
    return open.sort(
      (a, b) => masteryRank(b.level) - masteryRank(a.level) || (b.accuracy ?? 0) - (a.accuracy ?? 0),
    )[0]!.objective;
  const known = new Set(list.filter((m) => m.level === 'sabe').map((m) => m.objective));
  const seen = new Set(list.map((m) => m.objective));
  const candidate = OBJECTIVES.find(
    (o) =>
      age >= o.ages[0] && age <= o.ages[1] && !seen.has(o.id) && (o.prereqs ?? []).every((p) => known.has(p)),
  );
  return candidate?.id ?? null;
}

export async function childLearning(ctx: Ctx, child: ChildDto): Promise<ChildLearningDto> {
  const now = ctx.clock.now();
  const [rows, fb, events, errs, refl] = await Promise.all([
    masteryOf(ctx, [child.id]),
    ctx.db.select().from(masteryFeedback).where(eq(masteryFeedback.childId, child.id)),
    ctx.db
      .select()
      .from(masteryEvents)
      .where(eq(masteryEvents.childId, child.id))
      .orderBy(desc(masteryEvents.at))
      .limit(40),
    ctx.db
      .select({ error: itemAttempts.error, count: sql<number>`count(*)::int` })
      .from(itemAttempts)
      .where(
        and(
          eq(itemAttempts.childId, child.id),
          sql`${itemAttempts.error} is not null`,
          gte(itemAttempts.at, new Date(now - 60 * DAY)),
        ),
      )
      .groupBy(itemAttempts.error)
      .orderBy(desc(sql`count(*)`))
      .limit(5),
    ctx.db
      .select({ r: sessions.reflection, n: sql<number>`count(*)::int` })
      .from(sessions)
      .where(and(eq(sessions.childId, child.id), sql`${sessions.reflection} is not null`))
      .groupBy(sessions.reflection),
  ]);
  const verdict = new Map(fb.map((f) => [f.objective, f.verdict as MasteryDto['feedback']]));
  const list = rows
    .map((r) => toDto(r, verdict.get(r.objective) ?? null, now))
    .sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''));
  const count = (v: number) => refl.find((x) => x.r === v)?.n ?? 0;
  // degraus há 30 dias: o nível atual desfeito pelas mudanças dos últimos 30 dias
  const allEvents = await ctx.db.select().from(masteryEvents).where(eq(masteryEvents.childId, child.id));
  const monthAgo = now - 30 * DAY;
  const zero = () =>
    ({ 'nao-iniciado': 0, aprendendo: 0, quase: 0, sabe: 0 }) as Record<MasteryLevel, number>;
  const before = zero();
  const nowCount = zero();
  for (const m of list) {
    nowCount[m.level]++;
    const evs = allEvents
      .filter((e) => e.objective === m.objective)
      .sort((a, b) => a.at.getTime() - b.at.getTime());
    const lastBefore = [...evs].reverse().find((e) => e.at.getTime() <= monthAgo);
    const firstAfter = evs.find((e) => e.at.getTime() > monthAgo);
    const level = (lastBefore?.toLevel ?? (firstAfter ? firstAfter.fromLevel : m.level)) as MasteryLevel;
    before[level]++;
  }
  return {
    mastery: list,
    timeline: events
      .filter((e) => masteryRank(e.toLevel as MasteryLevel) > masteryRank(e.fromLevel as MasteryLevel))
      .map((e) => ({ objective: e.objective, toLevel: e.toLevel as MasteryLevel, at: e.at.toISOString() })),
    errors: errs.map((e) => ({ error: e.error!, count: e.count })),
    reflections: { easy: count(1), ok: count(2), hard: count(3) },
    evolution: { before, now: nowCount },
    sentence: childSentence(child.name, list, nextObjective(list, child.age)),
    next: nextObjective(list, child.age),
  };
}

export async function setFeedback(
  ctx: Ctx,
  childId: string,
  userId: string,
  objective: string,
  verdict: 'agree' | 'lower' | 'higher' | null,
) {
  if (verdict === null) {
    await ctx.db
      .delete(masteryFeedback)
      .where(
        and(
          eq(masteryFeedback.childId, childId),
          eq(masteryFeedback.objective, objective),
          eq(masteryFeedback.userId, userId),
        ),
      );
    return;
  }
  // guarda o degrau que o painel mostrava, para o relatório do piloto comparar com a professora
  const [shown] = await ctx.db
    .select({ level: mastery.level })
    .from(mastery)
    .where(and(eq(mastery.childId, childId), eq(mastery.objective, objective)));
  const level = shown?.level ?? 'nao-iniciado';
  await ctx.db
    .insert(masteryFeedback)
    .values({ childId, objective, userId, verdict, level })
    .onConflictDoUpdate({
      target: [masteryFeedback.childId, masteryFeedback.objective, masteryFeedback.userId],
      set: { verdict, level, createdAt: new Date(ctx.clock.now()) },
    });
}

/** Resumo da semana (família): dias que brincou, conquistas, uma coisa para praticar e o tempo de tela. */
export async function childWeek(ctx: Ctx, child: ChildDto): Promise<WeekDto> {
  const now = ctx.clock.now();
  const from = now - 7 * DAY;
  const [rows, events, learning, limits, tries] = await Promise.all([
    ctx.db
      .select({
        at: sessions.startedAt,
        ms: sessions.durationMs,
        gameId: sessions.gameId,
        result: sessions.result,
      })
      .from(sessions)
      .where(and(eq(sessions.childId, child.id), gte(sessions.startedAt, new Date(from)))),
    ctx.db
      .select()
      .from(masteryEvents)
      .where(and(eq(masteryEvents.childId, child.id), gte(masteryEvents.at, new Date(from)))),
    childLearning(ctx, child),
    ctx.db
      .select({ child: children.dailyLimitMin, org: orgs.dailyLimitMin })
      .from(children)
      .innerJoin(orgs, eq(orgs.id, children.orgId))
      .where(eq(children.id, child.id)),
    ctx.db
      .select({
        retried: sql<number>`sum(case when ${itemAttempts.tries} > 1 then 1 else 0 end)::int`,
        hints: sql<number>`sum(case when ${itemAttempts.hints} > 0 then 1 else 0 end)::int`,
      })
      .from(itemAttempts)
      .where(and(eq(itemAttempts.childId, child.id), gte(itemAttempts.at, new Date(from)))),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => dayKey(now - (6 - i) * DAY));
  const perDay = days.map((d) => ({
    day: d,
    minutes: Math.round(
      rows.filter((r) => dayKey(r.at.getTime()) === d).reduce((a, r) => a + r.ms, 0) / 60_000,
    ),
  }));
  const conquests = events
    .filter(
      (e) =>
        masteryRank(e.toLevel as MasteryLevel) > masteryRank(e.fromLevel as MasteryLevel) &&
        (e.toLevel === 'sabe' || e.toLevel === 'quase'),
    )
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 3)
    .map((e) => ({ objective: e.objective, toLevel: e.toLevel as MasteryLevel, at: e.at.toISOString() }));
  const daysActive = perDay.filter(
    (d) => d.minutes > 0 || rows.some((r) => dayKey(r.at.getTime()) === d.day),
  ).length;
  const minutes = perDay.reduce((a, d) => a + d.minutes, 0);
  const practice = learning.next;
  const playTogether = gamesForAge(child.age)
    .filter((g) => g.together || (practice && g.objectives?.includes(practice)))
    .slice(0, 3)
    .map((g) => g.id);
  // minutos por área: a habilidade principal (peso 1) de cada jogo
  const bySkillMap = new Map<SkillId, number>();
  for (const r of rows) {
    const g = GAME_BY_ID[r.gameId];
    const main = g
      ? (Object.entries(g.skills).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0] as SkillId | undefined)
      : undefined;
    if (main) bySkillMap.set(main, (bySkillMap.get(main) ?? 0) + r.ms / 60_000);
  }
  const bySkill = [...bySkillMap.entries()]
    .map(([skill, m]) => ({ skill, minutes: Math.round(m) }))
    .filter((x) => x.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  // dias seguidos com jogo, contando de hoje (ou ontem) para trás
  let daysInARow = 0;
  for (let i = perDay.length - 1; i >= 0; i--) {
    const played = rows.some((r) => dayKey(r.at.getTime()) === perDay[i]!.day);
    if (played) daysInARow++;
    else if (i < perDay.length - 1 || daysInARow > 0) break;
  }
  const effort = {
    retried: tries[0]?.retried ?? 0,
    hints: tries[0]?.hints ?? 0,
    quits: rows.filter((r) => r.result === 'quit').length,
    finished: rows.filter((r) => r.result !== 'quit').length,
    daysInARow,
  };
  const parts: string[] = [];
  parts.push(
    daysActive === 0
      ? `${child.name} não brincou no portal nesta semana`
      : `${child.name} brincou em ${daysActive} ${daysActive === 1 ? 'dia' : 'dias'} nesta semana (${minutes} min)`,
  );
  if (conquests.length) parts.push(`aprendeu a ${listPt(conquests.map((c) => objectiveText(c.objective)))}`);
  return {
    from: new Date(from).toISOString(),
    to: new Date(now).toISOString(),
    daysActive,
    minutes,
    sessions: rows.length,
    perDay,
    dailyLimitMin: limits[0]?.child ?? limits[0]?.org ?? null,
    conquests,
    practice,
    playTogether,
    bySkill,
    effort,
    sentence: `${listPt(parts)}.`,
  };
}

// ------------------------------------------------------------------ turma

export async function groupMap(ctx: Ctx, groupId: string): Promise<GroupMapDto> {
  const now = ctx.clock.now();
  const kids = await listChildren(ctx, { groupId }, false);
  const ids = kids.map((k) => k.id);
  const rows = await masteryOf(ctx, ids);
  const objectives = [...new Set(rows.map((r) => r.objective))]
    .filter((o) => OBJECTIVE_BY_ID[o])
    .sort(
      (a, b) =>
        SKILLS.indexOf(OBJECTIVE_BY_ID[a]!.skill) - SKILLS.indexOf(OBJECTIVE_BY_ID[b]!.skill) ||
        OBJECTIVE_BY_ID[a]!.ages[0] - OBJECTIVE_BY_ID[b]!.ages[0],
    );
  const levels = new Map<string, Record<string, MasteryLevel>>();
  for (const r of rows) {
    const m = levels.get(r.childId) ?? {};
    m[r.objective] = r.level as MasteryLevel;
    levels.set(r.childId, m);
  }
  // grupos de reforço: 2+ crianças em "aprendendo" (ou "quase") no mesmo objetivo
  const groupsOut: GroupMapDto['groups'] = [];
  for (const o of objectives) {
    for (const level of ['aprendendo', 'quase'] as const) {
      const childIds = ids.filter((id) => levels.get(id)?.[o] === level);
      if (childIds.length >= 2) groupsOut.push({ objective: o, level, childIds });
    }
  }
  groupsOut.sort((a, b) => b.childIds.length - a.childIds.length);
  const since = new Date(now - 60 * DAY);
  const [errs, hard, asg] = ids.length
    ? await Promise.all([
        ctx.db
          .select({
            error: itemAttempts.error,
            count: sql<number>`count(*)::int`,
            children: sql<number>`count(distinct ${itemAttempts.childId})::int`,
          })
          .from(itemAttempts)
          .where(
            and(
              inArray(itemAttempts.childId, ids),
              sql`${itemAttempts.error} is not null`,
              gte(itemAttempts.at, since),
            ),
          )
          .groupBy(itemAttempts.error)
          .orderBy(desc(sql`count(*)`))
          .limit(6),
        ctx.db
          .select({
            item: itemAttempts.item,
            objective: itemAttempts.objective,
            n: sql<number>`count(*)::int`,
            wrong: sql<number>`sum(case when ${itemAttempts.correct} then 0 else 1 end)::int`,
          })
          .from(itemAttempts)
          .where(and(inArray(itemAttempts.childId, ids), gte(itemAttempts.at, since)))
          .groupBy(itemAttempts.item, itemAttempts.objective)
          .having(sql`count(*) >= 3`)
          .orderBy(desc(sql`sum(case when ${itemAttempts.correct} then 0 else 1 end)::float / count(*)`))
          .limit(8),
        listAssignments(ctx, groupId),
      ])
    : [[], [], await listAssignments(ctx, groupId)];
  const sabe = rows.filter((r) => r.level === 'sabe').length;
  const top = groupsOut[0];
  const sentence = !rows.length
    ? 'A turma ainda não jogou jogos de conteúdo: o mapa aparece depois das primeiras partidas.'
    : `${sabe} ${sabe === 1 ? 'conquista' : 'conquistas'} de "já sabe" na turma.` +
      (top
        ? ` ${top.childIds.length} crianças estão aprendendo a ${objectiveText(top.objective)}: bom tema para um grupo de reforço.`
        : '');
  return {
    objectives,
    children: kids.map((k) => ({ id: k.id, name: k.name, avatar: k.avatar, levels: levels.get(k.id) ?? {} })),
    groups: groupsOut.slice(0, 8),
    topErrors: errs.map((e) => ({ error: e.error!, count: e.count, children: e.children })),
    hardItems: hard
      .filter((h) => h.wrong > 0)
      .map((h) => ({ item: h.item, objective: h.objective, attempts: h.n, wrongRate: h.wrong / h.n })),
    assignments: asg,
    sentence,
  };
}

export async function listAssignments(ctx: Ctx, groupId: string): Promise<AssignmentDto[]> {
  const list = await ctx.db
    .select()
    .from(assignments)
    .where(eq(assignments.groupId, groupId))
    .orderBy(desc(assignments.createdAt))
    .limit(30);
  const out: AssignmentDto[] = [];
  for (const a of list) {
    const games = a.games as string[];
    const objs = a.objectives as string[];
    const gameIds = [
      ...new Set([
        ...games,
        ...objs.flatMap((o) =>
          Object.values(GAME_BY_ID)
            .filter((g) => g.objectives?.includes(o))
            .map((g) => g.id),
        ),
      ]),
    ];
    const done = gameIds.length
      ? await ctx.db
          .select({ childId: sessions.childId, n: sql<number>`count(*)::int` })
          .from(sessions)
          .innerJoin(children, eq(children.id, sessions.childId))
          .where(
            and(
              eq(children.groupId, groupId),
              inArray(sessions.gameId, gameIds),
              gte(sessions.startedAt, a.createdAt),
            ),
          )
          .groupBy(sessions.childId)
      : [];
    out.push({
      id: a.id,
      groupId: a.groupId,
      title: a.title,
      games,
      objectives: objs,
      dueAt: a.dueAt?.toISOString() ?? null,
      createdAt: a.createdAt.toISOString(),
      done: done.map((d) => ({ childId: d.childId!, sessions: d.n })),
    });
  }
  return out;
}

/** Tarefas abertas da turma de uma criança (para a missão do dia). */
export async function openAssignmentsFor(ctx: Ctx, childId: string) {
  const [c] = await ctx.db
    .select({ groupId: children.groupId })
    .from(children)
    .where(eq(children.id, childId));
  if (!c?.groupId) return [];
  const now = ctx.clock.now();
  const list = await listAssignments(ctx, c.groupId);
  return list
    .filter((a) => !a.dueAt || Date.parse(a.dueAt) >= now - DAY)
    .map((a) => ({ ...a, mine: a.done.find((d) => d.childId === childId)?.sessions ?? 0, done: [] }));
}

// ------------------------------------------------------------------ escola

export async function orgLearning(ctx: Ctx, orgId: string): Promise<OrgLearningDto> {
  const now = ctx.clock.now();
  const [gs, kids] = await Promise.all([listGroups(ctx, orgId), listChildren(ctx, { orgId }, false)]);
  const ids = kids.map((k) => k.id);
  const yearAgo = new Date(now - 365 * DAY);
  const [rows, ms, events] = ids.length
    ? await Promise.all([
        ctx.db
          .select({ childId: sessions.childId, at: sessions.startedAt, ms: sessions.durationMs })
          .from(sessions)
          .where(and(eq(sessions.orgId, orgId), gte(sessions.startedAt, yearAgo))),
        masteryOf(ctx, ids),
        ctx.db
          .select({
            childId: masteryEvents.childId,
            objective: masteryEvents.objective,
            at: masteryEvents.at,
          })
          .from(masteryEvents)
          .where(
            and(
              inArray(masteryEvents.childId, ids),
              eq(masteryEvents.toLevel, 'sabe'),
              gte(masteryEvents.at, yearAgo),
            ),
          ),
      ])
    : [[], [], []];
  const groupOf = new Map(kids.map((k) => [k.id, k.groupId]));
  const adoption = gs.map((g) => {
    const members = kids.filter((k) => k.groupId === g.id);
    const mine = rows.filter((r) => groupOf.get(r.childId!) === g.id);
    const last = mine.reduce((a, r) => Math.max(a, r.at.getTime()), 0);
    const active14 = new Set(mine.filter((r) => r.at.getTime() >= now - 14 * DAY).map((r) => r.childId)).size;
    return {
      groupId: g.id,
      name: g.name,
      children: members.length,
      active14,
      lastAt: last ? new Date(last).toISOString() : null,
      idle: members.length > 0 && (last === 0 || now - last > 14 * DAY),
    };
  });
  const bim = new Map<
    string,
    { bimester: string; groupId: string; sessions: number; minutes: number; mastered: number }
  >();
  const slot = (b: string, g: string) => {
    const k = `${b}|${g}`;
    if (!bim.has(k)) bim.set(k, { bimester: b, groupId: g, sessions: 0, minutes: 0, mastered: 0 });
    return bim.get(k)!;
  };
  for (const r of rows) {
    const g = groupOf.get(r.childId!);
    if (!g) continue;
    const s = slot(bimesterOf(r.at), g);
    s.sessions++;
    s.minutes += r.ms / 60_000;
  }
  // cada objetivo conta uma vez por criança e bimestre, mesmo que tenha saído e voltado a "já sabe"
  const counted = new Set<string>();
  for (const e of events) {
    const g = groupOf.get(e.childId);
    const b = bimesterOf(e.at);
    const key = `${e.childId}|${e.objective}|${b}`;
    if (!g || counted.has(key)) continue;
    counted.add(key);
    slot(b, g).mastered++;
  }
  const ages = kids.map((k) => k.age);
  const minAge = ages.length ? Math.min(...ages) : 4;
  const maxAge = ages.length ? Math.max(...ages) : 10;
  const inRange = OBJECTIVES.filter((o) => o.ages[1] >= minAge && o.ages[0] <= maxAge);
  const worked = new Set(ms.map((m) => m.objective));
  const masteredSet = new Set(ms.filter((m) => m.level === 'sabe').map((m) => m.objective));
  const coverage = SKILLS.map((skill) => {
    const list = inRange.filter((o) => o.skill === skill);
    return {
      skill,
      total: list.length,
      worked: list.filter((o) => worked.has(o.id)).length,
      mastered: list.filter((o) => masteredSet.has(o.id)).length,
    };
  }).filter((c) => c.total > 0);
  const week = rows.filter((r) => r.at.getTime() >= now - 7 * DAY);
  const totals = {
    children: kids.length,
    activeWeek: new Set(week.map((r) => r.childId)).size,
    sessionsWeek: week.length,
    mastered: ms.filter((m) => m.level === 'sabe').length,
  };
  const idle = adoption.filter((a) => a.idle);
  const sentence =
    `${totals.activeWeek} de ${totals.children} crianças brincaram nesta semana.` +
    (idle.length
      ? ` ${idle.length === 1 ? 'A turma' : 'As turmas'} ${listPt(idle.map((i) => i.name))} ${idle.length === 1 ? 'está' : 'estão'} sem jogar há mais de 2 semanas.`
      : '') +
    ` A escola já trabalhou ${worked.size} de ${inRange.length} objetivos de aprendizagem.`;
  return {
    totals,
    adoption,
    bimesters: [...bim.values()].sort((a, b) => a.bimester.localeCompare(b.bimester)),
    coverage,
    sentence,
  };
}

/** Planilha (CSV) da escola: uma linha por criança, com o tempo, as partidas e os degraus por área. */
export async function orgCsv(ctx: Ctx, orgId: string): Promise<string> {
  const kids = await listChildren(ctx, { orgId }, false);
  const ms = await masteryOf(
    ctx,
    kids.map((k) => k.id),
  );
  const byKid = new Map<string, typeof ms>();
  for (const m of ms) byKid.set(m.childId, [...(byKid.get(m.childId) ?? []), m]);
  const skills = SKILLS.filter((s) => OBJECTIVES.some((o) => o.skill === s));
  const esc = (v: string | number) => {
    // texto que começa com = + - @ vira fórmula na planilha: um apóstrofo na frente o mantém como texto
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    'crianca',
    'turma',
    'idade',
    'partidas',
    'ultima_partida',
    ...skills.map((s) => `${s}_ja_sabe`),
    ...skills.map((s) => `${s}_aprendendo`),
  ];
  const lines = kids.map((k) => {
    const list = byKid.get(k.id) ?? [];
    const count = (s: string, levels: string[]) =>
      list.filter((m) => OBJECTIVE_BY_ID[m.objective]?.skill === s && levels.includes(m.level)).length;
    return [
      k.name,
      k.groupName ?? '',
      k.age,
      k.sessions,
      k.lastPlayedAt?.slice(0, 10) ?? '',
      ...skills.map((s) => count(s, ['sabe'])),
      ...skills.map((s) => count(s, ['aprendendo', 'quase'])),
    ]
      .map(esc)
      .join(';');
  });
  return '﻿' + [header.join(';'), ...lines].join('\n');
}

// ------------------------------------------------------------------ rede de escolas

/** Visão de uma rede: as escolas ligadas a ela, com os mesmos números do gestor. */
export async function networkOverview(ctx: Ctx, networkId: string) {
  const schools = await ctx.db.select().from(orgs).where(eq(orgs.parentId, networkId));
  const out = [];
  for (const s of schools) {
    const o = await orgLearning(ctx, s.id);
    out.push({
      orgId: s.id,
      name: s.name,
      ...o.totals,
      idleGroups: o.adoption.filter((a) => a.idle).length,
      objectivesWorked: o.coverage.reduce((a, c) => a + c.worked, 0),
    });
  }
  return { schools: out };
}

export const groupIdsOf = async (ctx: Ctx, orgId: string) =>
  (await ctx.db.select({ id: groups.id }).from(groups).where(eq(groups.orgId, orgId))).map((g) => g.id);

/**
 * Piloto: quantas vezes quem ensina disse que o degrau do painel combina com o que vê em sala, por degrau,
 * por objetivo (do que mais discorda) e por escola. É a medida da validade do domínio calculado.
 */
export async function pilotReport(ctx: Ctx): Promise<PilotReportDto> {
  const rows = await ctx.db
    .select({
      childId: masteryFeedback.childId,
      userId: masteryFeedback.userId,
      objective: masteryFeedback.objective,
      verdict: masteryFeedback.verdict,
      level: masteryFeedback.level,
      orgId: orgs.id,
      orgName: orgs.name,
    })
    .from(masteryFeedback)
    .innerJoin(children, eq(children.id, masteryFeedback.childId))
    .innerJoin(orgs, eq(orgs.id, children.orgId));
  const empty = (): VerdictCounts => ({ agree: 0, lower: 0, higher: 0 });
  const total = empty();
  const byLevel = new Map<string | null, VerdictCounts>();
  const byObjective = new Map<string, VerdictCounts>();
  const byOrg = new Map<string, { id: string; name: string; counts: VerdictCounts }>();
  const bump = <K>(m: Map<K, VerdictCounts>, k: K, v: keyof VerdictCounts) => {
    const c = m.get(k) ?? empty();
    c[v]++;
    m.set(k, c);
  };
  for (const r of rows) {
    const v = r.verdict as keyof VerdictCounts;
    if (!(v in total)) continue;
    total[v]++;
    bump(byLevel, r.level, v);
    bump(byObjective, r.objective, v);
    const o = byOrg.get(r.orgId) ?? { id: r.orgId, name: r.orgName, counts: empty() };
    o.counts[v]++;
    byOrg.set(r.orgId, o);
  }
  const n = (c: VerdictCounts) => c.agree + c.lower + c.higher;
  const agreeRate = (c: VerdictCounts) => c.agree / Math.max(1, n(c));
  const levelOrder = [...MASTERY_LEVELS, null] as (string | null)[];
  return {
    total,
    people: new Set(rows.map((r) => r.userId)).size,
    children: new Set(rows.map((r) => r.childId)).size,
    byLevel: [...byLevel.entries()]
      .sort((a, b) => levelOrder.indexOf(a[0]) - levelOrder.indexOf(b[0]))
      .map(([level, counts]) => ({ level, counts })),
    objectives: [...byObjective.entries()]
      .filter(([, c]) => n(c) >= 3)
      .sort((a, b) => agreeRate(a[1]) - agreeRate(b[1]) || n(b[1]) - n(a[1]))
      .slice(0, 15)
      .map(([objective, counts]) => ({ objective, counts })),
    orgs: [...byOrg.values()].sort((a, b) => n(b.counts) - n(a.counts)),
  };
}
