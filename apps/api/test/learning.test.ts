import { randomUUID } from 'node:crypto';
import type { SessionInput } from '@portal/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setupApp } from './helpers';

let t: Awaited<ReturnType<typeof setupApp>>;
beforeAll(async () => {
  t = await setupApp();
});
afterAll(async () => t.close());

const DAY = 86_400_000;

/** Partida do Conta Bolhas com respostas item a item. */
const learnSession = (
  answers: { correct: boolean; hints?: number; ms?: number; error?: string }[],
  daysAgo = 0,
): SessionInput => ({
  id: randomUUID(),
  gameId: 'conta-bolhas',
  startedAt: new Date(t.clock.now() - daysAgo * DAY - 3600_000).toISOString(),
  durationMs: 120_000,
  result: 'win',
  score: 70,
  level: 2,
  value: 70,
  events: {
    hit: answers.filter((a) => a.correct).length,
    combo: 0,
    missed: answers.filter((a) => !a.correct).length,
    lifeLost: 0,
    struck: 0,
    levelUp: 0,
    record: 0,
  },
  metrics: { reflection: 2 },
  mode: 'nivel',
  device: 'touch',
  lang: 'pt-BR',
  items: answers.map((a, i) => ({
    objective: 'mat-contar-10',
    item: `contar:${i + 1}`,
    correct: a.correct,
    tries: a.correct ? 1 : 2,
    ms: a.ms ?? 3000,
    hints: a.hints ?? 0,
    error: a.error ?? null,
  })),
});

async function school() {
  const g = await t.signup(`gestor-${randomUUID().slice(0, 6)}@escola.com`, 'school', {
    orgName: 'Escola Aprender',
  });
  const orgId = g.me.memberships[0].orgId as string;
  const groups = await t.call('GET', `/orgs/${orgId}/groups`, { token: g.token });
  const group = groups.body[0];
  const mk = async (name: string) =>
    (
      await t.call('POST', `/orgs/${orgId}/children`, {
        token: g.token,
        body: { name, birthMonth: '2021-03', groupId: group.id },
      })
    ).body;
  const ana = await mk('Ana');
  const bia = await mk('Bia');
  const login = async (id: string) =>
    (await t.call('POST', '/kids/login', { body: { code: group.code, childId: id } })).body.token as string;
  return { g, orgId, group, ana, bia, anaToken: await login(ana.id), biaToken: await login(bia.id) };
}

describe('aprendizagem por objetivo', () => {
  it('respostas viram domínio; "já sabe" só depois de lembrar em outro dia', async () => {
    const s = await school();
    await t.call('POST', '/telemetry/sessions', {
      token: s.anaToken,
      body: {
        sessions: [
          learnSession(
            [
              { correct: false, error: 'contou-a-mais' },
              { correct: true },
              { correct: true },
              { correct: true },
            ],
            3,
          ),
        ],
      },
    });
    let l = await t.call('GET', `/dash/children/${s.ana.id}/learning`, { token: s.g.token });
    expect(l.status).toBe(200);
    expect(l.body.mastery[0]).toMatchObject({ objective: 'mat-contar-10', level: 'quase' });
    expect(l.body.errors[0]).toMatchObject({ error: 'contou-a-mais', count: 1 });
    await t.call('POST', '/telemetry/sessions', {
      token: s.anaToken,
      body: {
        sessions: [
          learnSession([{ correct: true }, { correct: true }, { correct: true }, { correct: true }], 1),
        ],
      },
    });
    l = await t.call('GET', `/dash/children/${s.ana.id}/learning`, { token: s.g.token });
    expect(l.body.mastery[0].level).toBe('sabe');
    expect(l.body.timeline[0]).toMatchObject({ objective: 'mat-contar-10', toLevel: 'sabe' });
    expect(l.body.sentence).toContain('Ana já sabe contar objetos até 10');
    expect(l.body.reflections.ok).toBe(2);

    const week = await t.call('GET', `/dash/children/${s.ana.id}/week`, { token: s.g.token });
    expect(week.body.daysActive).toBe(2);
    expect(week.body.conquests.length).toBeGreaterThan(0);
    expect(week.body.sentence).toContain('Ana brincou em 2 dias');
  });

  it('reenviar a mesma partida não duplica as respostas', async () => {
    const s = await school();
    const one = learnSession([{ correct: true }, { correct: false }]);
    await t.call('POST', '/telemetry/sessions', { token: s.anaToken, body: { sessions: [one] } });
    await t.call('POST', '/telemetry/sessions', { token: s.anaToken, body: { sessions: [one] } });
    const l = await t.call('GET', `/dash/children/${s.ana.id}/learning`, { token: s.g.token });
    expect(l.body.mastery[0].attempts).toBe(2);
  });

  it('partida tocando ao acaso fica fora do domínio', async () => {
    const s = await school();
    const noise = learnSession(Array.from({ length: 8 }, (_, i) => ({ correct: i === 0, ms: 250 })));
    await t.call('POST', '/telemetry/sessions', { token: s.anaToken, body: { sessions: [noise] } });
    const l = await t.call('GET', `/dash/children/${s.ana.id}/learning`, { token: s.g.token });
    expect(l.body.mastery).toHaveLength(0);
  });

  it('mapa da turma sugere grupo de reforço e mostra os erros mais comuns', async () => {
    const s = await school();
    for (const tok of [s.anaToken, s.biaToken]) {
      await t.call('POST', '/telemetry/sessions', {
        token: tok,
        body: {
          sessions: [
            learnSession([
              { correct: false, error: 'contou-a-menos' },
              { correct: false, error: 'contou-a-menos' },
              { correct: true },
            ]),
          ],
        },
      });
    }
    const m = await t.call('GET', `/dash/groups/${s.group.id}/map`, { token: s.g.token });
    expect(m.status).toBe(200);
    expect(m.body.objectives).toEqual(['mat-contar-10']);
    expect(m.body.groups[0]).toMatchObject({ objective: 'mat-contar-10', level: 'aprendendo' });
    expect(m.body.groups[0].childIds).toHaveLength(2);
    expect(m.body.topErrors[0]).toMatchObject({ error: 'contou-a-menos', count: 4, children: 2 });
  });

  it('tarefa da turma aparece para a criança e conta as partidas', async () => {
    const s = await school();
    const r = await t.call('POST', `/groups/${s.group.id}/assignments`, {
      token: s.g.token,
      body: { title: 'Contar até 10', objectives: ['mat-contar-10'] },
    });
    expect(r.status).toBe(200);
    // partida 1 h depois da criação da tarefa
    await t.call('POST', '/telemetry/sessions', {
      token: s.anaToken,
      body: { sessions: [learnSession([{ correct: true }], -2 / 24)] },
    });
    const mine = await t.call('GET', '/kids/me/assignments', { token: s.anaToken });
    expect(mine.body[0]).toMatchObject({ title: 'Contar até 10', mine: 1 });
    const m = await t.call('GET', `/dash/groups/${s.group.id}/map`, { token: s.g.token });
    expect(m.body.assignments[0].done).toEqual([{ childId: s.ana.id, sessions: 1 }]);
  });

  it('anotações e "isso combina?" são só da equipe; responsável não vê', async () => {
    const s = await school();
    expect(
      (
        await t.call('POST', `/children/${s.ana.id}/notes`, {
          token: s.g.token,
          body: { text: 'Conta nos dedos.' },
        })
      ).status,
    ).toBe(200);
    expect((await t.call('GET', `/children/${s.ana.id}/notes`, { token: s.g.token })).body[0].text).toBe(
      'Conta nos dedos.',
    );
    expect(
      (
        await t.call('PUT', `/dash/children/${s.ana.id}/mastery/mat-contar-10`, {
          token: s.g.token,
          body: { verdict: 'higher' },
        })
      ).status,
    ).toBe(200);
    const p = await t.signup(`mae-${randomUUID().slice(0, 4)}@x.com`, 'guardian', {
      guardianCode: s.ana.guardianCode,
    });
    expect((await t.call('GET', `/children/${s.ana.id}/notes`, { token: p.token })).status).toBe(403);
    expect((await t.call('GET', `/dash/children/${s.ana.id}/week`, { token: p.token })).status).toBe(200);
    expect(
      (await t.call('PUT', `/children/${s.ana.id}/limit`, { token: p.token, body: { dailyLimitMin: 30 } }))
        .status,
    ).toBe(200);
    const kid = await t.call('GET', '/kids/me/learning', { token: s.anaToken });
    expect(kid.body.dailyLimitMin).toBe(30);
  });

  it('visão da escola, planilha e rede', async () => {
    const s = await school();
    await t.call('POST', '/telemetry/sessions', {
      token: s.anaToken,
      body: { sessions: [learnSession([{ correct: true }, { correct: true }])] },
    });
    const o = await t.call('GET', `/dash/orgs/${s.orgId}/learning`, { token: s.g.token });
    expect(o.body.totals).toMatchObject({ children: 2, activeWeek: 1 });
    expect(o.body.coverage.find((c: { skill: string }) => c.skill === 'matematica').worked).toBe(1);
    expect(o.body.sentence).toContain('1 de 2 crianças brincaram');
    const raw = await t.app.inject({
      method: 'GET',
      url: `/dash/orgs/${s.orgId}/export.csv`,
      headers: { authorization: `Bearer ${s.g.token}` },
    });
    expect(raw.headers['content-type']).toContain('text/csv');
    expect(raw.body).toContain('crianca;turma;idade');
    const admin = (
      await t.call('POST', '/auth/login', {
        body: { email: 'admin@guaragames.local', password: 'admin12345' },
      })
    ).body.accessToken;
    const net = await t.call('POST', '/admin/networks', { token: admin, body: { name: 'Rede Cerrado' } });
    await t.call('PUT', `/admin/orgs/${s.orgId}/network`, { token: admin, body: { parentId: net.body.id } });
    const view = await t.call('GET', `/dash/networks/${net.body.id}`, { token: admin });
    expect(view.body.schools[0]).toMatchObject({ orgId: s.orgId, children: 2 });
  });

  it('nível e revisão sincronizam entre aparelhos (vale o mais novo); partida a dois fica fora da nota', async () => {
    const s = await school();
    const put = (updatedAt: number, level: number) =>
      t.call('PUT', '/kids/me/learn-memory/conta-bolhas', {
        token: s.anaToken,
        body: { data: { level, review: [], plays: 1 }, updatedAt },
      });
    expect((await put(2000, 3)).body.kept).toBe('device');
    expect((await put(1000, 1)).body.kept).toBe('server');
    const m = await t.call('GET', '/kids/me/learn-memory', { token: s.anaToken });
    expect(m.body['conta-bolhas'].data.level).toBe(3);
    const duo = { ...learnSession([{ correct: true }]), mode: 'dois-jogadores' };
    await t.call('POST', '/telemetry/sessions', { token: s.anaToken, body: { sessions: [duo] } });
    const l = await t.call('GET', `/dash/children/${s.ana.id}/learning`, { token: s.g.token });
    expect(l.body.mastery).toHaveLength(0);
    const w = await t.call('GET', `/dash/children/${s.ana.id}/week`, { token: s.g.token });
    expect(w.body.effort).toMatchObject({ quits: 0, finished: 1 });
    expect(l.body.evolution.now.sabe).toBe(0);
  });

  it('piloto: a administração vê se o degrau calculado combina com a professora', async () => {
    const s = await school();
    await t.call('POST', '/telemetry/sessions', {
      token: s.anaToken,
      body: { sessions: [learnSession([{ correct: true }, { correct: false }, { correct: true }])] },
    });
    const put = (child: string, objective: string, verdict: string | null) =>
      t.call('PUT', `/dash/children/${child}/mastery/${objective}`, { token: s.g.token, body: { verdict } });
    await put(s.ana.id, 'mat-contar-10', 'agree');
    await put(s.bia.id, 'mat-contar-10', 'lower');
    await put(s.bia.id, 'mat-sequencia-20', 'higher');
    await put(s.bia.id, 'mat-sequencia-20', null); // desfez
    const admin = await t.call('POST', '/auth/login', {
      body: { email: 'admin@guaragames.local', password: 'admin12345' },
    });
    const token = admin.body.accessToken as string;
    expect((await t.call('GET', '/admin/pilot', { token: s.g.token })).status).toBe(403);
    const r = await t.call('GET', '/admin/pilot', { token });
    expect(r.status).toBe(200);
    const mine = r.body.orgs.find((o: { id: string }) => o.id === s.orgId);
    expect(mine.counts).toEqual({ agree: 1, lower: 1, higher: 0 });
    // o degrau que o painel mostrava fica guardado: Ana já tinha respostas, Bia ainda não tinha começado
    const levels = r.body.byLevel.map((b: { level: string | null }) => b.level);
    expect(levels).toContain('nao-iniciado');
    expect(levels.some((l: string | null) => l === 'aprendendo' || l === 'quase')).toBe(true);
  });
});
