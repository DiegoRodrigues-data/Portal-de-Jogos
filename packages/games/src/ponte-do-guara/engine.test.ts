// Testes do motor da Ponte do Guará.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import { ageTuning, type AgeTuning } from '../shared/age';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import { hostLayout, LANDSCAPE_SCREENS, touchZones } from '../shared/screens';
import {
  beginStroke,
  buildStage,
  buttonAt,
  clearStrokes,
  createGame,
  endStroke,
  EngineEvent,
  extendStroke,
  Game,
  go,
  inkSavedPct,
  makeSpec,
  Point,
  resizeGame,
  RULES,
  setButtons,
  slackFor,
  Stage,
  startMatch,
  step,
  togglePause,
  undo,
  WalkerState,
} from './engine';

const DT = 1 / 60;
type Screen = { name: string; width: number; height: number; her: Box };
const NOTEBOOK: Screen = LANDSCAPE_SCREENS[1];

function newGame(screen: Screen = NOTEBOOK, tuning?: AgeTuning, seed = 1): Game {
  const l = arenaLayout(screen.width, screen.height, screen.her);
  const g = createGame(l.arena.width, l.arena.height, herBody(l.her), l.hudBox, tuning);
  startMatch(g, mulberry32(seed));
  g.events.length = 0;
  return g;
}

/** Arrasta o dedo por `pts`, de 5 em 5 px, e solta. */
function drawLine(g: Game, pts: Point[]) {
  assert.ok(beginStroke(g, pts[0].x, pts[0].y), 'não começou o traço');
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5));
    for (let k = 1; k <= n; k++) {
      extendStroke(g, a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n);
    }
  }
  endStroke(g);
}

/** Aperta IR e roda até o resultado. */
function walkOut(g: Game): { state: WalkerState; events: EngineEvent[] } {
  assert.ok(go(g));
  const events: EngineEvent[] = [];
  for (let i = 0; i < 60 * 60 && g.mode === 'walk'; i++) {
    step(g, DT);
    events.push(...g.events);
    g.events.length = 0;
  }
  return { state: g.walker.state, events };
}

/** Deixa o "chegou!"/"caiu!" terminar. */
function settle(g: Game): EngineEvent[] {
  const events: EngineEvent[] = [];
  for (let i = 0; i < 600 && g.mode === 'result' && g.phase === 'playing'; i++) {
    step(g, DT);
    events.push(...g.events);
    g.events.length = 0;
  }
  return events;
}

/** A ponte certa: reta de borda a borda, ou duas rampas apoiadas no cupinzeiro. */
function bridge(s: Stage, wobble = 0, short = 0): Point[][] {
  const a = { x: s.leftEdge - 10, y: s.leftY - 2 };
  const b = { x: s.rightEdge + 10 - short, y: s.rightY - 2 };
  const wavy = (p: Point, q: Point): Point[] => {
    if (wobble === 0) {
      return [p, q];
    }
    // traço tremido: gasta mais tinta (o tremor acompanha o tamanho do traço, como a mão)
    const out: Point[] = [p];
    const n = 8;
    const amp = wobble * Math.min(1, Math.hypot(q.x - p.x, q.y - p.y) / 240);
    for (let k = 1; k < n; k++) {
      out.push({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n + (k % 2 ? -amp : 0) });
    }
    out.push(q);
    return out;
  };
  if (s.pillar) {
    const m = s.pillar;
    return [wavy(a, { x: m.x + 4, y: m.y - 2 }), wavy({ x: m.x + m.width - 4, y: m.y - 2 }, b)];
  }
  return [wavy(a, b)];
}

/** Piloto: faz a ponte de cada fase e anda, até o fim da partida. */
function play(g: Game, choose: (g: Game, stage: number) => { wobble: number; short: number }) {
  for (let guard = 0; guard < 60 && g.phase === 'playing'; guard++) {
    if (g.mode === 'draw') {
      clearStrokes(g);
      const how = choose(g, g.level);
      for (const line of bridge(g.stage, how.wobble, how.short)) {
        drawLine(g, line);
      }
      walkOut(g);
    }
    settle(g);
  }
  return g;
}

const goodPilot = () => ({ wobble: 0, short: 0 });

describe('Ponte do Guará', () => {
  it('começa na fase 1, com três corações, tinta cheia e o Guará parado na ribanceira', () => {
    const g = newGame();
    assert.equal(g.phase, 'playing');
    assert.equal(g.level, 1);
    assert.equal(g.lives, RULES.lives);
    assert.equal(g.ink, g.stage.inkMax);
    assert.equal(g.walker.state, 'idle');
    assert.ok(g.walker.x < g.stage.leftEdge);
    assert.equal(g.walker.y, g.stage.leftY);
    // parado, ele não anda sozinho
    step(g, 1);
    assert.equal(g.walker.state, 'idle');
  });

  it('a tinta é limitada: o traço para quando ela acaba', () => {
    const g = newGame();
    const y = g.stage.leftY - 100;
    drawLine(g, [
      { x: 20, y },
      { x: g.width - 20, y },
      { x: 20, y: y - 50 },
    ]);
    assert.ok(g.events.some((e) => e.kind === 'inkOut'));
    assert.equal(g.strokes.length, 1);
    assert.ok(Math.abs(g.strokes[0].length - g.stage.inkMax) < 1e-6);
    assert.ok(g.ink < 1e-6);
    assert.equal(beginStroke(g, 100, 100), false, 'sem tinta não começa outro');
  });

  it('desfazer apaga o último traço e devolve a tinta; um toque sem arrastar não vira traço', () => {
    const g = newGame();
    const full = g.ink;
    drawLine(g, [
      { x: 300, y: 450 },
      { x: 400, y: 450 },
    ]);
    drawLine(g, [
      { x: 300, y: 500 },
      { x: 350, y: 500 },
    ]);
    assert.equal(g.strokes.length, 2);
    assert.ok(Math.abs(g.ink - (full - 150)) < 1);
    assert.ok(undo(g));
    assert.equal(g.strokes.length, 1);
    assert.ok(Math.abs(g.ink - (full - 100)) < 1);
    assert.ok(clearStrokes(g));
    assert.equal(g.ink, full);
    beginStroke(g, 300, 300);
    endStroke(g);
    assert.equal(g.strokes.length, 0);
    assert.equal(undo(g), false);
  });

  it('não começa traço em cima de botão, e os botões IR e desfazer respondem ao toque', () => {
    const g = newGame();
    const b = g.buttons;
    assert.equal(buttonAt(g, b.go.x + 5, b.go.y + 5), 'go');
    assert.equal(buttonAt(g, b.undo.x + b.undo.width / 2, b.undo.y + b.undo.height / 2), 'undo');
    assert.equal(beginStroke(g, b.go.x + 5, b.go.y + 5), false);
    assert.equal(buttonAt(g, g.stage.leftEdge, g.stage.leftY), null);
  });

  it('a linha vira chão: com a ponte, ele atravessa e vence a fase', () => {
    const g = newGame();
    for (const line of bridge(g.stage)) {
      drawLine(g, line);
    }
    const inkLeft = g.ink / g.stage.inkMax;
    const r = walkOut(g);
    assert.equal(r.state, 'arrived');
    const arrive = r.events.find((e) => e.kind === 'arrive');
    assert.ok(arrive && arrive.kind === 'arrive');
    assert.equal(arrive.points, RULES.stagePoints + Math.round(RULES.inkBonus * inkLeft));
    assert.equal(g.score, arrive.points);
    assert.equal(g.walker.y, g.stage.rightY, 'chegou em cima da outra ribanceira');
    const after = settle(g);
    assert.ok(after.some((e) => e.kind === 'levelUp' && e.level === 2));
    assert.equal(g.level, 2);
    assert.equal(g.strokes.length, 0, 'fase nova, papel limpo');
    assert.equal(g.ink, g.stage.inkMax);
  });

  it('não dá para desenhar enquanto ele anda', () => {
    const g = newGame();
    go(g);
    step(g, DT);
    assert.equal(beginStroke(g, 300, 300), false);
    assert.equal(undo(g), false);
    assert.equal(go(g), false);
  });

  it('sem ponte ele cai no buraco: perde um coração e repete a fase com os mesmos traços', () => {
    const g = newGame();
    drawLine(g, [
      { x: 300, y: 150 },
      { x: 360, y: 150 },
    ]); // traço longe do caminho
    const ink = g.ink;
    const r = walkOut(g);
    assert.equal(r.state, 'fell');
    assert.ok(r.events.some((e) => e.kind === 'fall'));
    assert.equal(g.lives, RULES.lives - 1);
    assert.equal(g.falls, 1);
    settle(g);
    assert.equal(g.level, 1);
    assert.equal(g.mode, 'draw');
    assert.equal(g.strokes.length, 1);
    assert.equal(g.ink, ink);
    assert.equal(g.walker.state, 'idle');
  });

  it('ponte curta também cai', () => {
    const g = newGame();
    for (const line of bridge(g.stage, 0, 60)) {
      drawLine(g, line);
    }
    assert.equal(walkOut(g).state, 'fell');
  });

  it('rampa íngreme demais vira parede: ele empaca e perde um coração', () => {
    const g = newGame();
    const s = g.stage;
    const x0 = g.walker.x;
    // um paredão quase em pé no meio da ribanceira, na frente dele
    drawLine(g, [
      { x: g.walker.x + 30, y: s.leftY },
      { x: g.walker.x + 45, y: s.leftY - 60 },
    ]);
    const r = walkOut(g);
    assert.equal(r.state, 'stuck');
    assert.ok(r.events.some((e) => e.kind === 'stuck'));
    assert.equal(g.lives, RULES.lives - 1);
    assert.ok(g.walker.x < x0 + 30, 'parou diante do paredão');
  });

  it('rampa suave ele sobe, e desce do outro lado', () => {
    const g = newGame();
    const s = g.stage;
    const x0 = g.walker.x + 20;
    // morrinho de 30°: sobe e desce, ainda na ribanceira
    drawLine(g, [
      { x: x0, y: s.leftY - 1 },
      { x: x0 + 40, y: s.leftY - 1 - 40 * Math.tan(Math.PI / 6) },
      { x: x0 + 80, y: s.leftY - 1 },
    ]);
    for (const line of bridge(s)) {
      drawLine(g, line);
    }
    const r = walkOut(g);
    assert.equal(r.state, 'arrived');
  });

  it('sem corações, fim de jogo', () => {
    const g = newGame();
    const seen: EngineEvent[] = [];
    for (let i = 0; i < RULES.lives; i++) {
      walkOut(g);
      seen.push(...settle(g));
    }
    assert.equal(g.phase, 'over');
    assert.ok(seen.some((e) => e.kind === 'over'));
    assert.equal(beginStroke(g, 300, 300), false);
  });

  it('pausa congela o Guará', () => {
    const g = newGame();
    go(g);
    step(g, 0.2);
    togglePause(g);
    const x = g.walker.x;
    step(g, 1);
    assert.equal(g.walker.x, x);
    togglePause(g);
    step(g, 0.1);
    assert.ok(g.walker.x > x);
  });

  it('as fases crescem: buraco maior, menos folga de tinta, e o cupinzeiro aparece', () => {
    assert.ok(slackFor(1) > slackFor(RULES.stages));
    assert.ok(Math.abs(slackFor(1) - RULES.slackStart) < 1e-9);
    assert.ok(Math.abs(slackFor(RULES.stages) - RULES.slackEnd) < 1e-9);
    const g = newGame();
    const rng = mulberry32(3);
    const gap = (stage: number) => {
      const s = buildStage(g, makeSpec(stage, rng));
      return s.rightEdge - s.leftEdge;
    };
    assert.ok(gap(RULES.stages) > gap(1) * 2);
    let pillars = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = mulberry32(seed);
      for (let stage = 1; stage <= RULES.stages; stage++) {
        const s = buildStage(g, makeSpec(stage, r));
        if (stage < RULES.pillarFrom) {
          assert.equal(s.pillar, null);
        }
        pillars += s.pillar ? 1 : 0;
        // desnível vencível: rampa suave entre as bordas
        const slope = Math.abs(s.rightY - s.leftY) / (s.rightEdge - s.leftEdge);
        assert.ok(slope <= Math.tan((RULES.rampSlope * Math.PI) / 180) + 1e-9);
        // a tinta dá para a reta com folga
        assert.ok(s.inkMax >= Math.hypot(s.rightEdge - s.leftEdge, s.rightY - s.leftY) * RULES.slackEnd);
      }
    }
    assert.ok(pillars > 40, `${pillars} cupinzeiros`);
  });

  it('o piloto que faz a ponte certa vence as 12 fases, sem cair, em várias sementes', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const g = play(newGame(NOTEBOOK, undefined, seed), goodPilot);
      assert.equal(g.phase, 'won', `semente ${seed}: parou na fase ${g.level}`);
      assert.equal(g.cleared, RULES.stages);
      assert.equal(g.falls, 0);
      assert.ok(g.score > RULES.stages * RULES.stagePoints);
      assert.ok(inkSavedPct(g) > 0);
    }
  });

  it('quem não desenha (ou faz a ponte curta) perde os três corações logo na primeira fase', () => {
    const none = newGame();
    for (let i = 0; i < 10 && none.phase === 'playing'; i++) {
      if (none.mode === 'draw') {
        walkOut(none);
      }
      settle(none);
    }
    assert.equal(none.phase, 'over');
    assert.equal(none.cleared, 0);
    const short = play(newGame(NOTEBOOK, undefined, 2), () => ({ wobble: 0, short: 80 }));
    assert.equal(short.phase, 'over');
    assert.equal(short.cleared, 0);
  });

  it('determinístico: a mesma semente dá as mesmas fases', () => {
    const a = newGame(NOTEBOOK, undefined, 9);
    const b = newGame(NOTEBOOK, undefined, 9);
    assert.deepEqual(a.stage, b.stage);
  });

  it('resize refaz a fase na tela nova e limpa os traços', () => {
    const g = newGame();
    drawLine(g, bridge(g.stage)[0]);
    const s = LANDSCAPE_SCREENS[2];
    const l = arenaLayout(s.width, s.height, s.her);
    resizeGame(g, l.arena.width, l.arena.height, herBody(l.her), l.hudBox);
    assert.equal(g.strokes.length, 0);
    assert.equal(g.ink, g.stage.inkMax);
    assert.ok(g.stage.goalX < g.her.x);
  });
});

describe('Ponte do Guará nas telas do portal', () => {
  const overlaps = (a: Box, b: Box) =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

  /** A partida com os botões do tamanho e no lugar que o portal dá naquela tela. */
  function portalGame(s: Screen, w: number, h: number, seed: number, tuning?: AgeTuning) {
    const host = hostLayout(w, h);
    const g = newGame(s, tuning, seed);
    const l = arenaLayout(s.width, s.height, s.her);
    const bar = touchZones(s.width, s.height, host.scale, { at: { x: l.arena.x, y: 0 } }).bar;
    setButtons(g, RULES.buttonScreen / host.scale, bar);
    return { g, bar, scale: host.scale };
  }

  const SIZES: Record<string, [number, number]> = {
    desktop: [1920, 1050],
    notebook: [1366, 768],
    tablet: [1024, 768],
    celular: [844, 390],
  };

  it('em toda tela deitada as fases cabem, a toca fica fora do mascote e do placar, e os botões fora da barra', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const [w, h] = SIZES[s.name];
      for (const seed of [1, 2, 3]) {
        const { g, bar, scale } = portalGame(s, w, h, seed);
        const b = g.buttons;
        for (const box of [b.go, b.undo, b.ink]) {
          assert.ok(!overlaps(box, bar), `${s.name}: botão sob a barra do portal`);
          assert.ok(!overlaps(box, g.her), `${s.name}: botão atrás do mascote`);
          assert.ok(box.x >= 0 && box.x + box.width <= g.width && box.y >= 0, `${s.name}: botão fora`);
        }
        assert.ok(b.go.height * scale >= 64, `${s.name}: botão pequeno na tela`);
        const r = mulberry32(seed);
        for (let stage = 1; stage <= RULES.stages; stage++) {
          const st = buildStage(g, makeSpec(stage, r));
          const goal = {
            x: st.goalX - 30,
            y: st.rightY - RULES.bodyHeight - 20,
            width: 60,
            height: RULES.bodyHeight + 20,
          };
          assert.ok(!overlaps(goal, g.her), `${s.name}: toca atrás do mascote`);
          assert.ok(!overlaps(goal, g.hud), `${s.name}: toca sob o placar`);
          assert.ok(st.goalX > st.rightEdge + 40, `${s.name}: toca na beira`);
          const start = {
            x: 0,
            y: st.leftY - RULES.bodyHeight,
            width: st.leftEdge,
            height: RULES.bodyHeight,
          };
          for (const box of [b.go, b.undo, b.ink]) {
            assert.ok(!overlaps(box, start), `${s.name}: botão em cima do Guará`);
          }
          assert.ok(st.rightEdge - st.leftEdge >= RULES.gapMin);
          assert.ok(st.leftY < g.height - 40 && st.rightY < g.height - 40);
        }
      }
    }
  });

  it('em toda tela deitada o piloto vence as 12 fases', () => {
    for (const s of LANDSCAPE_SCREENS) {
      const [w, h] = SIZES[s.name];
      for (const seed of [11, 12]) {
        const { g } = portalGame(s, w, h, seed);
        play(g, goodPilot);
        assert.equal(g.phase, 'won', `${s.name}, semente ${seed}: parou na fase ${g.level}`);
        assert.equal(g.falls, 0, `${s.name}: caiu`);
      }
    }
  });
});

describe('Ponte do Guará pela idade', () => {
  it('aos 4 anos mais tinta, buraco menor e ele anda mais devagar; sem idade, como sempre', () => {
    const four = ageTuning(4);
    assert.equal(slackFor(5, ageTuning(undefined)), slackFor(5));
    assert.equal(slackFor(5, ageTuning(8)), slackFor(5));
    assert.ok(slackFor(5, four) > slackFor(5) * 1.4);
    const kid = newGame(NOTEBOOK, four, 5);
    const adult = newGame(NOTEBOOK, undefined, 5);
    assert.deepEqual(kid.tuning, four, 'a partida guarda o ajuste');
    const spec = makeSpec(8, mulberry32(4));
    const sk = buildStage(kid, spec);
    const sa = buildStage(adult, spec);
    assert.ok(sk.rightEdge - sk.leftEdge < sa.rightEdge - sa.leftEdge);
    go(kid);
    go(adult);
    step(kid, 0.5);
    step(adult, 0.5);
    assert.ok(kid.walker.x - RULES.startX < adult.walker.x - RULES.startX);
  });

  it('aos 4 anos, com traço tremido que gasta tinta, ainda dá para vencer as fases', () => {
    for (const seed of [1, 2, 3]) {
      const g = play(newGame(NOTEBOOK, ageTuning(4), seed), () => ({ wobble: 12, short: 0 }));
      assert.equal(g.phase, 'won', `semente ${seed}: parou na fase ${g.level}`);
    }
  });
});
