// Fliperama: pinball com a tela como mesa e a Lumi como rebatedor gigante. A
// física e as regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado e os painéis. O estado vive numa ref e o React só re-renderiza quando a fase muda.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized, POINTS } from '../core/i18n';
import { isTouch, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import type { FliperamaText } from './text';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  Phase,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'fliperama:recorde';
const MODE = 'pinball';

const HELD: Record<string, keyof Input> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'launch',
  KeyS: 'launch',
  ArrowDown: 'launch',
};

const NO_INPUT: Input = { left: false, right: false, launch: false };

type Result = {
  score: number;
  level: number;
  dropped: number;
  bumps: number;
  herHits: number;
  record: boolean;
};

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  launch: 'largada',
  flip: 'passo',
  flipper: 'pulo',
  bumper: 'estouro',
  target: 'coleta',
  hit: 'quique',
  combo: 'combo',
  nudge: 'trava',
  lifeLost: 'perdeu',
};

function Fliperama({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
}: MiniGameProps) {
  const lang = useLang();
  const touch = isTouch();
  // no toque, o aviso do lançador fala do botão ⬇
  const t: FliperamaText = touch
    ? { ...TEXT[lang], hud: { ...TEXT[lang].hud, launch: TEXT[lang].hud.launchTouch } }
    : TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    level: 1,
    dropped: 0,
    bumps: 0,
    herHits: 0,
    record: false,
  });

  // a janela cresce depois de o jogo montar: a mesa acompanha
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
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
    startMatch(g);
    input.current = { ...NO_INPUT };
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent]);

  // perder o foco (clicou noutro app) pausa
  useGameKeys(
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

  const report = (event: GameEvent) => audio.onEvent(event, { mode: MODE, score: game.current!.score });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'target': // derrubar um alvo também é acerto
        report('hit');
        break;
      case 'hit':
      case 'combo':
      case 'lifeLost':
      case 'levelUp':
        report(e.kind);
        break;
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({
          score: g.score,
          level: g.level,
          dropped: g.dropped,
          bumps: g.bumps,
          herHits: g.herHits,
          record,
        });
        audio.onEvent(record ? 'record' : 'over', {
          mode: MODE,
          score: g.score,
          metrics: {
            level: g.level,
            targets: g.dropped,
            bumpers: g.bumps,
            herHits: g.herHits,
            seconds: Math.round(g.time),
          },
        });
        break;
      }
      default:
        break; // só para o som e o desenho
    }
  };

  // um passo e um desenho por quadro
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
      draw(ctx, g, width, height, { stars: stars.current, best: best.current, layout, t, common, herX });
    }
    // ela acompanha a bola com o olhar
    if (g.phase === 'playing') {
      onLook?.(layout.arena.x + g.ball.x, layout.arena.y + g.ball.y);
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          cursor: phase === 'playing' ? 'none' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.lives, touch)}</Text>
              <Keys lines={[t.keys.flippers, t.keys.launch, common.keys.pause]} />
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
              <Text style={panel.title}>{common.gameOver}</Text>
              <Text style={panel.mode}>{t.reached(result.level)}</Text>
              <Text style={panel.score}>{POINTS[lang](result.score)}</Text>
              <Text style={panel.body}>
                {t.stats(result.dropped, result.bumps, result.herHits, characterName)}
              </Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const fliperama: MiniGame = {
  id: 'fliperama',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Fliperama,
  // polegar esquerdo: flipper da esquerda; direito: mola (segurar e soltar) e flipper da direita
  touch: {
    left: [{ code: 'ArrowLeft', label: '◀', hold: true }],
    right: [
      { code: 'Space', label: '⬇', hold: true, color: 'rgba(240, 140, 0, 0.7)' },
      { code: 'ArrowRight', label: '▶', hold: true },
    ],
  },
  orientation: 'landscape',
};
