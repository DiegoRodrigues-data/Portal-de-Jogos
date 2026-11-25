import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { inSendWindow, sendWeeklyDigests, weekOf } from '../src/modules/email/service';
import { setupApp } from './helpers';

type App = Awaited<ReturnType<typeof setupApp>>;
let t: App;
const MONDAY_NOON_BRT = Date.UTC(2026, 10, 23, 15);
const H = 3600_000;

beforeAll(async () => {
  t = await setupApp();
});
afterAll(async () => t.close());
beforeEach(() => {
  t.clock.set(MONDAY_NOON_BRT);
  t.mailer.sent.length = 0;
  t.mailer.failFor.clear();
});

async function schoolKid(name: string) {
  const g = await t.signup(`gestor-${randomUUID().slice(0, 6)}@escola.com`, 'school');
  const orgId = g.me.memberships[0].orgId as string;
  const group = (await t.call('GET', `/orgs/${orgId}/groups`, { token: g.token })).body[0];
  const kid = await t.call('POST', `/orgs/${orgId}/children`, {
    token: g.token,
    body: { name, birthMonth: '2019-03', groupId: group.id },
  });
  return kid.body as { id: string; guardianCode: string };
}

async function guardian(email: string, kidName: string, consent = true) {
  const kid = await schoolKid(kidName);
  const p = await t.signup(email, 'guardian', { guardianCode: kid.guardianCode });
  if (consent) await t.call('PUT', '/me/prefs', { token: p.token, body: { weeklyEmail: true } });
  return { ...p, kid };
}

const sentTo = (email: string) => t.mailer.sent.filter((m) => m.to === email);

describe('resumo semanal por e-mail', () => {
  it('semana e horário de envio pelo horário de Brasília', () => {
    expect(weekOf(MONDAY_NOON_BRT)).toBe('2026-11-23');
    // domingo 23h de Brasília = segunda 2h UTC: ainda é a semana anterior
    expect(weekOf(Date.UTC(2026, 10, 23, 2))).toBe('2026-11-16');
    expect(weekOf(Date.UTC(2026, 10, 29, 20))).toBe('2026-11-23');
    expect(inSendWindow(MONDAY_NOON_BRT)).toBe(true);
    expect(inSendWindow(Date.UTC(2026, 10, 23, 10, 59))).toBe(false); // 7h59
    expect(inSendWindow(Date.UTC(2026, 10, 23, 11))).toBe(true); // 8h
    expect(inSendWindow(Date.UTC(2026, 10, 24, 2, 59))).toBe(true); // segunda 23h59
    expect(inSendWindow(Date.UTC(2026, 10, 24, 3))).toBe(false); // terça 0h
  });

  it('manda uma vez por semana só a quem deu o consentimento', async () => {
    await guardian('sim@x.com', 'Bia');
    await guardian('nao@x.com', 'Caio', false);
    await sendWeeklyDigests(t.ctx);
    const [m] = sentTo('sim@x.com');
    expect(m).toBeDefined();
    expect(sentTo('nao@x.com')).toHaveLength(0);
    expect(m!.subject).toBe('A semana de Bia no GuaráGames');
    expect(m!.text).toContain('Bia não brincou no portal nesta semana.');
    expect(m!.html).toContain('/painel/crianca/');
    expect(m!.headers?.['List-Unsubscribe']).toMatch(
      /^<http:\/\/localhost:5173\/api\/email\/unsubscribe\?t=/,
    );
    // de novo na mesma semana: nada
    await sendWeeklyDigests(t.ctx);
    expect(sentTo('sim@x.com')).toHaveLength(1);
    // na outra segunda: sai de novo
    t.clock.advance(7 * 24 * H);
    await sendWeeklyDigests(t.ctx);
    expect(sentTo('sim@x.com')).toHaveLength(2);
  });

  it('fora da segunda-feira (8h–24h de Brasília) não manda, a não ser pelo botão da administração', async () => {
    await guardian('fora@x.com', 'Duda');
    t.clock.advance(-5 * H); // segunda 7h
    expect((await sendWeeklyDigests(t.ctx)).reason).toBe('fora do horário de envio');
    expect(sentTo('fora@x.com')).toHaveLength(0);
    await sendWeeklyDigests(t.ctx, { force: true });
    expect(sentTo('fora@x.com')).toHaveLength(1);
  });

  it('se o servidor de e-mail falha, tenta de novo na próxima rodada', async () => {
    await guardian('falha@x.com', 'Eva');
    t.mailer.failFor.add('falha@x.com');
    const r = await sendWeeklyDigests(t.ctx);
    expect(r.failed).toBeGreaterThanOrEqual(1);
    t.mailer.failFor.clear();
    await sendWeeklyDigests(t.ctx);
    expect(sentTo('falha@x.com')).toHaveLength(1);
  });

  it('família: quem participa da família recebe a semana das crianças dela', async () => {
    const f = await t.signup('familia@x.com', 'family', { orgName: 'Casa' });
    const orgId = f.me.memberships[0].orgId as string;
    const group = (await t.call('GET', `/orgs/${orgId}/groups`, { token: f.token })).body[0];
    for (const name of ['Gabi', 'Hugo'])
      await t.call('POST', `/orgs/${orgId}/children`, {
        token: f.token,
        body: { name, birthMonth: '2020-05', groupId: group.id },
      });
    await t.call('PUT', '/me/prefs', { token: f.token, body: { weeklyEmail: true } });
    await sendWeeklyDigests(t.ctx);
    expect(sentTo('familia@x.com').map((m) => m.subject)).toEqual(['A semana de Gabi e Hugo no GuaráGames']);
  });

  it('cancelar pelo link (sem login) e pelo programa de e-mail; o token não serve para entrar', async () => {
    const p = await guardian('cancela@x.com', 'Iara');
    const preview = await t.call('GET', '/me/weekly-email/preview', { token: p.token });
    expect(preview.status).toBe(200);
    expect(preview.body.html).toContain('Iara');
    await sendWeeklyDigests(t.ctx);
    const header = sentTo('cancela@x.com')[0]!.headers!['List-Unsubscribe']!;
    const token = new URL(header.slice(1, -1)).searchParams.get('t')!;

    expect((await t.call('GET', '/me', { token })).status).toBe(401);
    expect((await t.call('POST', '/email/unsubscribe', { body: { t: 'lixo' } })).status).toBe(400);

    // botão "cancelar inscrição" do programa de e-mail (RFC 8058)
    const res = await t.app.inject({
      method: 'POST',
      url: `/email/unsubscribe?t=${token}`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'List-Unsubscribe=One-Click',
    });
    expect(res.statusCode).toBe(200);
    const me = await t.call('GET', '/me', { token: p.token });
    expect(me.body.weeklyEmail).toBe(false);

    // link do e-mail (página /descadastrar manda o token no corpo)
    await t.call('PUT', '/me/prefs', { token: p.token, body: { weeklyEmail: true } });
    expect((await t.call('POST', '/email/unsubscribe', { body: { t: token } })).status).toBe(200);
    expect((await t.call('GET', '/me', { token: p.token })).body.weeklyEmail).toBe(false);
  });

  it('administração vê a configuração e pode mandar um teste', async () => {
    const admin = await t.call('POST', '/auth/login', {
      body: { email: 'admin@guaragames.local', password: 'admin12345' },
    });
    const token = admin.body.accessToken as string;
    const cfg = await t.call('GET', '/admin/email', { token });
    expect(cfg.body.mailer).toBe('memoria');
    expect(cfg.body.consenting).toBeGreaterThan(0);
    expect((await t.call('POST', '/admin/email/test', { token, body: { to: 'teste@x.com' } })).status).toBe(
      200,
    );
    expect(sentTo('teste@x.com')).toHaveLength(1);
  });
});
