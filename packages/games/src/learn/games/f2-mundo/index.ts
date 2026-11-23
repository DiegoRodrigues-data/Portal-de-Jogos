// Jogos do grupo f2-mundo (3º ao 5º ano, 8 a 10 anos): ciências, geografia e história,
// pensamento computacional, atenção e emoções, artes e música.
import type { LearnGameDef } from '../../types';
import { focoTotal, internetSegura, noLugarDoOutro, planoDoDia } from './atencao';
import { galeriaDoGuara, leituraDeRitmo } from './artes';
import { cicloDaAgua, corpoPorDentro, sistemaSolar, teiaDoCerrado } from './ciencias-a';
import { biomasDoBrasil, circuitoAceso, flutuaOuAfunda, laboratorioDeMisturas } from './ciencias-b';
import { codigoSecreto, logicaDosDetetives, pixelArte, roboGuara2 } from './logica';
import { cidadaoGuara, linhaDoTempo, mapaDoBrasil, rosaDosVentos, voltaAoMundo } from './sociedade';
import { miniXadrezDoGuara } from './xadrez';

export const F2_MUNDO_DEFS: LearnGameDef[] = [
  sistemaSolar,
  teiaDoCerrado,
  cicloDaAgua,
  corpoPorDentro,
  laboratorioDeMisturas,
  circuitoAceso,
  flutuaOuAfunda,
  biomasDoBrasil,
  mapaDoBrasil,
  rosaDosVentos,
  voltaAoMundo,
  linhaDoTempo,
  cidadaoGuara,
  roboGuara2,
  codigoSecreto,
  logicaDosDetetives,
  pixelArte,
  miniXadrezDoGuara,
  focoTotal,
  planoDoDia,
  noLugarDoOutro,
  internetSegura,
  leituraDeRitmo,
  galeriaDoGuara,
];
