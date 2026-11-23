// Testes do motor do Labirinto Cronometrado. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import { arenaLayout } from '../shared/layout';
import {
  Box,
  canMove,
  Cell,
  createGame,
  Dir,
  distances,
  DX,
  DY,
  Game,
  idx,
  Input,
  nextRows,
  nudge,
  RULES,
  slideTimeFor,
  startMatch,
  step,
  stepTimeFor,
  timeLimitFor,
  togglePause,
  touchCorners,
} from './engine';

const IDLE: Input = { up: false, down: false, left: false, right: false };
const FRAME = 1 / 60;
const NAMES = ['up', 'right', 'down', 'left'] as const;

// As telas do roteiro: 1920×1050 com ela à direita e à esquerda, e 1440×900.
type Screen = { name: string; width: number; height: number; her: Box };
const RIGHT: Screen = {
  name: '1920×1050 à direita',
  width: 1920,
  height: 1050,
  her: { x: 1540, y: 525, width: 360, height: 525 },
};
const LEFT: Screen = {
  name: '1920×1050 à esquerda',
  width: 1920,
  height: 1050,
  her: { x: 20, y: 525, width: 360, height: 525 },
};
const SMALL: Screen = {
  name: '1440×900',
  width: 1440,
  height: 900,
  her: { x: 1060, y: 375, width: 360, height: 525 },
};
const SCREENS = [RIGHT, LEFT, SMALL];

function only(d: Dir): Input {
  return { ...IDLE, [NAMES[d]]: true };
}

/** Jogo na tela inicial, com ela e o placar onde o layout imersivo põe. */
function fresh(screen: Screen = RIGHT): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  return createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
}

/** Partida já valendo (contagem pulada), com os eventos do começo descartados. */
function match(seed = 1, rows: number = RULES.rows.start, screen: Screen = RIGHT): Game {
  const g = fresh(screen);
  startMatch(g, seed, rows);
  run(g, RULES.countdown + 0.1);
  g.events = [];
  return g;
}

function run(g: Game, seconds: number, input: Input = IDLE) {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += FRAME) {
    step(g, input, FRAME);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

function cellBox(g: Game, x: number, y: number): Box {
  return { x: g.ox + x * g.cell, y: g.oy + y * g.cell, width: g.cell, height: g.cell };
}

function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Direção do próximo passo de cada célula no caminho mais curto até `to` (-1 no destino). */
function towards(g: Game, to: Cell): Int8Array {
  const dist = distances(g.open, g.cols, g.rows, to);
  const next = new Int8Array(g.cols * g.rows).fill(-1);
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      for (let d = 0; d < 4; d++) {
        if (canMove(g, x, y, d as Dir) && dist[idx(g, x + DX[d], y + DY[d])] === dist[idx(g, x, y)] - 1) {
          next[idx(g, x, y)] = d;
        }
      }
    }
  }
  return next;
}

/**
 * Jogador de teste: segura a tecla do caminho mais curto até `to`, troca de tecla na
 * esquina (a tecla nova desce: `nudge`, como no teclado) e solta ao chegar.
 */
function walk(g: Game, to: Cell, maxSeconds = 600) {
  const next = towards(g, to);
  const events: string[] = [];
  let holding = -1;
  for (let t = 0; t < maxSeconds && g.phase === 'playing'; t += FRAME) {
    const d = next[idx(g, g.player.x, g.player.y)];
    if (d < 0) {
      break;
    }
    if (d !== holding) {
      holding = d;
      nudge(g, d as Dir);
    }
    step(g, only(d as Dir), FRAME);
    events.push(...g.events.map((e) => e.kind));
    g.events = [];
  }
  return events;
}

describe('Labirinto Cronometrado', () => {
  it('começa na tela inicial, sem labirinto e parado', () => {
    const g = fresh();
    assert.equal(g.phase, 'start');
    assert.equal(g.open.length, 0);
    run(g, 1, only(0));
    assert.equal(g.time, 0);
    assert.equal(g.phase, 'start');
  });

  it('a mesma semente no mesmo layout dá o mesmo labirinto; outra semente ou outro layout, outro', () => {
    const a = match(42);
    const b = match(42);
    assert.deepEqual([...a.open], [...b.open]);
    assert.deepEqual([a.entry, a.exit, a.key], [b.entry, b.exit, b.key]);
    assert.notDeepEqual([...a.open], [...match(43).open]);
    assert.notDeepEqual([...a.open], [...match(42, RULES.rows.start, LEFT).open]);
  });

  it('cobre a tela com células quadradas; o nível define as linhas', () => {
    for (const screen of SCREENS) {
      for (const rows of [RULES.rows.start, 15, RULES.rows.max]) {
        const g = match(1, rows, screen);
        assert.equal(g.rows, rows);
        assert.ok(
          g.rows * g.cell <= g.height + 1e-6 && g.rows * g.cell >= g.height - 2 * RULES.edge - 1e-6,
          'altura',
        );
        assert.ok(
          g.cols * g.cell <= g.width + 1e-6 && g.cols * g.cell > g.width - 2 * RULES.edge - g.cell,
          `${screen.name}: largura`,
        );
        // ela e o placar tiram um pedaço, mas o labirinto fica com a maior parte da tela
        assert.ok(
          g.cells > g.cols * g.rows * 0.6,
          `${screen.name}: só ${g.cells} de ${g.cols * g.rows} células`,
        );
      }
    }
  });

  it('o labirinto é perfeito sobre as células que existem: conexo, passagens = células − 1, borda fechada', () => {
    for (const screen of SCREENS) {
      for (const rows of [9, 13, 25]) {
        for (const seed of [1, 2, 99, 12345]) {
          const g = match(seed, rows, screen);
          const { cols } = g;
          const dist = distances(g.open, cols, rows, g.entry);
          let passages = 0;
          let cells = 0;
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const here = g.allowed[idx(g, x, y)] === 1;
              cells += here ? 1 : 0;
              const why = here ? 'inalcançável' : 'fantasma alcançável';
              assert.equal(dist[idx(g, x, y)] >= 0, here, `${screen.name}: célula (${x}, ${y}) ${why}`);
              passages += (canMove(g, x, y, 1) ? 1 : 0) + (canMove(g, x, y, 2) ? 1 : 0);
              // a passagem vale nos dois sentidos, nunca atravessa a borda nem entra onde não há célula
              for (let d = 0; d < 4; d++) {
                if (canMove(g, x, y, d as Dir)) {
                  const nx = x + DX[d];
                  const ny = y + DY[d];
                  assert.ok(nx >= 0 && ny >= 0 && nx < cols && ny < rows, 'passagem pela borda');
                  assert.ok(g.allowed[idx(g, nx, ny)] === 1, 'passagem para dentro dela ou do placar');
                  assert.ok(canMove(g, nx, ny, ((d + 2) % 4) as Dir), 'passagem de mão única');
                }
              }
            }
          }
          assert.equal(cells, g.cells);
          assert.equal(passages, cells - 1);
        }
      }
    }
  });

  it('nenhuma célula atrás dela (com folga) nem sob o placar', () => {
    for (const screen of SCREENS) {
      for (const rows of [9, 17, 25]) {
        const g = match(3, rows, screen);
        const pad = RULES.herPad * g.cell - 1e-6;
        const zone = {
          x: g.her.x - pad,
          y: g.her.y - pad,
          width: g.her.width + 2 * pad,
          height: g.her.height + 2 * pad,
        };
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < g.cols; x++) {
            if (g.allowed[idx(g, x, y)]) {
              assert.ok(!overlaps(cellBox(g, x, y), zone), `${screen.name}: célula (${x}, ${y}) atrás dela`);
              assert.ok(
                !overlaps(cellBox(g, x, y), g.hud),
                `${screen.name}: célula (${x}, ${y}) sob o placar`,
              );
            }
          }
        }
        for (const c of [g.entry, g.exit, g.key]) {
          assert.equal(g.allowed[idx(g, c.x, c.y)], 1);
        }
      }
    }
  });

  it('entrada no canto livre longe dela, saída no canto oposto do lado dela, chave a mais distante', () => {
    for (const screen of SCREENS) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const g = match(seed, RULES.rows.start, screen);
        const herRight = screen.her.x > screen.width / 2;
        // embaixo do lado oposto ao dela (em cima desse lado está o placar)
        assert.deepEqual(g.entry, { x: herRight ? 0 : g.cols - 1, y: g.rows - 1 }, screen.name);
        // em cima, do lado dela
        assert.deepEqual(g.exit, { x: herRight ? g.cols - 1 : 0, y: 0 }, screen.name);
        assert.equal(g.doorSide, herRight ? 1 : 3);
        assert.deepEqual([g.player.x, g.player.y], [g.entry.x, g.entry.y]);
        assert.notDeepEqual(g.key, g.entry);
        assert.notDeepEqual(g.key, g.exit);
        const dist = distances(g.open, g.cols, g.rows, g.entry);
        const keyD = dist[idx(g, g.key.x, g.key.y)];
        const exitI = idx(g, g.exit.x, g.exit.y);
        assert.ok(
          dist.every((d, i) => i === exitI || d <= keyD),
          'há célula mais longe que a chave',
        );
        assert.ok(keyD >= g.cols + g.rows - 3, `chave a só ${keyD} passos`);
      }
    }
  });

  it('a contagem 3-2-1 segura o marcador e não conta tempo', () => {
    const g = fresh();
    startMatch(g, 5);
    assert.equal(g.phase, 'countdown');
    nudge(g, 0);
    nudge(g, 1);
    const events = run(g, RULES.countdown - 0.2, only(0));
    assert.deepEqual([g.player.x, g.player.y, g.moves, g.time], [g.entry.x, g.entry.y, 0, 0]);
    assert.ok(events.includes('start'));
    assert.ok(run(g, 0.4).includes('go'));
    assert.equal(g.phase, 'playing');
    assert.ok(g.time > 0 && g.time < 0.25);
  });

  it('paredes bloqueiam; segurar a tecla anda uma célula a cada stepTime, a primeira na hora', () => {
    const g = match(3);
    const p = g.player;
    // uma parede ao lado da entrada (há pelo menos uma: o canto tem duas bordas)
    const blocked = ([0, 1, 2, 3] as Dir[]).find((d) => !canMove(g, p.x, p.y, d))!;
    nudge(g, blocked);
    run(g, 1, only(blocked));
    assert.deepEqual([p.x, p.y, g.moves], [g.entry.x, g.entry.y, 0]);
    // corredor: a tecla desce e anda na hora; segurando, mais um passo a cada stepTime
    const d = ([0, 1, 2, 3] as Dir[]).find((d) => canMove(g, p.x, p.y, d))!;
    let corridor = 0;
    for (let x = p.x, y = p.y; canMove(g, x, y, d); x += DX[d], y += DY[d]) {
      corridor++;
    }
    nudge(g, d);
    assert.equal(g.moves, 1);
    const steps = Math.min(3, corridor - 1);
    run(g, RULES.stepTime * steps + 0.03, only(d));
    assert.equal(g.moves, 1 + steps);
  });

  it('a porta só abre com a chave', () => {
    // uma semente em que a chave não fica no caminho da entrada à saída
    let g = match(1);
    for (let seed = 1; seed < 100; seed++) {
      g = match(seed);
      const fromEntry = distances(g.open, g.cols, g.rows, g.entry);
      const fromKey = distances(g.open, g.cols, g.rows, g.key);
      const exit = idx(g, g.exit.x, g.exit.y);
      if (fromEntry[idx(g, g.key.x, g.key.y)] + fromKey[exit] > fromEntry[exit]) {
        break;
      }
    }
    const toExit = walk(g, g.exit);
    assert.ok(toExit.includes('locked'), 'chegou na saída e a porta não reclamou');
    assert.equal(g.phase, 'playing');
    assert.deepEqual([g.player.x, g.player.y], [g.exit.x, g.exit.y]);
    const toKey = walk(g, g.key);
    assert.ok(toKey.includes('key'));
    assert.equal(g.hasKey, true);
    assert.ok(walk(g, g.exit).includes('win'));
    assert.equal(g.phase, 'won');
  });

  it('jogável nas três telas: segurando as teclas do caminho, chega na chave e na saída pelo menor caminho', () => {
    for (const screen of SCREENS) {
      for (const [seed, rows] of [
        [1, 9],
        [77, 15],
        [2024, 25],
      ]) {
        const g = match(seed, rows, screen);
        const events = [...walk(g, g.key), ...walk(g, g.exit)];
        assert.equal(g.phase, 'won', `${screen.name}, semente ${seed}, ${rows} linhas: não terminou`);
        assert.deepEqual(
          events.filter((e) => e === 'key' || e === 'win'),
          ['key', 'win'],
        );
        assert.equal(g.moves, g.shortest);
        // perto de um passo por stepTime (as esquinas andam na hora)
        assert.ok(g.time > 0 && g.time <= g.shortest * RULES.stepTime + 0.1, `tempo ${g.time}`);
        const t = g.time;
        run(g, 1);
        assert.equal(g.time, t, 'o cronômetro continuou depois da vitória');
      }
    }
  });

  it('a pausa congela marcador e cronômetro, na contagem e no jogo, e volta para onde estava', () => {
    const g = fresh();
    startMatch(g, 11);
    run(g, 1);
    togglePause(g);
    const count = g.countdown;
    run(g, 5);
    assert.equal(g.countdown, count);
    togglePause(g);
    assert.equal(g.phase, 'countdown');
    run(g, RULES.countdown);
    run(g, 0.5);
    togglePause(g);
    assert.equal(g.phase, 'paused');
    const snapshot = JSON.stringify({ p: g.player, t: g.time, m: g.moves });
    nudge(g, 0);
    nudge(g, 1);
    run(g, 3, only(1));
    run(g, 3, only(0));
    assert.equal(JSON.stringify({ p: g.player, t: g.time, m: g.moves }), snapshot);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    run(g, 0.2);
    assert.ok(g.time > 0.6);
  });

  it('Repetir zera a partida com o mesmo labirinto; o próximo nível soma linhas até o teto', () => {
    const g = match(9);
    walk(g, g.key);
    const maze = [...g.open];
    startMatch(g, 9);
    assert.deepEqual([g.phase, g.time, g.moves, g.hasKey], ['countdown', 0, 0, false]);
    assert.deepEqual([...g.open], maze);
    assert.equal(nextRows(RULES.rows.start), RULES.rows.start + RULES.rows.step);
    let rows: number = RULES.rows.start;
    for (let i = 0; i < 20; i++) {
      rows = nextRows(rows);
    }
    assert.equal(rows, RULES.rows.max);
    const cols = g.cols;
    startMatch(g, 9, 11);
    assert.deepEqual([g.rows, g.open.length], [11, g.cols * 11]);
    assert.ok(g.cols > cols, 'mais linhas, células menores, mais colunas');
  });

  it('com limite de tempo ligado, estourar o tempo encerra a partida', () => {
    const rules = RULES as { timeLimit: number };
    const before = rules.timeLimit;
    rules.timeLimit = 2;
    try {
      const g = match(4);
      const events = run(g, 3);
      assert.ok(events.includes('over'));
      assert.equal(g.phase, 'over');
      assert.equal(g.time, 2);
    } finally {
      rules.timeLimit = before;
    }
  });
});

describe('Labirinto Cronometrado nas telas do portal', () => {
  it('em toda tela deitada (com e sem os botões de toque), o labirinto os contorna e o caminho até a chave e a saída funciona', async () => {
    const { LANDSCAPE_SCREENS } = await import('../shared/screens');
    for (const s of LANDSCAPE_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      // a cruz direcional do tamanho máximo e a área reduzida como no celular deitado (o pior caso)
      const buttons = touchCorners(s.width, s.height, 390 / 640).map((b) => ({ ...b, x: b.x - l.arena.x }));
      for (const avoid of [[], buttons]) {
        for (const [seed, rows] of [
          [1, 9],
          [77, 15],
          [2024, 25],
        ]) {
          const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox, RULES.rows.start, avoid);
          startMatch(g, seed, rows);
          run(g, RULES.countdown + 0.1);
          g.events = [];
          const where = `${s.name}${avoid.length ? ' com botões' : ''}, ${rows} linhas`;
          assert.ok(g.cells > g.cols * g.rows * 0.5, `${where}: só ${g.cells} de ${g.cols * g.rows} células`);
          for (let y = 0; y < g.rows; y++) {
            for (let x = 0; x < g.cols; x++) {
              if (g.allowed[idx(g, x, y)]) {
                assert.ok(
                  !avoid.some((b) => overlaps(cellBox(g, x, y), b)),
                  `${where}: célula (${x}, ${y}) sob um botão`,
                );
              }
            }
          }
          // a entrada continua do lado oposto ao dela, embaixo (ou logo acima da cruz direcional), e a porta em cima, do lado dela
          assert.equal(g.entry.x, 0, `${where}: entrada em ${JSON.stringify(g.entry)}`);
          const aboveButtons = Array.from(
            { length: g.rows - 1 - g.entry.y },
            (_, k) => g.entry.y + 1 + k,
          ).every((y) => !g.allowed[idx(g, 0, y)]);
          assert.ok(
            g.entry.y >= g.rows / 2 || aboveButtons,
            `${where}: entrada em ${JSON.stringify(g.entry)}`,
          );
          assert.deepEqual(g.exit, { x: g.cols - 1, y: 0 }, where);
          const events = [...walk(g, g.key), ...walk(g, g.exit)];
          assert.equal(g.phase, 'won', `${where}: não terminou`);
          assert.deepEqual(
            events.filter((e) => e === 'key' || e === 'win'),
            ['key', 'win'],
          );
          assert.equal(g.moves, g.shortest);
        }
      }
    }
  });
});

describe('Labirinto Cronometrado pela idade', () => {
  it('aos 4 anos o marcador anda mais devagar com a tecla segurada; sem idade, como sempre', () => {
    assert.equal(stepTimeFor(), RULES.stepTime);
    assert.equal(slideTimeFor(), RULES.slideTime);
    assert.equal(timeLimitFor(), RULES.timeLimit);
    const four = ageTuning(4);
    assert.ok(stepTimeFor(four) >= RULES.stepTime * 1.5);
    assert.ok(slideTimeFor(four) < stepTimeFor(four), 'o deslize termina antes do próximo passo');
    assert.ok(stepTimeFor(ageTuning(6)) > RULES.stepTime && stepTimeFor(ageTuning(6)) < stepTimeFor(four));
    assert.equal(stepTimeFor(ageTuning(9)), RULES.stepTime);
    // segurando a mesma tecla pelo mesmo tempo num corredor, quem tem 4 anos dá menos passos
    const l = arenaLayout(RIGHT.width, RIGHT.height, RIGHT.her);
    let compared = false;
    for (let seed = 1; seed <= 40 && !compared; seed++) {
      const [adult, kid] = [undefined, four].map((tuning) => {
        const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox, RULES.rows.start, [], tuning);
        startMatch(g, seed);
        run(g, RULES.countdown + 0.1);
        return g;
      });
      assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
      const p = adult.player;
      const d = ([0, 1, 2, 3] as Dir[]).find(
        (d) =>
          canMove(adult, p.x, p.y, d) &&
          canMove(adult, p.x + DX[d], p.y + DY[d], d) &&
          canMove(adult, p.x + 2 * DX[d], p.y + 2 * DY[d], d),
      );
      if (d === undefined) {
        continue;
      }
      for (const g of [adult, kid]) {
        nudge(g, d);
        run(g, RULES.stepTime * 2 + 0.03, only(d));
      }
      assert.equal(adult.moves, 3);
      assert.ok(kid.moves < adult.moves, `${kid.moves} passos aos 4 anos`);
      compared = true;
    }
    assert.ok(compared, 'nenhum corredor reto de 3 células na entrada');
  });
});
