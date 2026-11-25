import { guestBatchSchema, sessionBatchSchema } from '@portal/shared';
import type { FastifyInstance } from 'fastify';
import type { Ctx } from '../../context';
import { requireKid } from '../../lib/auth';
import { parse } from '../../lib/validate';
import { kidFromToken } from '../kids/service';
import { GUEST_DAILY_MAX, ingest } from './service';

export function telemetryRoutes(app: FastifyInstance, ctx: Ctx) {
  // partidas da criança identificada (token do aparelho)
  app.post(
    '/telemetry/sessions',
    // 50 partidas de conteúdo com 200 respostas cada passam de 1 MB (o aparelho que ficou dias sem rede)
    { bodyLimit: 2 * 1024 * 1024, config: { rateLimit: { max: 120, timeWindow: '1 minute' } } },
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
      // sem login, as partidas de visitante alimentam a distribuição de todos: teto diário por endereço,
      // para um script (ou um aparelho com defeito) não deslocar os percentis das crianças
      const day = new Date(ctx.clock.now()).toISOString().slice(0, 10);
      const key = `guestday:${req.ip}:${day}`;
      const used = Number(ctx.store.get(key) ?? 0);
      const room = Math.max(0, GUEST_DAILY_MAX - used);
      const list = b.sessions.slice(0, room);
      ctx.store.set(key, String(used + list.length), 26 * 3600_000);
      if (!list.length) return { accepted: 0, ignored: b.sessions.length };
      const r = await ingest(ctx, list, { guestAgeYears: b.ageYears });
      return { ...r, ignored: r.ignored + b.sessions.length - list.length };
    },
  );
}
