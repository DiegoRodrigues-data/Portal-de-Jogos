// Copiado do motor do Peão Brabo (../Xadrez/packages/engine/src/index.ts) em 2026-11-23, sem mudança de lógica.
// Cópia versionada: ao mexer no original, traga de novo e rode os testes de perft (engine/perft.test.ts).
// API pública do motor de xadrez do Peão Brabo.
// TypeScript puro, sem dependências nem APIs de Node/DOM: roda no servidor e em Web Worker.

import { Board, moveToUci } from './board';
import { evaluate } from './eval';
import { isMateScore, MATE_SCORE, searchBoard } from './search';
import type { AnalysisResult, SearchOptions } from './search';

export type { AnalysisResult, ScoredMove, SearchOptions } from './search';
export type { BotMove, BotProfile, BotStyle } from './bot';
export { pickMove } from './bot';
export { isMateScore, MATE_SCORE };

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Analisa a posição; placares em centipeões do ponto de vista de quem joga. */
export function analyze(fen: string, opts: SearchOptions = {}): AnalysisResult {
  return searchBoard(new Board(fen), opts);
}

/** Avaliação estática (sem busca), do ponto de vista de quem joga. */
export function evaluateFen(fen: string): number {
  return evaluate(new Board(fen));
}

/** Lances legais em notação UCI ('e2e4', 'e7e8q'). */
export function legalMovesUci(fen: string): string[] {
  return new Board(fen).legalMoves().map(moveToUci);
}

/** Conta as folhas da árvore de lances legais até `depth` (validação do gerador). */
export function perft(fen: string, depth: number): number {
  return new Board(fen).perft(Math.max(0, Math.floor(depth)));
}
