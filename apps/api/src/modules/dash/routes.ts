import type { FastifyInstance } from 'fastify';
import type { Ctx } from '../../context';
import { requireAuth } from '../../lib/auth';
import { assertViewChild, assertViewOrg } from '../access';
import { getGroup, listChildren } from '../orgs/service';
import { childReport, groupReport, orgOverview } from './service';

const daysOf = (q: unknown) => {
  const d = Number((q as { days?: string }).days);
  return [7, 14, 30, 60, 90].includes(d) ? d : 30;
};

export function dashRoutes(app: FastifyInstance, ctx: Ctx) {
  app.get('/dash/orgs/:id', async (req) => {
    const u = requireAuth(req);
    const { id } = req.params as { id: string };
    await assertViewOrg(ctx, u, id);
    return orgOverview(ctx, u, id, daysOf(req.query));
  });
  app.get('/dash/groups/:id', async (req) => {
    const u = requireAuth(req);
    const g = await getGroup(ctx, (req.params as { id: string }).id);
    await assertViewOrg(ctx, u, g.orgId);
    return groupReport(ctx, g.id, daysOf(req.query));
  });
  app.get('/dash/children/:id', async (req) => {
    const u = requireAuth(req);
    const { child, manage } = await assertViewChild(ctx, u, (req.params as { id: string }).id);
    const [dto] = await listChildren(ctx, { ids: [child.id] }, manage);
    return childReport(ctx, dto!, daysOf(req.query));
  });
}
