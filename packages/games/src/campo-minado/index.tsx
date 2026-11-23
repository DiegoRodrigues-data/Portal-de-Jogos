// Campo Minado Orbital: a grade cobre a tela e contorna ela e o placar. As regras estão
// em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o mouse e os
// painéis. A semente segue o modelo do Labirinto: Enter sorteia um campo novo, "Repetir
// (R)" joga o mesmo.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { formatTime, newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  cellAt,
  cellBox,
  createGame,
  cursorCell,
  EngineEvent,
  Game,
  gridFor,
  Input,
  nudge,
  open,
  panelReady,
  Phase,
  pointCursor,
  progress,
  resizeGame,
  selectSize,
  SizeId,
  SIZES,
  startMatch,
  step,
  toggleFlag,
  togglePause,
} from './engine';
import { draw } from './render';
import { CampoText, TEXT } from './text';

const MODE = 'minesweeper';
/** Recorde e últimos tempos por tamanho. */
const resultsKey = (size: SizeId) => `campo-minado:${size}`;

const HELD: Record<string, keyof Input> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const MOVES: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const SIZE_KEYS: Record<string, SizeId> = { Digit1: 'pequeno', Numpad1: 'pequeno', Digit2: 'medio', Numpad2: 'medio', Digit3: 'grande', Numpad3: 'grande' };
const NO_INPUT: Input = { up: false, down: false, left: false, right: false };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { start: 'largada', open: 'passo', bigOpen: 'coleta', hugeOpen: 'combo', flag: 'quique', unflag: 'passo', blocked: 'trava', boom: 'explosao' };

type Result = { time: number; opened: number; total: number; record: boolean };

function SizeChooser({ chosen, onChoose, info, results, t }: { chosen: SizeId; onChoose: (size: SizeId) => void; info: Record<SizeId, { cells: number; mines: number }>; results: Record<SizeId, Results>; t: CampoText }) {
  return (
    <View style={styles.sizes}>
      {SIZES.map((size, i) => {
        const best = results[size].best;
        return (
          <Pressable key={size} style={[styles.size, size === chosen && styles.chosen]} onPress={() => onChoose(size)}>
            <Text style={styles.sizeName}>{`${i + 1}  ${t.sizes[size]}`}</Text>
            <Text style={styles.sizeLine}>
              {t.sizeLine(info[size].cells, info[size].mines)}
              {best !== null ? ` · ${formatTime(best)}` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function CampoMinado({ width, height, character, characterName, onEvent, onLook, onExit }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const results = useRef({} as Record<SizeId, Results>);
  if (!results.current.pequeno) {
    SIZES.forEach((size) => (results.current[size] = loadResults(resultsKey(size))));
  }
  // o tamanho marcado no painel; no fim, vale para o próximo "Novo campo"
  const [chosen, setChosen] = useState<SizeId>('pequeno');
  const [phase, setPhase] = useState<Phase>('start');
  const [ready, setReady] = useState(false);
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ time: 0, opened: 0, total: 0, record: false });
  const info = useMemo(() => {
    const grid = (size: SizeId) => gridFor(size, layout.arena.width, layout.arena.height, body, layout.hudBox);
    return { pequeno: grid('pequeno'), medio: grid('medio'), grande: grid('grande') };
  }, [layout, body]);

  // a janela cresce depois de o jogo montar
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, layout.hudBox);
    const c = canvas.current;
    if (c) {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body]);

  const begin = useCallback((seed: number, size: SizeId) => {
    const g = game.current!;
    startMatch(g, seed, size);
    input.current = { ...NO_INPUT };
    setChosen(size);
    setPhase(g.phase);
  }, []);
  const newField = () => begin(newSeed(), chosen);
  const repeat = () => begin(game.current!.seed, game.current!.size);
  const choose = (size: SizeId) => {
    setChosen(size);
    selectSize(game.current!, size);
  };

  useGameKeys(
    HELD,
    input,
    (code) => {
      const g = game.current!;
      const ended = panelReady(g);
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (MOVES[code]) {
        nudge(g, MOVES[code][0], MOVES[code][1]);
      } else if (SIZE_KEYS[code] && (g.phase === 'start' || ended)) {
        choose(SIZE_KEYS[code]);
      } else if (code === 'Enter' && (g.phase === 'start' || ended)) {
        newField();
      } else if (code === 'KeyR' && ended) {
        repeat();
      } else if (code === 'Enter' || code === 'Space') {
        open(g, cursorCell(g));
      } else if (code === 'KeyF') {
        toggleFlag(g, cursorCell(g));
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, value?: string) => audio.onEvent(event, { mode: MODE, score: game.current!.opened, result: value });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const total = g.cells - g.mines;
    switch (e.kind) {
      case 'start':
        report('start');
        break;
      case 'bigOpen':
        report('hit');
        break;
      case 'hugeOpen':
        report('combo');
        break;
      case 'boom':
        setResult({ time: g.time, opened: g.opened, total, record: false });
        report('over', `${Math.floor(progress(g) * 100)}%`);
        break;
      case 'win': {
        const { results: next, record } = recordResult(resultsKey(g.size), e.time, true);
        results.current[g.size] = next;
        setResult({ time: e.time, opened: g.opened, total, record });
        report(record ? 'record' : 'win', formatTime(e.time));
        break;
      }
      default:
      // 'open', 'flag', 'unflag' e 'blocked' só têm som
    }
  };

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
    const nowReady = panelReady(g);
    if (nowReady !== ready) {
      setReady(nowReady);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, { stars: stars.current, best: results.current[g.size].best, width, height, layout, t, common });
    }
    // ela acompanha o cursor com o olhar
    if (g.phase === 'playing') {
      const b = cellBox(g, cursorCell(g));
      onLook?.(layout.arena.x + b.x + b.width / 2, layout.arena.y + b.y + b.height / 2);
    }
  });

  const cellOf = (e: { clientX: number; clientY: number }) => cellAt(game.current!, e.clientX - layout.arena.x, e.clientY - layout.arena.y);
  const played = game.current.size;
  const recent = results.current[played].recent;
  const showPanel = phase !== 'playing' && (phase !== 'over' || ready);

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={(e) => pointCursor(game.current!, cellOf(e))}
        onPointerDown={(e) => {
          const g = game.current!;
          const i = cellOf(e);
          if (i < 0) {
            return;
          }
          pointCursor(g, i);
          // no Mac, Ctrl + clique também é o botão direito
          if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
            toggleFlag(g, i);
          } else if (e.button === 0) {
            open(g, i);
          }
        }}
        style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: phase === 'playing' ? 'pointer' : 'default' }}
      />
      {showPanel && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <SizeChooser chosen={chosen} onChoose={choose} info={info} results={results.current} t={t} />
              <Keys lines={[t.keys.size, t.keys.move, t.keys.open, t.keys.flag, t.keys.chord, common.keys.pause]} />
              <Text style={panel.hint}>{results.current[chosen].best !== null ? common.record(formatTime(results.current[chosen].best!)) : t.noRecord}</Text>
              <PanelButtons primary={common.startEnter} onPrimary={newField} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons primary={common.resume} onPrimary={() => togglePause(game.current!)} onExit={onExit} />
            </>
          )}
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{game.current.won ? t.won : t.lost}</Text>
              <Text style={panel.mode}>{t.sizes[played]}</Text>
              <Text style={panel.score}>{formatTime(result.time)}</Text>
              <Text style={panel.body}>{t.stats(result.opened, result.total)}</Text>
              {game.current.won && <Text style={panel.body}>{result.record ? common.newRecord : common.record(formatTime(results.current[played].best ?? result.time))}</Text>}
              {recent.length > 1 && <Text style={panel.hint}>{common.recent(recent.map(formatTime).join(' · '))}</Text>}
              <SizeChooser chosen={chosen} onChoose={choose} info={info} results={results.current} t={t} />
              <PanelButtons primary={t.newField} onPrimary={newField} onExit={onExit} more={[{ label: common.replay, onPress: repeat }]} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sizes: { gap: 6, paddingVertical: 2 },
  size: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(232, 246, 255, 0.3)' },
  chosen: { borderColor: '#7df9ff', backgroundColor: 'rgba(125, 249, 255, 0.16)' },
  sizeName: { color: '#e8f6ff', fontSize: 14, fontWeight: '700', fontFamily: 'ui-monospace, Menlo, Consolas, monospace' },
  sizeLine: { color: 'rgba(232, 246, 255, 0.75)', fontSize: 12 },
});

export const campoMinado: MiniGame = {
  id: 'campo-minado',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: CampoMinado,
};
