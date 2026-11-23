// Testes do motor da Serpente Orbital. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  aboveButtons,
  cellX,
  cellY,
  createGame,
  Dir,
  DIRS,
  distancesFrom,
  FREE,
  Game,
  HER,
  HUD,
  idx,
  neighbor,
  rate,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
  TOUCH_CORNERS,
  turn,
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
const OFF: Box = { x: -500, y: -500, width: 10, height: 10 };
const ALL: Dir[] = ['up', 'down', 'left', 'right'];
const DT = 1 / 120;

function newGame(screen = SCREENS[0], seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
  startMatch(g, mulberry32(seed));
  return g;
}

/** Grade vazia, sem ela nem placar, para testar as regras sem depender da tela. */
function emptyGame(cells = 20, seed = 2): Game {
  const g = createGame(cells * RULES.cell, cells * RULES.cell, OFF, OFF);
  startMatch(g, mulberry32(seed));
  g.delay = 0;
  g.food = null;
  g.golden = null;
  return g;
}

/** Põe a serpente nestas células (cabeça primeiro), andando em `dir`. */
function setSnake(g: Game, cells: number[], dir: Dir) {
  g.occupied.fill(0);
  g.body = [...cells];
  for (const c of cells) {
    g.occupied[c] = 1;
  }
  g.dir = dir;
  g.queue = [];
  g.grow = 0;
  g.progress = 0;
}

/** Avança quadro a quadro até a cabeça mudar de célula ou o jogo reagir. */
function moveOne(g: Game, rng = mulberry32(5)) {
  const head = g.body[0];
  for (let i = 0; i < 2000 && g.body[0] === head && g.phase === 'playing' && !g.crash; i++) {
    step(g, DT, rng);
  }
}

/** Avança até acabar a animação da batida. */
function finishDying(g: Game) {
  for (let i = 0; i < 2000 && g.phase === 'playing'; i++) {
    step(g, DT);
  }
}

function assertLegalSpawn(g: Game, cell: number, label: string) {
  assert.equal(g.blocked[cell], FREE, `${label}: nasceu em célula bloqueada`);
  assert.equal(g.occupied[cell], 0, `${label}: nasceu no corpo da serpente`);
  assert.ok(distancesFrom(g, g.body[0])[cell] > 0, `${label}: nasceu onde a cabeça não alcança`);
}

describe('Serpente Orbital', () => {
  it('a grade cobre a tela sem sobra, com célula perto do tamanho pedido', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      assert.ok(
        Math.abs(g.cw - RULES.cell) <= 1 && Math.abs(g.ch - RULES.cell) <= 1,
        `${s.name}: célula ${g.cw}×${g.ch}`,
      );
      assert.ok(Math.abs(g.cols * g.cw - g.width) < 1e-6);
      assert.ok(Math.abs(g.rows * g.ch - g.height) < 1e-6);
    }
  });

  it('o corpo dela e o placar ficam bloqueados, e o que é livre é uma região só', () => {
    for (const s of SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const body = herBody(l.her);
      const g = newGame(s);
      const inBox = (b: Box, x: number, y: number) =>
        x > b.x && x < b.x + b.width && y > b.y && y < b.y + b.height;
      let free = 0;
      for (let cy = 0; cy < g.rows; cy++) {
        for (let cx = 0; cx < g.cols; cx++) {
          const kind = g.blocked[idx(g, cx, cy)];
          const x = (cx + 0.5) * g.cw;
          const y = (cy + 0.5) * g.ch;
          if (inBox(body, x, y)) assert.equal(kind, HER, `${s.name}: célula dela livre em ${cx},${cy}`);
          if (inBox(l.hudBox, x, y))
            assert.equal(kind, HUD, `${s.name}: célula do placar livre em ${cx},${cy}`);
          if (kind === FREE) free++;
        }
      }
      assert.equal(g.freeTotal, free);
      assert.ok(free > g.blocked.length / 2, `${s.name}: sobra pouco espaço`);
      const dist = distancesFrom(g, g.body[0]);
      for (let i = 0; i < g.blocked.length; i++) {
        if (g.blocked[i] === FREE && !g.occupied[i]) {
          assert.ok(dist[i] > 0, `${s.name}: célula ${i} inalcançável`);
        }
      }
    }
  });

  it('não sobra fresta de uma célula entre ela e a borda', () => {
    for (const s of SCREENS.slice(0, 2)) {
      const g = newGame(s);
      const row = g.rows - 3;
      const cols = Array.from({ length: g.cols }, (_, cx) => g.blocked[idx(g, cx, row)]);
      const first = cols.indexOf(HER);
      const last = cols.lastIndexOf(HER);
      assert.ok(first === 0 || last === g.cols - 1, `${s.name}: ela deveria encostar numa borda`);
      assert.ok(first > RULES.edgeSnap || first === 0);
      assert.ok(g.cols - 1 - last > RULES.edgeSnap || last === g.cols - 1);
    }
  });

  it('nasce longe dela, com espaço à frente e o corpo em células livres', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      assert.equal(g.body.length, RULES.startLength);
      assert.equal(g.score, 0);
      assert.equal(g.level, 1);
      for (const c of g.body) {
        assert.equal(g.blocked[c], FREE);
      }
      let cell = g.body[0];
      const startX = cellX(g, cell);
      const startY = cellY(g, cell);
      for (let k = 0; k < RULES.startAhead; k++) {
        cell = neighbor(g, cell, g.dir);
        assert.equal(g.blocked[cell], FREE, `${s.name}: obstáculo a ${k + 1} células da largada`);
        assert.equal(g.occupied[cell], 0);
      }
      // a volta inteira naquela linha também é livre: sem surpresa na primeira passada pela borda
      const lap = DIRS[g.dir][0] !== 0 ? g.cols : g.rows;
      for (let k = RULES.startAhead; k < lap - RULES.startLength; k++) {
        cell = neighbor(g, cell, g.dir);
        assert.equal(g.blocked[cell], FREE, `${s.name}: a linha da largada termina em obstáculo`);
      }
      for (let i = 0; i < g.blocked.length; i++) {
        if (g.blocked[i] === HER) {
          const gap = Math.max(Math.abs(cellX(g, i) - startX), Math.abs(cellY(g, i) - startY));
          assert.ok(gap >= RULES.startFromHer, `${s.name}: nasceu a ${gap} células dela`);
        }
      }
    }
  });

  it('fica parada no começo e depois anda na velocidade do nível', () => {
    const g = newGame();
    const head = g.body[0];
    for (let t = 0; t < RULES.startDelay - 0.05; t += DT) {
      step(g, DT);
    }
    assert.equal(g.body[0], head, 'andou antes da hora');
    for (let t = 0; t < 0.1; t += DT) {
      step(g, DT);
    }
    assert.notEqual(g.body[0], head, 'não saiu ao fim da espera');
    const e = emptyGame();
    const seconds = 1;
    let moved = 0;
    let last = e.body[0];
    for (let t = 0; t < seconds; t += DT) {
      step(e, DT);
      if (e.body[0] !== last) {
        moved++;
        last = e.body[0];
      }
    }
    assert.ok(Math.abs(moved - RULES.baseRate * seconds) <= 1, `andou ${moved} células em ${seconds} s`);
  });

  it('um quadro enorme não faz a serpente saltar mais do que o teto do passo', () => {
    const g = emptyGame();
    const head = g.body[0];
    step(g, 60);
    assert.ok(g.time <= RULES.maxDt + 1e-9);
    const dist = distancesFrom(g, head);
    assert.ok(dist[g.body[0]] <= Math.ceil(RULES.maxRate * RULES.maxDt) + 1);
  });

  it('a fila guarda duas viradas no máximo e nega meia-volta direta', () => {
    const g = emptyGame();
    setSnake(g, [idx(g, 10, 10), idx(g, 9, 10), idx(g, 8, 10)], 'right');
    assert.equal(turn(g, 'left'), false, 'meia-volta direta');
    assert.equal(turn(g, 'right'), false, 'a mesma direção');
    assert.equal(turn(g, 'up'), true);
    assert.equal(turn(g, 'up'), false, 'repetida na fila');
    assert.equal(turn(g, 'down'), false, 'meia-volta em relação à última da fila');
    assert.equal(turn(g, 'left'), true, 'duas viradas fazem a volta rápida');
    assert.equal(turn(g, 'down'), false, 'a fila está cheia');
    assert.deepEqual(g.queue, ['up', 'left']);
    assert.equal(RULES.queue, 2);
    moveOne(g);
    assert.equal(g.body[0], idx(g, 10, 9), 'primeira virada');
    assert.equal(g.dir, 'up');
    moveOne(g);
    assert.equal(g.body[0], idx(g, 9, 9), 'segunda virada');
    assert.equal(g.dir, 'left');
    assert.deepEqual(g.queue, []);
    assert.equal(g.crash, null);
  });

  it('sai por uma borda e volta pela oposta, nas quatro direções', () => {
    const cases: [Dir, number, number, number, number][] = [
      ['left', 0, 10, 19, 10],
      ['right', 19, 10, 0, 10],
      ['up', 10, 0, 10, 19],
      ['down', 10, 19, 10, 0],
    ];
    for (const [dir, x, y, nx, ny] of cases) {
      const g = emptyGame();
      const [dx, dy] = DIRS[dir];
      const wrap = (a: number, n: number) => (a + n) % n;
      setSnake(
        g,
        [
          idx(g, x, y),
          idx(g, wrap(x - dx, 20), wrap(y - dy, 20)),
          idx(g, wrap(x - 2 * dx, 20), wrap(y - 2 * dy, 20)),
        ],
        dir,
      );
      moveOne(g);
      assert.equal(g.crash, null, dir);
      assert.equal(g.body[0], idx(g, nx, ny), dir);
    }
  });

  it('bater nela emite struck e encerra depois da animação', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      g.delay = 0;
      g.food = null;
      const target = g.blocked.findIndex(
        (kind, i) => kind === HER && g.blocked[neighbor(g, i, 'up')] === FREE,
      );
      assert.ok(target >= 0);
      const above = neighbor(g, target, 'up');
      setSnake(g, [above, neighbor(g, above, 'up'), neighbor(g, neighbor(g, above, 'up'), 'up')], 'down');
      const length = g.body.length;
      moveOne(g);
      assert.equal(g.crash, 'her');
      assert.ok(
        g.events.some((e) => e.kind === 'struck'),
        'sem struck',
      );
      assert.ok(!g.events.some((e) => e.kind === 'over'), 'o fim vem depois, para ela reagir ao ai');
      assert.equal(g.phase, 'playing');
      assert.equal(g.body.length, length);
      assert.equal(g.body[0], above, 'a cabeça não entra nela');
      finishDying(g);
      assert.equal(g.phase, 'over');
      assert.ok(g.events.some((e) => e.kind === 'over'));
    }
  });

  it('dar a volta pela borda para dentro de um bloqueio também encerra', () => {
    const s = SCREENS[0];
    const g = newGame(s);
    g.delay = 0;
    g.food = null;
    // subindo pelo topo, na coluna dela: volta embaixo, que é o corpo dela
    const cx = Math.floor((herBody(arenaLayout(s.width, s.height, s.her).her).x + 100) / g.cw);
    assert.equal(g.blocked[idx(g, cx, g.rows - 1)], HER);
    setSnake(g, [idx(g, cx, 0), idx(g, cx, 1), idx(g, cx, 2)], 'up');
    moveOne(g);
    assert.equal(g.crash, 'her');
  });

  it('bater no placar encerra sem struck', () => {
    const g = newGame(SCREENS[0]);
    g.delay = 0;
    g.food = null;
    const target = g.blocked.findIndex(
      (kind, i) => kind === HUD && g.blocked[neighbor(g, i, 'down')] === FREE,
    );
    assert.ok(target >= 0);
    const below = neighbor(g, target, 'down');
    setSnake(g, [below, neighbor(g, below, 'down'), neighbor(g, neighbor(g, below, 'down'), 'down')], 'up');
    moveOne(g);
    assert.equal(g.crash, 'hud');
    assert.ok(!g.events.some((e) => e.kind === 'struck'));
    finishDying(g);
    assert.equal(g.phase, 'over');
  });

  it('bater em si mesma encerra', () => {
    const g = emptyGame();
    // caracol: a cabeça vira contra o próprio corpo, longe do rabo
    setSnake(
      g,
      [idx(g, 5, 5), idx(g, 6, 5), idx(g, 6, 6), idx(g, 5, 6), idx(g, 4, 6), idx(g, 3, 6), idx(g, 2, 6)],
      'up',
    );
    assert.equal(turn(g, 'left'), true);
    moveOne(g);
    assert.equal(g.crash, null);
    assert.equal(turn(g, 'down'), true);
    moveOne(g);
    assert.equal(g.crash, 'self');
    finishDying(g);
    assert.equal(g.phase, 'over');
  });

  it('entrar na célula que o rabo está deixando é permitido, a não ser que esteja crescendo', () => {
    const square = (g: Game) => setSnake(g, [idx(g, 5, 5), idx(g, 6, 5), idx(g, 6, 6), idx(g, 5, 6)], 'left');
    const g = emptyGame();
    square(g);
    assert.equal(turn(g, 'down'), true);
    moveOne(g);
    assert.equal(g.crash, null, 'o rabo saiu da frente');
    assert.equal(g.body[0], idx(g, 5, 6));
    assert.equal(g.body.length, 4);
    const h = emptyGame();
    square(h);
    h.grow = 1;
    assert.equal(turn(h, 'down'), true);
    moveOne(h);
    assert.equal(h.crash, 'self', 'crescendo, o rabo fica');
  });

  it('comida cresce, pontua e renasce em lugar válido', () => {
    const g = emptyGame();
    setSnake(g, [idx(g, 10, 10), idx(g, 9, 10), idx(g, 8, 10)], 'right');
    g.food = idx(g, 11, 10);
    moveOne(g, mulberry32(4));
    assert.equal(g.body.length, 3 + RULES.foodGrow);
    assert.equal(g.score, RULES.foodPoints);
    assert.equal(g.eaten, 1);
    assert.ok(g.events.some((e) => e.kind === 'food'));
    assert.notEqual(g.food, null);
    assertLegalSpawn(g, g.food!, 'comida');
    assert.ok(g.occupied[idx(g, 8, 10)], 'o rabo não andou ao crescer');
  });

  it('a comida nunca nasce no bloqueio nem no corpo, nem com a serpente longa', () => {
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 40; seed++) {
        const g = newGame(s, seed);
        assertLegalSpawn(g, g.food!, `${s.name} semente ${seed}`);
      }
    }
    // serpente bem longa, em zigue-zague, ocupando boa parte da grade
    const g = emptyGame(12, 9);
    const cells: number[] = [];
    for (let cy = 0; cy < 10; cy++) {
      for (let k = 0; k < 12; k++) {
        cells.push(idx(g, cy % 2 === 0 ? k : 11 - k, cy));
      }
    }
    for (let seed = 1; seed <= 60; seed++) {
      // a cabeça está em 0,0; subindo, dá a volta e come na última linha, a única livre com a de cima
      setSnake(g, cells, 'up');
      g.food = idx(g, 0, 11);
      moveOne(g, mulberry32(seed));
      assert.equal(g.crash, null);
      assertLegalSpawn(g, g.food!, `serpente longa, semente ${seed}`);
    }
  });

  it('a dourada aparece de vez em quando, dá tempo de chegar, vale mais e some', () => {
    let golds = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const g = emptyGame(40, seed);
      const rng = mulberry32(seed + 100);
      setSnake(g, [idx(g, 20, 20), idx(g, 19, 20), idx(g, 18, 20)], 'right');
      g.foodsToGolden = 1;
      g.food = idx(g, 21, 20);
      moveOne(g, rng);
      assert.notEqual(g.golden, null, `semente ${seed}: sem dourada`);
      golds++;
      assertLegalSpawn(g, g.golden!.cell, 'dourada');
      assert.notEqual(g.golden!.cell, g.food);
      const path = distancesFrom(g, g.body[0])[g.golden!.cell];
      assert.ok(
        path / rate(g) <= RULES.goldenLife * RULES.goldenReach + 1e-9,
        `caminho de ${path} células não dá tempo`,
      );
      assert.ok(g.foodsToGolden >= RULES.goldenMinGap && g.foodsToGolden <= RULES.goldenMaxGap);
    }
    assert.ok(golds > 0);
    // vale mais que a comida comum
    const v = emptyGame();
    setSnake(v, [idx(v, 10, 10), idx(v, 9, 10), idx(v, 8, 10)], 'right');
    v.golden = { cell: idx(v, 11, 10), ttl: RULES.goldenLife };
    v.food = idx(v, 2, 2);
    moveOne(v);
    assert.equal(v.score, RULES.foodPoints * RULES.goldenMultiplier);
    assert.equal(v.golden, null);
    assert.ok(v.events.some((e) => e.kind === 'golden'));
    assert.equal(v.body.length, 3 + RULES.goldenGrow);
    assert.equal(v.food, idx(v, 2, 2), 'a comida comum continua lá');
    // some sozinha: anda em linha reta numa grade grande, com a dourada longe
    const w = emptyGame(60);
    setSnake(w, [idx(w, 30, 30), idx(w, 29, 30), idx(w, 28, 30)], 'right');
    w.food = idx(w, 2, 2);
    w.golden = { cell: idx(w, 30, 50), ttl: RULES.goldenLife };
    for (let t = 0; t < RULES.goldenLife + 0.2; t += DT) {
      step(w, DT);
    }
    assert.equal(w.golden, null);
    assert.ok(w.events.some((e) => e.kind === 'goldenGone'));
    assert.equal(w.score, 0);
  });

  it('comidas rápidas em sequência dão combo; demorar zera a sequência', () => {
    const g = emptyGame(30);
    setSnake(g, [idx(g, 10, 10), idx(g, 9, 10), idx(g, 8, 10)], 'right');
    const feed = () => {
      g.food = neighbor(g, g.body[0], g.dir);
      moveOne(g);
    };
    feed();
    feed();
    assert.ok(!g.events.some((e) => e.kind === 'combo'), 'ainda não');
    const before = g.score;
    feed();
    assert.equal(g.streak, RULES.comboMin);
    assert.ok(
      g.events.some((e) => e.kind === 'combo' && e.streak === RULES.comboMin),
      'sem combo',
    );
    assert.equal(g.score - before, RULES.foodPoints * g.level + RULES.comboBonus);
    // o bônus segue a cada comida, mas o evento só a cada `comboMin`
    g.events.length = 0;
    feed();
    assert.ok(!g.events.some((e) => e.kind === 'combo'), 'combo repetido');
    for (let i = g.streak; i < RULES.comboMin * 2; i++) {
      feed();
    }
    assert.ok(
      g.events.some((e) => e.kind === 'combo' && e.streak === RULES.comboMin * 2),
      'sem o segundo combo',
    );
    g.food = idx(g, 2, 2);
    g.events.length = 0;
    // anda sem comer além da janela, sem dar a volta em si mesma
    for (let t = 0; t < RULES.comboWindow + 0.1; t += DT) {
      step(g, DT);
    }
    feed();
    assert.equal(g.streak, 1);
    assert.ok(!g.events.some((e) => e.kind === 'combo'));
  });

  it('a velocidade sobe por nível, com levelUp, até um teto jogável', () => {
    const g = emptyGame(40);
    setSnake(g, [idx(g, 20, 20), idx(g, 19, 20), idx(g, 18, 20)], 'right');
    let previous = rate(g);
    assert.equal(previous, RULES.baseRate);
    const levelsToCap = Math.ceil((RULES.maxRate - RULES.baseRate) / RULES.ratePerLevel);
    for (let i = 1; i <= RULES.foodsPerLevel * (levelsToCap + 2); i++) {
      g.events.length = 0;
      // sempre reta: a comida é a próxima célula, e o rabo fica curto para não bater em si mesma
      g.food = neighbor(g, g.body[0], g.dir);
      moveOne(g);
      g.body.length = 3;
      g.occupied.fill(0);
      for (const c of g.body) {
        g.occupied[c] = 1;
      }
      if (i % RULES.foodsPerLevel === 0) {
        assert.ok(
          g.events.some((e) => e.kind === 'levelUp'),
          `sem levelUp na comida ${i}`,
        );
        assert.ok(rate(g) >= previous);
      } else {
        assert.ok(!g.events.some((e) => e.kind === 'levelUp'), `levelUp fora de hora na comida ${i}`);
      }
      previous = rate(g);
    }
    assert.equal(rate(g), RULES.maxRate);
    assert.equal(g.level, 1 + Math.floor(g.eaten / RULES.foodsPerLevel));
    // o teto: atravessar a tela leva vários segundos, e cada célula dá tempo de reagir
    assert.ok(1 / RULES.maxRate >= 0.05, 'mais rápido que dá para virar célula a célula');
    assert.ok(RULES.maxRate * RULES.cell <= 500, 'mais de 500 px/s não é jogável');
  });

  it('a pausa congela tudo e ignora viradas', () => {
    const g = newGame();
    g.delay = 0;
    for (let i = 0; i < 30; i++) {
      step(g, DT);
    }
    const head = g.body[0];
    const time = g.time;
    togglePause(g);
    assert.equal(g.phase, 'paused');
    assert.equal(turn(g, 'up'), false);
    step(g, 0.1);
    assert.equal(g.body[0], head);
    assert.equal(g.time, time);
    togglePause(g);
    assert.equal(g.phase, 'playing');
  });

  it('fim de jogo não anda, e uma partida nova começa do zero', () => {
    const g = emptyGame();
    setSnake(
      g,
      [idx(g, 5, 5), idx(g, 6, 5), idx(g, 6, 6), idx(g, 5, 6), idx(g, 4, 6), idx(g, 4, 5), idx(g, 4, 4)],
      'up',
    );
    g.score = 123;
    g.crash = 'self';
    g.dying = 0.01;
    step(g, 0.1);
    assert.equal(g.phase, 'over');
    const head = g.body[0];
    step(g, 0.1);
    assert.equal(g.body[0], head);
    assert.equal(turn(g, 'left'), false);
    togglePause(g);
    assert.equal(g.phase, 'over', 'não se pausa o fim');
    startMatch(g, mulberry32(3));
    assert.equal(g.phase, 'playing');
    assert.equal(g.crash, null);
    assert.equal(g.score, 0);
    assert.equal(g.eaten, 0);
    assert.equal(g.body.length, RULES.startLength);
    assert.ok(g.food !== null);
    assert.equal(
      g.occupied.reduce((n, v) => n + v, 0),
      RULES.startLength,
    );
  });

  it('a grade acompanha a janela que cresce antes da partida, e não durante', () => {
    const s = SCREENS[0];
    const small = arenaLayout(368, 537, { x: 0, y: 0, width: 368, height: 537 });
    // a janela ainda é só ela: não pode quebrar, nem com tudo coberto
    const g = createGame(small.arena.width, small.arena.height, herBody(small.her), small.hudBox);
    assert.equal(g.body.length, RULES.startLength);
    assert.ok(g.freeTotal > RULES.startLength);
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
    assert.ok(g.cols > 60);
    assert.ok(Math.abs(g.cols * g.cw - s.width) < 1e-6);
    const cols = g.cols;
    startMatch(g, mulberry32(1));
    const small2 = arenaLayout(800, 600, { x: 500, y: 100, width: 300, height: 500 });
    resizeGame(g, small2.arena.width, small2.arena.height, herBody(small2.her), small2.hudBox);
    assert.equal(g.cols, cols, 'não refaz a grade no meio da partida');
    // numa partida nova, vale o tamanho novo
    startMatch(g, mulberry32(1));
    assert.notEqual(g.cols, cols);
    assert.ok(Math.abs(g.cols * g.cw - 800) < 1e-6);
    // a partida numa janela toda coberta também corre sem erro
    const h = createGame(small.arena.width, small.arena.height, herBody(small.her), small.hudBox);
    startMatch(h, mulberry32(2));
    h.delay = 0;
    assert.notEqual(h.food, null);
    for (let i = 0; i < 300; i++) {
      step(h, DT);
    }
  });

  it('encher a tela é vitória, com prêmio, jogando de verdade', () => {
    // ciclo hamiltoniano numa grade 10×10: linha 0 inteira para a direita, zigue-zague pelas
    // colunas 1..9 e volta pela coluna 0. Seguindo o ciclo, a serpente nunca se bate.
    const g = emptyGame(10, 3);
    const nextDir = (cx: number, cy: number): Dir => {
      if (cx === 0) return cy === 0 ? 'right' : 'up';
      if (cy % 2 === 0) return cx < 9 ? 'right' : 'down';
      if (cx > 1) return 'left';
      return cy === 9 ? 'left' : 'down';
    };
    // cabeça em (5,0), corpo atrás dela, na linha 0
    setSnake(g, [idx(g, 5, 0), idx(g, 4, 0), idx(g, 3, 0), idx(g, 2, 0), idx(g, 1, 0)], 'right');
    g.food = idx(g, 8, 0);
    assert.equal(g.freeTotal, 100);
    const rng = mulberry32(21);
    let lastHead = -1;
    for (let i = 0; i < 200000 && g.phase === 'playing'; i++) {
      if (g.body[0] !== lastHead) {
        lastHead = g.body[0];
        const want = nextDir(cellX(g, lastHead), cellY(g, lastHead));
        if (want !== g.dir) {
          assert.equal(turn(g, want), true, `virada negada em ${cellX(g, lastHead)},${cellY(g, lastHead)}`);
        }
      }
      step(g, DT, rng);
      if (g.food !== null) {
        assert.equal(g.occupied[g.food], 0);
      }
    }
    assert.equal(g.crash, null, 'bateu seguindo o ciclo');
    assert.equal(g.phase, 'over');
    assert.equal(g.won, true);
    assert.equal(g.body.length, g.freeTotal);
    assert.ok(g.events.some((e) => e.kind === 'win'));
    assert.ok(g.score >= RULES.fullBonus);
    assert.equal(g.food, null);
  });

  // Piloto automático: BFS até a comida (ou a dourada, se estiver mais perto), desviando do
  // corpo, dela e do placar; sem caminho, a vizinha com mais espaço em volta.
  function pilotDir(g: Game): Dir | null {
    const head = g.body[0];
    const dist = distancesFrom(g, head);
    const targets = [g.food, g.golden?.cell ?? null].filter((c): c is number => c !== null && dist[c] > 0);
    const options = ALL.filter((d) => {
      const n = neighbor(g, head, d);
      return g.blocked[n] === FREE && (!g.occupied[n] || n === g.body[g.body.length - 1]);
    });
    if (options.length === 0) {
      return null;
    }
    if (targets.length > 0) {
      const target = targets.reduce((a, b) => (dist[b] < dist[a] ? b : a));
      // a partir do alvo, volta pela distância até a vizinha da cabeça
      let cell = target;
      while (dist[cell] > 1) {
        const prev = ALL.map((d) => neighbor(g, cell, d)).find((n) => dist[n] === dist[cell] - 1);
        cell = prev!;
      }
      const dir = options.find((d) => neighbor(g, head, d) === cell);
      if (dir) {
        return dir;
      }
    }
    const room = (d: Dir) => {
      const reach = distancesFrom(g, neighbor(g, head, d));
      return reach.reduce((n, v) => n + (v >= 0 ? 1 : 0), 0);
    };
    return options.reduce((a, b) => (room(b) > room(a) ? b : a));
  }

  function autopilot(g: Game, rng: () => number, want: number) {
    let lastHead = -1;
    let foods = g.food;
    let golds = 0;
    let combos = 0;
    let levels = 0;
    const limit = 60 * 60 * 20;
    for (let frame = 0; frame < limit && g.phase === 'playing' && g.eaten < want; frame++) {
      if (g.body[0] !== lastHead && g.delay <= 0) {
        lastHead = g.body[0];
        const dir = pilotDir(g);
        if (dir && dir !== g.dir) {
          turn(g, dir);
        }
      }
      g.events.length = 0;
      step(g, 1 / 60, rng);
      for (const e of g.events) {
        if (e.kind === 'golden') golds++;
        if (e.kind === 'combo') combos++;
        if (e.kind === 'levelUp') levels++;
      }
      if (g.food !== foods && g.food !== null) {
        foods = g.food;
        assertLegalSpawn(g, g.food, 'comida no piloto');
      }
    }
    return { golds, combos, levels };
  }

  it('jogável: o piloto automático come 40 ou mais nas três telas, até o teto da velocidade', () => {
    const levelsToCap = Math.ceil((RULES.maxRate - RULES.baseRate) / RULES.ratePerLevel);
    const want = Math.max(40, RULES.foodsPerLevel * levelsToCap);
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 4; seed++) {
        const g = newGame(s, seed);
        const stats = autopilot(g, mulberry32(seed * 13), want);
        assert.ok(
          g.eaten >= want,
          `${s.name} semente ${seed}: comeu só ${g.eaten} (fase ${g.phase}, batida ${g.crash})`,
        );
        assert.equal(g.crash, null, `${s.name}: bateu`);
        assert.equal(rate(g), RULES.maxRate, `${s.name}: não chegou ao teto`);
        assert.ok(stats.levels >= levelsToCap, `${s.name}: subiu só ${stats.levels} níveis`);
        assert.ok(stats.combos > 0, `${s.name} semente ${seed}: nenhum combo`);
        assert.equal(g.body.length, RULES.startLength + g.eaten, `${s.name}: cresceu errado`);
      }
    }
  });

  it('jogável: a dourada também é alcançada pelo piloto', () => {
    let golds = 0;
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 3; seed++) {
        const g = newGame(s, seed + 50);
        golds += autopilot(g, mulberry32(seed * 17), 40).golds;
      }
    }
    assert.ok(golds >= SCREENS.length, `só ${golds} douradas em ${SCREENS.length * 3} partidas`);
  });
  describe('Serpente Orbital nas telas do portal', () => {
    it('em toda tela, deitada e em pé (com e sem a faixa dos botões de toque), o piloto automático come 40 sem bater', async () => {
      const { PORTAL_SCREENS, touchZones } = await import('../shared/screens');
      for (const s of PORTAL_SCREENS) {
        const l = arenaLayout(s.width, s.height, s.her);
        // botões do tamanho máximo com a área reduzida do celular deitado (o pior caso)
        for (const height of [
          l.arena.height,
          aboveButtons(l.arena.height, touchZones(s.width, s.height, 390 / 640, TOUCH_CORNERS).strip),
        ]) {
          const where = `${s.name} (altura ${Math.round(height)})`;
          for (let seed = 1; seed <= 3; seed++) {
            const g = createGame(l.arena.width, height, herBody(l.her), l.hudBox);
            startMatch(g, mulberry32(seed));
            assert.ok(g.rows * g.ch <= height + 1e-6, `${where}: grade passa da área`);
            assert.ok(g.freeTotal > g.cols * g.rows * 0.5, `${where}: só ${g.freeTotal} células livres`);
            autopilot(g, mulberry32(seed * 13), 40);
            assert.ok(g.eaten >= 40, `${where} semente ${seed}: comeu só ${g.eaten} (batida ${g.crash})`);
            assert.equal(g.crash, null, `${where}: bateu`);
          }
        }
      }
    });

    it('em pé (18 colunas no celular), os becos sem saída entre o placar, ela e a borda viram parede', async () => {
      const { PORTRAIT_SCREENS } = await import('../shared/screens');
      const s = PORTRAIT_SCREENS.find((p) => p.name === 'celular-retrato')!;
      const l = arenaLayout(s.width, s.height, s.her);
      const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
      assert.equal(g.cols, 18);
      // o canto de cima à direita do placar: para cima dá a volta nela, para a direita no próprio placar
      const hudRight = Math.ceil(l.hudBox.width / g.cw);
      for (let cx = hudRight; cx < g.cols; cx++) {
        assert.notEqual(g.blocked[idx(g, cx, 0)], FREE, `célula ${cx},0 no fundo do beco ficou livre`);
      }
      // o que sobra é uma região só, larga de borda a borda, e com espaço de sobra
      assert.ok(g.freeTotal > g.cols * g.rows * 0.4, `só ${g.freeTotal} células livres`);
      for (let seed = 1; seed <= 12; seed++) {
        const p = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
        startMatch(p, mulberry32(seed));
        autopilot(p, mulberry32(seed * 13), 40);
        assert.ok(p.eaten >= 40, `semente ${seed}: comeu só ${p.eaten} (batida ${p.crash})`);
      }
    });

    it('deitado, nenhum beco é fechado (a grade fica como antes)', async () => {
      const { LANDSCAPE_SCREENS } = await import('../shared/screens');
      for (const s of LANDSCAPE_SCREENS) {
        const l = arenaLayout(s.width, s.height, s.her);
        const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
        // fora do retângulo dela e do placar (com a fresta até a borda), tudo livre
        const inside = (b: Box, cx: number, cy: number) => {
          const x = (cx + 0.5) * g.cw;
          const y = (cy + 0.5) * g.ch;
          const pad = (RULES.edgeSnap + 1) * Math.max(g.cw, g.ch);
          return x > b.x - pad && x < b.x + b.width + pad && y > b.y - pad && y < b.y + b.height + pad;
        };
        for (let cy = 0; cy < g.rows; cy++) {
          for (let cx = 0; cx < g.cols; cx++) {
            if (!inside(herBody(l.her), cx, cy) && !inside(l.hudBox, cx, cy)) {
              assert.equal(g.blocked[idx(g, cx, cy)], FREE, `${s.name}: ${cx},${cy} bloqueada`);
            }
          }
        }
      }
    });
  });
});

describe('Serpente Orbital pela idade', () => {
  it('aos 6 anos (e mais ainda aos 4) a serpente anda mais devagar; sem idade ou com 7+, como sempre', () => {
    const at = (age?: number) => {
      const g = createGame(30 * RULES.cell, 20 * RULES.cell, OFF, OFF, ageTuning(age));
      startMatch(g, mulberry32(1));
      assert.deepEqual(g.tuning, ageTuning(age), 'a partida nova guarda o ajuste');
      return g;
    };
    assert.equal(rate(at()), RULES.baseRate);
    assert.equal(rate(at(7)), RULES.baseRate);
    assert.equal(rate(at(10)), RULES.baseRate);
    assert.ok(rate(at(6)) < RULES.baseRate && rate(at(6)) >= RULES.baseRate * 0.85, `6 anos: ${rate(at(6))}`);
    assert.ok(rate(at(4)) < rate(at(6)) && rate(at(4)) <= RULES.baseRate * 0.7, `4 anos: ${rate(at(4))}`);
    // no teto também: a velocidade máxima dos menores fica abaixo da de sempre
    const g = at(6);
    g.level = 50;
    assert.ok(rate(g) < RULES.maxRate);
    // e anda de verdade mais devagar: em 1 s a cabeça percorre menos células
    const walked = (age?: number) => {
      const p = at(age);
      p.delay = 0;
      let moves = 0;
      for (let t = 0; t < 1; t += 1 / 120) {
        const head = p.body[0];
        step(p, 1 / 120, mulberry32(2));
        if (p.body[0] !== head) moves++;
      }
      return moves;
    };
    assert.ok(walked(4) < walked(), `${walked(4)} × ${walked()} células`);
  });
});
