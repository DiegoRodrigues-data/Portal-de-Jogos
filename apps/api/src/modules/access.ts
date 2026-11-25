// Quem pode ver e gerenciar o quê. Admin da plataforma vê tudo; gestor gerencia a
// escola/família; educador vê os painéis da escola; responsável vê só as crianças
// vinculadas a ele (pelo código do responsável).
import { AppError, type MemberRole } from '@portal/shared';
import { and, eq } from 'drizzle-orm';
import type { Ctx } from '../context';
import { children, guardianLinks, memberships } from '../db/schema';
import type { AuthUser } from '../lib/auth';

export const isAdmin = (u: AuthUser) => u.roles.includes('admin');

export async function orgRole(ctx: Ctx, u: AuthUser, orgId: string): Promise<MemberRole | null> {
  if (isAdmin(u)) return 'gestor';
  const [m] = await ctx.db
    .select({ role: memberships.role })
    .from(memberships)
    .where(and(eq(memberships.userId, u.id), eq(memberships.orgId, orgId)));
  return (m?.role as MemberRole | undefined) ?? null;
}

/** Gestor (ou admin): cria turmas, crianças, educadores; muda configurações. */
export async function assertManage(ctx: Ctx, u: AuthUser, orgId: string) {
  const r = await orgRole(ctx, u, orgId);
  if (r !== 'gestor') throw new AppError('FORBIDDEN', 'Só a gestão pode fazer isso.');
}

/** Gestor ou educador: vê os painéis da escola inteira. */
export async function assertViewOrg(ctx: Ctx, u: AuthUser, orgId: string): Promise<MemberRole> {
  const r = await orgRole(ctx, u, orgId);
  if (r !== 'gestor' && r !== 'educador') throw new AppError('FORBIDDEN', 'Sem acesso a esta escola.');
  return r;
}

/** Ver uma criança: quem vê a escola dela ou um responsável vinculado. Devolve a linha da criança. */
export async function assertViewChild(ctx: Ctx, u: AuthUser, childId: string) {
  const [c] = await ctx.db.select().from(children).where(eq(children.id, childId));
  if (!c) throw new AppError('NOT_FOUND', 'Criança não encontrada.');
  const r = await orgRole(ctx, u, c.orgId);
  if (r === 'gestor' || r === 'educador') return { child: c, manage: r === 'gestor', staff: true };
  const [g] = await ctx.db
    .select({ childId: guardianLinks.childId })
    .from(guardianLinks)
    .where(and(eq(guardianLinks.userId, u.id), eq(guardianLinks.childId, childId)));
  if (!g) throw new AppError('FORBIDDEN', 'Sem acesso a esta criança.');
  return { child: c, manage: false, staff: false };
}
