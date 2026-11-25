// Telemetria: chegada das partidas (lotes do aparelho, idempotentes pelo id) e a
// distribuição real de cada jogo por faixa etária (percentis), que substitui a
// estimativa do catálogo quando há partidas suficientes.
import {
  ageBand,
  GAME_BY_ID,
  GAMES,
  isNoise,
  MIN_POPULATION,
  SEGMENTED,
  segmentOf,
  sessionPerformance,
  type AgeBandId,
  type Deciles,
  type SessionInput,
} from '@portal/shared';
import { and, isNull, lt, sql } from 'drizzle-orm';
import type { Ctx } from '../../context';
import { sessions } from '../../db/schema';
import { recordAttempts } from '../learning/service';

const DAY = 86_400_000;
const DECILES_TTL_MS = 10 * 60_000;
/** Janela da distribuição real. */
const POPULATION_DAYS = 180;
/** Partidas de visitante aceitas por endereço por dia (um visitante de verdade joga bem menos). */
export const GUEST_DAILY_MAX = 200;

/** Partidas de visitante só servem para a distribuição dos últimos 180 dias: depois disso saem do banco. */
export async function pruneGuests(ctx: Ctx) {
  await ctx.db
    .delete(sessions)
    .where(
      and(
        isNull(sessions.childId),
        lt(sessions.startedAt, new Date(ctx.clock.now() - POPULATION_DAYS * DAY)),
      ),
    );
}

let cache: { at: number; map: Map<string, Deciles> } | null = null;

export const decileKey = (gameId: string, band: AgeBandId | string, segment = '') =>
  `${gameId}|${band}${segment ? `|${segment}` : ''}`;

/** Distribuição do recorte (nível, tamanho, aparelho) quando ele tem partidas suficientes; senão a do jogo inteiro. */
export function decilesFor(
  map: Map<string, Deciles>,
  gameId: string,
  band: string,
  s: { mode?: string | null; level?: number | null; device?: string | null },
) {
  const seg = segmentOf(gameId, s);
  const cut = seg ? map.get(decileKey(gameId, band, seg)) : undefined;
  return cut && cut.count >= MIN_POPULATION ? cut : map.get(decileKey(gameId, band));
}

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
      and not noise
      and (game_id <> all(${sql.raw(`array[${timeGames.map((g) => `'${g}'`).join(',')}]::text[]`)}) or result = 'win')
    group by game_id, age_band`);
  const rows = (
    res as unknown as {
      rows: { game_id: string; age_band: string; n: number; p: (number | string)[] | string }[];
    }
  ).rows;
  const map = new Map<string, Deciles>();
  for (const r of rows) {
    const p = Array.isArray(r.p) ? r.p.map(Number) : String(r.p).replace(/[{}]/g, '').split(',').map(Number);
    map.set(decileKey(r.game_id, r.age_band), { count: Number(r.n), p });
  }
  // recortes dos jogos em que nível, tamanho ou aparelho mudam o resultado
  const col = {
    mode: sql.raw(`coalesce(mode, '-')`),
    level: sql.raw('level::text'),
    device: sql.raw('device'),
  };
  for (const [gameId, cut] of Object.entries(SEGMENTED)) {
    const seg = sql.join(
      cut.map((c) => col[c]),
      sql.raw(` || '/' || `),
    );
    const res2 = await ctx.db.execute(sql`
      select age_band, ${seg} as seg, count(*)::int as n,
        percentile_cont(array[0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9]) within group (order by value) as p
      from ${sessions}
      where game_id = ${gameId} and value is not null and not noise
        and started_at > ${new Date(now - POPULATION_DAYS * DAY).toISOString()}::timestamptz
        and (result <> 'quit' or duration_ms >= 20000)
        ${GAME_BY_ID[gameId]?.primary === 'time' ? sql`and result = 'win'` : sql``}
      group by age_band, seg`);
    for (const r of (
      res2 as unknown as {
        rows: { age_band: string; seg: string; n: number; p: (number | string)[] | string }[];
      }
    ).rows) {
      const p = Array.isArray(r.p)
        ? r.p.map(Number)
        : String(r.p).replace(/[{}]/g, '').split(',').map(Number);
      map.set(decileKey(gameId, r.age_band, r.seg), { count: Number(r.n), p });
    }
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
    // tocou ao acaso: fica registrada, mas fora da nota e do domínio
    // partida a dois no mesmo aparelho também não mede a criança sozinha
    const noise = isNoise(s.items) || s.mode === 'dois-jogadores';
    const performance = noise ? null : sessionPerformance(s, years, decilesFor(deciles, s.gameId, band, s));
    const reflection = [1, 2, 3].includes(s.metrics.reflection ?? 0) ? s.metrics.reflection! : null;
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
      noise,
      reflection,
    });
  }
  if (rows.length > 0) {
    const inserted = await ctx.db
      .insert(sessions)
      .values(rows)
      .onConflictDoNothing({ target: sessions.id })
      .returning({ id: sessions.id });
    // respostas por item só das partidas novas (reenvio não duplica) e de criança identificada
    const fresh = new Set(inserted.map((r) => r.id));
    if ('childId' in who) {
      const withItems = list.filter(
        (s) => fresh.has(s.id) && s.items.length > 0 && !rows.find((r) => r.id === s.id)?.noise,
      );
      if (withItems.length) await recordAttempts(ctx, who.childId, who.orgId, withItems);
    }
  }
  return { accepted: rows.length, ignored: list.length - rows.length };
}
