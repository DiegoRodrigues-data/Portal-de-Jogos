// Testes do motor do Constroem Juntos. Rodar com `pnpm exec vitest run src/constroem-juntos`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, touchZones } from '../shared/screens';
import {
  buildLayout,
  buildLevel,
  BuildLayout,
  createGame,
  dims,
  distinctRotations,
  drag,
  fittingSlot,
  Game,
  grab,
  LEVELS,
  Mode,
  nudge,
  pieceBox,
  pieceCells,
  release,
  rotate,
  rotateCells,
  RULES,
  setHome,
  SHAPES,
  shapeKey,
  startMatch,
  step,
  toCells,
  togglePause,
  turnAt,
  turnsNeeded,
} from './engine';

const DT = 1 / 30;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function started(seed = 1, mode: Mode = 'solo', age?: number) {
  const g = createGame(ageTuning(age));
  setHome(g, -3, 1);
  const rng = mulberry32(seed);
  startMatch(g, mode, rng);
  g.events.length = 0;
  return { g, rng };
}

/** Gira a peça atual até ficar como a vaga dela (pelo lado mais curto). */
function turnToSlot(g: Game) {
  const p = g.piece!;
  const s = g.slots[p.slot];
  const n = turnsNeeded(p.type, p.rot, pieceCells(s.type, s.rot));
  if (n === 3) {
    rotate(g, -1);
  } else {
    for (let i = 0; i < n; i++) {
      rotate(g, 1);
    }
  }
}

/** Centro da vaga da peça atual, em células. */
function slotCenter(g: Game, slot = g.piece!.slot) {
  const s = g.slots[slot];
  const { w, h } = dims(pieceCells(s.type, s.rot));
  return { x: s.x + w / 2, y: s.y + h / 2 };
}

/** Arrasta a peça do centro dela até (x, y) e solta. */
function dragTo(g: Game, x: number, y: number, rng?: () => number) {
  const p = g.piece!;
  assert.ok(grab(g, p.x, p.y), 'pegou a peça');
  drag(g, (p.x + x) / 2, (p.y + y) / 2);
  drag(g, x, y);
  release(g, rng);
}

/**
 * Piloto com o ritmo de uma criança: pensa `think` s quando a peça aparece, gira (`turn` s
 * cada giro), arrasta em `move` s e, com chance `miss`, solta uma célula ao lado (erra e a
 * peça volta ao cesto). Só anda o relógio do motor.
 */
type Kid = { think: number; turn: number; move: number; miss: number };
function play(kid: Kid, seed: number, o: { mode?: Mode; age?: number; layout?: BuildLayout } = {}) {
  const g = createGame(ageTuning(o.age));
  const rng = mulberry32(seed);
  const me = mulberry32(seed + 77);
  setHome(g, o.layout?.home.x ?? -3, o.layout?.home.y ?? 1);
  startMatch(g, o.mode ?? 'solo', rng);
  let wait = 0;
  let todo: 'think' | 'turn' | 'move' = 'think';
  let piece: unknown = null;
  for (let i = 0; i < 30 * 60 * 30 && g.phase === 'playing'; i++) {
    step(g, DT, rng);
    g.events.length = 0;
    if (g.stage !== 'build' || !g.piece) {
      continue;
    }
    if (
      g.piece !== piece ||
      (todo === 'move' && g.piece.x === g.home.x && g.piece.y === g.home.y && wait < 0)
    ) {
      if (g.piece !== piece) {
        piece = g.piece;
        todo = 'think';
        wait = kid.think;
      }
    }
    wait -= DT;
    if (wait > 0) {
      continue;
    }
    const p = g.piece;
    const s = g.slots[p.slot];
    if (todo === 'think') {
      todo = 'turn';
      wait = kid.turn;
    } else if (todo === 'turn') {
      if (shapeKey(pieceCells(p.type, p.rot)) !== shapeKey(pieceCells(s.type, s.rot))) {
        rotate(g, 1);
        wait = kid.turn;
      } else {
        todo = 'move';
        wait = kid.move;
      }
    } else {
      const c = slotCenter(g);
      const off = me() < kid.miss ? 1.2 : 0;
      dragTo(g, c.x + off, c.y, rng);
      // errou: a peça voltou ao cesto; pensa de novo, mais rápido
      todo = 'think';
      wait = kid.think / 2;
    }
  }
  return g;
}

const QUICK: Kid = { think: 1.2, turn: 0.35, move: 0.9, miss: 0.08 };
const LITTLE: Kid = { think: 4, turn: 0.9, move: 2.5, miss: 0.35 };

describe('Constroem Juntos: as peças', () => {
  it('girar quatro vezes volta ao começo, e o formato fica encostado no canto', () => {
    for (const type of Object.keys(SHAPES) as (keyof typeof SHAPES)[]) {
      const base = pieceCells(type, 0);
      assert.equal(shapeKey(rotateCells(base, 4)), shapeKey(base));
      for (let r = 0; r < 4; r++) {
        const c = pieceCells(type, r);
        assert.equal(Math.min(...c.map((v) => v[0])), 0);
        assert.equal(Math.min(...c.map((v) => v[1])), 0);
        assert.equal(c.length, SHAPES[type].length);
      }
    }
    // no sentido do relógio na tela: a barra deitada fica em pé
    assert.deepEqual(dims(pieceCells('I', 1)), { w: 1, h: 4 });
    assert.deepEqual(distinctRotations('O'), [0]);
    assert.equal(distinctRotations('I').length, 2);
    assert.equal(distinctRotations('S').length, 2);
    assert.equal(distinctRotations('T').length, 4);
    assert.equal(turnsNeeded('T', 1, pieceCells('T', 0)), 3);
    assert.equal(turnsNeeded('T', 0, pieceCells('L', 0)), -1);
  });
});

describe('Constroem Juntos: as casas têm solução garantida', () => {
  it('em 3000 sorteios, cada casa usa as peças dela, sem sobrepor, sem vão embaixo, encostadas, dentro do quadro', () => {
    for (let seed = 1; seed <= 600; seed++) {
      const rng = mulberry32(seed);
      LEVELS.forEach((def, li) => {
        const slots = buildLevel(def, rng);
        assert.equal(slots.length, def.pieces.length, `semente ${seed}, casa ${li + 1}`);
        const filled = new Set<string>();
        for (const [i, s] of slots.entries()) {
          assert.equal(s.type, def.pieces[i]);
          const shape = pieceCells(s.type, s.rot);
          assert.equal(shapeKey(s.cells.map(([x, y]) => [x - s.x, y - s.y])), shapeKey(shape));
          for (const [x, y] of s.cells) {
            assert.ok(x >= 0 && x < def.cols && y >= 0 && y < def.rows, `fora: ${x},${y}`);
            assert.ok(!filled.has(`${x},${y}`), 'peças sobrepostas');
            filled.add(`${x},${y}`);
          }
        }
        // cada coluna é uma pilha desde o chão (sem vão) e tudo está ligado
        for (const key of filled) {
          const [x, y] = key.split(',').map(Number);
          assert.ok(y === def.rows - 1 || filled.has(`${x},${y + 1}`), `vão embaixo de ${key}`);
        }
        const seen = new Set<string>([filled.values().next().value!]);
        const stack = [...seen];
        while (stack.length > 0) {
          const [x, y] = stack.pop()!.split(',').map(Number);
          for (const n of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) {
            if (filled.has(n) && !seen.has(n)) {
              seen.add(n);
              stack.push(n);
            }
          }
        }
        assert.equal(seen.size, filled.size, `semente ${seed}, casa ${li + 1}: peças soltas`);
      });
    }
  });

  it('o piloto que põe cada peça na vaga dela ergue as cinco casas, em qualquer sorteio', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { g, rng } = started(seed);
      for (let n = 0; n < 100 && g.phase === 'playing'; n++) {
        if (g.stage === 'done') {
          step(g, RULES.doneTime + 0.01, rng);
          continue;
        }
        turnToSlot(g);
        const c = slotCenter(g);
        dragTo(g, c.x, c.y, rng);
      }
      assert.equal(g.phase, 'won', `semente ${seed}`);
      assert.equal(
        g.placed,
        LEVELS.reduce((a, l) => a + l.pieces.length, 0),
      );
      assert.equal(g.misses, 0);
      assert.ok(g.events.some((e) => e.kind === 'won'));
    }
  });
});

describe('Constroem Juntos: encaixar', () => {
  it('a peça aparece no cesto virada diferente da vaga (quando o formato gira)', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { g } = started(seed);
      const p = g.piece!;
      const s = g.slots[p.slot];
      assert.equal(p.x, g.home.x);
      assert.equal(p.y, g.home.y);
      if (distinctRotations(p.type).length > 1) {
        assert.notEqual(shapeKey(pieceCells(p.type, p.rot)), shapeKey(pieceCells(s.type, s.rot)));
      }
    }
  });

  it('na vaga e no giro certo, encaixa: conta, e vem a próxima peça', () => {
    const { g, rng } = started(2);
    turnToSlot(g);
    const c = slotCenter(g);
    dragTo(g, c.x + 0.3, c.y - 0.2, rng);
    assert.equal(g.placed, 1);
    assert.equal(g.slots.filter((s) => s.filled).length, 1);
    assert.ok(g.events.some((e) => e.kind === 'fit'));
    assert.equal(g.next, 1);
    assert.ok(g.piece && g.piece.x === g.home.x);
  });

  it('no giro errado, ou longe da vaga, não encaixa: volta ao cesto, conta o erro e mostra a dica', () => {
    const { g, rng } = started(3);
    const c = slotCenter(g);
    if (distinctRotations(g.piece!.type).length > 1) {
      dragTo(g, c.x, c.y, rng);
      assert.equal(g.misses, 1);
      assert.equal(g.piece!.x, g.home.x);
      assert.ok(g.hint);
      assert.ok(g.events.some((e) => e.kind === 'miss'));
    }
    turnToSlot(g);
    g.hint = false;
    dragTo(g, c.x + RULES.snap + 0.2, c.y, rng);
    assert.equal(g.placed, 0);
    assert.ok(g.hint);
  });

  it('soltar fora da obra devolve a peça ao cesto sem contar erro', () => {
    const { g, rng } = started(4);
    dragTo(g, -2, -2, rng);
    assert.equal(g.misses, 0);
    assert.equal(g.piece!.x, g.home.x);
    assert.ok(g.events.some((e) => e.kind === 'back'));
  });

  it('vale encaixar numa vaga igual à dela; a outra peça passa a ir para a vaga que sobrou', () => {
    // procura uma casa com duas vagas do mesmo formato (os dois L3 da casa 2)
    for (let seed = 1; seed <= 200; seed++) {
      const { g, rng } = started(seed);
      // monta a casa 1
      while (g.level === 1 && g.phase === 'playing') {
        if (g.stage === 'done') {
          step(g, RULES.doneTime + 0.01, rng);
          continue;
        }
        turnToSlot(g);
        const c = slotCenter(g);
        dragTo(g, c.x, c.y, rng);
      }
      // a casa 2 tem I3, L3, L3
      while (g.piece && g.piece.type !== 'L3') {
        turnToSlot(g);
        const c = slotCenter(g);
        dragTo(g, c.x, c.y, rng);
      }
      const mine = g.piece!.slot;
      const twin = g.slots.findIndex(
        (s, i) => i !== mine && !s.filled && s.type === 'L3' && s.rot === g.slots[mine].rot,
      );
      if (twin < 0) {
        continue;
      }
      turnToSlot(g);
      const c = slotCenter(g, twin);
      dragTo(g, c.x, c.y, rng);
      assert.ok(g.slots[twin].filled, 'encaixou na vaga igual');
      assert.equal(g.piece!.slot, mine, 'a próxima vai para a vaga que sobrou');
      turnToSlot(g);
      const d = slotCenter(g);
      dragTo(g, d.x, d.y, rng);
      assert.equal(g.stage, 'done');
      return;
    }
    assert.fail('nenhuma casa com duas vagas iguais no mesmo giro');
  });

  it('gira enquanto está presa ao dedo (um arrasta, o outro gira), em volta do centro', () => {
    const { g } = started(5);
    const p = g.piece!;
    assert.ok(grab(g, p.x, p.y));
    drag(g, 1.5, 1.5);
    const before = { x: p.x, y: p.y, rot: p.rot };
    rotate(g, 1);
    assert.equal(p.rot, (before.rot + 1) % 4);
    assert.equal(p.x, before.x);
    assert.equal(p.y, before.y);
    assert.equal(g.rotations, 1);
    rotate(g, -1);
    assert.equal(p.rot, before.rot);
    assert.ok(p.held);
  });

  it('só pega a peça encostando nela (com uma folga); um segundo dedo não a rouba', () => {
    const { g } = started(6);
    const b = pieceBox(g)!;
    assert.ok(!grab(g, b.x - RULES.grabPad - 0.3, b.y));
    assert.ok(grab(g, b.x - RULES.grabPad + 0.05, b.y + b.h / 2));
    assert.ok(!grab(g, b.x + 0.5, b.y + 0.5));
  });

  it('pelo teclado: do cesto vai para o alto da obra, anda de célula em célula dentro dela e encaixa com o espaço', () => {
    const { g, rng } = started(7);
    nudge(g, 1, 0);
    let b = pieceBox(g)!;
    assert.equal(b.y, 0);
    assert.ok(Number.isInteger(b.x));
    for (let i = 0; i < 20; i++) {
      nudge(g, 1, 0);
      nudge(g, 0, 1);
    }
    b = pieceBox(g)!;
    assert.equal(b.x + b.w, g.cols);
    assert.equal(b.y + b.h, g.rows);
    rotate(g, 1);
    b = pieceBox(g)!;
    assert.ok(Number.isInteger(b.x) && Number.isInteger(b.y), 'continua alinhada depois de girar');
    assert.ok(b.x + b.w <= g.cols && b.y + b.h <= g.rows);
    // vai até a vaga certa e encaixa
    turnToSlot(g);
    const s = g.slots[g.piece!.slot];
    for (let i = 0; i < 10; i++) {
      const box = pieceBox(g)!;
      nudge(g, Math.sign(s.x - box.x), Math.sign(s.y - box.y));
    }
    release(g, rng);
    assert.equal(g.placed, 1);
  });

  it('casa pronta: festa e depois a próxima; a última vence com o tempo montando', () => {
    const { g, rng } = started(8);
    let builds = 0;
    for (let n = 0; n < 100 && g.phase === 'playing'; n++) {
      if (g.stage === 'done') {
        const t = g.time;
        step(g, 1, rng);
        assert.equal(g.time, t, 'o relógio não anda na festa');
        step(g, RULES.doneTime, rng);
        continue;
      }
      step(g, 2, rng);
      turnToSlot(g);
      const c = slotCenter(g);
      dragTo(g, c.x, c.y, rng);
      builds += g.events.filter((e) => e.kind === 'built').length;
      g.events.length = 0;
    }
    assert.equal(builds, LEVELS.length);
    assert.equal(g.phase, 'won');
    assert.equal(g.level, LEVELS.length);
    assert.ok(Math.abs(g.time - 2 * g.placed) < 1e-6, `tempo ${g.time}`);
  });

  it('pausado não anda o relógio e a peça solta do dedo; recomeçar zera e troca de modo', () => {
    const { g, rng } = started(9);
    grab(g, g.piece!.x, g.piece!.y);
    togglePause(g);
    assert.ok(!g.piece!.held);
    step(g, 5, rng);
    assert.equal(g.time, 0);
    rotate(g, 1);
    assert.equal(g.rotations, 0);
    togglePause(g);
    step(g, 1, rng);
    assert.equal(g.time, 1);
    startMatch(g, 'duo', rng);
    assert.equal(g.mode, 'duo');
    assert.equal(g.time, 0);
    assert.equal(g.level, 1);
    assert.equal(g.placed, 0);
    assert.deepEqual(g.home, { x: -3, y: 1 }, 'o cesto continua no lugar');
  });
});

describe('Constroem Juntos: jogabilidade', () => {
  const median = (kid: Kid, age?: number) =>
    Array.from({ length: 21 }, (_, i) => play(kid, i + 1, { age }).time).sort((a, b) => a - b)[10];

  it('uma criança rápida termina em pouco mais de um minuto; uma de 4 anos termina, mais devagar', () => {
    const quick = play(QUICK, 1);
    assert.equal(quick.phase, 'won');
    const little = play(LITTLE, 1, { age: 4 });
    assert.equal(little.phase, 'won');
    assert.ok(little.misses > 0);
    assert.ok(little.time > quick.time * 2);
    // o "bom" da ficha (prior), em segundos montando
    console.log(
      `prior medido: 4 anos ${median(LITTLE, 4).toFixed(0)} s · 10 anos ${median(QUICK).toFixed(0)} s`,
    );
    assert.ok(median(QUICK) < 90);
    assert.ok(median(LITTLE, 4) < 300);
  });
});

describe('Constroem Juntos nas telas do portal', () => {
  const PX: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
  };
  const circle = (c: { x: number; y: number; r: number }): Box => ({
    x: c.x - c.r,
    y: c.y - c.r,
    width: 2 * c.r,
    height: 2 * c.r,
  });

  it('em toda tela deitada: cesto e obra à esquerda dele, botões de girar acima dele, nada sob a barra', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const scale = hostLayout(...PX[s.name]).scale;
      const bar = touchZones(s.width, s.height, scale, { left: 0, right: 0 }).bar;
      for (const def of LEVELS) {
        const l = buildLayout(s.width, s.height, s.her, bar, def.cols, def.rows);
        const boxes = { tray: l.tray, board: l.board, left: circle(l.turnLeft), right: circle(l.turnRight) };
        for (const [name, b] of Object.entries(boxes)) {
          assert.ok(
            b.x >= 0 && b.y >= 0 && b.x + b.width <= s.width && b.y + b.height <= s.height,
            `${s.name}: ${name} fora`,
          );
          assert.ok(!overlaps(b, bar), `${s.name}: ${name} sob a barra`);
          assert.ok(!overlaps(b, s.her) || name === 'none', `${s.name}: ${name} atrás dele`);
        }
        assert.ok(!overlaps(l.tray, l.board), `${s.name}: cesto em cima da obra`);
        assert.ok(!overlaps(boxes.left, boxes.right), `${s.name}: botões colados`);
        // tamanhos na tela (px): botões de pelo menos 52 px e células de pelo menos 40
        assert.ok(2 * l.turnLeft.r * scale >= 52, `${s.name}: botão pequeno`);
        assert.ok(l.cell * scale >= 40, `${s.name}: célula pequena (${(l.cell * scale).toFixed(0)} px)`);
        // a maior peça (4 células) cabe no cesto em qualquer giro
        assert.ok(l.tray.width >= 4 * l.cell && l.tray.height >= 4 * l.cell);
        // os botões de girar respondem ao toque e o resto não
        assert.equal(turnAt(l, l.turnLeft.x, l.turnLeft.y), -1);
        assert.equal(turnAt(l, l.turnRight.x, l.turnRight.y), 1);
        assert.equal(turnAt(l, l.board.x, l.board.y), 0);
      }
    }
  });

  it('em toda tela, dois dedos (um arrasta do cesto, o outro gira nos botões) erguem as casas', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const scale = hostLayout(...PX[s.name]).scale;
      const bar = touchZones(s.width, s.height, scale, { left: 0, right: 0 }).bar;
      const g = createGame();
      const rng = mulberry32(11);
      let l = buildLayout(s.width, s.height, s.her, bar, LEVELS[0].cols, LEVELS[0].rows);
      setHome(g, l.home.x, l.home.y);
      startMatch(g, 'duo', rng);
      for (let n = 0; n < 200 && g.phase === 'playing'; n++) {
        if (g.stage === 'done') {
          step(g, RULES.doneTime + 0.01, rng);
          l = buildLayout(s.width, s.height, s.her, bar, g.cols, g.rows);
          setHome(g, l.home.x, l.home.y);
          continue;
        }
        // jogador 1 encosta na peça, no cesto (em px da tela do jogo)
        const p = g.piece!;
        const px = l.board.x + p.x * l.cell;
        const py = l.board.y + p.y * l.cell;
        assert.ok(px > l.tray.x && px < l.tray.x + l.tray.width, `${s.name}: peça fora do cesto`);
        const at = toCells(l, px, py);
        assert.ok(grab(g, at.x, at.y), s.name);
        // no meio do caminho, o jogador 2 gira com os botões
        const sl = g.slots[p.slot];
        const c = slotCenter(g);
        drag(g, (at.x + c.x) / 2, (at.y + c.y) / 2);
        const turns = turnsNeeded(p.type, p.rot, pieceCells(sl.type, sl.rot));
        for (let i = 0; i < turns; i++) {
          rotate(g, turnAt(l, l.turnRight.x, l.turnRight.y) as 1);
        }
        const target = { x: l.board.x + c.x * l.cell, y: l.board.y + c.y * l.cell };
        const to = toCells(l, target.x, target.y);
        drag(g, to.x, to.y);
        release(g, rng);
      }
      assert.equal(g.phase, 'won', s.name);
      assert.equal(g.misses, 0, s.name);
    }
  });
});

describe('Constroem Juntos pela idade', () => {
  it('aos 4 anos a dica da vaga já vem ligada e a peça encaixa mais longe da vaga; sem idade (ou 7+), como sempre', () => {
    const kid = started(12, 'solo', 4).g;
    const adult = started(12, 'solo').g;
    const nine = started(12, 'solo', 9).g;
    assert.ok(kid.hint);
    assert.ok(!adult.hint);
    assert.ok(!nine.hint);
    assert.deepEqual(kid.tuning, ageTuning(4), 'a partida guarda o ajuste');
    // a mesma soltura, 0,6 célula ao lado da vaga: encaixa aos 4, não sem idade
    for (const g of [kid, adult]) {
      turnToSlot(g);
      const c = slotCenter(g);
      const p = g.piece!;
      grab(g, p.x, p.y);
      drag(g, c.x + 0.6, c.y);
      assert.equal(fittingSlot(g) >= 0, g === kid);
      release(g);
    }
    assert.equal(kid.placed, 1);
    assert.equal(adult.placed, 0);
    // e a folga para pegar a peça com o dedo é maior
    const k2 = started(13, 'solo', 4).g;
    const b = pieceBox(k2)!;
    assert.ok(grab(k2, b.x - RULES.grabPad - 0.05, b.y + b.h / 2));
  });
});
