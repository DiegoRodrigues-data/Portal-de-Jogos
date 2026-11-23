import { guestBatchSchema, sessionBatchSchema } from '@portal/shared';
import type { FastifyInstance } from 'fastify';
import type { Ctx } from '../../context';
import { requireKid } from '../../lib/auth';
import { parse } from '../../lib/validate';
import { kidFromToken } from '../kids/service';
import { ingest } from './service';

export function telemetryRoutes(app: FastifyInstance, ctx: Ctx) {
  // partidas da criança identificada (token do aparelho)
  app.post(
    '/telemetry/sessions',
    { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } },
    async (req) => {
      const c = await kidFromToken(ctx, requireKid(req));
      const { sessions } = parse(sessionBatchSchema, req.body);
      return ingest(ctx, sessions, { childId: c.id, orgId: c.orgId, birthMonth: c.birthMonth });
    },
  );
  // visitante: só a idade informada (alimenta a distribuição de cada jogo por faixa etária)
  app.post(
    '/telemetry/guest',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (req) => {
      const b = parse(guestBatchSchema, req.body);
      return ingest(ctx, b.sessions, { guestAgeYears: b.ageYears });
    },
  );
}
