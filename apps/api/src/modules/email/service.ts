// Resumo semanal por e-mail. Toda segunda-feira, a partir das 8h (Brasília), cada adulto que deu o
// consentimento (`users.weekly_email`) recebe um e-mail com a semana das crianças que acompanha:
// as vinculadas como responsável e as da família de que participa. `weekly_emails` guarda o que já
// saiu, então reiniciar a API (ou ter duas instâncias) não manda de novo.
import type { ChildDto } from '@portal/shared';
import { and, eq, isNull } from 'drizzle-orm';
import { jwtVerify, SignJWT } from 'jose';
import type { Ctx } from '../../context';
import { children, guardianLinks, memberships, orgs, users, weeklyEmails } from '../../db/schema';
import type { MailMessage } from '../../lib/mailer';
import { childWeek } from '../learning/service';
import { listChildren } from '../orgs/service';
import { weeklyEmail, type WeeklyItem } from './template';

const BRT = 3 * 3600_000;
const DAY = 24 * 3600_000;
/** Hora de Brasília a partir da qual o resumo da semana sai na segunda-feira. */
export const SEND_HOUR = 8;

/** Segunda-feira (Brasília) da semana de `now`, "AAAA-MM-DD". */
export function weekOf(now: number): string {
  const local = new Date(now - BRT);
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  return new Date(local.getTime() - sinceMonday * DAY).toISOString().slice(0, 10);
}

/** Segunda-feira entre as 8h e a meia-noite, horário de Brasília. */
export function inSendWindow(now: number): boolean {
  const local = new Date(now - BRT);
  return local.getUTCDay() === 1 && local.getUTCHours() >= SEND_HOUR;
}

// ------------------------------------------------------------------ cancelar com um clique

const enc = (s: string) => new TextEncoder().encode(s);
/** Emissor próprio: o token de cancelar nunca vale como login (o de acesso usa 'guaragames'). */
const UNSUB_ISSUER = 'guaragames-email';

export async function signUnsubscribe(secret: string, userId: string, now: number): Promise<string> {
  return new SignJWT({ typ: 'unsub' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt(Math.floor(now / 1000))
    .setExpirationTime(Math.floor(now / 1000) + 365 * 24 * 3600)
    .setIssuer(UNSUB_ISSUER)
    .sign(enc(secret));
}

/** Id do adulto do token de cancelar, ou null se o token não vale. */
export async function verifyUnsubscribe(secret: string, token: string, now: number): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, enc(secret), {
      issuer: UNSUB_ISSUER,
      currentDate: new Date(now),
    });
    return payload.typ === 'unsub' && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function unsubscribe(ctx: Ctx, token: string): Promise<boolean> {
  const id = await verifyUnsubscribe(ctx.config.JWT_SECRET, token, ctx.clock.now());
  if (!id) return false;
  await ctx.db.update(users).set({ weeklyEmail: false }).where(eq(users.id, id));
  return true;
}

// ------------------------------------------------------------------ montar e enviar

/** Crianças que o adulto acompanha: vinculadas por código + as da família de que participa. */
export async function followedChildren(ctx: Ctx, userId: string): Promise<ChildDto[]> {
  const [links, family] = await Promise.all([
    ctx.db.select({ id: guardianLinks.childId }).from(guardianLinks).where(eq(guardianLinks.userId, userId)),
    ctx.db
      .select({ id: children.id })
      .from(children)
      .innerJoin(memberships, eq(memberships.orgId, children.orgId))
      .innerJoin(orgs, eq(orgs.id, children.orgId))
      .where(and(eq(memberships.userId, userId), eq(orgs.kind, 'family'), isNull(children.archivedAt))),
  ]);
  const ids = [...new Set([...links, ...family].map((r) => r.id))];
  return listChildren(ctx, { ids }, false);
}

/** O e-mail da semana de um adulto (null se não acompanha nenhuma criança). */
export async function buildWeekly(
  ctx: Ctx,
  user: { id: string; name: string; email: string },
): Promise<MailMessage | null> {
  const kids = await followedChildren(ctx, user.id);
  if (!kids.length) return null;
  const items: WeeklyItem[] = [];
  for (const c of kids) items.push({ child: c, week: await childWeek(ctx, c) });
  const web = ctx.config.PUBLIC_WEB_URL.replace(/\/$/, '');
  const token = await signUnsubscribe(ctx.config.JWT_SECRET, user.id, ctx.clock.now());
  const mail = weeklyEmail(user, items, {
    child: (id) => `${web}/painel/crianca/${id}`,
    account: `${web}/painel/conta`,
    unsubscribe: `${web}/descadastrar?t=${token}`,
  });
  return {
    to: user.email,
    ...mail,
    headers: {
      // cancelar pelo próprio programa de e-mail (RFC 8058): POST na API, sem abrir o site
      'List-Unsubscribe': `<${web}/api/email/unsubscribe?t=${token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

export type WeeklyRun = { week: string; sent: number; skipped: number; failed: number; reason?: string };

/**
 * Manda o resumo da semana a quem ainda não recebeu. Fora da janela (segunda, 8h–24h de Brasília) não faz
 * nada, a menos que `force` (botão da administração). Cada envio é "reservado" em `weekly_emails` antes de
 * sair; se o servidor de e-mail falhar, a reserva é desfeita e a próxima rodada tenta de novo.
 */
export async function sendWeeklyDigests(ctx: Ctx, opts: { force?: boolean } = {}): Promise<WeeklyRun> {
  const now = ctx.clock.now();
  const week = weekOf(now);
  const run: WeeklyRun = { week, sent: 0, skipped: 0, failed: 0 };
  if (!ctx.mailer) return { ...run, reason: 'sem servidor de e-mail (SMTP_URL)' };
  if (!opts.force && !inSendWindow(now)) return { ...run, reason: 'fora do horário de envio' };
  const done = ctx.db
    .select({ id: weeklyEmails.userId })
    .from(weeklyEmails)
    .where(eq(weeklyEmails.week, week));
  const todo = await ctx.db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(and(eq(users.weeklyEmail, true), eq(users.status, 'active')));
  const sentIds = new Set((await done).map((r) => r.id));
  for (const u of todo) {
    if (sentIds.has(u.id)) continue;
    const msg = await buildWeekly(ctx, u);
    if (!msg) {
      run.skipped++;
      continue;
    }
    const claimed = await ctx.db
      .insert(weeklyEmails)
      .values({ userId: u.id, week, sentAt: new Date(now) })
      .onConflictDoNothing()
      .returning();
    if (!claimed.length) continue; // outra instância já mandou
    try {
      await ctx.mailer.send(msg);
      run.sent++;
    } catch (e) {
      run.failed++;
      ctx.log.warn({ err: e, userId: u.id }, 'resumo semanal: envio falhou');
      await ctx.db
        .delete(weeklyEmails)
        .where(and(eq(weeklyEmails.userId, u.id), eq(weeklyEmails.week, week)));
    }
  }
  return run;
}
