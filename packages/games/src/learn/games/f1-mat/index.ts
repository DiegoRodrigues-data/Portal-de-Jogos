// Jogos do grupo f1-mat (1º e 2º ano: matemática, lógica, atenção, memória e artes).
import type { LearnGameDef } from '../../types';
import { LOGICA_DEFS } from './logica';
import { MEDIDAS_DEFS } from './medidas';
import { MEMORIA_ARTES_DEFS } from './memoria-artes';
import { NUMEROS_DEFS } from './numeros';

export const F1_MAT_DEFS: LearnGameDef[] = [
  ...NUMEROS_DEFS,
  ...MEDIDAS_DEFS,
  ...LOGICA_DEFS,
  ...MEMORIA_ARTES_DEFS,
];
