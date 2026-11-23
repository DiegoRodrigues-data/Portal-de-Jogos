// Jogos do grupo f1-ling (1º e 2º ano): leitura e escrita na alfabetização e primeiras
// palavras em inglês e espanhol.
import type { LearnGameDef } from '../../types';
import {
  ditadoDeFiguras,
  estanteEmOrdem,
  fabricaDePalavras,
  fraseBaguncada,
  leiaELigue,
  letraQueFalta,
} from './escrita';
import { memoriaBilingue, mochilaDoViajante, olaAmigo, pinteEmIngles } from './idiomas';
import { bilheteParaOGuara, cacaPalavrasDoCerrado, pequenasLeituras } from './leituras';

export const F1_LING_DEFS: LearnGameDef[] = [
  fabricaDePalavras,
  letraQueFalta,
  leiaELigue,
  fraseBaguncada,
  ditadoDeFiguras,
  pequenasLeituras,
  cacaPalavrasDoCerrado,
  estanteEmOrdem,
  bilheteParaOGuara,
  memoriaBilingue,
  pinteEmIngles,
  mochilaDoViajante,
  olaAmigo,
];
