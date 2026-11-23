// Coleta Orbital: pilote a nave pela tela e pegue os cristais antes que expirem,
// desviando das minas. A física e as regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, o teclado e os painéis (início, pausa,
// fim). O estado do jogo vive numa ref e o React só re-renderiza quando a fase muda.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized, POINTS } from '../core/i18n';
import { isTouch, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { hudBox, makeStars } from '../shared/draw';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import { TOUCH } from '../host/TouchControls';
import type { Box, MiniGame, MiniGameProps } from '../types';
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

const BEST_KEY = 'coleta-orbital:recorde';
const MODE = 'collect';

const HELD: Record<string, keyof Input> = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const NO_INPUT: Input = { left: false, right: false, thrust: false };

type Result = {
  score: number;
  collected: number;
  bestCombo: number;
  reason: 'mine' | 'misses' | null;
  record: boolean;
};

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  collect: 'coleta',
  combo: 'combo',
  missed: 'perdeu',
  over: 'explosao',
};

function ColetaOrbital({ width, height, character, onEvent, onPhase, onLook, onExit }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const scale = useContext(HostScaleContext);
  // nada nasce atrás dela (ela fica por cima do jogo), embaixo do placar nem embaixo
  // dos botões de toque (canto de baixo à esquerda)
  const avoid = useMemo<Box[]>(() => {
    const boxes = [character, hudBox(width, herX)];
    if (isTouch()) {
      boxes.push(touchZones(width, height, scale).left!);
    }
    return boxes;
  }, [character, width, height, herX, scale]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(width, height, avoid);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('orbita', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    collected: 0,
    bestCombo: 0,
    reason: null,
    record: false,
  });

  // a janela cresce depois de o jogo montar: acompanha o tamanho e a posição dela
  useEffect(() => {
    resizeGame(game.current!, width, height, avoid);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, avoid]);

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
      case 'collect':
        report('hit');
        break;
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({
          score: g.score,
          collected: g.collected,
          bestCombo: g.bestCombo,
          reason: e.reason,
          record,
        });
        audio.onEvent(record ? 'record' : 'over', {
          mode: MODE,
          score: g.score,
          metrics: {
            level: g.level,
            collected: g.collected,
            bestCombo: g.bestCombo,
            misses: g.misses,
            seconds: Math.round(g.time),
          },
        });
        break;
      }
      case 'start':
        break; // já avisado em start()
      default:
        report(e.kind);
    }
  };

  // um passo e um desenho por quadro
  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, input.current, dt);
    for (const e of g.events) {
      audio.engine(e.kind === 'over' && e.reason === 'misses' ? 'missed' : e.kind); // só a mina explode
      handle(e);
    }
    g.events.length = 0;
    audio.thrust(g.phase === 'playing' && g.ship.thrusting);
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / g.width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, { stars: stars.current, best: best.current, herX, t, common });
    }
    // ela acompanha a nave com o olhar
    if (g.phase === 'playing') {
      onLook?.(g.ship.x, g.ship.y);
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
              <Text style={panel.body}>{t.goal}</Text>
              <Keys lines={[common.keys.thrust, common.keys.turn, common.keys.pause]} />
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons primary={common.start} onPrimary={start} onExit={onExit} />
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
              <Text style={panel.mode}>
                {result.reason === 'mine' ? t.reason.mine : t.reason.misses(RULES.maxMisses)}
              </Text>
              <Text style={panel.score}>{POINTS[lang](result.score)}</Text>
              <Text style={panel.body}>{t.summary(result.collected, Math.max(1, result.bestCombo))}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const coletaOrbital: MiniGame = {
  id: 'coleta-orbital',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: ColetaOrbital,
  // polegar esquerdo gira, o direito acelera
  touch: { left: [TOUCH.left, TOUCH.right], right: [TOUCH.up] },
  orientation: 'landscape',
};
