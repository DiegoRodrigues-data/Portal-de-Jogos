// Testes do motor do Canal da Chuva.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, PORTAL_SCREENS, touchZones } from '../shared/screens';
import {
  bestGrid,
  buildLevel,
  Cell,
  cellAt,
  cellBox,
  cloudBox,
  createGame,
  cursorCell,
  DX,
  DY,
  EngineEvent,
  flood,
  Game,
  gardenBox,
  hintDelay,
  isSolved,
  levelPoints,
  maskOf,
  moveCursor,
  opens,
  opposite,
  randomPath,
  resizeGame,
  rotate,
  RULES,
  sizeFor,
  startMatch,
  step,
  togglePause,
  wrongCell,
} from './engine';

const DT = 1 / 60;
type Screen = { name: string; width: number; height: number; her: Box };

// tamanho em px CSS de cada tela, para a escala com que o portal mostra a área
const CSS: Record<string, [number, number]> = {
  desktop: [1920, 1050],
  notebook: [1366, 768],
  tablet: [1024, 768],
  celular: [844, 390],
  'celular-retrato': [390, 844],
  'tablet-retrato': [768, 1024],
};
const scaleOf = (s: Screen) => hostLayout(...CSS[s.name]).scale;

/** O que a grade não pode cobrir, como o index.tsx monta. */
function holesOf(s: Screen) {
  const l = arenaLayout(s.width, s.height, s.her);
  const bar = touchZones(s.width, s.height, scaleOf(s), {
    left: 0,
    right: 0,
    at: { x: l.arena.x, y: 0 },
  }).bar;
  return { l, holes: [herBody(l.her), l.hudBox, bar] };
}

function newGame(s: Screen = PORTAL_SCREENS[0], tuning?: AgeTuning, seed = 1): Game {
  const { l, holes } = holesOf(s);
  const g = createGame(l.arena.width, l.arena.height, holes, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/**
 * Solver independente do gerador: procura, girando as peças, um caminho de canos da saída
 * da nuvem (entra por cima na célula `src` da primeira linha) até a horta (sai por baixo na
 * célula `dst` da última). Devolve o giro de cada célula do caminho, ou null.
 */
function solve(
  cols: number,
  rows: number,
  cells: Cell[],
  src: number,
  dst: number,
): Map<number, number> | null {
  const used = new Map<number, number>();
  const goal = (rows - 1) * cols + dst;
  const go = (i: number, from: number): boolean => {
    const x = i % cols;
    const y = Math.floor(i / cols);
    for (let r = 0; r < 4; r++) {
      const m = maskOf(cells[i].kind, r);
      if (!opens(m, from)) {
        continue;
      }
      used.set(i, r);
      if (i === goal && opens(m, 2)) {
        return true;
      }
      for (let d = 0; d < 4; d++) {
        if (d === from || !opens(m, d)) {
          continue;
        }
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || used.has(ny * cols + nx)) {
          continue;
        }
        if (go(ny * cols + nx, opposite(d))) {
          return true;
        }
      }
      used.delete(i);
    }
    return false;
  };
  return go(src, 0) ? used : null;
}

const solveGame = (g: Game) => solve(g.grid.cols, g.grid.rows, g.cells, g.src, g.dst);

/** Roda até a água terminar de correr (e vir a próxima fase ou a vitória). */
function untilNext(g: Game, rng = mulberry32(9)): EngineEvent[] {
  const seen: EngineEvent[] = [];
  for (let i = 0; i < 600 && g.flow; i++) {
    step(g, DT, rng);
    seen.push(...g.events);
    g.events.length = 0;
  }
  return seen;
}

/**
 * Piloto: resolve pelo solver, tocando em cada célula do caminho até o giro certo. `extra`
 * (0..1): chance de dar uma volta inteira a mais numa célula (quem experimenta antes de acertar).
 */
function pilot(g: Game, extra: number, seed: number, thinkSeconds = 0) {
  const rng = mulberry32(seed);
  const hand = mulberry32(seed + 7);
  const seen = new Set<string>();
  for (let guard = 0; guard < RULES.levels * 3 && g.phase === 'playing'; guard++) {
    const plan = solveGame(g)!;
    assert.ok(plan, `fase ${g.level} sem solução`);
    for (let t = 0; t < thinkSeconds; t += DT) {
      step(g, DT, rng);
    }
    for (const [cell, r] of plan) {
      if (g.flow) {
        break;
      }
      if (hand() < extra) {
        for (let k = 0; k < 4 && !g.flow; k++) {
          rotate(g, cell);
        }
      }
      for (let k = 0; k < 4 && !g.flow && g.cells[cell].rot !== r; k++) {
        rotate(g, cell);
      }
    }
    assert.ok(g.flow, `fase ${g.level}: o caminho do solver não ligou`);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
    for (const e of untilNext(g, rng)) {
      seen.add(e.kind);
    }
  }
  return { score: g.score, seen };
}

describe('Canal da Chuva', () => {
  it('as peças abrem os lados certos e giram no sentido do relógio', () => {
    assert.equal(maskOf('straight', 0), 0b0101);
    assert.equal(maskOf('straight', 1), 0b1010);
    assert.equal(maskOf('straight', 2), 0b0101);
    assert.equal(maskOf('curve', 0), 0b0011); // cima e direita
    assert.equal(maskOf('curve', 1), 0b0110); // direita e baixo
    assert.equal(maskOf('curve', 2), 0b1100); // baixo e esquerda
    assert.equal(maskOf('curve', 3), 0b1001); // esquerda e cima
    assert.equal(maskOf('tee', 1), 0b1110);
    assert.equal(maskOf('curve', 5), maskOf('curve', 1));
  });

  it('tocar gira a célula 90°, conta o giro e leva o cursor junto', () => {
    const g = newGame();
    const i = g.grid.cols + 1;
    const before = g.cells[i].rot;
    assert.ok(rotate(g, i));
    if (!g.flow) {
      assert.equal(g.cells[i].rot, (before + 1) % 4);
    }
    assert.equal(g.levelRotations, 1);
    assert.equal(cursorCell(g), i);
    assert.equal(g.events[0].kind, 'rotate');
    assert.equal(rotate(g, -1), false);
    assert.equal(rotate(g, g.cells.length), false);
  });

  it('o cursor anda pelas setas sem sair da grade', () => {
    const g = newGame();
    g.cx = 0;
    g.cy = 0;
    moveCursor(g, 3);
    moveCursor(g, 0);
    assert.deepEqual([g.cx, g.cy], [0, 0]);
    for (let k = 0; k < 20; k++) {
      moveCursor(g, 1);
      moveCursor(g, 2);
    }
    assert.deepEqual([g.cx, g.cy], [g.grid.cols - 1, g.grid.rows - 1]);
  });

  it('a água só chega à horta por canos ligados dos dois lados', () => {
    const g = newGame();
    const { cols, rows } = g.grid;
    // tudo reto em pé numa coluna: liga a nuvem à horta se src = dst
    g.src = 1;
    g.dst = 1;
    g.cells = g.cells.map(() => ({ kind: 'curve', rot: 2 }) as Cell); // baixo-esquerda: não sobe
    assert.equal(flood(g).wet.size, 0, 'a primeira peça não abre para cima');
    for (let y = 0; y < rows; y++) {
      g.cells[y * cols + 1] = { kind: 'straight', rot: 0 };
    }
    const { path } = flood(g);
    assert.deepEqual(
      path,
      Array.from({ length: rows }, (_, y) => y * cols + 1),
    );
    // um cano deitado no meio corta a água
    g.cells[cols + 1].rot = 1;
    assert.equal(isSolved(g), false);
    assert.equal(flood(g).wet.size, 1);
    // uma curva que vira para o lado também corta (não abre para baixo)
    g.cells[cols + 1] = { kind: 'curve', rot: 3 };
    assert.equal(isSolved(g), false);
  });

  it('ligar o caminho faz a água correr, a horta brotar e vir a próxima fase', () => {
    const g = newGame();
    const plan = solveGame(g)!;
    for (const [cell, r] of plan) {
      while (g.cells[cell].rot !== r && !g.flow) {
        rotate(g, cell);
      }
    }
    const connect = g.events.find((e) => e.kind === 'connect');
    assert.ok(connect && connect.kind === 'connect');
    assert.ok(g.flow);
    assert.equal(g.flow!.path[0], g.src);
    assert.equal(g.flow!.path.at(-1), (g.grid.rows - 1) * g.grid.cols + g.dst);
    // enquanto corre, não gira
    assert.equal(rotate(g, 0), false);
    g.events.length = 0;
    step(g, RULES.flowTime / 2);
    assert.equal(g.level, 1, 'a água ainda está correndo');
    const ev = untilNext(g);
    assert.ok(ev.some((e) => e.kind === 'levelUp'));
    assert.equal(g.level, 2);
    assert.equal(g.flow, null);
    assert.equal(g.levelRotations, 0);
    assert.equal(isSolved(g), false, 'a fase nova não começa pronta');
  });

  it('pontos: 100 por fase e até 50 de eficiência', () => {
    assert.equal(levelPoints(5, 5), RULES.levelPoints + RULES.efficiencyPoints);
    assert.equal(
      levelPoints(5, 3),
      RULES.levelPoints + RULES.efficiencyPoints,
      'menos giros que o mínimo: teto',
    );
    assert.equal(levelPoints(5, 10), RULES.levelPoints + RULES.efficiencyPoints / 2);
    assert.equal(levelPoints(4, 400), RULES.levelPoints + 1);
    const g = newGame();
    const plan = solveGame(g)!;
    for (const [cell, r] of plan) {
      while (g.cells[cell].rot !== r && !g.flow) {
        rotate(g, cell);
      }
    }
    assert.equal(g.score, levelPoints(g.minRotations, g.levelRotations));
  });

  it('vencer a décima fase termina a partida com vitória', () => {
    const g = newGame();
    const r = pilot(g, 0, 3);
    assert.equal(g.phase, 'won');
    assert.equal(g.level, RULES.levels);
    assert.ok(r.seen.has('win'));
    assert.ok(r.score >= RULES.levels * RULES.levelPoints);
    assert.equal(rotate(g, 0), false);
  });

  it('parado muito tempo, um cano errado do caminho pisca (a dica)', () => {
    const g = newGame();
    const rng = mulberry32(4);
    for (let t = 0; t < hintDelay() - 0.5; t += DT) {
      step(g, DT, rng);
    }
    assert.equal(g.hint, null);
    for (let t = 0; t < 1; t += DT) {
      step(g, DT, rng);
    }
    const hint = g.hint as Game['hint'];
    assert.ok(hint);
    assert.equal(hint.cell, wrongCell(g));
    assert.equal(g.hints, 1);
    assert.ok(g.events.some((e) => e.kind === 'hint'));
    // girar a peça da dica apaga a dica
    rotate(g, hint.cell);
    assert.equal(g.hint, null);
    // girar zera o relógio da dica
    assert.equal(g.idle, 0);
  });

  it('pausa congela o relógio e os giros', () => {
    const g = newGame();
    togglePause(g);
    step(g, 30);
    assert.equal(g.time, 0);
    assert.equal(rotate(g, 0), false);
    togglePause(g);
    step(g, 0.05);
    assert.ok(g.time > 0);
  });

  it('o caminho sorteado vai da nuvem à horta, célula a célula, sem repetir', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = mulberry32(seed);
      const cols = 3 + (seed % 5);
      const rows = 3 + ((seed >> 2) % 4);
      const src = Math.floor(rng() * cols);
      const dst = Math.floor(rng() * cols);
      const p = randomPath(cols, rows, src, dst, rng);
      assert.equal(p[0], src);
      assert.equal(p.at(-1), (rows - 1) * cols + dst);
      assert.equal(new Set(p).size, p.length);
      for (let k = 1; k < p.length; k++) {
        const dx = Math.abs((p[k] % cols) - (p[k - 1] % cols));
        const dy = Math.abs(Math.floor(p[k] / cols) - Math.floor(p[k - 1] / cols));
        assert.equal(dx + dy, 1);
      }
    }
  });

  it('toda fase gerada tem solução e nenhuma começa resolvida (muitas sementes, todas as fases, todas as idades)', () => {
    let checked = 0;
    for (const tuning of [undefined, ageTuning(4), ageTuning(6)]) {
      for (let seed = 1; seed <= 60; seed++) {
        const g = newGame(PORTAL_SCREENS[seed % PORTAL_SCREENS.length], tuning, seed);
        const rng = mulberry32(seed * 31);
        for (let level = 1; level <= RULES.levels; level++) {
          g.level = level;
          g.grid = bestGrid(level, g.tuning, g.width, g.height, g.holes);
          buildLevel(g, rng);
          assert.equal(isSolved(g), false, `semente ${seed}, fase ${level}: começou pronta`);
          const plan = solveGame(g);
          assert.ok(plan, `semente ${seed}, fase ${level}: sem solução`);
          // aplicar o plano liga mesmo a nuvem à horta
          const copy = { ...g, cells: g.cells.map((c) => ({ ...c })) };
          for (const [cell, r] of plan!) {
            copy.cells[cell].rot = r;
          }
          assert.ok(isSolved(copy));
          assert.ok(g.minRotations >= 1);
          checked++;
        }
      }
    }
    assert.equal(checked, 3 * 60 * RULES.levels);
  });

  it('a grade cresce com as fases e os tês só aparecem tarde e para os maiores', () => {
    assert.deepEqual(sizeFor(1), [4, 4]);
    assert.deepEqual(sizeFor(10), [7, 5]);
    for (let level = 2; level <= RULES.levels; level++) {
      const [a, b] = sizeFor(level - 1);
      const [c, d] = sizeFor(level);
      assert.ok(c * d >= a * b);
    }
    let teeEarly = 0;
    let teeLate = 0;
    let teeYoung = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const g = newGame(PORTAL_SCREENS[0], undefined, seed);
      const kid = newGame(PORTAL_SCREENS[0], ageTuning(5), seed);
      for (const [game, level] of [
        [g, RULES.teeFrom - 1],
        [g, RULES.levels],
        [kid, RULES.levels],
      ] as [Game, number][]) {
        game.level = level;
        game.grid = bestGrid(level, game.tuning, game.width, game.height, game.holes);
        buildLevel(game, mulberry32(seed));
        const tees = game.cells.filter((c) => c.kind === 'tee').length;
        if (game === kid) {
          teeYoung += tees;
        } else if (level === RULES.levels) {
          teeLate += tees;
        } else {
          teeEarly += tees;
        }
      }
    }
    assert.equal(teeEarly, 0);
    assert.equal(teeYoung, 0);
    assert.ok(teeLate > 0);
  });

  it('o piloto resolve as 10 fases com pontos máximos; quem dá voltas a mais faz menos pontos', () => {
    const good = pilot(newGame(PORTAL_SCREENS[0], undefined, 5), 0, 51);
    for (const kind of ['rotate', 'connect', 'levelUp', 'win']) {
      assert.ok(good.seen.has(kind), `faltou ${kind}`);
    }
    const sloppy = pilot(newGame(PORTAL_SCREENS[0], undefined, 5), 0.8, 51);
    assert.ok(sloppy.score < good.score, `${sloppy.score} × ${good.score}`);
    assert.ok(good.score >= RULES.levels * (RULES.levelPoints + RULES.efficiencyPoints * 0.8));
  });

  it('tocar ao acaso não resolve rápido', () => {
    let solvedLevels = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const g = newGame(PORTAL_SCREENS[0], undefined, seed);
      const rng = mulberry32(seed + 100);
      for (let k = 0; k < 60 && g.phase === 'playing'; k++) {
        rotate(g, Math.floor(rng() * g.cells.length));
        step(g, 0.5, rng);
        untilNext(g, rng);
      }
      solvedLevels += g.level - 1;
    }
    assert.ok(solvedLevels <= 3, `${solvedLevels} fases com toques ao acaso`);
  });

  it('determinístico: a mesma semente dá as mesmas fases', () => {
    const a = newGame(PORTAL_SCREENS[0], undefined, 77);
    const b = newGame(PORTAL_SCREENS[0], undefined, 77);
    assert.deepEqual(a.cells, b.cells);
    assert.deepEqual([a.src, a.dst], [b.src, b.dst]);
  });

  it('resize mantém a grade da fase e recalcula o tamanho da célula', () => {
    const g = newGame(PORTAL_SCREENS[0]);
    const { cols, rows } = g.grid;
    const cells = g.cells.map((c) => ({ ...c }));
    const { l, holes } = holesOf(PORTAL_SCREENS[3]);
    resizeGame(g, l.arena.width, l.arena.height, holes);
    assert.deepEqual([g.grid.cols, g.grid.rows], [cols, rows]);
    assert.deepEqual(g.cells, cells);
    assert.ok(g.grid.cell > 0);
  });
});

describe('Canal da Chuva nas telas do portal', () => {
  const overlaps = (a: Box, b: Box) =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  const inside = (b: Box, w: number, h: number) =>
    b.x >= 0 && b.y >= 0 && b.x + b.width <= w && b.y + b.height <= h;

  it('em toda tela (deitada e em pé), em toda fase, a grade, a nuvem e a horta cabem fora do mascote, do placar e da barra', () => {
    for (const s of PORTAL_SCREENS) {
      for (const tuning of [undefined, ageTuning(4)]) {
        const g = newGame(s, tuning);
        const { holes } = holesOf(s);
        const minCell = 56 / scaleOf(s); // ~56 px na tela, qualquer que seja a escala
        for (let level = 1; level <= RULES.levels; level++) {
          g.level = level;
          g.grid = bestGrid(level, g.tuning, g.width, g.height, g.holes);
          buildLevel(g, mulberry32(level));
          assert.ok(
            g.grid.cell * scaleOf(s) >= 56,
            `${s.name}, fase ${level}: célula de ${g.grid.cell * scaleOf(s)} px na tela`,
          );
          if (tuning) {
            assert.ok(g.grid.cell >= minCell, `${s.name}, fase ${level}: célula pequena para os menores`);
          }
          const boxes = [...g.cells.map((_, i) => cellBox(g, i)), cloudBox(g), gardenBox(g)];
          for (const b of boxes) {
            assert.ok(inside(b, g.width, g.height), `${s.name}, fase ${level}: fora da tela`);
            for (const h of holes) {
              assert.ok(!overlaps(b, h), `${s.name}, fase ${level}: sob o mascote, o placar ou a barra`);
            }
          }
          // o toque no meio de cada célula acha a célula
          for (let i = 0; i < g.cells.length; i++) {
            const b = cellBox(g, i);
            assert.equal(cellAt(g, b.x + b.width / 2, b.y + b.height / 2), i);
          }
        }
      }
    }
  });

  it('em toda tela o piloto resolve as 10 fases', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s, undefined, 8);
      pilot(g, 0.2, 81);
      assert.equal(g.phase, 'won', s.name);
    }
  });
});

describe('Canal da Chuva pela idade', () => {
  it('aos 4–6 anos a grade é menor, sem tês e a dica vem mais cedo; sem idade, como sempre', () => {
    assert.deepEqual(sizeFor(1, ageTuning(undefined)), sizeFor(1));
    assert.deepEqual(sizeFor(10, ageTuning(8)), sizeFor(10));
    const [c, r] = sizeFor(10, ageTuning(4));
    assert.deepEqual([c, r], [6, 4]);
    assert.deepEqual(sizeFor(1, ageTuning(4)), [3, 3]);
    assert.ok(hintDelay(ageTuning(4)) < hintDelay());
    const kid = newGame(PORTAL_SCREENS[0], ageTuning(4));
    const adult = newGame(PORTAL_SCREENS[0]);
    assert.deepEqual(kid.tuning, ageTuning(4), 'a partida guarda o ajuste');
    assert.ok(kid.grid.cell >= adult.grid.cell, 'células maiores (ou iguais, no teto) para os menores');
  });

  it('aos 4 anos, mesmo pensando muito (e com dicas), as 10 fases se resolvem', () => {
    const g = newGame(PORTAL_SCREENS[1], ageTuning(4), 3);
    const r = pilot(g, 0.5, 33, hintDelay(ageTuning(4)) + 1);
    assert.equal(g.phase, 'won');
    assert.ok(g.hints >= RULES.levels, `${g.hints} dicas`);
    assert.ok(r.score >= RULES.levels * RULES.levelPoints);
  });
});
