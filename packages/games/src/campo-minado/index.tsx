// Campo Minado Orbital: a grade cobre a tela e contorna a Lumi, o placar e os botões do
// portal. As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado, o toque/mouse e os painéis. No toque: tocar abre, segurar o dedo (~0,45 s) põe
// bandeira, e o botão 🚩 troca o que o toque faz (abrir ou bandeira). A semente segue o
// modelo do Labirinto: Enter sorteia um campo novo, "Repetir (R)" joga o mesmo.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { isTouch, localPoint, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { formatTime, newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import { setTouchToggle } from '../host/TouchControls';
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
  portalHoles,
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

/** Segurar o dedo numa casa por este tempo põe (ou tira) a bandeira. */
const LONG_PRESS_MS = 450;
/** Tecla (e botão de toque 🚩) que troca o que o toque/clique faz: abrir ou bandeira. */
const FLAG_MODE_KEY = 'KeyB';
/** Recorde e últimos tempos por tamanho. */
const resultsKey = (size: SizeId) => `campo-minado:${size}`;

const HELD: Record<string, keyof Input> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const MOVES: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
const SIZE_KEYS: Record<string, SizeId> = {
  Digit1: 'pequeno',
  Numpad1: 'pequeno',
  Digit2: 'medio',
  Numpad2: 'medio',
  Digit3: 'grande',
  Numpad3: 'grande',
};
const NO_INPUT: Input = { up: false, down: false, left: false, right: false };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  start: 'largada',
  open: 'passo',
  bigOpen: 'coleta',
  hugeOpen: 'combo',
  flag: 'quique',
  unflag: 'passo',
  blocked: 'trava',
  boom: 'explosao',
};

type Result = { time: number; opened: number; total: number; record: boolean };

function SizeChooser({
  chosen,
  onChoose,
  info,
  results,
  t,
}: {
  chosen: SizeId;
  onChoose: (size: SizeId) => void;
  info: Record<SizeId, { cells: number; mines: number }>;
  results: Record<SizeId, Results>;
  t: CampoText;
}) {
  const touch = isTouch();
  return (
    <View style={styles.sizes}>
      {SIZES.map((size, i) => {
        const best = results[size].best;
        return (
          <Pressable
            key={size}
            style={[styles.size, size === chosen && styles.chosen]}
            onPress={() => onChoose(size)}
          >
            {/* sem o número da tecla no toque */}
            <Text style={styles.sizeName}>{touch ? t.sizes[size] : `${i + 1}  ${t.sizes[size]}`}</Text>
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

function CampoMinado({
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
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const touch = isTouch();
  const scale = useContext(HostScaleContext);
  // a grade não passa por baixo do placar nem dos botões do portal
  const holes = useMemo(
    () => [layout.hudBox, ...portalHoles(width, height, layout.arena.x, scale, touch)],
    [layout, width, height, scale, touch],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, holes);
  // o que o toque (ou o clique) faz: abrir ou pôr bandeira; e o dedo que está segurando uma casa
  const flagMode = useRef(false);
  const press = useRef<{ id: number; cell: number; x: number; y: number; at: number; done: boolean } | null>(
    null,
  );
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
    const grid = (size: SizeId) => gridFor(size, layout.arena.width, layout.arena.height, body, holes);
    return { pequeno: grid('pequeno'), medio: grid('medio'), grande: grid('grande') };
  }, [layout, body, holes]);

  // a janela cresce depois de o jogo montar
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, holes);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body, holes]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);
  // o botão 🚩 aceso mostra o modo bandeira; apaga ao sair do jogo
  useEffect(() => () => setTouchToggle(FLAG_MODE_KEY, false), []);

  const begin = useCallback(
    (seed: number, size: SizeId) => {
      const g = game.current!;
      startMatch(g, seed, size);
      input.current = { ...NO_INPUT };
      flagMode.current = false;
      setTouchToggle(FLAG_MODE_KEY, false);
      press.current = null;
      setChosen(size);
      setPhase(g.phase);
      // o modo da partida é o tamanho do campo: os tempos só se comparam no mesmo tamanho
      onEvent('start', { mode: size, score: 0 });
    },
    [onEvent],
  );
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
      } else if (code === FLAG_MODE_KEY && g.phase === 'playing') {
        flagMode.current = !flagMode.current;
        setTouchToggle(FLAG_MODE_KEY, flagMode.current);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, value?: string) =>
    audio.onEvent(event, { mode: game.current!.size, score: game.current!.opened, result: value });
  // no fim: nível = tamanho (1 a 3), casas abertas, total seguro, bandeiras e segundos
  const finalInfo = (value: string) => {
    const g = game.current!;
    return {
      mode: g.size,
      score: g.opened,
      result: value,
      metrics: {
        level: SIZES.indexOf(g.size) + 1,
        opened: g.opened,
        safeCells: g.cells - g.mines,
        mines: g.mines,
        flags: g.flags,
        seconds: Math.round(g.time),
      },
    };
  };
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const total = g.cells - g.mines;
    switch (e.kind) {
      case 'start':
        break; // já avisado em begin()
      case 'bigOpen':
        report('hit');
        break;
      case 'hugeOpen':
        report('combo');
        break;
      case 'boom':
        setResult({ time: g.time, opened: g.opened, total, record: false });
        audio.onEvent('over', finalInfo(`${Math.floor(progress(g) * 100)}%`));
        break;
      case 'win': {
        const { results: next, record } = recordResult(resultsKey(g.size), e.time, true);
        results.current[g.size] = next;
        setResult({ time: e.time, opened: g.opened, total, record });
        audio.onEvent(record ? 'record' : 'win', finalInfo(formatTime(e.time)));
        break;
      }
      default:
      // 'open', 'flag', 'unflag' e 'blocked' só têm som
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, input.current, dt);
    // dedo parado numa casa: vira bandeira
    const p = press.current;
    if (p && !p.done && g.phase === 'playing' && performance.now() - p.at >= LONG_PRESS_MS) {
      p.done = true;
      toggleFlag(g, p.cell);
      try {
        navigator.vibrate?.(25);
      } catch {
        // sem vibração
      }
    }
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
      const held = p && !p.done ? { cell: p.cell, t: (performance.now() - p.at) / LONG_PRESS_MS } : null;
      draw(ctx, g, {
        stars: stars.current,
        best: results.current[g.size].best,
        width,
        height,
        layout,
        t,
        common,
        tapMode: touch || flagMode.current ? (flagMode.current ? 'flag' : 'open') : null,
        press: held,
      });
    }
    // ela acompanha o cursor com o olhar
    if (g.phase === 'playing') {
      const b = cellBox(g, cursorCell(g));
      onLook?.(layout.arena.x + b.x + b.width / 2, layout.arena.y + b.y + b.height / 2);
    }
  });

  const pointOf = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    return { x: p.x - layout.arena.x, y: p.y - layout.arena.y };
  };
  const cellOf = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = pointOf(e);
    return cellAt(game.current!, p.x, p.y);
  };
  // toque curto (ou clique): abre, ou põe bandeira no modo 🚩
  const tap = (i: number) => {
    const g = game.current!;
    if (flagMode.current) {
      toggleFlag(g, i);
    } else {
      open(g, i);
    }
  };
  const played = game.current.size;
  const recent = results.current[played].recent;
  const showPanel = phase !== 'playing' && (phase !== 'over' || ready);

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') {
            pointCursor(game.current!, cellOf(e));
            return;
          }
          // o dedo escorregou para longe da casa: não é toque nem bandeira
          const p = press.current;
          if (p && p.id === e.pointerId) {
            const q = pointOf(e);
            if (Math.hypot(q.x - p.x, q.y - p.y) > game.current!.cell * 0.6) {
              press.current = null;
            }
          }
        }}
        onPointerDown={(e) => {
          const g = game.current!;
          const i = cellOf(e);
          if (i < 0) {
            return;
          }
          pointCursor(g, i);
          if (e.pointerType !== 'mouse') {
            // toque: decide no soltar (toque curto) ou no quadro em que completar o tempo (segurar)
            const q = pointOf(e);
            press.current = { id: e.pointerId, cell: i, x: q.x, y: q.y, at: performance.now(), done: false };
            return;
          }
          // no Mac, Ctrl + clique também é o botão direito
          if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
            toggleFlag(g, i);
          } else if (e.button === 0) {
            tap(i);
          }
        }}
        onPointerUp={(e) => {
          const p = press.current;
          if (p && p.id === e.pointerId) {
            press.current = null;
            if (!p.done) {
              tap(p.cell);
            }
          }
        }}
        onPointerCancel={() => (press.current = null)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          cursor: phase === 'playing' ? 'pointer' : 'default',
          touchAction: 'none',
          WebkitTouchCallout: 'none',
        }}
      />
      {showPanel && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <SizeChooser chosen={chosen} onChoose={choose} info={info} results={results.current} t={t} />
              {touch ? (
                <Text style={panel.hint}>{t.touchHelp}</Text>
              ) : (
                <Keys
                  lines={[
                    t.keys.size,
                    t.keys.move,
                    t.keys.open,
                    t.keys.flag,
                    t.keys.chord,
                    common.keys.pause,
                  ]}
                />
              )}
              <Text style={panel.hint}>
                {results.current[chosen].best !== null
                  ? common.record(formatTime(results.current[chosen].best!))
                  : t.noRecord}
              </Text>
              <PanelButtons primary={common.startEnter} onPrimary={newField} onExit={onExit} />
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
              <Text style={panel.title}>{game.current.won ? t.won : t.lost}</Text>
              <Text style={panel.mode}>{t.sizes[played]}</Text>
              <Text style={panel.score}>{formatTime(result.time)}</Text>
              <Text style={panel.body}>{t.stats(result.opened, result.total)}</Text>
              {game.current.won && (
                <Text style={panel.body}>
                  {result.record
                    ? common.newRecord
                    : common.record(formatTime(results.current[played].best ?? result.time))}
                </Text>
              )}
              {recent.length > 1 && (
                <Text style={panel.hint}>{common.recent(recent.map(formatTime).join(' · '))}</Text>
              )}
              <SizeChooser chosen={chosen} onChoose={choose} info={info} results={results.current} t={t} />
              <PanelButtons
                primary={t.newField}
                onPrimary={newField}
                onExit={onExit}
                more={[{ label: common.replay, onPress: repeat }]}
              />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

// botões de tamanho no visual do painel (fundo claro), com altura de dedo
const styles = StyleSheet.create({
  sizes: { gap: 8, paddingVertical: 2 },
  size: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 3,
    borderStyle: 'solid',
    borderColor: 'transparent',
    backgroundColor: '#ece6ff',
    boxShadow: '0 4px 0 0 #c9bdf5',
  },
  chosen: { borderColor: '#6c4cf5', backgroundColor: '#ffffff' },
  sizeName: { color: '#2a1f4a', fontSize: 17, fontWeight: 800 },
  sizeLine: { color: 'rgba(42, 31, 74, 0.7)', fontSize: 13 },
});

export const campoMinado: MiniGame = {
  id: 'campo-minado',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: CampoMinado,
  // toca direto nas casas; o botão 🚩 (por cima dela) troca o toque entre abrir e bandeira
  // liga/desliga o modo bandeira: aceso enquanto está ligado
  touch: { right: [{ code: FLAG_MODE_KEY, label: '🚩', color: 'rgba(240, 62, 62, 0.65)', toggle: true }] },
  orientation: 'any',
};
