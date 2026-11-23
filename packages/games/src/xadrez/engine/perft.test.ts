// Testes essenciais do motor copiado do Peão Brabo (../Xadrez/packages/engine/test/engine.test.ts),
// trazidos em 2026-11-23: perft nas posições clássicas (só as profundidades rápidas), FEN ida e
// volta, make/unmake, promoção, en passant, mate e afogamento. Garantem que a cópia não quebrou.
import { describe, expect, it } from 'vitest';

import { Board } from './board';
import { mulberry32 } from './bot';
import { analyze, legalMovesUci, MATE_SCORE, perft, pickMove, START_FEN } from './index';

const KIWIPETE = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
const POS3 = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1';
const POS4 = 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1';
const POS5 = 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8';

describe('perft (valores conhecidos)', () => {
  const cases: [string, string, number[]][] = [
    ['inicial', START_FEN, [20, 400, 8902, 197281]],
    ['kiwipete (roque, en passant, promoção)', KIWIPETE, [48, 2039, 97862]],
    ['posição 3 (en passant e xeques descobertos)', POS3, [14, 191, 2812, 43238]],
    ['posição 4 (promoções e roque)', POS4, [6, 264, 9467]],
    ['posição 5', POS5, [44, 1486, 62379]],
  ];
  for (const [name, fen, counts] of cases) {
    it(name, () => {
      counts.forEach((n, i) => expect(perft(fen, i + 1)).toBe(n));
    });
  }

  it('posição 4 espelhada', () => {
    expect(perft('r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1', 3)).toBe(9467);
  });
});

describe('tabuleiro', () => {
  it('FEN ida e volta', () => {
    for (const fen of [START_FEN, KIWIPETE, POS3, POS4, POS5]) {
      expect(new Board(fen).toFen()).toBe(fen);
    }
  });

  it('make/unmake restaura posição e hash', () => {
    const b = new Board(KIWIPETE);
    const fen = b.toFen();
    for (const m of b.legalMoves()) {
      b.make(m);
      const after = new Board(b.toFen());
      expect(after.hashLo).toBe(b.hashLo);
      expect(after.hashHi).toBe(b.hashHi);
      b.unmake(m);
      expect(b.toFen()).toBe(fen);
    }
  });

  it('promoções geram as 4 peças e en passant aparece', () => {
    expect(legalMovesUci('8/P7/8/8/8/8/8/k6K w - - 0 1')).toEqual(
      expect.arrayContaining(['a7a8q', 'a7a8r', 'a7a8b', 'a7a8n']),
    );
    expect(legalMovesUci('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3')).toContain('e5f6');
  });
});

describe('busca e jogador simulado', () => {
  it('acha o mate em 1 e reconhece mate e afogamento', () => {
    const r = analyze('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4', { maxDepth: 4 });
    expect(r.best).toBe('f3f7');
    expect(r.score).toBe(MATE_SCORE - 1);
    expect(analyze('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3').best).toBeNull();
    const stalemate = analyze('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(stalemate.best).toBeNull();
    expect(stalemate.score).toBe(0);
  });

  it('pickMove é determinístico com o mesmo rng e o relógio parado', () => {
    for (const elo of [250, 600, 1000]) {
      const a = [START_FEN, KIWIPETE].map((f) => pickMove(f, { elo, rng: mulberry32(42), now: () => 0 }).uci);
      const b = [START_FEN, KIWIPETE].map((f) => pickMove(f, { elo, rng: mulberry32(42), now: () => 0 }).uci);
      expect(a).toEqual(b);
    }
  });
});
