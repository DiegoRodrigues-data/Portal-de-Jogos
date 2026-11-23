// Pintura de Território: recorte o véu e veja a figura escondida (o cenário colorido do
// portal, atrás do canvas transparente) aparecer. As regras estão em engine.ts, o desenho
// em render.ts; aqui ficam o laço, o teclado (e os botões de toque, que apertam as mesmas
// setas) e os painéis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  Dir,
  EngineEvent,
  Game,
  Input,
  Phase,
  resizeGame,
  RULES,
  share,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'pintura-territorio:melhor';
const MODE = 'territory';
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
const HELD = CODES;
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { hit: 'explosao', claim: 'coleta' };
type Held = Record<Dir, boolean>;
const NO_INPUT: Held = { up: false, down: false, left: false, right: false };

type Result = { score: number; level: number; opened: number; record: boolean };

function Pintura({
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
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, ageTuning(age));
  const held = useRef<Held>({ ...NO_INPUT });
  // a direção apertada por último vale enquanto estiver segurada
  const order = useRef<Dir[]>([]);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, level: 1, opened: 0, record: false });
  // recortes da partida, para a telemetria
  const claims = useRef(0);

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body);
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
    g.tuning = ageTuning(age); // para os menores, inimigos mais lentos e mais tempo protegido
    startMatch(g);
    held.current = { ...NO_INPUT };
    order.current = [];
    claims.current = 0;
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<Held>(
    HELD,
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
        order.current = [...order.current.filter((d) => d !== CODES[code]), CODES[code]];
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
      case 'claim':
        claims.current += 1;
        audio.onEvent(e.share >= RULES.comboShare ? 'combo' : 'hit', info);
        break;
      case 'hit':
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
        const opened = Math.floor(share(g) * 100);
        setResult({ score: g.score, level: g.level, opened, record });
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: { level: g.level, openedPercent: opened, cuts: claims.current },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    order.current = order.current.filter((d) => held.current[d]);
    const input: Input = { dir: order.current[order.current.length - 1] ?? null };
    step(g, input, dt);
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
      onLook?.(layout.arena.x + (g.cx + 0.5) * RULES.cell, layout.arena.y + (g.cy + 0.5) * RULES.cell);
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
              <Text style={panel.body}>
                {t.goal(characterName, Math.round(RULES.target * 100), RULES.lives)}
              </Text>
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
              <Text style={panel.title}>{t.over}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.level, result.opened)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const pinturaTerritorio: MiniGame = {
  id: 'pintura-territorio',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Pintura,
  // as quatro setas numa cruz no canto de baixo à esquerda (o dedo desliza de uma para a outra)
  touch: { dpad: { side: 'left', hold: true } },
  orientation: 'landscape',
};
