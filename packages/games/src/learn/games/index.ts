// Registro dos jogos de conteúdo: cada grupo (faixa etária × área) exporta a sua lista.
// O id de cada jogo é o mesmo da ficha em @portal/shared (catalog-learn).
import type { LearnGameDef } from '../types';
import { BASE_DEFS } from './base';
import { EI_A_DEFS } from './ei-a';
import { EI_B_DEFS } from './ei-b';
import { F1_MAT_DEFS } from './f1-mat';
import { F1_LING_DEFS } from './f1-ling';
import { F1_MUNDO_DEFS } from './f1-mundo';
import { F2_MAT_DEFS } from './f2-mat';
import { F2_LING_DEFS } from './f2-ling';
import { F2_MUNDO_DEFS } from './f2-mundo';

export const LEARN_DEFS: LearnGameDef[] = [
  ...BASE_DEFS,
  ...EI_A_DEFS,
  ...EI_B_DEFS,
  ...F1_MAT_DEFS,
  ...F1_LING_DEFS,
  ...F1_MUNDO_DEFS,
  ...F2_MAT_DEFS,
  ...F2_LING_DEFS,
  ...F2_MUNDO_DEFS,
];
