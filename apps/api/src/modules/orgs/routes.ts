import {
  AppError,
  childInputSchema,
  childUpdateSchema,
  groupInputSchema,
  memberInputSchema,
  orgUpdateSchema,
} from '@portal/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../../context';
import {
  children,
  groups,
  guardianLinks,
  itemAttempts,
  mastery,
  masteryEvents,
  notes,
  orgs,
  sessions,
} from '../../db/schema';
import { requireAuth } from '../../lib/auth';
import { parse } from '../../lib/validate';
import { assertManage, assertViewChild, assertViewOrg } from '../access';
import { issueKidSession } from '../kids/service';
import * as svc from './service';

const SAFETY_PHRASE = 'EXCLUIR DEFINITIVAMENTE';

export function orgRoutes(app: FastifyInstance, ctx: Ctx) {
  app.get('/orgs', async (req) => svc.listOrgs(ctx, requireAuth(req)));
  app.get('/orgs/:id', async (req) => svc.getOrg(ctx, requireAuth(req), (req.params as { id: string }).id));

  app.patch('/orgs/:id', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    const b = parse(orgUpdateSchema, req.body);
    await ctx.db
      .update(orgs)
      .set({ name: b.name, ...(b.pinRequired !== undefined ? { pinRequired: b.pinRequired } : {}) })
      .where(eq(orgs.id, id));
    return svc.getOrg(ctx, u, id);
  });

  // ---------------------------------------------------------------- turmas
  app.get('/orgs/:id/groups', async (req) => {
    const { id } = req.params as { id: string };
    await assertViewOrg(ctx, requireAuth(req), id);
    return svc.listGroups(ctx, id);
  });
  app.post('/orgs/:id/groups', async (req, reply) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    const g = await svc.createGroup(ctx.db, id, parse(groupInputSchema, req.body).name);
    await svc.audit(ctx, u.id, id, 'group.create', { name: g.name });
    return reply.code(201).send(g);
  });
  app.patch('/groups/:id', async (req) => {
    const u = requireAuth(req);
    const g = await svc.getGroup(ctx, (req.params as { id: string }).id);
    await assertManage(ctx, u, g.orgId);
    await ctx.db
      .update(groups)
      .set({ name: parse(groupInputSchema, req.body).name })
      .where(eq(groups.id, g.id));
    return { ok: true };
  });
  app.post('/groups/:id/new-code', async (req) => {
    const u = requireAuth(req);
    const g = await svc.getGroup(ctx, (req.params as { id: string }).id);
    await assertManage(ctx, u, g.orgId);
    const code = svc.newCode(6);
    await ctx.db.update(groups).set({ code }).where(eq(groups.id, g.id));
    return { code };
  });
  app.delete('/groups/:id', async (req) => {
    const u = requireAuth(req);
    const g = await svc.getGroup(ctx, (req.params as { id: string }).id);
    await assertManage(ctx, u, g.orgId);
    // as crianças ficam na escola, sem turma
    await ctx.db.delete(groups).where(eq(groups.id, g.id));
    await svc.audit(ctx, u.id, g.orgId, 'group.delete', { name: g.name });
    return { ok: true };
  });

  // ---------------------------------------------------------------- crianças
  app.get('/orgs/:id/children', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    const role = await assertViewOrg(ctx, u, id);
    const { groupId } = req.query as { groupId?: string };
    return svc.listChildren(ctx, { orgId: id, ...(groupId ? { groupId } : {}) }, role === 'gestor');
  });
  app.post('/orgs/:id/children', async (req, reply) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    const c = await svc.createChild(ctx, id, parse(childInputSchema, req.body));
    await svc.audit(ctx, u.id, id, 'child.create', { childId: c.id });
    return reply.code(201).send((await svc.listChildren(ctx, { ids: [c.id] }, true))[0]);
  });
  /** Várias crianças de uma vez (colar a lista da turma: "Nome; AAAA-MM" por linha). */
  app.post('/orgs/:id/children/bulk', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    const b = parse(z.object({ children: z.array(childInputSchema).min(1).max(60) }), req.body);
    for (const c of b.children) await svc.createChild(ctx, id, c);
    await svc.audit(ctx, u.id, id, 'child.bulk', { n: b.children.length });
    return { created: b.children.length };
  });
  app.get('/children/:id', async (req) => {
    const u = requireAuth(req);
    const { child, manage } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    return (await svc.listChildren(ctx, { ids: [child.id] }, manage))[0];
  });
  app.patch('/children/:id', async (req) => {
    const u = requireAuth(req);
    const { child } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    await assertManage(ctx, u, child.orgId);
    await svc.updateChild(ctx, child, parse(childUpdateSchema, req.body));
    return (await svc.listChildren(ctx, { ids: [child.id] }, true))[0];
  });
  /** Novo código do responsável (o antigo deixa de valer; vínculos já feitos continuam). */
  app.post('/children/:id/guardian-code', async (req) => {
    const u = requireAuth(req);
    const { child } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    await assertManage(ctx, u, child.orgId);
    const code = svc.newCode(8);
    await ctx.db.update(children).set({ guardianCode: code }).where(eq(children.id, child.id));
    return { code };
  });
  /** Desconecta a criança dos aparelhos em que entrou. */
  app.post('/children/:id/logout-devices', async (req) => {
    const u = requireAuth(req);
    const { child } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    await assertManage(ctx, u, child.orgId);
    await ctx.db
      .update(children)
      .set({ tokenVersion: child.tokenVersion + 1 })
      .where(eq(children.id, child.id));
    return { ok: true };
  });
  /** Adulto abre o jogo para a criança neste aparelho (sem código nem senha de figuras). */
  app.post('/children/:id/play-here', async (req) => {
    const u = requireAuth(req);
    const { child } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    if (child.archivedAt) throw new AppError('NOT_FOUND', 'Criança arquivada.');
    return issueKidSession(ctx, child);
  });
  /** Excluir uma criança apaga todas as partidas dela (direito de exclusão, LGPD). */
  app.delete('/children/:id', async (req) => {
    const u = requireAuth(req);
    const { child } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    await assertManage(ctx, u, child.orgId);
    const { phrase } = parse(z.object({ phrase: z.string() }), req.body ?? {});
    if (phrase !== SAFETY_PHRASE)
      throw new AppError('VALIDATION_ERROR', `Digite ${SAFETY_PHRASE} para confirmar.`);
    await ctx.db.delete(children).where(eq(children.id, child.id));
    await svc.audit(ctx, u.id, child.orgId, 'child.delete', { childId: child.id });
    return { ok: true };
  });
  /** Exportar os dados de uma criança (portabilidade, LGPD). */
  app.get('/children/:id/export', async (req, reply) => {
    const u = requireAuth(req);
    const { child, staff } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    const [list, attempts, levels, events, childNotes] = await Promise.all([
      ctx.db.select().from(sessions).where(eq(sessions.childId, child.id)),
      ctx.db.select().from(itemAttempts).where(eq(itemAttempts.childId, child.id)),
      ctx.db.select().from(mastery).where(eq(mastery.childId, child.id)),
      ctx.db.select().from(masteryEvents).where(eq(masteryEvents.childId, child.id)),
      // anotações são da equipe (como em /children/:id/notes): a família não as recebe
      staff ? ctx.db.select().from(notes).where(eq(notes.childId, child.id)) : Promise.resolve([]),
    ]);
    reply.header('content-disposition', `attachment; filename="guaragames-${child.id}.json"`);
    return {
      child: {
        id: child.id,
        name: child.name,
        birthMonth: child.birthMonth,
        avatar: child.avatar,
        createdAt: child.createdAt,
      },
      sessions: list.map(({ childId: _c, orgId: _o, ...s }) => s),
      // respostas item a item (últimos 12 meses), domínio por objetivo, conquistas e (para a equipe) anotações
      answers: attempts.map(({ childId: _c, orgId: _o, ...a }) => a),
      mastery: levels.map(({ childId: _c, ...m }) => m),
      conquests: events.map(({ childId: _c, ...e }) => e),
      ...(staff ? { notes: childNotes.map(({ childId: _c, userId: _u, ...n }) => n) } : {}),
    };
  });

  // ---------------------------------------------------------------- educadores
  app.get('/orgs/:id/members', async (req) => {
    const { id } = req.params as { id: string };
    await assertViewOrg(ctx, requireAuth(req), id);
    return svc.listMembers(ctx, id);
  });
  app.post('/orgs/:id/members', async (req, reply) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertManage(ctx, u, id);
    const b = parse(memberInputSchema, req.body);
    await svc.addMember(ctx, id, b);
    await svc.audit(ctx, u.id, id, 'member.add', { email: b.email, role: b.role });
    return reply.code(201).send(await svc.listMembers(ctx, id));
  });
  app.delete('/orgs/:id/members/:userId', async (req) => {
    const u = requireAuth(req);
    const { id, userId } = req.params as { id: string; userId: string };
    await assertManage(ctx, u, id);
    await svc.removeMember(ctx, id, userId);
    await svc.audit(ctx, u.id, id, 'member.remove', { userId });
    return svc.listMembers(ctx, id);
  });

  // ---------------------------------------------------------------- responsável
  /** Crianças que o adulto acompanha como responsável (vinculadas por código). */
  app.get('/me/children', async (req) => {
    const u = requireAuth(req);
    const links = await ctx.db
      .select({ id: guardianLinks.childId })
      .from(guardianLinks)
      .where(eq(guardianLinks.userId, u.id));
    return svc.listChildren(ctx, { ids: links.map((l) => l.id) }, false);
  });
  app.delete('/me/children/:id', async (req) => {
    const u = requireAuth(req);
    await ctx.db
      .delete(guardianLinks)
      .where(
        and(eq(guardianLinks.userId, u.id), eq(guardianLinks.childId, (req.params as { id: string }).id)),
      );
    return { ok: true };
  });

  app.get('/orgs/:id/summary', async (req) => {
    const { id } = req.params as { id: string };
    await assertViewOrg(ctx, requireAuth(req), id);
    const ids = (await ctx.db.select({ id: children.id }).from(children).where(eq(children.orgId, id))).map(
      (c) => c.id,
    );
    const [r] = ids.length
      ? await ctx.db
          .select({ n: sql<number>`count(*)::int` })
          .from(sessions)
          .where(inArray(sessions.childId, ids))
      : [{ n: 0 }];
    return { sessions: r?.n ?? 0 };
  });
}
