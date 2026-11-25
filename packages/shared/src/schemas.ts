// Contrato front/back: entradas validadas com Zod e DTOs das respostas.
import { z } from 'zod';

import type { AgeBandId } from './catalog';
import type { SkillScore } from './telemetry';
import type { SkillId } from './skills';

// ------------------------------------------------------------------ comuns

export const ACCESS_TOKEN_TTL_S = 15 * 60;
export const REFRESH_TOKEN_TTL_S = 30 * 24 * 3600;
/** A sessão da criança no aparelho (tablet da escola, celular da família) dura 60 dias. */
export const KID_TOKEN_TTL_S = 60 * 24 * 3600;

const name = z.string().trim().min(1, 'Informe o nome.').max(60, 'Nome longo demais.');
const email = z.string().trim().toLowerCase().email('E-mail inválido.').max(160);
const password = z.string().min(8, 'A senha precisa de pelo menos 8 caracteres.').max(200);
/** Mês de nascimento "AAAA-MM": só o necessário para a idade (minimização de dados). */
export const birthMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use o formato AAAA-MM.')
  .refine((v) => {
    const y = Number(v.slice(0, 4));
    return y >= 2005 && y <= 2030;
  }, 'Ano fora do esperado.');

export type Role = 'admin' | 'adult';
export type MemberRole = 'gestor' | 'educador' | 'responsavel';
export type OrgKind = 'school' | 'family' | 'network';

// ------------------------------------------------------------------ auth (adultos)

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });
export const signupSchema = z.object({
  name,
  email,
  password,
  /** Escola (gestor cria turmas e crianças), família (responsável cadastra os filhos) ou só vincular uma criança por código. */
  kind: z.enum(['school', 'family', 'guardian']),
  orgName: z.string().trim().max(80).optional(),
  guardianCode: z.string().trim().toUpperCase().max(12).optional(),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().max(200).default(''),
  newPassword: password,
});

export interface MembershipDto {
  orgId: string;
  orgName: string;
  orgKind: OrgKind;
  role: MemberRole;
}

export interface MeDto {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  memberships: MembershipDto[];
  /** Crianças vinculadas como responsável (por código), de qualquer escola. */
  guardianOf: number;
  /** Aceitou o resumo semanal por e-mail. */
  weeklyEmail: boolean;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  me: MeDto;
}

// ------------------------------------------------------------------ escola / família

export const orgUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  pinRequired: z.boolean().optional(),
});
export const groupInputSchema = z.object({ name: z.string().trim().min(1).max(60) });
export const childInputSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(40),
  birthMonth: birthMonthSchema,
  groupId: z.string().uuid().nullable().optional(),
  avatar: z.string().max(8).optional(),
  /** Senha de figuras: dois índices de PIN_FIGURES, ou null para entrar sem senha. */
  pin: z.array(z.number().int().min(0).max(8)).length(2).nullable().optional(),
});
export const childUpdateSchema = childInputSchema.partial();
export const memberInputSchema = z.object({
  name,
  email,
  password: password.optional(),
  role: z.enum(['gestor', 'educador']),
});
export const linkChildSchema = z.object({ code: z.string().trim().toUpperCase().min(4).max(12) });

export interface OrgDto {
  id: string;
  name: string;
  kind: OrgKind;
  role: MemberRole;
  pinRequired: boolean;
  createdAt: string;
  counts: { groups: number; children: number; members: number };
}

export interface GroupDto {
  id: string;
  orgId: string;
  name: string;
  /** Código que as crianças digitam para entrar. */
  code: string;
  children: number;
}

export interface ChildDto {
  id: string;
  orgId: string;
  groupId: string | null;
  groupName: string | null;
  name: string;
  birthMonth: string;
  age: number;
  avatar: string;
  hasPin: boolean;
  /** Código para um responsável acompanhar a criança (só para quem gerencia). */
  guardianCode?: string;
  lastPlayedAt: string | null;
  sessions: number;
}

export interface MemberDto {
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
}

// ------------------------------------------------------------------ crianças (entrada no aparelho)

export const kidLoginSchema = z.object({
  code: z.string().trim().toUpperCase().min(4).max(12),
  childId: z.string().uuid(),
  pin: z.array(z.number().int().min(0).max(8)).length(2).optional(),
});

export interface RosterDto {
  group: { name: string; orgName: string; pinRequired: boolean };
  children: { id: string; name: string; avatar: string; hasPin: boolean }[];
}

export interface KidDto {
  id: string;
  name: string;
  avatar: string;
  age: number;
  orgName: string;
  groupName: string | null;
}

export interface KidLoginResponse {
  token: string;
  kid: KidDto;
}

// ------------------------------------------------------------------ telemetria

const count = z.number().int().min(0).max(100_000);

/** Uma resposta num jogo de conteúdo: a base do domínio por objetivo. */
export const itemResultSchema = z.object({
  objective: z.string().min(1).max(60),
  /** Identifica o item (ex.: "soma:3+4"), para achar os conteúdos com mais erros. */
  item: z.string().min(1).max(80),
  /** Acertou de primeira. */
  correct: z.boolean(),
  tries: z.number().int().min(1).max(20),
  /** Tempo até a primeira resposta. */
  ms: z.number().int().min(0).max(600_000),
  hints: z.number().int().min(0).max(3),
  /** Erro típico da primeira resposta errada (ERROR_TAGS). */
  error: z.string().max(40).nullable().default(null),
});
export type ItemResult = z.infer<typeof itemResultSchema>;

export const sessionInputSchema = z.object({
  /** Gerado no aparelho: reenviar a mesma partida não duplica. */
  id: z.string().uuid(),
  gameId: z.string().min(1).max(40),
  startedAt: z.string().datetime(),
  /** Tempo jogando de verdade (sem pausas), em ms. */
  durationMs: z
    .number()
    .int()
    .min(0)
    .max(4 * 3600_000),
  result: z.enum(['win', 'over', 'quit']),
  score: z.number().finite().min(-1e9).max(1e9),
  level: z.number().int().min(1).max(999),
  /** Métrica principal (pontos, segundos ou metros), se o jogo informou. */
  value: z.number().finite().min(0).max(1e9).nullable(),
  events: z.object({
    hit: count,
    combo: count,
    missed: count,
    lifeLost: count,
    struck: count,
    levelUp: count,
    record: count,
  }),
  metrics: z
    .record(z.string().max(40), z.number().finite())
    .refine((m) => Object.keys(m).length <= 30, 'Métricas demais.')
    .default({}),
  mode: z.string().max(40).nullable().default(null),
  device: z.enum(['touch', 'mouse', 'keyboard']),
  lang: z.enum(['pt-BR', 'en', 'es']).default('pt-BR'),
  /** Respostas item a item (jogos de conteúdo). */
  items: z.array(itemResultSchema).max(200).default([]),
});
export type SessionInput = z.infer<typeof sessionInputSchema>;

export const sessionBatchSchema = z.object({ sessions: z.array(sessionInputSchema).min(1).max(50) });
/** Partidas sem criança identificada (visitante): só a idade informada, para a distribuição por faixa etária. */
export const guestBatchSchema = sessionBatchSchema.extend({ ageYears: z.number().int().min(3).max(12) });

// ------------------------------------------------------------------ painéis

export interface SessionDto {
  id: string;
  gameId: string;
  startedAt: string;
  durationMs: number;
  result: 'win' | 'over' | 'quit';
  score: number;
  value: number | null;
  level: number;
  performance: number | null;
}

export interface ChildReportDto {
  child: ChildDto;
  profile: SkillScore[];
  strengths: SkillId[];
  needs: SkillId[];
  unexplored: SkillId[];
  /** Média da mesma faixa etária na escola, por habilidade (comparação). */
  peers: Partial<Record<SkillId, number>>;
  recommendations: { skill: SkillId; games: string[] }[];
  activity: { day: string; sessions: number; minutes: number }[];
  games: {
    gameId: string;
    sessions: number;
    best: number | null;
    avgPerformance: number | null;
    lastAt: string;
  }[];
  recent: SessionDto[];
  totals: { sessions: number; minutes: number; days: number };
}

export interface GroupReportDto {
  group: GroupDto;
  /** Média da turma por habilidade. */
  averages: Partial<Record<SkillId, number>>;
  children: {
    child: ChildDto;
    profile: SkillScore[];
    strengths: SkillId[];
    needs: SkillId[];
    minutes: number;
  }[];
}

export interface OrgOverviewDto {
  org: OrgDto;
  days: number;
  kpis: {
    children: number;
    activeChildren: number;
    sessions: number;
    minutes: number;
    avgMinutesPerChild: number;
  };
  averages: Partial<Record<SkillId, number>>;
  /** Linha por turma, coluna por habilidade. */
  heatmap: {
    groupId: string;
    groupName: string;
    children: number;
    scores: Partial<Record<SkillId, number>>;
  }[];
  byAge: { band: AgeBandId; children: number; scores: Partial<Record<SkillId, number>> }[];
  /** Crianças com alguma habilidade bem abaixo (nota < 35 com dados suficientes). */
  attention: {
    childId: string;
    name: string;
    groupName: string | null;
    age: number;
    skills: { skill: SkillId; score: number }[];
  }[];
  highlights: {
    childId: string;
    name: string;
    groupName: string | null;
    age: number;
    skills: { skill: SkillId; score: number }[];
  }[];
  activity: { day: string; sessions: number; minutes: number; children: number }[];
  topGames: { gameId: string; sessions: number; minutes: number; children: number }[];
}

export interface AdminOverviewDto {
  orgs: { id: string; name: string; kind: OrgKind; children: number; sessions: number; createdAt: string }[];
  totals: { users: number; orgs: number; children: number; sessions: number; guestSessions: number };
  games: { gameId: string; sessions: number; minutes: number }[];
}

/** Respostas a "isso combina com o que você vê?": combina, sabe menos, sabe mais. */
export type VerdictCounts = { agree: number; lower: number; higher: number };

/** Piloto: o degrau calculado pelo portal comparado com a avaliação de quem ensina. */
export interface PilotReportDto {
  total: VerdictCounts;
  /** Pessoas que responderam e crianças avaliadas. */
  people: number;
  children: number;
  /** Por degrau que o painel mostrava (null = resposta anterior ao registro do degrau). */
  byLevel: { level: string | null; counts: VerdictCounts }[];
  /** Objetivos com 3 ou mais respostas, do que mais discorda ao que mais combina. */
  objectives: { objective: string; counts: VerdictCounts }[];
  orgs: { id: string; name: string; counts: VerdictCounts }[];
}
