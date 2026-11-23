// Jogos casuais novos do grupo "fisica" (Fase 13): importe aqui o MiniGame de cada pasta src/<id>/.
import { deslizaGelo } from '../desliza-gelo';
import { dominoDePedras } from '../domino-de-pedras';
import { espelhosDeLuz } from '../espelhos-de-luz';
import { estilingueDeSementes } from '../estilingue-de-sementes';
import type { MiniGame } from '../types';

export const FISICA_MINI_GAMES: MiniGame[] = [
  estilingueDeSementes,
  dominoDePedras,
  espelhosDeLuz,
  deslizaGelo,
];
