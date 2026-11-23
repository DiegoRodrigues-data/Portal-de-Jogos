import type { FastifyBaseLogger } from 'fastify';
import type { Config } from './config';
import type { Db, DbHandle } from './db/client';
import type { Clock } from './lib/clock';
import type { MemoryStore } from './lib/store';

export interface Ctx {
  config: Config;
  db: Db;
  dbHandle: DbHandle;
  store: MemoryStore;
  clock: Clock;
  log: FastifyBaseLogger;
}
