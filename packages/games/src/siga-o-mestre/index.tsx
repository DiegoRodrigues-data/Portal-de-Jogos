// Siga o Mestre: ela faz uma sequência de gestos (os do rig, de verdade), cada um
// ligado a uma seta, e você repete. As regras estão em engine.ts, o desenho em
// render.ts; aqui ficam o laço, o teclado, o mouse e os painéis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import type { Gesture } from '../core/mascot';
import { sfx, Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import { createGame, EngineEvent, Game, Pad, padBoxes, PADS, Phase, press, RULES, startMatch, step, togglePause } from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'siga-o-mestre:melhor';
const MODE = 'simon';

/** O gesto de cada seta: curtos e bem diferentes entre si. */
const GESTURE: Record<Pad, Gesture> = { up: 'nod', right: 'surprise', down: 'shake', left: 'wink' };
const PAD_SFX: Record<Pad, Sfx> = { up: 'coleta', right: 'pulo', down: 'quique', left: 'trava' };
const KEYS: Record<string, Pad> = { ArrowUp: 'up', KeyW: 'up', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left' };
const NO_HELD = {};

type Result = { score: number; rounds: number; level: number; record: boolean };

function SigaOMestre({ width, height, character, characterName, onEvent, onLook, onExit, onGesture }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame();
  const stars = useRef(makeStars(140));
  const input = useRef({});
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, {});
  const [result, setResult] = useState<Result>({ score: 0, rounds: 0, level: 1, record: false });

  useEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height]);

  const start = useCallback(() => {
    const g = game.current!;
    startMatch(g);
    setPhase(g.phase);
  }, []);

  useGameKeys(
    NO_HELD,
    input,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if ((code === 'KeyR' && g.phase === 'over') || (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))) {
        start();
      } else if (KEYS[code]) {
        press(g, KEYS[code]);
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
      case 'show':
        onGesture?.(GESTURE[e.pad]);
        sfx(PAD_SFX[e.pad]);
        break;
      case 'press':
        sfx(PAD_SFX[e.pad]);
        break;
      case 'round':
        onGesture?.('giggle');
        sfx('combo');
        audio.onEvent('hit', info);
        break;
      case 'wrong':
        onGesture?.('shake');
        sfx('perdeu');
        audio.onEvent('lifeLost', info);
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
        setResult({ score: g.score, rounds: g.rounds, level: g.level, record });
        audio.onEvent(record ? 'record' : 'over', info);
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, dt);
    for (const e of g.events) {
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, t, common });
    }
    // na sua vez ela olha para os botões
    if (g.phase === 'playing' && g.stage === 'input') {
      onLook?.(layout.arena.x + layout.free.x + layout.free.width / 2, height * 0.54);
    }
  });

  const click = (e: { clientX: number; clientY: number }) => {
    const g = game.current!;
    if (g.phase !== 'playing') {
      return;
    }
    const boxes = padBoxes(layout.free, height);
    const x = e.clientX - layout.arena.x;
    const pad = PADS.find((p) => x >= boxes[p].x && x <= boxes[p].x + boxes[p].width && e.clientY >= boxes[p].y && e.clientY <= boxes[p].y + boxes[p].height);
    if (pad) {
      press(g, pad);
    }
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas ref={canvas} onPointerDown={click} style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: phase === 'playing' ? 'pointer' : 'default' }} />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.lives)}</Text>
              <Keys lines={[t.keys.pads, common.keys.pause]} />
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons primary={common.startEnter} onPrimary={start} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons primary={common.resume} onPrimary={() => togglePause(game.current!)} onExit={onExit} />
            </>
          )}
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{t.over}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.rounds, result.level)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const sigaOMestre: MiniGame = {
  id: 'siga-o-mestre',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: SigaOMestre,
  directsHer: true,
};
