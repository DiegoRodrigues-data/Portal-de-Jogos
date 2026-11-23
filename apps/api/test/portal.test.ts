import { randomUUID } from 'node:crypto';
import type { SessionInput } from '@portal/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setupApp } from './helpers';

type App = Awaited<ReturnType<typeof setupApp>>;
let t: App;

beforeAll(async () => {
  t = await setupApp();
});
afterAll(async () => t.close());

const session = (over: Partial<SessionInput> = {}): SessionInput => ({
  id: randomUUID(),
  gameId: 'pega-presente',
  startedAt: new Date(t.clock.now() - 3600_000).toISOString(),
  durationMs: 90_000,
  result: 'over',
  score: 1500,
  level: 3,
  value: 1500,
  events: { hit: 20, combo: 2, missed: 3, lifeLost: 3, struck: 0, levelUp: 2, record: 0 },
  metrics: {},
  mode: null,
  device: 'touch',
  lang: 'pt-BR',
  items: [],
  ...over,
});

async function schoolWithKid() {
  const g = await t.signup(`gestor-${randomUUID().slice(0, 6)}@escola.com`, 'school', {
    orgName: 'Escola Teste',
  });
  const orgId = g.me.memberships[0].orgId as string;
  const groups = await t.call('GET', `/orgs/${orgId}/groups`, { token: g.token });
  const group = groups.body[0];
  const kid = await t.call('POST', `/orgs/${orgId}/children`, {
    token: g.token,
    body: { name: 'Ana', birthMonth: '2019-03', groupId: group.id, pin: [2, 5] },
  });
  expect(kid.status).toBe(201);
  return { g, orgId, group, kid: kid.body };
}

describe('cadastro e acesso', () => {
  it('escola nasce com gestor e uma turma com código', async () => {
    const { g, group } = await schoolWithKid();
    expect(g.me.memberships[0].role).toBe('gestor');
    expect(group.code).toMatch(/^[A-Z2-9]{6}$/);
  });

  it('e-mail repetido é recusado', async () => {
    await t.signup('repetido@x.com', 'family');
    const r = await t.call('POST', '/auth/signup', {
      body: { name: 'x', email: 'repetido@x.com', password: 'senha-forte-1', kind: 'family' },
    });
    expect(r.status).toBe(409);
  });

  it('outra escola não vê os dados', async () => {
    const { orgId, kid } = await schoolWithKid();
    const other = await t.signup('intruso@x.com', 'school');
    expect((await t.call('GET', `/dash/orgs/${orgId}`, { token: other.token })).status).toBe(403);
    expect((await t.call('GET', `/dash/children/${kid.id}`, { token: other.token })).status).toBe(403);
  });

  it('responsável com código vê só a criança dele', async () => {
    const { orgId, kid } = await schoolWithKid();
    const p = await t.signup('mae@x.com', 'guardian', { guardianCode: kid.guardianCode });
    expect(p.me.guardianOf).toBe(1);
    expect((await t.call('GET', `/dash/children/${kid.id}`, { token: p.token })).status).toBe(200);
    expect((await t.call('GET', `/dash/orgs/${orgId}`, { token: p.token })).status).toBe(403);
    const list = await t.call('GET', '/me/children', { token: p.token });
    expect(list.body.map((c: { id: string }) => c.id)).toEqual([kid.id]);
    expect(list.body[0].guardianCode).toBeUndefined();
  });

  it('educador vê os painéis mas não gerencia', async () => {
    const { g, orgId } = await schoolWithKid();
    await t.call('POST', `/orgs/${orgId}/members`, {
      token: g.token,
      body: { name: 'Prof', email: 'prof@x.com', password: 'senha-forte-1', role: 'educador' },
    });
    const login = await t.call('POST', '/auth/login', {
      body: { email: 'prof@x.com', password: 'senha-forte-1' },
    });
    const token = login.body.accessToken;
    expect((await t.call('GET', `/dash/orgs/${orgId}`, { token })).status).toBe(200);
    expect((await t.call('POST', `/orgs/${orgId}/groups`, { token, body: { name: 'X' } })).status).toBe(403);
  });
});

describe('criança no aparelho e telemetria', () => {
  it('entra pelo código da turma com a senha de figuras', async () => {
    const { group, kid } = await schoolWithKid();
    const roster = await t.call('GET', `/kids/groups/${group.code.toLowerCase()}`);
    expect(roster.body.children).toEqual([
      { id: kid.id, name: 'Ana', avatar: expect.any(String), hasPin: true },
    ]);
    expect(
      (await t.call('POST', '/kids/login', { body: { code: group.code, childId: kid.id, pin: [1, 1] } }))
        .status,
    ).toBe(401);
    const ok = await t.call('POST', '/kids/login', {
      body: { code: group.code, childId: kid.id, pin: [2, 5] },
    });
    expect(ok.status).toBe(200);
    expect(ok.body.kid.age).toBe(7);
  });

  it('partidas chegam uma vez só e aparecem no relatório', async () => {
    const { g, group, kid } = await schoolWithKid();
    const { body } = await t.call('POST', '/kids/login', {
      body: { code: group.code, childId: kid.id, pin: [2, 5] },
    });
    const s = session();
    const batch = {
      sessions: [
        s,
        session({ gameId: 'memoria', result: 'win', value: 160, score: 1800 }),
        session({ gameId: 'nao-existe' }),
      ],
    };
    const r1 = await t.call('POST', '/telemetry/sessions', { token: body.token, body: batch });
    expect(r1.body).toEqual({ accepted: 2, ignored: 1 });
    await t.call('POST', '/telemetry/sessions', { token: body.token, body: { sessions: [s] } });
    const rep = await t.call('GET', `/dash/children/${kid.id}`, { token: g.token });
    expect(rep.body.recent).toHaveLength(2);
    const coord = rep.body.profile.find((p: { skill: string }) => p.skill === 'coordenacao');
    expect(coord.score).toBeGreaterThan(0);
    expect(rep.body.totals.sessions).toBe(2);
  });

  it('token de adulto não envia partidas; desconectar aparelhos invalida o da criança', async () => {
    const { g, group, kid } = await schoolWithKid();
    expect(
      (await t.call('POST', '/telemetry/sessions', { token: g.token, body: { sessions: [session()] } }))
        .status,
    ).toBe(401);
    const { body } = await t.call('POST', '/kids/login', {
      body: { code: group.code, childId: kid.id, pin: [2, 5] },
    });
    await t.call('POST', `/children/${kid.id}/logout-devices`, { token: g.token });
    expect(
      (await t.call('POST', '/telemetry/sessions', { token: body.token, body: { sessions: [session()] } }))
        .status,
    ).toBe(401);
  });

  it('visitante manda partidas só com a idade', async () => {
    const r = await t.call('POST', '/telemetry/guest', { body: { ageYears: 6, sessions: [session()] } });
    expect(r.body.accepted).toBe(1);
  });

  it('excluir a criança exige a frase e apaga as partidas', async () => {
    const { g, kid } = await schoolWithKid();
    expect(
      (await t.call('DELETE', `/children/${kid.id}`, { token: g.token, body: { phrase: 'sim' } })).status,
    ).toBe(400);
    expect(
      (
        await t.call('DELETE', `/children/${kid.id}`, {
          token: g.token,
          body: { phrase: 'EXCLUIR DEFINITIVAMENTE' },
        })
      ).status,
    ).toBe(200);
    expect((await t.call('GET', `/children/${kid.id}`, { token: g.token })).status).toBe(404);
  });
});

describe('painel da escola', () => {
  it('mostra turmas, faixas etárias e atividade', async () => {
    const { g, orgId, group, kid } = await schoolWithKid();
    const { body } = await t.call('POST', '/kids/login', {
      body: { code: group.code, childId: kid.id, pin: [2, 5] },
    });
    await t.call('POST', '/telemetry/sessions', {
      token: body.token,
      body: { sessions: [session(), session(), session()] },
    });
    const d = await t.call('GET', `/dash/orgs/${orgId}?days=7`, { token: g.token });
    expect(d.status).toBe(200);
    expect(d.body.kpis).toMatchObject({ children: 1, activeChildren: 1, sessions: 3 });
    expect(d.body.activity).toHaveLength(7);
    expect(d.body.heatmap[0].scores.coordenacao).toBeGreaterThan(0);
    const gr = await t.call('GET', `/dash/groups/${group.id}`, { token: g.token });
    expect(gr.body.children[0].child.name).toBe('Ana');
    // contagem de crianças da turma no cabeçalho
    expect(gr.body.group.children).toBe(1);
  });

  it('admin da plataforma vê o resumo geral', async () => {
    const login = await t.call('POST', '/auth/login', {
      body: { email: 'admin@guaragames.local', password: 'admin12345' },
    });
    const r = await t.call('GET', '/admin/overview', { token: login.body.accessToken });
    expect(r.status).toBe(200);
    expect(r.body.totals.orgs).toBeGreaterThan(0);
  });
});
