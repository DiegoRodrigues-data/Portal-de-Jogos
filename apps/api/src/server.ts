import { buildApp } from './app';
import { loadConfig, loadDotEnv } from './config';
import { ensureAdmin, seedDemo } from './db/bootstrap';
import { createDb } from './db/client';
import { SystemClock } from './lib/clock';

loadDotEnv();
const config = loadConfig();
const clock = new SystemClock();
const dbHandle = await createDb({ url: config.DATABASE_URL, pgliteDir: config.PGLITE_DIR ?? '.data/pglite' });
await dbHandle.migrate();
await ensureAdmin(dbHandle.db, config);
const { app, ctx } = await buildApp({ config, dbHandle, clock });
if (config.SEED_DEMO) await seedDemo(ctx, (m) => app.log.info(m));

await app.listen({ port: config.PORT, host: config.HOST });
app.log.info(`API GuaráGames em http://${config.HOST}:${config.PORT} (db=${dbHandle.kind})`);

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  app.log.info(`Recebido ${signal}; encerrando com segurança...`);
  await app.close();
  await dbHandle.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
