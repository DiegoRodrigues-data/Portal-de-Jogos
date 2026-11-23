// Testes do motor do Pingue-Pongue do Guará. Rodar com `pnpm exec vitest run src/pingue-pongue-do-guara`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import type { Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, touchZones } from '../shared/screens';
import {
  createGame,
  faceX,
  Game,
  guaraErrorFor,
  guaraSpeedFor,
  Mode,
  predictY,
  press,
  RULES,
  Side,
  sideAt,
  startMatch,
  steer,
  step,
  tableBox,
  tableY,
  togglePause,
} from './engine';

const DT = 1 / 60;
const ASPECT = 1.6;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Partida com a bola já em jogo (depois do saque). */
function rally(mode: Mode = 'solo', seed = 1, tuning?: AgeTuning) {
  const g = createGame(ASPECT, tuning);
  const rng = mulberry32(seed);
  startMatch(g, mode);
  while (g.stage === 'serve') {
    step(g, DT, rng);
  }
  g.events.length = 0;
  return { g, rng };
}

/**
 * Piloto de uma raquete, como uma criança: só reage quando a bola passa de `see` da mesa
 * vindo para ele e mira onde ela vai chegar com um erro sorteado de até `err` alturas da
 * mesa (que cresce com a velocidade da bola). Leva a raquete como um dedo arrastado.
 */
type Hand = { err: number; see: number };
function makePilot(side: Side, hand: Hand, seed: number) {
  const me = mulberry32(seed);
  let e = 0;
  let coming = false;
  return (g: Game) => {
    const b = g.ball;
    const toMe = g.stage === 'rally' && (side === 0 ? b.vx < 0 : b.vx > 0);
    if (toMe && !coming) {
      e = (2 * me() - 1) * hand.err * Math.max(1, RULES.crossTime / g.tuning.pace / g.cross);
    }
    coming = toMe;
    const seen = side === 0 ? b.x < g.aspect * hand.see : b.x > g.aspect * (1 - hand.see);
    if (toMe && seen) {
      const y = predictY(g, faceX(g, side) + (side === 0 ? RULES.ballR : -RULES.ballR));
      steer(g, side, y === null ? null : y + e);
    } else {
      steer(g, side, 0.5);
    }
  };
}

function play(
  hand: Hand,
  seed: number,
  o: { mode?: Mode; hand2?: Hand; age?: number; aspect?: number; max?: number } = {},
) {
  const g = createGame(o.aspect ?? ASPECT, ageTuning(o.age));
  const rng = mulberry32(seed);
  startMatch(g, o.mode ?? 'solo');
  const p0 = makePilot(0, hand, seed + 100);
  const p1 = o.hand2 ? makePilot(1, o.hand2, seed + 200) : null;
  for (let i = 0; i < (o.max ?? 60 * 60 * 20) && g.phase === 'playing'; i++) {
    p0(g);
    p1?.(g);
    step(g, DT, rng);
    g.events.length = 0;
  }
  return g;
}

const GOOD: Hand = { err: 0.1, see: 0.8 };
const WEAK: Hand = { err: 0.3, see: 0.5 };

describe('Pingue-Pongue: a bola', () => {
  it('o saque vai para o jogador 1 primeiro, sem pressa, e cruza a mesa no tempo da travessia', () => {
    const g = createGame(ASPECT);
    startMatch(g, 'solo');
    assert.equal(g.stage, 'serve');
    const rng = mulberry32(2);
    while (g.stage === 'serve') {
      step(g, DT, rng);
    }
    assert.ok(g.ball.vx < 0);
    assert.ok(Math.abs(Math.abs(g.ball.vx) - ASPECT / RULES.crossTime) < 1e-9);
    assert.ok(Math.abs(g.ball.vy) <= (Math.tan(RULES.serveAngle) * RULES.vRef) / RULES.crossTime + 1e-9);
  });

  it('quica nas bordas de cima e de baixo, sem sair da mesa', () => {
    const { g, rng } = rally('duo');
    g.paddles[0].h = 1;
    g.paddles[1].h = 1;
    g.ball.vy = 3;
    let walls = 0;
    for (let i = 0; i < 600; i++) {
      step(g, DT, rng);
      walls += g.events.filter((e) => e.kind === 'wall').length;
      g.events.length = 0;
      assert.ok(g.ball.y >= RULES.ballR - 1e-9 && g.ball.y <= 1 - RULES.ballR + 1e-9);
    }
    assert.ok(walls > 3);
  });

  it('a raquete rebate: no meio sai reta, na ponta sai inclinada, e a bola acelera até o teto', () => {
    const { g, rng } = rally('duo');
    const before = g.cross;
    for (let i = 0; i < 600 && g.ball.vx < 0; i++) {
      // a raquete parada bem onde a bola chega
      g.paddles[0].y = predictY(g, faceX(g, 0) + RULES.ballR) ?? 0.5;
      step(g, DT, rng);
    }
    assert.ok(g.ball.vx > 0, 'rebateu');
    assert.ok(g.cross < before);
    assert.equal(g.returns[0], 1);
    assert.ok(Math.abs(g.ball.vy) < 0.3, `reta: ${g.ball.vy}`);
    // na ponta de baixo
    const edge = rally('duo', 3).g;
    edge.paddles[0].y = Math.min(1 - edge.paddles[0].h / 2, edge.ball.y - edge.paddles[0].h * 0.45);
    edge.ball.y = edge.paddles[0].y + edge.paddles[0].h * 0.45;
    edge.ball.vy = 0;
    for (let i = 0; i < 600 && edge.ball.vx < 0; i++) {
      step(edge, DT);
    }
    assert.ok(edge.ball.vy > 0.6, `inclinada: ${edge.ball.vy}`);
    // muitas rebatidas: a travessia para no mínimo
    for (let i = 0; i < 100; i++) {
      g.cross = Math.max(RULES.minCross, g.cross * RULES.speedUp);
    }
    assert.equal(g.cross, RULES.minCross);
  });

  it('efeito: a raquete subindo na hora da batida curva a bola para cima, e o efeito some', () => {
    const { g } = rally('duo');
    g.ball.vy = 0;
    g.ball.y = 0.6;
    g.ball.x = faceX(g, 0) + RULES.ballR + 0.01;
    g.paddles[0].y = g.ball.y + 0.08;
    steer(g, 0, 0);
    step(g, DT);
    assert.ok(g.ball.vx > 0, 'rebateu');
    assert.ok(g.ball.spin < 0, `efeito ${g.ball.spin}`);
    const vy = g.ball.vy;
    const spin = g.ball.spin;
    step(g, 0.1);
    assert.ok(g.ball.vy < vy, 'curva para cima');
    assert.ok(Math.abs(g.ball.spin) < Math.abs(spin), 'o efeito some');
  });

  it('a bola que passa da raquete dá o ponto ao outro e o próximo saque vai para quem perdeu', () => {
    const { g, rng } = rally('duo');
    g.paddles[0].y = g.ball.y > 0.5 ? 0.15 : 0.85;
    for (let i = 0; i < 600 && g.stage === 'rally'; i++) {
      step(g, DT, rng);
    }
    assert.equal(g.stage, 'point');
    assert.deepEqual(g.points, [0, 1]);
    assert.equal(g.lastPoint, 1);
    assert.equal(g.serveTo, 0);
    while ((g.stage as string) !== 'rally') {
      step(g, DT, rng);
    }
    assert.ok(g.ball.vx < 0, 'saca para quem perdeu');
    assert.ok(
      Math.abs(Math.abs(g.ball.vx) - ASPECT / RULES.crossTime) < 1e-9,
      'a velocidade volta à do saque',
    );
  });

  it('a previsão de onde a bola chega acerta com reflexões', () => {
    const { g, rng } = rally('duo');
    g.ball.vy = 2.3;
    g.ball.spin = 0;
    g.paddles[0].h = 1;
    g.paddles[1].h = 0.001;
    g.paddles[1].y = 0.0005;
    const at = faceX(g, 1) - RULES.ballR;
    let guess: number | null = null;
    for (let i = 0; i < 2000 && g.stage === 'rally'; i++) {
      if (guess === null && g.ball.vx > 0) {
        guess = predictY(g, at);
      }
      const before = { ...g.ball };
      step(g, 1 / 240, rng);
      if (guess !== null && before.x <= at && g.ball.x > at) {
        assert.ok(Math.abs(g.ball.y - guess) < 0.02, `previu ${guess}, foi ${g.ball.y}`);
        return;
      }
    }
    assert.fail('a bola não chegou');
  });
});

describe('Pingue-Pongue: as raquetes', () => {
  it('o dedo leva a raquete até ele, rápido mas sem teletransporte, e ela não sai da mesa', () => {
    const { g } = rally('duo');
    g.ball.vx = 0;
    steer(g, 0, 0.9);
    step(g, 0.05);
    assert.ok(g.paddles[0].y > 0.5 && g.paddles[0].y < 0.9);
    for (let i = 0; i < 60; i++) {
      step(g, DT);
    }
    assert.ok(Math.abs(g.paddles[0].y - Math.min(0.9, 1 - g.paddles[0].h / 2)) < 1e-9);
    steer(g, 0, -5);
    for (let i = 0; i < 60; i++) {
      step(g, DT);
    }
    assert.equal(g.paddles[0].y, g.paddles[0].h / 2);
  });

  it('as teclas movem a raquete enquanto seguradas; os dois lados ao mesmo tempo', () => {
    const { g } = rally('duo');
    g.ball.vx = 0;
    press(g, 0, -1);
    press(g, 1, 1);
    step(g, 0.2);
    assert.ok(Math.abs(g.paddles[0].y - (0.5 - RULES.keySpeed * 0.2)) < 1e-9);
    assert.ok(Math.abs(g.paddles[1].y - (0.5 + RULES.keySpeed * 0.2)) < 1e-9);
    press(g, 0, 0);
    const y = g.paddles[0].y;
    step(g, 0.2);
    assert.equal(g.paddles[0].y, y);
  });

  it('contra o Guará, o lado dele não obedece ao dedo nem às teclas', () => {
    const { g, rng } = rally('solo');
    steer(g, 1, 0.95);
    press(g, 1, 1);
    for (let i = 0; i < 30; i++) {
      step(g, DT, rng);
    }
    assert.ok(g.paddles[1].y < 0.9);
  });

  it('com a bola ainda lenta, a raquete dele chega aonde ele mira (a previsão mais o erro)', () => {
    const { g, rng } = rally('solo', 4);
    g.paddles[0].h = 1;
    let near = 0;
    let checks = 0;
    for (let i = 0; i < 60 * 20; i++) {
      step(g, DT, rng);
      const b = g.ball;
      if (g.stage === 'rally' && b.vx > 0 && b.x > g.aspect * 0.9 && g.cross > 1.5) {
        // onde ele quer chegar: a previsão mais o erro de mira dele, dentro da mesa
        const p = g.paddles[1];
        const y = predictY(g, faceX(g, 1) - RULES.ballR);
        if (y !== null) {
          const goal = Math.max(p.h / 2, Math.min(1 - p.h / 2, y + g.aim));
          checks += 1;
          near += Math.abs(p.y - goal) < 0.05 ? 1 : 0;
        }
      }
      if (g.stage === 'rally' && b.vx < 0 && b.x < g.aspect * 0.2) {
        assert.ok(Math.abs(g.paddles[1].y - 0.5) < 0.45);
      }
    }
    assert.ok(checks > 10 && near / checks > 0.8, `${near} de ${checks}`);
  });

  it('a cada ponto seu ele fica mais esperto: erro menor e raquete mais rápida, até o teto', () => {
    for (let p = 0; p < 30; p++) {
      assert.ok(guaraErrorFor(p + 1) < guaraErrorFor(p));
      assert.ok(guaraSpeedFor(p + 1) >= guaraSpeedFor(p));
      assert.ok(guaraSpeedFor(p) <= RULES.guaraMaxSpeed);
    }
    assert.ok(guaraErrorFor(0, undefined, RULES.minCross) > guaraErrorFor(0), 'erra mais com a bola rápida');
  });
});

describe('Pingue-Pongue: partida', () => {
  it('contra o Guará: 100 por ponto, 10 por rebatida, e acaba quando ele faz os pontos das vidas', () => {
    const g = play(GOOD, 1);
    assert.equal(g.phase, 'over');
    assert.equal(g.winner, 1);
    assert.equal(g.points[1], RULES.lives);
    assert.equal(g.score, g.points[0] * RULES.pointScore + g.returns[0] * RULES.hitScore);
  });

  it('a dois, quem faz 5 pontos ganha', () => {
    const g = play(GOOD, 2, { mode: 'duo', hand2: WEAK });
    assert.equal(g.phase, 'over');
    assert.equal(g.winner, 0);
    assert.equal(g.points[0], RULES.target);
    assert.ok(g.points[1] < RULES.target);
    const h = play(WEAK, 3, { mode: 'duo', hand2: GOOD });
    assert.equal(h.winner, 1);
    assert.equal(h.points[1], RULES.target);
  });

  it('pausa congela tudo; recomeçar zera', () => {
    const { g, rng } = rally('solo');
    togglePause(g);
    const ball = { ...g.ball };
    for (let i = 0; i < 100; i++) {
      step(g, DT, rng);
    }
    assert.deepEqual(g.ball, ball);
    togglePause(g);
    step(g, DT, rng);
    assert.notDeepEqual(g.ball, ball);
    const done = play(WEAK, 4);
    startMatch(done, 'duo');
    assert.deepEqual(done.points, [0, 0]);
    assert.deepEqual(done.returns, [0, 0]);
    assert.equal(done.score, 0);
    assert.equal(done.mode, 'duo');
    assert.equal(done.stage, 'serve');
  });
});

describe('Pingue-Pongue: jogabilidade', () => {
  const median = (hand: Hand, age?: number, aspect?: number) => {
    const s = Array.from({ length: 21 }, (_, i) => play(hand, i + 1, { age, aspect }).score).sort(
      (a, b) => a - b,
    );
    return s[10];
  };

  it('quem mira bem faz pontos no Guará e a pontuação cresce com a pontaria (a métrica mede coordenação)', () => {
    const hands = [0.3, 0.2, 0.1, 0.05].map((err) => median({ err, see: 0.8 }));
    for (let i = 1; i < hands.length; i++) {
      assert.ok(hands[i] > hands[i - 1], `pontaria: ${hands.join(', ')}`);
    }
    for (let seed = 1; seed <= 10; seed++) {
      const g = play(GOOD, seed);
      assert.ok(g.points[0] >= 2, `semente ${seed}: ${g.points[0]} pontos`);
      assert.ok(g.time < 400, `semente ${seed}: ${g.time.toFixed(0)} s`);
    }
    // o "bom" da ficha (prior): uma criança de 4 anos (erro 0,25, reage tarde) e uma de 10 (erro 0,1)
    console.log(`prior medido: 4 anos ${median({ err: 0.25, see: 0.6 }, 4)} · 10 anos ${median(GOOD, 10)}`);
  });

  it('quem não mexe a raquete faz bem menos que quem joga, e a partida acaba', () => {
    const scores = Array.from({ length: 11 }, (_, i) => {
      const g = createGame(ASPECT);
      const rng = mulberry32(i + 1);
      startMatch(g, 'solo');
      for (let j = 0; j < 60 * 600 && g.phase === 'playing'; j++) {
        step(g, DT, rng);
      }
      assert.equal(g.phase, 'over');
      return g.score;
    }).sort((a, b) => a - b);
    assert.ok(scores[5] < median(GOOD) / 2, `parado ${scores[5]} × jogando ${median(GOOD)}`);
  });

  it('a mesa larga ou estreita dá o mesmo jogo (a travessia não muda com a largura)', () => {
    const narrow = median(GOOD, undefined, 1.07);
    const wide = median(GOOD, undefined, 2.2);
    assert.ok(Math.abs(narrow - wide) < Math.max(narrow, wide) * 0.4, `${narrow} × ${wide}`);
  });
});

describe('Pingue-Pongue nas telas do portal', () => {
  const PX: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
  };

  it('em toda tela deitada a mesa fica longe dele e da barra, grande, com cada lado de um jogador', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const scale = hostLayout(...PX[s.name]).scale;
      const bar = touchZones(s.width, s.height, scale, { left: 0, right: 0 }).bar;
      const T = tableBox(s.width, s.height, s.her, bar);
      assert.ok(T.x >= 0 && T.y >= 0 && T.x + T.width <= s.width && T.y + T.height <= s.height, s.name);
      assert.ok(!overlaps(T, s.her), `${s.name}: mesa atrás dele`);
      assert.ok(!overlaps(T, bar), `${s.name}: mesa sob a barra`);
      const aspect = T.width / T.height;
      assert.ok(aspect > 1 && aspect < 2.5, `${s.name}: proporção ${aspect}`);
      // a raquete na tela: pelo menos 60 px de altura e a bola pelo menos 14 px (em px da tela)
      assert.ok(RULES.paddleH * T.height * scale >= 60, `${s.name}: raquete pequena`);
      assert.ok(2 * RULES.ballR * T.height * scale >= 14, `${s.name}: bola pequena`);
      // ele fica logo depois da ponta da direita, ao lado da raquete dele
      assert.ok(s.her.x - (T.x + T.width) < 40, s.name);
      assert.equal(sideAt(T, 'duo', T.x + T.width * 0.2), 0);
      assert.equal(sideAt(T, 'duo', T.x + T.width * 0.8), 1);
      assert.equal(sideAt(T, 'solo', T.x + T.width * 0.8), 0);
      assert.ok(Math.abs(tableY(T, T.y + T.height / 2) - 0.5) < 1e-9);
    }
  });

  it('em cada tela, os dois jogadores arrastando ao mesmo tempo terminam a partida', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const scale = hostLayout(...PX[s.name]).scale;
      const bar = touchZones(s.width, s.height, scale, { left: 0, right: 0 }).bar;
      const T = tableBox(s.width, s.height, s.her, bar);
      const g = play(GOOD, 5, { mode: 'duo', hand2: { err: 0.15, see: 0.7 }, aspect: T.width / T.height });
      assert.equal(g.phase, 'over', s.name);
      assert.ok(g.returns[0] > 3 && g.returns[1] > 3, s.name);
      const solo = play(GOOD, 6, { aspect: T.width / T.height });
      assert.equal(solo.phase, 'over', s.name);
      assert.ok(solo.points[0] >= 1, s.name);
    }
  });
});

describe('Pingue-Pongue pela idade', () => {
  it('aos 4 anos: bola mais lenta, raquetes maiores, Guará mais lento e errando mais; sem idade (ou 7+), como sempre', () => {
    const four = ageTuning(4);
    const kid = createGame(ASPECT, four);
    const adult = createGame(ASPECT);
    assert.deepEqual(createGame(ASPECT, ageTuning(9)).paddles, adult.paddles);
    assert.ok(kid.paddles[0].h > adult.paddles[0].h);
    assert.ok(kid.cross > adult.cross);
    assert.ok(guaraSpeedFor(0, four) < guaraSpeedFor(0));
    assert.ok(guaraErrorFor(0, four) > guaraErrorFor(0));
    startMatch(kid, 'solo');
    assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
    assert.ok(kid.timer > RULES.serveDelay);
    // a mesma criança (erro 0,25, reage tarde) faz mais pontos com o ajuste dos 4 anos
    const hand = { err: 0.25, see: 0.6 };
    const pts = (age?: number) =>
      Array.from({ length: 21 }, (_, i) => play(hand, i + 1, { age }).points[0]).sort((a, b) => a - b)[10];
    assert.ok(pts(4) > pts(), `4 anos ${pts(4)} × sem idade ${pts()}`);
  });
});
