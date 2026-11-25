// Domínio de um objetivo a partir das respostas da criança. Regra simples e explicável:
// "já sabe" exige acertos sem dica em pelo menos dois dias diferentes (lembrou, não só
// acabou de ver) e as três últimas respostas certas. Para sair de "já sabe" não basta um
// deslize: só com 2 erros (ou dicas) nas 3 últimas ou se a precisão cair abaixo de 60 %
// (sem essa folga, uma criança com 90 % de acerto entrava e saía do degrau várias vezes,
// e cada volta virava uma "conquista" nova no painel).
import type { MasteryLevel } from './types';

export type Attempt = {
  /** Quando respondeu (ms desde 1970). */
  at: number;
  /** Acertou de primeira. */
  correct: boolean;
  /** Dicas usadas antes de responder. */
  hints: number;
};

export type Mastery = {
  level: MasteryLevel;
  /** Respostas consideradas (as mais recentes). */
  attempts: number;
  /** Acertos de primeira sem dica / respostas, nas mais recentes (0..1). */
  accuracy: number | null;
  /** Dias diferentes com acerto sem dica. */
  cleanDays: number;
  lastAt: number | null;
  /** Já soube e faz tempo que não pratica: vale relembrar. */
  rusty: boolean;
};

/** Quantas respostas recentes contam. */
export const MASTERY_WINDOW = 12;
const DAY = 86_400_000;
export const RUSTY_AFTER_DAYS = 45;

const clean = (a: Attempt) => a.correct && a.hints === 0;
const dayOf = (at: number) => Math.floor((at - 3 * 3600_000) / DAY); // dia em UTC-3

export function mastery(
  all: Attempt[],
  now: number = Date.now(),
  /** Degrau anterior (o que está gravado): quem já está em "já sabe" tem folga para um deslize. */
  prev?: MasteryLevel,
): Mastery {
  if (all.length === 0) {
    return { level: 'nao-iniciado', attempts: 0, accuracy: null, cleanDays: 0, lastAt: null, rusty: false };
  }
  const recent = [...all].sort((a, b) => a.at - b.at).slice(-MASTERY_WINDOW);
  const n = recent.length;
  const accuracy = recent.filter(clean).length / n;
  const cleanDays = new Set(recent.filter(clean).map((a) => dayOf(a.at))).size;
  const lastAt = recent[n - 1]!.at;
  const lastThree = recent.slice(-3);
  let level: MasteryLevel = 'aprendendo';
  const reaches =
    n >= 6 && accuracy >= 0.8 && cleanDays >= 2 && lastThree.length === 3 && lastThree.every(clean);
  const keeps = prev === 'sabe' && n >= 6 && accuracy >= 0.6 && lastThree.filter(clean).length >= 2;
  if (reaches || keeps) {
    level = 'sabe';
  } else if (n >= 4 && accuracy >= 0.6) {
    level = 'quase';
  }
  const rusty = level === 'sabe' && now - lastAt > RUSTY_AFTER_DAYS * DAY;
  return { level, attempts: n, accuracy, cleanDays, lastAt, rusty };
}

export type ItemTiming = { ms: number; correct: boolean };

/**
 * Partida que não mede: respostas rápidas demais e quase todas erradas (tocando ao
 * acaso). Não entra no domínio nem na nota.
 */
export function isNoise(items: ItemTiming[]): boolean {
  if (items.length < 4) {
    return false;
  }
  const sorted = items.map((i) => i.ms).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  const acc = items.filter((i) => i.correct).length / items.length;
  return median < 700 && acc < 0.5;
}

/** Ordem dos degraus (para comparar e para "subiu de degrau"). */
export const masteryRank = (l: MasteryLevel) => ['nao-iniciado', 'aprendendo', 'quase', 'sabe'].indexOf(l);
