// Estilingue de Sementes: puxe e solte para lançar sementes em arco até os buracos da
// terra. As regras e a física estão em engine.ts, o desenho em render.ts; aqui ficam o
// laço, o teclado (mira e força), o puxar com o dedo/mouse e os painéis.
import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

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
import { newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import { StyleSheet, Text, View } from '../shared/ui';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  Phase,
  pullMove,
  pullRelease,
  pullStart,
  resizeGame,
  shoot,
  slingPoint,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'estilingue-de-sementes:melhor';
const MODE = 'estilingue';

const HELD: Record<string, keyof Input> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const NO_INPUT: Input = { up: false, down: false, left: false, right: false };

const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  shoot: 'pulo',
  plant: 'coleta',
  miss: 'perdeu',
  phase: 'combo',
};

type Result = { score: number; planted: number; level: number; record: boolean };

function EstilingueDeSementes({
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
  const stars = useRef(makeStars(140));
  const held = useRef<Input>({ ...NO_INPUT });
  const best = useRef(loadBest(BEST_KEY));
  const keyboard = useRef(false);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, planted: 0, level: 1, record: false });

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
    g.tuning = ageTuning(age); // para os menores, buracos maiores, mais trajetória e voo mais lento
    startMatch(g, newSeed());
    held.current = { ...NO_INPUT };
    setPhase(g.phase);
  }, [age]);

  useGameKeys<Input>(
    HELD,
    held,
    (code) => {
      const g = game.current!;
      if (code in HELD) {
        keyboard.current = true;
      }
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'Space' && g.phase === 'playing') {
        keyboard.current = true;
        shoot(g);
      } else if (
        (code === 'Enter' && g.phase !== 'playing') ||
        (code === 'KeyR' && (g.phase === 'over' || g.phase === 'won'))
      ) {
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

  const finish = (g: Game, won: boolean) => {
    const record = g.score > best.current;
    if (record) {
      best.current = g.score;
      saveBest(BEST_KEY, g.score);
    }
    setResult({ score: g.score, planted: g.planted, level: g.level, record });
    const metrics = {
      level: g.level,
      planted: g.planted,
      shots: g.shots,
      // pontaria média nos buracos plantados (0–100)
      accuracy: g.planted ? Math.round((100 * g.accuracy) / g.planted) : 0,
    };
    audio.onEvent(record ? 'record' : won ? 'win' : 'over', { mode: MODE, score: g.score, metrics });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'start':
        audio.onEvent('start', info);
        break;
      case 'plant':
        audio.onEvent(e.accuracy > 0.8 ? 'combo' : 'hit', info);
        break;
      case 'miss':
        if (e.where === 'her') {
          onGesture?.('surprise');
        }
        audio.onEvent('missed', info);
        break;
      case 'level':
        audio.onEvent('levelUp', { ...info, metrics: { level: g.level } });
        break;
      case 'over':
        finish(g, false);
        break;
      case 'won':
        finish(g, true);
        break;
      default:
      // lançar e o fim de fase só têm desenho e som
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, held.current, dt);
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
      draw(ctx, g, { width, height, layout, stars: stars.current, keyboard: keyboard.current, t, common });
    }
    if (g.phase === 'playing') {
      const p = g.shot ?? slingPoint(g);
      onLook?.(layout.arena.x + p.x, layout.arena.y + p.y);
    }
  });

  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = localPoint(e, width, height);
    return { x: p.x - layout.arena.x, y: p.y - layout.arena.y };
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          const g = game.current!;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          keyboard.current = false;
          const p = point(e);
          pullStart(g, p.x, p.y);
        }}
        onPointerMove={(e) => {
          const p = point(e);
          pullMove(game.current!, p.x, p.y);
        }}
        onPointerUp={() => pullRelease(game.current!)}
        onPointerCancel={() => (game.current!.pull = null)}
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
                <Keys lines={[t.touch, t.keys.aim, t.keys.power, t.keys.shoot, common.keys.pause]} />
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
          {(phase === 'over' || phase === 'won') && (
            <>
              <Text style={panel.title}>{phase === 'won' ? t.won : t.over}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.planted, result.level)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const estilingueDeSementes: MiniGame = {
  id: 'estilingue-de-sementes',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: EstilingueDeSementes,
  // puxa e solta direto na tela: sem botões de toque; o arco precisa da tela deitada
  orientation: 'landscape',
};
