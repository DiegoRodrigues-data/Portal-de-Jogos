// Constroem Juntos: a dois, um arrasta a peça do cesto até o contorno da casa e o outro a
// gira com os botões do lado dele (acima do Guará), ao mesmo tempo (toque multiponto: o
// dedo que pegou a peça fica com ela; os outros podem girar). Sozinho, o mesmo jogador faz
// as duas coisas. As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço,
// o teclado, o toque e os painéis.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { loadResults, recordResult, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { formatTime } from '../shared/random';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  buildLayout,
  BuildLayout,
  createGame,
  drag,
  EngineEvent,
  Game,
  grab,
  LEVELS,
  Mode,
  MODE_NAME,
  nudge,
  Phase,
  release,
  rotate,
  setHome,
  startMatch,
  step,
  toCells,
  togglePause,
  turnAt,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const TIME_KEY = 'constroem-juntos:tempo';
const NO_HELD = {};
const MOVES: Record<string, [number, number]> = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
const TURNS: Record<string, -1 | 1> = { ArrowLeft: -1, KeyQ: -1, ArrowRight: 1, ArrowUp: 1, KeyE: 1 };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  grab: 'passo',
  turn: 'raspao',
  fit: 'coleta',
  miss: 'trava',
  back: 'passo',
  built: 'combo',
};

type Result = { time: number; pieces: number; misses: number; turns: number; record: boolean };

function ConstroemJuntos({
  width,
  height,
  character,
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
  const bar = useMemo(
    () => touchZones(width, height, scale, { left: 0, right: 0 }).bar,
    [width, height, scale],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(ageTuning(age));
  const stars = useRef(makeStars(140));
  const input = useRef({});
  /** O dedo (ou mouse) que segura a peça. */
  const holder = useRef<number | null>(null);
  const turned = useRef<{ dir: -1 | 1; at: number } | null>(null);
  const best = useRef(loadResults(TIME_KEY).best);
  const [phase, setPhase] = useState<Phase>('start');
  const [mode, setMode] = useState<Mode>('solo');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ time: 0, pieces: 0, misses: 0, turns: 0, record: false });

  // a tela de cada casa (o quadro muda de tamanho; a célula não)
  const layouts = useRef(new Map<string, BuildLayout>());
  useEffect(() => layouts.current.clear(), [width, height, character, bar]);
  const layoutOf = (g: Game) => {
    const key = `${g.cols}x${g.rows}`;
    let l = layouts.current.get(key);
    if (!l) {
      l = buildLayout(width, height, character, bar, g.cols, g.rows);
      layouts.current.set(key, l);
    }
    return l;
  };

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
      g.tuning = ageTuning(age); // os menores veem a vaga da peça e encaixam com mais folga
      startMatch(g, m);
      holder.current = null;
      setMode(m);
      setPhase(g.phase);
      onEvent('start', { mode: MODE_NAME[m], score: 0 });
    },
    [onEvent, age],
  );

  const turn = (dir: -1 | 1) => {
    const g = game.current!;
    rotate(g, dir);
    turned.current = { dir, at: g.clock };
  };

  useGameKeys(
    NO_HELD,
    input,
    (code) => {
      const g = game.current!;
      const idle = g.phase === 'start' || g.phase === 'won';
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'Enter' && idle) {
        start(g.phase === 'won' ? g.mode : 'solo');
      } else if (code === 'KeyR' && g.phase === 'won') {
        start(g.mode);
      } else if ((code === 'Digit2' || code === 'Numpad2') && idle) {
        start('duo');
      } else if (MOVES[code]) {
        nudge(g, ...MOVES[code]);
      } else if (TURNS[code]) {
        turn(TURNS[code]);
      } else if (code === 'Space' && holder.current === null) {
        release(g);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
        holder.current = null;
      }
    },
  );

  const finish = (g: Game) => {
    const { results, record } = recordResult(TIME_KEY, Math.round(g.time * 100) / 100, true);
    best.current = results.best;
    setResult({ time: g.time, pieces: g.placed, misses: g.misses, turns: g.rotations, record });
    audio.onEvent(record ? 'record' : 'win', {
      mode: MODE_NAME[g.mode],
      score: g.placed,
      result: formatTime(g.time),
      metrics: { level: g.level, pieces: g.placed, misses: g.misses, rotations: g.rotations },
    });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE_NAME[g.mode], score: g.placed };
    switch (e.kind) {
      case 'fit':
        onGesture?.('nod');
        audio.onEvent('hit', info);
        break;
      case 'miss':
        onGesture?.('tilt');
        audio.onEvent('missed', info);
        break;
      case 'built':
        onGesture?.('joy');
        if (e.level < LEVELS.length) {
          audio.onEvent('levelUp', { ...info, metrics: { level: e.level + 1 } });
        }
        break;
      case 'won':
        onGesture?.('celebrate');
        finish(g);
        break;
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, dt);
    const l = layoutOf(g);
    setHome(g, l.home.x, l.home.y);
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
        width,
        height,
        layout: l,
        best: best.current,
        t,
        turned: turned.current,
      });
    }
    // ele olha a peça
    if (g.phase === 'playing' && g.piece) {
      onLook?.(l.board.x + g.piece.x * l.cell, l.board.y + g.piece.y * l.cell);
    }
  });

  const twoLabel = touch ? t.duo.replace(/\s*\(2\)/, '') : t.duo;
  const soloLabel = t.solo.replace(/\s*\(Enter\)/, '');

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          const g = game.current!;
          if (g.phase !== 'playing' || (e.pointerType === 'mouse' && e.button !== 0)) {
            return;
          }
          e.preventDefault();
          const l = layoutOf(g);
          const p = localPoint(e, width, height);
          // os botões de girar valem para qualquer dedo, até com a peça presa a outro
          const dir = turnAt(l, p.x, p.y);
          if (dir !== 0) {
            turn(dir);
            return;
          }
          if (holder.current !== null) {
            return;
          }
          const at = toCells(l, p.x, p.y);
          if (grab(g, at.x, at.y)) {
            holder.current = e.pointerId;
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== holder.current) {
            return;
          }
          const g = game.current!;
          const p = localPoint(e, width, height);
          const at = toCells(layoutOf(g), p.x, p.y);
          drag(g, at.x, at.y);
        }}
        onPointerUp={(e) => {
          if (e.pointerId === holder.current) {
            holder.current = null;
            release(game.current!);
          }
        }}
        onPointerCancel={(e) => {
          if (e.pointerId === holder.current) {
            holder.current = null;
            release(game.current!);
          }
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'grab' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goalSolo(LEVELS.length)}</Text>
              <Text style={panel.hint}>{t.goalDuo}</Text>
              {touch ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.move, t.keys.turn, common.keys.pause]} />
              )}
              <Text style={panel.hint}>
                {best.current !== null ? t.record(formatTime(best.current)) : t.noRecord}
              </Text>
              <PanelButtons
                primary={t.solo}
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
          {phase === 'won' && (
            <>
              <Text style={panel.title}>{t.won}</Text>
              <Text style={panel.score}>{formatTime(result.time)}</Text>
              <Text style={panel.body}>{t.stats(result.pieces, result.misses, result.turns)}</Text>
              <Text style={panel.body}>
                {result.record
                  ? t.newRecord
                  : best.current !== null
                    ? t.record(formatTime(best.current))
                    : ''}
              </Text>
              <PanelButtons
                primary={t.again}
                onPrimary={() => start(mode)}
                onExit={onExit}
                more={[
                  mode === 'solo'
                    ? { label: twoLabel, onPress: () => start('duo') }
                    : { label: soloLabel, onPress: () => start('solo') },
                ]}
              />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const constroemJuntos: MiniGame = {
  id: 'constroem-juntos',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: ConstroemJuntos,
  directsHer: true,
  // joga-se arrastando a peça direto na tela e tocando nos botões de girar desenhados no jogo
  orientation: 'landscape',
};
