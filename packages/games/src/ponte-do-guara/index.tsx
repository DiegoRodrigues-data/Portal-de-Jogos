// Ponte do Guará: desenhe a ponte com a tinta que tem e aperte IR; o Guará atravessa
// sozinho. As regras e a física estão em engine.ts, o desenho em render.ts; aqui ficam o
// laço, o teclado, o ponteiro (mouse e dedo desenham igual) e os painéis. Os botões IR e
// desfazer são desenhados no canvas, do mesmo tamanho na tela em qualquer aparelho.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { ageTuning } from '../shared/age';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  beginStroke,
  buttonAt,
  clearStrokes,
  createGame,
  endStroke,
  EngineEvent,
  extendStroke,
  Game,
  go,
  inkSavedPct,
  Phase,
  resizeGame,
  RULES,
  setButtons,
  startMatch,
  step,
  togglePause,
  undo,
} from './engine';
import { GuaraSprite, loadGuara } from './guara';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'ponte-do-guara:melhor';
const MODE = 'bridge';
const NO_HELD: Record<string, never> = {};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  inkOut: 'trava',
  undo: 'quique',
  go: 'largada',
  step: 'passo',
  arrive: 'coleta',
  fall: 'perdeu',
  stuck: 'trava',
};

type Result = { score: number; cleared: number; saved: number; falls: number; record: boolean };

function PonteDoGuara({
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
  const body = useMemo(() => herBody(layout.her), [layout]);
  const scale = useContext(HostScaleContext);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const stars = useRef(makeStars(140));
  const held = useRef<Record<string, never>>({});
  const sprite = useRef<GuaraSprite | null>(null);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, cleared: 0, saved: 0, falls: 0, record: false });

  useEffect(() => {
    sprite.current = loadGuara(portrait, ['neutral', 'joy', 'surprise', 'sad']);
    // o mascote não muda durante o jogo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const g = game.current!;
    resizeGame(g, layout.arena.width, layout.arena.height, body, layout.hudBox);
    const bar = touchZones(width, height, scale, { at: { x: layout.arena.x, y: 0 } }).bar;
    setButtons(g, RULES.buttonScreen / (scale || 1), bar);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body, scale]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores: mais tinta, buraco menor, ele anda mais devagar
    startMatch(g);
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys(
    NO_HELD,
    held,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (
        (code === 'KeyR' && (g.phase === 'over' || g.phase === 'won')) ||
        (code === 'Enter' && (g.phase === 'start' || g.phase === 'over' || g.phase === 'won'))
      ) {
        start();
      } else if (code === 'Space' || code === 'Enter') {
        go(g);
      } else if (code === 'Backspace' || code === 'KeyZ') {
        undo(g);
      } else if (code === 'KeyC') {
        clearStrokes(g);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const finish = (g: Game, won: boolean) => {
    const record = g.score > best.current;
    if (record) {
      best.current = g.score;
      saveBest(BEST_KEY, g.score);
    }
    setResult({ score: g.score, cleared: g.cleared, saved: inkSavedPct(g), falls: g.falls, record });
    audio.onEvent(record ? 'record' : won ? 'win' : 'over', {
      mode: MODE,
      score: g.score,
      metrics: { level: g.cleared, inkSavedPct: inkSavedPct(g), falls: g.falls, strokes: g.strokeCount },
    });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'arrive':
        audio.onEvent('hit', info);
        break;
      case 'fall':
      case 'stuck':
        audio.onEvent('lifeLost', info);
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'over':
        finish(g, false);
        break;
      case 'win':
        finish(g, true);
        break;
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
        best: best.current,
        width,
        height,
        layout,
        t,
        common,
        herX,
        sprite: sprite.current,
      });
    }
    if (g.phase === 'playing') {
      // ele olha para o Guará pequeno (ou para o traço que está saindo)
      const d = g.drawing?.points[g.drawing.points.length - 1];
      const x = d ? d.x : g.walker.x;
      const y = d ? d.y : g.walker.y - RULES.bodyHeight / 2;
      onLook?.(layout.arena.x + x, layout.arena.y + y);
    }
  });

  const point = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    return { x: p.x - layout.arena.x, y: p.y - layout.arena.y };
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          const g = game.current!;
          if (e.button !== 0 || g.phase !== 'playing') {
            return;
          }
          const p = point(e);
          const b = buttonAt(g, p.x, p.y);
          if (b === 'go') {
            go(g);
          } else if (b === 'undo') {
            undo(g);
          } else if (beginStroke(g, p.x, p.y)) {
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          const g = game.current!;
          if (g.drawing) {
            const p = point(e);
            extendStroke(g, p.x, p.y);
          }
        }}
        onPointerUp={() => endStroke(game.current!)}
        onPointerCancel={() => endStroke(game.current!)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'crosshair' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Text style={panel.hint}>{t.legend}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.draw, t.keys.go, t.keys.undo, common.keys.pause]} />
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
          {(phase === 'over' || phase === 'won') && (
            <>
              <Text style={panel.title}>{phase === 'won' ? t.won : t.over}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.cleared, result.saved, result.falls)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const ponteDoGuara: MiniGame = {
  id: 'ponte-do-guara',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: PonteDoGuara,
  // desenha com o dedo direto na tela; os botões IR e desfazer ficam no próprio canvas.
  // Deitado: o buraco precisa de largura
  orientation: 'landscape',
};
