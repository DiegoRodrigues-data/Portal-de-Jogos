// Testes do motor do Esconde-Esconde. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import { ageTuning } from '../shared/age';
import {
  centerOf,
  createGame,
  Game,
  hideoutAt,
  hideoutsAt,
  herSpot,
  HINTS,
  hintAt,
  hintLevel,
  Input,
  moveLamp,
  openHere,
  resizeGame,
  RULES,
  scatter,
  spotFor,
  startMatch,
  step,
  timeAt,
  togglePause,
} from './engine';

const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
// ultrawide (a arena é limitada) e uma janela estreita de navegador, só para a geometria
const EXTRA = [
  { width: 3440, height: 1440, her: { x: 3000, y: 915, width: 360, height: 525 } },
  { width: 600, height: 877, her: { x: 450, y: 660, width: 140, height: 205 } },
];
const NO_KEYS: Input = { up: false, down: false, left: false, right: false };
const DT = 1 / 60;
const BURNING = HINTS.length - 1;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function newGame(screen = SCREENS[0], seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
  startMatch(g, mulberry32(seed));
  return g;
}
const run = (g: Game, seconds: number, input: Input = NO_KEYS, rng = mulberry32(5)) => {
  for (let t = 0; t < seconds; t += DT) {
    step(g, input, DT, rng);
  }
};
/** Passa da etapa em que ela some para a procura. */
const toSeek = (g: Game) => {
  run(g, RULES.hideLead + DT * 2);
  assert.equal(g.stage, 'seek');
};
const aimAt = (g: Game, i: number) => {
  const c = centerOf(g.hideouts[i]);
  moveLamp(g, c.x, c.y);
};
const wrongOf = (g: Game) => g.hideouts.findIndex((_, i) => i !== g.target);
const kinds = (g: Game) => g.events.map((e) => e.kind);

/**
 * Piloto que joga como uma pessoa atenta: só lê a pista na posição da lanterna, nunca
 * `g.target`. Risca os esconderijos que não batem com a pista, vai ao mais próximo dos que
 * restam, e abre quando só sobra um e ele está sob a lanterna. Teclas seguradas, e reage
 * com atraso. Devolve quantos errados abriu.
 */
function pilot(g: Game, rounds: number, rng: () => number, reaction = 0.2) {
  let round = -1;
  let alive: number[] = [];
  let wait = 0;
  let aim: { x: number; y: number } | null = null;
  let guard = 0;
  while (g.phase === 'playing' && g.rounds < rounds && guard++ < 2_000_000) {
    if (g.round !== round) {
      round = g.round;
      alive = g.hideouts.map((_, i) => i);
      aim = null;
    }
    wait -= DT;
    if (g.stage === 'seek' && wait <= 0) {
      wait = reaction;
      alive = alive.filter((i) => {
        const c = centerOf(g.hideouts[i]);
        return hintLevel(Math.hypot(c.x - g.lamp.x, c.y - g.lamp.y), g.diag) === g.hint;
      });
      const under = hideoutAt(g, g.lamp.x, g.lamp.y);
      if (alive.length === 1 && under === alive[0]) {
        openHere(g, rng);
      } else {
        const near = alive
          .map((i) => centerOf(g.hideouts[i]))
          .sort(
            (a, b) => Math.hypot(a.x - g.lamp.x, a.y - g.lamp.y) - Math.hypot(b.x - g.lamp.x, b.y - g.lamp.y),
          );
        aim = near[0] ?? null;
      }
    }
    const reach = RULES.lampSpeed * g.diag * DT;
    const input: Input = aim
      ? {
          left: aim.x < g.lamp.x - reach,
          right: aim.x > g.lamp.x + reach,
          up: aim.y < g.lamp.y - reach,
          down: aim.y > g.lamp.y + reach,
        }
      : NO_KEYS;
    step(g, input, DT, rng);
    g.events.length = 0;
  }
}

describe('Esconde-Esconde', () => {
  it('o esconderijo certo é sempre um dos existentes', () => {
    for (const s of [...SCREENS, ...EXTRA]) {
      for (let seed = 1; seed <= 40; seed++) {
        const g = newGame(s, seed);
        const rng = mulberry32(seed + 100);
        for (let r = 0; r < 20; r++) {
          assert.ok(
            Number.isInteger(g.target) && g.target >= 0 && g.target < g.hideouts.length,
            `alvo ${g.target} de ${g.hideouts.length}`,
          );
          toSeekQuiet(g, rng);
          aimAt(g, g.target);
          openHere(g, rng);
          assert.equal(g.stage, 'found');
          while (g.stage === 'found') {
            step(g, NO_KEYS, DT, rng);
          }
          g.events.length = 0;
        }
      }
    }
  });

  it('com o sorteio nos extremos, o alvo continua válido', () => {
    for (const fixed of [0, 0.5, 0.999999]) {
      const s = SCREENS[0];
      const l = arenaLayout(s.width, s.height, s.her);
      const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
      startMatch(g, () => fixed);
      assert.equal(g.hideouts.length, hideoutsAt(1));
      assert.ok(g.target >= 0 && g.target < g.hideouts.length);
    }
  });

  it('cada rodada tem mais esconderijos e menos tempo, até os limites de RULES', () => {
    assert.equal(hideoutsAt(1), RULES.startHideouts);
    assert.equal(timeAt(1), RULES.startTime);
    for (let r = 2; r < 60; r++) {
      assert.ok(hideoutsAt(r) >= hideoutsAt(r - 1));
      assert.ok(timeAt(r) <= timeAt(r - 1));
    }
    assert.ok(hideoutsAt(2) > hideoutsAt(1));
    assert.ok(timeAt(2) < timeAt(1));
    assert.equal(hideoutsAt(1000), RULES.maxHideouts);
    assert.equal(timeAt(1000), RULES.minTime);
  });

  it('os esconderijos cabem na tela, não se sobrepõem e não ficam sob o placar', () => {
    for (const s of [...SCREENS, ...EXTRA]) {
      const l = arenaLayout(s.width, s.height, s.her);
      const space = RULES.spacing * Math.hypot(l.arena.width, l.arena.height);
      for (let count = RULES.startHideouts; count <= RULES.maxHideouts; count++) {
        for (let seed = 1; seed <= 50; seed++) {
          const hs = scatter(l.arena.width, l.arena.height, l.hudBox, count, mulberry32(seed));
          assert.equal(hs.length, count, `${s.width}x${s.height}: vieram ${hs.length} de ${count}`);
          for (const [i, h] of hs.entries()) {
            assert.ok(
              h.x >= 0 && h.y >= 0 && h.x + h.width <= l.arena.width && h.y + h.height <= l.arena.height,
              'fora da tela',
            );
            assert.ok(!overlaps(h, l.hudBox), 'sob o placar');
            for (const o of hs.slice(i + 1)) {
              assert.ok(!overlaps(h, o), 'sobrepostos');
              const a = centerOf(h);
              const b = centerOf(o);
              assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= space - 1e-6, 'perto demais');
            }
          }
        }
      }
    }
  });

  it('os esconderijos se espalham pela tela inteira, inclusive onde ela costuma ficar', () => {
    const s = SCREENS[0];
    const l = arenaLayout(s.width, s.height, s.her);
    let behindHer = 0;
    let left = 0;
    let right = 0;
    let top = 0;
    let bottom = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (const h of scatter(l.arena.width, l.arena.height, l.hudBox, RULES.maxHideouts, mulberry32(seed))) {
        const c = centerOf(h);
        behindHer += overlaps(h, l.her) ? 1 : 0;
        left += c.x < l.arena.width / 2 ? 1 : 0;
        right += c.x >= l.arena.width / 2 ? 1 : 0;
        top += c.y < l.arena.height / 2 ? 1 : 0;
        bottom += c.y >= l.arena.height / 2 ? 1 : 0;
      }
    }
    assert.ok(behindHer > 0, 'ela some durante a procura: o lugar dela também vale');
    for (const side of [left, right, top, bottom]) {
      assert.ok(side > 200 * RULES.maxHideouts * 0.25, `um lado ficou vazio: ${side}`);
    }
  });

  it('ela cabe inteira na tela em qualquer esconderijo, e aparece em cima dele', () => {
    for (const s of [...SCREENS, ...EXTRA]) {
      const l = arenaLayout(s.width, s.height, s.her);
      for (let seed = 1; seed <= 20; seed++) {
        const g = newGame(s, seed);
        g.round = 30;
        g.hideouts = scatter(g.width, g.height, g.hudBox, RULES.maxHideouts, mulberry32(seed));
        for (let i = 0; i < g.hideouts.length; i++) {
          const at = spotFor(g, i);
          // em coordenadas da janela, como vai para onPlaceHer
          const x = at.x + l.arena.x;
          const y = at.y + l.arena.y;
          assert.ok(
            x >= 0 && y >= 0 && x + s.her.width <= s.width && y + s.her.height <= s.height,
            `fora: ${x},${y}`,
          );
          const c = centerOf(g.hideouts[i]);
          assert.ok(
            c.x >= at.x && c.x <= at.x + s.her.width && c.y >= at.y && c.y <= at.y + s.her.height,
            'longe do esconderijo',
          );
        }
      }
    }
  });

  it('a pista cresce ao aproximar e chega a pelando no esconderijo', () => {
    assert.equal(hintLevel(0, 1000), BURNING);
    assert.equal(hintLevel(1000, 1000), 0);
    let prev = BURNING;
    for (let d = 0; d <= 1000; d += 2) {
      const h = hintLevel(d, 1000);
      assert.ok(h <= prev, 'esfriou ao aproximar');
      prev = h;
    }
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 20; seed++) {
        const g = newGame(s, seed);
        const c = centerOf(g.hideouts[g.target]);
        // de cada canto até o esconderijo, em linha reta
        for (const from of [
          { x: 0, y: 0 },
          { x: g.width, y: 0 },
          { x: 0, y: g.height },
          { x: g.width, y: g.height },
        ]) {
          let last = -1;
          for (let k = 0; k <= 100; k++) {
            const h = hintAt(g, from.x + ((c.x - from.x) * k) / 100, from.y + ((c.y - from.y) * k) / 100);
            assert.ok(h >= last, `esfriou no passo ${k}`);
            last = h;
          }
          assert.equal(last, BURNING);
        }
      }
    }
  });

  it('a pista é justa: o esconderijo certo inteiro é pelando, e o centro de um errado nunca', () => {
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 30; seed++) {
        const g = newGame(s, seed);
        g.round = 30;
        g.hideouts = scatter(g.width, g.height, g.hudBox, RULES.maxHideouts, mulberry32(seed));
        for (let target = 0; target < g.hideouts.length; target++) {
          g.target = target;
          const t = g.hideouts[target];
          for (const [x, y] of [
            [t.x, t.y],
            [t.x + t.width, t.y],
            [t.x, t.y + t.height],
            [t.x + t.width, t.y + t.height],
          ]) {
            assert.equal(hintAt(g, x, y), BURNING, 'o canto do certo devia ser pelando');
          }
          g.hideouts.forEach((h, i) => {
            if (i !== target) {
              const c = centerOf(h);
              assert.ok(hintAt(g, c.x, c.y) < BURNING, 'o centro de um errado não pode ser pelando');
            }
          });
        }
      }
    }
  });

  it('ela não começa perto da lanterna', () => {
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 50; seed++) {
        const g = newGame(s, seed);
        const c = centerOf(g.hideouts[g.target]);
        assert.ok(Math.hypot(c.x - g.lamp.x, c.y - g.lamp.y) >= RULES.startFar * g.diag);
      }
    }
  });

  it('na tela de início ela está no lugar; a rodada a esconde, e o relógio espera', () => {
    const s = SCREENS[0];
    const l = arenaLayout(s.width, s.height, s.her);
    const g = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
    assert.equal(g.phase, 'start');
    assert.deepEqual(herSpot(g), { x: s.her.x, y: s.her.y });
    startMatch(g, mulberry32(1));
    assert.equal(herSpot(g), null);
    assert.equal(g.stage, 'hide');
    const clock = g.timeLeft;
    assert.equal(clock, RULES.startTime);
    run(g, RULES.hideLead - 0.1);
    assert.equal(g.timeLeft, clock);
    openHereAtTarget(g);
    assert.equal(g.stage, 'hide', 'não dá para abrir antes de valer');
    run(g, 0.2);
    assert.equal(g.stage, 'seek');
    assert.ok(g.timeLeft < clock);
    assert.equal(herSpot(g), null);
  });

  it('errado: perde segundos, a rodada continua e o mesmo não custa duas vezes', () => {
    const g = newGame();
    toSeek(g);
    const i = wrongOf(g);
    aimAt(g, i);
    const before = g.timeLeft;
    openHere(g);
    assert.ok(Math.abs(before - RULES.wrongPenalty - g.timeLeft) < 1e-9);
    assert.equal(g.stage, 'seek');
    assert.ok(g.hideouts[i].open);
    assert.equal(g.misses, 1);
    assert.equal(herSpot(g), null);
    assert.ok(kinds(g).includes('wrong'));
    const after = g.timeLeft;
    openHere(g);
    assert.equal(g.timeLeft, after);
    assert.equal(g.misses, 1);
    assert.ok(kinds(g).includes('nothing'));
  });

  it('abrir onde não há nada não custa', () => {
    const g = newGame();
    toSeek(g);
    // um ponto longe de qualquer esconderijo: o placar não tem nenhum
    moveLamp(g, g.hudBox.x + 40, 40);
    assert.equal(hideoutAt(g, g.lamp.x, g.lamp.y), -1);
    const before = g.timeLeft;
    openHere(g);
    assert.equal(g.timeLeft, before);
    assert.equal(g.misses, 0);
  });

  it('um errado com o relógio no fim encerra a partida', () => {
    const g = newGame();
    toSeek(g);
    g.timeLeft = RULES.wrongPenalty - 0.5;
    aimAt(g, wrongOf(g));
    openHere(g);
    assert.equal(g.phase, 'over');
    assert.equal(g.timeLeft, 0);
    assert.ok(kinds(g).includes('over'));
  });

  it('certo: ela aparece, pontua pelo tempo e a rodada seguinte começa depois da pausa', () => {
    const g = newGame();
    toSeek(g);
    const left = g.timeLeft;
    const target = g.target;
    const clean = Math.ceil(left * RULES.pointsPerSecond) + RULES.cleanBonus;
    openHereAtTarget(g);
    assert.equal(g.stage, 'found');
    assert.equal(g.rounds, 1);
    assert.equal(g.score, clean);
    assert.ok(g.events.some((e) => e.kind === 'found' && e.points === clean));
    assert.deepEqual(herSpot(g), spotFor(g, target));
    const clock = g.timeLeft;
    run(g, RULES.foundPause - 0.2);
    assert.equal(g.timeLeft, clock, 'o relógio espera na comemoração');
    assert.deepEqual(herSpot(g), spotFor(g, target));
    run(g, 0.3);
    assert.equal(g.round, 2);
    assert.equal(g.stage, 'hide');
    assert.equal(herSpot(g), null);
    assert.equal(g.hideouts.length, hideoutsAt(2));
    assert.equal(g.timeLeft, timeAt(2));
    assert.ok(g.hideouts.every((h) => !h.open));
  });

  it('ganha menos ao achar depois de errar, e mais com o relógio mais cheio', () => {
    const g = newGame();
    toSeek(g);
    aimAt(g, wrongOf(g));
    openHere(g);
    const left = g.timeLeft;
    openHereAtTarget(g);
    assert.equal(g.score, Math.ceil(left * RULES.pointsPerSecond));
    assert.equal(g.streak, 0);

    const fast = newGame();
    toSeek(fast);
    openHereAtTarget(fast);
    const slow = newGame();
    toSeek(slow);
    run(slow, 5);
    openHereAtTarget(slow);
    assert.ok(fast.score > slow.score);
  });

  it('rodadas limpas seguidas fazem sequência, e o nível avisa', () => {
    const g = newGame();
    const rng = mulberry32(3);
    let levels = 0;
    for (let r = 1; r <= RULES.roundsPerLevel; r++) {
      toSeekQuiet(g, rng);
      openHereAtTarget(g, rng);
      levels += g.events.filter((e) => e.kind === 'levelUp').length;
      assert.equal(g.streak, r);
      g.events.length = 0;
      while (g.stage === 'found') {
        step(g, NO_KEYS, DT, rng);
      }
    }
    assert.equal(levels, 1);
  });

  it('acabou o tempo: fim de jogo, ela volta ao lugar e o esconderijo se revela', () => {
    for (const s of SCREENS) {
      const g = newGame(s);
      const target = g.target;
      run(g, RULES.hideLead + RULES.startTime + 0.2);
      assert.equal(g.phase, 'over');
      assert.equal(g.timeLeft, 0);
      assert.ok(kinds(g).includes('over'));
      assert.deepEqual(herSpot(g), { x: g.her.x, y: g.her.y });
      assert.ok(g.hideouts[target].open);
      const score = g.score;
      openHereAtTarget(g);
      step(g, NO_KEYS, 1);
      assert.equal(g.phase, 'over');
      assert.equal(g.score, score);
    }
  });

  it('recomeçar zera a partida e a esconde de novo', () => {
    const g = newGame();
    toSeek(g);
    openHereAtTarget(g);
    run(g, RULES.foundPause + RULES.hideLead + timeAt(2) + 0.5);
    assert.equal(g.phase, 'over');
    startMatch(g, mulberry32(9));
    assert.equal(g.phase, 'playing');
    assert.equal(g.round, 1);
    assert.equal(g.score, 0);
    assert.equal(g.rounds, 0);
    assert.equal(g.misses, 0);
    assert.equal(herSpot(g), null);
    assert.equal(g.timeLeft, RULES.startTime);
  });

  it('a pausa congela tudo e ela segue escondida, mesmo se pausar com ela à vista', () => {
    const g = newGame();
    toSeek(g);
    togglePause(g);
    assert.equal(g.phase, 'paused');
    const clock = g.timeLeft;
    const lamp = { ...g.lamp };
    run(g, 5, { ...NO_KEYS, right: true });
    moveLamp(g, 10, 10);
    openHereAtTarget(g);
    assert.equal(g.timeLeft, clock);
    assert.deepEqual(g.lamp, lamp);
    assert.equal(g.rounds, 0);
    assert.equal(herSpot(g), null);
    togglePause(g);
    assert.equal(g.phase, 'playing');
    run(g, 0.5);
    assert.ok(g.timeLeft < clock);

    // na comemoração: some na pausa (não cobre o painel) e volta ao continuar
    openHereAtTarget(g);
    const spot = herSpot(g);
    assert.ok(spot);
    togglePause(g);
    assert.equal(herSpot(g), null);
    togglePause(g);
    assert.deepEqual(herSpot(g), spot);
  });

  it('as teclas movem a lanterna na velocidade de RULES, sem ganhar na diagonal nem sair da tela', () => {
    const g = newGame();
    const speed = RULES.lampSpeed * g.diag;
    moveLamp(g, g.width / 2, g.height / 2);
    const x0 = g.lamp.x;
    step(g, { ...NO_KEYS, right: true }, 0.1);
    assert.ok(Math.abs(g.lamp.x - x0 - speed * 0.1) < 1e-6);

    moveLamp(g, g.width / 2, g.height / 2);
    step(g, { ...NO_KEYS, right: true, down: true }, 0.1);
    assert.ok(Math.abs(Math.hypot(g.lamp.x - g.width / 2, g.lamp.y - g.height / 2) - speed * 0.1) < 1e-6);

    moveLamp(g, g.width / 2, g.height / 2);
    step(g, { ...NO_KEYS, left: true, right: true }, 0.1);
    assert.equal(g.lamp.x, g.width / 2);

    moveLamp(g, -500, 99999);
    assert.deepEqual(g.lamp, { x: 0, y: g.height });
    run(g, 0.5, { ...NO_KEYS, left: true, down: true });
    assert.deepEqual(g.lamp, { x: 0, y: g.height });
  });

  it('a lanterna abre com folga em volta do esconderijo, e nunca dois ao mesmo tempo', () => {
    const g = newGame();
    const h = g.hideouts[0];
    const pad = RULES.openPad * g.diag;
    assert.equal(hideoutAt(g, h.x - pad + 0.5, h.y + h.height / 2), 0);
    assert.notEqual(hideoutAt(g, h.x - pad - 1, h.y + h.height / 2), 0);
  });

  it('avisa quando esquenta, só ao subir, e faz tique no fim do relógio', () => {
    const g = newGame();
    toSeek(g);
    moveLamp(g, 0, 0);
    step(g, NO_KEYS, DT);
    g.events.length = 0;
    const far = g.hint;
    const c = centerOf(g.hideouts[g.target]);
    moveLamp(g, c.x, c.y);
    step(g, NO_KEYS, DT);
    if (far < BURNING) {
      assert.ok(g.events.some((e) => e.kind === 'hotter' && e.hint === BURNING));
    }
    g.events.length = 0;
    moveLamp(g, 0, 0);
    step(g, NO_KEYS, DT);
    assert.ok(!kinds(g).includes('hotter'));

    g.events.length = 0;
    g.timeLeft = RULES.tickFrom + 0.5;
    run(g, 2);
    assert.equal(g.events.filter((e) => e.kind === 'tick').length, 2);
  });

  it('a janela cresce no começo: a arena acompanha, sem esconderijos antes da hora', () => {
    const s = SCREENS[0];
    const small = arenaLayout(600, 877, { x: 450, y: 660, width: 140, height: 205 });
    const g = createGame(small.arena.width, small.arena.height, small.her, small.hudBox);
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, l.her, l.hudBox);
    assert.equal(g.hideouts.length, 0);
    assert.equal(g.lamp.x, l.arena.width / 2);
    startMatch(g, mulberry32(2));
    assert.deepEqual(g.her, l.her);
    assert.ok(
      g.hideouts.every(
        (h) => h.x + h.width <= l.arena.width && h.y + h.height <= l.arena.height && !overlaps(h, l.hudBox),
      ),
    );
  });

  it('a janela muda no meio da partida: espalha de novo, com o relógio e o alvo válidos', () => {
    const g = newGame(SCREENS[0]);
    toSeek(g);
    run(g, 3);
    const clock = g.timeLeft;
    const round = g.round;
    const s = SCREENS[2];
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, l.her, l.hudBox, mulberry32(4));
    assert.equal(g.timeLeft, clock);
    assert.equal(g.round, round);
    assert.ok(g.target >= 0 && g.target < g.hideouts.length);
    assert.ok(g.lamp.x <= s.width && g.lamp.y <= s.height);
    assert.ok(g.hideouts.every((h) => h.x + h.width <= s.width && h.y + h.height <= s.height));

    // sem mudança de tamanho (o efeito roda ao montar), nada se mexe
    const before = g.hideouts;
    resizeGame(g, l.arena.width, l.arena.height, l.her, l.hudBox);
    assert.equal(g.hideouts, before);
  });

  it('um quadro travado não engole o relógio', () => {
    const g = newGame();
    toSeek(g);
    const clock = g.timeLeft;
    step(g, NO_KEYS, 30);
    assert.ok(Math.abs(clock - RULES.maxStep - g.timeLeft) < 1e-9);
    assert.equal(g.phase, 'playing');
  });

  it('quem fica parado perde na primeira rodada, sem pontos', () => {
    const g = newGame();
    run(g, RULES.hideLead + RULES.startTime + 0.2);
    assert.equal(g.phase, 'over');
    assert.equal(g.rounds, 0);
    assert.equal(g.score, 0);
  });

  it('jogável: o piloto que segue a pista vence até o máximo de esconderijos e sem errar, em cada tela', () => {
    // a rodada em que o número de esconderijos chega ao máximo
    const full = Math.ceil((RULES.maxHideouts - RULES.startHideouts) / RULES.hideoutsPerRound) + 1;
    for (const s of SCREENS) {
      for (let seed = 1; seed <= 8; seed++) {
        const g = newGame(s, seed);
        pilot(g, full + 2, mulberry32(seed * 7));
        assert.ok(
          g.rounds >= full + 2,
          `${s.width}x${s.height} semente ${seed}: parou em ${g.rounds} (fase ${g.phase})`,
        );
        assert.equal(g.misses, 0, 'a pista não engana: quem a segue não abre o errado');
        assert.ok(g.score > 0);
      }
    }
  });

  it('jogável: o tempo mínimo com todos os esconderijos ainda basta para o piloto', () => {
    // a rodada do piso de tempo, e o piloto começa lá direto
    const floor = Math.ceil((RULES.startTime - RULES.minTime) / RULES.timeShrink) + 1;
    assert.equal(timeAt(floor), RULES.minTime);
    assert.equal(hideoutsAt(floor), RULES.maxHideouts);
    for (const s of SCREENS) {
      let won = 0;
      let played = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const g = newGame(s, seed);
        g.round = floor - 1;
        const rng = mulberry32(seed * 13);
        startRoundAt(g, rng);
        pilot(g, 1, rng);
        played += 1;
        won += g.rounds >= 1 ? 1 : 0;
      }
      // o piso é apertado de propósito, mas não impossível
      assert.ok(won >= played * 0.9, `${s.width}x${s.height}: ${won}/${played}`);
    }
  });
});

function openHereAtTarget(g: Game, rng: () => number = Math.random) {
  if (g.phase === 'playing') {
    aimAt(g, g.target);
  } else {
    // fora de jogo moveLamp não anda: tenta direto
    const c = centerOf(g.hideouts[g.target]);
    moveLamp(g, c.x, c.y);
  }
  openHere(g, rng);
}

function toSeekQuiet(g: Game, rng: () => number) {
  while (g.stage === 'hide' && g.phase === 'playing') {
    step(g, NO_KEYS, DT, rng);
  }
}

/** Refaz a rodada atual como `g.round + 1`, passando pelo caminho normal. */
function startRoundAt(g: Game, rng: () => number) {
  g.stage = 'found';
  g.timer = 0;
  g.rounds = 0;
  step(g, NO_KEYS, DT, rng);
  g.events.length = 0;
}

describe('Esconde-Esconde nas telas do portal', () => {
  const full = Math.ceil((RULES.maxHideouts - RULES.startHideouts) / RULES.hideoutsPerRound) + 1;

  it('em toda tela (deitada e em pé) os esconderijos cabem, não ficam sob o placar e são grandes para o dedo', () => {
    for (const s of PORTAL_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      for (let seed = 1; seed <= 5; seed++) {
        const hs = scatter(l.arena.width, l.arena.height, l.hudBox, RULES.maxHideouts, mulberry32(seed));
        assert.equal(hs.length, RULES.maxHideouts, `${s.name}: faltou esconderijo`);
        for (const h of hs) {
          assert.ok(
            h.x >= 0 && h.y >= 0 && h.x + h.width <= l.arena.width && h.y + h.height <= l.arena.height,
            `${s.name}: fora da tela`,
          );
          assert.ok(!overlaps(h, l.hudBox), `${s.name}: sob o placar`);
          assert.ok(h.width >= 50, `${s.name}: esconderijo pequeno (${h.width})`);
        }
      }
    }
  });

  it('ela aparece inteira na tela em qualquer esconderijo', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s, 3);
      g.hideouts = scatter(g.width, g.height, g.hudBox, RULES.maxHideouts, mulberry32(4));
      g.hideouts.forEach((_, i) => {
        const at = spotFor(g, i);
        assert.ok(
          at.x >= 0 &&
            at.y >= 0 &&
            at.x + g.her.width <= g.width + 1e-6 &&
            at.y + g.her.height <= g.height + 1e-6,
          `${s.name}: ela fora da tela`,
        );
      });
    }
  });

  it('jogável: o piloto que segue a pista vence até o máximo de esconderijos, sem errar, em toda tela', () => {
    for (const s of PORTAL_SCREENS) {
      for (let seed = 1; seed <= 4; seed++) {
        const g = newGame(s, seed);
        pilot(g, full + 2, mulberry32(seed * 7));
        assert.ok(g.rounds >= full + 2, `${s.name} semente ${seed}: parou em ${g.rounds}`);
        assert.equal(g.misses, 0, `${s.name}: abriu o errado`);
      }
    }
  });

  it('jogável por toque: arrastar a lanterna até o esconderijo e tocar nele abre na hora', () => {
    for (const s of PORTAL_SCREENS) {
      const g = newGame(s, 9);
      const rng = mulberry32(10);
      toSeekQuiet(g, rng);
      // o dedo vai direto (sem a velocidade das teclas) e toca no canto do esconderijo certo
      const h = g.hideouts[g.target];
      moveLamp(g, h.x + 2, h.y + h.height - 2);
      openHere(g, rng);
      assert.equal(g.stage, 'found', s.name);
      assert.equal(g.misses, 0);
    }
  });
});

describe('Esconde-Esconde pela idade', () => {
  it('aos 4 anos cada rodada tem mais tempo; sem idade, como sempre', () => {
    const s = SCREENS[0];
    const l = arenaLayout(s.width, s.height, s.her);
    const adult = createGame(l.arena.width, l.arena.height, l.her, l.hudBox);
    const kid = createGame(l.arena.width, l.arena.height, l.her, l.hudBox, ageTuning(4));
    startMatch(adult, mulberry32(2));
    startMatch(kid, mulberry32(2));
    assert.deepEqual(kid.tuning, ageTuning(4), 'a partida nova guarda o ajuste');
    assert.equal(adult.roundTime, RULES.startTime);
    assert.equal(kid.roundTime, timeAt(1, ageTuning(4)));
    assert.ok(kid.roundTime >= RULES.startTime * 1.4);
    assert.ok(timeAt(50, ageTuning(4)) > RULES.minTime, 'o piso também cresce');
    assert.equal(timeAt(3, ageTuning(7)), timeAt(3));
  });
});
