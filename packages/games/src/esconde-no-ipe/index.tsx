// Esconde no Ipê: os bichos se escondem nas flores do ipê e um vai embora: quem saiu? As
// regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o
// toque e os painéis.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  answer,
  choiceAt,
  createGame,
  EngineEvent,
  Game,
  moveFocus,
  Phase,
  portalBar,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'esconde-no-ipe:melhor';
const MODE = 'hide';
const NO_HELD: Record<string, never> = {};
const DIGITS: Record<string, number> = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Numpad1: 0,
  Numpad2: 1,
  Numpad3: 2,
};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  hide: 'raspao',
  reveal: 'quique',
  right: 'coleta',
  wrong: 'perdeu',
};

type Result = { score: number; right: number; most: number; record: boolean };

function EscondeNoIpe({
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
  const scale = useContext(HostScaleContext);
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const holes = useMemo(
    () => [layout.hudBox, portalBar(width, height, layout.arena.x, scale)],
    [width, height, layout, scale],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, holes, ageTuning(age));
  const stars = useRef(makeStars(120));
  const held = useRef(NO_HELD);
  const keyboard = useRef(false);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, right: 0, most: 0, record: false });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, holes);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body, holes]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores: menos bichos, mais tempo olhando, figuras maiores
    startMatch(g);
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
      } else if (code === 'ArrowLeft' || code === 'KeyA') {
        keyboard.current = true;
        moveFocus(g, -1);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        keyboard.current = true;
        moveFocus(g, 1);
      } else if (code === 'Space' || code === 'Enter') {
        keyboard.current = true;
        answer(g, g.focus);
      } else if (code in DIGITS) {
        answer(g, DIGITS[code]);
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
      case 'hide':
        onGesture?.('wink');
        break;
      case 'reveal': {
        onGesture?.('tilt');
        // o Guará olha para o lugar vazio
        const p = g.scene.spots[g.animals[g.gone].spot];
        onLook?.(layout.arena.x + p.x, layout.arena.y + p.y);
        break;
      }
      case 'right':
        audio.onEvent('hit', info);
        break;
      case 'wrong':
        audio.onEvent('missed', info);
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
        setResult({ score: g.score, right: g.right, most: g.most, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: g.most, right: g.right, wrong: g.wrong, animals: g.most },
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
      draw(ctx, g, {
        stars: stars.current,
        best: best.current,
        width,
        height,
        layout,
        keyboard: keyboard.current,
      });
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button !== 0) {
            return;
          }
          keyboard.current = false;
          const g = game.current!;
          const p = localPoint(e, width, height);
          const i = choiceAt(
            g,
            p.x - layout.arena.x,
            p.y - layout.arena.y,
            e.pointerType === 'mouse' ? 4 : 14,
          );
          if (i >= 0) {
            answer(g, i);
          }
        }}
        style={{ position: 'absolute', left: 0, top: 0, width, height, touchAction: 'none' }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>🌼 {t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.move, t.keys.pick, common.keys.pause]} />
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
              <Text style={panel.body}>{t.stats(result.right, RULES.rounds, result.most)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const escondeNoIpe: MiniGame = {
  id: 'esconde-no-ipe',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: EscondeNoIpe,
  // toca direto nas figuras; em pé, a fileira passa por cima do Guará
  orientation: 'any',
};
