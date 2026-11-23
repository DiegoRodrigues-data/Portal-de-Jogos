// Dificuldade pela idade de quem joga. Puro: o GameHost passa `age` ao jogo (MiniGameProps),
// o jogo guarda `ageTuning(age)` no estado do motor e as regras (RULES) são escaladas onde
// são usadas. Os motores foram afinados para crianças de 7 anos ou mais; para os menores,
// tudo fica mais lento, com mais tempo e alvos maiores. Sem idade, nada muda.

/** Multiplicadores das regras de um jogo para uma idade. */
export type AgeTuning = {
  /** Velocidades (px/s, células/s, ritmo de aparecer): menor = mais devagar. */
  pace: number;
  /** Tempos para ver, decidir e responder: maior = mais tempo. */
  time: number;
  /** Tamanho dos alvos e das áreas de acerto: maior = mais fácil de acertar. */
  size: number;
};

/** Sem ajuste: 7 anos ou mais, ou idade desconhecida (o jogo como sempre foi). */
export const NO_TUNING: AgeTuning = { pace: 1, time: 1, size: 1 };

/** A partir de quantos anos as regras valem como estão. */
export const TUNED_UNTIL = 7;

/** Ajuste por idade (anos inteiros); abaixo de 4 vale o de 4. */
const BY_AGE: Record<number, AgeTuning> = {
  4: { pace: 0.65, time: 1.5, size: 1.3 },
  5: { pace: 0.75, time: 1.35, size: 1.2 },
  6: { pace: 0.88, time: 1.15, size: 1.1 },
};

/** Multiplicadores para quem tem `age` anos; sem idade (ou 7 ou mais), `NO_TUNING`. */
export function ageTuning(age?: number | null): AgeTuning {
  if (age === undefined || age === null || !Number.isFinite(age) || age >= TUNED_UNTIL) {
    return NO_TUNING;
  }
  return BY_AGE[Math.max(4, Math.floor(age))];
}
