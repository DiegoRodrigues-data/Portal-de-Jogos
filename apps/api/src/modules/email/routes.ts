import { AppError } from '@portal/shared';
import { eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Ctx } from '../../context';
import { users } from '../../db/schema';
import { requireAdmin, requireAuth } from '../../lib/auth';
import { parse } from '../../lib/validate';
import * as svc from './service';

const testSchema = z.object({ to: z.string().trim().toLowerCase().email() });

export function emailRoutes(app: FastifyInstance, ctx: Ctx) {
  // O botão "cancelar" dos programas de e-mail manda um POST form-urlencoded (RFC 8058); o corpo não importa.
  app.addContentTypeParser(
    'application/x-www-form-urlencoded',
    { parseAs: 'string', bodyLimit: 1024 },
    (_req, body, done) => done(null, { form: body }),
  );

  /** Cancelar o resumo semanal: pelo link do e-mail (página /descadastrar) ou pelo próprio programa de e-mail. */
  app.post('/email/unsubscribe', async (req) => {
    const q = req.query as { t?: string };
    const b = (req.body ?? {}) as { t?: unknown };
    const token = typeof b.t === 'string' ? b.t : q.t;
    if (!token || !(await svc.unsubscribe(ctx, token)))
      throw new AppError('VALIDATION_ERROR', 'Este link não vale mais. Desligue o resumo em Minha conta.');
    return { ok: true };
  });

  /** Como fica o e-mail desta semana para a pessoa (mesmo sem ter ligado o resumo). */
  app.get('/me/weekly-email/preview', async (req) => {
    const u = requireAuth(req);
    const [row] = await ctx.db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, u.id));
    const msg = row ? await svc.buildWeekly(ctx, row) : null;
    if (!msg) throw new AppError('NOT_FOUND', 'Você ainda não acompanha nenhuma criança.');
    return { subject: msg.subject, html: msg.html, text: msg.text };
  });

  // ---------------------------------------------------------------- administração
  app.get('/admin/email', async (req) => {
    requireAdmin(req);
    const [{ n } = { n: 0 }] = await ctx.db
      .select({ n: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.weeklyEmail, true));
    return { mailer: ctx.mailer?.kind ?? null, from: ctx.config.MAIL_FROM, consenting: n };
  });
  /** Confere o SMTP depois de configurar: manda um e-mail curto para o endereço indicado. */
  app.post('/admin/email/test', async (req) => {
    requireAdmin(req);
    if (!ctx.mailer) throw new AppError('CONFLICT', 'O servidor de e-mail não está configurado (SMTP_URL).');
    const { to } = parse(testSchema, req.body);
    try {
      await ctx.mailer.send({
        to,
        subject: 'GuaráGames: teste do servidor de e-mail',
        text: 'Se você recebeu esta mensagem, o envio do resumo semanal está funcionando.',
        html: '<p>Se você recebeu esta mensagem, o envio do resumo semanal está funcionando.</p>',
      });
    } catch (e) {
      throw new AppError('INTERNAL', `O servidor de e-mail recusou: ${(e as Error).message}`);
    }
    return { ok: true };
  });
  /** Manda agora o resumo da semana a quem ainda não recebeu (não repete quem já recebeu nesta semana). */
  app.post('/admin/email/weekly', async (req) => {
    requireAdmin(req);
    return svc.sendWeeklyDigests(ctx, { force: true });
  });
}
