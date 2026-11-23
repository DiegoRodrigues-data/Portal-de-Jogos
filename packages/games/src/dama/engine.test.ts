// Testes da partida de Dama (engine.ts) e do adversário (ai.ts). As regras do tabuleiro
// estão em board.test.ts. Rodar com `npx vitest run src/dama`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS, touchZones } from '../shared/screens';
import type { Box } from '../shared/layout';
import { chooseMove, searchMove } from './ai';
import {
  BoardRules,
  initialPosition,
  legalMoves,
  Outcome,
  outcome,
  play,
  Position,
  positionKey,
  setupPosition,
  Side,
  square,
} from './board';
import {
  boardLayout,
  candidates,
  commit,
  configure,
  createGame,
  Game,
  hint,
  humanTurn,
  INFO,
  KID,
  levelForAge,
  RULES,
  rulesFor,
  scoreOf,
  squareAt,
  startMatch,
  step,
  tap,
  targets,
  telemetryMode,
  togglePause,
  undo,
  undoAllowedFor,
  VariantId,
} from './engine';

const sq = (n: string) => square(8, n);

/** Põe uma posição montada na partida (testes). */
function load(g: Game, pos: Position) {
  g.pos = pos;
  g.moves = legalMoves(pos, g.rules);
  g.seen = new Map([[positionKey(pos), 1]]);
}

/** Roda o relógio até a vez de quem toca (ou o fim). */
function settle(g: Game, rng = mulberry32(3), limit = 30) {
  for (let t = 0; t < limit && g.phase === 'playing' && (g.anim || !humanTurn(g)) && !g.result; t += 1 / 60) {
    step(g, 1 / 60, rng);
  }
}

/** Partida inteira entre dois níveis do Guará; devolve o vencedor (1 = brancas). */
function duel(variant: VariantId, white: number, black: number, seed: number, maxPlies = 1000): Outcome {
  const rules: BoardRules = rulesFor(variant, Math.max(white, black), 'guara');
  const rng = mulberry32(seed);
  let pos = initialPosition(rules);
  const seen = new Map<string, number>([[positionKey(pos), 1]]);
  for (let ply = 0; ply < maxPlies; ply++) {
    const moves = legalMoves(pos, rules);
    const end = outcome(pos, moves, rules, seen.get(positionKey(pos)));
    if (end) {
      return end;
    }
    pos = play(pos, chooseMove(pos, rules, pos.turn === 1 ? white : black, rng));
    const k = positionKey(pos);
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  throw new Error('a partida não terminou');
}

describe('Dama: toque e seleção', () => {
  it('toca na peça, vê os destinos e toca no destino para jogar', () => {
    const g = createGame('classic', { level: 1 });
    startMatch(g);
    tap(g, sq('c3'));
    assert.equal(g.selected, sq('c3'));
    assert.deepEqual([...targets(g).final].sort(), [sq('b4'), sq('d4')].sort());
    tap(g, sq('d4'));
    assert.equal(g.pos.cells[sq('d4')], 1);
    assert.equal(g.stats.moves, 1);
    assert.ok(g.anim, 'o lance anima');
    assert.ok(!humanTurn(g));
    settle(g);
    assert.equal(g.stats.plies, 2, 'o Guará respondeu');
    assert.ok(humanTurn(g));
  });

  it('peça que não pode andar ou casa vazia não selecionam; tocar outra peça troca a seleção', () => {
    const g = createGame('classic');
    startMatch(g);
    tap(g, sq('b2'));
    assert.equal(g.selected, null);
    assert.equal(g.message, 'stuck');
    assert.equal(g.stats.missed, 0, 'não é erro: a peça só está presa');
    tap(g, sq('a3'));
    tap(g, sq('e3'));
    assert.equal(g.selected, sq('e3'));
    tap(g, sq('e5'));
    assert.equal(g.selected, null);
    assert.equal(g.stats.moves, 0);
  });

  it('captura obrigatória: tocar outra peça explica "você precisa capturar" e conta o erro', () => {
    const g = createGame('classic');
    startMatch(g);
    load(g, setupPosition(8, ['a3', 'd4'], ['e5', 'h8']));
    tap(g, sq('a3'));
    assert.equal(g.selected, null);
    assert.equal(g.message, 'must-capture');
    assert.equal(g.stats.missed, 1);
    assert.ok(g.events.some((e) => e.kind === 'invalid'));
    tap(g, sq('d4'));
    tap(g, sq('f6'));
    assert.equal(g.stats.captures, 1);
    assert.equal(g.pos.cells[sq('e5')], 0);
  });

  it('lei da maioria: a peça que captura menos explica por quê', () => {
    const g = createGame('classic');
    startMatch(g);
    load(g, setupPosition(8, ['b2', 'a5'], ['c3', 'e5', 'b6']));
    tap(g, sq('a5'));
    assert.equal(g.message, 'majority');
    assert.equal(g.stats.missed, 1);
  });

  it('captura em cadeia casa a casa, ou tocando direto no fim', () => {
    const g = createGame('classic');
    startMatch(g);
    const pos = setupPosition(8, ['c1', 'h2'], ['d2', 'f4', 'f6', 'a7']);
    load(g, pos);
    tap(g, sq('c1'));
    tap(g, sq('e3'));
    assert.deepEqual(g.partial, [sq('e3')]);
    assert.equal(g.stats.moves, 0);
    tap(g, sq('g5'));
    tap(g, sq('e7'));
    assert.equal(g.stats.captures, 3);
    const h = createGame('classic');
    startMatch(h);
    load(h, pos);
    tap(h, sq('c1'));
    tap(h, sq('e7'));
    assert.equal(h.stats.captures, 3);
  });

  it('dica: mostra um lance legal (o melhor que acha) e conta', () => {
    const g = createGame('classic');
    startMatch(g);
    load(g, setupPosition(8, ['b2', 'a5'], ['c3', 'e5', 'b6']));
    hint(g, mulberry32(1));
    assert.ok(g.hint);
    assert.equal(g.hint.from, sq('b2'));
    assert.equal(g.selected, sq('b2'));
    assert.equal(g.stats.hints, 1);
    assert.ok(candidates(g).length > 0);
  });

  it('desfazer volta antes do lance da criança e da resposta do Guará', () => {
    const g = createGame('classic', { level: 2, undo: true });
    startMatch(g);
    const start = positionKey(g.pos);
    tap(g, sq('c3'));
    tap(g, sq('d4'));
    settle(g);
    assert.notEqual(positionKey(g.pos), start);
    undo(g);
    assert.equal(positionKey(g.pos), start);
    assert.equal(g.stats.undos, 1);
    assert.equal(g.stats.moves, 0);
    const locked = createGame('classic', { undo: false });
    startMatch(locked);
    tap(locked, sq('c3'));
    tap(locked, sq('d4'));
    settle(locked);
    undo(locked);
    assert.notEqual(positionKey(locked.pos), start);
  });

  it('a pausa congela o Guará', () => {
    const g = createGame('classic');
    startMatch(g);
    tap(g, sq('c3'));
    tap(g, sq('d4'));
    togglePause(g);
    for (let i = 0; i < 600; i++) {
      step(g, 1 / 60, mulberry32(1));
    }
    assert.equal(g.stats.plies, 1);
    togglePause(g);
    settle(g);
    assert.equal(g.stats.plies, 2);
  });

  it('dois jogadores: os dois lados tocam, o Guará não joga', () => {
    const g = createGame('classic', { mode: 'dois-jogadores' });
    startMatch(g);
    tap(g, sq('c3'));
    tap(g, sq('d4'));
    settle(g);
    assert.equal(g.pos.turn, -1);
    assert.ok(humanTurn(g));
    for (let i = 0; i < 300; i++) {
      step(g, 1 / 60);
    }
    assert.equal(g.stats.plies, 1, 'ninguém jogou pelas pretas');
    tap(g, sq('f6'));
    tap(g, sq('e5'));
    assert.equal(g.stats.plies, 2);
    assert.equal(telemetryMode(g), 'dois-jogadores');
  });

  it('nível e modo: a lei da maioria e o "mode" da telemetria', () => {
    const g = createGame('classic');
    configure(g, 9, 'guara');
    assert.equal(g.level, RULES.variants.classic.levels);
    assert.equal(telemetryMode(g), `guara-${g.level}`);
    assert.equal(g.rules.majority, true);
    const r = createGame('rapida');
    configure(r, 1, 'guara');
    assert.equal(r.rules.majority, false, 'Dama Rápida: sem a lei da maioria nos níveis 1–2');
    configure(r, 3, 'guara');
    assert.equal(r.rules.majority, true);
    configure(r, 3, 'dois-jogadores');
    assert.equal(r.rules.majority, false);
  });

  it('fim: vitória, pontos e evento "over"', () => {
    const g = createGame('classic', { level: 2 });
    startMatch(g);
    load(g, setupPosition(8, ['d4'], ['e5']));
    tap(g, sq('d4'));
    tap(g, sq('f6'));
    settle(g);
    assert.equal(g.phase, 'over');
    assert.deepEqual(g.result, { winner: KID, reason: 'pieces' });
    assert.equal(scoreOf(g), RULES.capturePoints + RULES.winPoints * 2);
    assert.ok(g.events.some((e) => e.kind === 'over'));
  });
});

describe('Dama: o Guará', () => {
  it('cada nível devolve um lance legal', () => {
    const rules = rulesFor('classic', 5, 'guara');
    const pos = initialPosition(rules);
    for (let level = 1; level <= 5; level++) {
      const m = chooseMove(pos, rules, level, mulberry32(level));
      assert.ok(legalMoves(pos, rules).some((x) => JSON.stringify(x) === JSON.stringify(m)));
    }
  });

  it('a busca vê a armadilha: não entrega peça à toa e captura quando ganha', () => {
    const rules = rulesFor('classic', 4, 'guara');
    // brancas: c3 pode ir a d4 (onde e5 captura) ou b4 (seguro)
    const pos = setupPosition(8, ['c3', 'h2'], ['e5', 'a7']);
    for (let seed = 1; seed <= 10; seed++) {
      const m = searchMove(pos, rules, 3, mulberry32(seed));
      assert.ok(!(m.from === sq('c3') && m.path[0] === sq('d4')), 'não vai para d4');
    }
  });

  it('o nível alto vence o nível 1 na maioria das partidas (8×8 e 6×6)', () => {
    for (const [variant, high] of [
      ['classic', 4],
      ['rapida', 3],
    ] as [VariantId, number][]) {
      let wins = 0;
      const n = 12;
      for (let seed = 1; seed <= n; seed++) {
        // alterna as cores
        const highWhite = seed % 2 === 0;
        const end = duel(variant, highWhite ? high : 1, highWhite ? 1 : high, seed);
        if (end.winner === (highWhite ? 1 : -1)) {
          wins++;
        }
      }
      assert.ok(wins >= n * 0.8, `${variant}: venceu ${wins}/${n}`);
    }
  });

  it('nível 2 (guloso) vence o nível 1 mais vezes que perde', () => {
    let wins = 0;
    let losses = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const end = duel('classic', seed % 2 ? 2 : 1, seed % 2 ? 1 : 2, seed);
      const greedy: Side = seed % 2 ? 1 : -1;
      if (end.winner === greedy) {
        wins++;
      } else if (end.winner === -greedy) {
        losses++;
      }
    }
    assert.ok(wins > losses, `${wins} × ${losses}`);
  });

  it('nenhuma partida trava: todas terminam (vitória, derrota, ou empate pela regra)', () => {
    const reasons = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const variant: VariantId = seed % 3 === 0 ? 'rapida' : 'classic';
      const end = duel(variant, 1 + (seed % 3), 1 + ((seed >> 1) % 3), seed, 3000);
      reasons.add(end.reason);
    }
    assert.ok(reasons.size >= 2, [...reasons].join(','));
  });
});

/** Piloto automático pela interface: escolhe um lance e toca nas casas (centro de cada uma, em pixels). */
function autopilot(
  g: Game,
  layoutBoard: Box,
  pick: (g: Game, rng: () => number) => ReturnType<typeof chooseMove>,
  rng: () => number,
) {
  const size = g.rules.size;
  const cell = layoutBoard.width / size;
  const touch = (s: number) => {
    const x = (s % size) * cell + cell / 2;
    const y = Math.floor(s / size) * cell + cell / 2;
    tap(g, squareAt(size, layoutBoard.width, x, y));
  };
  for (let guard = 0; guard < 200000 && g.phase === 'playing'; guard++) {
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

const PX: Record<string, [number, number]> = {
  desktop: [1920, 1050],
  notebook: [1366, 768],
  tablet: [1024, 768],
  celular: [844, 390],
  'celular-retrato': [390, 844],
  'tablet-retrato': [768, 1024],
};
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

describe('Dama: nas telas do portal', () => {
  it('o tabuleiro e a caixa cabem, não cobrem o Guará nem a barra, e as casas dão para o dedo', () => {
    for (const s of PORTAL_SCREENS) {
      const host = hostLayout(...PX[s.name]);
      assert.equal(host.width, s.width);
      const bar = touchZones(s.width, s.height, host.scale, { left: 0, right: 0 }).bar;
      const l = boardLayout(s.width, s.height, s.her, bar);
      for (const b of [l.board, l.info]) {
        assert.ok(
          b.x >= 0 && b.y >= 0 && b.x + b.width <= s.width + 0.5 && b.y + b.height <= s.height + 0.5,
          s.name,
        );
        assert.ok(!overlaps(b, s.her), `${s.name}: cobre o Guará`);
        assert.ok(!overlaps(b, bar), `${s.name}: cobre a barra`);
      }
      assert.ok(!overlaps(l.board, l.info), s.name);
      assert.ok(l.info.width >= INFO.width && l.info.height >= INFO.height, `${s.name}: caixa pequena`);
      for (const variant of ['classic', 'rapida'] as VariantId[]) {
        const cellOnScreen = (l.board.width / RULES.variants[variant].size) * host.scale;
        assert.ok(cellOnScreen >= 44, `${s.name}: casa de ${cellOnScreen.toFixed(0)} px`);
      }
    }
  });

  it('piloto automático que joga bem vence o Guará nível 1 tocando nas casas, em toda tela', () => {
    for (const s of PORTAL_SCREENS) {
      const host = hostLayout(...PX[s.name]);
      const bar = touchZones(s.width, s.height, host.scale, { left: 0, right: 0 }).bar;
      const l = boardLayout(s.width, s.height, s.her, bar);
      const g = createGame('classic', { level: 1 });
      startMatch(g);
      autopilot(g, l.board, (x, rng) => searchMove(x.pos, x.rules, 3, rng), mulberry32(PX[s.name][0]));
      assert.equal(g.phase, 'over', s.name);
      assert.equal(g.result?.winner, KID, `${s.name}: ${JSON.stringify(g.result)}`);
      assert.ok(scoreOf(g) >= RULES.winPoints);
    }
  });

  it('piloto automático que joga ao acaso também chega ao fim (e costuma perder para o nível 3)', () => {
    let lost = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const g = createGame('classic', { level: 3 });
      startMatch(g);
      autopilot(
        g,
        { x: 0, y: 0, width: 640, height: 640 },
        (x, rng) => x.moves[Math.floor(rng() * x.moves.length)],
        mulberry32(seed),
      );
      assert.equal(g.phase, 'over');
      if (g.result?.winner === -KID) {
        lost++;
      }
    }
    assert.ok(lost >= 5, `perdeu ${lost}/6`);
  });
});

describe('Dama pela idade', () => {
  it('nível padrão e desfazer pela idade', () => {
    assert.equal(levelForAge('classic', 7), 1);
    assert.equal(levelForAge('classic', 8), 2);
    assert.equal(levelForAge('classic', 10), 3);
    assert.equal(levelForAge('classic', 5), 1);
    assert.equal(levelForAge('classic'), RULES.variants.classic.noAge);
    assert.equal(undoAllowedFor('classic', 7), true);
    assert.equal(undoAllowedFor('classic', 10), false);
    assert.equal(undoAllowedFor('classic'), true);
  });

  it('aos 4–6 anos o Guará pensa e anima mais devagar; sem idade, como sempre', () => {
    const think = (age?: number) => {
      const g = createGame('classic', { tuning: ageTuning(age) });
      startMatch(g);
      commit(g, g.moves[0]);
      const anim = g.anim!.duration;
      while (g.anim) {
        step(g, 1 / 60);
      }
      return [anim, g.think];
    };
    const [animAdult, thinkAdult] = think();
    const [animKid, thinkKid] = think(4);
    assert.equal(thinkAdult, RULES.think);
    assert.equal(animAdult, RULES.step);
    assert.ok(thinkKid > thinkAdult * 1.4 && animKid > animAdult * 1.4);
    assert.deepEqual(think(9), [animAdult, thinkAdult]);
  });
});
