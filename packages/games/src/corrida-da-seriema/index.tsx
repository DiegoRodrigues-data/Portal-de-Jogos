// Corrida da Seriema: a seriema corre sozinha pelo cerrado e o Guará torce no canto.
// Pule os cupinzeiros e os buracos, abaixe sob os galhos e vá o mais longe possível.
// As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado,
// o toque (tocar pula, deslizar para baixo abaixa) e os painéis. O estado do jogo vive
// numa ref e o React só re-renderiza quando a fase muda.
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { isTouch, localPoint, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  meters,
  Phase,
  resizeGame,
  RULES,
  runnerHeight,
  startMatch,
  step,
  toArenaX,
  toArenaY,
  togglePause,
} from './engine';
import { draw } from './render';
import { SeriemaText, TEXT } from './text';

const RESULTS_KEY = 'corrida-da-seriema:distancia';
const MODE = 'corrida';

// teclas seguradas: pular e abaixar
type Keyboard = { jump: boolean; duck: boolean };
const HELD: Record<string, keyof Keyboard> = {
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  ArrowDown: 'duck',
  KeyS: 'duck',
};
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);

/** Toque: deslizar esta distância (px do jogo) para baixo abaixa. */
const SWIPE = 28;
/** Toque parado por mais que isto (ms) já pula, sem esperar soltar. */
const TAP_HOLD_MS = 150;
/** Um deslize abaixa por pelo menos isto (ms), mesmo se o dedo sair logo. */
const DUCK_MIN_MS = 400;

type Touch = { id: number; y0: number; t0: number; swiped: boolean; jumped: boolean };

type Result = { meters: number; cleared: number; jumps: number; level: number; record: boolean };

const recentLine = (t: SeriemaText, r: Results) =>
  r.recent.length > 0 ? t.recent(r.recent.map((m) => `${m} m`).join(' · ')) : null;

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  jump: 'pulo',
  cleared: 'passo',
  milestone: 'coleta',
  crash: 'quique',
};

function CorridaDaSeriema({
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
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const keys = useRef<Keyboard>({ jump: false, duck: false });
  const jumpPress = useRef(false);
  const touch = useRef<Touch | null>(null);
  const duckUntil = useRef(0);
  const stars = useRef(makeStars(120));
  const results = useRef<Results>(loadResults(RESULTS_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ meters: 0, cleared: 0, jumps: 0, level: 1, record: false });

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
    g.tuning = ageTuning(age); // para os menores a pista corre mais devagar
    startMatch(g);
    keys.current = { jump: false, duck: false };
    jumpPress.current = false;
    touch.current = null;
    duckUntil.current = 0;
    setPhase(g.phase);
    onGesture?.('greet');
  }, [age, onGesture]);

  useGameKeys(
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
      } else if (JUMP_KEYS.has(code) && g.phase === 'playing') {
        jumpPress.current = true; // um toque mais rápido que um quadro também pula
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, result?: string, metrics?: Record<string, number>) =>
    audio.onEvent(event, { mode: MODE, score: meters(game.current!), result, metrics });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'start':
        report('start');
        break;
      case 'cleared':
        report('hit');
        break;
      case 'crash':
        report('lifeLost');
        if (e.lives > 0) {
          onGesture?.('surprise');
        }
        break;
      case 'milestone':
        onGesture?.(e.meters % (2 * RULES.milestoneMeters) === 0 ? 'joy' : 'nod');
        break;
      case 'levelUp':
        report('levelUp');
        onGesture?.('celebrate');
        break;
      case 'over': {
        const m = meters(g);
        const { results: next, record } = recordResult(RESULTS_KEY, m, false);
        results.current = next;
        setResult({ meters: m, cleared: g.cleared, jumps: g.jumps, level: g.level, record });
        report(record ? 'record' : 'over', `${m} m`, {
          level: g.level,
          cleared: g.cleared,
          jumps: g.jumps,
          ducks: g.ducks,
          crashes: g.crashes,
          seconds: Math.round(g.time),
        });
        onGesture?.(record ? 'celebrate' : 'shake');
        break;
      }
      default:
        break;
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    const now = performance.now();
    // toque parado: pula sem esperar soltar
    const tc = touch.current;
    if (tc && !tc.swiped && !tc.jumped && now - tc.t0 > TAP_HOLD_MS) {
      tc.jumped = true;
      jumpPress.current = true;
    }
    const input: Input = {
      jump: keys.current.jump,
      duck: keys.current.duck || !!tc?.swiped || now < duckUntil.current,
      jumpPress: jumpPress.current,
    };
    step(g, input, dt);
    jumpPress.current = false;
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
      draw(ctx, g, { stars: stars.current, best: results.current.best, width, height, layout, t, common });
    }
    // o Guará acompanha a seriema com o olhar
    if (g.phase === 'playing') {
      const r = g.runner;
      onLook?.(
        layout.arena.x + toArenaX(g, RULES.runnerX + RULES.runner.width / 2),
        layout.arena.y + toArenaY(g, r.h + runnerHeight(r) / 2),
      );
    }
  });

  // toque e mouse: tocar pula; deslizar para baixo abaixa
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (game.current?.phase !== 'playing' || touch.current) {
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = localPoint(e, width, height);
    touch.current = { id: e.pointerId, y0: p.y, t0: performance.now(), swiped: false, jumped: false };
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const tc = touch.current;
    if (!tc || tc.id !== e.pointerId || tc.swiped || tc.jumped) {
      return;
    }
    if (localPoint(e, width, height).y - tc.y0 > SWIPE) {
      tc.swiped = true;
      duckUntil.current = performance.now() + DUCK_MIN_MS;
    }
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const tc = touch.current;
    if (!tc || tc.id !== e.pointerId) {
      return;
    }
    if (!tc.swiped && !tc.jumped) {
      jumpPress.current = true;
    }
    touch.current = null;
  };

  const best = results.current.best;
  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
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
                <Keys lines={[t.keys.jump, t.keys.duck, common.keys.pause]} />
              )}
              <Text style={panel.hint}>{best !== null ? common.record(`${best} m`) : t.noRecord}</Text>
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
              <Text style={panel.score}>{result.meters} m</Text>
              <Text style={panel.body}>{t.stats(result.cleared, result.jumps, result.level)}</Text>
              <Text style={panel.body}>
                {result.record ? common.newRecord : common.record(`${best ?? 0} m`)}
              </Text>
              {recentLine(t, results.current) && (
                <Text style={panel.hint}>{recentLine(t, results.current)}</Text>
              )}
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const corridaDaSeriema: MiniGame = {
  id: 'corrida-da-seriema',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: CorridaDaSeriema,
  // o Guará torce: os gestos dele vêm do jogo (marcos, nível, batidas)
  directsHer: true,
  // toca direto na tela (tocar pula, deslizar para baixo abaixa): sem botões de toque
  orientation: 'landscape',
};
