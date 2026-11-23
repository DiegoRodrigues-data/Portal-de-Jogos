// Testes do Xadrez do Guará: regras da partida (seleção, promoção, roque, en passant, xeque,
// mate, afogamento e empates), dica, desfazer, níveis do Guará, pela idade, pilotos
// automáticos (bom e ruim) e a mesa em todas as telas do portal. O motor copiado tem os
// testes de perft em engine/perft.test.ts.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { herBody, type Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { LANDSCAPE_SCREENS, PORTRAIT_SCREENS, hostLayout, touchZones } from '../shared/screens';
import { legalMovesUci, pickMove } from './engine/index';
import {
  checkSquare,
  choosePromotion,
  createGame,
  Game,
  guaraMove,
  guaraTurn,
  hint,
  humanTurn,
  LEVELS,
  levelForAge,
  material,
  modeId,
  moveCursor,
  outcomeFor,
  pieceAt,
  playUci,
  RULES,
  scoreOf,
  squareName,
  startMatch,
  step,
  tap,
  togglePause,
  turn,
  undo,
  type MatchOptions,
} from './engine';
import { squareAt, squareXY, tableLayout } from './layout';

const sq = (name: string) => (name.charCodeAt(1) - 49) * 8 + (name.charCodeAt(0) - 97);
const MATE_IN_ONE = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4';

function newGame(opts: MatchOptions = {}, age?: number): Game {
  const g = createGame(ageTuning(age));
  startMatch(g, { mode: 'dois', ...opts });
  return g;
}

const fenOf = (g: Game) => g.fens[g.fens.length - 1]!;

/** Quem toca no tabuleiro joga com `policy`; o Guará, pelo nível dele. Até acabar. */
function autoplay(g: Game, policy: (g: Game) => string, rng: () => number) {
  for (let ply = 0; g.phase === 'playing' && ply < 6000; ply++) {
    if (guaraTurn(g)) {
      guaraMove(g, rng);
    } else {
      assert.ok(playUci(g, policy(g)), 'o piloto joga só lances legais');
    }
  }
}

const randomPolicy = (rng: () => number) => (g: Game) => {
  const legal = legalMovesUci(fenOf(g));
  return legal[Math.floor(rng() * legal.length)]!;
};
const enginePolicy = (elo: number, rng: () => number) => (g: Game) =>
  pickMove(fenOf(g), { elo, rng, now: () => 0 }).uci;

describe('Xadrez do Guará: regras', () => {
  it('começa com 20 lances; tocar numa peça mostra aonde ela vai, tocar no destino joga', () => {
    const g = newGame();
    assert.equal(g.legal.length, 20);
    tap(g, sq('g1'));
    assert.equal(g.selected, sq('g1'));
    assert.deepEqual(g.targets.map((t) => squareName(t.to)).sort(), ['f3', 'h3'], 'o cavalo tem duas casas');
    tap(g, sq('f3'));
    assert.equal(pieceAt(g, sq('f3'))?.type, 'n');
    assert.equal(turn(g), 'b');
    assert.equal(g.selected, null);
  });

  it('tocar na peça do outro ou numa casa vazia só desmarca e avisa', () => {
    const g = newGame({ mode: 'guara', level: 0, human: 'w' });
    tap(g, sq('e7'));
    assert.equal(g.message, 'notYours');
    assert.equal(g.selected, null);
    tap(g, sq('e2'));
    tap(g, sq('e5'));
    assert.equal(turn(g), 'w', 'e2-e5 não é lance');
  });

  it('promoção espera a escolha (dama por padrão) e aceita outra peça', () => {
    const fen = 'k7/4P3/8/8/8/8/8/K7 w - - 0 1';
    const g = newGame({ fen });
    tap(g, sq('e7'));
    tap(g, sq('e8'));
    assert.ok(g.promo, 'espera a escolha');
    assert.equal(turn(g), 'w');
    choosePromotion(g);
    assert.equal(pieceAt(g, sq('e8'))?.type, 'q');
    const h = newGame({ fen });
    tap(h, sq('e7'));
    tap(h, sq('e8'));
    choosePromotion(h, 'n');
    assert.equal(pieceAt(h, sq('e8'))?.type, 'n');
  });

  it('roque: o rei anda duas casas e a torre pula para o lado dele', () => {
    const g = newGame({ fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' });
    tap(g, sq('e1'));
    const to = g.targets.map((t) => squareName(t.to));
    assert.ok(to.includes('g1') && to.includes('c1'));
    tap(g, sq('g1'));
    assert.equal(pieceAt(g, sq('g1'))?.type, 'k');
    assert.equal(pieceAt(g, sq('f1'))?.type, 'r');
    assert.equal(pieceAt(g, sq('h1')), null);
  });

  it('en passant: o peão captura o que passou do lado', () => {
    const g = newGame({ fen: 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3' });
    tap(g, sq('e5'));
    assert.ok(g.targets.some((t) => squareName(t.to) === 'f6' && t.capture));
    tap(g, sq('f6'));
    assert.equal(pieceAt(g, sq('f5')), null);
    assert.equal(material(g, 'w'), 1);
  });

  it('xeque é avisado e marca o rei; lance que deixa o rei em perigo é explicado', () => {
    const g = newGame({ fen: 'k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1' });
    tap(g, sq('e2'));
    assert.ok(
      g.targets.every((t) => squareName(t.to)[0] === 'e'),
      'a torre cravada só anda na coluna',
    );
    tap(g, sq('d2'));
    assert.equal(g.message, 'leavesCheck');
    assert.equal(turn(g), 'w');
    const c = newGame({ fen: 'k3r3/8/8/8/8/8/8/4K3 w - - 0 1' });
    assert.equal(c.message, 'check');
    assert.equal(checkSquare(c), sq('e1'));
  });

  it('xeque-mate termina a partida (mate do louco)', () => {
    const g = newGame();
    for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
      assert.ok(playUci(g, m));
    }
    assert.equal(g.phase, 'over');
    assert.deepEqual(g.outcome, { winner: 'b', reason: 'mate' });
    assert.ok(g.events.some((e) => e.kind === 'end'));
  });

  it('afogamento é empate', () => {
    const g = newGame({ fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1' });
    playUci(g, 'f1f7');
    assert.deepEqual(g.outcome, { winner: null, reason: 'afogamento' });
  });

  it('repetição tripla é empate', () => {
    const g = newGame();
    for (const m of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) {
      playUci(g, m);
    }
    assert.deepEqual(g.outcome, { winner: null, reason: 'repeticao' });
  });

  it('50 lances sem captura nem peão é empate', () => {
    const g = newGame({ fen: '8/8/8/4k3/8/8/4K3/7R w - - 99 120' });
    playUci(g, 'h1h2');
    assert.deepEqual(g.outcome, { winner: null, reason: 'cinquenta' });
  });

  it('sem material para dar mate é empate', () => {
    const g = newGame({ fen: '8/8/8/4k3/8/8/3rK3/8 w - - 0 1' });
    playUci(g, 'e2d2');
    assert.deepEqual(g.outcome, { winner: null, reason: 'material' });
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

  it('o cursor do teclado anda como aparece na tela (girado ou não)', () => {
    const g = newGame();
    moveCursor(g, 0, -1);
    assert.equal(squareName(g.cursor), 'e3');
    g.flipped = true;
    moveCursor(g, 0, -1);
    assert.equal(squareName(g.cursor), 'e2');
    moveCursor(g, 1, 0);
    assert.equal(squareName(g.cursor), 'd2');
  });
});

describe('Xadrez do Guará: Guará, dica e desfazer', () => {
  it('o Guará espera o tempo de pensar e joga um lance legal', () => {
    const g = newGame({ mode: 'guara', level: 2, human: 'w' });
    playUci(g, 'e2e4');
    assert.ok(guaraTurn(g) && !humanTurn(g));
    tap(g, sq('d2'));
    assert.equal(g.selected, null, 'na vez do Guará o toque não faz nada');
    step(g, RULES.thinkTime / 2, mulberry32(3));
    assert.equal(g.moves.length, 1);
    step(g, RULES.thinkTime, mulberry32(3));
    assert.equal(g.moves.length, 2);
    assert.equal(turn(g), 'w');
  });

  it('jogando de pretas, o Guará começa', () => {
    const g = newGame({ mode: 'guara', level: 1, human: 'b' });
    assert.ok(g.flipped, 'as pretas ficam embaixo');
    step(g, RULES.thinkTime + 0.01, mulberry32(2));
    assert.equal(g.moves.length, 1);
    assert.equal(turn(g), 'b');
  });

  it('a dica acha o mate em 1 e só vale nos níveis fáceis', () => {
    const g = newGame({ mode: 'guara', level: 0, human: 'w', fen: MATE_IN_ONE });
    assert.ok(hint(g));
    assert.equal(squareName(g.hint!.from), 'f3');
    assert.equal(squareName(g.hint!.to), 'f7');
    assert.equal(g.hints, 1);
    const hard = newGame({ mode: 'guara', level: 4, human: 'w', fen: MATE_IN_ONE });
    assert.equal(hint(hard), false);
    assert.equal(undo(hard), false);
  });

  it('desfazer volta o lance da criança e a resposta do Guará', () => {
    const g = newGame({ mode: 'guara', level: 0, human: 'w' });
    const start = fenOf(g);
    playUci(g, 'e2e4');
    guaraMove(g, mulberry32(4));
    assert.equal(g.moves.length, 2);
    assert.ok(undo(g));
    assert.equal(fenOf(g), start);
    assert.equal(g.undos, 1);
    assert.equal(undo(g), false, 'nada para desfazer');
  });

  it('jogando de pretas, não desfaz o primeiro lance do Guará', () => {
    const g = newGame({ mode: 'guara', level: 0, human: 'b' });
    guaraMove(g, mulberry32(5));
    assert.equal(undo(g), false);
    playUci(g, legalMovesUci(fenOf(g))[0]!);
    guaraMove(g, mulberry32(5));
    assert.ok(undo(g));
    assert.equal(g.moves.length, 1);
    assert.equal(turn(g), 'b');
  });

  it('pontos: material capturado e bônus pela vitória (maior contra nível alto); empate vale metade', () => {
    const g = newGame({ mode: 'guara', level: 2, human: 'w', fen: MATE_IN_ONE });
    playUci(g, 'f3f7');
    assert.equal(outcomeFor(g), 1);
    assert.equal(scoreOf(g), RULES.capture * 1 + RULES.win + LEVELS[2].elo / RULES.eloDiv);
    assert.equal(modeId(g), 'guara-600');
    const d = newGame({ mode: 'guara', level: 0, human: 'w', fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1' });
    playUci(d, 'f1f7');
    assert.equal(outcomeFor(d), 0.5);
    assert.equal(scoreOf(d), Math.round((RULES.win + LEVELS[0].elo / RULES.eloDiv) / 2));
    assert.equal(modeId(newGame()), 'dois-jogadores');
  });
});

describe('Xadrez do Guará: pilotos automáticos', () => {
  it('quem joga bem (motor a 1400) vence o Filhote quase sempre', () => {
    let wins = 0;
    const scores: number[] = [];
    for (let s = 0; s < 6; s++) {
      const rng = mulberry32(100 + s);
      const g = newGame({ mode: 'guara', level: 0, human: s % 2 ? 'b' : 'w' });
      autoplay(g, enginePolicy(1400, rng), rng);
      assert.equal(g.phase, 'over');
      wins += outcomeFor(g) === 1 ? 1 : 0;
      scores.push(scoreOf(g));
    }
    assert.ok(wins >= 5, `venceu ${wins} de 6`);
    console.log(`bom × Filhote: ${wins}/6 vitórias, pontos ${scores.join(' ')}`);
  }, 60000);

  it('o Guará Mestre (1000) vence o Filhote (250) na maioria', () => {
    let wins = 0;
    for (let s = 0; s < 6; s++) {
      const rng = mulberry32(200 + s);
      // a "criança" joga como o Filhote; o Guará, como Mestre
      const g = newGame({ mode: 'guara', level: 4, human: s % 2 ? 'b' : 'w' });
      autoplay(
        g,
        (x) => pickMove(fenOf(x), { elo: 250, blunderRate: LEVELS[0].blunder, rng, now: () => 0 }).uci,
        rng,
      );
      wins += g.outcome!.winner !== null && g.outcome!.winner !== g.human ? 1 : 0;
    }
    assert.ok(wins >= 4, `o Mestre venceu ${wins} de 6`);
  }, 60000);

  it('quem joga ao acaso nunca vence o Filhote (que às vezes afoga o rei, como quem está aprendendo)', () => {
    const scores: number[] = [];
    let wins = 0;
    for (let s = 0; s < 6; s++) {
      const rng = mulberry32(300 + s);
      const g = newGame({ mode: 'guara', level: 0, human: 'w' });
      autoplay(g, randomPolicy(rng), rng);
      wins += outcomeFor(g) === 1 ? 1 : 0;
      scores.push(scoreOf(g));
      assert.ok(material(g, 'b') > material(g, 'w'), 'o Guará pega mais peças');
    }
    assert.equal(wins, 0);
    console.log(`ao acaso × Filhote: pontos ${scores.join(' ')}`);
  }, 60000);

  it('pontos de quem joga bem para 10 anos (motor a 1200 contra o Sabido, nível sugerido)', () => {
    const scores: number[] = [];
    for (let s = 0; s < 6; s++) {
      const rng = mulberry32(400 + s);
      const g = newGame({ mode: 'guara', level: levelForAge(10), human: s % 2 ? 'b' : 'w' });
      autoplay(g, enginePolicy(1200, rng), rng);
      scores.push(scoreOf(g));
    }
    scores.sort((a, b) => a - b);
    console.log(`1200 × Sabido: pontos ${scores.join(' ')}`);
    assert.ok(scores[3]! > 100);
  }, 60000);

  it('partidas sempre terminam (ao acaso dos dois lados, com todas as regras de empate)', () => {
    const reasons = new Set<string>();
    for (let s = 0; s < 30; s++) {
      const rng = mulberry32(500 + s);
      const g = newGame();
      autoplay(g, randomPolicy(rng), rng);
      assert.equal(g.phase, 'over', `partida ${s} terminou`);
      reasons.add(g.outcome!.reason);
    }
    assert.ok(reasons.size >= 2);
  }, 60000);
});

describe('Xadrez do Guará: pela idade', () => {
  it('nível sugerido cresce com a idade', () => {
    assert.equal(levelForAge(6), 0);
    assert.equal(levelForAge(7), 1);
    assert.equal(levelForAge(9), 3);
    assert.equal(levelForAge(12), 3);
    assert.equal(levelForAge(undefined), 1);
  });

  it('os menores ganham mais tempo para ver o lance do Guará', () => {
    const young = newGame({ mode: 'guara', level: 0, human: 'b' }, 6);
    const old = newGame({ mode: 'guara', level: 0, human: 'b' }, 9);
    assert.ok(young.think > old.think);
    step(young, old.think + 0.01, mulberry32(1));
    step(old, old.think + 0.01, mulberry32(1));
    assert.equal(old.moves.length, 1);
    assert.equal(young.moves.length, 0);
  });
});

/** Tamanho em px da tela de cada aparelho de shared/screens (para saber a escala do portal). */
export const CSS_SIZE: Record<string, [number, number]> = {
  desktop: [1920, 1050],
  notebook: [1366, 768],
  tablet: [1024, 768],
  celular: [844, 390],
  'celular-retrato': [390, 844],
  'tablet-retrato': [768, 1024],
};

describe('Xadrez do Guará: nas telas do portal', () => {
  const overlaps = (a: Box, b: Box) =>
    a.x < b.x + b.width - 0.5 &&
    a.x + a.width > b.x + 0.5 &&
    a.y < b.y + b.height - 0.5 &&
    a.y + a.height > b.y + 0.5;
  const inside = (a: Box, w: number, h: number) =>
    a.x >= 0 && a.y >= 0 && a.x + a.width <= w && a.y + a.height <= h;

  for (const screen of [...LANDSCAPE_SCREENS, ...PORTRAIT_SCREENS]) {
    it(`${screen.name}: tabuleiro e controles cabem, longe do Guará e da barra, e se joga tocando`, () => {
      const [w, h] = CSS_SIZE[screen.name]!;
      const scale = hostLayout(w, h).scale;
      assert.equal(hostLayout(w, h).width, screen.width);
      const l = tableLayout(screen.width, screen.height, screen.her, scale);
      const bar = touchZones(screen.width, screen.height, scale, { left: 0, right: 0 }).bar;
      const body = herBody(screen.her);
      assert.ok(inside(l.board, screen.width, screen.height), 'tabuleiro na tela');
      assert.ok(inside(l.controls, screen.width, screen.height), 'controles na tela');
      assert.ok(!overlaps(l.board, body), 'tabuleiro fora do Guará');
      assert.ok(!overlaps(l.board, bar), 'tabuleiro fora da barra');
      assert.ok(!overlaps(l.controls, body), 'controles fora do Guará');
      assert.ok(!overlaps(l.controls, bar), 'controles fora da barra');
      assert.ok(!overlaps(l.controls, l.board), 'controles fora do tabuleiro');
      assert.ok(l.cell * scale >= 40, `casa de ${(l.cell * scale).toFixed(0)} px na tela`);
      // piloto que toca nas casas pelo ponto da tela (girado e não girado)
      for (const flipped of [false, true]) {
        const g = newGame({ mode: 'guara', level: 0, human: flipped ? 'b' : 'w' });
        const rng = mulberry32(7);
        const touch = (s: number) => {
          const p = squareXY(l, s, g.flipped);
          const hit = squareAt(l, l.board.x + p.x + l.cell / 2, l.board.y + p.y + l.cell / 2, g.flipped);
          assert.equal(hit, s);
          tap(g, hit);
        };
        for (let ply = 0; ply < 40 && g.phase === 'playing'; ply++) {
          if (guaraTurn(g)) {
            step(g, 2, rng);
            continue;
          }
          const uci = enginePolicy(800, rng)(g);
          touch(sq(uci.slice(0, 2)));
          touch(sq(uci.slice(2, 4)));
          if (g.promo) {
            choosePromotion(g);
          }
        }
        assert.ok(g.moves.length >= 20, 'a partida andou só com toques');
      }
    });
  }
});
