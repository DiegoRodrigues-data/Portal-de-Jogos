// Banco do portal (Postgres em produção, PGlite em dev/test, mesmo código).
// Adultos (gestores, educadores, responsáveis) entram com e-mail e senha; crianças não
// têm conta: pertencem a uma escola ou família e entram no aparelho pelo código da turma.
import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  /** scrypt (lib/crypto.ts); null na conta de administração das variáveis (senha fica fora do banco). */
  passwordHash: text('password_hash'),
  roles: text('roles').array().notNull().default(sql`ARRAY['adult']::text[]`),
  /** active | blocked */
  status: text('status').notNull().default('active'),
  signupIp: text('signup_ip'),
  createdAt: ts('created_at').notNull().defaultNow(),
  lastLoginAt: ts('last_login_at'),
});

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    familyId: uuid('family_id').notNull(),
    expiresAt: ts('expires_at').notNull(),
    revokedAt: ts('revoked_at'),
    replacedBy: uuid('replaced_by'),
    ip: text('ip'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [index('refresh_tokens_user_idx').on(t.userId)],
);

/** Escola ou família. */
export const orgs = pgTable('orgs', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** school | family */
  kind: text('kind').notNull(),
  /** Exige a senha de figuras de toda criança ao entrar no aparelho. */
  pinRequired: boolean('pin_required').notNull().default(false),
  createdAt: ts('created_at').notNull().defaultNow(),
});

/** Adulto numa escola/família: gestor (gerencia tudo), educador (vê os painéis) ou responsável. */
export const memberships = pgTable(
  'memberships',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.orgId] })],
);

/** Turma (na família, "Casa"). O código é o que as crianças digitam no aparelho. */
export const groups = pgTable(
  'groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    code: text('code').notNull().unique(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [index('groups_org_idx').on(t.orgId)],
);

/** Criança: só primeiro nome/apelido, mês de nascimento e avatar (minimização de dados). */
export const children = pgTable(
  'children',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    groupId: uuid('group_id').references(() => groups.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    /** "AAAA-MM" */
    birthMonth: text('birth_month').notNull(),
    avatar: text('avatar').notNull(),
    /** Senha de figuras "a,b" (índices de PIN_FIGURES), ou null. */
    pin: text('pin'),
    /** Código para um responsável acompanhar a criança no painel. */
    guardianCode: text('guardian_code').notNull().unique(),
    /** Sobe para desconectar os aparelhos em que a criança entrou. */
    tokenVersion: integer('token_version').notNull().default(0),
    createdAt: ts('created_at').notNull().defaultNow(),
    archivedAt: ts('archived_at'),
  },
  (t) => [index('children_org_idx').on(t.orgId), index('children_group_idx').on(t.groupId)],
);

export const guardianLinks = pgTable(
  'guardian_links',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.childId] })],
);

/**
 * Partidas (telemetria). `id` vem do aparelho: reenviar não duplica. Sem criança
 * (visitante) só fica a faixa etária, para a distribuição real de cada jogo.
 */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey(),
    childId: uuid('child_id').references(() => children.id, { onDelete: 'cascade' }),
    orgId: uuid('org_id').references(() => orgs.id, { onDelete: 'cascade' }),
    gameId: text('game_id').notNull(),
    startedAt: ts('started_at').notNull(),
    durationMs: integer('duration_ms').notNull(),
    /** win | over | quit */
    result: text('result').notNull(),
    score: real('score').notNull(),
    value: real('value'),
    level: integer('level').notNull().default(1),
    events: jsonb('events').notNull(),
    metrics: jsonb('metrics').notNull().default({}),
    mode: text('mode'),
    device: text('device').notNull(),
    lang: text('lang').notNull().default('pt-BR'),
    /** Idade em meses no dia da partida, e a faixa etária (4-5, 6-7, 8-10). */
    ageMonths: integer('age_months').notNull(),
    ageBand: text('age_band').notNull(),
    /** Desempenho calculado na chegada (0..1); os painéis recalculam com a distribuição atual. */
    performance: real('performance'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('sessions_child_idx').on(t.childId, t.startedAt),
    index('sessions_org_idx').on(t.orgId, t.startedAt),
    index('sessions_game_band_idx').on(t.gameId, t.ageBand),
  ],
);

/** Registro de ações administrativas (quem criou/excluiu o quê). */
export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id'),
  orgId: uuid('org_id'),
  action: text('action').notNull(),
  detail: jsonb('detail'),
  createdAt: ts('created_at').notNull().defaultNow(),
});
