// Pega-Presente: ela arremessa, você apanha na cesta. As regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, o teclado, o toque e os painéis. No toque (ou
// com o botão do mouse), a cesta vai até onde o dedo está, pela mesma física das setas.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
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
  RULES,
  startMatch,
  steerTo,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'pega-presente:melhor';
const MODE = 'catch';
const HELD: Record<string, keyof Input> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  throw: 'pulo',
  catch: 'coleta',
  heal: 'combo',
  bomb: 'explosao',
  dropped: 'perdeu',
  fizzle: 'estouro',
  comboUp: 'combo',
};

type Result = { score: number; level: number; caught: number; combo: number; record: boolean };

function PegaPresente({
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
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const stars = useRef(makeStars(140));
  const input = useRef<Input>({ left: false, right: false });
  // para onde o dedo mandou a cesta (coordenadas da arena); null com as setas
  const target = useRef<number | null>(null);
  const finger = useRef<number | null>(null);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, level: 1, caught: 0, combo: 0, record: false });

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
    g.tuning = ageTuning(age); // para os menores, os itens caem mais devagar e mais espaçados
    startMatch(g);
    target.current = null;
    finger.current = null;
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<Input>(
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

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'toss':
        // o gesto de arremessar: não em todo item, para ela não ficar agitada
        onGesture?.('greet');
        break;
      case 'catch':
        audio.onEvent('hit', info);
        break;
      case 'comboUp':
        audio.onEvent('combo', info);
        break;
      case 'bomb':
        audio.onEvent('struck', info);
        break;
      case 'dropped':
        audio.onEvent(e.costLife ? 'lifeLost' : 'missed', info);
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
        setResult({ score: g.score, level: g.level, caught: g.caught, combo: g.bestCombo, record });
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: { level: g.level, caught: g.caught, bestCombo: g.bestCombo },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    let move = input.current;
    if (move.left || move.right) {
      // as setas mandam: esquece o dedo
      target.current = null;
    } else if (target.current !== null) {
      move = steerTo(g, target.current);
      if (finger.current === null && !move.left && !move.right && g.basketV === 0) {
        // tocou e soltou: a cesta chegou
        target.current = null;
      }
    }
    step(g, move, dt);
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, t, common, herX });
    }
    if (g.phase === 'playing') {
      // ela olha para o que vai chegar primeiro; sem nada no ar, para a cesta
      let next = null as Game['items'][number] | null;
      for (const it of g.items) {
        if (!it.passed && (!next || it.landAt < next.landAt)) {
          next = it;
        }
      }
      onLook?.(layout.arena.x + (next ? next.x : g.basketX), layout.arena.y + (next ? next.y : g.catchY));
    }
  });

  const aim = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const x = localPoint(e, width, height).x - layout.arena.x;
    finger.current = x;
    target.current = x;
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button === 0) {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            aim(e);
          }
        }}
        onPointerMove={(e) => {
          if (finger.current !== null) {
            aim(e);
          }
        }}
        onPointerUp={() => {
          finger.current = null;
        }}
        onPointerCancel={() => {
          finger.current = null;
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'none' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.lives)}</Text>
              <Text style={panel.hint}>{t.legend(RULES.giftPoints, RULES.starPoints)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.move, common.keys.pause]} />
              )}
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
              <Text style={panel.body}>{t.stats(result.level, result.caught, result.combo)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const pegaPresente: MiniGame = {
  id: 'pega-presente',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: PegaPresente,
  // a cesta segue o dedo na tela (sem botões: os do canto cobririam a cesta); deitado, o vão
  // livre ao lado dela é largo
  orientation: 'landscape',
};
