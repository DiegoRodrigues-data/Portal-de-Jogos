// Telemetria: do resumo de uma partida ao desempenho (0..1) e do histórico de partidas
// ao perfil de habilidades da criança (0..100), com pontos fortes, pontos a melhorar e
// jogos recomendados. Funções puras, usadas pela API (painéis) e testadas em
// test/telemetry.test.ts.
import { GAME_BY_ID, gamesForAge, type GameMeta } from './catalog';
import { SKILLS, type SkillId } from './skills';

/** Contagem dos acontecimentos genéricos de uma partida. */
export type EventCounts = {
  hit: number;
  combo: number;
  missed: number;
  lifeLost: number;
  struck: number;
  levelUp: number;
  record: number;
};

export type SessionResult = 'win' | 'over' | 'quit';

/** O que a performance precisa saber de uma partida. */
export type SessionCore = {
  gameId: string;
  result: SessionResult;
  durationMs: number;
  score: number;
  /** Valor da métrica principal (pontos, segundos ou metros); null quando não houve. */
  value: number | null;
  events: EventCounts;
};

/** Distribuição real da métrica principal num jogo e faixa etária: percentis 10, 20, ..., 90. */
export type Deciles = { count: number; p: number[] };

/** Partidas mais curtas que isto, abandonadas, não dizem nada sobre a criança. */
export const MIN_SIGNAL_MS = 20_000;
/** Com tantas partidas na faixa etária, compara com a distribuição real em vez da estimativa. */
export const MIN_POPULATION = 20;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Valor "bom" esperado para a idade (interpolado entre 4 e 10 anos). */
export function expectedFor(game: GameMeta, ageYears: number): number {
  const t = (Math.max(4, Math.min(10, ageYears)) - 4) / 6;
  return game.prior[0] + (game.prior[1] - game.prior[0]) * t;
}

/** Valor da métrica principal → 0..1 pela estimativa: atingir o esperado para a idade dá 0,7. */
export function priorPerformance(game: GameMeta, value: number, ageYears: number): number {
  const expected = expectedFor(game, ageYears);
  if (expected <= 0) {
    return 0.5;
  }
  const ratio = game.primary === 'time' ? (value > 0 ? expected / value : 0) : value / expected;
  return clamp01(1 - Math.exp(-1.2 * Math.max(0, ratio)));
}

/** Posição do valor na distribuição real (0,05..0,95), interpolando entre os percentis. */
export function percentilePerformance(value: number, deciles: Deciles, lowerIsBetter: boolean): number {
  const p = deciles.p;
  let rank: number;
  // valor igual a vários percentis (pontuações inteiras, distribuição achatada): ponto médio da faixa
  // empatada, e não o pior lugar dela (com todos iguais, quem tirou o mesmo fica no meio)
  const below = p.filter((x) => x < value).length;
  const ties = p.filter((x) => x === value).length;
  if (ties > 0) {
    rank = Math.min(0.95, Math.max(0.05, 0.05 * (2 * below + ties + 1)));
  } else if (value <= p[0]!) {
    rank = 0.05;
  } else if (value >= p[p.length - 1]!) {
    rank = 0.95;
  } else {
    let i = 0;
    while (i < p.length - 1 && value > p[i + 1]!) {
      i++;
    }
    const lo = p[i]!;
    const hi = p[i + 1]!;
    const f = hi > lo ? (value - lo) / (hi - lo) : 0.5;
    rank = 0.1 * (i + 1) + 0.1 * f;
  }
  return lowerIsBetter ? 1 - rank : rank;
}

/** Acertos / (acertos + erros), quando há eventos suficientes para dizer algo. */
export function accuracy(e: EventCounts): number | null {
  const pos = e.hit + e.combo;
  const neg = e.missed + e.lifeLost + e.struck;
  return pos + neg >= 5 ? pos / (pos + neg) : null;
}

/**
 * Desempenho de uma partida (0..1), ou null se ela não diz nada (abandonada logo no
 * começo, jogo fora do catálogo). Métrica principal (75 %) e precisão (25 %).
 */
export function sessionPerformance(
  s: SessionCore,
  ageYears: number,
  deciles?: Deciles | null,
): number | null {
  const game = GAME_BY_ID[s.gameId];
  if (!game) {
    return null;
  }
  if (s.result === 'quit' && s.durationMs < MIN_SIGNAL_MS) {
    return null;
  }
  let main: number;
  if (game.primary === 'time') {
    // tempo só conta quando completou; sem completar, vale pouco mas mostra que tentou
    if (s.result !== 'win' || s.value === null || s.value <= 0) {
      main = 0.15;
    } else {
      main =
        deciles && deciles.count >= MIN_POPULATION
          ? percentilePerformance(s.value, deciles, true)
          : priorPerformance(game, s.value, ageYears);
    }
  } else {
    const v = s.value ?? s.score;
    main =
      deciles && deciles.count >= MIN_POPULATION
        ? percentilePerformance(v, deciles, false)
        : priorPerformance(game, v, ageYears);
  }
  const acc = accuracy(s.events);
  return clamp01(acc === null ? main : 0.75 * main + 0.25 * acc);
}

// ------------------------------------------------------------------ perfil

export type ScoredSession = {
  gameId: string;
  startedAt: number;
  performance: number | null;
  durationMs: number;
};

export type Confidence = 'sem-dados' | 'baixa' | 'media' | 'alta';

export type SkillScore = {
  skill: SkillId;
  /** 0..100, null sem dados. */
  score: number | null;
  /** Partidas que contaram (de jogos em que a habilidade pesa ≥ 0,3). */
  sessions: number;
  confidence: Confidence;
  /** Diferença entre as duas últimas semanas e as quatro anteriores (pontos), quando há dados nos dois períodos. */
  trend: number | null;
};

const DAY = 86_400_000;
/** Meia-vida do peso de uma partida: o perfil acompanha a evolução recente. */
export const HALF_LIFE_DAYS = 30;

function confidenceOf(n: number): Confidence {
  return n === 0 ? 'sem-dados' : n < 3 ? 'baixa' : n < 8 ? 'media' : 'alta';
}

function weightedScore(
  list: ScoredSession[],
  skill: SkillId,
  now: number,
): { score: number | null; n: number } {
  let sum = 0;
  let weight = 0;
  let n = 0;
  for (const s of list) {
    const game = GAME_BY_ID[s.gameId];
    const w = game?.skills[skill] ?? 0;
    if (!game || w <= 0 || s.performance === null) {
      continue;
    }
    const age = Math.max(0, (now - s.startedAt) / DAY);
    const r = Math.pow(0.5, age / HALF_LIFE_DAYS);
    sum += w * r * s.performance;
    weight += w * r;
    if (w >= 0.3) {
      n++;
    }
  }
  return { score: weight > 0 ? Math.round((100 * sum) / weight) : null, n };
}

/** Perfil de habilidades a partir das partidas (qualquer período; as antigas pesam menos). */
export function skillProfile(sessions: ScoredSession[], now: number): SkillScore[] {
  const recent = sessions.filter((s) => s.startedAt >= now - 14 * DAY);
  const before = sessions.filter((s) => s.startedAt < now - 14 * DAY && s.startedAt >= now - 42 * DAY);
  return SKILLS.map((skill) => {
    const all = weightedScore(sessions, skill, now);
    const a = weightedScore(recent, skill, now);
    const b = weightedScore(before, skill, now);
    const trend = a.n >= 2 && b.n >= 2 && a.score !== null && b.score !== null ? a.score - b.score : null;
    return { skill, score: all.score, sessions: all.n, confidence: confidenceOf(all.n), trend };
  });
}

/** Até `max` habilidades mais fortes (com dados suficientes e nota ≥ 55). */
export function strengths(profile: SkillScore[], max = 3): SkillScore[] {
  return profile
    .filter((s) => s.score !== null && s.sessions >= 3 && s.score >= 55)
    .sort((a, b) => b.score! - a.score!)
    .slice(0, max);
}

/** Até `max` habilidades que precisam de atenção (com dados suficientes e nota < 50). */
export function needs(profile: SkillScore[], max = 3): SkillScore[] {
  return profile
    .filter((s) => s.score !== null && s.sessions >= 3 && s.score < 50)
    .sort((a, b) => a.score! - b.score!)
    .slice(0, max);
}

/** Habilidades ainda sem partidas suficientes para dizer algo (vale experimentar). */
export function unexplored(profile: SkillScore[]): SkillId[] {
  return profile.filter((s) => s.sessions < 3).map((s) => s.skill);
}

/** Jogos da idade que mais treinam uma habilidade (do mais forte para o mais fraco). */
export function gamesForSkill(skill: SkillId, ageYears: number, max = 3): GameMeta[] {
  return gamesForAge(ageYears)
    .filter((g) => (g.skills[skill] ?? 0) >= 0.5)
    .sort((a, b) => (b.skills[skill] ?? 0) - (a.skills[skill] ?? 0))
    .slice(0, max);
}

/** Idade em anos completos numa data, a partir do mês de nascimento ("AAAA-MM"). */
export function ageAt(birthMonth: string, at: number): number {
  const [y, m] = birthMonth.split('-').map(Number);
  const d = new Date(at);
  let age = d.getUTCFullYear() - (y ?? 0);
  if (d.getUTCMonth() + 1 < (m ?? 1)) {
    age--;
  }
  return age;
}

/** Converte "mm:ss.cc" em segundos e "1234 m" em metros; null se não for nenhum dos dois. */
export function parseResult(
  result: string | undefined | null,
): { kind: 'time' | 'distance'; value: number } | null {
  if (!result) {
    return null;
  }
  const t = /^(\d+):(\d{2})(?:\.(\d{1,3}))?$/.exec(result.trim());
  if (t) {
    return { kind: 'time', value: Number(t[1]) * 60 + Number(t[2]) + (t[3] ? Number(`0.${t[3]}`) : 0) };
  }
  const d = /^([\d.,]+)\s*m$/.exec(result.trim());
  if (d) {
    return { kind: 'distance', value: Number(d[1]!.replace(/[.,]/g, '')) };
  }
  return null;
}

/**
 * Jogos em que o resultado depende do nível, do tamanho escolhido ou do aparelho: a
 * comparação com a distribuição real separa por esses recortes (quando há partidas
 * suficientes no recorte; senão usa a distribuição do jogo inteiro).
 */
export const SEGMENTED: Record<string, ('mode' | 'level' | 'device')[]> = {
  'labirinto-cronometrado': ['level'],
  'campo-minado': ['mode', 'device'],
  'pintura-territorio': ['device'],
  fliperama: ['device'],
  // jogos de tabuleiro: compara com quem jogou contra o mesmo nível do Guará
  dama: ['mode'],
  'dama-rapida': ['mode'],
  xadrez: ['mode'],
  'xadrez-dos-peoes': ['mode'],
};

export function segmentOf(
  gameId: string,
  s: { mode?: string | null; level?: number | null; device?: string | null },
): string {
  const cut = SEGMENTED[gameId];
  if (!cut) return '';
  return cut
    .map((c) => (c === 'mode' ? (s.mode ?? '-') : c === 'level' ? String(s.level ?? 1) : (s.device ?? '-')))
    .join('/');
}
