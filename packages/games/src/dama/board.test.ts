// Testes das regras de damas (board.ts): gerador de lances em posições conhecidas, lei da
// maioria, cadeias, promoção, dama de longo alcance, contagem de lances (perft) e empates.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { mulberry32 } from '../shared/random';
import {
  BoardRules,
  captureMoves,
  destination,
  initialPosition,
  isKing,
  legalMoves,
  Move,
  outcome,
  perft,
  play,
  Position,
  positionKey,
  setupPosition,
  sideOf,
  square,
  squareName,
} from './board';

const R8: BoardRules = { size: 8, rows: 3, majority: true, kingDraw: 20, repetitions: 3 };
const R6: BoardRules = { size: 6, rows: 2, majority: false, kingDraw: 20, repetitions: 3 };
const sq = (n: string) => square(8, n);
const names = (m: Move) => ({
  from: squareName(8, m.from),
  path: m.path.map((s) => squareName(8, s)),
  captured: m.captured.map((s) => squareName(8, s)).sort(),
});

describe('Dama: tabuleiro e posição inicial', () => {
  it('casas escuras, 12 peças de cada lado no 8×8 e 6 no 6×6', () => {
    const p = initialPosition(R8);
    assert.equal(p.cells.filter((c) => c === 1).length, 12);
    assert.equal(p.cells.filter((c) => c === -1).length, 12);
    assert.equal(p.cells[sq('a1')], 1, 'a1 é escura e das brancas');
    assert.equal(p.cells[sq('h8')], -1);
    assert.equal(p.cells[sq('b1')], 0, 'b1 é clara');
    const q = initialPosition(R6);
    assert.equal(q.cells.filter((c) => c === 1).length, 6);
    assert.equal(q.cells.filter((c) => c === -1).length, 6);
    assert.equal(q.cells[square(6, 'a1')], 1);
  });

  it('notação: a1 embaixo à esquerda, ida e volta', () => {
    assert.equal(sq('a1'), 56);
    assert.equal(sq('h8'), 7);
    for (let s = 0; s < 64; s++) {
      assert.equal(sq(squareName(8, s)), s);
    }
  });

  it('contagem de lances da posição inicial (perft 1–4: 7, 49, 302, 1469)', () => {
    const p = initialPosition(R8);
    assert.deepEqual(
      [1, 2, 3, 4].map((d) => perft(p, R8, d)),
      [7, 49, 302, 1469],
    );
  });

  it('6×6: 5 lances no começo', () => {
    assert.equal(legalMoves(initialPosition(R6), R6).length, 5);
  });
});

describe('Dama: peça comum', () => {
  it('anda uma casa para a frente na diagonal (brancas sobem, pretas descem)', () => {
    const p = setupPosition(8, ['d4'], ['e7']);
    assert.deepEqual(
      legalMoves(p, R8)
        .map((m) => names(m).path[0])
        .sort(),
      ['c5', 'e5'],
    );
    const b = { ...p, turn: -1 as const };
    assert.deepEqual(
      legalMoves(b, R8)
        .map((m) => names(m).path[0])
        .sort(),
      ['d6', 'f6'],
    );
  });

  it('captura para trás', () => {
    const p = setupPosition(8, ['d4'], ['c3', 'h8']);
    const moves = legalMoves(p, R8);
    assert.equal(moves.length, 1);
    assert.deepEqual(names(moves[0]), { from: 'd4', path: ['b2'], captured: ['c3'] });
  });

  it('captura obrigatória: quem não captura não anda', () => {
    const p = setupPosition(8, ['a3', 'd4'], ['e5', 'h8']);
    const moves = legalMoves(p, R8);
    assert.equal(moves.length, 1);
    assert.deepEqual(names(moves[0]), { from: 'd4', path: ['f6'], captured: ['e5'] });
  });

  it('captura em cadeia, em zigue-zague, até não dar mais', () => {
    const p = setupPosition(8, ['a1'], ['b2', 'b4', 'd6', 'h8']);
    const moves = legalMoves(p, R8);
    assert.equal(moves.length, 1);
    assert.deepEqual(names(moves[0]), { from: 'a1', path: ['c3', 'a5'], captured: ['b2', 'b4'] });
    const q = setupPosition(8, ['c1'], ['d2', 'f4', 'f6', 'a8']);
    const chain = legalMoves(q, R8);
    assert.equal(chain.length, 1);
    assert.deepEqual(names(chain[0]), { from: 'c1', path: ['e3', 'g5', 'e7'], captured: ['d2', 'f4', 'f6'] });
  });

  it('lei da maioria: só o lance que captura mais; sem ela, todos', () => {
    const p = setupPosition(8, ['b2', 'a5'], ['c3', 'e5', 'b6']);
    const most = legalMoves(p, R8);
    assert.equal(most.length, 1);
    assert.deepEqual(names(most[0]), { from: 'b2', path: ['d4', 'f6'], captured: ['c3', 'e5'] });
    const free = legalMoves(p, { majority: false });
    assert.equal(free.length, 2);
  });

  it('lei da maioria pela quantidade: dama e peça capturando uma cada valem igual', () => {
    const p = setupPosition(8, ['Ka7', 'f2'], ['d4', 'g3']);
    const moves = legalMoves(p, R8).map(names);
    assert.equal(moves.length, 2);
    assert.ok(moves.some((m) => m.from === 'a7' && m.captured[0] === 'd4'));
    assert.ok(moves.some((m) => m.from === 'f2' && m.captured[0] === 'g3'));
  });

  it('promove ao terminar o lance na última fila', () => {
    const p = setupPosition(8, ['e6'], ['f7', 'a1']);
    const [m] = legalMoves(p, R8);
    assert.deepEqual(names(m), { from: 'e6', path: ['g8'], captured: ['f7'] });
    assert.equal(m.promotes, true);
    assert.equal(play(p, m).cells[sq('g8')], 2);
    const walk = setupPosition(8, ['b7'], ['h1']);
    const up = legalMoves(walk, R8);
    assert.ok(up.every((x) => x.promotes));
  });

  it('passa pela última fila capturando e continua: não vira dama', () => {
    const p = setupPosition(8, ['e6'], ['d7', 'b7', 'h1']);
    const [m] = legalMoves(p, R8);
    assert.deepEqual(names(m), { from: 'e6', path: ['c8', 'a6'], captured: ['b7', 'd7'] });
    assert.equal(m.promotes, false);
    const after = play(p, m);
    assert.equal(after.cells[sq('a6')], 1, 'segue como peça comum');
    assert.equal(after.cells[sq('d7')], 0);
    assert.equal(after.cells[sq('b7')], 0);
  });

  it('pretas: mesmas regras, de cima para baixo', () => {
    const p = setupPosition(8, ['d3', 'h8'], ['e4'], -1);
    const [m] = legalMoves(p, R8);
    assert.deepEqual(names(m), { from: 'e4', path: ['c2'], captured: ['d3'] });
    const crown = setupPosition(8, ['a7'], ['c2'], -1);
    const down = legalMoves(crown, R8);
    assert.equal(down.length, 2);
    assert.ok(down.every((x) => x.promotes));
  });
});

describe('Dama: dama de longo alcance', () => {
  it('anda quantas casas livres quiser nas quatro diagonais', () => {
    const p = setupPosition(8, ['Ka1'], ['a7']);
    assert.equal(legalMoves(p, R8).length, 7);
    const c = setupPosition(8, ['Kd4'], ['h2']);
    // d4: a1..c3 (3), e5..h8 (4), a7..c5 (3), e3..f2.. g1 (3)
    assert.equal(legalMoves(c, R8).length, 13);
  });

  it('captura de longe e pode parar em qualquer casa livre depois', () => {
    const p = setupPosition(8, ['Ka1'], ['d4']);
    const moves = legalMoves(p, R8).map(names);
    assert.deepEqual(moves.map((m) => m.path[0]).sort(), ['e5', 'f6', 'g7', 'h8']);
    assert.ok(moves.every((m) => m.captured[0] === 'd4'));
  });

  it('com a lei da maioria, precisa parar na casa que deixa continuar', () => {
    const p = setupPosition(8, ['Ka1'], ['d4', 'g5']);
    const moves = legalMoves(p, R8).map(names);
    assert.deepEqual(moves, [{ from: 'a1', path: ['f6', 'h4'], captured: ['d4', 'g5'] }]);
  });

  it('não pula duas peças juntas nem a própria peça', () => {
    const p = setupPosition(8, ['Ka1', 'f6'], ['c3', 'd4']);
    assert.equal(captureMoves(p).length, 0);
    const q = setupPosition(8, ['Ka1', 'c3'], ['e5']);
    assert.equal(captureMoves(q).length, 0);
  });

  it('a peça capturada fica no tabuleiro até o fim do lance: bloqueia e não é pulada de novo', () => {
    // a1xc3 (pousa em e5), e5xd6 (c7), c7xb6 (a5): de a5 a diagonal passa por c3, já capturada,
    // e d2 atrás dela não pode ser capturada
    const p = setupPosition(8, ['Ka1'], ['c3', 'd6', 'b6', 'd2']);
    const moves = legalMoves(p, R8).map(names);
    assert.ok(moves.length > 0);
    assert.ok(
      moves.every((m) => m.captured.length === 3),
      JSON.stringify(moves),
    );
    assert.ok(moves.every((m) => !(m.captured.includes('c3') && m.captured.includes('d2'))));
    assert.ok(moves.some((m) => m.path.includes('a5')));
  });

  it('o lance da dama pode passar de novo pela casa de onde ela saiu', () => {
    // c3xd4 (e5), e5xd6 (c7), c7xb6 (a5) e de a5, passando por c3 (vazia), xd2 (e1)
    const p = setupPosition(8, ['Kc3'], ['d4', 'd6', 'b6', 'd2']);
    const moves = legalMoves(p, R8).map(names);
    assert.deepEqual(moves, [
      { from: 'c3', path: ['e5', 'c7', 'a5', 'e1'], captured: ['b6', 'd2', 'd4', 'd6'] },
    ]);
  });
});

/** Confere um lance contra a posição: cada trecho é uma diagonal com exatamente uma peça adversária ainda não capturada e o resto livre. */
function checkMove(pos: Position, m: Move) {
  const n = pos.size;
  const side = sideOf(pos.cells[m.from]);
  const cells = pos.cells.slice();
  const piece = cells[m.from];
  cells[m.from] = 0;
  let at = m.from;
  const taken = new Set<number>();
  for (const land of m.path) {
    const dr = Math.sign(Math.floor(land / n) - Math.floor(at / n));
    const dc = Math.sign((land % n) - (at % n));
    const steps = Math.abs(Math.floor(land / n) - Math.floor(at / n));
    assert.equal(steps, Math.abs((land % n) - (at % n)), 'diagonal');
    assert.ok(isKing(piece) || steps <= 2, 'peça comum anda/pula curto');
    const between: number[] = [];
    for (let k = 1; k < steps; k++) {
      const s = at + k * (dr * n + dc);
      if (cells[s] !== 0) {
        between.push(s);
      }
    }
    assert.equal(cells[land], 0, 'pousa em casa livre');
    if (m.captured.length > 0) {
      assert.equal(between.length, 1, 'uma peça por salto');
      assert.equal(sideOf(cells[between[0]]), -side);
      assert.ok(!taken.has(between[0]), 'não pula a mesma peça duas vezes');
      taken.add(between[0]);
    } else {
      assert.equal(between.length, 0);
    }
    at = land;
  }
  assert.deepEqual(
    [...taken].sort((a, b) => a - b),
    [...m.captured].sort((a, b) => a - b),
  );
  assert.equal(new Set(m.captured).size, m.captured.length);
}

describe('Dama: partidas ao acaso conferindo cada lance', () => {
  it('todo lance gerado é válido e a captura máxima é respeitada', () => {
    for (const rules of [R8, R6]) {
      for (let seed = 1; seed <= 40; seed++) {
        const rng = mulberry32(seed);
        let pos = initialPosition(rules);
        for (let ply = 0; ply < 400; ply++) {
          const moves = legalMoves(pos, rules);
          if (outcome(pos, moves, rules)) {
            break;
          }
          const all = legalMoves(pos, { majority: false });
          const caps = all.filter((m) => m.captured.length > 0);
          if (caps.length > 0) {
            assert.ok(
              moves.every((m) => m.captured.length > 0),
              'captura obrigatória',
            );
            if (rules.majority) {
              const most = Math.max(...caps.map((m) => m.captured.length));
              assert.ok(moves.every((m) => m.captured.length === most));
            }
          }
          for (const m of moves) {
            checkMove(pos, m);
            const end = Math.floor(destination(m) / rules.size);
            const crown = pos.turn === 1 ? 0 : rules.size - 1;
            assert.equal(m.promotes, !isKing(pos.cells[m.from]) && end === crown);
          }
          pos = play(pos, moves[Math.floor(rng() * moves.length)]);
        }
      }
    }
  });
});

describe('Dama: fim de partida', () => {
  it('sem peças ou sem lance, perde quem está na vez', () => {
    const none = setupPosition(8, ['d4'], [], -1);
    assert.deepEqual(outcome(none, legalMoves(none, R8), R8), { winner: 1, reason: 'pieces' });
    // preta em a7 bloqueada por b6 (com c5 ocupada: não dá para capturar)
    const blocked = setupPosition(8, ['b6', 'c5'], ['a7'], -1);
    assert.deepEqual(outcome(blocked, legalMoves(blocked, R8), R8), { winner: 1, reason: 'blocked' });
  });

  it('lances só de damas sem captura contam para o empate; peça comum ou captura zera', () => {
    let p = setupPosition(8, ['Ka1', 'h2'], ['Kb8', 'g7']);
    p = play(p, { from: sq('a1'), path: [sq('b2')], captured: [], promotes: false });
    assert.equal(p.quiet, 1);
    p = play(p, { from: sq('b8'), path: [sq('a7')], captured: [], promotes: false });
    assert.equal(p.quiet, 2);
    p = play(p, { from: sq('h2'), path: [sq('g3')], captured: [], promotes: false });
    assert.equal(p.quiet, 0);
    const many = { ...p, quiet: 20 };
    assert.deepEqual(outcome(many, legalMoves(many, R8), R8), { winner: 0, reason: 'kings' });
  });

  it('a mesma posição pela terceira vez empata', () => {
    let p = setupPosition(8, ['Ka1'], ['Kh2']);
    const seen = new Map([[positionKey(p), 1]]);
    const moves: [string, string][] = [
      ['a1', 'b2'],
      ['h2', 'g1'],
      ['b2', 'a1'],
      ['g1', 'h2'],
    ];
    let end = null;
    for (let round = 0; round < 2 && !end; round++) {
      for (const [a, b] of moves) {
        p = play(p, { from: sq(a), path: [sq(b)], captured: [], promotes: false });
        const k = positionKey(p);
        seen.set(k, (seen.get(k) ?? 0) + 1);
        end = outcome(p, legalMoves(p, R8), R8, seen.get(k));
        if (end) {
          break;
        }
      }
    }
    assert.deepEqual(end, { winner: 0, reason: 'repetition' });
    assert.equal(p.cells[sq('a1')], 2);
  });
});
