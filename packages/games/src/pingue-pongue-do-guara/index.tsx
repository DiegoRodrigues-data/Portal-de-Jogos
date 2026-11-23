// Pingue-Pongue do Guará: uma raquete em cada ponta da mesa. Sozinho, contra o Guará (a
// raquete da direita é dele, e ele fica ao lado dela); a dois, no mesmo aparelho, cada um
// arrasta o dedo no seu lado da mesa (toque multiponto: cada dedo fica preso ao lado em que
// encostou). As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado, o toque e os painéis.
import { type PointerEvent, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Mode,
  MODE_NAME,
  Phase,
  press,
  resizeGame,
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
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'pingue-pongue-do-guara:recorde';
type Input = { up0: boolean; down0: boolean; up1: boolean; down1: boolean };
const HELD: Record<string, keyof Input> = { KeyW: 'up0', KeyS: 'down0', ArrowUp: 'up1', ArrowDown: 'down1' };
const NO_INPUT: Input = { up0: false, down0: false, up1: false, down1: false };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  serve: 'pulo',
  hit: 'quique',
  wall: 'passo',
  point: 'estouro',
};

type Result = { score: number; points: [number, number]; returns: number; rally: number; record: boolean };

function PinguePongue({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
  onGesture,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const touch = isTouch();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const scale = useContext(HostScaleContext);
  const herX = character.x + character.width / 2;
  const bar = useMemo(
    () => touchZones(width, height, scale, { left: 0, right: 0 }).bar,
    [width, height, scale],
  );
  const table = useMemo(() => tableBox(width, height, character, bar), [width, height, character, bar]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(table.width / table.height, ageTuning(age));
  const stars = useRef(makeStars(140));
  const input = useRef<Input>({ ...NO_INPUT });
  /** Dedos na mesa: cada um preso ao lado em que encostou. */
  const fingers = useRef(new Map<number, Side>());
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const [mode, setMode] = useState<Mode>('solo');
  const audio = useGameAudio('orbita', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    points: [0, 0],
    returns: 0,
    rally: 0,
    record: false,
  });
  const names: [string, string] = mode === 'solo' ? [t.you, characterName] : [t.p1, t.p2];

  useEffect(() => {
    resizeGame(game.current!, table.width / table.height);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, table]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(
    (m: Mode) => {
      const g = game.current!;
      g.tuning = ageTuning(age); // para os menores: bola mais lenta, raquetes maiores, Guará mais lento
      startMatch(g, m);
      input.current = { ...NO_INPUT };
      fingers.current.clear();
      setMode(m);
      setPhase(g.phase);
      onEvent('start', { mode: MODE_NAME[m], score: 0 });
    },
    [onEvent, age],
  );

  useGameKeys(
    HELD,
    input,
    (code) => {
      const g = game.current!;
      const idle = g.phase === 'start' || g.phase === 'over';
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'Enter' && idle) {
        start(g.phase === 'over' ? g.mode : 'solo');
      } else if (code === 'KeyR' && g.phase === 'over') {
        start(g.mode);
      } else if ((code === 'Digit2' || code === 'Numpad2') && idle) {
        start('duo');
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const finish = (g: Game) => {
    const solo = g.mode === 'solo';
    const record = solo && g.score > best.current;
    if (record) {
      best.current = g.score;
      saveBest(BEST_KEY, g.score);
    }
    setResult({
      score: g.score,
      points: [g.points[0], g.points[1]],
      returns: g.returns[0],
      rally: g.longestRally,
      record,
    });
    const metrics: Record<string, number> = {
      level: g.points[0] + 1,
      pointsFor: g.points[0],
      pointsAgainst: g.points[1],
      returns: g.returns[0],
      longestRally: g.longestRally,
    };
    if (!solo) {
      metrics.returnsP2 = g.returns[1];
    }
    audio.onEvent(record ? 'record' : 'over', { mode: MODE_NAME[g.mode], score: g.score, metrics });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE_NAME[g.mode], score: g.score };
    switch (e.kind) {
      case 'hit':
        if (e.side === 0) {
          audio.onEvent('hit', info);
        }
        break;
      case 'point':
        if (g.mode === 'duo') {
          onGesture?.('joy');
        } else {
          onGesture?.(e.winner === 0 ? 'surprise' : 'giggle');
        }
        if (e.winner === 1) {
          audio.onEvent(g.mode === 'solo' ? 'lifeLost' : 'missed', info);
        }
        break;
      case 'over':
        onGesture?.(g.mode === 'duo' ? 'celebrate' : 'greet');
        finish(g);
        break;
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    // teclas: sozinho, W S e as setas mexem a sua raquete; a dois, cada par mexe uma
    const k = input.current;
    const dirs: [number, number] =
      g.mode === 'solo'
        ? [Number(k.down0 || k.down1) - Number(k.up0 || k.up1), 0]
        : [Number(k.down0) - Number(k.up0), Number(k.down1) - Number(k.up1)];
    for (const side of [0, 1] as Side[]) {
      press(g, side, dirs[side]);
      if (dirs[side] !== 0) {
        steer(g, side, null);
      }
    }
    step(g, dt);
    for (const e of g.events) {
      audio.engine(e.kind);
      handle(e);
    }
    g.events.length = 0;
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, {
        stars: stars.current,
        width,
        height,
        table,
        best: best.current,
        names,
        t,
        lives: common.hud.lives,
        scoreLabel: common.hud.score,
        bestLabel: common.hud.best,
      });
    }
    // ele acompanha a lobeira com o olhar
    if (g.phase === 'playing') {
      onLook?.(table.x + g.ball.x * table.height, table.y + g.ball.y * table.height);
    }
  });

  const aim = (e: PointerEvent<HTMLCanvasElement>, side: Side) =>
    steer(game.current!, side, tableY(table, localPoint(e, width, height).y));

  const release = (id: number) => {
    const side = fingers.current.get(id);
    fingers.current.delete(id);
    if (side !== undefined && ![...fingers.current.values()].includes(side)) {
      steer(game.current!, side, null);
    }
  };

  const twoLabel = touch ? t.duo.replace(/\s*\(2\)/, '') : t.duo;
  const soloLabel = t.solo(characterName).replace(/\s*\(Enter\)/, '');

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          const g = game.current!;
          if (g.phase !== 'playing') {
            return;
          }
          e.preventDefault();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const side = sideAt(table, g.mode, localPoint(e, width, height).x);
          fingers.current.set(e.pointerId, side);
          aim(e, side);
        }}
        onPointerMove={(e) => {
          const g = game.current!;
          const side = fingers.current.get(e.pointerId);
          if (side !== undefined) {
            aim(e, side);
          } else if (e.pointerType === 'mouse' && g.phase === 'playing') {
            // o mouse mexe a raquete sem precisar apertar
            aim(e, sideAt(table, g.mode, localPoint(e, width, height).x));
          }
        }}
        onPointerUp={(e) => release(e.pointerId)}
        onPointerCancel={(e) => release(e.pointerId)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'none' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goalSolo(characterName, RULES.lives)}</Text>
              <Text style={panel.hint}>{t.goalDuo(RULES.target)}</Text>
              {touch ? (
                <Text style={panel.hint}>{`${t.touchSolo} ${t.touchDuo}`}</Text>
              ) : (
                <Keys lines={[t.keys.solo, t.keys.p1, t.keys.p2, common.keys.pause]} />
              )}
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons
                primary={t.solo(characterName)}
                onPrimary={() => start('solo')}
                onExit={onExit}
                more={[{ label: twoLabel, onPress: () => start('duo') }]}
              />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons
                primary={common.resume}
                onPrimary={() => togglePause(game.current!)}
                onExit={onExit}
              />
            </>
          )}
          {phase === 'over' && mode === 'solo' && (
            <>
              <Text style={panel.title}>{t.overSolo}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.points[0], result.returns, result.rally)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons
                primary={t.again}
                onPrimary={() => start('solo')}
                onExit={onExit}
                more={[{ label: twoLabel, onPress: () => start('duo') }]}
              />
            </>
          )}
          {phase === 'over' && mode === 'duo' && (
            <>
              <Text style={panel.title}>{t.overDuo(result.points[0] > result.points[1] ? t.p1 : t.p2)}</Text>
              <Text style={panel.score}>
                {result.points[0]} × {result.points[1]}
              </Text>
              <PanelButtons
                primary={t.again}
                onPrimary={() => start('duo')}
                onExit={onExit}
                more={[{ label: soloLabel, onPress: () => start('solo') }]}
              />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const pinguePongueDoGuara: MiniGame = {
  id: 'pingue-pongue-do-guara',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: PinguePongue,
  directsHer: true,
  // joga-se arrastando o dedo direto na mesa, cada um no seu lado (sem botões de toque)
  orientation: 'landscape',
};
