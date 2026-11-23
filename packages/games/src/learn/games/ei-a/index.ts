// Jogos do grupo ei-a (Educação Infantil, 4 e 5 anos): matemática e preparação para ler
// e escrever, tudo com figura, sem leitura nas opções e sem relógio.
import type { LearnGameDef } from '../../types';
import { EI_A_LIN } from './lin';
import { EI_A_MAT } from './mat';

export const EI_A_DEFS: LearnGameDef[] = [...EI_A_MAT, ...EI_A_LIN];
