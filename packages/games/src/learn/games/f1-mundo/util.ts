// Ajudantes do grupo f1-mundo: perguntas de escolha escritas como dados ("quiz").
import { choices, shuffle } from '../../gen';
import type { ChoiceItem, Option, Visual } from '../../types';

/** Opção com figura e texto curto (e o erro típico, quando é distrator). */
export const o = (emoji: string, text: string, error?: string): Option =>
  error ? { emoji, text, error } : { emoji, text };

/** Opção só com texto. */
export const t = (text: string, error?: string): Option => (error ? { text, error } : { text });

/** Põe o erro típico numa opção (para reaproveitar a mesma opção como certa e como distrator). */
export const wrong = (opt: Option, error?: string): Option => (error ? { ...opt, error } : { ...opt });

/** Uma pergunta de escolha como dado: id curto, enunciado, figura, a certa e os distratores. */
export type Quiz = {
  k: string;
  q: string;
  pic?: string;
  right: Option;
  wrong: Option[];
  hint: string;
  explain?: string;
};

export function quizItem(
  rng: () => number,
  z: Quiz,
  objective: string,
  prefix: string,
  total = 3,
  visual?: Visual,
): ChoiceItem {
  const { options, answer } = choices(rng, z.right, shuffle(rng, z.wrong), total);
  return {
    mold: 'choice',
    key: `${prefix}:${z.k}`,
    objective,
    prompt: z.q,
    visual: visual ?? (z.pic ? { kind: 'big', text: z.pic } : undefined),
    hint: z.hint,
    explain: z.explain,
    options,
    answer,
  };
}

/** Primeira letra maiúscula. */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
