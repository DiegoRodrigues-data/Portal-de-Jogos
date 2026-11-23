// Desliza-Gelo: o Guará escorrega na lagoa congelada e só para quando bate numa pedra;
// ache o caminho até a saída com poucos movimentos. As regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, o teclado, o toque/mouse (deslizar o dedo,
// tocar ao lado dele, a cruz direcional do portal) e os painéis.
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
  askHint,
  cellAt,
  createGame,
  Dir,
  EngineEvent,
  Game,
  hudButtons,
  levelCount,
  move,
  Phase,
  playerPoint,
  portalBlocks,
  resizeGame,
  restart,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw, Face } from './render';
import { TEXT } from './text';

const BEST_KEY = 'desliza-gelo:melhor';
const MODE = 'gelo';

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
  slide: 'passo',
  bump: 'trava',
  stop: 'quique',
  solved: 'coleta',
  hint: 'raspao',
  restart: 'largada',
};

type Result = { score: number; stars: number; restarts: number; hints: number; record: boolean };

const inBox = (p: { x: number; y: number }, b: { x: number; y: number; width: number; height: number }) =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

function DeslizaGelo({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
  portrait,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  // a lagoa fica fora da barra do portal e, no toque, da cruz direcional
  const scale = useContext(HostScaleContext);
  const avoid = useMemo(
    () => portalBlocks(width, height, scale, isTouch()).map((b) => ({ ...b, x: b.x - layout.arena.x })),
    [width, height, scale, layout],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, avoid, ageTuning(age));
  const stars = useRef(makeStars(120));
  const held = useRef<Record<string, never>>({});
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, stars: 0, restarts: 0, hints: 0, record: false });

  // o rosto do Guará no disco que escorrega
  const face = useRef<Face>(null);
  useEffect(() => {
    if (!portrait || typeof Image === 'undefined') {
      return;
    }
    const p = portrait('neutral');
    const image = new Image();
    image.src = p.url;
    face.current = { image, face: p.face };
  }, [portrait]);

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
    g.tuning = ageTuning(age); // para os menores, lagoas menores e escorregão mais lento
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
        move(g, DIR[code]);
      } else if (code === 'KeyR' && g.phase === 'playing') {
        restart(g);
      } else if (code === 'KeyH') {
        askHint(g);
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
        // 3 estrelas: saiu pelo caminho mais curto
        audio.onEvent(e.stars === 3 ? 'combo' : 'hit', { ...info, metrics: { level: g.level } });
        break;
      case 'restart':
        // ficou preso ou se perdeu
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
        setResult({ score: g.score, stars: got, restarts: g.restarts, hints: g.hintsTotal, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: levelCount(), stars: got, restarts: g.restarts, hints: g.hintsTotal },
        });
        break;
      }
      default:
      // escorregar, parar, bater e a dica só têm desenho e som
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
      draw(ctx, g, { width, height, layout, stars: stars.current, face: face.current, t, common });
    }
    if (g.phase === 'playing') {
      const p = playerPoint(g);
      onLook?.(layout.arena.x + p.x, layout.arena.y + p.y);
    }
  });

  // deslizar o dedo (ou arrastar o mouse) escorrega para aquele lado; um toque ao lado dele também
  const down = useRef<{ x: number; y: number } | null>(null);
  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = localPoint(e, width, height);
    return { x: p.x - layout.arena.x, y: p.y - layout.arena.y };
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const g = game.current!;
    const from = down.current;
    down.current = null;
    if (!from || g.phase !== 'playing') {
      return;
    }
    const p = point(e);
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const dirOf = (x: number, y: number): Dir =>
      Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0;
    if (Math.hypot(dx, dy) >= Math.max(24, g.cell * 0.45)) {
      move(g, dirOf(dx, dy));
      return;
    }
    const btn = hudButtons(g);
    if (inBox(p, btn.restart)) {
      restart(g);
    } else if (inBox(p, btn.hint)) {
      askHint(g);
    } else if (cellAt(g, p.x, p.y)) {
      const me = playerPoint(g);
      const ox = p.x - me.x;
      const oy = p.y - me.y;
      if (Math.max(Math.abs(ox), Math.abs(oy)) > g.cell * 0.5) {
        move(g, dirOf(ox, oy));
      }
    }
  };

  const total = levelCount() * 3;

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          down.current = point(e);
        }}
        onPointerUp={onUp}
        onPointerCancel={() => (down.current = null)}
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
                <Keys lines={[t.keys.move, t.keys.tools, common.keys.pause]} />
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
              <Text style={panel.hint}>{t.stats(result.restarts, result.hints)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const deslizaGelo: MiniGame = {
  id: 'desliza-gelo',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: DeslizaGelo,
  // cruz direcional no canto de baixo à esquerda (um toque, um escorregão); também dá
  // para deslizar o dedo ou tocar ao lado dele; Recomeçar e Dica ficam no placar
  touch: { dpad: { side: 'left', hold: false } },
  orientation: 'any',
};
