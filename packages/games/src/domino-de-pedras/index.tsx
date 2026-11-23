// Dominó de Pedras: arrume as pedras soltas na trilha e empurre para a corrente chegar
// ao sino do Guará. As regras estão em engine.ts, o desenho em render.ts; aqui ficam o
// laço, o teclado, o arrastar (dedo ou mouse) e os painéis.
import {
  PointerEvent as ReactPointerEvent,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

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
  choose,
  createGame,
  EngineEvent,
  frontPoint,
  Game,
  levelCount,
  looseAt,
  moveCursor,
  Phase,
  place,
  portalBlocks,
  push,
  pushButton,
  resizeGame,
  slotAt,
  startMatch,
  step,
  toggleAtCursor,
  togglePause,
} from './engine';
import { Drag, draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'domino-de-pedras:melhor';
const MODE = 'domino';
const NO_HELD: Record<string, never> = {};

const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  place: 'passo',
  lift: 'pulo',
  push: 'largada',
  topple: 'quique',
  heavy: 'trava',
  ring: 'coleta',
  fail: 'perdeu',
};

type Result = { score: number; stars: number; tries: number; record: boolean };

const inBox = (p: { x: number; y: number }, b: { x: number; y: number; width: number; height: number }) =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

function DominoDePedras({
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
  const keyboard = useRef(false);
  const drag = useRef<Drag>(null);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, stars: 0, tries: 0, record: false });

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
    g.tuning = ageTuning(age); // para os menores, trilhas curtas e queda mais lenta
    startMatch(g, newSeed());
    drag.current = null;
    setPhase(g.phase);
  }, [age]);

  useGameKeys(
    NO_HELD,
    held,
    (code) => {
      const g = game.current!;
      const arrow = code.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code);
      if (arrow) {
        keyboard.current = true;
      }
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'ArrowLeft' || code === 'KeyA') {
        moveCursor(g, -1);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        moveCursor(g, 1);
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        choose(g, -1);
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        choose(g, 1);
      } else if (code === 'Space' && g.phase === 'playing') {
        keyboard.current = true;
        toggleAtCursor(g);
      } else if (code === 'Enter' && g.phase === 'playing') {
        push(g);
      } else if ((code === 'Enter' && g.phase !== 'playing') || (code === 'KeyR' && g.phase === 'won')) {
        if (g.phase === 'paused') {
          togglePause(g);
        } else {
          start();
        }
      }
    },
    () => {
      drag.current = null;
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
      case 'ring':
        // a corrente chegou ao sino
        audio.onEvent('hit', info);
        break;
      case 'fail':
        audio.onEvent('missed', info);
        break;
      case 'solved':
        if (e.stars === 3) {
          audio.onEvent('combo', { ...info, metrics: { level: g.level } });
        }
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
        setResult({ score: g.score, stars: got, tries: g.triesTotal, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: levelCount(), stars: got, tries: g.triesTotal },
        });
        break;
      }
      default:
      // pôr, tirar e cada pedra caindo só têm desenho e som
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
        width,
        height,
        layout,
        stars: stars.current,
        drag: drag.current,
        keyboard: keyboard.current,
        t,
        common,
      });
    }
    if (g.phase === 'playing') {
      const p = frontPoint(g) ?? drag.current;
      if (p) {
        onLook?.(layout.arena.x + p.x, layout.arena.y + p.y);
      }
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
          if (g.phase !== 'playing') {
            return;
          }
          const p = point(e);
          if (inBox(p, pushButton(g))) {
            push(g);
            return;
          }
          const i = looseAt(g, p.x, p.y);
          if (i >= 0 && !g.run && g.solved === 0) {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            keyboard.current = false;
            g.pick = i;
            drag.current = { i, ...p };
          }
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            drag.current = { ...drag.current, ...point(e) };
          }
        }}
        onPointerUp={(e) => {
          const g = game.current!;
          const d = drag.current;
          drag.current = null;
          if (!d) {
            return;
          }
          const p = point(e);
          const slot = slotAt(g, p.x, p.y);
          // solta numa casa livre; fora da trilha (ou numa casa que não aceita), volta para o cesto
          if (slot === null || !place(g, d.i, slot)) {
            place(g, d.i, null);
          }
        }}
        onPointerCancel={() => (drag.current = null)}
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
                <Keys
                  lines={[t.touch, t.keys.pick, t.keys.slot, t.keys.place, t.keys.push, common.keys.pause]}
                />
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
              <Text style={panel.body}>{t.stars(result.stars, levelCount() * 3)}</Text>
              <Text style={panel.hint}>{t.tries(result.tries)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const dominoDePedras: MiniGame = {
  id: 'domino-de-pedras',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: DominoDePedras,
  // arrasta as pedras direto na tela e toca em Empurrar: sem botões de toque; a trilha é comprida, só deitado
  orientation: 'landscape',
};
