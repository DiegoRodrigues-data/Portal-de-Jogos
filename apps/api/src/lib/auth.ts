// Tokens de acesso. Adultos: JWT de 15 min (renovado pelo cookie de refresh). Crianças:
// JWT de 60 dias guardado no aparelho, invalidado ao subir `children.token_version`.
import { AppError, ACCESS_TOKEN_TTL_S, KID_TOKEN_TTL_S, type Role } from '@portal/shared';
import type { FastifyRequest } from 'fastify';
import { jwtVerify, SignJWT } from 'jose';

export interface AuthUser {
  id: string;
  roles: Role[];
}

export interface AuthKid {
  id: string;
  ver: number;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthUser | null;
    kid: AuthKid | null;
    tokenError: boolean;
  }
}

const enc = (s: string) => new TextEncoder().encode(s);
const ISSUER = 'guaragames';

export async function signAccessToken(secret: string, user: AuthUser, now: number): Promise<string> {
  return new SignJWT({ roles: user.roles, typ: 'adult' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt(Math.floor(now / 1000))
    .setExpirationTime(Math.floor(now / 1000) + ACCESS_TOKEN_TTL_S)
    .setIssuer(ISSUER)
    .sign(enc(secret));
}

export async function signKidToken(secret: string, kid: AuthKid, now: number): Promise<string> {
  return new SignJWT({ typ: 'kid', ver: kid.ver })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(kid.id)
    .setIssuedAt(Math.floor(now / 1000))
    .setExpirationTime(Math.floor(now / 1000) + KID_TOKEN_TTL_S)
    .setIssuer(ISSUER)
    .sign(enc(secret));
}

export async function verifyToken(
  secret: string,
  token: string,
  now: number,
): Promise<{ user?: AuthUser; kid?: AuthKid }> {
  const { payload } = await jwtVerify(token, enc(secret), { issuer: ISSUER, currentDate: new Date(now) });
  if (!payload.sub) throw new Error('sub ausente');
  if (payload.typ === 'kid') return { kid: { id: payload.sub, ver: Number(payload.ver ?? 0) } };
  if (payload.typ !== 'adult') throw new Error('token de outro tipo');
  return { user: { id: payload.sub, roles: (payload.roles as Role[]) ?? ['adult'] } };
}

export function requireAuth(req: FastifyRequest): AuthUser {
  if (!req.user)
    throw new AppError(
      'UNAUTHORIZED',
      req.tokenError ? 'Sessão expirada.' : 'É preciso entrar na sua conta.',
    );
  return req.user;
}

export function requireAdmin(req: FastifyRequest): AuthUser {
  const u = requireAuth(req);
  if (!u.roles.includes('admin')) throw new AppError('FORBIDDEN', 'Permissão insuficiente.');
  return u;
}

export function requireKid(req: FastifyRequest): AuthKid {
  if (!req.kid) throw new AppError('UNAUTHORIZED', 'A criança precisa entrar de novo neste aparelho.');
  return req.kid;
}
