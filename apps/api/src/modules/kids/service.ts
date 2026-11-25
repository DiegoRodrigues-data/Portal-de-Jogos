// Entrada das crianças no aparelho: código da turma → toca no próprio avatar → senha
// de figuras (se houver). Devolve um token da criança que fica no aparelho (60 dias).
import { AppError, ageAt, type KidDto, type KidLoginResponse, type RosterDto } from '@portal/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Ctx } from '../../context';
import { children, groups, orgs } from '../../db/schema';
import { signKidToken } from '../../lib/auth';

async function groupByCode(ctx: Ctx, code: string) {
  const [g] = await ctx.db
    .select({ g: groups, org: orgs })
    .from(groups)
    .innerJoin(orgs, eq(orgs.id, groups.orgId))
    .where(eq(groups.code, code.trim().toUpperCase()));
  if (!g) throw new AppError('NOT_FOUND', 'Código da turma não encontrado.');
  return g;
}

export async function roster(ctx: Ctx, code: string): Promise<RosterDto> {
  const { g, org } = await groupByCode(ctx, code);
  const rows = await ctx.db
    .select()
    .from(children)
    .where(and(eq(children.groupId, g.id), isNull(children.archivedAt)))
    .orderBy(asc(children.name));
  return {
    group: { name: g.name, orgName: org.name, pinRequired: org.pinRequired },
    children: rows.map((c) => ({ id: c.id, name: c.name, avatar: c.avatar, hasPin: !!c.pin })),
  };
}

export async function kidDto(ctx: Ctx, childId: string): Promise<KidDto> {
  const [r] = await ctx.db
    .select({ c: children, orgName: orgs.name, groupName: groups.name })
    .from(children)
    .innerJoin(orgs, eq(orgs.id, children.orgId))
    .leftJoin(groups, eq(groups.id, children.groupId))
    .where(eq(children.id, childId));
  if (!r || r.c.archivedAt) throw new AppError('NOT_FOUND', 'Criança não encontrada.');
  return {
    id: r.c.id,
    name: r.c.name,
    avatar: r.c.avatar,
    age: ageAt(r.c.birthMonth, ctx.clock.now()),
    orgName: r.orgName,
    groupName: r.groupName,
  };
}

export async function issueKidSession(
  ctx: Ctx,
  child: typeof children.$inferSelect,
): Promise<KidLoginResponse> {
  const token = await signKidToken(
    ctx.config.JWT_SECRET,
    { id: child.id, ver: child.tokenVersion },
    ctx.clock.now(),
  );
  return { token, kid: await kidDto(ctx, child.id) };
}

const PIN_MAX_FAILURES = 6;

export async function kidLogin(
  ctx: Ctx,
  b: { code: string; childId: string; pin?: number[] },
  ip: string | null,
): Promise<KidLoginResponse> {
  const { g, org } = await groupByCode(ctx, b.code);
  const [c] = await ctx.db
    .select()
    .from(children)
    .where(and(eq(children.id, b.childId), eq(children.groupId, g.id), isNull(children.archivedAt)));
  if (!c) throw new AppError('NOT_FOUND', 'Criança não encontrada nesta turma.');
  // escola que exige a senha de figuras: sem senha cadastrada, a criança não entra com quaisquer figuras
  if (org.pinRequired && !c.pin)
    throw new AppError(
      'WRONG_PIN',
      'Esta criança ainda não tem senha de figuras. Peça a um adulto para criar.',
    );
  if (c.pin) {
    const key = `pinfail:${c.id}:${ip ?? '-'}`;
    const failures = Number(ctx.store.get(key) ?? 0);
    if (failures >= PIN_MAX_FAILURES)
      throw new AppError('RATE_LIMITED', 'Muitas tentativas. Peça ajuda a um adulto.');
    if (!b.pin || b.pin.join(',') !== c.pin) {
      ctx.store.set(key, String(failures + 1), 5 * 60_000);
      throw new AppError('WRONG_PIN', 'Senha de figuras errada. Tente de novo!');
    }
    ctx.store.del(key);
  }
  return issueKidSession(ctx, c);
}

/** A criança do token, conferindo se o token ainda vale (versão) e se ela não foi arquivada. */
export async function kidFromToken(ctx: Ctx, kid: { id: string; ver: number }) {
  const [c] = await ctx.db.select().from(children).where(eq(children.id, kid.id));
  if (!c || c.archivedAt || c.tokenVersion !== kid.ver)
    throw new AppError('UNAUTHORIZED', 'A criança precisa entrar de novo neste aparelho.');
  return c;
}
