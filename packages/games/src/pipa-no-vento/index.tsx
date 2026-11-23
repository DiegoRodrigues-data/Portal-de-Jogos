// Pipa no Vento: o Guará segura a linha e você puxa a pipa (arrastando o dedo, o mouse ou
// pelas setas) contra o vento que muda. As regras estão em engine.ts, o desenho em
// render.ts; aqui ficam o laço, o teclado, o toque/mouse e os painéis.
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
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  Phase,
  resizeGame,
  RULES,
  setTarget,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'pipa-no-vento:melhor';
const MODE = 'kite';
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
  warn: 'trava',
  gust: 'raspao',
  flower: 'coleta',
  fall: 'perdeu',
};

type Result = { score: number; seconds: number; flowers: number; level: number; record: boolean };

function PipaNoVento({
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
  // a barra do portal (pausa, som, sair): flor nenhuma nasce embaixo dela
  const scale = useContext(HostScaleContext);
  const bar = useMemo(
    () => touchZones(width, height, scale, { left: 0, right: 0, at: { x: layout.arena.x, y: 0 } }).bar,
    [width, height, scale, layout],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(
    layout.arena.width,
    layout.arena.height,
    body,
    layout.hudBox,
    bar,
    ageTuning(age),
  );
  const stars = useRef(makeStars(140));
  const input = useRef<Input>({ ...NO_INPUT });
  const finger = useRef(false);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('orbita', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, seconds: 0, flowers: 0, level: 1, record: false });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, layout.hudBox, bar);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body, bar]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, vento mais fraco, aviso mais longo e flores maiores
    startMatch(g);
    g.events.length = 0;
    input.current = { ...NO_INPUT };
    finger.current = false;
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
      case 'flower':
        audio.onEvent('hit', info);
        break;
      case 'fall':
        if (g.phase === 'playing') {
          audio.onEvent('lifeLost', info);
        }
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
        const seconds = Math.floor(g.airTime);
        setResult({ score: g.score, seconds, flowers: g.flowersCaught, level: g.level, record });
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: { level: g.level, flowers: g.flowersCaught, seconds, falls: g.falls },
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, t, common, herX });
    }
    if (g.phase === 'playing') {
      // ele olha para a pipa
      onLook?.(layout.arena.x + g.kite.x, layout.arena.y + g.kite.y);
    }
  });

  const pull = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    setTarget(game.current!, p.x - layout.arena.x, p.y - layout.arena.y);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button === 0) {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            finger.current = true;
            pull(e);
          }
        }}
        onPointerMove={(e) => {
          // o mouse puxa só de passar; o dedo, enquanto encosta
          if (finger.current || e.pointerType === 'mouse') {
            pull(e);
          }
        }}
        onPointerUp={() => {
          finger.current = false;
        }}
        onPointerCancel={() => {
          finger.current = false;
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'crosshair' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Text style={panel.hint}>{t.legend(RULES.flowerPoints)}</Text>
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
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.seconds, result.flowers, result.level)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const pipaNoVento: MiniGame = {
  id: 'pipa-no-vento',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: PipaNoVento,
  // arrasta direto na tela (sem botões: cobririam o céu); deitado, o céu é largo
  orientation: 'landscape',
};
