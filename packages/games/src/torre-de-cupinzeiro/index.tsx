// Torre de Cupinzeiro: blocos de barro balançam no cipó e você solta cada um em cima da
// torre. As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado, o toque/mouse e os painéis. Tocar em qualquer lugar da tela solta o bloco.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, renderRatio } from '../core/device';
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
  createGame,
  drop,
  EngineEvent,
  Game,
  Phase,
  resizeGame,
  RULES,
  screenY,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'torre-de-cupinzeiro:melhor';
const MODE = 'tower';
const DROP_KEYS = new Set(['Space', 'Enter', 'ArrowDown', 'KeyS']);
const NO_HELD: Record<string, never> = {};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  drop: 'pulo',
  place: 'pouso',
  regrow: 'combo',
  miss: 'perdeu',
};

type Result = { floors: number; perfects: number; streak: number; level: number; record: boolean };

function TorreDeCupinzeiro({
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
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const stars = useRef(makeStars(140));
  const held = useRef<Record<string, never>>({});
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    floors: 0,
    perfects: 0,
    streak: 0,
    level: 1,
    record: false,
  });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, layout.hudBox);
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
    g.tuning = ageTuning(age); // para os menores, balanço mais lento e bloco mais largo
    startMatch(g);
    g.events.length = 0;
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys(
    NO_HELD,
    held,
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
      } else if (DROP_KEYS.has(code)) {
        drop(g);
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
      case 'place':
        audio.onEvent(e.perfect && g.streak >= 2 ? 'combo' : 'hit', info);
        break;
      case 'miss':
        audio.onEvent(g.lives > 0 ? 'lifeLost' : 'missed', info);
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({ floors: g.score, perfects: g.perfects, streak: g.bestStreak, level: g.level, record });
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: {
            level: g.level,
            floors: g.score,
            perfects: g.perfects,
            bestStreak: g.bestStreak,
            drops: g.drops,
          },
        });
        break;
      }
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, t, common, herX });
    }
    if (g.phase === 'playing') {
      // ele acompanha o bloco com o olhar
      const b = g.block;
      onLook?.(layout.arena.x + b.x, layout.arena.y + screenY(g, b.h + RULES.blockHeight / 2));
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button === 0) {
            drop(game.current!);
          }
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'pointer' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Text style={panel.hint}>{t.legend}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.drop, common.keys.pause]} />
              )}
              <Text style={panel.hint}>
                {best.current > 0 ? common.record(t.floors(best.current)) : t.noRecord}
              </Text>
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
              <Text style={panel.score}>{t.floors(result.floors)}</Text>
              <Text style={panel.body}>{t.stats(result.perfects, result.streak, result.level)}</Text>
              <Text style={panel.body}>
                {result.record ? common.newRecord : common.record(t.floors(best.current))}
              </Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const torreDeCupinzeiro: MiniGame = {
  id: 'torre-de-cupinzeiro',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: TorreDeCupinzeiro,
  // toca em qualquer lugar da tela para soltar: sem botões; em pé, a torre tem mais altura
  orientation: 'any',
};
