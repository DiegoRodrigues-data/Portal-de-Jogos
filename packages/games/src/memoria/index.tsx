// Memória: pares de cartas com as caretas da Lumi. As regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, as imagens, o teclado, o toque/mouse e os
// painéis. As caretas vêm de `portrait` (SVG do mascote) como <img> comuns.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { mapLocalized } from '../core/i18n';
import { renderRatio, localPoint } from '../core/device';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { formatTime } from '../shared/random';
import { ageTuning } from '../shared/age';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  bestCardArea,
  cardAt,
  createGame,
  EngineEvent,
  FACES,
  flip,
  Game,
  moveCursor,
  Phase,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw, Face } from './render';
import { TEXT } from './text';

const RESULTS_KEY = 'memoria:tempo';
const MODE = 'memory';
const NO_HELD = {};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { flip: 'passo', pair: 'coleta', miss: 'trava' };
const MOVES: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

type Result = { time: number; moves: number; misses: number; score: number; record: boolean };

function Memoria({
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
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  const area = bestCardArea(layout.arena.width, height, layout.her, layout.free);
  game.current ??= createGame(area, ageTuning(age));
  const stars = useRef(makeStars(140));
  const input = useRef({});
  const results = useRef<Results>(loadResults(RESULTS_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ time: 0, moves: 0, misses: 0, score: 0, record: false });

  // o rosto de cada carta, recortado do sprite dela
  const faces = useRef(new Map<number, Face>());
  useEffect(() => {
    if (!portrait) {
      return;
    }
    FACES.forEach((expression, i) => {
      const p = portrait(expression);
      const image = new Image();
      image.src = p.url;
      faces.current.set(i, { image, crop: p.face });
    });
    // a personagem não muda durante o jogo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    resizeGame(game.current!, bestCardArea(layout.arena.width, height, layout.her, layout.free));
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // os menores veem o par errado por mais tempo
    startMatch(g);
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys(
    NO_HELD,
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
      } else if (MOVES[code]) {
        moveCursor(g, MOVES[code][0], MOVES[code][1]);
      } else if (code === 'Enter' || code === 'Space') {
        flip(g, g.cursor);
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
      case 'pair':
        audio.onEvent(e.streak >= RULES.comboAt ? 'combo' : 'hit', info);
        break;
      case 'miss':
        audio.onEvent('missed', info);
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'win': {
        const { results: next, record } = recordResult(RESULTS_KEY, g.time, true);
        results.current = next;
        setResult({ time: g.time, moves: g.moves, misses: g.misses, score: g.score, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          result: formatTime(g.time),
          metrics: { moves: g.moves, misses: g.misses, level: g.level },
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
        best: results.current.best,
        width,
        height,
        layout,
        faces: faces.current,
        t,
        common,
      });
    }
    if (g.phase === 'playing') {
      onLook?.(layout.arena.x + g.area.x + g.area.width / 2, g.area.y + g.area.height / 2);
    }
  });

  const pointer = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    return cardAt(game.current!, p.x - layout.arena.x, p.y);
  };
  const best = results.current.best;
  const recent = results.current.recent.map(formatTime).join(' · ');

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerMove={(e) => {
          const i = pointer(e);
          if (i >= 0) {
            game.current!.cursor = i;
          }
        }}
        onPointerDown={(e) => {
          const i = pointer(e);
          if (i >= 0) {
            flip(game.current!, i);
          }
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          cursor: phase === 'playing' ? 'pointer' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.levels.length)}</Text>
              <Keys lines={[t.keys.move, t.keys.flip, common.keys.pause]} />
              <Text style={panel.hint}>{best !== null ? common.record(formatTime(best)) : t.noRecord}</Text>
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
              <Text style={panel.score}>{formatTime(result.time)}</Text>
              <Text style={panel.body}>{t.stats(result.moves, result.misses, result.score)}</Text>
              <Text style={panel.body}>
                {result.record ? common.newRecord : common.record(formatTime(best ?? result.time))}
              </Text>
              {recent && <Text style={panel.hint}>{t.recent(recent)}</Text>}
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const memoria: MiniGame = {
  id: 'memoria',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Memoria,
  // toca direto nas cartas: sem botões de toque
  orientation: 'any',
};
