// Canal da Chuva: gire os canos para a água da nuvem chegar à horta. As regras estão em
// engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o toque/mouse e os
// painéis. Tocar (ou clicar) num cano gira; no teclado, as setas escolhem e espaço gira.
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
  cellAt,
  cellBox,
  createGame,
  cursorCell,
  Dir,
  EngineEvent,
  Game,
  moveCursor,
  Phase,
  resizeGame,
  rotate,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'canal-da-chuva:melhor';
const MODE = 'pipes';
const ARROWS: Record<string, Dir> = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowRight: 1,
  KeyD: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowLeft: 3,
  KeyA: 3,
};
const TURN_KEYS = new Set(['Space', 'Enter']);
const NO_HELD: Record<string, never> = {};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  rotate: 'passo',
  connect: 'coleta',
  hint: 'raspao',
};

type Result = { score: number; levels: number; rotations: number; hints: number; record: boolean };

function CanalDaChuva({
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
  // a grade fica fora do mascote, do placar e da barra do portal (o toque iria para o botão)
  const scale = useContext(HostScaleContext);
  const holes = useMemo(() => {
    const bar = touchZones(width, height, scale, { left: 0, right: 0, at: { x: layout.arena.x, y: 0 } }).bar;
    return [herBody(layout.her), layout.hudBox, bar];
  }, [layout, scale, width, height]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, holes, ageTuning(age));
  const stars = useRef(makeStars(140));
  const held = useRef<Record<string, never>>({});
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    score: 0,
    levels: 0,
    rotations: 0,
    hints: 0,
    record: false,
  });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, holes);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, holes]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, grade menor, sem tês e dica mais cedo
    startMatch(g);
    g.events.length = 0;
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
        (code === 'KeyR' && g.phase === 'won') ||
        (code === 'Enter' && (g.phase === 'start' || g.phase === 'won'))
      ) {
        start();
      } else if (code in ARROWS) {
        moveCursor(g, ARROWS[code]);
      } else if (TURN_KEYS.has(code)) {
        rotate(g, cursorCell(g));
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
      case 'connect':
        audio.onEvent('hit', info);
        break;
      case 'hint':
        // pedir ajuda não é erro (mesma regra dos jogos de conteúdo); a eficiência já mede os giros
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'win': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({ score: g.score, levels: g.level, rotations: g.rotations, hints: g.hints, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: { level: g.level, rotations: g.rotations, hints: g.hints, seconds: Math.round(g.time) },
        });
        break;
      }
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, t, common, herX });
    }
    if (g.phase === 'playing' && g.cells.length > 0) {
      // ele olha para o cano escolhido (ou, com a água correndo, para a horta)
      const b = cellBox(g, g.flow ? g.flow.path[g.flow.path.length - 1] : cursorCell(g));
      onLook?.(layout.arena.x + b.x + b.width / 2, layout.arena.y + b.y + b.height / 2);
    }
  });

  const cellOf = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    return cellAt(game.current!, p.x - layout.arena.x, p.y - layout.arena.y);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerMove={(e) => {
          const g = game.current!;
          const i = e.pointerType === 'mouse' ? cellOf(e) : -1;
          if (i >= 0 && g.phase === 'playing') {
            g.cx = i % g.grid.cols;
            g.cy = Math.floor(i / g.grid.cols);
          }
        }}
        onPointerDown={(e) => {
          if (e.button === 0) {
            rotate(game.current!, cellOf(e));
          }
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'pointer' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.levels)}</Text>
              <Text style={panel.hint}>{t.legend}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.move, t.keys.turn, common.keys.pause]} />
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
          {phase === 'won' && (
            <>
              <Text style={panel.title}>{t.won}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.levels, result.rotations, result.hints)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const canalDaChuva: MiniGame = {
  id: 'canal-da-chuva',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: CanalDaChuva,
  // toca direto nos canos: sem botões; em pé, a grade vira e fica alta
  orientation: 'any',
};
