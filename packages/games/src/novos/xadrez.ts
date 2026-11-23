// Jogos casuais novos do grupo "xadrez" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import type { MiniGame } from '../types';
import { xadrez } from '../xadrez';
import { xadrezDosPeoes } from '../xadrez-dos-peoes';

export const XADREZ_MINI_GAMES: MiniGame[] = [xadrez, xadrezDosPeoes];
