// Xadrez do Guará: xadrez de verdade contra o Guará (níveis de Elo ~250 a ~1000 pelo motor
// do Peão Brabo) ou a dois no mesmo aparelho. As regras estão em engine.ts (e o motor em
// engine/); o tabuleiro e os controles, em DOM (ui.tsx); aqui ficam o laço, o teclado, o
// toque/mouse, os painéis e a telemetria.
//
// O motor é síncrono e roda na própria página, sem Web Worker: os níveis do Guará vão até
// Elo 1000, que busca no máximo ~11 mil nós por lance (alguns milissegundos), e a dica
// busca até 40 mil nós (profundidade 4). Os dois limites são por nós, então a interface não
// trava e o resultado é o mesmo em qualquer aparelho.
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
import {
  cancelPromotion,
  capturedBy,
  checkSquare,
  choosePromotion,
  Color,
  createGame,
  flip,
  Game,
  guaraTurn,
  helpersOn,
  hint,
  humanTurn,
  lastMove,
  LEVELS,
  levelForAge,
  material,
  Mode,
  modeId,
  moveCursor,
  movesBy,
  outcomeFor,
  Phase,
  pieceAt,
  RULES,
  scoreOf,
  startMatch,
  step,
  tap,
  togglePause,
  turn,
  undo,
  type EngineEvent,
  type PieceType,
} from './engine';
import { squareXY, tableLayout } from './layout';
import { PieceSvg } from './pieces';
import { TEXT } from './text';
import { BoardView, OptionButton, OptionRow, SideControls } from './ui';

const BEST_KEY = 'xadrez:pontos';
const OPTIONS_KEY = 'xadrez:opcoes';
const NO_HELD = {};
const SOUNDS: Partial<Record<string, Sfx>> = {
  move: 'passo',
  capture: 'estouro',
  check: 'trava',
  illegal: 'trava',
  hint: 'coleta',
  promo: 'combo',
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
const PROMO_KEYS: Record<string, PieceType> = { KeyQ: 'q', KeyR: 'r', KeyB: 'b', KeyN: 'n' };

type Options = { mode: Mode; level: number; human: Color };
type Result = {
  score: number;
  best: number;
  record: boolean;
  outcome: number;
  moves: number;
  winner: Color | null;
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

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

function Xadrez({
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
    moves: 0,
    winner: null,
  });
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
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
    const gm = game.current!;
    gm.phase = 'start';
    setPeek(false);
    setPhase('start');
  };

  const handle = (e: EngineEvent) => {
    const gm = game.current!;
    const info = { mode: modeId(gm), score: scoreOf(gm) };
    switch (e.kind) {
      case 'move': {
        audio.engine(e.promo ? 'promo' : e.capture ? 'capture' : e.check ? 'check' : 'move');
        const mine = gm.mode === 'dois' ? e.by === 'w' : e.by === gm.human;
        if (e.capture) {
          audio.onEvent(mine ? 'hit' : 'missed', info);
        }
        if (gm.mode === 'guara' && e.check) {
          onGesture?.(mine ? 'surprise' : 'wink');
        }
        const last = lastMove(gm);
        if (last) {
          const p = squareXY(layout, last.to, gm.flipped);
          onLook?.(layout.board.x + p.x + layout.cell / 2, layout.board.y + p.y + layout.cell / 2);
        }
        break;
      }
      case 'illegal':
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
        const best = record ? score : prev;
        const metrics = {
          outcome,
          moves: movesBy(gm, gm.human),
          plies: gm.moves.length,
          captures: material(gm, gm.human),
          lost: material(gm, other(gm.human)),
          hints: gm.hints,
          undos: gm.undos,
          elo: gm.mode === 'guara' ? LEVELS[gm.level]!.elo : 0,
          mate: e.outcome.reason === 'mate' ? 1 : 0,
          level: gm.mode === 'guara' ? gm.level + 1 : 1,
        };
        setResult({ score, best, record, outcome, moves: movesBy(gm, gm.human), winner: e.outcome.winner });
        // no jogo a dois não há "vitória da criança": a partida fecha como 'over'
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

  const act = (fn: (gm: Game) => void) => {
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
        } else if (/^Digit[1-5]$/.test(code)) {
          choose({ mode: 'guara', level: Number(code.slice(5)) - 1 });
        } else if (code === 'Digit6') {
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
      if (gm.promo) {
        if (PROMO_KEYS[code] || code === 'Enter' || code === 'Space') {
          act((x) => choosePromotion(x, PROMO_KEYS[code] ?? 'q'));
        } else if (code === 'Backspace') {
          act(cancelPromotion);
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
        act(hint);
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
  const pieces = Array.from({ length: 64 }, (_, sq) => pieceAt(g, sq));
  const now = turn(g);
  const helpers = helpersOn(g);
  const status =
    phase === 'over'
      ? { emoji: result.outcome === 1 ? '🏆' : result.winner === null ? '🤝' : '🐺', text: overTitle() }
      : g.mode === 'dois'
        ? { emoji: '', text: t.turnOf(now), color: now }
        : guaraTurn(g)
          ? { emoji: '🤔', text: t.thinking(characterName) }
          : { emoji: '', text: t.yourTurn, color: g.human };

  function overTitle() {
    if (result.winner === null) {
      return t.draw;
    }
    if (g.mode === 'dois') {
      return t.winnerIs(result.winner);
    }
    return result.winner === g.human ? t.win : t.lose(characterName);
  }

  const message = (() => {
    if (phase === 'over' && g.outcome) {
      return t.reason[g.outcome.reason];
    }
    if (g.promo) {
      return t.msg.promo;
    }
    switch (g.message) {
      case 'check':
        return g.mode === 'dois' ? t.msg.checkOf(now) : t.msg.check;
      case 'giveCheck':
        return t.msg.giveCheck(characterName);
      case 'leavesCheck':
        return t.msg.leavesCheck;
      case 'noMoves':
        return t.msg.noMoves;
      case 'notYours':
        return g.mode === 'dois' ? t.msg.notYoursTwo(now) : t.msg.notYours;
      default:
        return null;
    }
  })();
  const tone =
    g.message === 'check' || g.message === 'leavesCheck'
      ? 'danger'
      : g.message === 'giveCheck'
        ? 'good'
        : 'info';

  const buttons =
    phase === 'over'
      ? [
          { id: 'back', emoji: '📋', label: t.buttons.back, onPress: () => setPeek(false) },
          { id: 'flip', emoji: '🔄', label: t.buttons.flip, onPress: () => act(flip) },
        ]
      : [
          ...(helpers
            ? [
                {
                  id: 'hint',
                  emoji: '💡',
                  label: t.buttons.hint,
                  onPress: () => act(hint),
                  disabled: !humanTurn(g),
                },
                {
                  id: 'undo',
                  emoji: '↩️',
                  label: t.buttons.undo,
                  onPress: () => act(undo),
                  disabled:
                    g.moves.length === 0 || (g.mode === 'guara' && g.human === 'b' && g.moves.length < 2),
                },
              ]
            : []),
          { id: 'flip', emoji: '🔄', label: t.buttons.flip, onPress: () => act(flip) },
        ];

  const captured = (['w', 'b'] as Color[]).map((c) => ({
    label: t.captured(c),
    color: other(c),
    pieces: capturedBy(g, c),
  }));

  const herX = character.x + character.width / 2;
  const levelName = g.mode === 'dois' ? t.two : `${'⭐'.repeat(g.level + 1)} ${t.levels[g.level]}`;

  return (
    <View style={StyleSheet.absoluteFill}>
      {
        <BoardView
          layout={layout}
          flipped={g.flipped}
          pieces={pieces}
          selected={g.selected}
          targets={g.targets}
          last={lastMove(g)}
          moveCount={g.moves.length}
          check={checkSquare(g)}
          hint={g.hint}
          cursor={keyboard && phase === 'playing' ? g.cursor : null}
          promo={g.promo ? { to: g.promo.to, color: now } : null}
          onPromo={(type) => act((x) => choosePromotion(x, type))}
          onCancelPromo={() => act(cancelPromotion)}
          onSquare={(sq) => {
            setKeyboard(false);
            act((x) => tap(x, sq));
          }}
        />
      }
      {(phase === 'playing' || phase === 'paused' || (phase === 'over' && peek)) && (
        <SideControls
          box={layout.controls}
          portrait={layout.portrait}
          status={status}
          message={message}
          tone={phase === 'over' ? 'info' : tone}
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
                    <span style={{ fontSize: 9, letterSpacing: -1 }}>{'⭐'.repeat(i + 1)}</span>
                    <span style={{ fontSize: 12 }}>{t.levels[i]}</span>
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
                          <PieceSvg type="k" color={c} />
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
              <Text style={panel.score}>{t.stats(result.moves, result.score)}</Text>
              {g.mode === 'guara' && result.outcome === 1 && g.level >= RULES.inviteFrom && (
                <Text style={panel.hint}>{t.invite}</Text>
              )}
              {g.mode === 'guara' && result.outcome === 0 && <Text style={panel.hint}>{t.tryEasier}</Text>}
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

export const xadrez: MiniGame = {
  id: 'xadrez',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Xadrez,
  // toca direto no tabuleiro: sem botões de toque
  orientation: 'any',
};
