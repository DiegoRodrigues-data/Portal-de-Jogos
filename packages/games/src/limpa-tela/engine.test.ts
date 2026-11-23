// Testes do motor do Limpa-Tela. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import { ageTuning } from '../shared/age';
import {
  addBubble,
  Bubble,
  bubbleAt,
  chainFrom,
  chainValue,
  createGame,
  extraSlack,
  Game,
  Input,
  levelGoal,
  pop,
  resizeGame,
  RULES,
  setCursor,
  STAR,
  startMatch,
  step,
  targetCount,
  togglePause,
} from './engine';

const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
const DT = 1 / 60;
const IDLE: Input = { up: false, down: false, left: false, right: false };
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const inBox = (b: { x: number; y: number }, box: Box) =>
  b.x > box.x && b.x < box.x + box.width && b.y > box.y && b.y < box.y + box.height;

function newGame(screen = SCREENS[0]): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
  startMatch(g);
  g.events.length = 0;
  return g;
}

/** Uma partida sem nada nascendo sozinho, para montar a cena à mão. */
function emptyGame(screen = SCREENS[0]): Game {
  const g = newGame(screen);
  g.spawnIn = 1e9;
  g.starIn = 1e9;
  return g;
}

const run = (g: Game, seconds: number, rng = mulberry32(5), input = IDLE) => {
  for (let t = 0; t < seconds; t += DT) {
    step(g, input, DT, rng);
  }
};
/** Tempo folgado para uma cascata de `links` elos terminar. */
const settle = (links: number) => (links + 2) * (RULES.chainDelay + DT);

function popAt(g: Game, b: Bubble) {
  setCursor(g, b.x, b.y);
  assert.ok(pop(g), 'o estouro devia pegar a bolha');
}

/** Piloto que joga pela API do motor, com as teclas e um tempo de reação. */
type Aim = (g: Game, rng: () => number) => Bubble | null;

function play(screen: (typeof SCREENS)[number], seed: number, aim: Aim) {
  const g = newGame(screen);
  const rng = mulberry32(seed);
  const pilotRng = mulberry32(seed + 1000);
  const reaction = 0.25;
  let think = reaction;
  let target: Bubble | null = null;
  let combos = 0;
  const seen = new Set<string>();
  while (g.phase === 'playing') {
    think -= DT;
    if (think <= 0) {
      if (!target || !g.bubbles.includes(target) || target.chain) {
        target = aim(g, pilotRng);
      }
      if (target && Math.hypot(target.x - g.cx, target.y - g.cy) <= target.r) {
        if (pop(g)) {
          target = null;
          think = reaction;
        }
      }
    }
    const input: Input = { ...IDLE };
    if (target) {
      const margin = (RULES.cursorSpeed * DT) / 2 + 1;
      input.left = target.x < g.cx - margin;
      input.right = target.x > g.cx + margin;
      input.up = target.y < g.cy - margin;
      input.down = target.y > g.cy + margin;
    }
    step(g, input, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
      if (e.kind === 'combo') {
        combos += 1;
      }
    }
    g.events.length = 0;
  }
  return { score: g.score, bestChain: g.bestChain, level: g.level, popped: g.popped, combos, seen };
}

/** Mira a maior cadeia disponível (empate: a mais perto). */
const biggest: Aim = (g) => {
  let best: Bubble | null = null;
  let size = 0;
  let near = Infinity;
  for (const b of g.bubbles) {
    if (b.chain) {
      continue;
    }
    const n = chainFrom(g, b).length;
    const d = Math.hypot(b.x - g.cx, b.y - g.cy);
    if (n > size || (n === size && d < near)) {
      best = b;
      size = n;
      near = d;
    }
  }
  return best;
};

/** Estoura ao acaso, sem olhar a cor nem a estrela. */
const atRandom: Aim = (g, rng) => {
  const free = g.bubbles.filter((b) => !b.chain);
  return free.length > 0 ? free[Math.floor(rng() * free.length)] : null;
};

describe('Limpa-Tela', () => {
  it('estourar pega as da mesma cor em cascata, além do raio da primeira', () => {
    const g = emptyGame();
    const y = 500;
    const a = addBubble(g, 300, y, 0);
    // cada uma alcança só a vizinha
    addBubble(g, 300 + RULES.chainRadius - 1, y, 0);
    addBubble(g, 300 + 2 * (RULES.chainRadius - 1), y, 0);
    addBubble(g, 300 + 3 * (RULES.chainRadius - 1), y, 0);
    popAt(g, a);
    run(g, settle(3));
    assert.equal(g.bubbles.length, 0);
    assert.equal(g.popped, 4);
    assert.equal(g.score, chainValue(4));
    assert.equal(g.bestChain, 4);
  });

  it('a cascata tem um atraso visual a cada elo', () => {
    const g = emptyGame();
    const a = addBubble(g, 300, 500, 0);
    const b = addBubble(g, 300 + RULES.chainRadius / 2, 500, 0);
    popAt(g, a);
    step(g, IDLE, DT);
    assert.ok(!g.bubbles.includes(a), 'a primeira estoura na hora');
    assert.ok(g.bubbles.includes(b), 'a vizinha espera');
    assert.ok(b.chain, 'a vizinha já está na cadeia');
    run(g, RULES.chainDelay + 2 * DT);
    assert.ok(!g.bubbles.includes(b));
  });

  it('o raio é respeitado: fora dele a bolha da mesma cor fica', () => {
    const g = emptyGame();
    const a = addBubble(g, 600, 500, 1);
    const dentro = addBubble(g, 600 + RULES.chainRadius - 1, 500, 1);
    const fora = addBubble(g, 600 - RULES.chainRadius - 1, 500, 1);
    popAt(g, a);
    run(g, settle(1));
    assert.ok(!g.bubbles.includes(dentro));
    assert.ok(g.bubbles.includes(fora));
    assert.equal(fora.chain, null);
  });

  it('não estoura cor errada, mesmo colada', () => {
    const g = emptyGame();
    const a = addBubble(g, 600, 500, 0);
    const outras = Array.from({ length: RULES.colors - 1 }, (_, i) =>
      addBubble(g, 600 + 60 * (i + 1), 500, i + 1),
    );
    const estrela = addBubble(g, 600, 560, STAR);
    popAt(g, a);
    run(g, settle(2));
    for (const o of outras) {
      assert.ok(g.bubbles.includes(o));
    }
    assert.ok(g.bubbles.includes(estrela), 'cadeia de cor não dispara a estrela');
    assert.equal(g.popped, 1);
  });

  it('cadeia longa multiplica: vale mais que as mesmas bolhas sozinhas', () => {
    assert.equal(chainValue(1), RULES.bubblePoints);
    assert.ok(chainValue(RULES.comboAt) >= 2 * RULES.comboAt * RULES.bubblePoints);
    for (let n = 2; n < 12; n++) {
      assert.ok(
        chainValue(n) - chainValue(n - 1) > chainValue(n - 1) - chainValue(n - 2),
        'cada elo vale mais que o anterior',
      );
    }
  });

  it('cadeia pequena é "chain" e cadeia grande é "combo", uma vez cada', () => {
    const g = emptyGame();
    const pequena = addBubble(g, 300, 500, 0);
    addBubble(g, 300 + 80, 500, 0);
    popAt(g, pequena);
    run(g, settle(1));
    assert.deepEqual(
      g.events.filter((e) => e.kind === 'chain' || e.kind === 'combo').map((e) => e.kind),
      ['chain'],
    );
    assert.equal(g.events.filter((e) => e.kind === 'pop').length, 2);
    g.events.length = 0;

    g.cooldown = 0;
    const grande = addBubble(g, 300, 800, 2);
    for (let i = 1; i < RULES.comboAt; i++) {
      addBubble(g, 300 + 80 * i, 800, 2);
    }
    popAt(g, grande);
    run(g, settle(RULES.comboAt));
    assert.deepEqual(
      g.events.filter((e) => e.kind === 'chain' || e.kind === 'combo').map((e) => e.kind),
      ['combo'],
    );
  });

  it('estourar no vazio não pune, só dá o intervalo', () => {
    const g = emptyGame();
    const b = addBubble(g, 900, 500, 0);
    setCursor(g, 300, 300);
    assert.equal(pop(g), false);
    assert.equal(g.score, 0);
    assert.equal(g.timeLeft, RULES.duration);
    assert.ok(g.events.some((e) => e.kind === 'whiff'));
    setCursor(g, b.x, b.y);
    assert.equal(pop(g), false, 'dentro do intervalo não estoura');
    assert.equal(b.chain, null);
    run(g, RULES.whiffCooldown + DT);
    assert.equal(pop(g), true);
  });

  it('a mira tem folga e pega a bolha mais próxima', () => {
    const g = emptyGame();
    const a = addBubble(g, 500, 500, 0);
    const b = addBubble(g, 500 + a.r + 10, 500, 1);
    assert.equal(bubbleAt(g, 500 + 2, 500), a);
    assert.equal(bubbleAt(g, 500 + a.r + 8, 500), b);
    assert.equal(bubbleAt(g, 500 - a.r - RULES.aimSlack + 1, 500), a);
    assert.equal(bubbleAt(g, 500 - a.r - RULES.aimSlack - 1, 500), null);
  });

  it('a estrela estoura tudo no raio dela, de qualquer cor; fora dele, não', () => {
    const g = emptyGame();
    const estrela = addBubble(g, 700, 500, STAR);
    // longe umas das outras, para a cadeia de cor não confundir o teste
    const dentro = Array.from({ length: RULES.colors }, (_, i) =>
      addBubble(
        g,
        700 + (RULES.starRadius - 10) * Math.cos((i * 2 * Math.PI) / RULES.colors),
        500 + (RULES.starRadius - 10) * Math.sin((i * 2 * Math.PI) / RULES.colors),
        i,
      ),
    );
    // fora do raio dela e ao alcance da cor 0 que ela pega: quem a estrela pega não espalha a cor
    const fora = addBubble(g, dentro[0].x + 20, dentro[0].y, 0);
    assert.ok(Math.hypot(fora.x - estrela.x, fora.y - estrela.y) > RULES.starRadius);
    assert.deepEqual(new Set(chainFrom(g, estrela)), new Set([estrela, ...dentro]));
    popAt(g, estrela);
    run(g, settle(2));
    for (const b of dentro) {
      assert.ok(!g.bubbles.includes(b), `cor ${b.color}`);
    }
    assert.ok(g.bubbles.includes(fora));
    assert.equal(g.popped, RULES.colors + 1);
  });

  it(`entra uma estrela a cada starEvery s`, () => {
    const g = newGame();
    const rng = mulberry32(9);
    const at: number[] = [];
    while (g.phase === 'playing') {
      step(g, IDLE, DT, rng);
      if (g.events.some((e) => e.kind === 'star')) {
        at.push(g.time);
      }
      g.events.length = 0;
    }
    assert.equal(at.length, Math.ceil(RULES.duration / RULES.starEvery) - 1);
    at.forEach((t, i) => assert.ok(Math.abs(t - RULES.starEvery * (i + 1)) < 0.1, `estrela ${i} em ${t}`));
  });

  it('o tempo encerra a partida, e depois nada mais pontua', () => {
    const g = newGame();
    const rng = mulberry32(3);
    run(g, RULES.duration - 1, rng);
    assert.equal(g.phase, 'playing');
    run(g, 1.5, rng);
    assert.equal(g.phase, 'over');
    assert.equal(g.timeLeft, 0);
    assert.equal(g.events.filter((e) => e.kind === 'timeUp').length, 1);
    const score = g.score;
    assert.equal(pop(g), false);
    run(g, 2, rng);
    assert.equal(g.score, score);
    assert.equal(g.events.filter((e) => e.kind === 'timeUp').length, 1);
  });

  it('a cadeia que o tempo pegou no meio ainda termina e pontua', () => {
    const g = emptyGame();
    g.timeLeft = RULES.chainDelay / 2;
    const a = addBubble(g, 300, 500, 0);
    addBubble(g, 380, 500, 0);
    popAt(g, a);
    run(g, settle(1));
    assert.equal(g.phase, 'over');
    assert.equal(g.popped, 2);
    assert.equal(g.score, chainValue(2));
  });

  it('a pausa congela o relógio e as bolhas', () => {
    const g = newGame();
    const rng = mulberry32(4);
    run(g, 5, rng);
    togglePause(g);
    const left = g.timeLeft;
    const pos = g.bubbles.map((b) => [b.x, b.y]);
    run(g, 5, rng);
    assert.equal(g.timeLeft, left);
    assert.deepEqual(
      g.bubbles.map((b) => [b.x, b.y]),
      pos,
    );
    setCursor(g, g.bubbles[0].x, g.bubbles[0].y);
    assert.equal(pop(g), false, 'pausado não estoura');
    togglePause(g);
    run(g, 1, rng);
    assert.ok(g.timeLeft < left);
  });

  it('um quadro longo não pula o relógio', () => {
    const g = newGame();
    step(g, IDLE, 10, mulberry32(1));
    assert.ok(RULES.duration - g.timeLeft <= RULES.maxDt + 1e-9);
  });

  it('as que chegam ao topo só somem, sem punição', () => {
    const g = emptyGame();
    const b = addBubble(g, 600, 200, 0, { rise: RULES.maxRise });
    run(g, 200 / RULES.maxRise + 1);
    assert.ok(!g.bubbles.includes(b));
    assert.equal(g.score, 0);
    assert.equal(g.popped, 0);
    assert.equal(g.phase, 'playing');
    assert.equal(g.events.length, 0);
  });

  it('as bolhas ficam dentro da tela o tempo todo, e nascem na base, fora dela e do placar', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      const l = arenaLayout(s.width, s.height, s.her);
      const body = herBody(l.her);
      const rng = mulberry32(13);
      const known = new Set<Bubble>();
      let born = 0;
      while (g.phase === 'playing') {
        step(g, IDLE, DT, rng);
        g.events.length = 0;
        for (const b of g.bubbles) {
          assert.ok(b.x >= b.r && b.x <= g.width - b.r, `x fora: ${b.x}`);
          assert.ok(b.y >= b.r && b.y <= g.height - b.r, `y fora: ${b.y}`);
          if (!known.has(b)) {
            known.add(b);
            born += 1;
            const box = { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r };
            assert.ok(!overlaps(box, body), 'nasceu atrás dela');
            assert.ok(!overlaps(box, g.hud), 'nasceu sob o placar');
            const reach =
              (RULES.clusterWeights.length - 1) * RULES.clusterSpread * RULES.chainRadius + RULES.maxRadius;
            assert.ok(b.y >= g.height - reach, `nasceu longe da base: ${b.y}`);
          }
        }
      }
      assert.ok(born >= 100, `poucas bolhas: ${born}`);
    }
  });

  it('o grupo nasce da mesma cor e já encadeado', () => {
    const g = newGame();
    const rng = mulberry32(17);
    let groups = 0;
    for (let frame = 0; frame < 60 * 60; frame++) {
      const before = new Set(g.bubbles);
      step(g, IDLE, DT, rng);
      const fresh = g.bubbles.filter((b) => !before.has(b) && b.color !== STAR);
      if (fresh.length > 1) {
        groups += 1;
        assert.equal(new Set(fresh.map((b) => b.color)).size, 1);
        const chain = chainFrom(g, fresh[0]);
        assert.ok(
          fresh.every((b) => chain.includes(b)),
          'o grupo devia estourar junto',
        );
      }
    }
    assert.ok(groups > 10, `poucos grupos: ${groups}`);
  });

  it('bolha que encosta nela é empurrada para o lado e nunca fica presa', () => {
    for (const s of SCREENS) {
      const g = emptyGame(s);
      const h = g.her;
      const worst = (h.width + 2 * (RULES.maxRadius + RULES.herGap)) / RULES.pushSpeed + 0.2;
      const bubbles: Bubble[] = [];
      for (let i = 0; i < 9; i++) {
        bubbles.push(
          addBubble(
            g,
            h.x + (h.width * ((i % 3) + 0.5)) / 3,
            h.y + (h.height * (Math.floor(i / 3) + 0.5)) / 3,
            i % RULES.colors,
            { rise: RULES.maxRise, sway: RULES.sway, r: RULES.maxRadius },
          ),
        );
      }
      run(g, worst);
      for (const b of bubbles) {
        if (g.bubbles.includes(b)) {
          assert.ok(!inBox(b, h), `presa em (${b.x}, ${b.y})`);
          assert.ok(b.x >= b.r && b.x <= g.width - b.r);
        }
      }
    }
  });

  it('com ela no meio da tela, as bolhas contornam e chegam ao topo', () => {
    const screen = { width: 1920, height: 1050, her: { x: 780, y: 200, width: 360, height: 525 } };
    const g = emptyGame(screen);
    const h = g.her;
    const b = addBubble(g, h.x + h.width / 2, 1000, 0, { rise: RULES.maxRise });
    let touched = 0;
    for (let t = 0; t < 40 && g.bubbles.includes(b); t += DT) {
      step(g, IDLE, DT);
      if (inBox(b, h)) {
        touched += 1;
      }
    }
    assert.ok(!g.bubbles.includes(b), 'devia ter chegado ao topo');
    assert.equal(touched, 0, 'não entra no corpo dela');
    assert.equal(g.popped, 0);
  });

  it('numa partida inteira, nenhuma bolha fica no corpo dela, nem com ela flutuando', () => {
    const cases = [
      ...SCREENS,
      { width: 1920, height: 1050, her: { x: 780, y: 100, width: 360, height: 525 } },
      { width: 1440, height: 900, her: { x: 0, y: 0, width: 360, height: 525 } },
    ];
    for (const s of cases) {
      const g = newGame(s);
      const rng = mulberry32(23);
      while (g.phase === 'playing') {
        step(g, IDLE, DT, rng);
        g.events.length = 0;
        for (const b of g.bubbles) {
          assert.ok(!inBox(b, g.her), `centro no corpo dela: (${b.x}, ${b.y})`);
        }
      }
    }
  });

  it('a contagem cresce com o tempo e nunca passa do teto', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      const rng = mulberry32(31);
      let early = 0;
      let late = 0;
      while (g.phase === 'playing') {
        step(g, IDLE, DT, rng);
        g.events.length = 0;
        const n = g.bubbles.filter((b) => b.color !== STAR).length;
        assert.ok(n <= RULES.maxBubbles, `lotou: ${n}`);
        if (g.time > 15 && g.time <= 30) {
          early = Math.max(early, n);
        }
        if (g.time > RULES.duration - 15) {
          late = Math.max(late, n);
        }
      }
      assert.ok(late > early, `${early} → ${late}`);
    }
  });

  it('o teto vale mesmo com muito nível', () => {
    const g = newGame();
    g.level = 100;
    assert.equal(targetCount(g), RULES.maxBubbles);
  });

  it('cada faixa de pontos sobe o nível, com mais bolhas', () => {
    const g = emptyGame();
    const before = targetCount(g);
    g.score = levelGoal(1) - 1;
    const a = addBubble(g, 300, 500, 0);
    popAt(g, a);
    run(g, settle(0));
    assert.equal(g.level, 2);
    assert.ok(g.events.some((e) => e.kind === 'levelUp'));
    assert.ok(targetCount(g) > before);
    assert.ok(g.levelFlash > 0);
    assert.ok(levelGoal(2) > levelGoal(1));
  });

  it('o cursor anda com as teclas, na mesma velocidade em diagonal, e não sai da tela', () => {
    const g = emptyGame();
    setCursor(g, 500, 500);
    run(g, 0.5, undefined, { ...IDLE, right: true });
    assert.ok(Math.abs(g.cx - (500 + RULES.cursorSpeed * 0.5)) < RULES.cursorSpeed * 2 * DT);
    setCursor(g, 500, 500);
    run(g, 0.2, undefined, { ...IDLE, right: true, down: true });
    const moved = Math.hypot(g.cx - 500, g.cy - 500);
    assert.ok(Math.abs(moved - RULES.cursorSpeed * 0.2) < RULES.cursorSpeed * 2 * DT);
    run(g, 5, undefined, { ...IDLE, left: true, up: true });
    assert.equal(g.cx, 0);
    assert.equal(g.cy, 0);
    setCursor(g, 99999, 99999);
    assert.equal(g.cx, g.width);
    assert.equal(g.cy, g.height);
  });

  it('recomeçar zera tudo', () => {
    const g = newGame();
    const rng = mulberry32(2);
    run(g, 30, rng);
    g.score = 5000;
    g.level = 4;
    startMatch(g);
    assert.equal(g.phase, 'playing');
    assert.equal(g.score, 0);
    assert.equal(g.level, 1);
    assert.equal(g.bubbles.length, 0);
    assert.equal(g.timeLeft, RULES.duration);
  });

  it('a janela que encolhe traz tudo para dentro', () => {
    const g = newGame();
    run(g, 20, mulberry32(6));
    setCursor(g, 1900, 1040);
    const s = SCREENS[2];
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
    assert.ok(g.cx <= g.width && g.cy <= g.height);
    for (const b of g.bubbles) {
      assert.ok(b.x >= b.r && b.x <= g.width - b.r && b.y >= b.r && b.y <= g.height - b.r);
    }
  });

  it('jogável: o piloto que mira a maior cadeia pontua muito mais que o que estoura ao acaso, em qualquer tela', () => {
    const seeds = [41, 42, 43, 44, 45, 46];
    const mean = (values: number[]) => values.reduce((a, v) => a + v, 0) / values.length;
    for (const s of SCREENS) {
      const smart = seeds.map((seed) => play(s, seed, biggest));
      const dumb = seeds.map((seed) => play(s, seed, atRandom));
      const a = mean(smart.map((r) => r.score));
      const b = mean(dumb.map((r) => r.score));
      assert.ok(a >= 2 * b, `tela ${s.width}: ${a} contra ${b}`);
      assert.ok(
        mean(smart.map((r) => r.bestChain)) >= 2 * RULES.comboAt,
        'cadeias longas de verdade, em média',
      );
      smart.forEach((r, i) => {
        assert.ok(r.score > dumb[i].score, `semente ${seeds[i]}: ${r.score} contra ${dumb[i].score}`);
        assert.ok(r.bestChain > RULES.comboAt, `maior cadeia ${r.bestChain}`);
        assert.ok(r.combos >= RULES.duration / (2 * RULES.starEvery), `combos: ${r.combos}`);
        assert.ok(r.level >= 4, `nível ${r.level}`);
        for (const kind of ['pop', 'chain', 'combo', 'star', 'levelUp', 'timeUp']) {
          assert.ok(r.seen.has(kind), `faltou o evento ${kind}`);
        }
      });
      for (const r of dumb) {
        assert.ok(r.score >= levelGoal(1), `quem estoura ao acaso também sobe de nível: ${r.score}`);
      }
    }
  });
});

describe('Limpa-Tela nas telas do portal', () => {
  /** Toques de dedo: a cada tempo de reação, toca perto da bolha da maior cadeia (o dedo erra um pouco). */
  function tapPlay(screen: { width: number; height: number; her: Box }, seed: number) {
    const g = newGame(screen);
    const rng = mulberry32(seed);
    const finger = mulberry32(seed + 500);
    const reaction = 0.6;
    let think = reaction;
    let taps = 0;
    let misses = 0;
    while (g.phase === 'playing') {
      think -= DT;
      if (think <= 0 && g.cooldown <= 0) {
        const target = biggest(g, finger);
        if (target) {
          const a = finger() * Math.PI * 2;
          const off = finger() * (target.r + RULES.touchSlack * 0.5);
          setCursor(g, target.x + Math.cos(a) * off, target.y + Math.sin(a) * off);
          taps += 1;
          if (!pop(g, RULES.touchSlack)) {
            misses += 1;
          }
          think = reaction;
        }
      }
      step(g, IDLE, DT, rng);
      for (const b of g.bubbles) {
        assert.ok(
          b.x >= b.r - 1e-6 && b.x <= g.width - b.r + 1e-6 && b.y <= g.height - b.r + 1e-6,
          'bolha fora da tela',
        );
      }
      g.events.length = 0;
    }
    return { score: g.score, level: g.level, bestChain: g.bestChain, taps, misses };
  }

  it('em toda tela (deitada e em pé) o piloto das teclas faz cadeias longas e sobe de nível', () => {
    for (const s of PORTAL_SCREENS) {
      const seen = new Set<string>();
      for (const seed of [51, 52]) {
        const r = play(s, seed, biggest);
        assert.ok(r.bestChain > RULES.comboAt, `${s.name}: maior cadeia ${r.bestChain}`);
        assert.ok(r.level >= 3, `${s.name}: nível ${r.level}`);
        r.seen.forEach((kind) => seen.add(kind));
      }
      // a estrela pode não achar lugar na base lotada de vez em quando (a tela em pé é estreita)
      for (const kind of ['pop', 'chain', 'combo', 'star', 'levelUp', 'timeUp']) {
        assert.ok(seen.has(kind), `${s.name}: faltou o evento ${kind}`);
      }
    }
  });

  it('jogável por toque: tocando perto das bolhas, quase todo toque estoura e a partida pontua bem', () => {
    for (const s of PORTAL_SCREENS) {
      const r = tapPlay(s, 61);
      assert.ok(r.taps > 30, `${s.name}: só ${r.taps} toques`);
      assert.equal(r.misses, 0, `${s.name}: o toque perto da bolha errou`);
      assert.ok(r.score >= levelGoal(2), `${s.name}: ${r.score} pontos`);
    }
  });

  it('nas telas do portal, nenhuma bolha nasce ou fica no corpo dela', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s);
      const rng = mulberry32(71);
      for (let t = 0; t < RULES.duration; t += DT) {
        step(g, IDLE, DT, rng);
        for (const b of g.bubbles) {
          assert.ok(!inBox(b, g.her), `${s.name}: bolha no corpo dela`);
        }
      }
    }
  });
});

describe('Limpa-Tela pela idade', () => {
  it('aos 4 anos as bolhas sobem mais devagar e a mira é mais folgada; sem idade, como sempre', () => {
    const l = arenaLayout(SCREENS[0].width, SCREENS[0].height, SCREENS[0].her);
    const rises = (age?: number) => {
      const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox, ageTuning(age));
      startMatch(g);
      const rng = mulberry32(3);
      for (let t = 0; t < 3; t += 1 / 60) {
        step(g, IDLE, 1 / 60, rng);
      }
      return g;
    };
    const adult = rises();
    const kid = rises(4);
    assert.deepEqual(kid.tuning, ageTuning(4), 'a partida guarda o ajuste');
    assert.ok(adult.bubbles.length > 0 && kid.bubbles.length > 0);
    assert.ok(adult.bubbles.every((b) => b.rise >= RULES.minRise - 1e-9 && b.rise <= RULES.maxRise + 1e-9));
    assert.ok(
      kid.bubbles.every((b) => b.rise <= RULES.maxRise * ageTuning(4).pace + 1e-9),
      'bolhas rápidas demais para 4 anos',
    );
    assert.equal(extraSlack(ageTuning(undefined)), 0);
    assert.ok(extraSlack(ageTuning(4)) > 0);
    // um toque um pouco fora da bolha: só pega com a folga dos menores
    for (const g of [adult, kid]) {
      g.bubbles = [];
    }
    const b = addBubble(adult, 400, 400, 0);
    addBubble(kid, 400, 400, 0);
    const off = b.r + RULES.aimSlack + extraSlack(ageTuning(4)) / 2;
    assert.equal(bubbleAt(adult, 400 + off, 400), null);
    assert.notEqual(bubbleAt(kid, 400 + off, 400), null);
  });
});
