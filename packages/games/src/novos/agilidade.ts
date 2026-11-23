// Jogos casuais novos do grupo "agilidade" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import type { MiniGame } from '../types';
import { corridaDaSeriema } from '../corrida-da-seriema';
import { batucada } from '../batucada';
import { sinalVerde } from '../sinal-verde';

export const AGILIDADE_MINI_GAMES: MiniGame[] = [corridaDaSeriema, batucada, sinalVerde];
