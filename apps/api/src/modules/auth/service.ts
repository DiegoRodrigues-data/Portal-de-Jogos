// Contas dos adultos: cadastro (escola, família ou responsável com código), login por
// e-mail e senha, refresh rotativo com detecção de reuso (modelo do projeto Xadrez).
import { randomUUID } from 'node:crypto';
import {
  AppError,
  REFRESH_TOKEN_TTL_S,
  type AuthResponse,
  type MeDto,
  type MemberRole,
  type OrgKind,
} from '@portal/shared';
import { and, eq, gt, isNull, ne, sql } from 'drizzle-orm';
import type { Ctx } from '../../context';
import { children, guardianLinks, memberships, orgs, refreshTokens, users } from '../../db/schema';
import { signAccessToken, type AuthUser } from '../../lib/auth';
import { hashPassword, randomToken, safeEqual, sha256, verifyPassword } from '../../lib/crypto';
import { createGroup } from '../orgs/service';

export async function getMe(ctx: Ctx, userId: string): Promise<MeDto> {
  const [u] = await ctx.db.select().from(users).where(eq(users.id, userId));
  if (!u) throw new AppError('UNAUTHORIZED');
  const ms = await ctx.db
    .select({ orgId: orgs.id, orgName: orgs.name, orgKind: orgs.kind, role: memberships.role })
    .from(memberships)
    .innerJoin(orgs, eq(orgs.id, memberships.orgId))
    .where(eq(memberships.userId, userId))
    .orderBy(orgs.name);
  const [g] = await ctx.db
    .select({ n: sql<number>`count(*)::int` })
    .from(guardianLinks)
    .where(eq(guardianLinks.userId, userId));
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    roles: u.roles as MeDto['roles'],
    memberships: ms.map((m) => ({ ...m, orgKind: m.orgKind as OrgKind, role: m.role as MemberRole })),
    guardianOf: g?.n ?? 0,
    weeklyEmail: u.weeklyEmail,
  };
}

export async function revokeSessions(ctx: Ctx, userId: string, exceptFamily?: string) {
  await ctx.db
    .update(refreshTokens)
    .set({ revokedAt: new Date(ctx.clock.now()) })
    .where(
      and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
        exceptFamily ? ne(refreshTokens.familyId, exceptFamily) : undefined,
      ),
    );
}

async function issueTokens(ctx: Ctx, user: AuthUser, ip: string | null, familyId: string = randomUUID()) {
  const now = ctx.clock.now();
  const refresh = randomToken(48);
  const [row] = await ctx.db
    .insert(refreshTokens)
    .values({
      userId: user.id,
      tokenHash: sha256(refresh),
      familyId,
      expiresAt: new Date(now + REFRESH_TOKEN_TTL_S * 1000),
      ip,
    })
    .returning({ id: refreshTokens.id });
  const accessToken = await signAccessToken(ctx.config.JWT_SECRET, user, now);
  return { accessToken, refresh, refreshId: row!.id };
}

export async function sessionFor(
  ctx: Ctx,
  userId: string,
  ip: string | null,
): Promise<AuthResponse & { refresh: string }> {
  const [u] = await ctx.db.select().from(users).where(eq(users.id, userId));
  if (!u) throw new AppError('UNAUTHORIZED');
  if (u.status === 'blocked') throw new AppError('BLOCKED', 'Esta conta está bloqueada.');
  await ctx.db
    .update(users)
    .set({ lastLoginAt: new Date(ctx.clock.now()) })
    .where(eq(users.id, u.id));
  const t = await issueTokens(ctx, { id: u.id, roles: u.roles as AuthUser['roles'] }, ip);
  return { accessToken: t.accessToken, expiresIn: 900, me: await getMe(ctx, u.id), refresh: t.refresh };
}

/** Vincula um responsável a uma criança pelo código do responsável. */
export async function linkGuardian(ctx: Ctx, userId: string, code: string) {
  const [c] = await ctx.db
    .select({ id: children.id, name: children.name })
    .from(children)
    .where(and(eq(children.guardianCode, code.trim().toUpperCase()), isNull(children.archivedAt)));
  if (!c) throw new AppError('NOT_FOUND', 'Código não encontrado. Confira com a escola.');
  await ctx.db.insert(guardianLinks).values({ userId, childId: c.id }).onConflictDoNothing();
  return c;
}

export async function signup(
  ctx: Ctx,
  b: {
    name: string;
    email: string;
    password: string;
    kind: 'school' | 'family' | 'guardian';
    orgName?: string;
    guardianCode?: string;
  },
  ip: string | null,
) {
  if (!ctx.config.SIGNUP_OPEN) throw new AppError('FORBIDDEN', 'Novos cadastros estão fechados no momento.');
  const now = ctx.clock.now();
  if (ip) {
    const [c] = await ctx.db
      .select({ n: sql<number>`count(*)::int` })
      .from(users)
      .where(and(eq(users.signupIp, ip), gt(users.createdAt, new Date(now - 86_400_000))));
    if ((c?.n ?? 0) >= ctx.config.MAX_SIGNUPS_PER_IP_PER_DAY)
      throw new AppError('RATE_LIMITED', 'Muitos cadastros a partir desta rede hoje. Tente amanhã.');
  }
  if (b.kind === 'guardian' && !b.guardianCode)
    throw new AppError('VALIDATION_ERROR', 'Informe o código da criança.');
  const [exists] = await ctx.db.select({ id: users.id }).from(users).where(eq(users.email, b.email));
  if (exists || safeEqual(b.email, ctx.config.ADMIN_EMAIL))
    throw new AppError('EMAIL_TAKEN', 'Este e-mail já tem conta. Entre com ele.');
  const passwordHash = await hashPassword(b.password);
  const userId = await ctx.db.transaction(async (tx) => {
    const [u] = await tx
      .insert(users)
      .values({ email: b.email, name: b.name, passwordHash, signupIp: ip })
      .returning({ id: users.id });
    if (b.kind !== 'guardian') {
      const name =
        b.orgName?.trim() || (b.kind === 'school' ? `Escola de ${b.name}` : `Família de ${b.name}`);
      const [o] = await tx.insert(orgs).values({ name, kind: b.kind }).returning({ id: orgs.id });
      await tx.insert(memberships).values({ userId: u!.id, orgId: o!.id, role: 'gestor' });
      await createGroup(tx, o!.id, b.kind === 'school' ? 'Minha turma' : 'Casa');
    }
    return u!.id;
  });
  if (b.kind === 'guardian' && b.guardianCode) {
    try {
      await linkGuardian(ctx, userId, b.guardianCode);
    } catch (e) {
      await ctx.db.delete(users).where(eq(users.id, userId));
      throw e;
    }
  }
  return sessionFor(ctx, userId, ip);
}

const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MS = 10 * 60_000;

/** Login por e-mail e senha; a conta das variáveis (ADMIN_EMAIL/ADMIN_PASSWORD) entra por aqui também. */
export async function passwordLogin(ctx: Ctx, email: string, password: string, ip: string | null) {
  const key = `loginfail:${ip ?? '-'}`;
  const failures = Number(ctx.store.get(key) ?? 0);
  if (failures >= LOGIN_MAX_FAILURES)
    throw new AppError('RATE_LIMITED', 'Muitas tentativas erradas. Espere 10 minutos.');
  let userId: string | null = null;
  if (safeEqual(email, ctx.config.ADMIN_EMAIL)) {
    if (safeEqual(password, ctx.config.ADMIN_PASSWORD)) {
      const [u] = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, ctx.config.ADMIN_EMAIL));
      userId = u?.id ?? null;
    }
  } else {
    const [u] = await ctx.db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email));
    if (await verifyPassword(password, u?.passwordHash)) userId = u!.id;
  }
  if (!userId) {
    ctx.store.set(key, String(failures + 1), LOGIN_LOCK_MS);
    throw new AppError('INVALID_CREDENTIALS', 'E-mail ou senha incorretos.');
  }
  ctx.store.del(key);
  return sessionFor(ctx, userId, ip);
}

export async function changePassword(
  ctx: Ctx,
  userId: string,
  current: string,
  next: string,
  refreshCookie: string | undefined,
) {
  const [u] = await ctx.db.select().from(users).where(eq(users.id, userId));
  if (!u) throw new AppError('UNAUTHORIZED');
  if (safeEqual(u.email, ctx.config.ADMIN_EMAIL))
    throw new AppError('FORBIDDEN', 'A senha desta conta é a da variável de ambiente ADMIN_PASSWORD.');
  if (!(await verifyPassword(current, u.passwordHash)))
    throw new AppError('VALIDATION_ERROR', 'Senha atual incorreta.');
  await ctx.db
    .update(users)
    .set({ passwordHash: await hashPassword(next) })
    .where(eq(users.id, u.id));
  const [row] = refreshCookie
    ? await ctx.db
        .select({ familyId: refreshTokens.familyId })
        .from(refreshTokens)
        .where(and(eq(refreshTokens.tokenHash, sha256(refreshCookie)), eq(refreshTokens.userId, u.id)))
    : [];
  await revokeSessions(ctx, u.id, row?.familyId);
}

/** Rotação de refresh token com detecção de reuso: um token já trocado revoga toda a família. */
export async function refresh(
  ctx: Ctx,
  token: string,
  ip: string | null,
): Promise<AuthResponse & { refresh: string }> {
  const now = ctx.clock.now();
  const [row] = await ctx.db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, sha256(token)));
  if (!row) throw new AppError('UNAUTHORIZED', 'Sessão inválida.');
  if (row.revokedAt || row.replacedBy) {
    // abas abertas ao mesmo tempo renovam juntas: um token trocado há menos de 20 s ainda vale uma vez
    if (row.replacedBy && !row.revokedAt) {
      const [next] = await ctx.db.select().from(refreshTokens).where(eq(refreshTokens.id, row.replacedBy));
      if (next && !next.revokedAt && now - next.createdAt.getTime() < 20_000) {
        const [u] = await ctx.db.select().from(users).where(eq(users.id, row.userId));
        if (u && u.status === 'active') {
          const t = await issueTokens(
            ctx,
            { id: u.id, roles: u.roles as AuthUser['roles'] },
            ip,
            row.familyId,
          );
          return {
            accessToken: t.accessToken,
            expiresIn: 900,
            me: await getMe(ctx, u.id),
            refresh: t.refresh,
          };
        }
      }
    }
    await ctx.db
      .update(refreshTokens)
      .set({ revokedAt: new Date(now) })
      .where(and(eq(refreshTokens.familyId, row.familyId), isNull(refreshTokens.revokedAt)));
    ctx.log.warn({ userId: row.userId }, 'Reuso de refresh token detectado; família revogada');
    throw new AppError('TOKEN_REUSED', 'Sessão encerrada por segurança. Entre novamente.');
  }
  if (row.expiresAt.getTime() <= now) throw new AppError('UNAUTHORIZED', 'Sessão expirada.');
  const [u] = await ctx.db.select().from(users).where(eq(users.id, row.userId));
  if (!u) throw new AppError('UNAUTHORIZED');
  if (u.status === 'blocked') throw new AppError('BLOCKED', 'Esta conta está bloqueada.');
  const t = await issueTokens(ctx, { id: u.id, roles: u.roles as AuthUser['roles'] }, ip, row.familyId);
  await ctx.db.update(refreshTokens).set({ replacedBy: t.refreshId }).where(eq(refreshTokens.id, row.id));
  return { accessToken: t.accessToken, expiresIn: 900, me: await getMe(ctx, u.id), refresh: t.refresh };
}

export async function logout(ctx: Ctx, token: string | undefined) {
  if (!token) return;
  const [row] = await ctx.db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, sha256(token)));
  if (row)
    await ctx.db
      .update(refreshTokens)
      .set({ revokedAt: new Date(ctx.clock.now()) })
      .where(eq(refreshTokens.familyId, row.familyId));
}
