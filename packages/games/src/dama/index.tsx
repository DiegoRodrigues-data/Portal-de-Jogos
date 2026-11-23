// Dama (regras oficiais brasileiras, 8×8) contra o Guará ou a dois no mesmo aparelho.
// A tela está em DamaGame.tsx, a partida em engine.ts, as regras em board.ts e o
// adversário em ai.ts.
import { mapLocalized } from '../core/i18n';
import type { MiniGame } from '../types';
import { makeDamaGame } from './DamaGame';
import { TEXT } from './text';

export const dama: MiniGame = {
  id: 'dama',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: makeDamaGame('classic', TEXT),
  // o Guará é o adversário: os gestos dele são do jogo (ri quando captura, comemora com quem vence)
  directsHer: true,
  // toca direto nas casas: sem botões de toque
  orientation: 'any',
};
