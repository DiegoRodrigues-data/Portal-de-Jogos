// Testes da Dama Rápida: a variante 6×6 do motor da Dama (as regras completas estão
// testadas em dama/board.test.ts e dama/engine.test.ts).
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, PORTRAIT_SCREENS, touchZones } from '../shared/screens';
import { chooseMove, searchMove } from '../dama/ai';
import { legalMoves, Move, positionKey, setupPosition, square } from '../dama/board';
import {
  boardLayout,
  commit,
  configure,
  createGame,
  Game,
  humanTurn,
  KID,
  levelForAge,
  RULES,
  scoreOf,
  squareAt,
  startMatch,
  step,
  tap,
  undo,
  undoAllowedFor,
} from '../dama/engine';
import { VARIANT } from './engine';

const sq = (n: string) => square(6, n);

function newGame(level = 1, age?: number): Game {
  const g = createGame(VARIANT, { level, tuning: ageTuning(age), undo: undoAllowedFor(VARIANT, age) });
  startMatch(g);
  return g;
}

/** Joga pela interface: escolhe o lance com `pick` e toca no centro das casas do tabuleiro `board`. */
function autopilot(g: Game, board: Box, pick: (g: Game, rng: () => number) => Move, rng: () => number) {
  const n = g.rules.size;
  const cell = board.width / n;
  const touch = (s: number) =>
    tap(g, squareAt(n, board.width, (s % n) * cell + cell / 2, Math.floor(s / n) * cell + cell / 2));
  for (let guard = 0; guard < 100000 && g.phase === 'playing'; guard++) {
    if (!g.anim && !g.result && humanTurn(g)) {
      const m = pick(g, rng);
      const plies = g.stats.plies;
      touch(m.from);
      for (const s of m.path) {
        if (g.stats.plies === plies) {
          touch(s);
        }
      }
      assert.equal(g.stats.plies, plies + 1, 'o toque fez o lance');
    }
    step(g, 1 / 30, rng);
  }
}

describe('Dama Rápida', () => {
  it('6×6 com 6 peças de cada lado; as brancas (quem joga) começam', () => {
    const g = newGame();
    assert.equal(g.rules.size, 6);
    assert.equal(g.pos.cells.filter((c) => c === 1).length, 6);
    assert.equal(g.pos.cells.filter((c) => c === -1).length, 6);
    assert.equal(g.pos.turn, KID);
    assert.equal(g.moves.length, 5);
  });

  it('níveis 1–2: só a captura obrigatória (sem a lei da maioria); nível 3: com ela', () => {
    // a peça de a1 captura duas em cadeia (b2, b4); a de f2 captura uma (e3)
    const pos = setupPosition(6, ['a1', 'f2'], ['b2', 'b4', 'e3']);
    const g = newGame(1);
    g.pos = pos;
    g.moves = legalMoves(pos, g.rules);
    const counts = g.moves.map((m) => m.captured.length).sort();
    assert.ok(
      g.moves.every((m) => m.captured.length > 0),
      'captura obrigatória',
    );
    assert.deepEqual(counts, [1, 2]);
    configure(g, 3, 'guara');
    assert.deepEqual(
      legalMoves(pos, g.rules).map((m) => m.captured.length),
      [2],
    );
  });

  it('o toque escolhe a peça e o destino; o Guará responde', () => {
    const g = newGame(1);
    tap(g, sq('b2'));
    assert.equal(g.selected, sq('b2'));
    tap(g, sq('c3'));
    assert.equal(g.stats.moves, 1);
    for (let i = 0; i < 600 && (g.anim || !humanTurn(g)); i++) {
      step(g, 1 / 60, mulberry32(2));
    }
    assert.equal(g.stats.plies, 2);
  });

  it('desfazer sempre liberado (5–7 anos)', () => {
    for (const age of [5, 6, 7, undefined]) {
      assert.equal(undoAllowedFor(VARIANT, age), true);
    }
    const g = newGame(1, 5);
    const start = positionKey(g.pos);
    commit(g, g.moves[0]);
    for (let i = 0; i < 600 && (g.anim || !humanTurn(g)); i++) {
      step(g, 1 / 60, mulberry32(4));
    }
    assert.ok(g.undoAllowed && g.history.length > 0);
    undo(g);
    assert.equal(positionKey(g.pos), start);
  });

  it('o nível 3 vence o nível 1 na maioria; toda partida termina', () => {
    let wins = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = newGame(1);
      autopilot(
        g,
        { x: 0, y: 0, width: 480, height: 480 },
        (x, rng) => chooseMove(x.pos, x.rules, 3, rng),
        mulberry32(seed),
      );
      assert.equal(g.phase, 'over');
      if (g.result?.winner === KID) {
        wins++;
      }
    }
    assert.ok(wins >= 10, `venceu ${wins}/12`);
  });
});

const PX: Record<string, [number, number]> = {
  desktop: [1920, 1050],
  notebook: [1366, 768],
  tablet: [1024, 768],
  celular: [844, 390],
  'celular-retrato': [390, 844],
  'tablet-retrato': [768, 1024],
};

describe('Dama Rápida nas telas do portal', () => {
  it('deitado e em pé: o piloto automático que joga bem vence o Guará 1 tocando nas casas', () => {
    for (const s of [...LANDSCAPE_SCREENS, ...PORTRAIT_SCREENS]) {
      const host = hostLayout(...PX[s.name]);
      const bar = touchZones(s.width, s.height, host.scale, { left: 0, right: 0 }).bar;
      const l = boardLayout(s.width, s.height, s.her, bar);
      assert.ok((l.board.width / 6) * host.scale >= 60, `${s.name}: casa pequena`);
      const g = newGame(1);
      autopilot(g, l.board, (x, rng) => searchMove(x.pos, x.rules, 3, rng), mulberry32(PX[s.name][1]));
      assert.equal(g.phase, 'over', s.name);
      assert.equal(g.result?.winner, KID, s.name);
      assert.ok(scoreOf(g) >= RULES.winPoints);
    }
  });
});

describe('Dama Rápida pela idade', () => {
  it('nível padrão pela idade e o Guará mais devagar para os menores', () => {
    assert.equal(levelForAge(VARIANT, 5), 1);
    assert.equal(levelForAge(VARIANT, 6), 1);
    assert.equal(levelForAge(VARIANT, 7), 2);
    assert.equal(levelForAge(VARIANT, 4), 1);
    assert.equal(levelForAge(VARIANT), RULES.variants.rapida.noAge);
    const thinkAfter = (age?: number) => {
      const g = newGame(1, age);
      commit(g, g.moves[0]);
      while (g.anim) {
        step(g, 1 / 60);
      }
      return g.think;
    };
    assert.equal(thinkAfter(), RULES.think);
    assert.ok(thinkAfter(5) > RULES.think * 1.3);
    assert.equal(thinkAfter(8), RULES.think);
  });
});
