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
  roles: text('roles')
    .array()
    .notNull()
    .default(sql`ARRAY['adult']::text[]`),
  /** active | blocked */
  status: text('status').notNull().default('active'),
  signupIp: text('signup_ip'),
  /** Aceitou receber o resumo semanal por e-mail (consentimento; o envio usa o SMTP de `SMTP_URL`). */
  weeklyEmail: boolean('weekly_email').notNull().default(false),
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
  (t) => [index('refresh_tokens_user_idx').on(t.userId), index('refresh_tokens_family_idx').on(t.familyId)],
);

/** Escola ou família. */
export const orgs = pgTable('orgs', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** school | family */
  kind: text('kind').notNull(),
  /** Exige a senha de figuras de toda criança ao entrar no aparelho. */
  pinRequired: boolean('pin_required').notNull().default(false),
  /** Rede de escolas a que a escola pertence (outra org com kind = 'network'). */
  parentId: uuid('parent_id'),
  /** Minutos de jogo por dia antes do aviso de pausa (padrão para as crianças da escola/família). */
  dailyLimitMin: integer('daily_limit_min'),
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
    /** Minutos de jogo por dia antes do aviso de pausa (sobrepõe o da escola/família). */
    dailyLimitMin: integer('daily_limit_min'),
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
  (t) => [
    primaryKey({ columns: [t.userId, t.childId] }),
    // apagar a criança (cascade) e listar os responsáveis dela
    index('guardian_links_child_idx').on(t.childId),
  ],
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
    /** Partida que não mede (tocou ao acaso): fora da nota e do domínio. */
    noise: boolean('noise').notNull().default(false),
    /** "Como foi?" no fim dos jogos de conteúdo: 1 fácil, 2 mais ou menos, 3 difícil. */
    reflection: integer('reflection'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('sessions_child_idx').on(t.childId, t.startedAt),
    index('sessions_org_idx').on(t.orgId, t.startedAt),
    index('sessions_game_band_idx').on(t.gameId, t.ageBand),
  ],
);

/**
 * Respostas item a item dos jogos de conteúdo (base do domínio por objetivo). Guardadas
 * por 12 meses (tarefa diária apaga as antigas); o domínio resumido fica em `mastery`.
 */
export const itemAttempts = pgTable(
  'item_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    orgId: uuid('org_id').notNull(),
    gameId: text('game_id').notNull(),
    objective: text('objective').notNull(),
    item: text('item').notNull(),
    correct: boolean('correct').notNull(),
    tries: integer('tries').notNull(),
    ms: integer('ms').notNull(),
    hints: integer('hints').notNull(),
    error: text('error'),
    at: ts('at').notNull(),
  },
  (t) => [
    index('attempts_child_obj_idx').on(t.childId, t.objective, t.at),
    // apagar partidas (cascade) sem varrer a tabela inteira a cada partida
    index('attempts_session_idx').on(t.sessionId),
    index('attempts_org_idx').on(t.orgId, t.at),
  ],
);

/** Domínio atual de cada criança em cada objetivo (recalculado a cada partida). */
export const mastery = pgTable(
  'mastery',
  {
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    objective: text('objective').notNull(),
    level: text('level').notNull(),
    attempts: integer('attempts').notNull(),
    accuracy: real('accuracy'),
    cleanDays: integer('clean_days').notNull().default(0),
    lastAt: ts('last_at'),
    /** Quando chegou a "já sabe" pela primeira vez. */
    reachedAt: ts('reached_at'),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.childId, t.objective] })],
);

/** Mudanças de degrau (linha do tempo de conquistas). */
export const masteryEvents = pgTable(
  'mastery_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    objective: text('objective').notNull(),
    fromLevel: text('from_level').notNull(),
    toLevel: text('to_level').notNull(),
    at: ts('at').notNull(),
  },
  (t) => [index('mastery_events_child_idx').on(t.childId, t.at)],
);

/** "Isso combina com o que você vê?": o professor confirma ou corrige o domínio calculado. */
export const masteryFeedback = pgTable(
  'mastery_feedback',
  {
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    objective: text('objective').notNull(),
    userId: uuid('user_id').notNull(),
    /** agree | lower | higher (a criança sabe menos / mais do que o painel diz) */
    verdict: text('verdict').notNull(),
    /** Degrau que o painel mostrava quando a pessoa respondeu (para o relatório do piloto). */
    level: text('level'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.childId, t.objective, t.userId] })],
);

/**
 * Nível e revisão espaçada de cada jogo de conteúdo, por criança (o motor guarda no
 * aparelho e sincroniza aqui, para valer em qualquer aparelho).
 */
export const learnMemory = pgTable(
  'learn_memory',
  {
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    gameId: text('game_id').notNull(),
    data: jsonb('data').notNull(),
    updatedAt: ts('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.childId, t.gameId] })],
);

/** Anotações do professor na ficha da criança. */
export const notes = pgTable(
  'notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    authorName: text('author_name').notNull(),
    text: text('text').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [index('notes_child_idx').on(t.childId, t.createdAt)],
);

/** Tarefa para a turma: objetivos ou jogos, com prazo. Aparece na missão do dia das crianças. */
export const assignments = pgTable(
  'assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    games: jsonb('games').notNull().default([]),
    objectives: jsonb('objectives').notNull().default([]),
    dueAt: ts('due_at'),
    createdBy: uuid('created_by').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [index('assignments_group_idx').on(t.groupId, t.createdAt)],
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

/** Resumo semanal por e-mail já enviado (um por adulto e semana: reiniciar a API não manda de novo). */
export const weeklyEmails = pgTable(
  'weekly_emails',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Segunda-feira da semana, "AAAA-MM-DD" (horário de Brasília). */
    week: text('week').notNull(),
    sentAt: ts('sent_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.week] })],
);
