// Jogos casuais novos do grupo "dupla" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import { caboDeGuerra } from '../cabo-de-guerra';
import { constroemJuntos } from '../constroem-juntos';
import { pinguePongueDoGuara } from '../pingue-pongue-do-guara';
import type { MiniGame } from '../types';

export const DUPLA_MINI_GAMES: MiniGame[] = [caboDeGuerra, pinguePongueDoGuara, constroemJuntos];
