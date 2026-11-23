// Jogos do grupo ei-b: Educação Infantil (4 e 5 anos) — idiomas de ouvido, natureza e mundo,
// emoções e convivência, autocontrole e movimento, artes e música.
import type { LearnGameDef } from '../../types';
import { carinhasDoGuara, oQueEuFaco } from './convivencia';
import { guaraMandou, oucaEToqueEspanhol, oucaEToqueIngles } from './idiomas';
import { atelieDasCores, bandinha, estatua, sigaATrilha } from './movimento';
import { bichosDoCerrado, cincoSentidos, diaENoite, hortaDoGuara, ondeEsta, queRoupaEuUso } from './natureza';

export const EI_B_DEFS: LearnGameDef[] = [
  oucaEToqueIngles,
  oucaEToqueEspanhol,
  guaraMandou,
  bichosDoCerrado,
  diaENoite,
  queRoupaEuUso,
  hortaDoGuara,
  cincoSentidos,
  ondeEsta,
  carinhasDoGuara,
  oQueEuFaco,
  estatua,
  sigaATrilha,
  atelieDasCores,
  bandinha,
];
