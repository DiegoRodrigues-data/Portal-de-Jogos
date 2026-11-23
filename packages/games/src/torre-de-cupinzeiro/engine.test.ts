// Testes do motor da Torre de Cupinzeiro.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import {
  baseWidth,
  cameraGoal,
  capLevel,
  createGame,
  drop,
  EngineEvent,
  Game,
  perfectTol,
  periodFor,
  resizeGame,
  RULES,
  screenY,
  startMatch,
  step,
  swingRange,
  togglePause,
  topFloor,
  towerTop,
} from './engine';

const DT = 1 / 60;
type Screen = { name: string; width: number; height: number; her: Box };
const DESKTOP: Screen = PORTAL_SCREENS[0];

function newGame(screen: Screen = DESKTOP, tuning?: AgeTuning, seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Roda até o bloco estar balançando. */
function untilSwing(g: Game, rng = mulberry32(3)) {
  for (let i = 0; i < 600 && g.block.state !== 'swing' && g.phase === 'playing'; i++) {
    step(g, DT, rng);
  }
  assert.equal(g.block.state, 'swing');
}

/** Solta o bloco em `x` (põe o bloco lá e solta) e roda até ele assentar. */
function dropAt(g: Game, x: number, rng = mulberry32(3)): EngineEvent[] {
  untilSwing(g, rng);
  g.block.x = x;
  g.block.amp = 0;
  g.block.mid = x;
  g.events.length = 0;
  assert.ok(drop(g));
  const seen: EngineEvent[] = [];
  for (let i = 0; i < 600 && g.block.state === 'fall'; i++) {
    step(g, DT, rng);
    seen.push(...g.events);
    g.events.length = 0;
  }
  return seen;
}

const kinds = (events: EngineEvent[]) => events.map((e) => e.kind);

/**
 * Piloto com erro de tempo: solta quando o bloco vai estar sobre a torre `err` segundos
 * depois (err > 0 adianta, < 0 atrasa). `sigma` é o erro típico de quem joga.
 */
function play(g: Game, sigma: number, seed: number, maxFloors = 60, maxSeconds = 900) {
  const rng = mulberry32(seed);
  const hand = mulberry32(seed + 99);
  let err = 0;
  let armed = false;
  const seen = new Set<string>();
  for (let t = 0; t < maxSeconds && g.phase === 'playing' && g.score < maxFloors; t += DT) {
    const b = g.block;
    if (b.state === 'swing') {
      if (!armed) {
        // um erro novo para cada bloco (soma de dois sorteios: perto de uma normal)
        err = (hand() + hand() - 1) * sigma * 1.7;
        armed = true;
      }
      const w = (2 * Math.PI) / periodFor(g.level, g.tuning);
      const tx = topFloor(g).x;
      const ahead = b.mid + b.amp * Math.sin(b.phase + w * err);
      // o quadro mais perto do ponto (a meio passo dele)
      const reach = (w * b.amp * DT) / 2 + 0.5;
      if (Math.abs(ahead - tx) <= reach) {
        drop(g);
        armed = false;
      }
    }
    step(g, DT, rng);
    for (const e of g.events) {
      seen.add(e.kind);
    }
    g.events.length = 0;
  }
  return { score: g.score, perfects: g.perfects, misses: g.misses, seen, width: topFloor(g).width };
}

describe('Torre de Cupinzeiro', () => {
  it('começa com o alicerce no chão, três corações e o bloco esperando', () => {
    const g = newGame();
    assert.equal(g.phase, 'playing');
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.floors.length, 1);
    assert.equal(towerTop(g), RULES.blockHeight);
    assert.equal(g.block.state, 'wait');
    assert.equal(drop(g), false, 'não solta antes de aparecer');
    untilSwing(g);
    assert.equal(g.block.width, topFloor(g).width);
  });

  it('o bloco balança de um lado ao outro, passando sobre a torre', () => {
    const g = newGame();
    untilSwing(g);
    const tx = topFloor(g).x;
    let min = Infinity;
    let max = -Infinity;
    for (let t = 0; t < periodFor(1) * 1.2; t += DT) {
      step(g, DT);
      min = Math.min(min, g.block.x);
      max = Math.max(max, g.block.x);
    }
    assert.ok(min < tx - 100 && max > tx + 100, `faixa ${min}..${max} em volta de ${tx}`);
    assert.ok(max - min <= 2 * RULES.swingReach + 1);
  });

  it('soltar bem em cima encaixa perfeito, sem cortar nada', () => {
    const g = newGame();
    const tx = topFloor(g).x;
    const w = topFloor(g).width;
    const ev = dropAt(g, tx + perfectTol() - 1);
    assert.deepEqual(kinds(ev), ['drop', 'place']);
    assert.equal(g.score, 1);
    assert.equal(topFloor(g).x, tx, 'alinhou sozinho');
    assert.equal(topFloor(g).width, w);
    assert.equal(g.streak, 1);
    assert.equal(g.chunks.length, 0);
  });

  it('o que fica para fora se solta e a torre fica mais estreita', () => {
    const g = newGame();
    const tx = topFloor(g).x;
    const w = topFloor(g).width;
    const ev = dropAt(g, tx + 50);
    const place = ev.find((e) => e.kind === 'place');
    assert.ok(place && place.kind === 'place' && !place.perfect && Math.abs(place.cut - 50) < 1e-9);
    assert.ok(Math.abs(topFloor(g).width - (w - 50)) < 1e-9);
    assert.ok(Math.abs(topFloor(g).x - (tx + 25)) < 1e-9, 'o novo andar fica sobre o apoio');
    assert.equal(g.chunks.length, 1);
    assert.ok(g.chunks[0].vx > 0, 'o pedaço cai do lado em que passou');
    assert.equal(g.streak, 0);
    // o próximo bloco tem a largura nova
    untilSwing(g);
    assert.ok(Math.abs(g.block.width - (w - 50)) < 1e-9);
  });

  it('errar a torre custa um coração; sem corações, fim de jogo', () => {
    const g = newGame();
    const tx = topFloor(g).x;
    const w = topFloor(g).width;
    for (let i = 1; i <= RULES.lives; i++) {
      const ev = dropAt(g, tx + w + 5);
      assert.ok(kinds(ev).includes('miss'));
      assert.equal(g.lives, RULES.lives - i);
      assert.equal(g.score, 0, 'a torre não muda');
    }
    assert.equal(g.phase, 'over');
    assert.equal(drop(g), false);
  });

  it('três perfeitos seguidos alargam o bloco de volta, até a largura do alicerce', () => {
    const g = newGame();
    const tx = topFloor(g).x;
    const full = baseWidth(g);
    dropAt(g, tx + 40);
    const narrow = topFloor(g).width;
    let ev: EngineEvent[] = [];
    for (let i = 0; i < RULES.regrowEvery; i++) {
      ev = dropAt(g, topFloor(g).x);
    }
    assert.ok(kinds(ev).includes('regrow'));
    assert.equal(topFloor(g).width, Math.min(full, narrow + RULES.regrow));
    for (let i = 0; i < RULES.regrowEvery * 6; i++) {
      dropAt(g, topFloor(g).x);
    }
    assert.equal(topFloor(g).width, full);
    assert.equal(g.bestStreak, RULES.regrowEvery * 7);
  });

  it('sobe de nível a cada tantos andares, e o balanço acelera até um limite', () => {
    const g = newGame();
    const seen: EngineEvent[] = [];
    for (let i = 0; i < RULES.perLevel; i++) {
      seen.push(...dropAt(g, topFloor(g).x));
    }
    assert.ok(seen.some((e) => e.kind === 'levelUp' && e.level === 2));
    assert.equal(g.level, 2);
    assert.ok(periodFor(2) < periodFor(1));
    assert.equal(periodFor(capLevel()), RULES.periodMin);
    assert.equal(periodFor(capLevel() + 10), RULES.periodMin);
  });

  it('a câmera sobe com a torre e o topo fica na linha, abaixo do placar', () => {
    const g = newGame();
    for (let i = 0; i < 30; i++) {
      dropAt(g, topFloor(g).x);
    }
    for (let i = 0; i < 120; i++) {
      step(g, DT);
    }
    assert.ok(g.cam > 0);
    assert.ok(Math.abs(g.cam - cameraGoal(g)) < 1);
    const topY = screenY(g, towerTop(g));
    assert.ok(topY > g.hud.y + g.hud.height, 'o topo não sobe até o placar');
    assert.ok(topY < g.groundY);
  });

  it('pausa congela o bloco', () => {
    const g = newGame();
    untilSwing(g);
    togglePause(g);
    const x = g.block.x;
    step(g, 0.5);
    assert.equal(g.block.x, x);
    assert.equal(drop(g), false);
    togglePause(g);
    step(g, 0.1);
    assert.notEqual(g.block.x, x);
  });

  it('determinístico: a mesma semente e os mesmos toques dão a mesma torre', () => {
    const a = play(newGame(DESKTOP, undefined, 7), 0.08, 11);
    const b = play(newGame(DESKTOP, undefined, 7), 0.08, 11);
    assert.deepEqual([a.score, a.perfects, a.misses], [b.score, b.perfects, b.misses]);
  });

  it('o piloto que solta na hora certa sobe muito sem perder; o afobado perde logo', () => {
    const good = play(newGame(DESKTOP, undefined, 2), 0, 21);
    assert.equal(good.misses, 0, 'o bom piloto não erra');
    assert.ok(good.score >= 60, `bom piloto: ${good.score} andares`);
    assert.ok(good.perfects > 30);
    for (const kind of ['drop', 'place', 'levelUp']) {
      assert.ok(good.seen.has(kind), `faltou ${kind}`);
    }
    // quem toca sem olhar (erro de meio balanço) erra quase todo bloco
    const bad = newGame(DESKTOP, undefined, 2);
    const r = play(bad, 0.6, 22);
    assert.equal(bad.phase, 'over');
    assert.ok(r.score < 10, `afobado: ${r.score} andares`);
  });

  it('resize leva a torre junto e mantém o bloco na faixa', () => {
    const g = newGame();
    dropAt(g, topFloor(g).x + 20);
    const s = PORTAL_SCREENS[1];
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
    assert.ok(Math.abs(g.floors[0].x - g.baseX) < 1e-9);
    untilSwing(g);
    assert.ok(g.block.x >= 0 && g.block.x <= g.width);
  });
});

describe('Torre de Cupinzeiro nas telas do portal', () => {
  const overlaps = (a: Box, b: Box) =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

  it('em toda tela (deitada e em pé) a torre cabe ao lado do mascote e o bloco não passa nele nem no placar', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s);
      const base = g.floors[0];
      assert.ok(base.width >= 120, `${s.name}: alicerce de ${base.width}`);
      const baseBox = {
        x: base.x - base.width / 2,
        y: g.groundY - RULES.blockHeight,
        width: base.width,
        height: RULES.blockHeight,
      };
      assert.ok(!overlaps(baseBox, g.her), `${s.name}: alicerce atrás do mascote`);
      assert.ok(baseBox.x >= 0 && baseBox.x + baseBox.width <= g.width, `${s.name}: alicerce fora`);
      const rng = mulberry32(5);
      let checked = 0;
      for (let i = 0; i < 25; i++) {
        untilSwing(g, rng);
        // a câmera já parou (o vaivém é calculado com ela parada)
        g.cam = cameraGoal(g);
        const b = g.block;
        const range = swingRange(g, b.h, b.width);
        for (const x of [range.mid - range.amp, range.mid + range.amp]) {
          const box = {
            x: x - b.width / 2,
            y: screenY(g, b.h + RULES.blockHeight),
            width: b.width,
            height: RULES.blockHeight,
          };
          assert.ok(box.x >= 0 && box.x + box.width <= g.width, `${s.name}: bloco fora da tela`);
          assert.ok(box.y >= 0, `${s.name}: bloco acima da tela`);
          assert.ok(!overlaps(box, g.her), `${s.name}: bloco passa no mascote`);
          assert.ok(!overlaps(box, g.hud), `${s.name}: bloco passa no placar`);
          checked++;
        }
        b.x = topFloor(g).x;
        drop(g);
        for (let k = 0; k < 120 && b.state === 'fall'; k++) {
          step(g, DT, rng);
        }
      }
      assert.ok(checked >= 50);
    }
  });

  it('em toda tela o piloto certeiro passa de 40 andares sem errar, e o de bom tempo de toque passa de 15', () => {
    for (const s of PORTAL_SCREENS) {
      const r = play(newGame(s, undefined, 4), 0, 31, 40);
      assert.ok(r.score >= 40 && r.misses === 0, `${s.name}: ${r.score} andares, ${r.misses} erros`);
      let total = 0;
      for (const seed of [1, 2, 3, 4]) {
        total += play(newGame(s, undefined, seed), 0.04, seed + 50).score;
      }
      assert.ok(total / 4 >= 15, `${s.name}: média de ${total / 4} andares`);
    }
  });
});

describe('Torre de Cupinzeiro pela idade', () => {
  it('aos 4 anos o balanço é mais lento, o bloco mais largo e o perfeito mais folgado; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(periodFor(1, ageTuning(undefined)), periodFor(1));
    assert.equal(periodFor(3, ageTuning(9)), periodFor(3));
    assert.ok(periodFor(1, four) > periodFor(1) * 1.5);
    assert.ok(perfectTol(four) > perfectTol());
    const kid = newGame(DESKTOP, four);
    const adult = newGame(DESKTOP);
    assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
    assert.ok(baseWidth(kid) > baseWidth(adult));
  });

  it('aos 4 anos, com o tempo de toque de criança pequena, a torre ainda sobe', () => {
    let total = 0;
    for (const seed of [1, 2, 3, 4]) {
      total += play(newGame(DESKTOP, ageTuning(4), seed), 0.12, seed + 40).score;
    }
    let adultTotal = 0;
    for (const seed of [1, 2, 3, 4]) {
      adultTotal += play(newGame(DESKTOP, undefined, seed), 0.12, seed + 40).score;
    }
    assert.ok(total / 4 >= 8, `média aos 4: ${total / 4}`);
    assert.ok(total > adultTotal, `mais fácil para os menores (${total} × ${adultTotal})`);
  });
});
