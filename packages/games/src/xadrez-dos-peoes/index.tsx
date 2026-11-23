// Xadrez dos Peões: só peões, para 5–7 anos, contra o Guará (Sonolento, Comilão, Esperto)
// ou a dois no mesmo aparelho. Regras em engine.ts; o tabuleiro, os controles e a mesa vêm
// do Xadrez do Guará (../xadrez/ui.tsx e layout.ts). Aqui ficam o laço, o teclado, o
// toque/mouse, os painéis e a telemetria.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { ageTuning } from '../shared/age';
import type { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { mulberry32, newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import { StyleSheet, Text, View } from '../shared/ui';
import type { MiniGame, MiniGameProps } from '../types';
import { squareXY, tableLayout } from '../xadrez/layout';
import { PieceSvg } from '../xadrez/pieces';
import { BoardView, OptionButton, OptionRow, SideControls } from '../xadrez/ui';
import {
  capturesBy,
  Color,
  createGame,
  flip,
  Game,
  guaraTurn,
  hint,
  humanTurn,
  LEVELS,
  levelForAge,
  Mode,
  modeId,
  moveCursor,
  movesBy,
  nearEnd,
  other,
  outcomeFor,
  Phase,
  scoreOf,
  startMatch,
  step,
  tap,
  togglePause,
  undo,
  type EngineEvent,
} from './engine';
import { TEXT } from './text';

const BEST_KEY = 'xadrez-dos-peoes:pontos';
const OPTIONS_KEY = 'xadrez-dos-peoes:opcoes';
const NO_HELD = {};
const SOUNDS: Partial<Record<string, Sfx>> = {
  move: 'passo',
  capture: 'estouro',
  near: 'raspao',
  hint: 'coleta',
  undo: 'quique',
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

type Options = { mode: Mode; level: number; human: Color };
type Result = {
  score: number;
  best: number;
  record: boolean;
  outcome: number;
  captures: number;
  winner: Color;
};

function loadOptions(age?: number): Options {
  const fallback: Options = { mode: 'guara', level: levelForAge(age), human: 'w' };
  try {
    const raw = JSON.parse(window.localStorage.getItem(OPTIONS_KEY) ?? 'null') as Partial<Options> | null;
    if (raw && (raw.mode === 'guara' || raw.mode === 'dois')) {
      return {
        mode: raw.mode,
        level: Math.max(0, Math.min(LEVELS.length - 1, Number(raw.level) || 0)),
        human: raw.human === 'b' ? 'b' : 'w',
      };
    }
  } catch {
    // sem opções guardadas
  }
  return fallback;
}

function saveOptions(o: Options) {
  try {
    window.localStorage.setItem(OPTIONS_KEY, JSON.stringify(o));
  } catch {
    // segue sem guardar
  }
}

function Peoes({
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
  const scale = useContext(HostScaleContext);
  const layout = useMemo(
    () => tableLayout(width, height, character, scale),
    [width, height, character, scale],
  );
  const game = useRef<Game | null>(null);
  game.current ??= createGame(ageTuning(age));
  const rng = useRef(mulberry32(newSeed()));
  const input = useRef({});
  const [phase, setPhase] = useState<Phase>('start');
  const [, setVersion] = useState(0);
  const rerender = () => setVersion((v) => v + 1);
  const [options, setOptions] = useState<Options>(() => loadOptions(age));
  const [keyboard, setKeyboard] = useState(false);
  const [peek, setPeek] = useState(false);
  const [result, setResult] = useState<Result>({
    score: 0,
    best: 0,
    record: false,
    outcome: 0,
    captures: 0,
    winner: 'w',
  });
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const g = game.current;

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const choose = (o: Partial<Options>) => {
    const next = { ...options, ...o };
    setOptions(next);
    saveOptions(next);
  };

  const start = useCallback(() => {
    const gm = game.current!;
    gm.tuning = ageTuning(age); // os menores veem o lance do Guará com mais calma
    startMatch(gm, options);
    setPeek(false);
    setPhase(gm.phase);
    rerender();
    onEvent('start', { mode: modeId(gm), score: 0 });
  }, [onEvent, age, options]);

  const toStart = () => {
    game.current!.phase = 'start';
    setPeek(false);
    setPhase('start');
  };

  const handle = (e: EngineEvent) => {
    const gm = game.current!;
    const info = { mode: modeId(gm), score: scoreOf(gm) };
    switch (e.kind) {
      case 'move': {
        audio.engine(e.capture ? 'capture' : e.near ? 'near' : 'move');
        const mine = gm.mode === 'dois' ? e.by === 'w' : e.by === gm.human;
        if (e.capture) {
          audio.onEvent(mine ? 'hit' : 'missed', info);
        }
        if (gm.mode === 'guara' && e.near) {
          onGesture?.(mine ? 'surprise' : 'wink');
        }
        const p = squareXY(layout, gm.cursor, gm.flipped);
        onLook?.(layout.board.x + p.x + layout.cell / 2, layout.board.y + p.y + layout.cell / 2);
        break;
      }
      case 'hint':
      case 'undo':
        audio.engine(e.kind);
        break;
      case 'end': {
        const score = scoreOf(gm);
        const outcome = outcomeFor(gm);
        const prev = loadBest(BEST_KEY);
        const record = gm.mode === 'guara' && score > prev;
        if (record) {
          saveBest(BEST_KEY, score);
        }
        const captures = capturesBy(gm, gm.human);
        const metrics = {
          outcome,
          moves: movesBy(gm, gm.human),
          plies: gm.moves.length,
          captures,
          lost: capturesBy(gm, other(gm.human)),
          hints: gm.hints,
          undos: gm.undos,
          level: gm.mode === 'guara' ? gm.level + 1 : 1,
        };
        setResult({
          score,
          best: record ? score : prev,
          record,
          outcome,
          captures,
          winner: e.outcome.winner,
        });
        const won = gm.mode === 'guara' && outcome === 1;
        audio.onEvent(won ? 'win' : 'over', { ...info, score, metrics });
        break;
      }
    }
  };

  const flush = () => {
    const gm = game.current!;
    const changed = gm.events.length > 0;
    for (const e of gm.events) {
      handle(e);
    }
    gm.events.length = 0;
    if (gm.phase !== phase) {
      setPhase(gm.phase);
    }
    if (changed) {
      rerender();
    }
  };

  useFrameLoop((dt) => {
    step(game.current!, Math.min(dt, 0.1), rng.current);
    flush();
  });

  const act = (fn: (gm: Game) => unknown) => {
    fn(game.current!);
    flush();
    rerender();
  };

  useGameKeys(
    NO_HELD,
    input,
    (code) => {
      const gm = game.current!;
      if (code === 'Escape') {
        onExit();
        return;
      }
      if (gm.phase === 'start') {
        if (code === 'Enter' || code === 'Space') {
          start();
        } else if (/^Digit[1-3]$/.test(code)) {
          choose({ mode: 'guara', level: Number(code.slice(5)) - 1 });
        } else if (code === 'Digit4') {
          choose({ mode: 'dois' });
        } else if (code === 'KeyC') {
          choose({ human: other(options.human) });
        }
        return;
      }
      if (gm.phase === 'over') {
        if (code === 'KeyR' || code === 'Enter') {
          start();
        } else if (code === 'KeyV') {
          setPeek((v) => !v);
        }
        return;
      }
      if (code === 'KeyP') {
        act(togglePause);
        return;
      }
      if (gm.phase !== 'playing') {
        if (code === 'Enter') {
          act(togglePause);
        }
        return;
      }
      if (MOVES[code]) {
        setKeyboard(true);
        act((x) => moveCursor(x, MOVES[code][0], MOVES[code][1]));
      } else if (code === 'Enter' || code === 'Space') {
        setKeyboard(true);
        act((x) => tap(x, x.cursor));
      } else if (code === 'KeyH') {
        act((x) => hint(x, rng.current));
      } else if (code === 'KeyU' || code === 'Backspace') {
        act(undo);
      } else if (code === 'KeyF') {
        act(flip);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        act(togglePause);
      }
    },
  );

  // ------------------------------------------------------------------ tela
  const pieces = g.cells.map((c) => (c ? { type: 'p' as const, color: c } : null));
  const last = g.moves.length ? g.moves[g.moves.length - 1]! : null;
  const near = nearEnd(g.cells);

  function overTitle() {
    if (g.mode === 'dois') {
      return t.winnerIs(result.winner);
    }
    return result.winner === g.human ? t.win : t.lose(characterName);
  }

  const status =
    phase === 'over'
      ? { emoji: result.outcome === 1 ? '🏆' : '🐺', text: overTitle() }
      : g.mode === 'dois'
        ? { emoji: '', text: t.turnOf(g.side), color: g.side }
        : guaraTurn(g)
          ? { emoji: '🤔', text: t.thinking(characterName) }
          : { emoji: '', text: t.yourTurn, color: g.human };

  const message = (() => {
    if (phase === 'over' && g.outcome) {
      return t.reason[g.outcome.reason];
    }
    switch (g.message) {
      case 'noMoves':
        return t.msg.noMoves;
      case 'notYours':
        return g.mode === 'dois' ? t.msg.notYoursTwo(g.side) : t.msg.notYours;
      default:
        return near.some((s) => g.cells[s] !== g.side) && humanTurn(g) ? t.msg.near : null;
    }
  })();

  const buttons =
    phase === 'over'
      ? [
          { id: 'back', emoji: '📋', label: t.buttons.back, onPress: () => setPeek(false) },
          { id: 'flip', emoji: '🔄', label: t.buttons.flip, onPress: () => act(flip) },
        ]
      : [
          {
            id: 'hint',
            emoji: '💡',
            label: t.buttons.hint,
            onPress: () => act((x) => hint(x, rng.current)),
            disabled: !humanTurn(g),
          },
          {
            id: 'undo',
            emoji: '↩️',
            label: t.buttons.undo,
            onPress: () => act(undo),
            disabled: g.moves.length === 0 || (g.mode === 'guara' && g.human === 'b' && g.moves.length < 2),
          },
          { id: 'flip', emoji: '🔄', label: t.buttons.flip, onPress: () => act(flip) },
        ];

  const captured = (['w', 'b'] as Color[]).map((c) => ({
    label: t.captured(c),
    color: other(c),
    pieces: Array<'p'>(capturesBy(g, c)).fill('p'),
  }));

  const herX = character.x + character.width / 2;
  const levelName = g.mode === 'dois' ? t.two : t.levels[g.level]!.join(' ');

  return (
    <View style={StyleSheet.absoluteFill}>
      <BoardView
        layout={layout}
        flipped={g.flipped}
        pieces={pieces}
        selected={g.selected}
        targets={g.targets}
        last={last}
        moveCount={g.moves.length}
        hint={g.hint}
        glow={near}
        cursor={keyboard && phase === 'playing' ? g.cursor : null}
        onSquare={(sq) => {
          setKeyboard(false);
          act((x) => tap(x, sq));
        }}
      />
      {(phase === 'playing' || phase === 'paused' || (phase === 'over' && peek)) && (
        <SideControls
          box={layout.controls}
          portrait={layout.portrait}
          status={status}
          message={message}
          tone={phase !== 'over' && !g.message && message ? 'danger' : 'info'}
          buttons={buttons}
          captured={captured}
        />
      )}
      {phase !== 'playing' && !(phase === 'over' && peek) && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <OptionRow label={t.opponent}>
                {LEVELS.map((l, i) => (
                  <OptionButton
                    key={l.id}
                    active={options.mode === 'guara' && options.level === i}
                    onPress={() => choose({ mode: 'guara', level: i })}
                  >
                    <span style={{ fontSize: 24 }}>{t.levels[i]![0]}</span>
                    <span style={{ fontSize: 12 }}>{t.levels[i]![1]}</span>
                  </OptionButton>
                ))}
                <OptionButton wide active={options.mode === 'dois'} onPress={() => choose({ mode: 'dois' })}>
                  <span>👫 {t.two}</span>
                </OptionButton>
              </OptionRow>
              {options.mode === 'guara' && (
                <OptionRow label={t.yourPieces}>
                  {(['w', 'b'] as Color[]).map((c) => (
                    <OptionButton key={c} active={options.human === c} onPress={() => choose({ human: c })}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 26, height: 26 }}>
                          <PieceSvg type="p" color={c} />
                        </span>
                        {t.colors[c]}
                      </span>
                    </OptionButton>
                  ))}
                </OptionRow>
              )}
              <Keys lines={[t.keys.move, t.keys.pick, t.keys.help, common.keys.pause]} />
              {loadBest(BEST_KEY) > 0 && <Text style={panel.hint}>{common.record(loadBest(BEST_KEY))}</Text>}
              <PanelButtons primary={t.play} onPrimary={start} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons primary={common.resume} onPrimary={() => act(togglePause)} onExit={onExit} />
            </>
          )}
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{overTitle()}</Text>
              <Text style={panel.mode}>{levelName}</Text>
              {g.outcome && <Text style={panel.body}>{t.reason[g.outcome.reason]}</Text>}
              <Text style={panel.score}>{t.stats(result.captures, result.score)}</Text>
              {g.mode === 'guara' && result.outcome === 0 && <Text style={panel.hint}>{t.tryAgain}</Text>}
              {g.mode === 'guara' && (
                <Text style={panel.hint}>
                  {result.record ? common.newRecord : common.record(result.best)}
                </Text>
              )}
              <PanelButtons
                primary={t.again}
                onPrimary={start}
                onExit={onExit}
                more={[
                  { label: t.buttons.view, onPress: () => setPeek(true) },
                  { label: t.change, onPress: toStart },
                ]}
              />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const xadrezDosPeoes: MiniGame = {
  id: 'xadrez-dos-peoes',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Peoes,
  // toca direto no tabuleiro: sem botões de toque
  orientation: 'any',
};
