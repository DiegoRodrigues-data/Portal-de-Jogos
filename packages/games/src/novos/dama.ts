// Jogos casuais novos do grupo "dama" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import { dama } from '../dama';
import { damaRapida } from '../dama-rapida';
import type { MiniGame } from '../types';

export const DAMA_MINI_GAMES: MiniGame[] = [dama, damaRapida];
