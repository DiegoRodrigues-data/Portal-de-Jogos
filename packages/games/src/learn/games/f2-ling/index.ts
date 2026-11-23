// Jogos do grupo f2-ling (3º ao 5º ano, 8 a 10 anos): língua portuguesa e idiomas.
import type { LearnGameDef } from '../../types';
import { cacaAoErro } from './caca-ao-erro';
import { classeDasPalavras, sinonimosEAntonimos } from './classes-e-sentidos';
import { dedosVelozes } from './dedos-velozes';
import { detetiveDeTextos } from './detetive-de-textos';
import { ditadoDoGuara } from './ditado';
import {
  dialogosNaViagem,
  escuteEEscreva,
  falsosAmigos,
  monteAFrase,
  verbosEmAcao,
  vocabularioTematico,
} from './idiomas';
import { montaHistorias } from './monta-historias';
import { palavrasCruzadas } from './palavras-cruzadas';
import { pontuacaoEmCena } from './pontuacao-em-cena';
import { silabaForte } from './silaba-forte';

export const F2_LING_DEFS: LearnGameDef[] = [
  ditadoDoGuara,
  cacaAoErro,
  silabaForte,
  pontuacaoEmCena,
  classeDasPalavras,
  sinonimosEAntonimos,
  detetiveDeTextos,
  montaHistorias,
  palavrasCruzadas,
  dedosVelozes,
  monteAFrase,
  dialogosNaViagem,
  escuteEEscreva,
  verbosEmAcao,
  falsosAmigos,
  vocabularioTematico,
];
