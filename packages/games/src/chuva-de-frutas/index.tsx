// Chuva de Frutas: o Guará pede uma fruta e a criança arrasta a cesta para pegar só essa.
// As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o
// toque/mouse e os painéis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { ageTuning } from '../shared/age';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  catchY,
  createGame,
  EngineEvent,
  Game,
  Input,
  Phase,
  resizeGame,
  startMatch,
  steer,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'chuva-de-frutas:melhor';
const MODE = 'fruits';
const HELD: Record<string, keyof Input> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  catch: 'coleta',
  wrong: 'quique',
  ask: 'largada',
};

type Result = { score: number; caught: number; record: boolean };

function ChuvaDeFrutas({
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
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, ageTuning(age));
  const stars = useRef(makeStars(120));
  const input = useRef<Input>({ left: false, right: false });
  const pressed = useRef(false);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, caught: 0, record: false });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores: frutas e cesta maiores, caindo mais devagar
    startMatch(g);
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<Input>(
    HELD,
    input,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (
        (code === 'KeyR' && g.phase === 'over') ||
        (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))
      ) {
        start();
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'catch':
        audio.onEvent('hit', info);
        break;
      case 'wrong':
        audio.onEvent('missed', info);
        onGesture?.('shake'); // "essa não!"
        break;
      case 'ask':
        if (g.time > 0) {
          onGesture?.('tilt');
        }
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'timeUp': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({ score: g.score, caught: g.caught, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: g.level, caught: g.caught, wrong: g.wrong, dropped: g.dropped },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, input.current, dt);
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout });
    }
    if (g.phase === 'playing') {
      // o Guará olha para a fruta que ele quer e que chega primeiro; sem ela, para a cesta
      let next = null as Game['fruits'][number] | null;
      for (const f of g.fruits) {
        if (f.kind === g.wanted && f.y < catchY(g) && (!next || f.y > next.y)) {
          next = f;
        }
      }
      onLook?.(layout.arena.x + (next ? next.x : g.basketX), layout.arena.y + (next ? next.y : catchY(g)));
    }
  });

  const aim = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    steer(game.current!, localPoint(e, width, height).x - layout.arena.x);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button !== 0) {
            return;
          }
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pressed.current = true;
          aim(e);
        }}
        onPointerMove={(e) => {
          // o mouse leva a cesta só de passar; o dedo, arrastando
          if (pressed.current || e.pointerType === 'mouse') {
            aim(e);
          }
        }}
        onPointerUp={() => {
          pressed.current = false;
        }}
        onPointerCancel={() => {
          pressed.current = false;
        }}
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
              <Text style={panel.title}>🍌 {t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.move, common.keys.pause]} />
              )}
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons primary={common.startEnter} onPrimary={start} onExit={onExit} />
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
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{t.over}</Text>
              <Text style={panel.score}>⭐ {t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.caught)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const chuvaDeFrutas: MiniGame = {
  id: 'chuva-de-frutas',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: ChuvaDeFrutas,
  // a cesta segue o dedo (sem botões: cobririam a cesta); em pé, ela anda por cima do Guará
  orientation: 'any',
};
