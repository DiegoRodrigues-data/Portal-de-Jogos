// Jogos de perguntas escritos numa planilha (sem programar): cada linha vira um item de
// "tocar na resposta". A planilha (CSV) é convertida por `node tools/planilha-itens.mjs`
// num arquivo `banks/<nome>.ts`; o jogo sorteia as linhas do nível pedido.
import { choices } from './gen';
import type { LearnGameDef, Option } from './types';

export type BankRow = {
  nivel: number;
  objetivo: string;
  enunciado: string;
  /** Emoji ou texto curto mostrado grande acima das opções (opcional). */
  figura?: string;
  resposta: string;
  erradas: { texto: string; erro?: string }[];
  dica?: string;
  explicacao?: string;
};

const isEmoji = (t: string) => /^\p{Extended_Pictographic}/u.test(t) && [...t].length <= 3;
const opt = (t: string, error?: string): Option => (isEmoji(t) ? { emoji: t, error } : { text: t, error });

/** Transforma as linhas de uma planilha num jogo de conteúdo (molde "escolher"). */
export function bankGame(
  meta: { id: string; name: string; howTo: string; rounds?: number },
  rows: BankRow[],
): LearnGameDef {
  const levels = Math.max(1, ...rows.map((r) => r.nivel));
  return {
    ...meta,
    levels,
    generate(level, rng, ctx) {
      // linhas do nível (ou do mais próximo abaixo), sem repetir na partida quando der
      let pool = rows.map((r, i) => ({ r, i })).filter((x) => x.r.nivel === level);
      for (let l = level - 1; !pool.length && l >= 1; l--)
        pool = rows.map((r, i) => ({ r, i })).filter((x) => x.r.nivel === l);
      if (!pool.length) pool = rows.map((r, i) => ({ r, i }));
      const fresh = pool.filter((x) => !ctx.used.has(`${meta.id}:${x.i}`));
      const { r, i } = (fresh.length ? fresh : pool)[
        Math.floor(rng() * (fresh.length ? fresh : pool).length)
      ]!;
      const { options, answer } = choices(
        rng,
        opt(r.resposta),
        r.erradas.map((e) => opt(e.texto, e.erro)),
        Math.min(4, r.erradas.length + 1),
      );
      return {
        mold: 'choice',
        key: `${meta.id}:${i}`,
        objective: r.objetivo,
        prompt: r.enunciado,
        visual: r.figura ? { kind: 'big', text: r.figura } : undefined,
        hint: r.dica || 'Leia de novo com calma e elimine o que não pode ser.',
        explain: r.explicacao || undefined,
        options,
        answer,
      };
    },
  };
}
