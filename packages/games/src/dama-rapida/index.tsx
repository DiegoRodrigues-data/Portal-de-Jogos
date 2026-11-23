// Dama Rápida (6×6, 5–7 anos) contra o Guará ou a dois no mesmo aparelho. A tela e o motor
// são os da Dama (src/dama), com a variante 'rapida'.
import { mapLocalized } from '../core/i18n';
import { makeDamaGame } from '../dama/DamaGame';
import type { MiniGame } from '../types';
import { VARIANT } from './engine';
import { TEXT } from './text';

export const damaRapida: MiniGame = {
  id: 'dama-rapida',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: makeDamaGame(VARIANT, TEXT),
  directsHer: true,
  orientation: 'any',
};
