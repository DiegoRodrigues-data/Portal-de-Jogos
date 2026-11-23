// Guardiã: monstrinhos caminham das bordas da tela até ela, e você os elimina com um
// orbe guardião. As regras estão em engine.ts, o desenho em render.ts; aqui ficam o
// laço, o teclado, o toque (arrastar o dedo leva o orbe até ele) e os painéis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { mapLocalized } from '../core/i18n';
import { localPoint, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { COMMON } from '../shared/text';
import { TOUCH } from '../host/TouchControls';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  firePulse,
  Game,
  Input,
  nearestThreat,
  Phase,
  resizeGame,
  RULES,
  startMatch,
  step,
  steerTo,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'guardia:melhor';
const MODE = 'guardian';
/** Espaço entra como tecla segurada só para o navegador não agir nela; o pulso sai em onPress, sem repetição. */
type Held = Input & { pulse: boolean };
const HELD: Record<string, keyof Held> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'pulse',
};
const NO_INPUT: Held = { up: false, down: false, left: false, right: false, pulse: false };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  kill: 'estouro',
  combo: 'combo',
  chip: 'quique',
  pulse: 'largada',
  pulseDenied: 'trava',
  pulseReady: 'raspao',
  struck: 'explosao',
};

type Result = { score: number; level: number; kills: number; streak: number; record: boolean };

/** Monstrinhos andam pela janela inteira: sem o limite de proporção, ela nunca fica fora da arena. */
const layoutOf = (width: number, height: number, character: MiniGameProps['character']) =>
  arenaLayout(width, height, character, Infinity);

function Guardia({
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
  const layout = useMemo(() => layoutOf(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const stars = useRef(makeStars(140));
  const input = useRef<Held>({ ...NO_INPUT });
  /** Dedo (ou mouse apertado) na tela, em coordenadas do jogo: o orbe vai até ele. */
  const drag = useRef<{ x: number; y: number } | null>(null);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('orbita', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, level: 1, kills: 0, streak: 0, record: false });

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
    g.tuning = ageTuning(age); // para os menores, monstrinhos mais lentos e mais espaçados
    startMatch(g);
    drag.current = null;
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<Held>(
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
      } else if (code === 'Space') {
        firePulse(g);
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
      case 'kill':
        audio.onEvent(e.streak % RULES.comboAt === 0 ? 'combo' : 'hit', info);
        break;
      case 'struck':
        audio.onEvent('struck', info);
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
        setResult({ score: g.score, level: g.level, kills: g.kills, streak: g.bestStreak, record });
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: { level: g.level, kills: g.kills, bestStreak: g.bestStreak },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    const d = drag.current;
    step(g, d ? steerTo(g, d.x - layout.arena.x, d.y - layout.arena.y) : input.current, dt);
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
        best: best.current,
        width,
        height,
        layout,
        t,
        common,
        herX,
        characterName,
      });
    }
    if (g.phase === 'playing') {
      // olha o orbe; quando um monstrinho chega perto, olha o perigo
      const threat = nearestThreat(g);
      onLook?.(layout.arena.x + (threat ? threat.x : g.x), layout.arena.y + (threat ? threat.y : g.y));
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          drag.current = localPoint(e, width, height);
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            drag.current = localPoint(e, width, height);
          }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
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
              <Text style={panel.body}>{t.goal(characterName, RULES.integrity)}</Text>
              <Keys lines={[t.keys.move, t.keys.pulse, common.keys.pause]} />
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
              <Text style={panel.title}>{t.over(characterName)}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.level, result.kills, result.streak)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const guardia: MiniGame = {
  id: 'guardia',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Guardia,
  // arrastar o dedo leva o orbe; o pulso fica à esquerda (embaixo à direita, cobriria a Lumi, que é o alvo)
  touch: { left: [TOUCH.action] },
  // monstrinhos vêm de todas as bordas: funciona em pé também (testado em PORTRAIT_SCREENS)
  orientation: 'any',
};
