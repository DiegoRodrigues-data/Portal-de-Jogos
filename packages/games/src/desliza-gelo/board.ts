// Onde cabe o tabuleiro: o maior retângulo livre da arena (fora do corpo do Guará, do
// placar, da barra do portal e dos botões de toque) que comporta uma grade de
// `cols`×`rows` células quadradas. Puro: o motor e os testes usam.
import type { Box } from '../shared/layout';

export type BoardFit = { cell: number; ox: number; oy: number };

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/**
 * Procura entre os retângulos formados pelas bordas dos bloqueios o que dá a maior
 * célula (até `maxCell`), e centra a grade nele. `margin` é a folga em volta da grade.
 */
export function fitBoard(
  width: number,
  height: number,
  blocks: Box[],
  cols: number,
  rows: number,
  margin: number,
  maxCell = Infinity,
): BoardFit {
  const xs = new Set<number>([0, width]);
  const ys = new Set<number>([0, height]);
  for (const b of blocks) {
    xs.add(Math.max(0, Math.min(width, b.x)));
    xs.add(Math.max(0, Math.min(width, b.x + b.width)));
    ys.add(Math.max(0, Math.min(height, b.y)));
    ys.add(Math.max(0, Math.min(height, b.y + b.height)));
  }
  const sx = [...xs].sort((a, b) => a - b);
  const sy = [...ys].sort((a, b) => a - b);
  let best: BoardFit = { cell: 0, ox: 0, oy: 0 };
  let bestArea = 0;
  for (let i = 0; i < sx.length; i++) {
    for (let j = i + 1; j < sx.length; j++) {
      for (let k = 0; k < sy.length; k++) {
        for (let l = k + 1; l < sy.length; l++) {
          const r = { x: sx[i], y: sy[k], width: sx[j] - sx[i], height: sy[l] - sy[k] };
          if (blocks.some((b) => overlaps(r, b))) {
            continue;
          }
          const cell = Math.min(maxCell, (r.width - 2 * margin) / cols, (r.height - 2 * margin) / rows);
          // empate (célula no teto): o retângulo maior deixa a grade mais no meio da área livre
          const area = r.width * r.height;
          if (cell > best.cell + 1e-6 || (cell > best.cell - 1e-6 && area > bestArea)) {
            bestArea = area;
            best = { cell, ox: r.x + (r.width - cols * cell) / 2, oy: r.y + (r.height - rows * cell) / 2 };
          }
        }
      }
    }
  }
  return best;
}
