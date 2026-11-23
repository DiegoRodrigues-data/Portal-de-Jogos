import { kidLoginSchema } from '@portal/shared';
import type { FastifyInstance } from 'fastify';
import type { Ctx } from '../../context';
import { requireKid } from '../../lib/auth';
import { parse } from '../../lib/validate';
import * as svc from './service';

export function kidRoutes(app: FastifyInstance, ctx: Ctx) {
  const limit = { config: { rateLimit: { max: 40, timeWindow: '1 minute' } } };
  app.get('/kids/groups/:code', limit, async (req) => svc.roster(ctx, (req.params as { code: string }).code));
  app.post('/kids/login', limit, async (req) => svc.kidLogin(ctx, parse(kidLoginSchema, req.body), req.ip));
  app.get('/kids/me', async (req) => {
    const c = await svc.kidFromToken(ctx, requireKid(req));
    return svc.kidDto(ctx, c.id);
  });
}
