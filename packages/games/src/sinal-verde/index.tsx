// Sinal Verde: o Guará mostra na placa a figura que vale; toque só quando ela aparecer
// (mesma cor e mesma forma) e espere nas outras. A regra muda de tempos em tempos. As
// regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o
// toque (tocar em qualquer lugar da tela) e os painéis.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import type { Gesture } from '../core/mascot';
import { mapLocalized } from '../core/i18n';
import { isTouch, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  accuracy,
  boardLayout,
  createGame,
  EngineEvent,
  Game,
  meanReaction,
  Phase,
  press,
  resizeGame,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'sinal-verde:melhor';
const MODE = 'regras';
const PRESS_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'KeyJ']);

const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  hit: 'coleta',
  falseAlarm: 'perdeu',
  omission: 'trava',
  streak: 'combo',
  rule: 'largada',
};

// o Guará reage a cada resposta (ele é quem mostra a placa)
const GESTURE: Partial<Record<EngineEvent['kind'], Gesture>> = {
  hit: 'nod',
  falseAlarm: 'shake',
  omission: 'tilt',
  streak: 'giggle',
  rule: 'greet',
};

type Result = {
  score: number;
  hits: number;
  falseAlarms: number;
  omissions: number;
  reactionMs: number;
  record: boolean;
};

function SinalVerde({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onGesture,
  onExit,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const scale = useContext(HostScaleContext);
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const board = useMemo(() => {
    const bar = touchZones(layout.arena.width, layout.arena.height, scale, { at: { x: 0, y: 0 } }).bar;
    return boardLayout(layout.arena.width, layout.arena.height, layout.her, layout.hudBox, bar);
  }, [layout, scale]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(board, ageTuning(age));
  const stars = useRef(makeStars(120));
  const best = useRef(loadBest(BEST_KEY));
  const noInput = useRef<Record<string, boolean>>({});
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    hits: 0,
    falseAlarms: 0,
    omissions: 0,
    reactionMs: 0,
    record: false,
  });

  useEffect(() => {
    resizeGame(game.current!, board);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, board]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, mais tempo e figuras maiores
    startMatch(g);
    setPhase(g.phase);
  }, [age]);

  useGameKeys(
    {},
    noInput,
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
      } else if (PRESS_KEYS.has(code)) {
        press(g);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, metrics?: Record<string, number>) =>
    audio.onEvent(event, { mode: MODE, score: game.current!.score, metrics });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const gesture = GESTURE[e.kind];
    if (gesture && !(e.kind === 'rule' && e.index === 1)) {
      onGesture?.(gesture);
    }
    switch (e.kind) {
      case 'start':
        report('start');
        break;
      case 'hit':
        report('hit');
        break;
      case 'falseAlarm':
      case 'omission':
        report('missed');
        break;
      case 'streak':
        report('combo');
        break;
      case 'rule':
        if (e.index > 1) {
          report('levelUp');
        }
        break;
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({
          score: g.score,
          hits: g.hits,
          falseAlarms: g.falseAlarms,
          omissions: g.omissions,
          reactionMs: meanReaction(g),
          record,
        });
        report(record ? 'record' : 'win', {
          level: g.level,
          hits: g.hits,
          falseAlarms: g.falseAlarms,
          omissions: g.omissions,
          rejects: g.rejects,
          reactionMs: meanReaction(g),
          bestStreak: g.bestStreak,
          accuracy: accuracy(g),
        });
        onGesture?.('celebrate');
        break;
      }
      default:
        break;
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, t, common });
    }
    if (g.phase === 'playing' && g.figure) {
      onLook?.(layout.arena.x + g.figure.x, layout.arena.y + g.figure.y);
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={() => press(game.current!)}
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
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.tap, common.keys.pause]} />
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
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.hits, result.falseAlarms, result.omissions)}</Text>
              {result.reactionMs > 0 && <Text style={panel.hint}>{t.reaction(result.reactionMs)}</Text>}
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const sinalVerde: MiniGame = {
  id: 'sinal-verde',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: SinalVerde,
  // o Guará segura a placa e reage a cada resposta
  directsHer: true,
  // toca direto na tela (em qualquer lugar): sem botões de toque; em pé também funciona
  orientation: 'any',
};
