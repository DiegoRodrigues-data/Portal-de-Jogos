// Rebatedor: rebata a bola com a raquete e quebre todos os blocos da fase, na tela
// inteira; ela fica no canto e a bola quica nela. A física e as regras estão em engine.ts, o desenho em
// render.ts; aqui ficam o laço, o teclado, o toque (arrastar o dedo leva a raquete até
// ele; tocar lança a bola) e os painéis (início, pausa, fim). O
// estado do jogo vive numa ref e o React só re-renderiza quando a fase muda.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized, POINTS } from '../core/i18n';
import { isTouch, localPoint, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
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
  Phase,
  resizeGame,
  startMatch,
  step,
  steerTo,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'rebatedor:recorde';
const MODE = 'breakout';

const HELD: Record<string, keyof Input> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'launch',
  KeyW: 'launch',
  ArrowUp: 'launch',
};

const NO_INPUT: Input = { left: false, right: false, launch: false };

type Result = { score: number; level: number; broken: number; bestChain: number; record: boolean };

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  launch: 'pulo',
  paddle: 'quique',
  bounceHer: 'quique',
  crack: 'racha',
  hit: 'estouro',
  combo: 'combo',
  lifeLost: 'perdeu',
};

function Rebatedor({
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
  // no toque, o aviso do canvas fala em tocar, não na tecla
  const t = useMemo(
    () =>
      isTouch()
        ? { ...TEXT[lang], hud: { ...TEXT[lang].hud, launchHint: TEXT[lang].hud.launchTouch } }
        : TEXT[lang],
    [lang],
  );
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  // a tela inteira é o jogo; ela no canto de baixo, o placar no canto de cima oposto
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(
    layout.arena.width,
    layout.arena.height,
    layout.her,
    layout.hudBox,
    ageTuning(age),
  );
  const input = useRef<Input>({ ...NO_INPUT });
  /** Dedo (ou mouse apertado) na tela: x na arena, para onde a raquete vai; encostar também lança. */
  const finger = useRef<number | null>(null);
  const stars = useRef(makeStars(140));
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    level: 1,
    broken: 0,
    bestChain: 0,
    record: false,
  });

  // a janela cresce depois de o jogo montar: a arena acompanha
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
    g.tuning = ageTuning(age); // para os menores, bola mais lenta e raquete maior
    startMatch(g);
    input.current = { ...NO_INPUT };
    finger.current = null;
    setPhase(g.phase);
  }, [age]);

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
      case 'launch':
      case 'paddle':
      case 'crack':
      case 'bounceHer':
        break; // só para o desenho; não vão para ela ('struck' é o mesmo quique, espaçado)
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({ score: g.score, level: g.level, broken: g.broken, bestChain: g.bestChain, record });
        audio.onEvent(record ? 'record' : 'over', {
          mode: MODE,
          score: g.score,
          metrics: { level: g.level, broken: g.broken, bestChain: g.bestChain },
        });
        break;
      }
      default:
        report(e.kind);
    }
  };

  // um passo e um desenho por quadro
  useFrameLoop((dt) => {
    const g = game.current!;
    const x = finger.current;
    step(g, x === null ? input.current : { ...input.current, ...steerTo(g, x), launch: true }, dt);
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
      draw(ctx, g, width, height, { stars: stars.current, best: best.current, layout, t, common });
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
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          finger.current = localPoint(e, width, height).x - layout.arena.x;
        }}
        onPointerMove={(e) => {
          if (finger.current !== null) {
            finger.current = localPoint(e, width, height).x - layout.arena.x;
          }
        }}
        onPointerUp={() => (finger.current = null)}
        onPointerCancel={() => (finger.current = null)}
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
              <Keys lines={[t.keys.move, t.keys.launch, common.keys.pause]} />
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
              <Text style={panel.body}>{t.stats(result.broken, Math.max(1, result.bestChain))}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const rebatedor: MiniGame = {
  id: 'rebatedor',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Rebatedor,
  // joga-se tocando direto na tela (sem botões: nos cantos de baixo cobririam a raquete):
  // a raquete segue o dedo arrastado e encostar o dedo lança a bola
  orientation: 'landscape',
};
