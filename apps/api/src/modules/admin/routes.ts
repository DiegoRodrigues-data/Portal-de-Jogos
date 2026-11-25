import type { AdminOverviewDto, OrgKind, PilotReportDto } from '@portal/shared';
import { desc, isNotNull, isNull, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Ctx } from '../../context';
import { auditLog, children, orgs, sessions, users } from '../../db/schema';
import { requireAdmin } from '../../lib/auth';
import { pilotReport } from '../learning/service';
import { getDeciles } from '../telemetry/service';

export function adminRoutes(app: FastifyInstance, ctx: Ctx) {
  app.get('/admin/overview', async (req): Promise<AdminOverviewDto> => {
    requireAdmin(req);
    const count = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
    const n = sql<number>`count(*)::int`;
    const orgRows = await ctx.db
      .select({
        id: orgs.id,
        name: orgs.name,
        kind: orgs.kind,
        createdAt: orgs.createdAt,
        children: sql<number>`(select count(*)::int from ${children} where ${children.orgId} = ${orgs.id} and ${children.archivedAt} is null)`,
        sessions: sql<number>`(select count(*)::int from ${sessions} where ${sessions.orgId} = ${orgs.id})`,
      })
      .from(orgs)
      .orderBy(desc(orgs.createdAt))
      .limit(200);
    const games = await ctx.db
      .select({
        gameId: sessions.gameId,
        sessions: n,
        minutes: sql<number>`round(sum(${sessions.durationMs}) / 60000.0)::int`,
      })
      .from(sessions)
      .groupBy(sessions.gameId)
      .orderBy(desc(n));
    return {
      orgs: orgRows.map((o) => ({ ...o, kind: o.kind as OrgKind, createdAt: o.createdAt.toISOString() })),
      totals: {
        users: await count(ctx.db.select({ n }).from(users)),
        orgs: await count(ctx.db.select({ n }).from(orgs)),
        children: await count(ctx.db.select({ n }).from(children).where(isNull(children.archivedAt))),
        sessions: await count(ctx.db.select({ n }).from(sessions).where(isNotNull(sessions.childId))),
        guestSessions: await count(ctx.db.select({ n }).from(sessions).where(isNull(sessions.childId))),
      },
      games,
    };
  });
  /** Distribuição real (percentis) por jogo e faixa etária, para calibrar o catálogo. */
  app.get('/admin/norms', async (req) => {
    requireAdmin(req);
    const map = await getDeciles(ctx, true);
    return [...map.entries()].map(([k, d]) => {
      const [gameId, band, seg] = k.split('|');
      return { gameId, band, segment: seg ?? null, count: d.count, p: d.p };
    });
  });
  /** Piloto: o degrau calculado comparado com a avaliação de quem ensina ("isso combina?"). */
  app.get('/admin/pilot', async (req): Promise<PilotReportDto> => {
    requireAdmin(req);
    return pilotReport(ctx);
  });
  app.get('/admin/audit', async (req) => {
    requireAdmin(req);
    return ctx.db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(200);
  });
}
