import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { ensureAdmin } from '../src/db/bootstrap';
import { createDb } from '../src/db/client';
import { ManualClock } from '../src/lib/clock';
import { MemoryMailer } from '../src/lib/mailer';

/** API com PGlite em memória, relógio manual (segunda, 23/11/2026, 12h de Brasília) e e-mail em memória. */
export async function setupApp() {
  const config = loadConfig({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    MAX_SIGNUPS_PER_IP_PER_DAY: '1000',
  } as never);
  const dbHandle = await createDb({});
  await dbHandle.migrate();
  await ensureAdmin(dbHandle.db, config);
  const clock = new ManualClock(Date.UTC(2026, 10, 23, 15));
  const mailer = new MemoryMailer();
  const { app, ctx } = await buildApp({ config, dbHandle, clock, logger: false, mailer });
  const call = async <T = any>(
    method: string,
    url: string,
    opts: { token?: string; body?: unknown } = {},
  ) => {
    const res = await app.inject({
      method: method as 'GET',
      url,
      headers: { 'x-guara-csrf': '1', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
      ...(opts.body !== undefined ? { payload: opts.body as object } : {}),
    });
    return { status: res.statusCode, body: (res.body ? JSON.parse(res.body) : null) as T, res };
  };
  const signup = async (email: string, kind: 'school' | 'family' | 'guardian', extra: object = {}) => {
    const r = await call('POST', '/auth/signup', {
      body: { name: email.split('@')[0], email, password: 'senha-forte-1', kind, ...extra },
    });
    if (r.status !== 201) throw new Error(JSON.stringify(r.body));
    return { token: r.body.accessToken as string, me: r.body.me };
  };
  return {
    app,
    ctx,
    clock,
    mailer,
    call,
    signup,
    close: async () => {
      await app.close();
      await dbHandle.close();
    },
  };
}
