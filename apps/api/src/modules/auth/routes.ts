import {
  AppError,
  changePasswordSchema,
  linkChildSchema,
  loginSchema,
  REFRESH_TOKEN_TTL_S,
  signupSchema,
} from '@portal/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Ctx } from '../../context';
import { requireAuth } from '../../lib/auth';
import { parse } from '../../lib/validate';
import * as svc from './service';

export const REFRESH_COOKIE = 'guara_rt';

export function setRefreshCookie(ctx: Ctx, reply: FastifyReply, token: string) {
  reply.setCookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: ctx.config.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/auth',
    maxAge: REFRESH_TOKEN_TTL_S,
  });
}

/** Rotas que usam o cookie exigem um cabeçalho customizado (bloqueia CSRF simples entre sites). */
export const csrf = (req: FastifyRequest) => {
  if (req.headers['x-guara-csrf'] !== '1') throw new AppError('FORBIDDEN', 'Cabeçalho CSRF ausente.');
};

export function authRoutes(app: FastifyInstance, ctx: Ctx) {
  const authLimit = {
    config: { rateLimit: { max: ctx.config.AUTH_RATE_LIMIT_PER_MINUTE, timeWindow: '1 minute' } },
  };

  app.get('/auth/config', async () => ({ signupOpen: ctx.config.SIGNUP_OPEN }));

  app.post('/auth/signup', authLimit, async (req, reply) => {
    csrf(req);
    const b = parse(signupSchema, req.body);
    const r = await svc.signup(ctx, b, req.ip);
    setRefreshCookie(ctx, reply, r.refresh);
    const { refresh: _r, ...body } = r;
    return reply.code(201).send(body);
  });

  app.post('/auth/login', authLimit, async (req, reply) => {
    csrf(req);
    const b = parse(loginSchema, req.body);
    const r = await svc.passwordLogin(ctx, b.email, b.password, req.ip);
    setRefreshCookie(ctx, reply, r.refresh);
    const { refresh: _r, ...body } = r;
    return body;
  });

  app.post(
    '/auth/refresh',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    async (req, reply) => {
      csrf(req);
      const token = req.cookies[REFRESH_COOKIE];
      if (!token) throw new AppError('UNAUTHORIZED', 'Sem sessão.');
      try {
        const r = await svc.refresh(ctx, token, req.ip);
        setRefreshCookie(ctx, reply, r.refresh);
        const { refresh: _r, ...body } = r;
        return body;
      } catch (e) {
        reply.clearCookie(REFRESH_COOKIE, { path: '/auth' });
        throw e;
      }
    },
  );

  app.post('/auth/logout', async (req, reply) => {
    csrf(req);
    await svc.logout(ctx, req.cookies[REFRESH_COOKIE]);
    reply.clearCookie(REFRESH_COOKIE, { path: '/auth' });
    return { ok: true };
  });

  app.get('/me', async (req) => svc.getMe(ctx, requireAuth(req).id));

  // Em /auth/ para o cookie de refresh (path /auth) ir junto: assim a sessão atual continua e só as outras
  // são encerradas. /me/password fica por compatibilidade (sem o cookie, encerra todas).
  const changePassword = async (req: FastifyRequest) => {
    const u = requireAuth(req);
    const b = parse(changePasswordSchema, req.body);
    await svc.changePassword(ctx, u.id, b.currentPassword, b.newPassword, req.cookies[REFRESH_COOKIE]);
    return svc.getMe(ctx, u.id);
  };
  app.put('/auth/password', changePassword);
  app.put('/me/password', changePassword);

  // Responsável acompanha mais uma criança (código que a escola entrega).
  app.post('/me/children/link', authLimit, async (req) => {
    const u = requireAuth(req);
    const { code } = parse(linkChildSchema, req.body);
    const c = await svc.linkGuardian(ctx, u.id, code);
    return { childId: c.id, name: c.name };
  });
}
