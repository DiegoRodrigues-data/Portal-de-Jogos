// Painéis de aprendizagem: tipos que a API devolve e as frases em linguagem simples
// ("A Ana já sabe contar até 10 e está aprendendo a somar até 20"), usadas no painel,
// no resumo da semana e na ficha para imprimir.
import type { SkillId } from '../skills';
import { OBJECTIVE_BY_ID } from './objectives';
import type { MasteryLevel } from './types';

export type MasteryDto = {
  objective: string;
  level: MasteryLevel;
  attempts: number;
  accuracy: number | null;
  lastAt: string | null;
  reachedAt: string | null;
  rusty: boolean;
  /** O que o professor disse sobre este domínio (se disse). */
  feedback: 'agree' | 'lower' | 'higher' | null;
};

export type ConquestDto = { objective: string; toLevel: MasteryLevel; at: string };
export type ErrorCountDto = { error: string; count: number; children?: number };

export type ChildLearningDto = {
  mastery: MasteryDto[];
  timeline: ConquestDto[];
  errors: ErrorCountDto[];
  reflections: { easy: number; ok: number; hard: number };
  sentence: string;
  /** Quantos objetivos em cada degrau há 30 dias e hoje (a criança comparada com ela mesma). */
  evolution: { before: Record<MasteryLevel, number>; now: Record<MasteryLevel, number> };
  /** Próximo objetivo a praticar (o que está em "aprendendo"/"quase" e mais perto de virar "já sabe", ou o próximo pela ordem dos pré-requisitos). */
  next: string | null;
};

export type WeekDto = {
  from: string;
  to: string;
  daysActive: number;
  minutes: number;
  sessions: number;
  perDay: { day: string; minutes: number }[];
  dailyLimitMin: number | null;
  conquests: ConquestDto[];
  practice: string | null;
  playTogether: string[];
  /** Minutos da semana por área (habilidade principal de cada jogo). */
  bySkill: { skill: SkillId; minutes: number }[];
  /** Sinais de esforço da semana. */
  effort: { retried: number; hints: number; quits: number; finished: number; daysInARow: number };
  sentence: string;
};

export type AssignmentDto = {
  id: string;
  groupId: string;
  title: string;
  games: string[];
  objectives: string[];
  dueAt: string | null;
  createdAt: string;
  /** Partidas de cada criança nos jogos da tarefa desde que ela foi criada. */
  done: { childId: string; sessions: number }[];
};

export type GroupMapDto = {
  objectives: string[];
  children: { id: string; name: string; avatar: string; levels: Record<string, MasteryLevel> }[];
  /** Grupos de reforço sugeridos: crianças no mesmo ponto do mesmo objetivo. */
  groups: { objective: string; level: MasteryLevel; childIds: string[] }[];
  topErrors: ErrorCountDto[];
  hardItems: { item: string; objective: string; attempts: number; wrongRate: number }[];
  assignments: AssignmentDto[];
  sentence: string;
};

export type OrgLearningDto = {
  totals: { children: number; activeWeek: number; sessionsWeek: number; mastered: number };
  adoption: {
    groupId: string;
    name: string;
    children: number;
    active14: number;
    lastAt: string | null;
    idle: boolean;
  }[];
  /** Evolução de cada turma por bimestre (comparando a turma com ela mesma). */
  bimesters: { bimester: string; groupId: string; sessions: number; minutes: number; mastered: number }[];
  /** Cobertura dos objetivos (ligados à BNCC) por área: quantos a escola já trabalhou. */
  coverage: { skill: SkillId; total: number; worked: number; mastered: number }[];
  sentence: string;
};

/** "contar objetos até 10" (título do objetivo com a primeira letra minúscula). */
export const objectiveText = (id: string) => {
  const t = OBJECTIVE_BY_ID[id]?.title ?? id;
  return t.charAt(0).toLocaleLowerCase('pt-BR') + t.slice(1);
};

/** "a, b e c" */
export function listPt(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

/** Frase-resumo de uma criança a partir do domínio (até 2 coisas que sabe e 1 que está aprendendo). */
export function childSentence(
  name: string,
  mastery: Pick<MasteryDto, 'objective' | 'level' | 'lastAt' | 'attempts'>[],
  /** Objetivo em foco (o "para praticar"): se está em andamento, é ele que a frase cita. */
  focus?: string | null,
): string {
  const recent = [...mastery].sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''));
  const knows = recent
    .filter((m) => m.level === 'sabe')
    .slice(0, 2)
    .map((m) => objectiveText(m.objective));
  const learning = recent
    .filter((m) => m.level === 'aprendendo' || m.level === 'quase')
    .slice(0, 1)
    .map((m) => objectiveText(m.objective));
  const inFocus = focus
    ? mastery.find((m) => m.objective === focus && (m.level === 'aprendendo' || m.level === 'quase'))
    : undefined;
  if (inFocus) learning.splice(0, learning.length, objectiveText(inFocus.objective));
  if (!knows.length && !learning.length)
    return `${name} ainda está começando: jogando um pouco mais, aparecem aqui o que já sabe e o que está aprendendo.`;
  const parts: string[] = [];
  if (knows.length) parts.push(`já sabe ${listPt(knows)}`);
  if (learning.length)
    parts.push(`está aprendendo a ${learning[0]}`.replace('aprendendo a a ', 'aprendendo a '));
  return `${name} ${listPt(parts)}.`;
}

/**
 * Bimestre escolar de uma data, no horário de Brasília (UTC-3): 1º fev–abr (janeiro conta no 1º), 2º mai–jul,
 * 3º ago–set, 4º out–dez. Uma partida às 22h de 30 de abril ainda é do 1º bimestre.
 */
export function bimesterOf(date: Date): string {
  const local = new Date(date.getTime() - 3 * 3600_000);
  const m = local.getUTCMonth() + 1;
  const b = m <= 4 ? 1 : m <= 7 ? 2 : m <= 9 ? 3 : 4;
  return `${local.getUTCFullYear()}-B${b}`;
}

export const bimesterLabel = (key: string) => `${key.split('-B')[1]}º bim. ${key.split('-B')[0]}`;
