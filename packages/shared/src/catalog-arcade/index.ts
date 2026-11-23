// Fichas dos jogos casuais da Fase 13, um arquivo por grupo.
import type { GameMeta } from '../game-meta';
import { PEQUENOS_GAMES } from './pequenos';
import { TOQUE_GAMES } from './toque';
import { FISICA_GAMES } from './fisica';
import { AGILIDADE_GAMES } from './agilidade';
import { DUPLA_GAMES } from './dupla';
import { DAMA_GAMES } from './dama';
import { XADREZ_GAMES } from './xadrez';

export const NEW_ARCADE_GAMES: GameMeta[] = [
  ...PEQUENOS_GAMES,
  ...TOQUE_GAMES,
  ...FISICA_GAMES,
  ...AGILIDADE_GAMES,
  ...DUPLA_GAMES,
  ...DAMA_GAMES,
  ...XADREZ_GAMES,
];
