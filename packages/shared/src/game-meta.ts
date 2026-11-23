// Ficha de um jogo (tipo), separada do catálogo para os arquivos de jogos de conteúdo
// (catalog-learn/) poderem usá-la sem import circular.
import type { SkillId } from './skills';

/** casual: arcade de habilidade; educativo: treina um conteúdo de leve; aprendizagem: ensina um conteúdo. */
export type GameKind = 'casual' | 'educativo' | 'aprendizagem';

/**
 * Métrica principal de uma partida: `score` (pontos, maior é melhor), `time` (segundos
 * para completar, menor é melhor, só vale quando venceu) ou `distance` (metros).
 */
export type PrimaryMetric = 'score' | 'time' | 'distance';

export type GameMeta = {
  id: string;
  name: string;
  /** Uma frase para a criança (o portal lê em voz alta). */
  pitch: string;
  /** Idade mínima e máxima recomendadas (anos). */
  ages: [number, number];
  skills: Partial<Record<SkillId, number>>;
  kind: GameKind;
  primary: PrimaryMetric;
  /**
   * Valor "bom" esperado da métrica principal aos 4 e aos 10 anos (interpolado entre eles).
   * Só vale até haver dados: com 20 partidas por faixa etária, o portal passa a comparar
   * com a distribuição real (percentis).
   */
  prior: [number, number];
  /** Emoji e cor do cartão. */
  icon: string;
  color: string;
  /** Idioma das palavras (jogos de idiomas). */
  wordLang?: 'pt-BR' | 'en' | 'es';
  /** Objetivos de aprendizagem que o jogo treina (jogos de conteúdo; ver learn/objectives). */
  objectives?: string[];
  /** Só funciona com narração: fica fora da vitrine enquanto a voz estiver desligada. */
  needsVoice?: boolean;
  /** Bom para adulto e criança jogarem juntos. */
  together?: boolean;
};

/**
 * Ficha de um jogo de conteúdo (molde de aprendizagem). A métrica é a pontuação de
 * aprendizagem da partida (0–100: acertos de primeira e nível alcançado; ver
 * packages/games/src/learn/engine.ts), com o mesmo "bom" esperado em todas as idades
 * — o jogo já se ajusta à criança.
 */
export function learnGame(
  meta: Omit<GameMeta, 'kind' | 'primary' | 'prior' | 'icon'> & Partial<Pick<GameMeta, 'prior' | 'icon'>>,
): GameMeta {
  return { kind: 'aprendizagem', primary: 'score', prior: [60, 72], icon: '📚', ...meta };
}
