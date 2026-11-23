// Testes do motor do Blocos Caindo. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  cellIndex,
  cellsOf,
  collides,
  createGame,
  fallTime,
  Game,
  ghostY,
  hardDrop,
  holdPiece,
  I,
  J,
  O,
  pressMove,
  rotate,
  RULES,
  startMatch,
  step,
  T,
  togglePause,
  TYPES,
  wellLayout,
} from './engine';

const SCREENS = [
  {
    name: '1920×1050, ela à direita',
    width: 1920,
    height: 1050,
    her: { x: 1540, y: 525, width: 360, height: 525 },
  },
  {
    name: '1920×1050, ela à esquerda',
    width: 1920,
    height: 1050,
    her: { x: 20, y: 525, width: 360, height: 525 },
  },
  { name: '1440×900', width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
const MIDDLE = [
  {
    name: '1920×1050, ela no meio',
    width: 1920,
    height: 1050,
    her: { x: 780, y: 525, width: 360, height: 525 },
  },
  {
    name: '1920×1050, ela um pouco à direita do meio',
    width: 1920,
    height: 1050,
    her: { x: 820, y: 525, width: 360, height: 525 },
  },
  {
    name: '1440×900, ela no meio',
    width: 1440,
    height: 900,
    her: { x: 540, y: 375, width: 360, height: 525 },
  },
  {
    name: '1440×900, ela um pouco à direita do meio',
    width: 1440,
    height: 900,
    her: { x: 580, y: 375, width: 360, height: 525 },
  },
];
const DT = 1 / 60;
const IDLE = { dx: 0, down: false };

function newGame(seed = 1): Game {
  const g = createGame();
  startMatch(g, mulberry32(seed));
  return g;
}
const run = (g: Game, seconds: number, input = IDLE) => {
  for (let t = 0; t < seconds; t += DT) {
    step(g, input, DT);
  }
};
const fill = (g: Game, y: number, xs: number[], v = 1) => {
  for (const x of xs) {
    g.board[cellIndex(x, y)] = v;
  }
};
const allBut = (...holes: number[]) =>
  Array.from({ length: RULES.cols }, (_, x) => x).filter((x) => !holes.includes(x));
const put = (g: Game, type: number, rot: number, x: number, y: number) => {
  g.piece = { type, rot, x, y };
  g.lowest = y;
  g.lockTimer = 0;
  g.lockResets = 0;
};
/** A peça I em pé na coluna 0, com a célula de baixo em `bottom`. */
const verticalI = (g: Game, bottom: number) => put(g, I, 1, -2, bottom - 3);
const has = (g: Game, kind: string) => g.events.some((e) => e.kind === kind);
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

// ------------------------------------------------------------------ piloto automático

type Rating = { rot: number; x: number; value: number };

/** Nota de uma jogada: buracos e altura pesam contra, linhas a favor (heurística gulosa). */
function rate(g: Game, type: number, rot: number, x: number): number | null {
  const startY = type === I ? -1 : 0;
  if (collides(g, type, rot, x, startY)) {
    return null;
  }
  let y = startY;
  while (!collides(g, type, rot, x, y + 1)) {
    y += 1;
  }
  const board = g.board.slice();
  for (const [cx, cy] of cellsOf(type, rot)) {
    if (y + cy >= -RULES.hidden) {
      board[cellIndex(x + cx, y + cy)] = 1;
    }
  }
  const rows: number[][] = [];
  let lines = 0;
  for (let r = -RULES.hidden; r < RULES.rows; r++) {
    const row = Array.from({ length: RULES.cols }, (_, c) => board[cellIndex(c, r)]);
    if (row.every((v) => v !== 0)) {
      lines += 1;
    } else {
      rows.push(row);
    }
  }
  const heights = Array.from({ length: RULES.cols }, () => 0);
  let holes = 0;
  for (let c = 0; c < RULES.cols; c++) {
    let seen = false;
    for (let r = 0; r < rows.length; r++) {
      if (rows[r][c] !== 0) {
        if (!seen) {
          heights[c] = rows.length - r;
          seen = true;
        }
      } else if (seen) {
        holes += 1;
      }
    }
  }
  let bumps = 0;
  for (let c = 1; c < RULES.cols; c++) {
    bumps += Math.abs(heights[c] - heights[c - 1]);
  }
  const total = heights.reduce((a, b) => a + b, 0);
  return -0.51 * total + 0.76 * lines - 0.36 * holes - 0.18 * bumps;
}

function bestMove(g: Game, type: number): Rating | null {
  let best: Rating | null = null;
  for (let rot = 0; rot < (type === O ? 1 : 4); rot++) {
    for (let x = -2; x < RULES.cols; x++) {
      const value = rate(g, type, rot, x);
      if (value !== null && (!best || value > best.value)) {
        best = { rot, x, value };
      }
    }
  }
  return best;
}

/**
 * Joga pela API, como uma pessoa muito rápida: uma tecla a cada `pace` quadros, com o
 * tempo correndo entre elas. Para ao chegar em `target` linhas ou quando a partida acaba.
 */
function autopilot(g: Game, target: number, pace = 2) {
  const wait = () => {
    for (let i = 0; i < pace && g.phase === 'playing'; i++) {
      step(g, IDLE, DT);
    }
  };
  while (g.phase === 'playing' && g.lines < target) {
    if (!g.piece) {
      step(g, IDLE, DT);
      continue;
    }
    const piece = g.piece;
    const move = bestMove(g, piece.type);
    if (!move) {
      hardDrop(g);
      continue;
    }
    let turns = (move.rot - piece.rot + 4) % 4;
    while (turns-- > 0 && g.piece === piece) {
      rotate(g);
      wait();
    }
    for (let guard = 0; guard < RULES.cols * 2 && g.piece === piece && piece.x !== move.x; guard++) {
      const before = piece.x;
      pressMove(g, move.x > piece.x ? 1 : -1);
      wait();
      if (piece.x === before) {
        break;
      }
    }
    if (g.piece === piece) {
      hardDrop(g);
    }
    wait();
  }
}

describe('Blocos Caindo', () => {
  it('a sacola de 7 entrega cada forma uma vez a cada sete peças', () => {
    const g = newGame(11);
    const seen: number[] = [g.piece!.type];
    for (let i = 0; i < 7 * 6 - 1; i++) {
      g.board.fill(0);
      hardDrop(g);
      seen.push(g.piece!.type);
    }
    for (let i = 0; i < seen.length; i += 7) {
      assert.deepEqual([...seen.slice(i, i + 7)].sort(), [...TYPES].sort(), `sacola ${i / 7}`);
    }
  });

  it('a mesma semente dá a mesma sequência; outra semente, outra', () => {
    const order = (seed: number) => {
      const g = newGame(seed);
      return [g.piece!.type, ...g.queue];
    };
    assert.deepEqual(order(7), order(7));
    assert.notDeepEqual(order(7), order(8));
  });

  it('a peça nasce no topo, centrada, sem bater em nada', () => {
    for (const type of TYPES) {
      const g = newGame();
      g.queue = [type, I];
      hardDrop(g);
      const p = g.piece!;
      assert.equal(p.type, type);
      const cells = cellsOf(type, 0).map(([cx, cy]) => [p.x + cx, p.y + cy]);
      assert.equal(Math.min(...cells.map(([, y]) => y)), 0, 'primeira linha ocupada é a do topo');
      const xs = cells.map(([x]) => x);
      assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs) - (RULES.cols - 1)) <= 1, 'centrada');
    }
  });

  it('colisão: paredes, fundo e o que já travou; acima do topo é livre', () => {
    const g = newGame();
    assert.ok(collides(g, O, 0, -2, 5), 'parede esquerda');
    assert.ok(collides(g, O, 0, RULES.cols - 2, 5), 'parede direita');
    assert.ok(collides(g, O, 0, 3, RULES.rows - 1), 'fundo');
    assert.ok(!collides(g, O, 0, 3, RULES.rows - 2), 'encostada no fundo');
    assert.ok(!collides(g, O, 0, 3, -2), 'acima do topo');
    assert.ok(collides(g, O, 0, -2, -2), 'parede vale acima do topo');
    fill(g, 10, [4]);
    assert.ok(collides(g, O, 0, 3, 9), 'bloco travado');
    assert.ok(!collides(g, O, 0, 5, 9), 'ao lado do bloco');
    assert.ok(collides(g, O, 0, 3, 10));
  });

  it('as quatro rotações têm sempre quatro células dentro da caixa, e a quarta volta ao início', () => {
    for (const type of TYPES) {
      for (let rot = 0; rot < 4; rot++) {
        assert.equal(new Set(cellsOf(type, rot).map(([x, y]) => `${x},${y}`)).size, 4);
      }
      const g = newGame();
      put(g, type, 0, 3, 8);
      for (let i = 0; i < 4; i++) {
        rotate(g);
      }
      assert.deepEqual([g.piece!.rot, g.piece!.x, g.piece!.y], [0, 3, 8]);
    }
  });

  it('giro com kick: o T e o I encostados na parede são empurrados para dentro', () => {
    const g = newGame();
    // T em pé com a coluna colada na parede esquerda: deitar exige um passo para a direita
    put(g, T, 1, -1, 8);
    assert.ok(collides(g, T, 2, -1, 8), 'sem kick não caberia');
    assert.ok(rotate(g));
    assert.deepEqual([g.piece!.rot, g.piece!.x, g.piece!.y], [2, 0, 8]);
    // I em pé na parede direita: deitar puxa para a esquerda (rotação R→2 da tabela)
    put(g, I, 1, RULES.cols - 3, 8);
    assert.ok(collides(g, I, 2, RULES.cols - 3, 8));
    assert.ok(rotate(g));
    assert.equal(g.piece!.rot, 2);
    assert.equal(g.piece!.x, RULES.cols - 4);
    for (const [cx, cy] of cellsOf(I, 2)) {
      const x = g.piece!.x + cx;
      assert.ok(x >= 0 && x < RULES.cols, `coluna ${x}, linha ${g.piece!.y + cy}`);
    }
    assert.ok(has(g, 'rotate'));
  });

  it('giro sem nenhum kick possível é recusado e a peça não muda', () => {
    const g = newGame();
    // poço estreito: o I em pé não tem como deitar
    for (let y = 0; y < RULES.rows; y++) {
      fill(g, y, allBut(0));
    }
    put(g, I, 1, -2, 8);
    assert.ok(!rotate(g));
    assert.deepEqual([g.piece!.rot, g.piece!.x, g.piece!.y], [1, -2, 8]);
    // O nunca gira
    put(g, O, 0, 3, 3);
    assert.ok(!rotate(g));
  });

  it('←/→ anda na hora, repete depois do atraso na taxa de RULES e para na parede', () => {
    const g = newGame();
    put(g, O, 0, 3, 2);
    g.level = 1;
    pressMove(g, 1);
    assert.equal(g.piece!.x, 4, 'anda ao apertar');
    step(g, { dx: 1, down: false }, DT);
    assert.equal(g.piece!.x, 4, 'o quadro seguinte não anda de novo');
    run(g, RULES.dasDelay - 3 * DT, { dx: 1, down: false });
    assert.equal(g.piece!.x, 4, 'ainda no atraso');
    const n = 2;
    run(g, 3 * DT + n * RULES.dasRate, { dx: 1, down: false });
    assert.ok(g.piece!.x >= 4 + n, `repetiu (x=${g.piece!.x})`);
    run(g, 0.3, { dx: 1, down: false });
    assert.equal(g.piece!.x, RULES.cols - 3, 'para na parede');
  });

  it('um toque rápido anda só uma casa; trocar de lado anda já para o outro lado', () => {
    const g = newGame();
    put(g, O, 0, 3, 2);
    pressMove(g, -1);
    run(g, 0.3);
    assert.equal(g.piece!.x, 2);
    step(g, { dx: 1, down: false }, DT);
    assert.equal(g.piece!.x, 3);
  });

  it('a gravidade desce uma linha a cada fallTime; ↓ desce mais rápido e dá pontos', () => {
    const g = newGame();
    put(g, O, 0, 3, 2);
    run(g, fallTime(1) * 3.1);
    assert.equal(g.piece!.y, 5);
    assert.equal(g.score, 0);
    const y = g.piece!.y;
    run(g, RULES.softFall * 5.5, { dx: 0, down: true });
    assert.ok(g.piece!.y - y >= 4, `desceu ${g.piece!.y - y}`);
    assert.equal(g.score, (g.piece!.y - y) * RULES.softPoints);
  });

  it('a gravidade acelera a cada nível até o teto jogável', () => {
    for (let level = 2; level < 40; level++) {
      assert.ok(fallTime(level) <= fallTime(level - 1));
      assert.ok(fallTime(level) >= RULES.fallMin);
    }
    assert.equal(fallTime(1), RULES.fallBase);
    assert.equal(fallTime(40), RULES.fallMin);
    assert.ok(fallTime(2) < fallTime(1));
    assert.ok(RULES.softFall < RULES.fallMin, 'descida rápida ainda é mais rápida que o teto');
  });

  it('trava só depois da espera no chão, e mexer nela renova a espera', () => {
    const g = newGame();
    put(g, O, 0, 3, RULES.rows - 2);
    run(g, RULES.lockDelay * 0.7);
    assert.equal(g.piece!.y, RULES.rows - 2);
    assert.ok(!has(g, 'lock'), 'ainda não travou');
    pressMove(g, 1);
    run(g, RULES.lockDelay * 0.7);
    assert.ok(!has(g, 'lock'), 'mexer renovou a espera');
    run(g, RULES.lockDelay * 0.5);
    assert.ok(has(g, 'lock'), 'travou');
    assert.notEqual(g.board[cellIndex(5, RULES.rows - 1)], 0);
  });

  it('não dá para adiar a trava para sempre mexendo a peça', () => {
    const g = newGame();
    put(g, O, 0, 3, RULES.rows - 2);
    let side = 1;
    let moves = 0;
    while (!has(g, 'lock') && moves < RULES.maxLockResets * 4) {
      pressMove(g, side);
      side = -side;
      moves += 1;
      run(g, RULES.lockDelay * 0.5);
    }
    assert.ok(has(g, 'lock'));
    assert.ok(moves <= RULES.maxLockResets + 4, `mexeu ${moves} vezes`);
  });

  it('limpa quatro linhas de uma vez: pisca, some, o resto desce e conta como combo', () => {
    const g = newGame();
    for (let y = RULES.rows - 4; y < RULES.rows; y++) {
      fill(g, y, allBut(0));
    }
    fill(g, RULES.rows - 5, [5]);
    verticalI(g, RULES.rows - 1);
    const scoreBefore = g.score;
    hardDrop(g);
    assert.ok(has(g, 'quad'));
    assert.ok(!has(g, 'clear'));
    assert.equal(g.lines, 4);
    assert.equal(g.score - scoreBefore, RULES.linePoints[3]);
    assert.ok(g.clearing, 'as linhas piscam');
    assert.equal(g.piece, null, 'sem peça enquanto piscam');
    assert.notEqual(g.board[cellIndex(1, RULES.rows - 1)], 0, 'ainda estão lá');
    run(g, RULES.clearTime + DT);
    assert.equal(g.clearing, null);
    assert.ok(g.piece, 'veio a peça seguinte');
    assert.notEqual(g.board[cellIndex(5, RULES.rows - 1)], 0, 'o bloco de cima desceu quatro');
    assert.equal(g.board[cellIndex(1, RULES.rows - 1)], 0);
  });

  it('limpa linhas não vizinhas; a do meio desce', () => {
    const g = newGame();
    fill(g, RULES.rows - 1, allBut(0));
    fill(g, RULES.rows - 2, [4, 6]);
    fill(g, RULES.rows - 3, allBut(0));
    verticalI(g, RULES.rows - 1);
    hardDrop(g);
    assert.ok(has(g, 'clear'));
    assert.deepEqual(g.clearing!.rows, [RULES.rows - 3, RULES.rows - 1]);
    assert.equal(g.lines, 2);
    assert.equal(g.score, RULES.linePoints[1]);
    run(g, RULES.clearTime + DT);
    assert.notEqual(g.board[cellIndex(4, RULES.rows - 1)], 0);
    assert.notEqual(g.board[cellIndex(6, RULES.rows - 1)], 0);
    assert.equal(g.board[cellIndex(5, RULES.rows - 1)], 0);
  });

  it('pontos por 1/2/3/4 linhas vezes o nível; o nível sobe a cada linesPerLevel', () => {
    RULES.linePoints.forEach((points, i) => {
      const count = i + 1;
      const g = newGame();
      g.level = 3;
      g.lines = 2 * RULES.linesPerLevel;
      for (let k = 0; k < count; k++) {
        fill(g, RULES.rows - 1 - k, allBut(0));
      }
      verticalI(g, RULES.rows - 1);
      // a parte da peça acima das linhas não atrapalha: só vale a conta das linhas
      hardDrop(g);
      assert.equal(g.score, points * 3);
    });
    const g = newGame();
    g.lines = RULES.linesPerLevel - 1;
    fill(g, RULES.rows - 1, allBut(0));
    verticalI(g, RULES.rows - 1);
    hardDrop(g);
    assert.equal(g.level, 2);
    assert.ok(g.events.some((e) => e.kind === 'levelUp' && e.level === 2));
    assert.equal(g.score, RULES.linePoints[0], 'a linha que sobe de nível ainda conta no nível antigo');
  });

  it('soltar de uma vez leva até a sombra, trava na hora e dá pontos pelas casas', () => {
    const g = newGame();
    put(g, O, 0, 3, 2);
    fill(g, 12, [4]);
    assert.equal(ghostY(g), 10);
    assert.equal(g.piece!.y, 2, 'calcular a sombra não mexe na peça');
    hardDrop(g);
    assert.notEqual(g.board[cellIndex(4, 11)], 0);
    assert.notEqual(g.board[cellIndex(5, 10)], 0);
    assert.equal(g.score, 8 * RULES.hardPoints);
    assert.ok(has(g, 'lock'));
    assert.ok(g.piece, 'já veio a seguinte');
    assert.equal(g.piece!.rot, 0, 'do topo, sem girar');
  });

  it('guardar: uma vez por peça, troca com a guardada e a peça volta do topo', () => {
    const g = newGame(3);
    const first = g.piece!.type;
    const second = g.queue[0];
    run(g, fallTime(1) * 2.1);
    holdPiece(g);
    assert.equal(g.hold, first);
    assert.equal(g.piece!.type, second, 'sem guardada, vem a seguinte');
    assert.ok(g.piece!.y <= 0, 'do topo');
    assert.ok(has(g, 'hold'));
    g.events.length = 0;
    holdPiece(g);
    assert.equal(g.hold, first, 'a segunda vez não vale');
    assert.equal(g.piece!.type, second);
    assert.ok(has(g, 'denied'));
    hardDrop(g);
    assert.ok(g.canHold, 'a peça nova pode guardar');
    const third = g.piece!.type;
    holdPiece(g);
    assert.equal(g.hold, third);
    assert.equal(g.piece!.type, first, 'volta a guardada');
    assert.equal(g.piece!.rot, 0);
    assert.ok(!g.canHold);
  });

  it('guardar não fura a sacola', () => {
    const g = newGame(5);
    const seen: number[] = [g.piece!.type];
    holdPiece(g); // a primeira vai para a guardada e entra a segunda
    for (let i = 0; i < 5; i++) {
      seen.push(g.piece!.type);
      g.board.fill(0);
      hardDrop(g);
    }
    seen.push(g.piece!.type);
    assert.deepEqual([...seen].sort(), [...TYPES].sort());
  });

  it('o topo cheio encerra: a pilha chega lá e nada mais muda', () => {
    const g = newGame(9);
    let drops = 0;
    while (g.phase === 'playing' && drops < 200) {
      hardDrop(g);
      drops += 1;
    }
    assert.equal(g.phase, 'over');
    assert.ok(has(g, 'over'));
    assert.ok(drops < RULES.rows, `acabou em ${drops} peças`);
    const score = g.score;
    const time = g.time;
    run(g, 1);
    hardDrop(g);
    rotate(g);
    pressMove(g, 1);
    holdPiece(g);
    assert.equal(g.score, score);
    assert.equal(g.time, time);
    assert.equal(g.events.filter((e) => e.kind === 'over').length, 1);
  });

  it('peça nova que não cabe encerra; recomeçar limpa tudo', () => {
    const g = newGame();
    fill(g, 1, allBut(0));
    fill(g, 0, allBut(0, 1, 2, 3, 4, 5, 6, 7));
    g.queue = [T, O];
    put(g, O, 0, -1, 15);
    hardDrop(g);
    assert.equal(g.phase, 'over');
    startMatch(g, mulberry32(2));
    assert.equal(g.phase, 'playing');
    assert.equal(g.score, 0);
    assert.equal(g.lines, 0);
    assert.equal(g.level, 1);
    assert.equal(g.hold, null);
    assert.ok(g.board.every((v) => v === 0));
  });

  it('travar acima do topo encerra, a não ser que as linhas limpas a tragam de volta', () => {
    const g = newGame();
    fill(g, 0, [3, 4, 5, 6]);
    g.queue = [O, T];
    put(g, I, 0, 3, -2); // deitada na linha -1, sem espaço para descer
    hardDrop(g);
    assert.equal(g.phase, 'over');

    const saved = newGame();
    fill(saved, 0, allBut(0));
    fill(saved, 1, allBut(0));
    fill(saved, 2, [0]);
    verticalI(saved, 1); // ocupa as linhas -2 a 1 da coluna 0
    hardDrop(saved);
    assert.equal(saved.phase, 'playing');
    assert.equal(saved.lines, 2);
    run(saved, RULES.clearTime + DT);
    assert.equal(saved.phase, 'playing', 'as linhas limpas trouxeram tudo para dentro');
    assert.notEqual(saved.board[cellIndex(0, 0)], 0);
    assert.notEqual(saved.board[cellIndex(0, 1)], 0);
  });

  it('pausa congela tudo, recusa os comandos e depois continua', () => {
    const g = newGame();
    put(g, J, 0, 3, 4);
    togglePause(g);
    assert.equal(g.phase, 'paused');
    const time = g.time;
    run(g, 2);
    rotate(g);
    pressMove(g, 1);
    hardDrop(g);
    holdPiece(g);
    assert.deepEqual([g.piece!.rot, g.piece!.x, g.piece!.y], [0, 3, 4]);
    assert.equal(g.time, time);
    assert.equal(g.hold, null);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    run(g, fallTime(1) * 1.1);
    assert.equal(g.piece!.y, 5);
  });

  it('uma engasgada da janela não derruba a peça', () => {
    const g = newGame();
    put(g, O, 0, 3, 2);
    step(g, IDLE, 30);
    assert.ok(g.piece!.y <= 3);
    assert.ok(g.time <= RULES.maxDt);
  });

  it('geometria: poço e caixas no espaço livre, sem tocar nela, no placar, nem um no outro', () => {
    for (const s of [...SCREENS, ...MIDDLE]) {
      const l = arenaLayout(s.width, s.height, s.her);
      const w = wellLayout(l.free, l.arena.height, l.hudBox);
      const her = l.her;
      assert.equal(w.well.width, RULES.cols * w.cell, s.name);
      assert.equal(w.well.height, RULES.rows * w.cell, s.name);
      assert.ok(w.cell >= 24, `${s.name}: célula ${w.cell}`);
      assert.ok(w.next.width >= 4 * w.cell * 0.8, `${s.name}: a peça I cabe na caixa`);
      for (const [name, b] of [
        ['poço', w.well],
        ['guardada', w.hold],
        ['seguinte', w.next],
      ] as [string, Box][]) {
        assert.ok(b.x >= l.free.x, `${s.name}: ${name} sai do espaço livre pela esquerda`);
        assert.ok(
          b.x + b.width <= l.free.x + l.free.width,
          `${s.name}: ${name} sai do espaço livre pela direita`,
        );
        assert.ok(b.y >= 0 && b.y + b.height <= s.height, `${s.name}: ${name} sai da altura`);
        assert.ok(!overlaps(b, her), `${s.name}: ${name} atrás dela`);
        assert.ok(!overlaps(b, l.hudBox), `${s.name}: ${name} embaixo do placar`);
      }
      assert.ok(!overlaps(w.well, w.hold), s.name);
      assert.ok(!overlaps(w.well, w.next), s.name);
      assert.ok(!overlaps(w.hold, w.next), s.name);
      assert.ok(w.hold.x + w.hold.width <= w.well.x, `${s.name}: guardada à esquerda`);
      assert.ok(w.next.x >= w.well.x + w.well.width, `${s.name}: seguinte à direita`);
      assert.ok(
        Math.abs(w.well.x + w.well.width / 2 - (l.free.x + l.free.width / 2)) <= 1,
        `${s.name}: no centro`,
      );
    }
  });

  it('geometria: a altura vem da janela, e janela pequena ou ainda sem espaço não quebra', () => {
    const big = wellLayout({ x: 0, width: 3000 }, 800, { x: 0, y: 0, width: 300, height: 200 });
    assert.equal(big.cell, Math.floor((800 - 2 * RULES.marginY) / RULES.rows));
    const huge = wellLayout({ x: 0, width: 6000 }, 3000, { x: 0, y: 0, width: 300, height: 200 });
    assert.equal(huge.cell, RULES.maxCell);
    const none = wellLayout({ x: 0, width: 0 }, 400, { x: 0, y: 0, width: 300, height: 200 });
    assert.equal(none.cell, RULES.minCell);
    assert.ok(Number.isFinite(none.well.x));
  });

  it('jogável: o piloto automático limpa pelo menos 5 níveis de linhas em todas as telas', () => {
    const target = RULES.linesPerLevel * 5;
    SCREENS.forEach((s, i) => {
      // o motor não depende da tela; a geometria dela é checada junto, com o piloto
      const l = arenaLayout(s.width, s.height, s.her);
      assert.ok(wellLayout(l.free, l.arena.height, l.hudBox).cell >= 24, s.name);
      const g = newGame(100 + i);
      autopilot(g, target);
      assert.equal(g.phase, 'playing', `${s.name}: acabou com ${g.lines} linhas`);
      assert.ok(g.lines >= target, `${s.name}: ${g.lines} linhas`);
      assert.equal(g.level, Math.floor(g.lines / RULES.linesPerLevel) + 1);
      assert.ok(g.score > 0);
      assert.ok(g.events.some((e) => e.kind === 'levelUp'));
    });
  });

  it('jogável no teto: no nível mais rápido o piloto ainda limpa linhas', () => {
    let level = 1;
    while (fallTime(level) > RULES.fallMin) {
      level += 1;
    }
    const target = level * RULES.linesPerLevel + RULES.linesPerLevel * 2;
    SCREENS.forEach((s, i) => {
      const g = newGame(200 + i);
      g.level = level;
      g.lines = (level - 1) * RULES.linesPerLevel;
      autopilot(g, target);
      assert.equal(g.phase, 'playing', `${s.name}: acabou com ${g.lines} linhas`);
      assert.ok(g.lines >= target, `${s.name}: ${g.lines} linhas`);
    });
  });
});

describe('Blocos Caindo nas telas do portal', () => {
  it('em toda tela deitada: poço e caixas no espaço livre, longe dos botões de toque, e o piloto passa de 5 níveis', async () => {
    const { LANDSCAPE_SCREENS, hostLayout } = await import('../shared/screens');
    const sizes: Record<string, [number, number]> = {
      desktop: [1920, 1050],
      notebook: [1366, 768],
      tablet: [1024, 768],
      celular: [844, 390],
    };
    LANDSCAPE_SCREENS.forEach((s, i) => {
      const l = arenaLayout(s.width, s.height, s.her);
      const w = wellLayout(l.free, l.arena.height, l.hudBox);
      const scale = hostLayout(...sizes[s.name]).scale;
      assert.ok(w.cell >= 24, `${s.name}: célula ${w.cell}`);
      // na tela de verdade (px CSS), a célula ainda se enxerga bem
      assert.ok(w.cell * scale >= 15, `${s.name}: célula de ${(w.cell * scale).toFixed(1)} px na tela`);
      // os botões de toque: dois por fileira nos cantos de baixo (◀ ▶ / ▼ e girar, soltar), 56 a 76 px da tela
      const size = Math.max(56, Math.min(76, Math.min(s.width, s.height) * scale * 0.17));
      const bw = (14 + size * 2 + 12) / scale;
      const bh = (14 + size * 2 + 12) / scale;
      const buttons: Box[] = [
        { x: 0, y: s.height - bh, width: bw, height: bh },
        { x: s.width - bw, y: s.height - (14 + size) / scale, width: bw, height: (14 + size) / scale },
      ];
      for (const [name, b] of [
        ['poço', w.well],
        ['guardada', w.hold],
        ['seguinte', w.next],
      ] as [string, Box][]) {
        const inWindow = { ...b, x: b.x + l.arena.x };
        assert.ok(
          b.x >= l.free.x && b.x + b.width <= l.free.x + l.free.width,
          `${s.name}: ${name} fora do espaço livre`,
        );
        assert.ok(
          !overlaps(b, l.her) && !overlaps(b, l.hudBox),
          `${s.name}: ${name} atrás do mascote ou sob o placar`,
        );
        for (const button of buttons) {
          assert.ok(!overlaps(inWindow, button), `${s.name}: ${name} sob os botões de toque`);
        }
      }
      const g = newGame(300 + i);
      autopilot(g, RULES.linesPerLevel * 5);
      assert.equal(g.phase, 'playing', `${s.name}: acabou com ${g.lines} linhas`);
    });
  });
});
