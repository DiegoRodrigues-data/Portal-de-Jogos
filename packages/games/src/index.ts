// Registro dos minijogos do portal. Um jogo novo: uma pasta com um MiniGame (types.ts),
// uma linha aqui e a ficha dele no catálogo (@portal/shared, catalog.ts) com o mesmo id.
import { sigaOMestre } from './siga-o-mestre';
import { memoria } from './memoria';
import { pinturaTerritorio } from './pintura-territorio';
import { guardia } from './guardia';
import { pegaPresente } from './pega-presente';
import { escondeEsconde } from './esconde-esconde';
import { dueloReflexo } from './duelo-reflexo';
import { serpenteOrbital } from './serpente-orbital';
import { limpaTela } from './limpa-tela';
import { fliperama } from './fliperama';
import { blocosCaindo } from './blocos-caindo';
import { campoMinado } from './campo-minado';
import { forca, forcaEspanhol, forcaIngles } from './forca';
import { astroDefensor } from './astro-defensor';
import { coletaOrbital } from './coleta-orbital';
import { defesaDeBase } from './defesa-de-base';
import { desvioInfinito } from './desvio-infinito';
import { labirintoCronometrado } from './labirinto-cronometrado';
import { lancamentoOrbital } from './lancamento-orbital';
import { notEco } from './noteco';
import { pousoLunar } from './pouso-lunar';
import { rebatedor } from './rebatedor';
import { saltoRitmico } from './salto-ritmico';
import { LEARN_DEFS, laboratorio, learnMiniGame } from './learn';
import { NEW_MINI_GAMES } from './novos';
import type { MiniGame } from './types';

export * from './core';
export * from './host';
export { HerBoxContext, HostScaleContext, speak } from './shared/Panel';
export { isMuted, subscribeMuted, toggleMuted } from './shared/audio/player';
export { dueByGame, levelsByGame, mergeLearnMemory, onLearnSave, setLearnPlayer } from './learn';
export type {
  Box,
  GameEventInfo,
  MiniGame,
  MiniGameProps,
  Portrait,
  TouchButton,
  TouchLayout,
} from './types';

export const MINI_GAMES: MiniGame[] = [
  astroDefensor,
  coletaOrbital,
  defesaDeBase,
  desvioInfinito,
  labirintoCronometrado,
  lancamentoOrbital,
  notEco,
  pousoLunar,
  rebatedor,
  saltoRitmico,
  sigaOMestre,
  memoria,
  pinturaTerritorio,
  guardia,
  pegaPresente,
  escondeEsconde,
  dueloReflexo,
  serpenteOrbital,
  limpaTela,
  fliperama,
  blocosCaindo,
  campoMinado,
  forca,
  forcaIngles,
  forcaEspanhol,
  // jogos casuais da Fase 13
  ...NEW_MINI_GAMES,
  // jogos de conteúdo (moldes de aprendizagem)
  ...LEARN_DEFS.map(learnMiniGame),
  // laboratório dos moldes (fora do catálogo: só em /jogar/laboratorio)
  learnMiniGame(laboratorio),
];

export const GAME_COMPONENTS: Record<string, MiniGame> = Object.fromEntries(MINI_GAMES.map((g) => [g.id, g]));
