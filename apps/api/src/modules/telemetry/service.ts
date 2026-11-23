// Telemetria: chegada das partidas (lotes do aparelho, idempotentes pelo id) e a
// distribuição real de cada jogo por faixa etária (percentis), que substitui a
// estimativa do catálogo quando há partidas suficientes.
import { ageBand, GAME_BY_ID, GAMES, sessionPerformance, type AgeBandId, type Deciles, type SessionInput } from '@portal/shared';
import { sql } from 'drizzle-orm';
import type { Ctx } from '../../context';
import { sessions } from '../../db/schema';

const DAY = 86_400_000;
const DECILES_TTL_MS = 10 * 60_000;
/** Janela da distribuição real. */
const POPULATION_DAYS = 180;

let cache: { at: number; map: Map<string, Deciles> } | null = null;

export const decileKey = (gameId: string, band: AgeBandId | string) => `${gameId}|${band}`;

/** Percentis 10..90 da métrica principal por jogo e faixa etária (cache de 10 min). */
export async function getDeciles(ctx: Ctx, force = false): Promise<Map<string, Deciles>> {
  const now = ctx.clock.now();
  if (!force && cache && now - cache.at < DECILES_TTL_MS) return cache.map;
  const timeGames = GAMES.filter((g) => g.primary === 'time').map((g) => g.id);
  const res = await ctx.db.execute(sql`
    select game_id, age_band, count(*)::int as n,
      percentile_cont(array[0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9]) within group (order by value) as p
    from ${sessions}
    where value is not null
      and started_at > ${new Date(now - POPULATION_DAYS * DAY).toISOString()}::timestamptz
      and (result <> 'quit' or duration_ms >= 20000)
      and (game_id <> all(${sql.raw(`array[${timeGames.map((g) => `'${g}'`).join(',')}]::text[]`)}) or result = 'win')
    group by game_id, age_band`);
  const rows = (res as unknown as { rows: { game_id: string; age_band: string; n: number; p: (number | string)[] | string }[] }).rows;
  const map = new Map<string, Deciles>();
  for (const r of rows) {
    const p = Array.isArray(r.p) ? r.p.map(Number) : String(r.p).replace(/[{}]/g, '').split(',').map(Number);
    map.set(decileKey(r.game_id, r.age_band), { count: Number(r.n), p });
  }
  cache = { at: now, map };
  return map;
}

export function clearDecilesCache() {
  cache = null;
}

const ageMonthsAt = (birthMonth: string, at: number) => {
  const [y, m] = birthMonth.split('-').map(Number);
  const d = new Date(at);
  return (d.getUTCFullYear() - y!) * 12 + (d.getUTCMonth() + 1 - m!);
};

/**
 * Grava um lote de partidas. Descarta jogo desconhecido e data absurda (no futuro ou
 * com mais de 30 dias, que seria um relógio de aparelho errado). Reenvio não duplica.
 */
export async function ingest(
  ctx: Ctx,
  list: SessionInput[],
  who: { childId: string; orgId: string; birthMonth: string } | { guestAgeYears: number },
): Promise<{ accepted: number; ignored: number }> {
  const now = ctx.clock.now();
  const deciles = await getDeciles(ctx);
  const rows: (typeof sessions.$inferInsert)[] = [];
  for (const s of list) {
    const at = Date.parse(s.startedAt);
    if (!GAME_BY_ID[s.gameId] || !Number.isFinite(at) || at > now + DAY || at < now - 30 * DAY) continue;
    const ageMonths = 'childId' in who ? ageMonthsAt(who.birthMonth, at) : who.guestAgeYears * 12 + 6;
    const years = Math.floor(ageMonths / 12);
    const band = ageBand(years);
    const performance = sessionPerformance(s, years, deciles.get(decileKey(s.gameId, band)));
    rows.push({
      id: s.id,
      childId: 'childId' in who ? who.childId : null,
      orgId: 'childId' in who ? who.orgId : null,
      gameId: s.gameId,
      startedAt: new Date(at),
      durationMs: s.durationMs,
      result: s.result,
      score: s.score,
      value: s.value,
      level: s.level,
      events: s.events,
      metrics: s.metrics,
      mode: s.mode,
      device: s.device,
      lang: s.lang,
      ageMonths,
      ageBand: band,
      performance,
    });
  }
  if (rows.length > 0) await ctx.db.insert(sessions).values(rows).onConflictDoNothing({ target: sessions.id });
  return { accepted: rows.length, ignored: list.length - rows.length };
}
