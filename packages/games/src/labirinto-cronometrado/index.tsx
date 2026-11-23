// Labirinto Cronometrado: pegue a chave e saia do labirinto no menor tempo. O
// labirinto cobre a área de trabalho inteira e contorna ela e o placar. O labirinto,
// o movimento e o cronômetro estão em engine.ts, o desenho em render.ts; aqui ficam o
// laço, o teclado, o layout imersivo (shared/layout, `arenaLayout`) e os painéis
// (início, pausa, fim). O estado do jogo vive numa ref e o React só re-renderiza
// quando a fase ou o nível mudam.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadResults, recordResult, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelAction, PanelButtons } from '../shared/Panel';
import { formatTime, newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  atMaxRows,
  createGame,
  Dir,
  EngineEvent,
  Game,
  Input,
  levelOf,
  nextRows,
  nudge,
  Phase,
  playerPoint,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const MODE = 'maze';
/** Recorde e últimos tempos por nível (número de linhas). */
const resultsKey = (rows: number) => `labirinto-cronometrado:${rows}-linhas`;

const HELD: Record<string, keyof Input> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const DIR: Record<string, Dir> = { KeyW: 0, ArrowUp: 0, KeyD: 1, ArrowRight: 1, KeyS: 2, ArrowDown: 2, KeyA: 3, ArrowLeft: 3 };

const NO_INPUT: Input = { up: false, down: false, left: false, right: false };

type Result = { time: number; moves: number; shortest: number; record: boolean; best: number | null; recent: number[] };

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { go: 'largada', step: 'passo', key: 'coleta', locked: 'trava' };

function LabirintoCronometrado({ width, height, character, characterName, onEvent, onLook, onExit }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const [rows, setRows] = useState<number>(RULES.rows.start);
  // a tela inteira é o jogo; ela e o placar, em coordenadas da arena, ficam fora do labirinto
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, layout.her, layout.hudBox, rows);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const best = useRef(loadResults(resultsKey(rows)).best);
  // a próxima partida é um "Próximo nível": avisa levelUp em vez de start
  const levelUp = useRef(false);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ time: 0, moves: 0, shortest: 0, record: false, best: null, recent: [] });

  // a janela cresce depois de o jogo montar: acompanha o tamanho dela e onde ela está
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
  }, [layout]);
  useEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height]);

  const begin = useCallback(
    (seed: number, n: number) => {
      const g = game.current!;
      // a grade sai do layout atual (tamanho da tela e lugar dela)
      resizeGame(g, layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
      startMatch(g, seed, n);
      best.current = loadResults(resultsKey(n)).best;
      input.current = { ...NO_INPUT };
      setRows(n);
      setPhase(g.phase);
    },
    [layout],
  );

  const newMaze = () => begin(newSeed(), game.current!.rows);
  const repeat = () => begin(game.current!.seed, game.current!.rows);
  const canGrow = !atMaxRows(rows);
  const nextLevel = () => {
    levelUp.current = true;
    begin(newSeed(), nextRows(game.current!.rows));
  };

  // perder o foco (clicou noutro app) pausa
  useGameKeys(
    HELD,
    input,
    (code) => {
      const g = game.current!;
      const ended = g.phase === 'won' || g.phase === 'over';
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code in DIR) {
        nudge(g, DIR[code]);
      } else if (code === 'Enter' && g.phase === 'start') {
        begin(newSeed(), g.rows);
      } else if (code === 'Enter' && ended) {
        newMaze();
      } else if (code === 'KeyR' && ended) {
        repeat();
      } else if (code === 'KeyN' && ended && !atMaxRows(g.rows)) {
        nextLevel();
      }
    },
    () => {
      const g = game.current;
      if (g && (g.phase === 'playing' || g.phase === 'countdown')) {
        togglePause(g);
      }
    },
  );

  const report = (event: GameEvent, result?: string) => audio.onEvent(event, { mode: MODE, score: levelOf(game.current!.rows), result });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'start':
        report(levelUp.current ? 'levelUp' : 'start');
        levelUp.current = false;
        break;
      case 'key':
        report('hit');
        break;
      case 'win': {
        const { results, record } = recordResult(resultsKey(g.rows), e.time, true);
        best.current = results.best;
        setResult({ time: e.time, moves: g.moves, shortest: g.shortest, record, best: results.best, recent: results.recent });
        report(record ? 'record' : 'win', formatTime(e.time));
        break;
      }
      case 'over':
        setResult({ time: g.time, moves: g.moves, shortest: g.shortest, record: false, best: best.current, recent: [] });
        report('over', formatTime(g.time));
        break;
      default:
      // 'go', 'step' e 'locked' só têm desenho e som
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
      draw(ctx, g, { width, height, layout, stars: stars.current, best: best.current, level: levelOf(g.rows), t, common });
    }
    // ela acompanha o marcador com o olhar
    if (g.phase === 'playing' || g.phase === 'countdown') {
      const p = playerPoint(g);
      onLook?.(layout.arena.x + p.x, layout.arena.y + p.y);
    }
  });

  const ended: PanelAction[] = [];
  if (canGrow) {
    ended.push({ label: t.nextLevel, onPress: nextLevel });
  }
  ended.push({ label: common.replay, onPress: repeat });
  const playing = phase === 'playing' || phase === 'countdown';

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas ref={canvas} style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: playing ? 'none' : 'default' }} />
      {!playing && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Keys lines={[t.walkKeys, common.keys.pause]} />
              <Text style={panel.hint}>
                {best.current !== null ? t.levelBest(levelOf(rows), formatTime(best.current)) : t.noRecord}
              </Text>
              <PanelButtons primary={common.startEnter} onPrimary={() => begin(newSeed(), rows)} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons primary={common.resume} onPrimary={() => togglePause(game.current!)} onExit={onExit} />
            </>
          )}
          {(phase === 'won' || phase === 'over') && (
            <>
              <Text style={panel.title}>{phase === 'won' ? t.won : t.timeUp}</Text>
              <Text style={panel.mode}>{t.levelRows(levelOf(rows), rows)}</Text>
              <Text style={panel.score}>{formatTime(result.time)}</Text>
              <Text style={panel.body}>{t.moves(result.moves, result.shortest)}</Text>
              {phase === 'won' && (
                <Text style={panel.body}>
                  {result.record ? common.newRecord : common.record(result.best !== null ? formatTime(result.best) : '—')}
                </Text>
              )}
              {result.recent.length > 1 && <Text style={panel.hint}>{common.recent(result.recent.map(formatTime).join(' · '))}</Text>}
              <PanelButtons primary={t.newMaze} onPrimary={newMaze} onExit={onExit} more={ended} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const labirintoCronometrado: MiniGame = {
  id: 'labirinto-cronometrado',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: LabirintoCronometrado,
};
