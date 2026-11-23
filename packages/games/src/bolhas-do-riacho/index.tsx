// Bolhas do Riacho: estoure as bolhas e solte os bichinhos com um toque cuidadoso. As
// regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o
// toque/mouse e os painéis.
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
  createGame,
  EngineEvent,
  Game,
  Phase,
  portalBar,
  press,
  release,
  resizeGame,
  RULES,
  setCursor,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'bolhas-do-riacho:melhor';
const MODE = 'bubbles';
type KeyState = { up: boolean; down: boolean; left: boolean; right: boolean; hold: boolean };
const HELD: Record<string, keyof KeyState> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'hold',
  Enter: 'hold',
};
const NO_KEYS: KeyState = { up: false, down: false, left: false, right: false, hold: false };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  pop: 'estouro',
  free: 'coleta',
  holdStart: 'quique',
  early: 'raspao',
};

type Result = { score: number; popped: number; freed: number; record: boolean };

function BolhasDoRiacho({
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
  const bar = useMemo(() => portalBar(width, height, layout.arena.x, scale), [width, height, layout, scale]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, bar, ageTuning(age));
  const stars = useRef(makeStars(140));
  const keys = useRef<KeyState>({ ...NO_KEYS });
  // o Espaço/Enter que já estava apertado (só a borda de descida aperta a bolha)
  const wasHolding = useRef(true);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, popped: 0, freed: 0, record: false });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, bar);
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
    g.tuning = ageTuning(age); // para os menores, bolhas maiores e mais lentas
    startMatch(g);
    wasHolding.current = true;
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<KeyState>(
    HELD,
    keys,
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
      case 'pop':
        audio.onEvent('hit', info);
        break;
      case 'free':
        audio.onEvent('hit', info);
        onGesture?.('giggle');
        break;
      case 'whiff':
      case 'early':
        audio.onEvent('missed', info);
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
        setResult({ score: g.score, popped: g.popped, freed: g.freed, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: g.level, popped: g.popped, freed: g.freed, whiffs: g.whiffs, early: g.early },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    const k = keys.current;
    if (k.hold && !wasHolding.current && g.phase === 'playing') {
      press(g);
    } else if (!k.hold && wasHolding.current) {
      release(g);
    }
    wasHolding.current = k.hold;
    step(g, k, dt);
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
      onLook?.(layout.arena.x + g.cx, layout.arena.y + g.cy);
    }
  });

  const aim = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    setCursor(game.current!, p.x - layout.arena.x, p.y - layout.arena.y);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerMove={aim}
        onPointerDown={(e) => {
          if (e.button !== 0) {
            return;
          }
          e.currentTarget.setPointerCapture?.(e.pointerId);
          aim(e);
          // o dedo é menos preciso que o mouse: mais folga em volta da bolha
          press(game.current!, e.pointerType === 'mouse' ? RULES.aimSlack : RULES.touchSlack);
        }}
        onPointerUp={() => release(game.current!)}
        onPointerCancel={() => release(game.current!)}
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
              <Text style={panel.title}>🫧 {t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.move, t.keys.pop, common.keys.pause]} />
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
              <Text style={panel.body}>{t.stats(result.popped, result.freed)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const bolhasDoRiacho: MiniGame = {
  id: 'bolhas-do-riacho',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: BolhasDoRiacho,
  // toca direto nas bolhas: sem botões de toque; em pé, as bolhas sobem pela tela alta
  orientation: 'any',
};
