// Blocos Caindo: encaixe as peças e limpe linhas. As regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, o teclado (e os botões de toque, que apertam
// as mesmas teclas: ◀ ▶ ▼ segurados, girar e soltar) e os painéis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { TOUCH } from '../host/TouchControls';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  boxSize,
  createGame,
  EngineEvent,
  Game,
  hardDrop,
  holdPiece,
  Phase,
  pressMove,
  rotate,
  RULES,
  startMatch,
  step,
  togglePause,
  wellLayout,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'blocos-caindo:melhor';
const MODE = 'blocks';
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  start: 'largada',
  move: 'passo',
  rotate: 'quique',
  hardDrop: 'racha',
  lock: 'racha',
  hold: 'coleta',
  denied: 'trava',
  clear: 'estouro',
  quad: 'combo',
};

type Held = { left: boolean; right: boolean; down: boolean; other: boolean };
const NO_INPUT: Held = { left: false, right: false, down: false, other: false };
// ↑ e Espaço agem só ao apertar; estão aqui para o navegador não rolar a página com eles.
const HELD: Record<string, keyof Held> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowUp: 'other',
  Space: 'other',
};

type Result = { score: number; level: number; lines: number; record: boolean };

function BlocosCaindo({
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
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const well = useMemo(() => wellLayout(layout.free, layout.arena.height, layout.hudBox), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame();
  const stars = useRef(makeStars(140));
  const held = useRef<Held>({ ...NO_INPUT });
  // com ← e → seguradas, vale a apertada por último
  const lastDx = useRef(0);
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, level: 1, lines: 0, record: false });

  useEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    startMatch(g);
    held.current = { ...NO_INPUT };
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent]);

  useGameKeys<Held>(
    HELD,
    held,
    (code) => {
      const g = game.current!;
      const dx = HELD[code] === 'left' ? -1 : HELD[code] === 'right' ? 1 : 0;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (
        (code === 'KeyR' && g.phase === 'over') ||
        (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))
      ) {
        start();
      } else if (dx !== 0) {
        lastDx.current = dx;
        pressMove(g, dx);
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        rotate(g);
      } else if (code === 'Space') {
        hardDrop(g);
      } else if (code === 'KeyC') {
        holdPiece(g);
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
      case 'clear':
        audio.onEvent('hit', info);
        break;
      case 'quad':
        audio.onEvent('combo', info);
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
        setResult({ score: g.score, level: g.level, lines: g.lines, record });
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: { level: g.level, lines: g.lines, seconds: Math.round(g.time) },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    const { left, right, down } = held.current;
    step(g, { dx: left && right ? lastDx.current : left ? -1 : right ? 1 : 0, down }, dt);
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, well, t, common });
    }
    const p = g.piece;
    if (g.phase === 'playing' && p) {
      const middle = boxSize(p.type) / 2;
      onLook?.(
        layout.arena.x + well.well.x + (p.x + middle) * well.cell,
        layout.arena.y + well.well.y + (p.y + middle) * well.cell,
      );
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
        <Panel width={width} herX={character.x + character.width / 2}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.linesPerLevel)}</Text>
              <Keys
                lines={[t.keys.move, t.keys.soft, t.keys.rotate, t.keys.drop, t.keys.hold, common.keys.pause]}
              />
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
              <Text style={panel.body}>{t.stats(result.level, result.lines)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

/** Botões de toque próprios: girar (↑) e soltar de uma vez (espaço). */
const ROTATE = { code: 'ArrowUp', label: '↻', color: 'rgba(240, 140, 0, 0.7)' };
const DROP = { code: 'Space', label: '⇓', color: 'rgba(240, 62, 62, 0.65)' };

export const blocosCaindo: MiniGame = {
  id: 'blocos-caindo',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: BlocosCaindo,
  // polegar esquerdo: ◀ ▶ e ▼ (descer rápido) segurados; direito: girar e soltar
  touch: { left: [TOUCH.left, TOUCH.right, TOUCH.down], right: [ROTATE, DROP] },
  orientation: 'landscape',
};
