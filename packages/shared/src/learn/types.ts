// Tipos da parte pedagógica: objetivos de aprendizagem (ligados à BNCC), erros típicos e
// o domínio da criança em cada objetivo.
import type { SkillId } from '../skills';

/**
 * Um objetivo de aprendizagem, dito em uma frase que pai e professor entendem
 * ("Somar até 10"). Cada jogo de conteúdo declara quais objetivos treina e cada item
 * respondido conta no domínio da criança naquele objetivo.
 */
export type Objective = {
  /** Estável, em kebab-case, com o prefixo da área (`mat-`, `lin-`, `idi-`, `cie-`, `soc-`, `emo-`, `art-`, `log-`, `ate-`). */
  id: string;
  skill: SkillId;
  /** O que a criança aprende, começando por verbo, sem jargão ("Contar até 10"). */
  title: string;
  ages: [number, number];
  /** Código da BNCC: campo de experiência da Educação Infantil (EI03ET07) ou habilidade do Ensino Fundamental (EF01MA06). */
  bncc: string;
  /** Objetivos que costumam vir antes. */
  prereqs?: string[];
  /** Atividade sem tela de 5 minutos para fazer em casa. */
  homeTip: string;
  /** Como retomar em sala quando a turma erra muito. */
  classTip: string;
};

/** Erro típico (resposta errada que revela um engano específico), com uma dica de como retomar. */
export type ErrorTag = {
  id: string;
  /** O engano em linguagem simples ("Contou um objeto duas vezes"). */
  label: string;
  tip: string;
};

/** Degraus de domínio de um objetivo. */
export const MASTERY_LEVELS = ['nao-iniciado', 'aprendendo', 'quase', 'sabe'] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

export const MASTERY_INFO: Record<MasteryLevel, { label: string; icon: string; about: string }> = {
  'nao-iniciado': { label: 'Ainda não começou', icon: '○', about: 'Ainda não jogou nada deste conteúdo.' },
  aprendendo: {
    label: 'Aprendendo',
    icon: '◔',
    about: 'Já começou a praticar; ainda erra bastante ou precisa de dicas.',
  },
  quase: { label: 'Quase lá', icon: '◑', about: 'Acerta a maioria das vezes; falta firmeza.' },
  sabe: { label: 'Já sabe', icon: '●', about: 'Acerta sem dica e lembrou em dias diferentes.' },
};
