// Rotas da aprendizagem: domínio e resumo da semana (criança), mapa da turma, tarefas,
// anotações, "isso combina?" do professor, visão da escola, planilha e rede de escolas.
import { AppError, GAME_BY_ID, OBJECTIVE_BY_ID } from '@portal/shared';
import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../../context';
import { assignments, children, learnMemory, mastery, notes, orgs, users } from '../../db/schema';
import { requireAdmin, requireAuth, requireKid } from '../../lib/auth';
import { parse } from '../../lib/validate';
import { kidFromToken } from '../kids/service';
import { assertManage, assertViewChild, assertViewOrg, orgRole } from '../access';
import { audit, getGroup, listChildren } from '../orgs/service';
import * as svc from './service';

const feedbackSchema = z.object({ verdict: z.enum(['agree', 'lower', 'higher']).nullable() });
const noteSchema = z.object({ text: z.string().trim().min(1).max(2000) });
const limitSchema = z.object({ dailyLimitMin: z.number().int().min(10).max(240).nullable() });
const assignmentSchema = z.object({
  title: z.string().trim().min(2).max(120),
  games: z.array(z.string().max(40)).max(10).default([]),
  objectives: z.array(z.string().max(60)).max(10).default([]),
  dueAt: z.string().datetime().nullable().default(null),
});
const prefsSchema = z.object({ weeklyEmail: z.boolean() });
const memorySchema = z.object({
  data: z.record(z.string(), z.unknown()),
  updatedAt: z.number().int().positive(),
});
const networkSchema = z.object({ name: z.string().trim().min(2).max(120) });
const linkSchema = z.object({ parentId: z.string().uuid().nullable() });

/** Só quem trabalha na escola (gestor ou educador) da criança. */
async function assertStaffOfChild(ctx: Ctx, u: Parameters<typeof orgRole>[1], childId: string) {
  const { child } = await assertViewChild(ctx, u, childId);
  const r = await orgRole(ctx, u, child.orgId);
  if (r !== 'gestor' && r !== 'educador')
    throw new AppError('FORBIDDEN', 'Só a equipe da escola pode fazer isso.');
  return child;
}

export function learningRoutes(app: FastifyInstance, ctx: Ctx) {
  const childDto = async (u: Parameters<typeof orgRole>[1], id: string) => {
    const { child, manage } = await assertViewChild(ctx, u, id);
    const [dto] = await listChildren(ctx, { ids: [child.id] }, manage);
    return dto!;
  };

  // ---------------------------------------------------------------- criança
  app.get('/dash/children/:id/learning', async (req) =>
    svc.childLearning(ctx, await childDto(requireAuth(req), (req.params as { id: string }).id)),
  );
  app.get('/dash/children/:id/week', async (req) =>
    svc.childWeek(ctx, await childDto(requireAuth(req), (req.params as { id: string }).id)),
  );

  app.put('/dash/children/:id/mastery/:objective', async (req) => {
    const u = requireAuth(req);
    const { id, objective } = req.params as { id: string; objective: string };
    if (!OBJECTIVE_BY_ID[objective]) throw new AppError('NOT_FOUND', 'Objetivo não encontrado.');
    await assertStaffOfChild(ctx, u, id);
    await svc.setFeedback(ctx, id, u.id, objective, parse(feedbackSchema, req.body).verdict);
    return { ok: true };
  });

  app.get('/children/:id/notes', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertStaffOfChild(ctx, u, id);
    const list = await ctx.db.select().from(notes).where(eq(notes.childId, id));
    return list
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((n) => ({
        id: n.id,
        text: n.text,
        authorName: n.authorName,
        mine: n.userId === u.id,
        createdAt: n.createdAt.toISOString(),
      }));
  });
  app.post('/children/:id/notes', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertStaffOfChild(ctx, u, id);
    const [me] = await ctx.db.select({ name: users.name }).from(users).where(eq(users.id, u.id));
    const [n] = await ctx.db
      .insert(notes)
      .values({
        childId: id,
        userId: u.id,
        authorName: me?.name ?? 'Equipe',
        text: parse(noteSchema, req.body).text,
        createdAt: new Date(ctx.clock.now()),
      })
      .returning();
    return { id: n!.id };
  });
  app.delete('/notes/:id', async (req) => {
    const u = requireAuth(req);
    const [n] = await ctx.db
      .select()
      .from(notes)
      .where(eq(notes.id, (req.params as { id: string }).id));
    if (!n) throw new AppError('NOT_FOUND', 'Anotação não encontrada.');
    const child = await assertStaffOfChild(ctx, u, n.childId);
    if (n.userId !== u.id && (await orgRole(ctx, u, child.orgId)) !== 'gestor')
      throw new AppError('FORBIDDEN', 'Só quem escreveu (ou a gestão) apaga.');
    await ctx.db.delete(notes).where(eq(notes.id, n.id));
    return { ok: true };
  });

  // Limite diário de jogo (aviso de pausa): gestão da escola/família ou responsável vinculado.
  app.put('/children/:id/limit', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    const { child, manage } = await assertViewChild(ctx, u, id);
    const r = await orgRole(ctx, u, child.orgId);
    if (!manage && r === 'educador')
      throw new AppError('FORBIDDEN', 'Só a gestão ou a família ajustam o limite.');
    await ctx.db
      .update(children)
      .set({ dailyLimitMin: parse(limitSchema, req.body).dailyLimitMin })
      .where(eq(children.id, id));
    return { ok: true };
  });
  app.put('/orgs/:id/limit', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    await ctx.db
      .update(orgs)
      .set({ dailyLimitMin: parse(limitSchema, req.body).dailyLimitMin })
      .where(eq(orgs.id, id));
    return { ok: true };
  });

  // ---------------------------------------------------------------- turma
  app.get('/dash/groups/:id/map', async (req) => {
    const u = requireAuth(req);
    const g = await getGroup(ctx, (req.params as { id: string }).id);
    await assertViewOrg(ctx, u, g.orgId);
    return svc.groupMap(ctx, g.id);
  });
  app.post('/groups/:id/assignments', async (req) => {
    const u = requireAuth(req);
    const g = await getGroup(ctx, (req.params as { id: string }).id);
    await assertViewOrg(ctx, u, g.orgId);
    const b = parse(assignmentSchema, req.body);
    if (!b.games.length && !b.objectives.length)
      throw new AppError('VALIDATION_ERROR', 'Escolha pelo menos um jogo ou objetivo.');
    if (b.games.some((x) => !GAME_BY_ID[x]) || b.objectives.some((x) => !OBJECTIVE_BY_ID[x]))
      throw new AppError('VALIDATION_ERROR', 'Jogo ou objetivo desconhecido.');
    const [a] = await ctx.db
      .insert(assignments)
      .values({
        orgId: g.orgId,
        groupId: g.id,
        title: b.title,
        games: b.games,
        objectives: b.objectives,
        dueAt: b.dueAt ? new Date(b.dueAt) : null,
        createdBy: u.id,
        createdAt: new Date(ctx.clock.now()),
      })
      .returning();
    await audit(ctx, u.id, g.orgId, 'assignment.create', { groupId: g.id, title: b.title });
    return { id: a!.id };
  });
  app.delete('/assignments/:id', async (req) => {
    const u = requireAuth(req);
    const [a] = await ctx.db
      .select()
      .from(assignments)
      .where(eq(assignments.id, (req.params as { id: string }).id));
    if (!a) throw new AppError('NOT_FOUND', 'Tarefa não encontrada.');
    await assertViewOrg(ctx, u, a.orgId);
    await ctx.db.delete(assignments).where(eq(assignments.id, a.id));
    return { ok: true };
  });

  // ---------------------------------------------------------------- escola e rede
  app.get('/dash/orgs/:id/learning', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertViewOrg(ctx, u, id);
    return svc.orgLearning(ctx, id);
  });
  app.get('/dash/orgs/:id/export.csv', async (req, reply) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    await audit(ctx, u.id, id, 'org.export.csv');
    reply
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', 'attachment; filename="guaragames-escola.csv"');
    return svc.orgCsv(ctx, id);
  });
  app.get('/dash/networks/:id', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertViewOrg(ctx, u, id);
    return svc.networkOverview(ctx, id);
  });
  app.post('/admin/networks', async (req) => {
    const u = requireAdmin(req);
    const [o] = await ctx.db
      .insert(orgs)
      .values({ name: parse(networkSchema, req.body).name, kind: 'network' })
      .returning();
    await audit(ctx, u.id, o!.id, 'network.create');
    return { id: o!.id };
  });
  app.put('/admin/orgs/:id/network', async (req) => {
    const u = requireAdmin(req);
    const { id } = req.params as { id: string };
    const { parentId } = parse(linkSchema, req.body);
    if (parentId) {
      const [p] = await ctx.db
        .select()
        .from(orgs)
        .where(and(eq(orgs.id, parentId), eq(orgs.kind, 'network')));
      if (!p) throw new AppError('NOT_FOUND', 'Rede não encontrada.');
    }
    await ctx.db.update(orgs).set({ parentId }).where(eq(orgs.id, id));
    await audit(ctx, u.id, id, 'org.network', { parentId });
    return { ok: true };
  });

  // ---------------------------------------------------------------- conta e criança no aparelho
  app.put('/me/prefs', async (req) => {
    const u = requireAuth(req);
    await ctx.db
      .update(users)
      .set({ weeklyEmail: parse(prefsSchema, req.body).weeklyEmail })
      .where(eq(users.id, u.id));
    return { ok: true };
  });
  // rotas da criança: kidFromToken confere token_version e arquivamento ("desconectar dos aparelhos")
  app.get('/kids/me/assignments', async (req) =>
    svc.openAssignmentsFor(ctx, (await kidFromToken(ctx, requireKid(req))).id),
  );

  // Nível e revisão dos jogos de conteúdo (o aparelho manda; vale a versão mais nova)
  app.get('/kids/me/learn-memory', async (req) => {
    const k = await kidFromToken(ctx, requireKid(req));
    const rows = await ctx.db.select().from(learnMemory).where(eq(learnMemory.childId, k.id));
    return Object.fromEntries(
      rows.map((r) => [r.gameId, { data: r.data, updatedAt: r.updatedAt.getTime() }]),
    );
  });
  app.put('/kids/me/learn-memory/:gameId', async (req) => {
    const k = await kidFromToken(ctx, requireKid(req));
    const { gameId } = req.params as { gameId: string };
    if (!GAME_BY_ID[gameId]) throw new AppError('NOT_FOUND', 'Jogo não encontrado.');
    const b = parse(memorySchema, req.body);
    if (JSON.stringify(b.data).length > 120_000)
      throw new AppError('VALIDATION_ERROR', 'Dados grandes demais.');
    const [cur] = await ctx.db
      .select()
      .from(learnMemory)
      .where(and(eq(learnMemory.childId, k.id), eq(learnMemory.gameId, gameId)));
    // o carimbo vem do relógio do aparelho: um tablet adiantado não pode gravar uma versão "do futuro" que
    // passaria a vencer todas as outras; nada vale depois de agora (nem o que já estava gravado)
    const now = ctx.clock.now();
    const stamp = Math.min(b.updatedAt, now);
    if (cur && Math.min(cur.updatedAt.getTime(), now) >= stamp) return { ok: true, kept: 'server' };
    const values = { childId: k.id, gameId, data: b.data, updatedAt: new Date(stamp) };
    await ctx.db
      .insert(learnMemory)
      .values(values)
      .onConflictDoUpdate({ target: [learnMemory.childId, learnMemory.gameId], set: values });
    return { ok: true, kept: 'device' };
  });
  app.get('/kids/me/learning', async (req) => {
    const k = await kidFromToken(ctx, requireKid(req));
    const [c] = await ctx.db
      .select({ child: children.dailyLimitMin, org: orgs.dailyLimitMin })
      .from(children)
      .innerJoin(orgs, eq(orgs.id, children.orgId))
      .where(eq(children.id, k.id));
    const ms = await ctx.db.select().from(mastery).where(eq(mastery.childId, k.id));
    return {
      dailyLimitMin: c?.child ?? c?.org ?? null,
      mastery: ms.map((m) => ({ objective: m.objective, level: m.level })),
    };
  });
}
