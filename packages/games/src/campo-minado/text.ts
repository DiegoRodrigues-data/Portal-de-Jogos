// Textos do Campo Minado Orbital nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { SizeId } from './engine';

export type CampoText = {
  name: string;
  goal: (name: string) => string;
  keys: { size: string; move: string; open: string; flag: string; chord: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touchHelp: string;
  sizes: Record<SizeId, string>;
  /** "162 casas · 19 minas". */
  sizeLine: (cells: number, mines: number) => string;
  noRecord: string;
  won: string;
  lost: string;
  /** "Abriu 40 de 143 casas seguras". */
  stats: (opened: number, total: number) => string;
  newField: string;
  /** `tapOpen`/`tapFlag`: o que o toque faz agora (botão 🚩). */
  hud: { mines: string; tapOpen: string; tapFlag: string };
};

export const TEXT: Localized<CampoText> = {
  'pt-BR': {
    name: 'Campo Minado Orbital',
    goal: (name) =>
      `O campo cobre a tela e contorna ${name}. Abra todas as casas sem mina: cada número diz quantas minas há nas casas em volta. A primeira casa que você abrir nunca tem mina.`,
    keys: {
      size: '1 2 3 ou clique  tamanho',
      move: 'setas / WASD ou mouse  mover',
      open: 'espaço / Enter ou clique  abrir',
      flag: 'F ou botão direito  bandeira (B: clique põe bandeira)',
      chord: 'abrir um número com as bandeiras certas abre as vizinhas',
    },
    touchHelp:
      'Toque numa casa para abrir. Segure o dedo nela para pôr ou tirar a bandeira 🚩 — ou aperte o botão 🚩 e cada toque vira bandeira.',
    sizes: { pequeno: 'Pequeno', medio: 'Médio', grande: 'Grande' },
    sizeLine: (cells, mines) => `${cells} casas · ${mines} minas`,
    noRecord: 'Ainda sem recorde.',
    won: 'Campo limpo!',
    lost: 'Mina!',
    stats: (opened, total) => `Abriu ${opened} de ${total} casas seguras`,
    newField: 'Novo campo (Enter)',
    hud: { mines: 'MINAS', tapOpen: 'TOQUE: ABRIR', tapFlag: 'TOQUE: 🚩 BANDEIRA' },
  },
  en: {
    name: 'Orbital Minesweeper',
    goal: (name) =>
      `The field covers the screen and goes around ${name}. Open every cell without a mine: each number tells how many mines are in the cells around it. The first cell you open never has a mine.`,
    keys: {
      size: '1 2 3 or click  size',
      move: 'arrows / WASD or mouse  move',
      open: 'space / Enter or click  open',
      flag: 'F or right button  flag (B: click flags)',
      chord: 'opening a number with the right flags opens its neighbours',
    },
    touchHelp:
      'Tap a cell to open it. Hold your finger on it to put or remove a flag 🚩 — or press the 🚩 button and every tap becomes a flag.',
    sizes: { pequeno: 'Small', medio: 'Medium', grande: 'Large' },
    sizeLine: (cells, mines) => `${cells} cells · ${mines} mines`,
    noRecord: 'No record yet.',
    won: 'Field cleared!',
    lost: 'Mine!',
    stats: (opened, total) => `Opened ${opened} of ${total} safe cells`,
    newField: 'New field (Enter)',
    hud: { mines: 'MINES', tapOpen: 'TAP: OPEN', tapFlag: 'TAP: 🚩 FLAG' },
  },
  es: {
    name: 'Buscaminas Orbital',
    goal: (name) =>
      `El campo cubre la pantalla y rodea a ${name}. Abre todas las casillas sin mina: cada número dice cuántas minas hay en las casillas de alrededor. La primera casilla que abras nunca tiene mina.`,
    keys: {
      size: '1 2 3 o clic  tamaño',
      move: 'flechas / WASD o ratón  mover',
      open: 'espacio / Enter o clic  abrir',
      flag: 'F o botón derecho  bandera (B: el clic pone bandera)',
      chord: 'abrir un número con las banderas correctas abre las vecinas',
    },
    touchHelp:
      'Toca una casilla para abrirla. Mantén el dedo en ella para poner o quitar la bandera 🚩 — o pulsa el botón 🚩 y cada toque pone bandera.',
    sizes: { pequeno: 'Pequeño', medio: 'Mediano', grande: 'Grande' },
    sizeLine: (cells, mines) => `${cells} casillas · ${mines} minas`,
    noRecord: 'Aún sin récord.',
    won: '¡Campo limpio!',
    lost: '¡Mina!',
    stats: (opened, total) => `Abriste ${opened} de ${total} casillas seguras`,
    newField: 'Nuevo campo (Enter)',
    hud: { mines: 'MINAS', tapOpen: 'TOQUE: ABRIR', tapFlag: 'TOQUE: 🚩 BANDERA' },
  },
};
