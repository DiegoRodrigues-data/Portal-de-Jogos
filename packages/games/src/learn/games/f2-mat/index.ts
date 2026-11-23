// Jogos do grupo f2-mat: matemática e educação financeira do 3º ao 5º ano (8 a 10 anos).
// Cada jogo é dados + gerador; fichas em @portal/shared (catalog-learn/f2-mat.ts).
import type { LearnGameDef } from '../../types';
import { reporterDeDados, sorteOuAzar } from './dados';
import { mercadinho, mesadaEsperta, trocoCerto } from './dinheiro';
import { pizzariaDasFracoes, retaDasFracoes } from './fracoes';
import { arquiteto, cacaAngulos, tesouroNasCoordenadas } from './geometria';
import { agendaDoTempo, laboratorioDeMedidas } from './medidas';
import {
  atalhosDeCalculo,
  corridaDaTabuada,
  divideAColheita,
  estimativaRelampago,
  fabricaDeRetangulos,
} from './numeros';
import { detetiveDosProblemas, sequenciasSecretas } from './problemas';

export const F2_MAT_DEFS: LearnGameDef[] = [
  corridaDaTabuada,
  fabricaDeRetangulos,
  divideAColheita,
  atalhosDeCalculo,
  estimativaRelampago,
  pizzariaDasFracoes,
  retaDasFracoes,
  mercadinho,
  detetiveDosProblemas,
  sequenciasSecretas,
  arquiteto,
  tesouroNasCoordenadas,
  cacaAngulos,
  laboratorioDeMedidas,
  agendaDoTempo,
  reporterDeDados,
  sorteOuAzar,
  mesadaEsperta,
  trocoCerto,
];
