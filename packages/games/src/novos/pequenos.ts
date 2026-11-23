// Jogos casuais novos do grupo "pequenos" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import type { MiniGame } from '../types';
import { bolhasDoRiacho } from '../bolhas-do-riacho';
import { chuvaDeFrutas } from '../chuva-de-frutas';
import { escondeNoIpe } from '../esconde-no-ipe';
import { pulaPedra } from '../pula-pedra';
import { vagaLumes } from '../vaga-lumes';

export const PEQUENOS_MINI_GAMES: MiniGame[] = [
  bolhasDoRiacho,
  vagaLumes,
  escondeNoIpe,
  pulaPedra,
  chuvaDeFrutas,
];
