// Escolas/famílias, turmas, crianças e educadores.
import { randomInt } from 'node:crypto';
import {
  AppError,
  ageAt,
  AVATARS,
  type ChildDto,
  type GroupDto,
  type MemberRole,
  type OrgDto,
  type OrgKind,
} from '@portal/shared';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { Ctx } from '../../context';
import type { Db, Tx } from '../../db/client';
import { auditLog, children, groups, memberships, orgs, sessions, users } from '../../db/schema';
import type { AuthUser } from '../../lib/auth';
import { hashPassword } from '../../lib/crypto';
import { isAdmin, orgRole } from '../access';

/** Sem letras e números que se confundem (O/0, I/1/L). */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = (n: number) =>
  Array.from({ length: n }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

export async function createGroup(db: Db | Tx, orgId: string, name: string) {
  for (let i = 0; ; i++) {
    const code = newCode(6);
    const [taken] = await db.select({ id: groups.id }).from(groups).where(eq(groups.code, code));
    if (taken && i < 10) continue;
    const [g] = await db.insert(groups).values({ orgId, name, code }).returning();
    return g!;
  }
}

async function freeGuardianCode(db: Db | Tx) {
  for (;;) {
    const code = newCode(8);
    const [taken] = await db
      .select({ id: children.id })
      .from(children)
      .where(eq(children.guardianCode, code));
    if (!taken) return code;
  }
}

export async function audit(
  ctx: Ctx,
  userId: string | null,
  orgId: string | null,
  action: string,
  detail?: unknown,
) {
  await ctx.db.insert(auditLog).values({ userId, orgId, action, detail: detail ?? null });
}

// ------------------------------------------------------------------ escolas

export async function listOrgs(ctx: Ctx, u: AuthUser): Promise<OrgDto[]> {
  const rows = isAdmin(u)
    ? (await ctx.db.select().from(orgs).orderBy(asc(orgs.name))).map((o) => ({
        o,
        role: 'gestor' as MemberRole,
      }))
    : (
        await ctx.db
          .select({ o: orgs, role: memberships.role })
          .from(memberships)
          .innerJoin(orgs, eq(orgs.id, memberships.orgId))
          .where(eq(memberships.userId, u.id))
          .orderBy(asc(orgs.name))
      ).map((r) => ({ o: r.o, role: r.role as MemberRole }));
  return Promise.all(rows.map((r) => orgDto(ctx, r.o, r.role)));
}

async function orgDto(ctx: Ctx, o: typeof orgs.$inferSelect, role: MemberRole): Promise<OrgDto> {
  const [c] = await ctx.db
    .select({
      groups: sql<number>`(select count(*)::int from ${groups} where ${groups.orgId} = ${o.id})`,
      children: sql<number>`(select count(*)::int from ${children} where ${children.orgId} = ${o.id} and ${children.archivedAt} is null)`,
      members: sql<number>`(select count(*)::int from ${memberships} where ${memberships.orgId} = ${o.id})`,
    })
    .from(sql`(select 1) as one`);
  return {
    id: o.id,
    name: o.name,
    kind: o.kind as OrgKind,
    role,
    pinRequired: o.pinRequired,
    createdAt: o.createdAt.toISOString(),
    counts: { groups: c?.groups ?? 0, children: c?.children ?? 0, members: c?.members ?? 0 },
  };
}

export async function getOrg(ctx: Ctx, u: AuthUser, orgId: string): Promise<OrgDto> {
  const role = await orgRole(ctx, u, orgId);
  if (!role || role === 'responsavel') throw new AppError('FORBIDDEN', 'Sem acesso a esta escola.');
  const [o] = await ctx.db.select().from(orgs).where(eq(orgs.id, orgId));
  if (!o) throw new AppError('NOT_FOUND', 'Escola não encontrada.');
  return orgDto(ctx, o, role);
}

// ------------------------------------------------------------------ turmas

export async function listGroups(ctx: Ctx, orgId: string): Promise<GroupDto[]> {
  // contagem numa consulta à parte (a subconsulta correlacionada perdia o prefixo da tabela e contava 0)
  const [rows, counts] = await Promise.all([
    ctx.db.select().from(groups).where(eq(groups.orgId, orgId)).orderBy(asc(groups.name)),
    ctx.db
      .select({ groupId: children.groupId, n: sql<number>`count(*)::int` })
      .from(children)
      .where(and(eq(children.orgId, orgId), isNull(children.archivedAt)))
      .groupBy(children.groupId),
  ]);
  const n = new Map(counts.map((c) => [c.groupId, c.n]));
  return rows.map((g) => ({
    id: g.id,
    orgId: g.orgId,
    name: g.name,
    code: g.code,
    children: n.get(g.id) ?? 0,
  }));
}

export async function getGroup(ctx: Ctx, groupId: string) {
  const [g] = await ctx.db.select().from(groups).where(eq(groups.id, groupId));
  if (!g) throw new AppError('NOT_FOUND', 'Turma não encontrada.');
  return g;
}

// ------------------------------------------------------------------ crianças

type ChildRow = typeof children.$inferSelect;

export function childDto(
  c: ChildRow,
  extra: { groupName: string | null; lastPlayedAt: Date | null; sessions: number },
  now: number,
  manage: boolean,
): ChildDto {
  return {
    id: c.id,
    orgId: c.orgId,
    groupId: c.groupId,
    groupName: extra.groupName,
    name: c.name,
    birthMonth: c.birthMonth,
    age: ageAt(c.birthMonth, now),
    avatar: c.avatar,
    hasPin: !!c.pin,
    ...(manage ? { guardianCode: c.guardianCode } : {}),
    lastPlayedAt: extra.lastPlayedAt ? new Date(extra.lastPlayedAt).toISOString() : null,
    sessions: extra.sessions,
  };
}

/** Crianças com turma, última partida e número de partidas. `where` filtra (org, turma, ids). */
export async function listChildren(
  ctx: Ctx,
  where: { orgId?: string; groupId?: string; ids?: string[] },
  manage: boolean,
): Promise<ChildDto[]> {
  if (where.ids && where.ids.length === 0) return [];
  const rows = await ctx.db
    .select({
      c: children,
      groupName: groups.name,
      last: sql<Date | null>`(select max(${sessions.startedAt}) from ${sessions} where ${sessions.childId} = ${children.id})`,
      n: sql<number>`(select count(*)::int from ${sessions} where ${sessions.childId} = ${children.id})`,
    })
    .from(children)
    .leftJoin(groups, eq(groups.id, children.groupId))
    .where(
      and(
        isNull(children.archivedAt),
        where.orgId ? eq(children.orgId, where.orgId) : undefined,
        where.groupId ? eq(children.groupId, where.groupId) : undefined,
        where.ids ? inArray(children.id, where.ids) : undefined,
      ),
    )
    .orderBy(asc(children.name));
  const now = ctx.clock.now();
  return rows.map((r) =>
    childDto(r.c, { groupName: r.groupName, lastPlayedAt: r.last, sessions: r.n }, now, manage),
  );
}

export async function createChild(
  ctx: Ctx,
  orgId: string,
  b: { name: string; birthMonth: string; groupId?: string | null; avatar?: string; pin?: number[] | null },
) {
  if (b.groupId) {
    const g = await getGroup(ctx, b.groupId);
    if (g.orgId !== orgId) throw new AppError('VALIDATION_ERROR', 'Turma de outra escola.');
  }
  const [c] = await ctx.db
    .insert(children)
    .values({
      orgId,
      groupId: b.groupId ?? null,
      name: b.name,
      birthMonth: b.birthMonth,
      avatar: b.avatar || AVATARS[randomInt(AVATARS.length)]!,
      pin: b.pin ? b.pin.join(',') : null,
      guardianCode: await freeGuardianCode(ctx.db),
    })
    .returning();
  return c!;
}

export async function updateChild(
  ctx: Ctx,
  child: ChildRow,
  b: { name?: string; birthMonth?: string; groupId?: string | null; avatar?: string; pin?: number[] | null },
) {
  if (b.groupId) {
    const g = await getGroup(ctx, b.groupId);
    if (g.orgId !== child.orgId) throw new AppError('VALIDATION_ERROR', 'Turma de outra escola.');
  }
  await ctx.db
    .update(children)
    .set({
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.birthMonth !== undefined ? { birthMonth: b.birthMonth } : {}),
      ...(b.groupId !== undefined ? { groupId: b.groupId } : {}),
      ...(b.avatar !== undefined ? { avatar: b.avatar } : {}),
      ...(b.pin !== undefined ? { pin: b.pin ? b.pin.join(',') : null } : {}),
    })
    .where(eq(children.id, child.id));
}

// ------------------------------------------------------------------ educadores

export async function listMembers(ctx: Ctx, orgId: string) {
  const rows = await ctx.db
    .select({ userId: users.id, name: users.name, email: users.email, role: memberships.role })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.orgId, orgId))
    .orderBy(asc(users.name));
  return rows.map((r) => ({ ...r, role: r.role as MemberRole }));
}

/** Gestor adiciona um educador/gestor: conta nova (com senha inicial) ou existente pelo e-mail. */
export async function addMember(
  ctx: Ctx,
  orgId: string,
  b: { name: string; email: string; password?: string; role: 'gestor' | 'educador' },
) {
  let [u] = await ctx.db.select({ id: users.id }).from(users).where(eq(users.email, b.email));
  if (!u) {
    if (!b.password)
      throw new AppError('VALIDATION_ERROR', 'Conta nova: defina uma senha inicial (8+ caracteres).');
    [u] = await ctx.db
      .insert(users)
      .values({ email: b.email, name: b.name, passwordHash: await hashPassword(b.password) })
      .returning({ id: users.id });
  }
  await ctx.db
    .insert(memberships)
    .values({ userId: u!.id, orgId, role: b.role })
    .onConflictDoUpdate({ target: [memberships.userId, memberships.orgId], set: { role: b.role } });
  return u!.id;
}

export async function removeMember(ctx: Ctx, orgId: string, userId: string) {
  const gestores = (await listMembers(ctx, orgId)).filter((m) => m.role === 'gestor');
  if (gestores.length === 1 && gestores[0]!.userId === userId)
    throw new AppError('CONFLICT', 'A escola precisa de pelo menos um gestor.');
  await ctx.db.delete(memberships).where(and(eq(memberships.orgId, orgId), eq(memberships.userId, userId)));
}
