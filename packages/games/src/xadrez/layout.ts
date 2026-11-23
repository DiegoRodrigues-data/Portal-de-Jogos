// Mesa dos jogos de tabuleiro (Xadrez do Guará e Xadrez dos Peões): onde ficam o
// tabuleiro e a coluna de controles (vez de quem, avisos, dica, desfazer, girar) na área
// do jogo, sem ficar embaixo do Guará nem da barra do portal. O Guará é o adversário
// sentado do outro lado da mesa (à direita, embaixo). Puro: os testes conferem as telas.
import type { Box } from '../shared/layout';
import { herBody } from '../shared/layout';
import { touchZones } from '../shared/screens';

export type TableLayout = {
  /** O tabuleiro (quadrado), em pixels do jogo. */
  board: Box;
  /** Os controles: coluna ao lado do tabuleiro (deitado) ou faixa embaixo dele (em pé). */
  controls: Box;
  portrait: boolean;
  /** Lado de uma casa. */
  cell: number;
};

/** Medidas da mesa em px da tela (divididas pela escala do portal para virar px do jogo). */
export const TABLE = {
  margin: 14,
  /** Largura da coluna de controles deitado e altura da faixa em pé. */
  column: 236,
  strip: 150,
};

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Maior quadrado centrado em `area` (com `side` no máximo). */
function square(area: Box, side = Infinity): Box {
  const s = Math.max(0, Math.min(area.width, area.height, side));
  return { x: area.x + (area.width - s) / 2, y: area.y + (area.height - s) / 2, width: s, height: s };
}

/**
 * Mesa para uma área de `width`×`height` com o Guará em `her` (caixa do mascote) e o
 * portal mostrando a área com escala `scale` (os controles não encolhem com ela).
 */
export function tableLayout(width: number, height: number, her: Box, scale = 1): TableLayout {
  const k = 1 / (scale || 1);
  const m = TABLE.margin * k;
  const body = herBody(her);
  const bar = touchZones(width, height, scale, { left: 0, right: 0 }).bar;
  const portrait = height > width;
  if (portrait) {
    const strip = TABLE.strip * k;
    const top = bar.y + bar.height + m / 2;
    const area = { x: m, y: top, width: width - 2 * m, height: body.y - top - strip - 2 * m };
    const board = square(area);
    board.y = top; // encostado em cima, a faixa logo abaixo
    const y = board.y + board.height + m;
    const controls = { x: m, y, width: Math.max(0, body.x - 2 * m), height: Math.max(strip, height - y - m) };
    // ao lado do Guará: a faixa só vai até onde ele começa
    return { board, controls, portrait, cell: board.width / 8 };
  }
  const column = TABLE.column * k;
  const left = m + column + m;
  const right = body.x - m;
  // o tabuleiro pode chegar perto da barra: ou fica à esquerda dela, ou abaixo dela
  const free = { x: left, y: m, width: right - left, height: height - 2 * m };
  let board = square(free);
  if (overlaps(board, bar)) {
    const beside = square({ ...free, width: Math.min(free.width, bar.x - m - left) });
    const below = square({ ...free, y: bar.y + bar.height + m / 2, height: height - bar.height - m * 1.5 });
    board = beside.width >= below.width ? beside : below;
  }
  const controls = { x: m, y: m, width: column, height: height - 2 * m };
  // coluna encostada no tabuleiro (fica no meio quando sobra espaço à esquerda)
  controls.x = Math.max(m, board.x - m - column);
  return { board, controls, portrait, cell: board.width / 8 };
}

/** Casa (0..63) sob o ponto (px do jogo), com o tabuleiro girado ou não; -1 fora dele. */
export function squareAt(layout: TableLayout, x: number, y: number, flipped: boolean): number {
  const b = layout.board;
  const col = Math.floor((x - b.x) / layout.cell);
  const row = Math.floor((y - b.y) / layout.cell);
  if (col < 0 || col > 7 || row < 0 || row > 7) {
    return -1;
  }
  return flipped ? row * 8 + (7 - col) : (7 - row) * 8 + col;
}

/** Canto de cima à esquerda da casa `sq`, relativo ao tabuleiro. */
export function squareXY(layout: TableLayout, sq: number, flipped: boolean): { x: number; y: number } {
  const file = sq & 7;
  const rank = sq >> 3;
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  return { x: col * layout.cell, y: row * layout.cell };
}
