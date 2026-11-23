// Mapa de objetivos de aprendizagem. Cada arquivo desta pasta exporta os objetivos de
// uma área; os jogos de conteúdo (packages/games/src/learn) dizem quais treinam.
import type { ErrorTag, Objective } from '../types';
import { ERRORS_BASE, OBJECTIVES_BASE } from './base';
import { ERRORS_EI_A, OBJECTIVES_EI_A } from './ei-a';
import { ERRORS_EI_B, OBJECTIVES_EI_B } from './ei-b';
import { ERRORS_F1_MAT, OBJECTIVES_F1_MAT } from './f1-mat';
import { ERRORS_F1_LING, OBJECTIVES_F1_LING } from './f1-ling';
import { ERRORS_F1_MUNDO, OBJECTIVES_F1_MUNDO } from './f1-mundo';
import { ERRORS_F2_MAT, OBJECTIVES_F2_MAT } from './f2-mat';
import { ERRORS_F2_LING, OBJECTIVES_F2_LING } from './f2-ling';
import { ERRORS_F2_MUNDO, OBJECTIVES_F2_MUNDO } from './f2-mundo';

export const OBJECTIVES: Objective[] = [
  ...OBJECTIVES_BASE,
  ...OBJECTIVES_EI_A,
  ...OBJECTIVES_EI_B,
  ...OBJECTIVES_F1_MAT,
  ...OBJECTIVES_F1_LING,
  ...OBJECTIVES_F1_MUNDO,
  ...OBJECTIVES_F2_MAT,
  ...OBJECTIVES_F2_LING,
  ...OBJECTIVES_F2_MUNDO,
];
export const ERROR_TAGS: ErrorTag[] = [
  ...ERRORS_BASE,
  ...ERRORS_EI_A,
  ...ERRORS_EI_B,
  ...ERRORS_F1_MAT,
  ...ERRORS_F1_LING,
  ...ERRORS_F1_MUNDO,
  ...ERRORS_F2_MAT,
  ...ERRORS_F2_LING,
  ...ERRORS_F2_MUNDO,
];

export const OBJECTIVE_BY_ID: Record<string, Objective> = Object.fromEntries(
  OBJECTIVES.map((o) => [o.id, o]),
);
export const ERROR_BY_ID: Record<string, ErrorTag> = Object.fromEntries(ERROR_TAGS.map((e) => [e.id, e]));
