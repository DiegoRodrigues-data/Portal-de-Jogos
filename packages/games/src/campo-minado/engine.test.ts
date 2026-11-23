// Testes do motor do Campo Minado Orbital. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box, herBody } from '../shared/layout';
import {
  cellAt,
  cellBox,
  createGame,
  cursorCell,
  FLAG,
  Game,
  gridFor,
  HIDDEN,
  mineCount,
  minesLeft,
  moveCursor,
  neighbours,
  nudge,
  OPEN,
  open,
  panelReady,
  pointCursor,
  portalHoles,
  resizeGame,
  RULES,
  selectSize,
  setMines,
  SizeId,
  SIZES,
  startMatch,
  step,
  toggleFlag,
  togglePause,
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
const NO_INPUT = { up: false, down: false, left: false, right: false };
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function layoutOf(s = SCREENS[0]) {
  const l = arenaLayout(s.width, s.height, s.her);
  return { width: l.arena.width, height: l.arena.height, body: herBody(l.her), hud: l.hudBox };
}
function newGame(s = SCREENS[0], seed = 1, size: SizeId = 'pequeno'): Game {
  const l = layoutOf(s);
  const g = createGame(l.width, l.height, l.body, l.hud, size);
  startMatch(g, seed);
  return g;
}
const cellsOf = (g: Game) => Array.from(g.exists.keys()).filter((i) => g.exists[i]);
const minesOf = (g: Game) => cellsOf(g).filter((i) => g.mine[i]);
const centre = (g: Game) => cursorCell(g);
const kinds = (g: Game) => g.events.map((e) => e.kind);
/** Uma célula com todas as oito vizinhas, longe de tudo que é buraco. */
const interior = (g: Game) =>
  cellsOf(g).find(
    (i) => neighbours(g, i).length === 8 && neighbours(g, i).every((n) => neighbours(g, n).length === 8),
  )!;

/** Campo montado à mão: abre o jogo com essas minas, sem passar pela primeira abertura. */
function withMines(cells: number[], s = SCREENS[0]): Game {
  const g = newGame(s);
  setMines(g, cells);
  return g;
}

describe('Campo Minado Orbital: geometria', () => {
  it('nas três telas e nos três tamanhos, a grade fica na tela e sem margem de sobra', () => {
    for (const s of SCREENS) {
      for (const size of SIZES) {
        const g = newGame(s, 1, size);
        assert.ok(g.ox >= 0 && g.oy >= 0, s.name);
        assert.ok(g.ox + g.cols * g.cell <= g.width && g.oy + g.rows * g.cell <= g.height, s.name);
        assert.ok(
          g.width - g.cols * g.cell < g.cell && g.height - g.rows * g.cell < g.cell,
          `${s.name}: a grade cobre a tela`,
        );
        assert.ok(
          g.cell >= RULES.sizes[size].cell && g.cell < RULES.sizes[size].cell * 1.2,
          `${s.name} ${size}: célula ${g.cell}`,
        );
      }
    }
  });

  it('o buraco é exatamente o que encosta nela e no placar', () => {
    for (const s of SCREENS) {
      for (const size of SIZES) {
        const l = layoutOf(s);
        const g = newGame(s, 1, size);
        let holes = 0;
        for (let i = 0; i < g.exists.length; i++) {
          const b = cellBox(g, i);
          const under = overlaps(b, l.body) || overlaps(b, l.hud);
          assert.equal(g.exists[i], under ? 0 : 1, `${s.name} ${size}: célula ${i}`);
          holes += under ? 1 : 0;
        }
        assert.ok(holes > 0, 'tem buraco');
        assert.equal(g.cells, g.exists.length - holes);
      }
    }
  });

  it('os tamanhos crescem de verdade: células menores, mais casas, mais minas e mais densidade', () => {
    for (const s of SCREENS) {
      const l = layoutOf(s);
      const [a, b, c] = SIZES.map((size) => gridFor(size, l.width, l.height, l.body, l.hud));
      assert.ok(a.cell > b.cell && b.cell > c.cell);
      assert.ok(a.cells < b.cells && b.cells < c.cells);
      assert.ok(a.mines < b.mines && b.mines < c.mines);
    }
    const d = SIZES.map((size) => RULES.sizes[size].density);
    assert.ok(d[0] < d[1] && d[1] < d[2]);
  });

  it('cellAt acha a célula do ponto e devolve -1 no buraco e fora da grade', () => {
    const g = newGame();
    for (const i of cellsOf(g)) {
      const b = cellBox(g, i);
      assert.equal(cellAt(g, b.x + b.width / 2, b.y + b.height / 2), i);
    }
    const l = layoutOf();
    assert.equal(cellAt(g, l.body.x + l.body.width / 2, l.body.y + l.body.height / 2), -1);
    assert.equal(cellAt(g, l.hud.x + 20, l.hud.y + 20), -1);
    assert.equal(cellAt(g, -5, 300), -1);
    assert.equal(cellAt(g, g.width + 5, 300), -1);
  });

  it('a janela que cresce antes da primeira abertura refaz a grade; com minas postas, o campo fica', () => {
    const small = arenaLayout(600, 800, { x: 200, y: 275, width: 360, height: 525 });
    const big = layoutOf();
    const g = createGame(small.arena.width, small.arena.height, herBody(small.her), small.hudBox);
    const cols = g.cols;
    resizeGame(g, big.width, big.height, big.body, big.hud);
    assert.ok(g.cols > cols);
    assert.ok(g.exists[cursorCell(g)]);
    startMatch(g, 3);
    open(g, cursorCell(g));
    const before = minesOf(g);
    const c = g.cols;
    resizeGame(g, 1440, 900, big.body, big.hud);
    assert.equal(g.cols, c);
    assert.deepEqual(minesOf(g), before);
    assert.ok(g.ox + g.cols * g.cell <= 1440 && g.oy + g.rows * g.cell <= 900, 'continua na tela');
  });

  it('numa janela em que quase não sobra campo, nada quebra', () => {
    const g = createGame(
      300,
      300,
      { x: 0, y: 0, width: 300, height: 290 },
      { x: 0, y: 0, width: 10, height: 10 },
    );
    startMatch(g, 2);
    assert.equal(g.mines, mineCount(g.cells, 'pequeno'));
    moveCursor(g, 1, 0);
    open(g, cursorCell(g));
    step(g, NO_INPUT, 0.1);
    assert.ok(g.mines >= 0 && minesOf(g).length === g.mines);
  });
});

describe('Campo Minado Orbital: minas', () => {
  it('quantidade exata de minas, e nenhuma no buraco', () => {
    for (const s of SCREENS) {
      for (const size of SIZES) {
        for (let seed = 1; seed <= 12; seed++) {
          const g = newGame(s, seed, size);
          open(g, centre(g));
          assert.equal(minesOf(g).length, mineCount(g.cells, size), `${s.name} ${size} semente ${seed}`);
          assert.equal(
            Array.from(g.mine).reduce((a, b) => a + b, 0),
            g.mines,
            'nenhuma mina fora das células que existem',
          );
          assert.equal(g.count.filter((n, i) => n > 0 && !g.exists[i]).length, 0, 'buraco não tem número');
        }
      }
    }
  });

  it('o primeiro clique nunca é mina e abre uma área, em qualquer célula', () => {
    for (const s of SCREENS) {
      for (const size of SIZES) {
        const base = newGame(s, 1, size);
        const all = cellsOf(base);
        // inclui bordas e células coladas no buraco
        for (let k = 0; k < all.length; k += Math.ceil(all.length / 40)) {
          const g = newGame(s, 11 + k, size);
          const i = all[k];
          open(g, i);
          assert.equal(g.phase === 'over' && !g.won, false, 'não explodiu');
          assert.equal(g.mine[i], 0);
          assert.equal(g.count[i], 0, 'o clique não tem mina em volta');
          for (const n of neighbours(g, i)) {
            assert.equal(g.mine[n], 0);
            assert.equal(g.state[n], OPEN, 'as vizinhas abrem junto');
          }
        }
      }
    }
  });

  it('a contagem dos vizinhos está certa e ignora o buraco', () => {
    for (const s of SCREENS) {
      const g = newGame(s, 4, 'medio');
      open(g, centre(g));
      for (const i of cellsOf(g)) {
        const cx = i % g.cols;
        const cy = Math.floor(i / g.cols);
        let want = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const x = cx + dx;
            const y = cy + dy;
            if (
              (dx || dy) &&
              x >= 0 &&
              y >= 0 &&
              x < g.cols &&
              y < g.rows &&
              g.exists[y * g.cols + x] &&
              g.mine[y * g.cols + x]
            ) {
              want++;
            }
          }
        }
        assert.equal(g.count[i], want, `${s.name}: célula ${i}`);
      }
      // uma célula colada no buraco tem menos de oito vizinhas
      const edge = cellsOf(g).filter((i) => neighbours(g, i).length < 8);
      assert.ok(edge.length > 0);
      assert.ok(neighbours(g, edge[0]).every((n) => g.exists[n]));
    }
  });

  it('a mesma semente dá o mesmo campo; outra semente, outro', () => {
    for (const s of SCREENS) {
      const a = newGame(s, 7);
      const b = newGame(s, 7);
      const c = newGame(s, 8);
      open(a, centre(a));
      open(b, centre(b));
      open(c, centre(c));
      assert.deepEqual(minesOf(a), minesOf(b));
      assert.deepEqual(Array.from(a.count), Array.from(b.count));
      assert.notDeepEqual(minesOf(a), minesOf(c));
    }
  });

  it('repetir a semente na mesma partida (R) recomeça limpo e com o mesmo campo', () => {
    const g = newGame(SCREENS[0], 21);
    open(g, centre(g));
    const first = minesOf(g);
    const click = centre(g);
    toggleFlag(
      g,
      cellsOf(g).find((i) => g.state[i] === HIDDEN)!,
    );
    startMatch(g, g.seed);
    assert.equal(g.phase, 'playing');
    assert.equal(g.opened, 0);
    assert.equal(g.flags, 0);
    assert.equal(g.time, 0);
    assert.equal(minesOf(g).length, 0, 'minas só depois da primeira abertura');
    open(g, click);
    assert.deepEqual(minesOf(g), first);
  });

  it('repetir abrindo em outro lugar ainda é o mesmo campo, tirando a área segura', () => {
    const a = newGame(SCREENS[0], 33);
    const b = newGame(SCREENS[0], 33);
    const clickA = centre(a);
    const clickB = cellsOf(b).find(
      (i) => !neighbours(b, clickA).includes(i) && i !== clickA && !neighbours(b, i).includes(clickA),
    )!;
    open(a, clickA);
    open(b, clickB);
    const inB = new Set(minesOf(b));
    const moved = minesOf(a).filter((m) => !inB.has(m));
    assert.ok(moved.length <= RULES.firstArea, `mudaram ${moved.length} minas`);
    assert.equal(minesOf(a).length, minesOf(b).length);
  });
});

describe('Campo Minado Orbital: abrir e marcar', () => {
  it('a cascata abre até os números e não entra nas minas nem no buraco', () => {
    const base = newGame();
    const m = interior(base);
    const g = withMines([m]);
    const far = cellsOf(g).find((i) => i !== m && !neighbours(g, m).includes(i))!;
    open(g, far);
    for (const n of neighbours(g, m)) {
      assert.equal(g.count[n], 1);
      assert.equal(g.state[n], OPEN);
    }
    assert.equal(g.opened, g.cells - 1, 'com uma só mina, a cascata limpa todo o resto');
    assert.equal(g.phase, 'over');
    assert.equal(g.won, true);
    assert.equal(g.state[m], FLAG, 'a mina não abre: a vitória a marca');
    for (let i = 0; i < g.exists.length; i++) {
      if (!g.exists[i]) {
        assert.equal(g.state[i], HIDDEN, 'buraco não abre');
      }
    }
  });

  it('a cascata para num anel de números', () => {
    const g0 = newGame();
    const c = interior(g0);
    // um anel de minas a duas células de distância prende a cascata em volta de c
    const cx = c % g0.cols;
    const cy = Math.floor(c / g0.cols);
    const ring: number[] = [];
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) {
          ring.push((cy + dy) * g0.cols + cx + dx);
        }
      }
    }
    const g = withMines(ring);
    open(g, c);
    assert.equal(g.opened, 9, 'só o miolo');
    assert.equal(g.state[c], OPEN);
    assert.ok(neighbours(g, c).every((n) => g.state[n] === OPEN && g.count[n] > 0));
    assert.ok(ring.every((m) => g.state[m] === HIDDEN));
    assert.equal(g.phase, 'playing');
  });

  it('a cascata não passa por cima de uma bandeira, e a célula fica por abrir', () => {
    const g0 = newGame();
    const m = interior(g0);
    const g = withMines([m]);
    const far = cellsOf(g).find((i) => i !== m && !neighbours(g, m).includes(i))!;
    const flagged = cellsOf(g).find(
      (i) => i !== far && i !== m && !neighbours(g, far).includes(i) && !neighbours(g, m).includes(i),
    )!;
    toggleFlag(g, flagged);
    open(g, far);
    assert.equal(g.state[flagged], FLAG);
    assert.equal(g.phase, 'playing', 'falta a célula da bandeira');
    toggleFlag(g, flagged);
    open(g, flagged);
    assert.equal(g.phase, 'over');
    assert.equal(g.won, true);
  });

  it('bandeira bloqueia a abertura, o contador acompanha e célula aberta não recebe bandeira', () => {
    const g = newGame();
    const i = centre(g);
    toggleFlag(g, i);
    assert.equal(g.state[i], FLAG);
    assert.equal(minesLeft(g), g.mines - 1);
    g.events.length = 0;
    open(g, i);
    assert.equal(g.state[i], FLAG);
    assert.equal(g.opened, 0);
    assert.equal(g.placed, false, 'não conta como a primeira abertura');
    assert.deepEqual(kinds(g), ['blocked']);
    toggleFlag(g, i);
    assert.equal(g.state[i], HIDDEN);
    assert.equal(minesLeft(g), g.mines);
    open(g, i);
    assert.equal(g.state[i], OPEN);
    const flags = g.flags;
    toggleFlag(g, i);
    assert.equal(g.state[i], OPEN);
    assert.equal(g.flags, flags);
  });

  it('bandeira numa mina impede a explosão', () => {
    const base = newGame();
    const m = interior(base);
    const g = withMines([m]);
    toggleFlag(g, m);
    open(g, m);
    assert.equal(g.phase, 'playing');
  });

  it('o contador de minas pode ficar negativo com bandeiras demais', () => {
    const g = withMines([interior(newGame())]);
    for (const i of cellsOf(g).slice(0, 3)) {
      toggleFlag(g, i);
    }
    assert.equal(minesLeft(g), -2);
  });

  it('chord: com as bandeiras certas abre as vizinhas; sem elas, nada', () => {
    const base = newGame();
    const c = interior(base);
    const around = neighbours(base, c);
    const m = around[0];
    // outra mina longe, para o campo não acabar na cascata
    const far = cellsOf(base).find(
      (i) =>
        !around.includes(i) && i !== c && !neighbours(base, c).some((n) => neighbours(base, n).includes(i)),
    )!;
    const g = withMines([m, far]);
    // abre uma vizinha com número, sem cascata, para o teste do chord
    g.state[c] = OPEN;
    g.opened = 1;
    assert.equal(g.count[c], 1);
    g.events.length = 0;
    open(g, c);
    assert.deepEqual(kinds(g), ['blocked'], 'sem bandeira não abre');
    assert.ok(around.every((n) => g.state[n] === HIDDEN));
    toggleFlag(g, m);
    g.events.length = 0;
    open(g, c);
    assert.ok(around.filter((n) => n !== m).every((n) => g.state[n] === OPEN));
    assert.equal(g.state[m], FLAG);
    assert.notEqual(g.phase === 'over' && !g.won, true);
  });

  it('chord com bandeira errada explode', () => {
    const base = newGame();
    const c = interior(base);
    const around = neighbours(base, c);
    const g = withMines([around[0]]);
    g.state[c] = OPEN;
    g.opened = 1;
    toggleFlag(g, around[1]);
    open(g, c);
    assert.equal(g.phase, 'over');
    assert.equal(g.won, false);
    assert.equal(g.exploded, around[0]);
  });

  it('chord numa célula vazia, ou num número sem nada fechado em volta, não faz nada', () => {
    const base = newGame();
    const c = interior(base);
    const around = neighbours(base, c);
    const far = cellsOf(base).find((i) => !around.includes(i) && i !== c)!;
    const g = withMines([far]);
    g.state[c] = OPEN;
    g.opened = 1;
    assert.equal(g.count[c], 0);
    g.events.length = 0;
    open(g, c);
    assert.deepEqual(kinds(g), [], 'célula vazia');
    assert.ok(around.every((n) => g.state[n] === HIDDEN));

    // número 1 com a mina marcada e todas as outras vizinhas já abertas
    const h = withMines([around[0]]);
    h.state[c] = OPEN;
    around.slice(1).forEach((n) => (h.state[n] = OPEN));
    h.opened = around.length;
    toggleFlag(h, around[0]);
    h.events.length = 0;
    open(h, c);
    assert.deepEqual(kinds(h), [], 'nada a abrir');
    assert.equal(h.opened, around.length);
  });
});

describe('Campo Minado Orbital: partida', () => {
  /** Partida com a primeira abertura feita; `safe` são as fechadas sem mina. */
  function played(seed = 5) {
    const g = newGame(SCREENS[0], seed);
    open(g, centre(g));
    return g;
  }
  const safeLeft = (g: Game) => cellsOf(g).filter((i) => !g.mine[i] && g.state[i] === HIDDEN);

  it('vitória: abrir tudo que é seguro acaba o jogo, marca as minas e congela o relógio', () => {
    const g = played();
    step(g, NO_INPUT, 2);
    g.events.length = 0;
    for (const i of safeLeft(g)) {
      open(g, i);
    }
    assert.equal(g.phase, 'over');
    assert.equal(g.won, true);
    assert.equal(g.opened, g.cells - g.mines);
    assert.equal(minesLeft(g), 0);
    assert.ok(minesOf(g).every((m) => g.state[m] === FLAG));
    assert.equal(kinds(g).filter((k) => k === 'win').length, 1);
    const time = g.time;
    step(g, NO_INPUT, 3);
    assert.equal(g.time, time);
    const win = g.events.find((e) => e.kind === 'win');
    assert.ok(win && win.kind === 'win' && win.time === time);
  });

  it('derrota: abrir mina acaba o jogo, sem mais jogadas, com o relógio parado', () => {
    const g = played();
    step(g, NO_INPUT, 1);
    const m = minesOf(g)[0];
    g.events.length = 0;
    open(g, m);
    assert.equal(g.phase, 'over');
    assert.equal(g.won, false);
    assert.equal(g.exploded, m);
    assert.deepEqual(kinds(g), ['boom']);
    // as outras minas aparecem em onda, em até `mineWaveMax`
    assert.ok(minesOf(g).every((i) => g.reveal[i] <= g.clock + RULES.mineWaveMax + 1e-3));
    const before = { opened: g.opened, flags: g.flags, time: g.time, cx: g.cx };
    open(g, safeLeft(g)[0]);
    toggleFlag(g, safeLeft(g)[0]);
    moveCursor(g, 1, 0);
    step(g, NO_INPUT, 1);
    assert.deepEqual({ opened: g.opened, flags: g.flags, time: g.time, cx: g.cx }, before);
  });

  it('o painel do fim espera um pouco, para ver as minas e não pegar uma tecla a mais', () => {
    const g = played();
    assert.equal(panelReady(g), false);
    open(g, minesOf(g)[0]);
    assert.equal(panelReady(g), false);
    step(g, NO_INPUT, RULES.overPanelDelay / 2);
    assert.equal(panelReady(g), false);
    step(g, NO_INPUT, RULES.overPanelDelay);
    assert.equal(panelReady(g), true);
    startMatch(g, 9);
    assert.equal(panelReady(g), false);
  });

  it('o relógio só anda depois da primeira abertura', () => {
    const g = newGame();
    step(g, NO_INPUT, 5);
    assert.equal(g.time, 0);
    open(g, centre(g));
    step(g, NO_INPUT, 1.5);
    assert.ok(Math.abs(g.time - 1.5) < 1e-9);
  });

  it('eventos pela área aberta: pequena, grande e enorme', () => {
    const count = (n: number) => (n >= RULES.hugeOpen ? 'hugeOpen' : n >= RULES.bigOpen ? 'bigOpen' : 'open');
    assert.ok(RULES.bigOpen < RULES.hugeOpen);
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const g = newGame(SCREENS[0], seed, 'grande');
      open(g, centre(g));
      const e = g.events.find((x) => x.kind === 'open' || x.kind === 'bigOpen' || x.kind === 'hugeOpen')!;
      assert.ok(e.kind === 'open' || e.kind === 'bigOpen' || e.kind === 'hugeOpen');
      assert.equal(e.kind, count(e.count));
      assert.equal(e.count, g.opened);
      seen.add(e.kind);
    }
    assert.ok(seen.has('bigOpen') && seen.has('hugeOpen'), `só vieram ${[...seen]}`);
    // uma única célula, cercada de números, é abertura pequena
    const base = newGame();
    const m = interior(base);
    const g = withMines([m]);
    const n = neighbours(g, m)[0];
    g.events.length = 0;
    open(g, n);
    assert.deepEqual(g.events, [{ kind: 'open', count: 1 }]);
  });

  it('a pausa congela o relógio e as jogadas', () => {
    const g = played();
    const time = g.time;
    const opened = g.opened;
    const hidden = safeLeft(g)[0];
    togglePause(g);
    assert.equal(g.phase, 'paused');
    step(g, { ...NO_INPUT, right: true }, 2);
    open(g, hidden);
    toggleFlag(g, hidden);
    const cx = g.cx;
    moveCursor(g, 1, 0);
    assert.equal(g.time, time);
    assert.equal(g.opened, opened);
    assert.equal(g.state[hidden], HIDDEN);
    assert.equal(g.cx, cx);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    step(g, NO_INPUT, 1);
    assert.ok(g.time > time);
  });

  it('o painel de início mostra o tamanho escolhido; depois de começar, não muda mais', () => {
    const l = layoutOf();
    const g = createGame(l.width, l.height, l.body, l.hud);
    const small = g.cols;
    selectSize(g, 'grande');
    assert.equal(g.size, 'grande');
    assert.ok(g.cols > small);
    startMatch(g, 3);
    selectSize(g, 'pequeno');
    assert.equal(g.size, 'grande');
    startMatch(g, 3, 'medio');
    assert.equal(g.size, 'medio');
  });
});

describe('Campo Minado Orbital: cursor', () => {
  it('nasce numa célula do lado livre e anda sem nunca cair no buraco ou sair da grade', () => {
    for (const s of SCREENS) {
      const g = newGame(s, 1, 'medio');
      const l = layoutOf(s);
      assert.equal(g.exists[cursorCell(g)], 1);
      const b = cellBox(g, cursorCell(g));
      const herCx = l.body.x + l.body.width / 2;
      assert.ok(Math.abs(b.x - herCx) > g.width * 0.25, `${s.name}: cursor longe dela`);
      let x = 1;
      for (let i = 0; i < 2000; i++) {
        x = (x * 31 + 7) % 101;
        moveCursor(g, [1, -1, 0, 0][x % 4], [0, 0, 1, -1][x % 4]);
        assert.equal(g.exists[cursorCell(g)], 1);
      }
    }
  });

  it('atravessa o buraco quando há célula do outro lado, e para na borda quando não há', () => {
    // um buraco de uma célula no meio de uma grade de 10×10
    const h = createGame(
      1000,
      1000,
      { x: 400, y: 400, width: 100, height: 100 },
      { x: 0, y: 0, width: 10, height: 10 },
      'pequeno',
    );
    startMatch(h, 1);
    h.cx = 3;
    h.cy = 4;
    assert.equal(h.exists[h.cy * h.cols + h.cx + 1], 0, 'à direita é buraco');
    moveCursor(h, 1, 0);
    assert.deepEqual([h.cx, h.cy], [5, 4]);
    moveCursor(h, -1, 0);
    assert.deepEqual([h.cx, h.cy], [3, 4]);
    h.cx = h.cols - 1;
    h.cy = h.rows - 1;
    moveCursor(h, 1, 0);
    moveCursor(h, 0, 1);
    assert.deepEqual([h.cx, h.cy], [h.cols - 1, h.rows - 1], 'para na borda da grade');

    // ela à direita e encostada no chão: da linha de baixo, à direita, só há buraco
    const g = newGame(SCREENS[0]);
    const y = g.rows - 1;
    const last = Array.from({ length: g.cols }, (_, x) => x)
      .filter((x) => g.exists[y * g.cols + x])
      .pop()!;
    g.cx = last;
    g.cy = y;
    moveCursor(g, 1, 0);
    assert.deepEqual([g.cx, g.cy], [last, y], 'sem célula do outro lado, fica');
  });

  it('tecla segurada repete depois da espera; soltar reinicia a espera', () => {
    const g = newGame();
    // a linha de baixo, longe dela, tem células livres dos dois lados de x0
    const x0 = Math.floor(g.cols / 2);
    g.cx = x0 - 2;
    g.cy = g.rows - 1;
    nudge(g, 1, 0);
    assert.equal(g.cx, x0 - 1, 'o toque anda na hora');
    const held = { ...NO_INPUT, right: true };
    step(g, held, RULES.repeatDelay * 0.5);
    assert.equal(g.cx, x0 - 1, 'ainda na espera');
    step(g, held, RULES.repeatDelay * 0.6);
    assert.equal(g.cx, x0);
    step(g, held, RULES.repeatRate * 1.1);
    assert.equal(g.cx, x0 + 1);
    step(g, NO_INPUT, 0.01);
    assert.equal(g.repeat, RULES.repeatDelay);
  });

  it('o mouse leva o cursor, mas não para o buraco', () => {
    const g = newGame();
    const i = cellsOf(g)[5];
    pointCursor(g, i);
    assert.equal(cursorCell(g), i);
    pointCursor(g, -1);
    assert.equal(cursorCell(g), i);
    const hole = Array.from(g.exists.keys()).find((n) => !g.exists[n])!;
    pointCursor(g, hole);
    assert.equal(cursorCell(g), i);
  });
});

// O piloto automático só olha o que o jogador vê (estado e número das células abertas)
// e joga pela API: dedução simples (uma célula por vez) e, sem dedução, o chute menos
// arriscado que ela estima.
function autopilot(g: Game): void {
  const limit = g.cells * 4 + 10;
  for (let moves = 0; g.phase === 'playing'; moves++) {
    assert.ok(moves <= limit, `não concluiu em ${limit} jogadas`);
    let acted = false;
    for (const i of cellsOf(g)) {
      if (g.state[i] !== OPEN || g.count[i] === 0) {
        continue;
      }
      const around = neighbours(g, i);
      const hidden = around.filter((n) => g.state[n] === HIDDEN);
      const flags = around.filter((n) => g.state[n] === FLAG).length;
      if (hidden.length === 0) {
        continue;
      }
      if (flags === g.count[i]) {
        open(g, i);
        acted = true;
      } else if (flags + hidden.length === g.count[i]) {
        hidden.forEach((n) => toggleFlag(g, n));
        acted = true;
      }
      if (g.phase !== 'playing') {
        return;
      }
    }
    if (!acted) {
      guess(g);
    }
  }
}

function guess(g: Game) {
  const hidden = cellsOf(g).filter((i) => g.state[i] === HIDDEN);
  if (!g.placed) {
    open(g, cursorCell(g));
    return;
  }
  const uniform = minesLeft(g) / Math.max(1, hidden.length);
  let best = hidden[0];
  let bestRisk = Infinity;
  for (const i of hidden) {
    let risk = uniform;
    for (const n of neighbours(g, i)) {
      if (g.state[n] === OPEN && g.count[n] > 0) {
        const around = neighbours(g, n);
        const left = g.count[n] - around.filter((c) => g.state[c] === FLAG).length;
        risk = Math.max(risk, left / around.filter((c) => g.state[c] === HIDDEN).length);
      }
    }
    if (risk < bestRisk) {
      bestRisk = risk;
      best = i;
    }
  }
  open(g, best);
}

describe('Campo Minado Orbital: jogabilidade', () => {
  const MIN_WIN_RATE = 0.4;

  it('o piloto automático vence uma boa fração dos campos pequenos nas três telas', () => {
    const FIELDS = 60;
    for (const s of SCREENS) {
      let wins = 0;
      for (let seed = 1; seed <= FIELDS; seed++) {
        const g = newGame(s, seed * 97, 'pequeno');
        autopilot(g);
        assert.equal(g.phase, 'over');
        wins += g.won ? 1 : 0;
      }
      assert.ok(wins / FIELDS >= MIN_WIN_RATE, `${s.name}: venceu ${wins} de ${FIELDS}`);
    }
  });

  it('o piloto automático sempre conclui nos três tamanhos, nas três telas, e vitória é vitória', () => {
    for (const s of SCREENS) {
      for (const size of SIZES) {
        for (let seed = 1; seed <= 15; seed++) {
          const g = newGame(s, seed * 131, size);
          autopilot(g);
          assert.equal(g.phase, 'over', `${s.name} ${size}`);
          if (g.won) {
            assert.equal(g.opened, g.cells - g.mines);
            assert.ok(minesOf(g).every((m) => g.state[m] === FLAG));
          } else {
            assert.ok(g.mine[g.exploded] === 1);
          }
        }
      }
    }
  });
});

describe('Campo Minado Orbital nas telas do portal', () => {
  const SIZES_PX: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
    'celular-retrato': [390, 844],
    'tablet-retrato': [768, 1024],
  };

  async function portal() {
    const { PORTAL_SCREENS, hostLayout } = await import('../shared/screens');
    return PORTAL_SCREENS.map((s) => {
      const [w, h] = SIZES_PX[s.name];
      const scale = hostLayout(w, h).scale;
      const l = arenaLayout(s.width, s.height, s.her);
      const holes = [l.hudBox, ...portalHoles(s.width, s.height, l.arena.x, scale, true)];
      return { s, scale, l, body: herBody(l.her), holes };
    });
  }

  it('em toda tela (deitada e em pé) a grade não passa sob ela, o placar, a barra do portal nem o botão 🚩', async () => {
    for (const { s, l, body, holes } of await portal()) {
      for (const size of SIZES) {
        const g = createGame(l.arena.width, l.arena.height, body, holes, size);
        assert.ok(g.cells > 20, `${s.name} ${size}: só ${g.cells} casas`);
        assert.ok(g.mines > 0, `${s.name} ${size}: sem minas`);
        for (let i = 0; i < g.exists.length; i++) {
          if (!g.exists[i]) {
            continue;
          }
          const b = cellBox(g, i);
          assert.ok(
            b.x >= 0 && b.y >= 0 && b.x + b.width <= g.width && b.y + b.height <= g.height,
            `${s.name}: fora da tela`,
          );
          assert.ok(
            !overlaps(b, body) && !holes.some((h) => overlaps(b, h)),
            `${s.name} ${size}: casa ${i} sob algo`,
          );
        }
      }
    }
  });

  it('as casas do campo pequeno têm tamanho de dedo (≥ 44 px de tela) em todo aparelho', async () => {
    for (const { s, scale, l, body, holes } of await portal()) {
      const g = createGame(l.arena.width, l.arena.height, body, holes, 'pequeno');
      assert.ok(g.cell * scale >= 44, `${s.name}: casa de ${(g.cell * scale).toFixed(0)} px`);
    }
  });

  it('o piloto automático conclui (e vence boa parte dos campos pequenos) em toda tela', async () => {
    for (const { s, l, body, holes } of await portal()) {
      let wins = 0;
      const FIELDS = 30;
      for (let seed = 1; seed <= FIELDS; seed++) {
        const g = createGame(l.arena.width, l.arena.height, body, holes, 'pequeno');
        startMatch(g, seed * 97);
        autopilot(g);
        assert.equal(g.phase, 'over', s.name);
        wins += g.won ? 1 : 0;
      }
      assert.ok(wins / FIELDS >= 0.3, `${s.name}: venceu ${wins} de ${FIELDS}`);
      for (const size of ['medio', 'grande'] as const) {
        const g = createGame(l.arena.width, l.arena.height, body, holes, size);
        startMatch(g, 7);
        autopilot(g);
        assert.equal(g.phase, 'over', `${s.name} ${size}`);
      }
    }
  });
});
