// Astro Defensor: tiro espacial sobre a área de trabalho. A física e as regras
// estão em engine.ts, o desenho em render.ts; aqui ficam o laço de quadros, o
// teclado e os painéis (início, pausa, fim). O estado do jogo vive numa ref e o
// React só re-renderiza quando a fase muda.
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized, POINTS } from '../core/i18n';
import { renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import { TOUCH } from '../host/TouchControls';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  Mode,
  Phase,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'astro-defensor:recorde';

// teclas de comando contínuo (seguradas)
const HELD: Record<string, keyof Input> = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'fire',
};

const NO_INPUT: Input = { left: false, right: false, thrust: false, fire: false };

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  shot: 'tiro',
  hit: 'estouro',
  lifeLost: 'explosao',
  struck: 'racha',
};

function AstroDefensor({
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
  const t = TEXT[lang];
  const common = COMMON[lang];
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(width, height, character);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('orbita', phase, onEvent, SOUNDS);
  const [mode, setMode] = useState<Mode>(game.current.mode);
  const [result, setResult] = useState<{ score: number; record: boolean }>({ score: 0, record: false });

  // a janela cresce depois de o jogo montar: acompanha o tamanho e a posição dela
  useEffect(() => {
    resizeGame(game.current!, width, height, character);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, character]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(
    (again: boolean) => {
      const g = game.current!;
      startMatch(g, Math.random, again);
      input.current = { ...NO_INPUT };
      setMode(g.mode);
      setPhase(g.phase);
      onEvent('start', { mode: g.mode, score: 0 });
    },
    [onEvent],
  );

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
      } else if (code === 'KeyR' && g.phase === 'over') {
        start(true);
      } else if (code === 'Enter' && (g.phase === 'start' || g.phase === 'over')) {
        start(g.phase === 'over');
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent) => {
    const g = game.current!;
    audio.onEvent(event, { mode: g.mode, score: g.score });
  };
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    if (e.kind === 'over') {
      const record = g.score > best.current;
      if (record) {
        best.current = g.score;
        saveBest(BEST_KEY, g.score);
      }
      setResult({ score: g.score, record });
      report(record ? 'record' : 'over');
    } else if (e.kind !== 'shot') {
      report(e.kind); // o tiro só tem som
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
    audio.thrust(g.phase === 'playing' && g.ship.alive && g.ship.thrusting);
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / g.width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, {
        stars: stars.current,
        maxShield: RULES.shield,
        best: best.current,
        banner: t.banner[g.mode](characterName),
        t,
        common,
      });
    }
    // ela acompanha a nave com o olhar
    if (g.phase === 'playing' && g.ship.alive) {
      onLook?.(g.ship.x, g.ship.y);
    }
  });

  const herX = game.current.target.x;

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
              <Text style={panel.mode}>{t.mode(t.modes[mode])}</Text>
              <Text style={panel.body}>{t.goal[mode](characterName)}</Text>
              <Keys lines={[common.keys.thrust, common.keys.turn, common.keys.fire, common.keys.pause]} />
              <PanelButtons primary={common.start} onPrimary={() => start(false)} onExit={onExit} />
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
              <Text style={panel.score}>{POINTS[lang](result.score)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <Text style={panel.hint}>{t.nextMode}</Text>
              <PanelButtons primary={common.again} onPrimary={() => start(true)} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const astroDefensor: MiniGame = {
  id: 'astro-defensor',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: AstroDefensor,
  // polegar esquerdo gira, o direito acelera e atira
  touch: { left: [TOUCH.left, TOUCH.right], right: [TOUCH.up, TOUCH.fire] },
  orientation: 'landscape',
};
