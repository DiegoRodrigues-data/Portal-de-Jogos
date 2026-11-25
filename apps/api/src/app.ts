import compress from '@fastify/compress';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { AppError } from '@portal/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Config } from './config';
import type { Ctx } from './context';
import type { DbHandle } from './db/client';
import { verifyToken } from './lib/auth';
import type { Clock } from './lib/clock';
import { smtpMailer, type Mailer } from './lib/mailer';
import { MemoryStore } from './lib/store';
import { adminRoutes } from './modules/admin/routes';
import { authRoutes } from './modules/auth/routes';
import { dashRoutes } from './modules/dash/routes';
import { emailRoutes } from './modules/email/routes';
import { sendWeeklyDigests } from './modules/email/service';
import { kidRoutes } from './modules/kids/routes';
import { learningRoutes } from './modules/learning/routes';
import { pruneAttempts } from './modules/learning/service';
import { orgRoutes } from './modules/orgs/routes';
import { telemetryRoutes } from './modules/telemetry/routes';
import { pruneGuests } from './modules/telemetry/service';
import { refreshTokens } from './db/schema';
import { lt } from 'drizzle-orm';

export interface BuildOptions {
  config: Config;
  dbHandle: DbHandle;
  clock: Clock;
  logger?: boolean | object;
  /** Padrão: SMTP de `SMTP_URL` (ou nenhum). Os testes passam um `MemoryMailer`. */
  mailer?: Mailer | null;
  /** Liga as tarefas periódicas (resumo semanal). Desligado nos testes, que chamam as funções direto. */
  jobs?: boolean;
}

export async function buildApp(opts: BuildOptions): Promise<{ app: FastifyInstance; ctx: Ctx }> {
  const { config } = opts;
  const app = Fastify({
    logger:
      opts.logger ??
      (config.NODE_ENV === 'development'
        ? {
            level: config.LOG_LEVEL,
            transport: {
              target: 'pino-pretty',
              options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
            },
          }
        : { level: config.LOG_LEVEL }),
    bodyLimit: 256 * 1024,
    // só os saltos que são nossos (Traefik do Dokploy → nginx): o IP do cliente é o que o Traefik viu, e um
    // X-Forwarded-For forjado pelo cliente não burla os limites por IP (login, senha de figuras, cadastros)
    trustProxy: (_addr: string, hop: number) => hop < 2,
    genReqId: () => crypto.randomUUID(),
    requestIdHeader: 'x-request-id',
  });
  const store = new MemoryStore(() => opts.clock.now());
  const ctx: Ctx = {
    config,
    db: opts.dbHandle.db,
    dbHandle: opts.dbHandle,
    store,
    clock: opts.clock,
    log: app.log,
    mailer: opts.mailer !== undefined ? opts.mailer : smtpMailer(config),
  };

  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });
  await app.register(cors, {
    origin: config.WEB_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['content-type', 'authorization', 'x-guara-csrf', 'x-request-id'],
  });
  await app.register(cookie);
  await app.register(compress, { global: true, threshold: 2048, encodings: ['gzip', 'deflate'] });
  await app.register(rateLimit, {
    global: true,
    max: config.RATE_LIMIT_PER_MINUTE,
    timeWindow: '1 minute',
    allowList: config.NODE_ENV === 'test' ? () => true : undefined,
    errorResponseBuilder: (_req, c) => ({
      statusCode: 429,
      error: { code: 'RATE_LIMITED', message: `Muitas requisições. Tente em ${Math.ceil(c.ttl / 1000)} s.` },
    }),
  });

  app.decorateRequest('user', null);
  app.decorateRequest('kid', null);
  app.decorateRequest('tokenError', false);
  app.addHook('onRequest', async (req) => {
    const h = req.headers.authorization;
    if (h?.startsWith('Bearer ')) {
      try {
        const t = await verifyToken(config.JWT_SECRET, h.slice(7), ctx.clock.now());
        req.user = t.user ?? null;
        req.kid = t.kid ?? null;
      } catch {
        req.tokenError = true;
      }
    }
  });
  app.addHook('onSend', async (req, reply, payload) => {
    if (!reply.hasHeader('cache-control')) reply.header('cache-control', 'no-store');
    reply.header('x-request-id', req.id);
    return payload;
  });
  app.setErrorHandler((err, req, reply) => {
    if (err instanceof AppError) {
      if (err.status >= 500) req.log.error({ err }, err.message);
      return reply.code(err.status).send(err.toBody());
    }
    const e = err as { statusCode?: number; message: string; code?: string; cause?: { code?: string } };
    // id que não é UUID numa coluna uuid (Postgres 22P02): o recurso simplesmente não existe
    if (e.code === '22P02' || e.cause?.code === '22P02')
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Não encontrado.' } });
    if (e.statusCode === 429)
      return reply.code(429).send({ error: { code: 'RATE_LIMITED', message: 'Muitas requisições.' } });
    if (e.statusCode && e.statusCode < 500)
      return reply.code(e.statusCode).send({ error: { code: 'VALIDATION_ERROR', message: e.message } });
    req.log.error({ err }, 'Erro não tratado');
    return reply.code(500).send({ error: { code: 'INTERNAL', message: 'Erro interno.' } });
  });
  app.setNotFoundHandler((_req, reply) =>
    reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Rota não encontrada.' } }),
  );

  app.get('/health', async (_req, reply) => {
    const db = await opts.dbHandle.ping();
    return reply
      .code(db ? 200 : 503)
      .send({
        status: db ? 'ok' : 'degraded',
        db,
        dbKind: opts.dbHandle.kind,
        uptime: Math.round(process.uptime()),
        version: process.env.APP_VERSION ?? 'dev',
        mail: ctx.mailer?.kind ?? 'off',
      });
  });

  authRoutes(app, ctx);
  orgRoutes(app, ctx);
  kidRoutes(app, ctx);
  telemetryRoutes(app, ctx);
  dashRoutes(app, ctx);
  learningRoutes(app, ctx);
  adminRoutes(app, ctx);
  emailRoutes(app, ctx);

  const sweep = setInterval(() => store.sweep(), 60_000);
  sweep.unref();
  // limpeza diária: respostas item a item com mais de 12 meses (o domínio resumido fica), partidas de
  // visitante fora da janela da distribuição e sessões de login vencidas
  const prune = () =>
    Promise.all([
      pruneAttempts(ctx),
      pruneGuests(ctx),
      ctx.db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, new Date(ctx.clock.now()))),
    ]).catch((e: unknown) => app.log.warn({ err: e }, 'limpeza dos dados antigos falhou'));
  const daily = setInterval(prune, 24 * 3600_000);
  daily.unref();
  app.addHook('onReady', async () => void prune());
  // resumo semanal: confere a cada 15 min se já é segunda-feira 8h (Brasília) e manda a quem falta
  const weekly = () =>
    sendWeeklyDigests(ctx)
      .then((r) => {
        if (r.sent || r.failed) app.log.info(r, 'resumo semanal por e-mail');
      })
      .catch((e: unknown) => app.log.warn({ err: e }, 'resumo semanal falhou'));
  const jobs = opts.jobs ?? config.NODE_ENV !== 'test';
  const weeklyTimer = jobs && ctx.mailer ? setInterval(weekly, 15 * 60_000) : null;
  weeklyTimer?.unref();
  if (weeklyTimer) app.addHook('onReady', async () => void weekly());
  app.addHook('onClose', async () => {
    clearInterval(sweep);
    clearInterval(daily);
    if (weeklyTimer) clearInterval(weeklyTimer);
  });
  return { app, ctx };
}
