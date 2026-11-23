// Espelhos de Luz: gire os espelhos para levar o raio de sol até as flores. As regras
// estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado (cursor nos
// espelhos), o toque/mouse (tocar no espelho) e os painéis.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { ageTuning } from '../shared/age';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import { StyleSheet, Text, View } from '../shared/ui';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  cursorPoint,
  Dir,
  EngineEvent,
  Game,
  levelCount,
  mirrorAtPoint,
  moveCursor,
  Phase,
  portalBlocks,
  resizeGame,
  rotate,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'espelhos-de-luz:melhor';
const MODE = 'espelhos';

const DIR: Record<string, Dir> = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowRight: 1,
  KeyD: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowLeft: 3,
  KeyA: 3,
};
const NO_HELD: Record<string, never> = {};

const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  spin: 'quique',
  lit: 'coleta',
  dark: 'raspao',
  solved: 'combo',
};

type Result = { score: number; stars: number; taps: number; record: boolean };

function EspelhosDeLuz({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const scale = useContext(HostScaleContext);
  const avoid = useMemo(
    () => portalBlocks(width, height, scale).map((b) => ({ ...b, x: b.x - layout.arena.x })),
    [width, height, scale, layout],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, avoid, ageTuning(age));
  const stars = useRef(makeStars(120));
  const held = useRef<Record<string, never>>({});
  const best = useRef(loadBest(BEST_KEY));
  // o cursor só aparece depois que as setas forem usadas (no toque, nunca)
  const keyboard = useRef(false);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, stars: 0, taps: 0, record: false });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, avoid);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body, avoid]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, canteiros menores e menos espelhos
    startMatch(g, newSeed());
    setPhase(g.phase);
  }, [age]);

  useGameKeys(
    NO_HELD,
    held,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code in DIR) {
        keyboard.current = true;
        moveCursor(g, DIR[code]);
      } else if ((code === 'Space' || code === 'Enter') && g.phase === 'playing') {
        keyboard.current = true;
        rotate(g, g.cursor);
      } else if ((code === 'Enter' && g.phase !== 'playing') || (code === 'KeyR' && g.phase === 'won')) {
        if (g.phase === 'paused') {
          togglePause(g);
        } else {
          start();
        }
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
      case 'start':
        audio.onEvent('start', info);
        break;
      case 'solved':
        audio.onEvent(e.stars === 3 ? 'combo' : 'hit', { ...info, metrics: { level: g.level } });
        break;
      case 'dark':
        // o toque apagou uma flor que já estava acesa
        audio.onEvent('missed', info);
        break;
      case 'level':
        audio.onEvent('levelUp', { ...info, metrics: { level: g.level } });
        break;
      case 'won': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        const got = g.stars.reduce((a, s) => a + s, 0);
        setResult({ score: g.score, stars: got, taps: g.tapsTotal, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: levelCount(), stars: got, taps: g.tapsTotal },
        });
        break;
      }
      default:
      // girar e acender só têm desenho e som
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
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
      draw(ctx, g, { width, height, layout, stars: stars.current, cursor: keyboard.current, t, common });
    }
    if (g.phase === 'playing') {
      // ele olha para onde o raio termina
      const end = g.beam.points[g.beam.points.length - 1];
      const p = end ? { x: g.ox + end.x * g.cell, y: g.oy + end.y * g.cell } : cursorPoint(g);
      onLook?.(layout.arena.x + p.x, layout.arena.y + p.y);
    }
  });

  const total = levelCount() * 3;

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          const g = game.current!;
          const p = localPoint(e, width, height);
          const i = mirrorAtPoint(g, p.x - layout.arena.x, p.y - layout.arena.y);
          if (i >= 0) {
            keyboard.current = false;
            rotate(g, i);
          }
        }}
        style={{ position: 'absolute', left: 0, top: 0, width, height, touchAction: 'none' }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.touch, t.keys.aim, t.keys.spin, common.keys.pause]} />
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
          {phase === 'won' && (
            <>
              <Text style={panel.title}>{t.won}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stars(result.stars, total)}</Text>
              <Text style={panel.hint}>{t.taps(result.taps)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const espelhosDeLuz: MiniGame = {
  id: 'espelhos-de-luz',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: EspelhosDeLuz,
  // toca direto nos espelhos: sem botões de toque; o canteiro cabe em pé também
  orientation: 'any',
};
