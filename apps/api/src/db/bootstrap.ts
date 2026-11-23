// Conta de administração e dados de demonstração (banco vazio).
import { randomUUID } from 'node:crypto';
import {
  ageAt,
  ageBand,
  AVATARS,
  expectedFor,
  GAME_BY_ID,
  gamesForAge,
  sessionPerformance,
  SKILLS,
  type GameMeta,
  type SkillId,
} from '@portal/shared';
import { eq, sql } from 'drizzle-orm';
import type { Config } from '../config';
import type { Ctx } from '../context';
import { hashPassword } from '../lib/crypto';
import { createChild, createGroup } from '../modules/orgs/service';
import type { Db } from './client';
import { updateMastery } from '../modules/learning/service';
import {
  assignments,
  guardianLinks,
  itemAttempts,
  memberships,
  notes,
  orgs,
  sessions,
  users,
} from './schema';

/** Garante a conta de administração da plataforma (senha só na variável de ambiente). */
export async function ensureAdmin(db: Db, cfg: Config) {
  const [u] = await db.select().from(users).where(eq(users.email, cfg.ADMIN_EMAIL));
  if (u) {
    if (!u.roles.includes('admin'))
      await db
        .update(users)
        .set({ roles: [...u.roles, 'admin'] })
        .where(eq(users.id, u.id));
    return u.id;
  }
  const [c] = await db
    .insert(users)
    .values({ email: cfg.ADMIN_EMAIL, name: 'Administração', roles: ['adult', 'admin'] })
    .returning();
  return c!.id;
}

/** Senha das contas de educadora e responsável da demonstração. */
export const DEMO_PASSWORD = 'guara12345';
/** Conta da gestora da demonstração (login pedido pelo dono do projeto). */
export const DEMO_GESTOR = { email: 'gestor@gestor.com', password: 'gestor123456' };
export const DEMO = {
  gestor: DEMO_GESTOR.email,
  educadora: 'educadora@guaragames.local',
  familia: 'familia@guaragames.local',
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KIDS: Record<string, string[]> = {
  'Infantil 5 anos': [
    'Alice',
    'Bento',
    'Cecília',
    'Davi',
    'Elisa',
    'Francisco',
    'Helena',
    'Theo',
    'Lara',
    'Miguel',
  ],
  '2º ano': [
    'Arthur',
    'Beatriz',
    'Caio',
    'Duda',
    'Enzo',
    'Gabriela',
    'Heitor',
    'Isadora',
    'João',
    'Laura',
    'Noah',
  ],
  '4º ano': [
    'Ana',
    'Bernardo',
    'Clara',
    'Gael',
    'Giovanna',
    'Lucas',
    'Manuela',
    'Pedro',
    'Rafaela',
    'Samuel',
    'Valentina',
  ],
};
const BIRTH_YEAR: Record<string, number> = { 'Infantil 5 anos': 2021, '2º ano': 2018, '4º ano': 2016 };

/**
 * Partidas simuladas de uma criança nos últimos 60 dias: cada uma tem uma "aptidão" por
 * habilidade, e o resultado de cada partida sai dela (com ruído e, para algumas, evolução).
 * Os números passam pelo mesmo cálculo da telemetria real.
 */
function simulate(rng: () => number, childId: string, orgId: string, birthMonth: string, now: number) {
  const DAY = 86_400_000;
  const base = 0.3 + rng() * 0.35;
  const ability = Object.fromEntries(
    SKILLS.map((s) => [s, Math.min(0.92, Math.max(0.08, base + (rng() - 0.5) * 0.6))]),
  ) as Record<SkillId, number>;
  const growth = rng() < 0.4 ? 0.15 + rng() * 0.15 : 0;
  const rows: (typeof sessions.$inferInsert)[] = [];
  const items: (typeof itemAttempts.$inferInsert)[] = [];
  const activeChance = 0.25 + rng() * 0.45;
  for (let d = 59; d >= 0; d--) {
    if (rng() > activeChance) continue;
    const day = now - d * DAY;
    const age = ageAt(birthMonth, day);
    const games = gamesForAge(age);
    const n = 1 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      const game: GameMeta = games[Math.floor(rng() * games.length)]!;
      let wsum = 0;
      let p = 0;
      for (const [s, w] of Object.entries(game.skills)) {
        p += w! * ability[s as SkillId];
        wsum += w!;
      }
      p = p / wsum + growth * (1 - d / 60) + (rng() - 0.5) * 0.18;
      p = Math.min(0.95, Math.max(0.05, p));
      const ratio = -Math.log(1 - p) / 1.2;
      const expected = expectedFor(game, age);
      const quit = rng() < 0.08;
      const win = game.primary === 'time' ? !quit : rng() < p * 0.5;
      const value =
        game.primary === 'time'
          ? win
            ? Math.round(expected / Math.max(0.1, ratio))
            : null
          : Math.round(expected * ratio);
      const total = 8 + Math.floor(rng() * 30);
      const acc = Math.min(1, Math.max(0, p + (rng() - 0.5) * 0.2));
      const hit = Math.round(total * acc);
      const miss = total - hit;
      const events = {
        hit,
        combo: Math.floor(hit / 6),
        missed: Math.ceil(miss / 2),
        lifeLost: Math.floor(miss / 2),
        struck: 0,
        levelUp: Math.floor(p * 4),
        record: 0,
      };
      const result = quit ? 'quit' : win ? 'win' : 'over';
      const durationMs = Math.round((60 + rng() * 300) * 1000);
      const startedAt = day - Math.floor(rng() * 6 * 3600_000) - 2 * 3600_000;
      const score = game.primary === 'score' ? (value ?? 0) : Math.round(p * 1000);
      const ageMonths = age * 12 + 6;
      const id = randomUUID();
      // jogo de conteúdo: respostas item a item (acertam mais com o tempo, às vezes com dica)
      if (game.objectives?.length) {
        const k = 5 + Math.floor(rng() * 4);
        for (let j = 0; j < k; j++) {
          const correct = rng() < Math.min(0.95, p + 0.12);
          items.push({
            sessionId: id,
            childId,
            orgId,
            gameId: game.id,
            objective: game.objectives[Math.floor(rng() * game.objectives.length)]!,
            item: `${game.id}:${Math.floor(rng() * 25)}`,
            correct,
            tries: correct ? 1 : 2,
            ms: Math.round(2500 + rng() * 6000),
            hints: rng() < 0.12 ? 1 : 0,
            error: correct ? null : rng() < 0.5 ? DEMO_ERRORS[Math.floor(rng() * DEMO_ERRORS.length)]! : null,
            at: new Date(startedAt + j * 20_000),
          });
        }
      }
      rows.push({
        id,
        childId,
        orgId,
        gameId: game.id,
        startedAt: new Date(startedAt),
        durationMs,
        result,
        score,
        value,
        level: 1 + events.levelUp,
        events,
        metrics: {},
        mode: null,
        device: rng() < 0.6 ? 'touch' : 'mouse',
        lang: GAME_BY_ID[game.id]?.wordLang ?? 'pt-BR',
        ageMonths,
        ageBand: ageBand(age),
        performance: sessionPerformance(
          { gameId: game.id, result: result as 'win', durationMs, score, value, events },
          age,
        ),
        reflection: game.objectives?.length ? 1 + Math.floor(rng() * 3) : null,
      });
    }
  }
  return { rows, items };
}

/** Erros típicos que aparecem nas respostas simuladas. */
const DEMO_ERRORS = [
  'vizinho',
  'contou-a-mais',
  'contou-a-menos',
  'ordem-trocada',
  'silaba-parecida',
  'direcao',
  'padrao-incompleto',
];

/** Banco sem escolas: cria uma escola e uma família de demonstração, com partidas simuladas. */
export async function seedDemo(ctx: Ctx, log: (m: string) => void) {
  const [o] = await ctx.db.select({ n: sql<number>`count(*)::int` }).from(orgs);
  if ((o?.n ?? 0) > 0) return;
  const now = ctx.clock.now();
  const rng = mulberry32(2026);
  const hash = await hashPassword(DEMO_PASSWORD);
  const [gestor] = await ctx.db
    .insert(users)
    .values({
      email: DEMO.gestor,
      name: 'Marina (gestora)',
      passwordHash: await hashPassword(DEMO_GESTOR.password),
    })
    .returning();
  const [educ] = await ctx.db
    .insert(users)
    .values({ email: DEMO.educadora, name: 'Paula (educadora)', passwordHash: hash })
    .returning();
  const [fam] = await ctx.db
    .insert(users)
    .values({ email: DEMO.familia, name: 'Carlos (responsável)', passwordHash: hash })
    .returning();

  const [school] = await ctx.db
    .insert(orgs)
    .values({ name: 'Escola Guará (demonstração)', kind: 'school' })
    .returning();
  await ctx.db.insert(memberships).values([
    { userId: gestor!.id, orgId: school!.id, role: 'gestor' },
    { userId: educ!.id, orgId: school!.id, role: 'educador' },
  ]);
  const rows: (typeof sessions.$inferInsert)[] = [];
  const answers: (typeof itemAttempts.$inferInsert)[] = [];
  const linked: string[] = [];
  const kids: string[] = [];
  let firstGroup: string | null = null;
  for (const [groupName, names] of Object.entries(KIDS)) {
    const g = await createGroup(ctx.db, school!.id, groupName);
    firstGroup ??= g.id;
    for (const [i, name] of names.entries()) {
      const birthMonth = `${BIRTH_YEAR[groupName]! - (i % 3 === 0 ? 1 : 0)}-${String(1 + ((i * 5) % 12)).padStart(2, '0')}`;
      const c = await createChild(ctx, school!.id, {
        name,
        birthMonth,
        groupId: g.id,
        avatar: AVATARS[(i * 7 + groupName.length) % AVATARS.length]!,
      });
      const sim = simulate(rng, c.id, school!.id, birthMonth, now);
      rows.push(...sim.rows);
      answers.push(...sim.items);
      kids.push(c.id);
      if (name === 'Alice' || name === 'Gael') linked.push(c.id);
    }
  }
  const [family] = await ctx.db
    .insert(orgs)
    .values({ name: 'Família Demonstração', kind: 'family' })
    .returning();
  await ctx.db.insert(memberships).values({ userId: fam!.id, orgId: family!.id, role: 'gestor' });
  const home = await createGroup(ctx.db, family!.id, 'Casa');
  const sofia = await createChild(ctx, family!.id, {
    name: 'Sofia',
    birthMonth: '2019-04',
    groupId: home.id,
    avatar: '🦄',
  });
  const simSofia = simulate(rng, sofia.id, family!.id, '2019-04', now);
  rows.push(...simSofia.rows);
  answers.push(...simSofia.items);
  kids.push(sofia.id);
  for (const childId of linked) await ctx.db.insert(guardianLinks).values({ userId: fam!.id, childId });
  for (let i = 0; i < rows.length; i += 500) await ctx.db.insert(sessions).values(rows.slice(i, i + 500));
  for (let i = 0; i < answers.length; i += 500)
    await ctx.db.insert(itemAttempts).values(answers.slice(i, i + 500));
  // domínio por objetivo a partir das respostas simuladas
  for (const childId of kids) {
    const objs = [...new Set(answers.filter((a) => a.childId === childId).map((a) => a.objective))];
    if (objs.length) await updateMastery(ctx, childId, objs);
  }
  // uma tarefa e uma anotação de exemplo
  if (firstGroup) {
    await ctx.db
      .insert(assignments)
      .values({
        orgId: school!.id,
        groupId: firstGroup,
        title: 'Contar objetos até 10',
        objectives: ['mat-contar-10'],
        games: [],
        createdBy: educ!.id,
        createdAt: new Date(now - 3 * 86_400_000),
      });
  }
  if (kids[0])
    await ctx.db
      .insert(notes)
      .values({
        childId: kids[0],
        userId: educ!.id,
        authorName: 'Paula (educadora)',
        text: 'Conta nos dedos e gosta de ajudar os colegas.',
        createdAt: new Date(now - 2 * 86_400_000),
      });
  log(
    `Demonstração criada: ${rows.length} partidas e ${answers.length} respostas simuladas. Entre com ${DEMO_GESTOR.email} / ${DEMO_GESTOR.password}`,
  );
}
