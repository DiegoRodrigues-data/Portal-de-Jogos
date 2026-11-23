// Testes do Xadrez dos Peões: lances, capturas, vitórias (chegar, travar, capturar todos),
// os três jeitos do Guará, dica, desfazer, pela idade, pilotos automáticos e a mesa nas
// telas do portal.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, PORTRAIT_SCREENS } from '../shared/screens';
import { squareAt, squareXY, tableLayout } from '../xadrez/layout';
import {
  bestMove,
  capturesBy,
  cellsFrom,
  chooseMove,
  createGame,
  Game,
  guaraMove,
  guaraTurn,
  hint,
  humanTurn,
  legalMoves,
  levelForAge,
  modeId,
  nearEnd,
  outcomeFor,
  play,
  RULES,
  scoreOf,
  squareName,
  startMatch,
  step,
  tap,
  togglePause,
  undo,
  type Color,
  type MatchOptions,
} from './engine';

const sq = (name: string) => (name.charCodeAt(1) - 49) * 8 + (name.charCodeAt(0) - 97);

function newGame(opts: MatchOptions = {}, age?: number): Game {
  const g = createGame(ageTuning(age));
  startMatch(g, { mode: 'dois', ...opts });
  return g;
}

/** Quem toca joga pelo nível `level` (0 ao acaso, 1 guloso, 2 busca); o Guará pelo dele. */
function autoplay(g: Game, level: number, rng: () => number) {
  for (let ply = 0; g.phase === 'playing' && ply < 200; ply++) {
    if (guaraTurn(g)) {
      guaraMove(g, rng);
    } else {
      const m = chooseMove(g.cells, g.side, level, rng)!;
      assert.ok(play(g, m.from, m.to));
    }
  }
}

describe('Xadrez dos Peões: regras', () => {
  it('começa com 16 lances (cada peão anda uma ou duas casas)', () => {
    const g = newGame();
    assert.equal(legalMoves(g.cells, 'w').length, 16);
    tap(g, sq('c2'));
    assert.deepEqual(g.targets.map((t) => squareName(t.to)).sort(), ['c3', 'c4']);
    tap(g, sq('c4'));
    assert.equal(g.side, 'b');
  });

  it('peão travado não anda; captura na diagonal, nunca para a frente', () => {
    const cells = cellsFrom([
      '........',
      '........',
      '........',
      '........',
      '...b....',
      '...w....',
      '........',
      '........',
    ]);
    const g = newGame({ cells });
    tap(g, sq('d3'));
    assert.equal(g.message, 'noMoves');
    const c = cellsFrom([
      '........',
      '........',
      '........',
      '........',
      '..b.b...',
      '...w....',
      '........',
      '........',
    ]);
    const h = newGame({ cells: c });
    tap(h, sq('d3'));
    assert.deepEqual(h.targets.map((t) => squareName(t.to)).sort(), ['c4', 'd4', 'e4']);
    assert.ok(h.targets.filter((t) => t.capture).length === 2);
    tap(h, sq('e4'));
    assert.equal(capturesBy(h, 'w'), 1);
  });

  it('duas casas só da fileira inicial e com o caminho livre', () => {
    const cells = cellsFrom([
      '........',
      '........',
      '........',
      '........',
      '........',
      'b.......',
      'w..w....',
      '........',
    ]);
    const g = newGame({ cells });
    assert.deepEqual(
      legalMoves(g.cells, 'w')
        .map((m) => squareName(m.to))
        .sort(),
      ['d3', 'd4'],
      'a2 está travado por a3',
    );
  });

  it('vence quem leva um peão até o outro lado', () => {
    const cells = cellsFrom([
      '........',
      'w.......',
      '........',
      '........',
      '........',
      '........',
      '.......b',
      '........',
    ]);
    const g = newGame({ cells });
    assert.deepEqual(nearEnd(g.cells).map(squareName).sort(), ['a7', 'h2']);
    play(g, sq('a7'), sq('a8'));
    assert.deepEqual(g.outcome, { winner: 'w', reason: 'chegou' });
    assert.equal(g.phase, 'over');
  });

  it('vence quem deixa o outro sem lance ou sem peões', () => {
    const cells = cellsFrom([
      '........',
      '........',
      '........',
      '...b....',
      '........',
      '...w....',
      '........',
      '........',
    ]);
    const g = newGame({ cells });
    play(g, sq('d3'), sq('d4'));
    assert.deepEqual(g.outcome, { winner: 'w', reason: 'semLances' });
    const c = cellsFrom([
      '........',
      '........',
      '........',
      '........',
      '....b...',
      '...w....',
      '........',
      '........',
    ]);
    const h = newGame({ cells: c });
    play(h, sq('d3'), sq('e4'));
    assert.deepEqual(h.outcome, { winner: 'w', reason: 'semPeoes' });
  });

  it('a pausa congela o Guará', () => {
    const g = newGame({ mode: 'guara', level: 0, human: 'b' });
    togglePause(g);
    step(g, 5, mulberry32(1));
    assert.equal(g.moves.length, 0);
    togglePause(g);
    step(g, RULES.thinkTime + 0.01, mulberry32(1));
    assert.equal(g.moves.length, 1);
  });
});

describe('Xadrez dos Peões: Guará, dica e desfazer', () => {
  it('o Comilão captura quando pode; todos levam o peão ao fim quando dá', () => {
    const cells = cellsFrom([
      '........',
      '........',
      '........',
      '........',
      '........',
      '..b.....',
      '...w....',
      '........',
    ]);
    const m = chooseMove(cells, 'b', 1, mulberry32(1))!;
    assert.ok(m.capture);
    const win = cellsFrom([
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'b.......',
      '.......w',
    ]);
    for (const level of [1, 2]) {
      const w = chooseMove(win, 'b', level, mulberry32(2))!;
      assert.equal(squareName(w.to), 'a1');
    }
  });

  it('o Esperto ganha a corrida de peões (e quem perde tempo perde a corrida)', () => {
    // pretas jogam: a4 chega em 3 lances, o branco de h5 também; o peão de e7 só atrasa
    const cells = cellsFrom([
      '........',
      '....b...',
      '........',
      '.......w',
      'b.......',
      '........',
      '...w....',
      '........',
    ]);
    for (let seed = 1; seed <= 5; seed++) {
      const m = bestMove(cells, 'b', RULES.depth, mulberry32(seed))!;
      assert.equal(squareName(m.to), 'a3');
    }
    const g = newGame({ mode: 'guara', level: 2, human: 'w', cells, side: 'b' });
    autoplay(g, 2, mulberry32(6));
    assert.equal(g.outcome?.winner, 'b');
  });

  it('a dica escolhe o lance que vence na hora', () => {
    const cells = cellsFrom([
      '........',
      'w.......',
      '........',
      '........',
      '........',
      '........',
      '.......b',
      '........',
    ]);
    const g = newGame({ mode: 'guara', level: 2, human: 'w', cells });
    assert.ok(hint(g, mulberry32(1)));
    assert.equal(squareName(g.hint!.to), 'a8');
    assert.equal(g.hints, 1);
  });

  it('desfazer volta o lance da criança e a resposta do Guará', () => {
    const g = newGame({ mode: 'guara', level: 0, human: 'w' });
    const before = [...g.cells];
    play(g, sq('e2'), sq('e4'));
    guaraMove(g, mulberry32(4));
    assert.ok(undo(g));
    assert.deepEqual(g.cells, before);
    assert.equal(g.side, 'w');
    assert.equal(undo(g), false);
  });

  it('pontos: peões pegos e bônus pela vitória, maior contra o Esperto', () => {
    const cells = cellsFrom([
      '........',
      'w.......',
      '........',
      '........',
      '........',
      '........',
      '.......b',
      '........',
    ]);
    const g = newGame({ mode: 'guara', level: 2, human: 'w', cells });
    play(g, sq('a7'), sq('a8'));
    assert.equal(outcomeFor(g), 1);
    assert.equal(scoreOf(g), RULES.win + RULES.levelBonus[2]!);
    assert.equal(modeId(g), 'guara-esperto');
    assert.equal(modeId(newGame()), 'dois-jogadores');
  });
});

describe('Xadrez dos Peões: pilotos automáticos', () => {
  const match = (human: number, guara: number, games: number, seed: number) => {
    let wins = 0;
    const scores: number[] = [];
    for (let s = 0; s < games; s++) {
      const rng = mulberry32(seed + s);
      const color: Color = s % 2 ? 'b' : 'w';
      const g = newGame({ mode: 'guara', level: guara, human: color });
      autoplay(g, human, rng);
      assert.equal(g.phase, 'over', 'a partida termina');
      wins += outcomeFor(g);
      scores.push(scoreOf(g));
    }
    return { wins, scores };
  };

  it('quem joga bem (busca) vence o Sonolento e o Comilão quase sempre', () => {
    const a = match(2, 0, 20, 10);
    const b = match(2, 1, 20, 50);
    assert.ok(a.wins >= 18, `venceu ${a.wins} de 20 do Sonolento`);
    assert.ok(b.wins >= 16, `venceu ${b.wins} de 20 do Comilão`);
    console.log(`busca × Sonolento: pontos ${a.scores.join(' ')}`);
  });

  it('o Esperto vence quem joga ao acaso e o guloso na maioria', () => {
    const a = match(0, 2, 20, 100);
    const b = match(1, 2, 20, 200);
    assert.ok(a.wins <= 2, `quem joga ao acaso venceu ${a.wins} de 20`);
    assert.ok(b.wins <= 6, `o guloso venceu ${b.wins} de 20`);
    console.log(`ao acaso × Sonolento: pontos ${match(0, 0, 20, 300).scores.join(' ')}`);
    console.log(`guloso × Comilão: pontos ${match(1, 1, 20, 400).scores.join(' ')}`);
  });

  it('partidas sempre terminam, em menos de 100 lances', () => {
    for (let s = 0; s < 100; s++) {
      const rng = mulberry32(700 + s);
      const g = newGame();
      autoplay(g, s % 3, rng);
      assert.equal(g.phase, 'over');
      assert.ok(g.moves.length <= 96);
    }
  });
});

describe('Xadrez dos Peões: pela idade', () => {
  it('o jeito sugerido do Guará cresce com a idade', () => {
    assert.equal(levelForAge(5), 0);
    assert.equal(levelForAge(6), 1);
    assert.equal(levelForAge(7), 2);
    assert.equal(levelForAge(10), 2);
    assert.equal(levelForAge(undefined), 1);
  });

  it('os menores ganham mais tempo para ver o lance do Guará', () => {
    const young = newGame({ mode: 'guara', level: 0, human: 'b' }, 5);
    const old = newGame({ mode: 'guara', level: 0, human: 'b' }, 8);
    assert.ok(young.think > old.think);
    step(young, old.think + 0.01, mulberry32(1));
    step(old, old.think + 0.01, mulberry32(1));
    assert.equal(old.moves.length, 1);
    assert.equal(young.moves.length, 0);
  });
});

describe('Xadrez dos Peões: nas telas do portal', () => {
  const CSS_SIZE: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
    'celular-retrato': [390, 844],
    'tablet-retrato': [768, 1024],
  };
  for (const screen of [...LANDSCAPE_SCREENS, ...PORTRAIT_SCREENS]) {
    it(`${screen.name}: joga uma partida inteira tocando nas casas`, () => {
      const [w, h] = CSS_SIZE[screen.name]!;
      const l = tableLayout(screen.width, screen.height, screen.her, hostLayout(w, h).scale);
      for (const human of ['w', 'b'] as Color[]) {
        const g = newGame({ mode: 'guara', level: 1, human });
        const rng = mulberry32(9);
        const touch = (s: number) => {
          const p = squareXY(l, s, g.flipped);
          tap(g, squareAt(l, l.board.x + p.x + l.cell / 2, l.board.y + p.y + l.cell / 2, g.flipped));
        };
        while (g.phase === 'playing') {
          if (!humanTurn(g)) {
            step(g, 2, rng);
            continue;
          }
          const m = chooseMove(g.cells, g.side, 2, rng)!;
          touch(m.from);
          touch(m.to);
        }
        assert.equal(g.phase, 'over');
        assert.ok(g.moves.length >= 3);
      }
    });
  }
});
