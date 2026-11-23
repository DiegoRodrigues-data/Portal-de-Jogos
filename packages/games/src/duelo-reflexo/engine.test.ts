// Testes do motor do Duelo de Reflexo. Rodar com `npm test`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning } from '../shared/age';

import { arenaLayout, Box } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { PORTAL_SCREENS } from '../shared/screens';
import {
  averageReaction,
  bluffChanceAt,
  createGame,
  duelLayout,
  duelLayoutOn,
  EngineEvent,
  Game,
  herBaseAt,
  herReactionAt,
  planBluffs,
  pointsFor,
  press,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';

const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, width: 360, height: 525 } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, width: 360, height: 525 } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, width: 360, height: 525 } },
];
const DT = 1 / 60;
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const kinds = (g: Game) => g.events.map((e) => e.kind);

/** Anda até o sinal aparecer (sem apertar nada). */
const untilSignal = (g: Game, rng: () => number = mulberry32(99)) => {
  for (let i = 0; i < 6000 && g.phase === 'playing' && g.stage !== 'signal'; i++) {
    step(g, DT, rng);
  }
  assert.equal(g.stage, 'signal');
};

/** Partida começada num duelo qualquer, com a espera já armada. */
const playing = (seed: number, duel = 1) => {
  const g = createGame();
  const rng = mulberry32(seed);
  startMatch(g, rng);
  g.duel = duel;
  return { g, rng };
};

/**
 * Piloto: só olha o sinal (blefes não mudam nada para ele) e aperta `reaction` s depois.
 * Para ao chegar em `target` duelos ganhos ou no fim do jogo.
 */
function pilot(reaction: number, seed: number, target = Infinity) {
  const g = createGame();
  const rng = mulberry32(seed);
  startMatch(g, rng);
  const bluffs: EngineEvent[] = [];
  for (let i = 0; i < 2_000_000 && g.phase === 'playing' && g.won < target; i++) {
    step(g, DT, rng);
    bluffs.push(...g.events.filter((e) => e.kind === 'bluff'));
    g.events.length = 0;
    if (g.stage === 'signal' && g.clock >= reaction) {
      press(g);
    }
  }
  return { g, bluffs };
}

describe('Duelo de Reflexo: o sinal', () => {
  it('vem uma vez só, depois de uma espera dentro dos limites', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { g, rng } = playing(seed);
      const wait = g.timer;
      assert.ok(wait >= RULES.waitMin && wait <= RULES.waitMax, `espera ${wait}`);
      untilSignal(g, rng);
      assert.ok(Math.abs(g.waited - wait) <= DT + 1e-9);
      assert.equal(kinds(g).filter((k) => k === 'signal').length, 1);
    }
  });

  it('a espera dos dois extremos do sorteio fica nos limites', () => {
    const low = createGame();
    startMatch(low, () => 0);
    assert.equal(low.timer, RULES.waitMin);
    const high = createGame();
    startMatch(high, () => 0.999999);
    assert.ok(high.timer <= RULES.waitMax && high.timer > RULES.waitMax - 0.01);
  });

  it('a espera muda de um duelo para outro', () => {
    const waits = new Set<number>();
    for (let seed = 1; seed <= 30; seed++) {
      waits.add(playing(seed).g.timer);
    }
    assert.ok(waits.size > 20);
  });
});

describe('Duelo de Reflexo: queimar a largada', () => {
  it('apertar na espera perde o duelo e nunca vira sinal', () => {
    const { g, rng } = playing(3);
    step(g, DT, rng);
    const before = g.timer;
    press(g);
    assert.equal(g.stage, 'result');
    assert.equal(g.last?.outcome, 'early');
    assert.equal(g.last?.you, null);
    assert.equal(g.last?.earlyBy, before);
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.won, 0);
    assert.ok(g.events.some((e) => e.kind === 'lost' && e.outcome === 'early'));
    assert.ok(!kinds(g).includes('signal'));
  });

  it('apertar no blefe também perde, e é contado como blefe', () => {
    const g = createGame();
    startMatch(g, mulberry32(1));
    g.duel = 5;
    g.bluffs = [{ at: 0.1, move: 'wink' }];
    g.timer = 2;
    g.waited = 0;
    for (let t = 0; t < 0.12; t += DT) {
      step(g, DT);
    }
    assert.ok(kinds(g).includes('bluff'));
    assert.ok(g.bluffTtl > 0);
    assert.equal(g.stage, 'wait');
    press(g);
    assert.equal(g.last?.outcome, 'bluff');
    assert.equal(g.lives, RULES.lives - 1);
  });

  it('apertar logo depois de o blefe sumir é largada queimada comum', () => {
    const g = createGame();
    startMatch(g, mulberry32(1));
    g.bluffs = [{ at: 0.05, move: 'nod' }];
    g.timer = 3;
    g.waited = 0;
    for (let t = 0; t < 0.05 + RULES.bluffShow + 0.1; t += DT) {
      step(g, DT);
    }
    assert.equal(g.bluffTtl, 0);
    press(g);
    assert.equal(g.last?.outcome, 'early');
  });

  it('reação abaixo do mínimo humano é chute: perde e não entra no recorde', () => {
    const { g, rng } = playing(4);
    untilSignal(g, rng);
    g.clock = RULES.minReaction / 2;
    press(g);
    assert.equal(g.last?.outcome, 'guess');
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.bestReaction, null);
  });
});

describe('Duelo de Reflexo: blefes', () => {
  it('não há blefe no primeiro duelo, por mais sorte que dê', () => {
    assert.equal(bluffChanceAt(1), 0);
    for (let wait = RULES.waitMin; wait <= RULES.waitMax; wait += 0.25) {
      assert.deepEqual(
        planBluffs(1, wait, () => 0),
        [],
      );
    }
    assert.ok(bluffChanceAt(RULES.bluffFromDuel) > 0);
    assert.ok(planBluffs(RULES.bluffFromDuel, RULES.waitMin, () => 0).length > 0);
  });

  it('a chance cresce e respeita o teto', () => {
    for (let d = RULES.bluffFromDuel; d < 200; d++) {
      assert.ok(bluffChanceAt(d + 1) >= bluffChanceAt(d));
      assert.ok(bluffChanceAt(d) <= RULES.bluffMaxChance);
    }
  });

  it('o blefe sai só às vezes, sempre dentro da janela, longe do sinal e sem colar no outro', () => {
    assert.ok(RULES.bluffGap > RULES.bluffShow, 'o aviso falso tem de sumir antes do sinal');
    const rng = mulberry32(11);
    let withBluff = 0;
    let total = 0;
    for (let i = 0; i < 4000; i++) {
      const wait = RULES.waitMin + rng() * (RULES.waitMax - RULES.waitMin);
      const bluffs = planBluffs(2 + (i % 12), wait, rng);
      total += 1;
      withBluff += bluffs.length > 0 ? 1 : 0;
      assert.ok(bluffs.length <= RULES.maxBluffs);
      bluffs.forEach((b, j) => {
        assert.ok(b.at >= RULES.bluffMinAt - 1e-9, `cedo demais: ${b.at}`);
        assert.ok(b.at <= wait - RULES.bluffGap + 1e-9, `perto do sinal: ${b.at} de ${wait}`);
        assert.ok(b.move === 'wink' || b.move === 'nod');
        if (j > 0) {
          assert.ok(b.at - bluffs[j - 1].at > 0.3, 'dois blefes colados');
        }
      });
    }
    assert.ok(withBluff > total * 0.2 && withBluff < total * 0.9, `${withBluff} de ${total}`);
  });

  it('blefe nunca conta como sinal: o relógio não anda e ela não reage', () => {
    let seen = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const g = createGame();
      const rng = mulberry32(seed);
      startMatch(g, rng);
      g.duel = 10;
      g.bluffs = planBluffs(10, g.timer, rng);
      const expected = g.bluffs.length;
      const wait = g.timer;
      let bluffs = 0;
      while (g.stage === 'wait') {
        step(g, DT, rng);
        if (g.stage === 'wait') {
          assert.equal(g.clock, 0);
          assert.ok(!kinds(g).includes('signal'));
          assert.ok(!kinds(g).includes('lost'), 'ela reagiu antes do sinal');
        }
        bluffs += kinds(g).filter((k) => k === 'bluff').length;
        g.events.length = 0;
      }
      assert.equal(bluffs, expected);
      assert.equal(g.stage, 'signal');
      assert.equal(g.bluffTtl, 0);
      assert.ok(Math.abs(g.waited - wait) <= DT + 1e-9);
      seen += bluffs;
    }
    assert.ok(seen > 0);
  });
});

describe('Duelo de Reflexo: o relógio', () => {
  it('mede o tempo desde o sinal, com quadros de qualquer tamanho', () => {
    for (const steps of [[0.05, 0.05, 0.05, 0.05], [1 / 60, 1 / 30, 0.1, 0.05], [0.2]]) {
      const { g, rng } = playing(5);
      untilSignal(g, rng);
      g.her = 10;
      for (const dt of steps) {
        step(g, dt, rng);
      }
      press(g);
      const sum = steps.reduce((a, b) => a + b, 0);
      assert.equal(g.last?.outcome, 'won');
      assert.ok(Math.abs(g.last!.you! - sum) < 1e-9);
    }
  });

  it('a sobra do quadro em que o sinal apareceu não conta contra você', () => {
    const { g, rng } = playing(6);
    step(g, g.timer + 0.5, rng);
    assert.equal(g.stage, 'signal');
    assert.equal(g.clock, 0);
  });

  it('soma o tempo desde o último quadro ao aperto', () => {
    const { g, rng } = playing(7);
    untilSignal(g, rng);
    g.her = 10;
    step(g, 0.2, rng);
    press(g, 0.007);
    assert.ok(Math.abs(g.last!.you! - 0.207) < 1e-9);
  });

  it('um atraso negativo do relógio do navegador não diminui o tempo', () => {
    const { g, rng } = playing(7);
    untilSignal(g, rng);
    g.her = 10;
    step(g, 0.2, rng);
    press(g, -1);
    assert.ok(Math.abs(g.last!.you! - 0.2) < 1e-9);
  });

  it('entre dois quadros, depois do tempo dela, quem ganhou foi ela', () => {
    const { g, rng } = playing(8);
    untilSignal(g, rng);
    g.her = 0.3;
    step(g, 0.29, rng);
    press(g, 0.02);
    assert.equal(g.last?.outcome, 'slow');
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(Math.abs(g.last!.you! - 0.31) < 1e-9);
  });

  it('guarda a melhor reação da partida', () => {
    const { g, rng } = playing(9);
    const times = [0.3, 0.25, 0.4];
    for (const t of times) {
      untilSignal(g, rng);
      g.her = 10;
      step(g, t, rng);
      press(g);
      while (g.stage === 'result') {
        step(g, DT, rng);
      }
    }
    assert.ok(Math.abs(g.bestReaction! - Math.min(...times)) < 1e-9);
  });
});

describe('Duelo de Reflexo: dificuldade', () => {
  it('começa folgada, cai a cada duelo e nunca passa do piso', () => {
    assert.ok(herReactionAt(1, () => 0) >= 0.6);
    assert.ok(herReactionAt(1, () => 0.999) <= 0.7);
    const rng = mulberry32(12);
    for (let d = 1; d < 500; d++) {
      assert.ok(herBaseAt(d + 1) <= herBaseAt(d));
      assert.ok(herBaseAt(d) >= RULES.herFloor);
      for (const r of [() => 0, () => 0.999999, rng]) {
        const her = herReactionAt(d, r);
        assert.ok(her >= RULES.herFloor, `duelo ${d}: ${her}`);
        assert.ok(her <= herBaseAt(d) + RULES.herJitter);
      }
    }
    assert.equal(herBaseAt(1000), RULES.herFloor);
  });

  it('o duelo armado usa a reação do número atual, com variação', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 20; seed++) {
      const { g } = playing(seed);
      assert.ok(g.her >= herBaseAt(1) && g.her <= herBaseAt(1) + RULES.herJitter);
      seen.add(g.her);
    }
    assert.ok(seen.size > 10);
  });
});

describe('Duelo de Reflexo: o duelo', () => {
  it('ganhar dá ponto, bônus por tempo curto e os tempos dos dois', () => {
    const { g, rng } = playing(13);
    untilSignal(g, rng);
    g.events.length = 0;
    g.her = 0.5;
    step(g, 0.25, rng);
    press(g);
    assert.equal(g.won, 1);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.score, pointsFor(0.25));
    assert.ok(pointsFor(0.25) > RULES.pointsPerWin);
    assert.ok(g.events.some((e) => e.kind === 'won' && e.her === 0.5));
    assert.equal(g.last?.her, 0.5);
    assert.ok(Math.abs(g.last!.you! - 0.25) < 1e-9);
  });

  it('o bônus cresce com a rapidez e nunca é negativo', () => {
    assert.ok(pointsFor(0.2) > pointsFor(0.3));
    assert.ok(pointsFor(0.3) > pointsFor(0.5));
    assert.equal(pointsFor(RULES.bonusFrom + 1), RULES.pointsPerWin);
  });

  it('se você não aperta, ela ganha na hora dela, e o aperto atrasado ainda mostra o seu tempo', () => {
    const { g, rng } = playing(14);
    untilSignal(g, rng);
    g.events.length = 0;
    const her = g.her;
    for (let t = 0; t < her + 2 * DT && g.stage === 'signal'; t += DT) {
      step(g, DT, rng);
    }
    assert.equal(g.last?.outcome, 'slow');
    assert.equal(g.last?.you, null);
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(kinds(g).includes('lost'));
    step(g, 0.1, rng);
    const clock = g.clock;
    press(g);
    assert.ok(Math.abs(g.last!.you! - clock) < 1e-9);
    assert.equal(g.lives, RULES.lives - 1, 'o aperto atrasado não custa outra vida');
    const first = g.last!.you;
    step(g, 0.1, rng);
    press(g);
    assert.equal(g.last!.you, first, 'só o primeiro aperto vale');
  });

  it('aperto repetido depois de ganhar é ignorado', () => {
    const { g, rng } = playing(15);
    untilSignal(g, rng);
    g.her = 1;
    step(g, 0.3, rng);
    press(g);
    const snapshot = { ...g.last };
    const score = g.score;
    step(g, 0.05, rng);
    press(g);
    assert.deepEqual(g.last, snapshot);
    assert.equal(g.score, score);
    assert.equal(g.lives, RULES.lives);
  });

  it('o resultado fica na tela e depois vem o próximo duelo, mais difícil', () => {
    const { g, rng } = playing(16);
    untilSignal(g, rng);
    g.her = 1;
    step(g, 0.3, rng);
    press(g);
    assert.equal(g.duel, 1);
    for (let t = 0; t < RULES.afterWin - 0.1; t += DT) {
      step(g, DT, rng);
    }
    assert.equal(g.stage, 'result');
    for (let t = 0; t < 0.2; t += DT) {
      step(g, DT, rng);
    }
    assert.equal(g.stage, 'wait');
    assert.equal(g.duel, 2);
    assert.ok(g.her <= herBaseAt(2) + RULES.herJitter);
    assert.equal(g.clock, 0);
  });

  it('sem vidas acaba, mas só depois de mostrar os tempos do último duelo', () => {
    const { g, rng } = playing(17);
    for (let life = RULES.lives; life > 0; life--) {
      assert.equal(g.stage, 'wait');
      assert.equal(g.lives, life);
      step(g, DT, rng);
      press(g);
      assert.equal(g.stage, 'result');
      if (life === 1) {
        assert.equal(g.phase, 'playing', 'os tempos ainda estão na tela');
        assert.equal(g.lives, 0);
      }
      for (let t = 0; t < RULES.afterLoss + 0.1; t += DT) {
        step(g, DT, rng);
      }
    }
    assert.equal(g.phase, 'over');
    assert.equal(kinds(g).filter((k) => k === 'over').length, 1);
    assert.equal(g.history.length, RULES.lives);
    const lives = g.lives;
    press(g);
    step(g, 1, rng);
    assert.equal(g.lives, lives);
    assert.equal(kinds(g).filter((k) => k === 'over').length, 1);
  });

  it('recomeçar zera a partida', () => {
    const { g, rng } = playing(18);
    step(g, DT, rng);
    press(g);
    startMatch(g, rng);
    assert.equal(g.phase, 'playing');
    assert.equal(g.stage, 'wait');
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.duel, 1);
    assert.equal(g.won, 0);
    assert.equal(g.score, 0);
    assert.deepEqual(g.history, []);
    assert.equal(g.last, null);
    assert.ok(kinds(g).includes('start'));
  });

  it('apertar antes de começar não faz nada', () => {
    const g = createGame();
    press(g);
    step(g, 1);
    assert.equal(g.phase, 'start');
    assert.equal(g.lives, RULES.lives);
    assert.deepEqual(g.events, []);
  });
});

describe('Duelo de Reflexo: pausa', () => {
  it('congela a espera, e apertar pausado não queima a largada', () => {
    const { g, rng } = playing(19);
    step(g, DT, rng);
    const timer = g.timer;
    togglePause(g, rng);
    assert.equal(g.phase, 'paused');
    step(g, 5, rng);
    press(g);
    assert.equal(g.timer, timer);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.stage, 'wait');
    togglePause(g, rng);
    assert.equal(g.phase, 'playing');
    assert.equal(g.timer, timer);
  });

  it('pausar com o sinal na tela refaz a espera do mesmo duelo, sem custo', () => {
    const { g, rng } = playing(20);
    untilSignal(g, rng);
    step(g, 0.1, rng);
    togglePause(g, rng);
    assert.equal(g.stage, 'wait');
    assert.equal(g.clock, 0);
    assert.ok(g.timer >= RULES.waitMin);
    assert.equal(g.duel, 1);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.history.length, 0);
    togglePause(g, rng);
    untilSignal(g, rng);
  });

  it('pausar no resultado mantém o resultado', () => {
    const { g, rng } = playing(21);
    step(g, DT, rng);
    press(g);
    const timer = g.timer;
    togglePause(g, rng);
    step(g, 5, rng);
    togglePause(g, rng);
    assert.equal(g.stage, 'result');
    assert.equal(g.timer, timer);
  });
});

describe('Duelo de Reflexo: geometria', () => {
  const screens = [
    ...SCREENS,
    { width: 1280, height: 720, her: { x: 920, y: 195, width: 360, height: 525 } },
  ];

  it('nada sai da tela, fica atrás dela ou embaixo do placar', () => {
    for (const s of screens) {
      const layout = arenaLayout(s.width, s.height, s.her);
      const d = duelLayout(layout.free, s.height, layout.hudBox);
      for (const b of [d.score, d.state, d.bar, d.trigger]) {
        assert.ok(b.width > 300 && b.height > 30, `${s.width}: caixa pequena demais`);
        assert.ok(
          b.x >= layout.free.x && b.x + b.width <= layout.free.x + layout.free.width,
          `${s.width}: fora do espaço livre`,
        );
        assert.ok(b.y >= 0 && b.y + b.height <= s.height, `${s.width}: fora da tela`);
        assert.ok(!overlaps(b, layout.her), `${s.width}: atrás dela`);
        assert.ok(!overlaps(b, layout.hudBox), `${s.width}: embaixo do placar`);
      }
    }
  });

  it('as caixas não se sobrepõem e o espaço do sinal é grande', () => {
    for (const s of screens) {
      const layout = arenaLayout(s.width, s.height, s.her);
      const d = duelLayout(layout.free, s.height, layout.hudBox);
      const boxes = [d.score, d.state, d.bar, d.trigger];
      for (let i = 1; i < boxes.length; i++) {
        assert.ok(boxes[i].y >= boxes[i - 1].y + boxes[i - 1].height - 1e-9);
      }
      assert.ok(d.state.height + d.score.height > s.height * 0.3);
    }
  });
});

describe('Duelo de Reflexo: jogabilidade', () => {
  /** Duelos até ela chegar ao piso. */
  const toFloor = Math.ceil((RULES.herStart - RULES.herFloor) / RULES.herDrop) + 1;
  const AUTOPILOT = 0.2;

  it('o piso dela está acima do tempo do piloto, mesmo errando por um quadro', () => {
    assert.ok(RULES.herFloor > AUTOPILOT + DT);
  });

  it('o piloto de 200 ms ganha muitos duelos nas três telas, ignorando os blefes', () => {
    const target = toFloor + 15;
    for (const s of SCREENS) {
      const layout = arenaLayout(s.width, s.height, s.her);
      duelLayout(layout.free, s.height, layout.hudBox);
      for (let seed = 1; seed <= 10; seed++) {
        const { g, bluffs } = pilot(AUTOPILOT, seed * 31 + s.width + s.her.x, target);
        assert.equal(g.won, target, `${s.width}: só ganhou ${g.won}`);
        assert.equal(g.lives, RULES.lives, 'não perdeu nenhuma vida');
        assert.ok(g.score >= target * RULES.pointsPerWin);
        assert.ok(bluffs.length > 0, 'ela blefou no caminho');
        assert.ok(g.bestReaction! >= AUTOPILOT && g.bestReaction! < AUTOPILOT + 2 * DT);
      }
    }
  });

  it('o piloto de 900 ms perde cedo: não ganha nenhum e acaba em poucos duelos', () => {
    assert.ok(0.9 > herBaseAt(1) + RULES.herJitter);
    for (let seed = 1; seed <= 20; seed++) {
      const { g } = pilot(0.9, seed);
      assert.equal(g.phase, 'over');
      assert.equal(g.won, 0);
      assert.equal(g.history.length, RULES.lives);
    }
  });

  it('a curva aperta aos poucos: um humano de reflexo mediano ganha vários e a partida termina', () => {
    const human = RULES.herFloor + RULES.herJitter + 0.01; // pior que ela em qualquer sorteio do piso
    const wins = Math.floor((RULES.herStart - human - DT) / RULES.herDrop);
    assert.ok(wins >= 5, `curva curta demais: ${wins}`);
    for (let seed = 1; seed <= 20; seed++) {
      const { g } = pilot(human, seed);
      assert.equal(g.phase, 'over', 'não pode durar para sempre');
      assert.ok(g.won >= wins, `ganhou ${g.won} de pelo menos ${wins}`);
      assert.ok(g.won <= toFloor, `ganhou ${g.won}, mais que os ${toFloor} até o piso`);
    }
  });

  it('um duelo dura pouco e a partida tem ritmo', () => {
    const average = (RULES.waitMin + RULES.waitMax) / 2 + RULES.afterWin;
    assert.ok(average < 6, `duelo médio de ${average} s`);
    assert.ok(RULES.afterWin >= 1 && RULES.afterLoss >= RULES.afterWin, 'dá tempo de ler os tempos');
  });
});

describe('Duelo de Reflexo nas telas do portal', () => {
  it('em toda tela (deitada e em pé) a coluna cabe, não fica atrás dela nem sob o placar', () => {
    for (const s of PORTAL_SCREENS) {
      const l = arenaLayout(s.width, s.height, s.her);
      const d = duelLayoutOn(l.arena.width, s.height, l.her, l.free, l.hudBox);
      const boxes = [d.score, d.state, d.bar, d.trigger];
      boxes.forEach((b, i) => {
        assert.ok(b.width > 300 && b.height > 30, `${s.name}: caixa pequena demais`);
        assert.ok(
          b.x >= 0 && b.x + b.width <= l.arena.width && b.y >= 0 && b.y + b.height <= s.height,
          `${s.name}: fora da tela`,
        );
        assert.ok(!overlaps(b, l.her), `${s.name}: atrás dela`);
        assert.ok(!overlaps(b, l.hudBox), `${s.name}: embaixo do placar`);
        if (i > 0) {
          assert.ok(b.y >= boxes[i - 1].y + boxes[i - 1].height - 1e-9, `${s.name}: caixas sobrepostas`);
        }
      });
      assert.ok(
        d.state.height + d.score.height > Math.min(s.height, l.her.y) * 0.3,
        `${s.name}: espaço do sinal pequeno`,
      );
    }
  });

  it('jogável por toque: um toque de 400 ms ganha os primeiros duelos e a média de reação vai para a telemetria', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { g } = pilot(0.4, seed);
      assert.equal(g.phase, 'over');
      assert.ok(g.won >= 4, `semente ${seed}: ganhou ${g.won}`);
      const avg = averageReaction(g);
      assert.ok(avg !== null && avg >= 0.4 && avg < 0.4 + 2 * DT, `média ${avg}`);
      // o piloto só aperta no sinal: os duelos perdidos por lentidão não têm tempo medido
      assert.equal(g.reactions.length, g.won);
    }
  });

  it('sem nenhuma reação medida, a média é nula; recomeçar limpa as reações', () => {
    const g = createGame();
    startMatch(g, mulberry32(1));
    assert.equal(averageReaction(g), null);
    untilSignal(g);
    g.clock = 0.3;
    press(g);
    assert.equal(g.reactions.length, 1);
    startMatch(g, mulberry32(2));
    assert.equal(g.reactions.length, 0);
  });
});

describe('Duelo de Reflexo pela idade', () => {
  it('aos 4 anos ela reage mais devagar e o resultado fica mais tempo na tela; o seu tempo medido não muda; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(herBaseAt(1), RULES.herStart);
    assert.equal(herBaseAt(1, ageTuning(8)), RULES.herStart);
    assert.ok(herBaseAt(1, four) >= RULES.herStart * 1.4);
    assert.ok(herBaseAt(1000, four) > RULES.herFloor * 1.4, 'o piso também sobe');
    assert.ok(herBaseAt(1, ageTuning(6)) > herBaseAt(1) && herBaseAt(1, ageTuning(6)) < herBaseAt(1, four));
    // o mesmo duelo (mesma espera sorteada), o mesmo aperto 0,7 s depois do sinal
    const play = (tuning?: ReturnType<typeof ageTuning>) => {
      const g = createGame(tuning);
      startMatch(g, mulberry32(3));
      while (g.stage === 'wait') {
        step(g, 0.01);
      }
      for (let t = 0; t < 0.7 - 1e-9 && g.stage === 'signal'; t += 0.01) {
        step(g, 0.01);
      }
      press(g);
      return g;
    };
    const adult = play();
    const kid = play(four);
    assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
    assert.equal(adult.last!.outcome, 'slow', 'sem idade, 700 ms perde dela');
    assert.equal(kid.last!.outcome, 'won', 'aos 4 anos, 700 ms ganha dela');
    assert.ok(Math.abs(kid.last!.you! - 0.7) < 0.02, `tempo medido ${kid.last!.you}`);
    assert.ok(kid.timer > adult.timer, 'o resultado fica mais tempo na tela');
  });
});
