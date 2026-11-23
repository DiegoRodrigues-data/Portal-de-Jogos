// Jogos do grupo f1-mundo (1º e 2º ano): ciências, mundo e sociedade, emoções e
// convivência, atenção e memória. Objetivos em @portal/shared (learn/objectives/f1-mundo).
import type { LearnGameDef } from '../../types';
import { detetiveDaAtencao, memoriaDeSequencia } from './atencao';
import { turmaDosBichos } from './bichos';
import { cicloDaVida } from './ciclo';
import { corpoEmAcao } from './corpo';
import { bonsAmigos, termometroDasEmocoes } from './emocoes';
import { meuBairroMeuMapa } from './mapa';
import { deQueEFeito } from './materiais';
import { profissoes } from './profissoes';
import { reciclaGuara } from './recicla';
import { ontemHojeAmanha } from './tempo';
import { transitoSeguro } from './transito';

export const F1_MUNDO_DEFS: LearnGameDef[] = [
  corpoEmAcao,
  turmaDosBichos,
  cicloDaVida,
  reciclaGuara,
  deQueEFeito,
  meuBairroMeuMapa,
  ontemHojeAmanha,
  transitoSeguro,
  profissoes,
  termometroDasEmocoes,
  bonsAmigos,
  detetiveDaAtencao,
  memoriaDeSequencia,
];
