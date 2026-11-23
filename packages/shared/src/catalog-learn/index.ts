// Fichas dos jogos de conteúdo, uma lista por grupo (faixa etária × área). Os jogos em
// si ficam em packages/games/src/learn/games/<grupo>, com os mesmos ids.
import type { GameMeta } from '../game-meta';
import { BASE_GAMES } from './base';
import { EI_A_GAMES } from './ei-a';
import { EI_B_GAMES } from './ei-b';
import { F1_MAT_GAMES } from './f1-mat';
import { F1_LING_GAMES } from './f1-ling';
import { F1_MUNDO_GAMES } from './f1-mundo';
import { F2_MAT_GAMES } from './f2-mat';
import { F2_LING_GAMES } from './f2-ling';
import { F2_MUNDO_GAMES } from './f2-mundo';

export const LEARN_GAMES: GameMeta[] = [
  ...BASE_GAMES,
  ...EI_A_GAMES,
  ...EI_B_GAMES,
  ...F1_MAT_GAMES,
  ...F1_LING_GAMES,
  ...F1_MUNDO_GAMES,
  ...F2_MAT_GAMES,
  ...F2_LING_GAMES,
  ...F2_MUNDO_GAMES,
];
