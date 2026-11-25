// Correções da revisão de 25/11/2026: permissões, sessão, senha de figuras e limites de visitante.
import { randomUUID } from 'node:crypto';
import type { SessionInput } from '@portal/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setupApp } from './helpers';

let t: Awaited<ReturnType<typeof setupApp>>;
beforeAll(async () => {
  t = await setupApp();
});
afterAll(async () => t.close());

async function school() {
  const email = `gestor-${randomUUID().slice(0, 6)}@escola.com`;
  const g = await t.signup(email, 'school');
  const orgId = g.me.memberships[0].orgId as string;
  const group = (await t.call('GET', `/orgs/${orgId}/groups`, { token: g.token })).body[0];
  const kid = (
    await t.call('POST', `/orgs/${orgId}/children`, {
      token: g.token,
      body: { name: 'Ana', birthMonth: '2019-03', groupId: group.id },
    })
  ).body as { id: string; guardianCode: string };
  return { g, email, orgId, group, kid };
}

const cookieOf = (res: { headers: Record<string, unknown> }) =>
  String([res.headers['set-cookie']].flat()[0]).split(';')[0]!;

const session = (): SessionInput => ({
  id: randomUUID(),
  gameId: 'conta-bolhas',
  startedAt: new Date(t.clock.now() - 3600_000).toISOString(),
  durationMs: 60_000,
  result: 'win',
  score: 50,
  level: 1,
  value: 50,
  events: { hit: 5, combo: 0, missed: 1, lifeLost: 0, struck: 0, levelUp: 0, record: 0 },
  metrics: {},
  mode: null,
  device: 'touch',
  lang: 'pt-BR',
  items: [],
});

describe('revisão: permissões e sessão', () => {
  it('trocar a senha encerra as outras sessões, não a atual', async () => {
    const s = await school();
    const login = () =>
      t.app.inject({
        method: 'POST',
        url: '/auth/login',
        headers: { 'x-guara-csrf': '1' },
        payload: { email: s.email, password: 'senha-forte-1' },
      });
    const a = await login();
    const b = await login();
    const res = await t.app.inject({
      method: 'PUT',
      url: '/auth/password',
      headers: { 'x-guara-csrf': '1', authorization: `Bearer ${a.json().accessToken}`, cookie: cookieOf(a) },
      payload: { currentPassword: 'senha-forte-1', newPassword: 'outra-senha-2' },
    });
    expect(res.statusCode).toBe(200);
    const refresh = (r: typeof a) =>
      t.app.inject({
        method: 'POST',
        url: '/auth/refresh',
        headers: { 'x-guara-csrf': '1', cookie: cookieOf(r) },
      });
    expect((await refresh(a)).statusCode).toBe(200);
    expect((await refresh(b)).statusCode).toBe(401);
  });

  it('a família exporta os dados sem as anotações da equipe; a turma não mostra códigos ao educador', async () => {
    const s = await school();
    await t.call('POST', `/children/${s.kid.id}/notes`, { token: s.g.token, body: { text: 'Interna.' } });
    const p = await t.signup(`mae-${randomUUID().slice(0, 4)}@x.com`, 'guardian', {
      guardianCode: s.kid.guardianCode,
    });
    const fam = await t.call('GET', `/children/${s.kid.id}/export`, { token: p.token });
    expect(fam.status).toBe(200);
    expect(fam.body.notes).toBeUndefined();
    const staff = await t.call('GET', `/children/${s.kid.id}/export`, { token: s.g.token });
    expect(staff.body.notes).toHaveLength(1);
    const group = await t.call('GET', `/dash/groups/${s.group.id}`, { token: s.g.token });
    expect(JSON.stringify(group.body)).not.toContain(s.kid.guardianCode);
  });

  it('"desconectar dos aparelhos" vale também para as rotas de aprendizagem da criança', async () => {
    const s = await school();
    const kid = await t.call('POST', '/kids/login', { body: { code: s.group.code, childId: s.kid.id } });
    const token = kid.body.token as string;
    expect((await t.call('GET', '/kids/me/learning', { token })).status).toBe(200);
    await t.call('POST', `/children/${s.kid.id}/logout-devices`, { token: s.g.token });
    for (const url of ['/kids/me/learning', '/kids/me/assignments', '/kids/me/learn-memory'])
      expect((await t.call('GET', url, { token })).status).toBe(401);
  });

  it('escola que exige senha de figuras: criança sem senha não entra', async () => {
    const s = await school();
    const patched = await t.call('PATCH', `/orgs/${s.orgId}`, {
      token: s.g.token,
      body: { name: 'Escola', pinRequired: true },
    });
    expect(patched.status).toBe(200);
    const r = await t.call('POST', '/kids/login', {
      body: { code: s.group.code, childId: s.kid.id, pin: [1, 2] },
    });
    expect(r.body.error.message).toContain('ainda não tem senha de figuras');
    await t.call('PATCH', `/children/${s.kid.id}`, { token: s.g.token, body: { pin: [1, 2] } });
    expect(
      (await t.call('POST', '/kids/login', { body: { code: s.group.code, childId: s.kid.id, pin: [1, 2] } }))
        .status,
    ).toBe(200);
  });

  it('visitante: teto diário de partidas por endereço', async () => {
    let accepted = 0;
    for (let i = 0; i < 5; i++) {
      const r = await t.call('POST', '/telemetry/guest', {
        body: { ageYears: 6, sessions: Array.from({ length: 50 }, session) },
      });
      expect(r.status).toBe(200);
      accepted += r.body.accepted;
    }
    expect(accepted).toBe(200);
  });

  it('id que não é UUID responde 404, não erro interno', async () => {
    const s = await school();
    const r = await t.call('GET', '/dash/children/nao-e-uuid', { token: s.g.token });
    expect(r.status).toBe(404);
  });
});
