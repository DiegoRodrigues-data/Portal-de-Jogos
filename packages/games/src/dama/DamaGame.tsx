// Tela da Dama (e da Dama Rápida): o tabuleiro em SVG no lado livre do Guará, a caixa
// com a vez, as explicações e os botões de dica e desfazer, e os painéis. As regras
// estão em board.ts, a partida em engine.ts e o adversário em ai.ts; aqui ficam o laço,
// o toque/mouse/teclado, os sons, os gestos do Guará e a telemetria.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { Localized } from '../core/i18n';
import { localPoint } from '../core/device';
import { useLang } from '../core/lang';
import { ageTuning } from '../shared/age';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import { Pressable, StyleSheet, Text, View } from '../shared/ui';
import type { MiniGameProps } from '../types';
import { destination, isKing, Move, sideOf } from './board';
import {
  boardLayout,
  canAct,
  candidates,
  configure,
  createGame,
  EngineEvent,
  Game,
  hint,
  humanTurn,
  KID,
  levelForAge,
  Mode,
  movablePieces,
  moveCursor,
  mustCapture,
  Phase,
  piecesLeft,
  RULES,
  scoreOf,
  squareAt,
  startMatch,
  step,
  tap,
  targets,
  telemetryMode,
  togglePause,
  undo,
  undoAllowedFor,
  VariantId,
} from './engine';
import type { DamaText } from './text';

const NO_HELD = {};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  move: 'passo',
  capture: 'estouro',
  promote: 'coleta',
  invalid: 'trava',
  undo: 'quique',
  hint: 'raspao',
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

// Cerrado: casas de terra vermelha e de palha; as peças de quem joga são flores de ipê-amarelo,
// as do Guará têm a cor do pelo dele e uma pegada.
const C = {
  light: '#f2dfb0',
  dark: '#8c5530',
  frame: '#4a2c17',
  last: 'rgba(255, 204, 0, 0.35)',
  yellow: '#ffcc33',
  yellowRim: '#b7791f',
  red: '#d9480f',
  redRim: '#7a2a06',
  select: '#4cc9f0',
  target: '#69db7c',
  victim: '#ff6b6b',
  hint: '#7df9ff',
  crown: '#fff3bf',
  ink: '#eef2ff',
  muted: '#aab4dc',
};

const center = (n: number, sq: number) => [(sq % n) + 0.5, Math.floor(sq / n) + 0.5] as const;

function Piece({ x, y, piece, opacity = 1 }: { x: number; y: number; piece: number; opacity?: number }) {
  const yellow = sideOf(piece) === 1;
  const fill = yellow ? C.yellow : C.red;
  const rim = yellow ? C.yellowRim : C.redRim;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={0.4} cy={0.05} fill="rgba(0,0,0,0.35)" />
      <circle r={0.38} fill={fill} stroke={rim} strokeWidth={0.06} />
      <circle r={0.27} fill="none" stroke={rim} strokeWidth={0.03} opacity={0.6} />
      {isKing(piece) ? (
        <path
          d="M-0.2 0.1 L-0.24 -0.13 L-0.11 -0.02 L0 -0.19 L0.11 -0.02 L0.24 -0.13 L0.2 0.1 Z"
          fill={C.crown}
          stroke={rim}
          strokeWidth={0.03}
          strokeLinejoin="round"
        />
      ) : yellow ? (
        // flor de ipê: cinco pétalas
        <g fill={rim} opacity={0.55}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} rx={0.05} ry={0.11} cy={-0.1} transform={`rotate(${a})`} />
          ))}
        </g>
      ) : (
        // pegada do Guará
        <g fill={rim} opacity={0.6}>
          <ellipse rx={0.1} ry={0.08} cy={0.06} />
          <circle r={0.04} cx={-0.11} cy={-0.06} />
          <circle r={0.04} cx={-0.04} cy={-0.13} />
          <circle r={0.04} cx={0.04} cy={-0.13} />
          <circle r={0.04} cx={0.11} cy={-0.06} />
        </g>
      )}
    </g>
  );
}

/** Onde a peça do lance animado está agora (em casas), e quantas capturas já passaram. */
function animAt(g: Game): { x: number; y: number; passed: number } | null {
  const a = g.anim;
  if (!a) {
    return null;
  }
  const n = g.rules.size;
  const points = [a.move.from, ...a.move.path].map((s) => center(n, s));
  const k = Math.min(1, a.t / (a.duration || 1)) * a.move.path.length;
  const i = Math.min(a.move.path.length - 1, Math.floor(k));
  const f = k - i;
  const ease = f * f * (3 - 2 * f);
  return {
    x: points[i][0] + (points[i + 1][0] - points[i][0]) * ease,
    y: points[i][1] + (points[i + 1][1] - points[i][1]) * ease,
    passed: k >= a.move.path.length ? a.move.path.length : Math.floor(k + 0.5),
  };
}

function Board({ g, keyboard }: { g: Game; keyboard: boolean }) {
  const n = g.rules.size;
  const cells = g.anim ? g.anim.before : g.pos.cells;
  const moving = animAt(g);
  const act = canAct(g);
  const cands = act ? candidates(g) : [];
  const { next, final } = act ? targets(g) : { next: new Set<number>(), final: new Set<number>() };
  const victims = new Set(cands.flatMap((m) => m.captured));
  const forced = act && mustCapture(g) ? movablePieces(g) : new Set<number>();
  const last = g.anim ? null : g.lastMove;
  const hintPath: Move | null = act ? g.hint : null;
  const squares = [];
  for (let sq = 0; sq < n * n; sq++) {
    const x = sq % n;
    const y = Math.floor(sq / n);
    const dark = (x + y) % 2 === 1;
    squares.push(<rect key={sq} x={x} y={y} width={1} height={1} fill={dark ? C.dark : C.light} />);
  }
  const ring = (sq: number, color: string, key: string, r = 0.45, w = 0.07, pulse = false) => {
    const [x, y] = center(n, sq);
    return (
      <circle key={key} cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={w}>
        {pulse && <animate attributeName="opacity" values="1;0.25;1" dur="1.2s" repeatCount="indefinite" />}
      </circle>
    );
  };
  return (
    <>
      {squares}
      {last &&
        [last.from, destination(last)].map((s) => (
          <rect key={`l${s}`} x={s % n} y={Math.floor(s / n)} width={1} height={1} fill={C.last} />
        ))}
      {cells.map((p, sq) => {
        if (p === 0 || (g.anim && sq === g.anim.move.from)) {
          return null;
        }
        const [x, y] = center(n, sq);
        let opacity = 1;
        if (g.anim && moving) {
          const i = g.anim.move.captured.indexOf(sq);
          if (i >= 0 && i < moving.passed) {
            opacity = 0.25;
          }
        }
        return <Piece key={sq} x={x} y={y} piece={p} opacity={opacity} />;
      })}
      {g.anim && moving && <Piece x={moving.x} y={moving.y} piece={g.anim.before[g.anim.move.from]} />}
      {[...forced].map((s) => ring(s, C.yellow, `f${s}`, 0.46, 0.08, true))}
      {g.selected !== null && act && ring(g.selected, C.select, 'sel', 0.46, 0.09)}
      {[...victims].map((s) => ring(s, C.victim, `v${s}`, 0.3, 0.06))}
      {g.partial.map((s) => ring(s, C.select, `p${s}`, 0.18, 0.06))}
      {[...next].map((s) => {
        const [x, y] = center(n, s);
        return <circle key={`n${s}`} cx={x} cy={y} r={0.14} fill={C.target} opacity={0.9} />;
      })}
      {[...final].filter((s) => !next.has(s)).map((s) => ring(s, C.target, `t${s}`, 0.3, 0.07))}
      {hintPath && (
        <polyline
          points={[hintPath.from, ...hintPath.path].map((s) => center(n, s).join(',')).join(' ')}
          fill="none"
          stroke={C.hint}
          strokeWidth={0.08}
          strokeDasharray="0.15 0.1"
          strokeLinecap="round"
        />
      )}
      {keyboard && act && (
        <rect
          x={(g.cursor % n) + 0.04}
          y={Math.floor(g.cursor / n) + 0.04}
          width={0.92}
          height={0.92}
          fill="none"
          stroke="#ffffff"
          strokeWidth={0.06}
          rx={0.08}
        />
      )}
    </>
  );
}

type Result = { title: string; why: string; stats: string; score: number };

/** A tela de um jogo de damas (`variant`), com os textos dele. */
export function makeDamaGame(variant: VariantId, TEXT: Localized<DamaText>) {
  function DamaGame({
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
    const scale = useContext(HostScaleContext);
    const layout = useMemo(() => {
      const bar = touchZones(width, height, scale, { left: 0, right: 0 }).bar;
      return boardLayout(width, height, character, bar);
    }, [width, height, character, scale]);
    const game = useRef<Game | null>(null);
    game.current ??= createGame(variant, {
      level: levelForAge(variant, age),
      tuning: ageTuning(age),
      undo: undoAllowedFor(variant, age),
    });
    const input = useRef({});
    const [phase, setPhase] = useState<Phase>('start');
    const [, setVersion] = useState(0);
    const shown = useRef(-1);
    const [keyboard, setKeyboard] = useState(false);
    const [result, setResult] = useState<Result>({ title: '', why: '', stats: '', score: 0 });
    const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
    const g = game.current;
    const two = g.mode === 'dois-jogadores';
    const colorName = (side: number) => (side === 1 ? t.yellow : t.red);

    useEffect(() => onPhase?.(phase), [phase, onPhase]);

    const start = useCallback(() => {
      const x = game.current!;
      x.tuning = ageTuning(age);
      startMatch(x);
      setPhase(x.phase);
      onEvent('start', { mode: telemetryMode(x), score: 0 });
    }, [onEvent, age]);

    const choose = (level: number, mode: Mode) => {
      configure(game.current!, level, mode);
      setVersion((v) => v + 1);
    };

    useGameKeys(
      NO_HELD,
      input,
      (code) => {
        const x = game.current!;
        if (code === 'Escape') {
          onExit();
        } else if (code === 'KeyP') {
          togglePause(x);
        } else if (x.phase === 'start' || x.phase === 'over') {
          if (code === 'Enter' || (code === 'KeyR' && x.phase === 'over')) {
            start();
          } else if (x.phase === 'start' && /^Digit[1-9]$/.test(code)) {
            choose(Number(code.slice(5)), 'guara');
          } else if (x.phase === 'start' && code === 'KeyJ') {
            choose(x.level, x.mode === 'guara' ? 'dois-jogadores' : 'guara');
          }
        } else if (MOVES[code]) {
          setKeyboard(true);
          moveCursor(x, MOVES[code][0], MOVES[code][1]);
        } else if (code === 'Enter' || code === 'Space') {
          setKeyboard(true);
          tap(x, x.cursor);
        } else if (code === 'KeyH') {
          hint(x, Math.random);
        } else if (code === 'KeyU' || code === 'Backspace') {
          undo(x);
        }
      },
      () => {
        if (game.current?.phase === 'playing') {
          togglePause(game.current);
        }
      },
    );

    const handle = (e: EngineEvent) => {
      const x = game.current!;
      const info = { mode: telemetryMode(x), score: scoreOf(x) };
      const guara = x.mode === 'guara';
      switch (e.kind) {
        case 'capture':
          if (e.side === KID) {
            audio.onEvent(e.count >= 2 ? 'combo' : 'hit', info);
            if (guara) {
              onGesture?.(e.count >= 2 ? 'surprise' : 'tilt');
            }
          } else if (guara) {
            onGesture?.(e.count >= 2 ? 'laugh' : 'giggle');
          }
          break;
        case 'promote':
          if (e.side === KID) {
            audio.onEvent('levelUp', info);
            onGesture?.('joy');
          } else if (guara) {
            onGesture?.('wink');
          }
          break;
        case 'invalid':
          audio.onEvent('missed', info);
          onGesture?.('shake');
          break;
        case 'over': {
          const { winner, reason } = e.outcome;
          const s = x.stats;
          const metrics = {
            level: guara ? x.level : 1,
            won: winner === KID ? 1 : 0,
            draw: winner === 0 ? 1 : 0,
            moves: s.moves,
            captures: s.captures,
            lost: s.lost,
            kings: s.kings,
            hints: s.hints,
            undos: s.undos,
            missed: s.missed,
            plies: s.plies,
            seconds: Math.round(x.time),
          };
          const title =
            winner === 0
              ? t.result.draw
              : two
                ? t.result.colorWins(colorName(winner))
                : winner === KID
                  ? t.result.win
                  : t.result.lose(characterName);
          setResult({
            title,
            why: t.result.why[reason],
            stats: t.stats(s.moves, s.captures, s.lost),
            score: info.score,
          });
          audio.onEvent(winner === KID ? 'win' : 'over', { ...info, metrics });
          onGesture?.(winner === KID ? 'celebrate' : winner === 0 ? 'nod' : 'dance');
          break;
        }
      }
    };

    useFrameLoop((dt) => {
      const x = game.current!;
      step(x, Math.min(dt, 0.1));
      for (const e of x.events) {
        audio.engine(e.kind);
        handle(e);
      }
      x.events.length = 0;
      if (x.phase !== phase) {
        setPhase(x.phase);
      }
      if (x.version !== shown.current) {
        shown.current = x.version;
        setVersion(x.version);
      }
      if (x.phase === 'playing') {
        const n = x.rules.size;
        const cell = layout.board.width / n;
        const moving = animAt(x);
        const at = moving ? [moving.x, moving.y] : center(n, x.selected ?? x.cursor);
        onLook?.(layout.board.x + at[0] * cell, layout.board.y + at[1] * cell);
      }
    });

    const n = g.rules.size;
    const { board, info } = layout;
    const act = canAct(g);
    const message = !act
      ? null
      : g.hint
        ? t.message.hint
        : g.partial.length > 0
          ? t.message.chain
          : g.message === 'majority'
            ? t.message.majority
            : g.message === 'must-capture'
              ? t.message.mustCapture
              : g.message === 'stuck'
                ? t.message.stuck
                : null;
    const turnText =
      g.phase !== 'playing'
        ? ''
        : two
          ? t.turn.color(colorName(g.pos.turn))
          : humanTurn(g)
            ? t.turn.you
            : t.turn.her(characterName);
    const fs = Math.max(20, Math.min(26, info.width / 11));
    const chip = (side: 1 | -1, label: string) => (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          padding: 8,
          flex: 1,
          minWidth: 0,
          borderRadius: 14,
          backgroundColor:
            g.pos.turn === side && g.phase === 'playing' ? 'rgba(255,204,0,0.18)' : 'rgba(18,26,58,0.7)',
          borderWidth: 2,
          borderColor: g.pos.turn === side && g.phase === 'playing' ? '#ffcc00' : '#2c3a78',
        }}
      >
        <svg width={fs * 1.4} height={fs * 1.4} viewBox="-0.5 -0.5 1 1">
          <Piece x={0} y={0} piece={side} />
        </svg>
        <Text style={{ color: C.ink, fontSize: fs * 0.85, fontWeight: 700, flex: 1 }}>{label}</Text>
        <Text style={{ color: C.ink, fontSize: fs, fontWeight: 800 }}>{piecesLeft(g, side)}</Text>
      </View>
    );
    const button = (label: string, onPress: () => void, enabled: boolean) => (
      <Pressable
        style={{
          minHeight: 64,
          paddingHorizontal: 14,
          borderRadius: 16,
          backgroundColor: enabled ? 'rgba(27, 37, 80, 0.95)' : 'rgba(27, 37, 80, 0.4)',
          borderWidth: 2,
          borderColor: enabled ? '#4cc9f0' : '#2c3a78',
          flex: 1,
        }}
        onPress={enabled ? onPress : undefined}
        label={label}
      >
        <Text style={{ color: enabled ? C.ink : C.muted, fontSize: fs * 0.85, fontWeight: 800 }}>
          {label}
        </Text>
      </Pressable>
    );
    const levels = RULES.variants[variant].levels;

    return (
      <View style={StyleSheet.absoluteFill}>
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(6, 10, 30, 0.38)' }} />
        <svg
          viewBox={`0 0 ${n} ${n}`}
          onPointerDown={(e) => {
            const p = localPoint(e, board.width, board.width);
            setKeyboard(false);
            tap(game.current!, squareAt(n, board.width, p.x, p.y));
          }}
          style={{
            position: 'absolute',
            left: board.x,
            top: board.y,
            width: board.width,
            height: board.height,
            borderRadius: 10,
            outline: `${Math.max(6, board.width / 70)}px solid ${C.frame}`,
            boxShadow: '0 18px 40px -12px rgba(0,0,0,0.7)',
            cursor: act ? 'pointer' : 'default',
            touchAction: 'none',
          }}
        >
          <Board g={g} keyboard={keyboard} />
        </svg>
        {g.phase !== 'start' && (
          <View
            style={{
              position: 'absolute',
              left: info.x,
              top: info.y,
              width: info.width,
              maxHeight: info.height,
              gap: 10,
              justifyContent: layout.portrait ? 'flex-start' : 'center',
            }}
          >
            {/* em pé, os dois placares lado a lado (sobra pouca altura ao lado do Guará) */}
            <View style={{ flexDirection: layout.portrait ? 'row' : 'column', gap: 10 }}>
              {chip(1, two ? t.yellow : t.you)}
              {chip(-1, two ? t.red : characterName)}
            </View>
            <Text style={{ color: '#ffcc00', fontSize: fs, fontWeight: 800, minHeight: fs * 1.3 }}>
              {turnText}
            </Text>
            {message && (
              <Text style={{ color: C.ink, fontSize: fs * 0.85, fontWeight: 700, lineHeight: fs * 1.15 }}>
                {message}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {button(t.hint, () => hint(game.current!, Math.random), act)}
              {g.undoAllowed &&
                button(t.undo, () => undo(game.current!), g.history.length > 0 && !g.anim && humanTurn(g))}
            </View>
          </View>
        )}
        {phase !== 'playing' && (
          <Panel width={width} herX={herX}>
            {phase === 'start' && (
              <>
                <Text style={panel.title}>{t.name}</Text>
                <Text style={panel.body}>{t.goal(characterName)}</Text>
                <Text style={panel.hint}>{t.rules}</Text>
                <Text style={panel.mode}>{t.opponent}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {Array.from({ length: levels }, (_, i) => i + 1).map((l) => (
                    <Pressable
                      key={l}
                      style={[panel.button, !two && g.level === l ? panel.primary : null]}
                      onPress={() => choose(l, 'guara')}
                      label={t.level(l)}
                    >
                      <Text style={!two && g.level === l ? panel.primaryText : panel.buttonText}>🐾 {l}</Text>
                    </Pressable>
                  ))}
                  <Pressable
                    style={[panel.button, two ? panel.primary : null]}
                    onPress={() => choose(g.level, 'dois-jogadores')}
                    label={t.twoPlayers}
                  >
                    <Text style={two ? panel.primaryText : panel.buttonText}>{t.twoPlayers}</Text>
                  </Pressable>
                </View>
                <Keys lines={[t.keys.move, t.keys.play, t.keys.help, common.keys.pause]} />
                <PanelButtons primary={t.play} onPrimary={start} onExit={onExit} />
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
                <Text style={panel.title}>{result.title}</Text>
                <Text style={panel.body}>{result.why}</Text>
                <Text style={panel.body}>{result.stats}</Text>
                {!two && <Text style={panel.score}>{result.score}</Text>}
                <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
              </>
            )}
          </Panel>
        )}
      </View>
    );
  }
  return DamaGame;
}
