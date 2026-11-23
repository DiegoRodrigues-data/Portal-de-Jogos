// Cabo de Guerra: cada time toca no seu lado da tela o mais rápido que puder e a corda
// anda para quem toca mais. Sozinho, contra o Guará (a corda vai até a mão dele); a dois,
// no mesmo aparelho, cada um na sua metade (toque multiponto: cada dedo é um toque). As
// regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o
// toque e os painéis.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Mode,
  MODE_NAME,
  Phase,
  RULES,
  Side,
  sideAt,
  startMatch,
  step,
  tap,
  tapRate,
  togglePause,
  tugLayout,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'cabo-de-guerra:recorde';
const NO_HELD = {};
/** Teclas de cada time a dois (sozinho, todas puxam pelo jogador). */
const P1_KEYS = ['KeyA', 'KeyS', 'KeyD', 'KeyW'];
const P2_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { go: 'largada' };

type Result = { score: number; won: number; rate: number | null; record: boolean; wins: [number, number] };

function CaboDeGuerra({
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
  const touch = isTouch();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const scale = useContext(HostScaleContext);
  const herX = character.x + character.width / 2;
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(ageTuning(age));
  const stars = useRef(makeStars(140));
  const input = useRef({});
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const [mode, setMode] = useState<Mode>('solo');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, won: 0, rate: null, record: false, wins: [0, 0] });
  const bar = useMemo(
    () => touchZones(width, height, scale, { left: 0, right: 0 }).bar,
    [width, height, scale],
  );
  const layout = useMemo(
    () => tugLayout(width, height, character, bar, mode),
    [width, height, character, bar, mode],
  );
  const names: [string, string] = mode === 'solo' ? [t.you, characterName] : [t.p1, t.p2];

  useEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(
    (m: Mode) => {
      const g = game.current!;
      g.tuning = ageTuning(age); // o Guará puxa mais devagar para os menores
      startMatch(g, m);
      setMode(m);
      setPhase(g.phase);
      onEvent('start', { mode: MODE_NAME[m], score: 0 });
    },
    [onEvent, age],
  );

  useGameKeys(
    NO_HELD,
    input,
    (code) => {
      const g = game.current!;
      const idle = g.phase === 'start' || g.phase === 'over';
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'Enter' && idle) {
        start(g.phase === 'over' ? g.mode : 'solo');
      } else if (code === 'KeyR' && g.phase === 'over') {
        start(g.mode);
      } else if ((code === 'Digit2' || code === 'Numpad2') && idle) {
        start('duo');
      } else if (
        g.mode === 'solo' &&
        (P1_KEYS.includes(code) || P2_KEYS.includes(code) || code === 'Space')
      ) {
        tap(g, 0);
      } else if (P1_KEYS.includes(code)) {
        tap(g, 0);
      } else if (P2_KEYS.includes(code)) {
        tap(g, 1);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const finish = (g: Game) => {
    const rate = tapRate(g);
    const solo = g.mode === 'solo';
    const record = solo && g.score > best.current;
    if (record) {
      best.current = g.score;
      saveBest(BEST_KEY, g.score);
    }
    setResult({ score: g.score, won: g.wins[0], rate, record, wins: [g.wins[0], g.wins[1]] });
    const metrics: Record<string, number> = {
      level: g.round,
      won: g.wins[0],
      rounds: g.history.length,
      taps: g.totalTaps[0],
    };
    if (rate !== null) {
      metrics.tapsPerSecond = Math.round(rate * 10) / 10;
    }
    if (!solo) {
      metrics.wonP2 = g.wins[1];
      metrics.tapsP2 = g.totalTaps[1];
    }
    audio.onEvent(record ? 'record' : 'over', { mode: MODE_NAME[g.mode], score: g.score, metrics });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE_NAME[g.mode], score: g.score };
    switch (e.kind) {
      case 'go':
        onGesture?.('surprise');
        break;
      case 'round':
        if (e.winner === 0) {
          onGesture?.(g.mode === 'solo' ? 'shake' : 'joy');
          audio.onEvent('hit', info);
        } else if (e.winner === 1) {
          onGesture?.(g.mode === 'solo' ? 'laugh' : 'joy');
          audio.onEvent(g.mode === 'solo' ? 'lifeLost' : 'missed', info);
        } else {
          onGesture?.('tilt');
        }
        break;
      case 'over':
        onGesture?.(g.mode === 'duo' || e.winner === 0 ? 'celebrate' : 'greet');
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
      draw(ctx, g, { stars: stars.current, width, height, layout, best: best.current, names, t, common });
    }
    // ele olha o lenço
    if (g.phase === 'playing') {
      onLook?.(layout.center + g.pos * layout.travel, layout.ropeY);
    }
  });

  const twoLabel = touch ? t.duo.replace(/\s*\(2\)/, '') : t.duo;
  const winnerName = (side: Side) => (mode === 'solo' ? [t.you, characterName][side] : [t.p1, t.p2][side]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          // cada dedo é um toque (multiponto): o lado da tela diz de que time ele é
          const g = game.current!;
          if (g.phase !== 'playing' || (e.pointerType === 'mouse' && e.button !== 0)) {
            return;
          }
          e.preventDefault();
          const p = localPoint(e, width, height);
          const side = sideAt(layout, g.mode, p.x, p.y);
          if (side !== null) {
            tap(g, side);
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
              <Text style={panel.body}>{t.goalSolo(characterName, RULES.lives)}</Text>
              <Text style={panel.hint}>{t.goalDuo}</Text>
              {touch ? (
                <Text style={panel.hint}>{`${t.touchSolo} ${t.touchDuo}`}</Text>
              ) : (
                <Keys lines={[t.keys.solo, t.keys.p1, t.keys.p2, common.keys.pause]} />
              )}
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons
                primary={t.solo(characterName)}
                onPrimary={() => start('solo')}
                onExit={onExit}
                more={[{ label: twoLabel, onPress: () => start('duo') }]}
              />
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
          {phase === 'over' && mode === 'solo' && (
            <>
              <Text style={panel.title}>{t.overSolo}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.won, result.rate)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons
                primary={t.again}
                onPrimary={() => start('solo')}
                onExit={onExit}
                more={[{ label: twoLabel, onPress: () => start('duo') }]}
              />
            </>
          )}
          {phase === 'over' && mode === 'duo' && (
            <>
              <Text style={panel.title}>
                {t.overDuo(winnerName(result.wins[0] >= result.wins[1] ? 0 : 1))}
              </Text>
              <Text style={panel.score}>
                {result.wins[0]} × {result.wins[1]}
              </Text>
              <PanelButtons
                primary={t.again}
                onPrimary={() => start('duo')}
                onExit={onExit}
                more={[{ label: stripEnter(t.solo(characterName)), onPress: () => start('solo') }]}
              />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

/** "Contra o Guará (Enter)" vira um botão secundário, sem o atalho (lá o Enter joga de novo a dois). */
const stripEnter = (value: string) => value.replace(/\s*\(Enter\)/, '');

export const caboDeGuerra: MiniGame = {
  id: 'cabo-de-guerra',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: CaboDeGuerra,
  directsHer: true,
  // joga-se tocando direto na tela, cada time na sua metade (sem botões de toque)
  orientation: 'landscape',
};
