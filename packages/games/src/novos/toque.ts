// Jogos casuais novos do grupo "toque" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import type { MiniGame } from '../types';
import { balaoFlutuante } from '../balao-flutuante';
import { canalDaChuva } from '../canal-da-chuva';
import { pipaNoVento } from '../pipa-no-vento';
import { ponteDoGuara } from '../ponte-do-guara';
import { torreDeCupinzeiro } from '../torre-de-cupinzeiro';

export const TOQUE_MINI_GAMES: MiniGame[] = [
  ponteDoGuara,
  canalDaChuva,
  balaoFlutuante,
  pipaNoVento,
  torreDeCupinzeiro,
];
