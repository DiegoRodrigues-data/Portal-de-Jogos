// Registro dos jogos casuais da Fase 13, um arquivo por grupo.
import type { MiniGame } from '../types';
import { PEQUENOS_MINI_GAMES } from './pequenos';
import { TOQUE_MINI_GAMES } from './toque';
import { FISICA_MINI_GAMES } from './fisica';
import { AGILIDADE_MINI_GAMES } from './agilidade';
import { DUPLA_MINI_GAMES } from './dupla';
import { DAMA_MINI_GAMES } from './dama';
import { XADREZ_MINI_GAMES } from './xadrez';

export const NEW_MINI_GAMES: MiniGame[] = [
  ...PEQUENOS_MINI_GAMES,
  ...TOQUE_MINI_GAMES,
  ...FISICA_MINI_GAMES,
  ...AGILIDADE_MINI_GAMES,
  ...DUPLA_MINI_GAMES,
  ...DAMA_MINI_GAMES,
  ...XADREZ_MINI_GAMES,
];
