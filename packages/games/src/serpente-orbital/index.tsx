// Serpente Orbital: a cobrinha na tela inteira, dando a volta pelas bordas, com ela como
// obstáculo. As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado, o toque (botões e deslizar o dedo para virar) e os painéis. No toque, o mundo
// termina acima da faixa dos botões.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { mapLocalized } from '../core/i18n';
import { isTouch, localPoint, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  aboveButtons,
  cellX,
  cellY,
  createGame,
  CrashReason,
  Dir,
  EngineEvent,
  Game,
  Phase,
  resizeGame,
  startMatch,
  step,
  togglePause,
  TOUCH_CORNERS,
  turn,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'serpente-orbital:melhor';
const MODE = 'snake';
const CODES: Record<string, Dir> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  start: 'largada',
  food: 'coleta',
  golden: 'combo',
  combo: 'combo',
  goldenGone: 'perdeu',
  crash: 'explosao',
};
type Held = Record<Dir, boolean>;

type Result = {
  score: number;
  level: number;
  foods: number;
  length: number;
  reason: CrashReason | 'full';
  record: boolean;
};

function Serpente({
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
  const fieldHeight = useMemo(
    () =>
      isTouch()
        ? aboveButtons(layout.arena.height, touchZones(width, height, scale, TOUCH_CORNERS).strip)
        : layout.arena.height,
    [layout, scale, width, height],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, fieldHeight, body, layout.hudBox, ageTuning(age));
  // as viradas vêm do toque em cada tecla; `held` só faz o teclado segurar as setas para o jogo
  const held = useRef<Held>({ up: false, down: false, left: false, right: false });
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    level: 1,
    foods: 0,
    length: 0,
    reason: 'self',
    record: false,
  });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, fieldHeight, body, layout.hudBox);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body, fieldHeight]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, a serpente anda mais devagar
    startMatch(g);
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<Held>(
    CODES,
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
      } else if (CODES[code]) {
        turn(g, CODES[code]);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const finish = (g: Game) => {
    const record = g.score > best.current;
    if (record) {
      best.current = g.score;
      saveBest(BEST_KEY, g.score);
    }
    setResult({
      score: g.score,
      level: g.level,
      foods: g.eaten,
      length: g.body.length,
      reason: g.won ? 'full' : (g.crash ?? 'self'),
      record,
    });
    audio.onEvent(g.won ? 'win' : record ? 'record' : 'over', {
      mode: MODE,
      score: g.score,
      metrics: { level: g.level, foods: g.eaten, length: g.body.length },
    });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'food':
      case 'golden':
        audio.onEvent('hit', info);
        break;
      case 'combo':
        audio.onEvent('combo', info);
        break;
      case 'goldenGone':
        // deixou a dourada escapar
        audio.onEvent('missed', info);
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'struck':
        audio.onEvent('struck', info);
        break;
      case 'over':
      case 'win':
        finish(g);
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
      draw(ctx, g, { best: best.current, width, height, layout, t, common, herX });
    }
    if (g.phase === 'playing') {
      const head = g.body[0];
      onLook?.(
        layout.arena.x + (cellX(g, head) + 0.5) * g.cw,
        layout.arena.y + (cellY(g, head) + 0.5) * g.ch,
      );
    }
  });

  // deslizar o dedo (ou arrastar o mouse) vira para o lado do deslize
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onSwipe = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const from = swipe.current;
    if (!from) {
      return;
    }
    const p = localPoint(e, width, height);
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) {
      return;
    }
    turn(game.current!, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    swipe.current = p;
  };

  const overTitle =
    result.reason === 'full'
      ? t.over.full
      : result.reason === 'her'
        ? t.over.her(characterName)
        : t.over[result.reason];

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          swipe.current = localPoint(e, width, height);
        }}
        onPointerMove={onSwipe}
        onPointerUp={() => (swipe.current = null)}
        onPointerCancel={() => (swipe.current = null)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          cursor: phase === 'playing' ? 'none' : 'default',
          touchAction: 'none',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Keys lines={[t.keys.move, common.keys.pause]} />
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
              <Text style={panel.title}>{overTitle}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.level, result.foods, result.length)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const serpenteOrbital: MiniGame = {
  id: 'serpente-orbital',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Serpente,
  // cruz direcional no canto de baixo à esquerda; virar é um toque só (sem segurar)
  touch: { dpad: { side: 'left', hold: false } },
  orientation: 'any',
};
