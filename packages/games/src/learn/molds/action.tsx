// Moldes de ação: tocar (contagem e ritmo), robô, sudoku, pintar, traçar, respirar e estátua.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';

import { Emo } from '../Emo';
import { T } from '../theme';
import type { BreatheItem, FreezeItem, PaintItem, RobotItem, SudokuItem, TapItem, TraceItem } from '../types';
import { BigButton, type MoldProps, tone } from './common';

// ------------------------------------------------------------------ tocar

export function Tap({ item, reveal, locked, h, attempt, answer }: MoldProps<TapItem>) {
  const [taps, setTaps] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [pulse, setPulse] = useState(0);
  const timer = useRef<number>(0);
  const rhythm = item.rhythm;

  const demo = () => {
    if (!rhythm) return;
    setPlaying(true);
    rhythm.forEach((t) =>
      window.setTimeout(() => {
        tone(880, 120, 'triangle');
        setPulse((p) => p + 1);
      }, 500 + t),
    );
    window.setTimeout(() => setPlaying(false), 700 + rhythm[rhythm.length - 1]);
  };
  useEffect(() => {
    setTaps([]);
    if (attempt === 0) demo();
  }, [attempt, item.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(timer.current), []);

  const check = (list: number[]) => {
    if (!rhythm) return;
    const got = list.map((t) => t - list[0]);
    const want = rhythm.map((t) => t - rhythm[0]);
    const total = want[want.length - 1] || 1;
    const ok =
      got.length === want.length && got.every((g, i) => Math.abs(g - want[i]) <= Math.max(160, total * 0.18));
    answer(ok, null);
  };
  const tap = () => {
    if (locked || playing) return;
    const now = performance.now();
    tone(rhythm ? 660 : 440 + taps.length * 40, 90, 'triangle');
    setPulse((p) => p + 1);
    const next = [...taps, now];
    setTaps(next);
    if (rhythm) {
      clearTimeout(timer.current);
      if (next.length >= rhythm.length) check(next);
      else timer.current = window.setTimeout(() => check(next), 2500);
    }
  };
  const size = Math.min(h * 0.6, 260);
  const count = item.count ?? 0;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        height: h,
      }}
    >
      <button
        key={pulse}
        type="button"
        onPointerDown={tap}
        className="lg-btn lg-pulse"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: `8px solid ${playing ? T.gold : T.line}`,
          background: 'radial-gradient(circle at 35% 30%, #ffe066, #f08c00)',
          fontSize: size * 0.45,
          cursor: 'pointer',
          boxShadow: '0 10px 0 rgba(0,0,0,.35)',
        }}
      >
        <Emo e={item.emoji ?? (rhythm ? '🥁' : '👏')} size={size * 0.45} />
      </button>
      {!rhythm && (
        <>
          <div style={{ display: 'flex', gap: 8, minHeight: 30 }}>
            {(reveal ? Array.from({ length: count }) : taps).map((_, i) => (
              <span
                key={i}
                style={{ width: 26, height: 26, borderRadius: '50%', background: reveal ? T.go : T.gold }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <BigButton
              onTap={() => setTaps([])}
              color={T.night3}
              style={{ color: T.ink }}
              disabled={!taps.length || locked}
            >
              ↺ De novo
            </BigButton>
            <BigButton
              onTap={() =>
                answer(taps.length === count, Math.abs(taps.length - count) === 1 ? 'vizinho' : null)
              }
              color={T.go}
              disabled={!taps.length || locked}
            >
              Pronto ✓
            </BigButton>
          </div>
        </>
      )}
      {rhythm && (
        <BigButton onTap={demo} color={T.night3} style={{ color: T.ink }} disabled={playing || locked}>
          ▶ Ouvir de novo
        </BigButton>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ robô

type Cmd = 'U' | 'D' | 'L' | 'R' | 'F' | 'TR' | 'TL' | 'X2';
const CMD_FACE: Record<Cmd, string> = {
  U: '⬆️',
  D: '⬇️',
  L: '⬅️',
  R: '➡️',
  F: '⏫',
  TR: '↩️',
  TL: '↪️',
  X2: '🔁×2',
};
const DIRS: [number, number][] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/** Expande o programa em passos (o "repetir 2×" vale para o comando seguinte). */
export function expand(program: Cmd[]): Cmd[] {
  const out: Cmd[] = [];
  for (let i = 0; i < program.length; i++) {
    if (program[i] === 'X2' && i + 1 < program.length && program[i + 1] !== 'X2') {
      out.push(program[i + 1], program[i + 1]);
      i++;
    } else if (program[i] !== 'X2') out.push(program[i]);
  }
  return out;
}

/** Caminho mais curto (para mostrar a resposta). */
export function shortestPath(item: RobotItem): [number, number][] {
  const key = (p: [number, number]) => `${p[0]},${p[1]}`;
  const walls = new Set(item.walls.map(key));
  const prev = new Map<string, [number, number] | null>([[key(item.start), null]]);
  const q: [number, number][] = [item.start];
  while (q.length) {
    const p = q.shift()!;
    if (p[0] === item.goal[0] && p[1] === item.goal[1]) break;
    for (const [dc, dr] of DIRS) {
      const n: [number, number] = [p[0] + dc, p[1] + dr];
      if (
        n[0] < 0 ||
        n[1] < 0 ||
        n[0] >= item.cols ||
        n[1] >= item.rows ||
        walls.has(key(n)) ||
        prev.has(key(n))
      )
        continue;
      prev.set(key(n), p);
      q.push(n);
    }
  }
  const path: [number, number][] = [];
  let cur: [number, number] | null | undefined = item.goal;
  while (cur) {
    path.unshift(cur);
    cur = prev.get(key(cur));
  }
  return path;
}

export function Robot({ item, hint, reveal, locked, w, h, attempt, answer }: MoldProps<RobotItem>) {
  const [program, setProgram] = useState<Cmd[]>([]);
  const [pos, setPos] = useState<{ p: [number, number]; f: number; bump: boolean }>({
    p: item.start,
    f: item.facing ?? 0,
    bump: false,
  });
  const [running, setRunning] = useState(false);
  const max = item.maxBlocks ?? 14;
  const walls = useMemo(() => new Set(item.walls.map((p) => `${p[0]},${p[1]}`)), [item.walls]);
  const path = useMemo(
    () => (reveal || hint >= 3 ? shortestPath(item) : hint >= 2 ? shortestPath(item).slice(0, 3) : []),
    [reveal, hint, item],
  );

  useEffect(() => {
    if (attempt > 0) setPos({ p: item.start, f: item.facing ?? 0, bump: false });
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = () => {
    if (locked || running || !program.length) return;
    setRunning(true);
    const steps = expand(program);
    let p: [number, number] = item.start;
    let f: number = item.facing ?? 0;
    let i = 0;
    setPos({ p, f, bump: false });
    const tick = () => {
      if (i >= steps.length) {
        setRunning(false);
        const ok = p[0] === item.goal[0] && p[1] === item.goal[1];
        tone(ok ? 880 : 220, 200);
        answer(ok, ok ? null : 'direcao');
        return;
      }
      const c = steps[i++];
      if (c === 'TR' || c === 'TL') {
        f = (f + (c === 'TR' ? 1 : 3)) % 4;
        setPos({ p, f, bump: false });
      } else {
        const d = c === 'F' ? DIRS[f] : DIRS[{ R: 0, D: 1, L: 2, U: 3 }[c as 'R' | 'D' | 'L' | 'U']];
        if (c !== 'F') f = DIRS.indexOf(d);
        const n: [number, number] = [p[0] + d[0], p[1] + d[1]];
        if (n[0] < 0 || n[1] < 0 || n[0] >= item.cols || n[1] >= item.rows || walls.has(`${n[0]},${n[1]}`)) {
          setPos({ p, f, bump: true });
          tone(160, 220, 'sawtooth', 0.08);
          setRunning(false);
          answer(false, 'direcao');
          return;
        }
        p = n;
        tone(500 + i * 30, 70);
        setPos({ p, f, bump: false });
      }
      window.setTimeout(tick, 380);
    };
    window.setTimeout(tick, 300);
  };

  const cmds: Cmd[] = item.turns ? ['F', 'TL', 'TR'] : ['U', 'L', 'R', 'D'];
  if (item.loops) cmds.push('X2');
  const gridH = h - 150;
  const cell = Math.min(gridH / item.rows, (w * 0.98) / item.cols, 90);
  const onPath = new Set(path.map((p) => `${p[0]},${p[1]}`));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, height: h }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${item.cols}, ${cell}px)`,
          gridAutoRows: cell,
          borderRadius: 14,
          overflow: 'hidden',
          border: `3px solid ${T.line}`,
        }}
      >
        {Array.from({ length: item.rows * item.cols }, (_, i) => {
          const c = i % item.cols;
          const r = Math.floor(i / item.cols);
          const k = `${c},${r}`;
          const here = pos.p[0] === c && pos.p[1] === r;
          return (
            <div
              key={i}
              style={{
                display: 'grid',
                placeItems: 'center',
                fontSize: cell * 0.62,
                background: onPath.has(k) ? 'rgba(255,204,0,.25)' : (c + r) % 2 ? '#1b2550' : '#22306e',
              }}
            >
              {here ? (
                <span
                  className={pos.bump ? 'lg-shake' : ''}
                  style={{ display: 'inline-block', position: 'relative' }}
                >
                  🤖
                  {item.turns && (
                    <span
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        fontSize: cell * 0.3,
                        transform: `translate(-50%, -50%) rotate(${pos.f * 90}deg) translateX(${cell * 0.42}px)`,
                      }}
                    >
                      ▶
                    </span>
                  )}
                </span>
              ) : walls.has(k) ? (
                '🪨'
              ) : c === item.goal[0] && r === item.goal[1] ? (
                '⭐'
              ) : (
                ''
              )}
            </div>
          );
        })}
      </div>
      <div
        style={{
          display: 'flex',
          gap: 4,
          minHeight: 46,
          flexWrap: 'wrap',
          justifyContent: 'center',
          maxWidth: w,
        }}
      >
        {program.map((c, i) => (
          <span
            key={i}
            style={{
              fontSize: 26,
              padding: '2px 6px',
              borderRadius: 10,
              background: T.night3,
              border: `2px solid ${T.line}`,
            }}
          >
            {CMD_FACE[c]}
          </span>
        ))}
        {!program.length && (
          <span style={{ color: T.muted, fontSize: 18, alignSelf: 'center' }}>
            Monte o caminho com as setas
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {cmds.map((c) => (
          <button
            key={c}
            type="button"
            className="lg-btn"
            disabled={running || locked || program.length >= max}
            onClick={() => setProgram((p) => [...p, c])}
            style={{
              width: 64,
              height: 56,
              borderRadius: 14,
              border: `2px solid ${T.line}`,
              background: T.night3,
              fontSize: 26,
              cursor: 'pointer',
              color: T.ink,
            }}
          >
            {CMD_FACE[c]}
          </button>
        ))}
        <button
          type="button"
          className="lg-btn"
          disabled={running || locked}
          onClick={() => setProgram((p) => p.slice(0, -1))}
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            border: `2px solid ${T.line}`,
            background: T.night2,
            fontSize: 24,
            color: T.ink,
            cursor: 'pointer',
          }}
        >
          ⌫
        </button>
        <BigButton onTap={run} color={T.go} disabled={running || locked || !program.length}>
          ▶ Ir
        </BigButton>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ sudoku

export function Sudoku({ item, hint, reveal, locked, h, w, attempt, answer }: MoldProps<SudokuItem>) {
  const n = item.size;
  const [cells, setCells] = useState<(number | null)[]>(() => [...item.givens]);
  const [sel, setSel] = useState<number | null>(null);
  const [wrongCells, setWrongCells] = useState<number[]>([]);
  useEffect(() => {
    if (hint < 2) return;
    setCells((cur) => {
      const empty = cur.map((v, i) => (v === null || v !== item.solution[i] ? i : -1)).filter((i) => i >= 0);
      const k = hint >= 3 ? Math.max(0, empty.length - 1) : Math.ceil(empty.length / 3);
      const next = [...cur];
      empty.slice(0, k).forEach((i) => (next[i] = item.solution[i]));
      return next;
    });
  }, [hint]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (attempt === 0) return;
    const t = setTimeout(() => setWrongCells([]), 1200);
    return () => clearTimeout(t);
  }, [attempt]);
  const shown = reveal ? item.solution : cells;
  const full = cells.every((c) => c !== null);
  const check = () => {
    const wrong = cells.map((c, i) => (c !== item.solution[i] ? i : -1)).filter((i) => i >= 0);
    setWrongCells(wrong);
    answer(wrong.length === 0, null);
  };
  const cell = Math.min((h - 140) / n, (w * 0.7) / n, 96);
  const box = n === 4 ? 2 : 3;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 14,
        height: h,
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${n}, ${cell}px)`,
          gridAutoRows: cell,
          border: `4px solid ${T.ink}`,
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        {shown.map((v, i) => {
          const r = Math.floor(i / n);
          const c = i % n;
          const given = item.givens[i] !== null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => !given && !locked && setSel(i)}
              style={{
                fontSize: cell * 0.6,
                border: 'none',
                borderRight: c % box === box - 1 && c < n - 1 ? `3px solid ${T.ink}` : `1px solid ${T.line}`,
                borderBottom:
                  r % (n === 6 ? 2 : 2) === 1 && r < n - 1 ? `3px solid ${T.ink}` : `1px solid ${T.line}`,
                background: wrongCells.includes(i)
                  ? 'rgba(255,90,90,.35)'
                  : sel === i
                    ? 'rgba(255,204,0,.3)'
                    : given
                      ? '#2c3a78'
                      : T.night3,
                cursor: given ? 'default' : 'pointer',
              }}
            >
              {v !== null ? item.symbols[v] : ''}
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        {item.symbols.map((s, k) => (
          <button
            key={k}
            type="button"
            className="lg-btn"
            disabled={sel === null || locked}
            onClick={() => sel !== null && setCells((cur) => cur.map((v, i) => (i === sel ? k : v)))}
            style={{
              width: 66,
              height: 66,
              fontSize: 38,
              borderRadius: 16,
              border: `3px solid ${T.line}`,
              background: T.night3,
              cursor: 'pointer',
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <BigButton onTap={check} color={T.go} disabled={!full || locked}>
        Conferir ✓
      </BigButton>
    </div>
  );
}

// ------------------------------------------------------------------ pintar

const LETTERS = 'ABCDEFGHIJ';

export function Paint({ item, hint, reveal, locked, w, h, answer }: MoldProps<PaintItem>) {
  const [grid, setGrid] = useState<number[]>(() => item.target.map(() => -1));
  const [color, setColor] = useState(0);
  const shown = reveal ? item.target : grid;
  const cell = Math.min((h - 110) / item.rows, (w * (item.show === 'model' ? 0.42 : 0.5)) / item.cols, 64);
  const wrongMark =
    hint >= 2
      ? new Set(grid.map((v, i) => (v !== item.target[i] ? i : -1)).filter((i) => i >= 0))
      : new Set<number>();
  const Grid = ({
    data,
    onTap,
    mark,
  }: {
    data: number[];
    onTap?: (i: number) => void;
    mark?: Set<number>;
  }) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${item.cols}, ${cell}px)`,
        gridAutoRows: cell,
        border: `3px solid ${T.line}`,
        background: '#fff',
      }}
    >
      {data.map((v, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onTap?.(i)}
          style={{
            border: '1px solid #c5cbe6',
            background: v >= 0 ? item.palette[v] : '#fff',
            outline: mark?.has(i) ? `3px solid ${T.hot}` : 'none',
            outlineOffset: -3,
            cursor: onTap ? 'pointer' : 'default',
          }}
        />
      ))}
    </div>
  );
  const coords = item.target
    .map((v, i) => (v >= 0 ? `${LETTERS[i % item.cols]}${Math.floor(i / item.cols) + 1}` : null))
    .filter(Boolean);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        height: h,
        justifyContent: 'center',
      }}
    >
      <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}>
        {item.show === 'model' ? (
          <div style={{ textAlign: 'center', color: T.muted, fontSize: 16 }}>
            <Grid data={item.target} />
            Modelo
          </div>
        ) : (
          <div style={{ color: T.ink, fontFamily: T.display, fontSize: 20, maxWidth: 220, lineHeight: 1.5 }}>
            Pinte: {coords.join(', ')}
          </div>
        )}
        <Grid
          data={shown}
          mark={wrongMark}
          onTap={(i) =>
            !locked && setGrid((g) => g.map((v, k) => (k === i ? (v === color ? -1 : color) : v)))
          }
        />
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {item.palette.map((p, k) => (
          <button
            key={k}
            type="button"
            className="lg-btn"
            onClick={() => setColor(k)}
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: p,
              border: `5px solid ${color === k ? T.gold : T.night}`,
              cursor: 'pointer',
            }}
          />
        ))}
        <BigButton
          onTap={() =>
            answer(
              grid.every((v, i) => v === item.target[i]),
              null,
            )
          }
          color={T.go}
          disabled={locked}
        >
          Pronto ✓
        </BigButton>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ traçar

type Pt = { x: number; y: number };

export function Trace({ item, h, w, locked, complete }: MoldProps<TraceItem>) {
  const size = Math.min(h - 20, w, 460);
  const svg = useRef<SVGSVGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const [stroke, setStroke] = useState(0);
  const [progress, setProgress] = useState(0);
  const [ink, setInk] = useState<Pt[][]>([]);
  const samples = useRef<Pt[][]>([]);
  const off = useRef(0);
  const drawing = useRef(false);
  const wandered = useRef(false);

  useEffect(() => {
    samples.current = paths.current.map((p) => {
      if (!p) return [];
      const len = p.getTotalLength();
      const n = Math.max(8, Math.round(len / 2.5));
      return Array.from({ length: n + 1 }, (_, i) => {
        const q = p.getPointAtLength((i / n) * len);
        return { x: q.x, y: q.y };
      });
    });
    setStroke(0);
    setProgress(0);
    prog.current = 0;
    setInk([]);
    off.current = 0;
  }, [item.key]);

  // o SVG tem viewBox 0..100: a posição relativa ao retângulo na tela já desfaz a escala do GameHost
  const toLocal = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / (r.width || 1)) * 100,
      y: ((e.clientY - r.top) / (r.height || 1)) * 100,
    };
  };
  const last = useRef<Pt | null>(null);
  const prog = useRef(0);
  const move = (to: Pt) => {
    const s = samples.current[stroke] ?? [];
    // interpola do ponto anterior (dedo rápido pula pontos)
    const from = last.current ?? to;
    last.current = to;
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2));
    let best = prog.current;
    for (let k = 1; k <= steps; k++) {
      const pt = { x: from.x + ((to.x - from.x) * k) / steps, y: from.y + ((to.y - from.y) * k) / steps };
      for (let i = best; i < Math.min(s.length, best + 6); i++) {
        if (Math.hypot(s[i]!.x - pt.x, s[i]!.y - pt.y) < 9) best = i + 1;
      }
    }
    const pt = to;
    const near = s.some((q) => Math.hypot(q.x - pt.x, q.y - pt.y) < 16);
    if (!near && !wandered.current) {
      wandered.current = true;
      off.current++;
    }
    prog.current = best;
    if (best !== progress) setProgress(best);
    if (best >= s.length * 0.92) {
      tone(700 + stroke * 80, 160);
      if (stroke + 1 >= item.strokes.length) {
        drawing.current = false;
        setStroke(item.strokes.length);
        window.setTimeout(() => complete(off.current <= 2), 400);
      } else {
        setStroke(stroke + 1);
        setProgress(0);
        prog.current = 0;
        drawing.current = false;
      }
    }
  };
  const down = (e: RPointerEvent) => {
    if (locked || stroke >= item.strokes.length) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drawing.current = true;
    wandered.current = false;
    last.current = null;
    const pt = toLocal(e);
    setInk((k) => [...k, [pt]]);
    move(pt);
  };
  const onMove = (e: RPointerEvent) => {
    if (!drawing.current) return;
    const pt = toLocal(e);
    setInk((k) => [...k.slice(0, -1), [...(k[k.length - 1] ?? []), pt]]);
    move(pt);
  };
  const start = samples.current[stroke]?.[0];
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: h, gap: 24 }}>
      <svg
        ref={svg}
        viewBox="0 0 100 100"
        width={size}
        height={size}
        onPointerDown={down}
        onPointerMove={onMove}
        onPointerUp={() => (drawing.current = false)}
        style={{
          touchAction: 'none',
          background: 'rgba(255,255,255,.05)',
          borderRadius: 24,
          border: `3px solid ${T.line}`,
        }}
      >
        {item.strokes.map((d, i) => (
          <path
            key={i}
            ref={(el) => void (paths.current[i] = el)}
            d={d}
            fill="none"
            stroke={i < stroke ? T.go : i === stroke ? '#ffffff55' : '#ffffff22'}
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={i === stroke ? '0.1 4' : undefined}
          />
        ))}
        {ink.map((line, i) => (
          <polyline
            key={i}
            points={line.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={T.gold}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {start && stroke < item.strokes.length && (
          <g>
            <circle cx={start.x} cy={start.y} r="5" fill={T.go} className="lg-pulse" />
            <text
              x={start.x}
              y={start.y + 1.6}
              textAnchor="middle"
              fontSize="5"
              fontFamily={T.display}
              fill={T.night}
            >
              {stroke + 1}
            </text>
          </g>
        )}
      </svg>
      {item.label && (
        <div style={{ fontFamily: T.school, fontSize: size * 0.4, color: T.ink }}>{item.label}</div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ respirar

export function Breathe({ item, h, complete }: MoldProps<BreatheItem>) {
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    if (cycle >= item.cycles) {
      complete(true);
      return;
    }
    setPhase('in');
    const a = window.setTimeout(() => setPhase('out'), item.inMs);
    const b = window.setTimeout(() => setCycle((c) => c + 1), item.inMs + item.outMs);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [cycle]); // eslint-disable-line react-hooks/exhaustive-deps
  const max = h * 0.62;
  const ms = phase === 'in' ? item.inMs : item.outMs;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: h,
        gap: 18,
      }}
    >
      <div style={{ height: max, display: 'grid', placeItems: 'center' }}>
        <div
          style={{
            width: phase === 'in' ? max : max * 0.35,
            height: phase === 'in' ? max : max * 0.35,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 30%, #ffd8f0, #e64980)',
            transition: `all ${ms}ms ease-in-out`,
            boxShadow: '0 0 40px rgba(230,73,128,.5)',
          }}
        />
      </div>
      <div style={{ fontFamily: T.display, fontSize: 34, color: T.ink }}>
        {phase === 'in' ? '🌸 Puxe o ar devagar…' : '🕯️ Solte devagar…'}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {Array.from({ length: item.cycles }, (_, i) => (
          <span
            key={i}
            style={{ width: 18, height: 18, borderRadius: '50%', background: i < cycle ? T.go : T.line }}
          />
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ estátua

const NOTES = [523, 587, 659, 698, 784, 880, 784, 659];

export function Freeze({ item, h, complete }: MoldProps<FreezeItem>) {
  const [music, setMusic] = useState(true);
  const [mistakes, setMistakes] = useState(0);
  const [dance, setDance] = useState(0);
  const [ended, setEnded] = useState(false);
  const plan = useMemo(() => {
    // momentos de silêncio espalhados pela duração
    const gaps: [number, number][] = [];
    for (let k = 0; k < item.stops; k++) {
      const at = ((k + 1) / (item.stops + 1)) * item.durationMs + (k % 2 ? 600 : -400);
      gaps.push([at, at + 2200]);
    }
    return gaps;
  }, [item]);
  const mRef = useRef(0);
  useEffect(() => {
    const start = performance.now();
    let note = 0;
    const id = window.setInterval(() => {
      const t = performance.now() - start;
      if (t >= item.durationMs) {
        clearInterval(id);
        setEnded(true);
        window.setTimeout(() => complete(mRef.current <= 1, { tries: mRef.current + 1 }), 300);
        return;
      }
      const silent = plan.some(([a, b]) => t >= a && t < b);
      setMusic(!silent);
      if (!silent) tone(NOTES[note++ % NOTES.length], 200, 'triangle', 0.1);
    }, 300);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = () => {
    if (ended) return;
    if (music) setDance((d) => d + 1);
    else {
      mRef.current++;
      setMistakes((m) => m + 1);
      tone(150, 200, 'sawtooth', 0.08);
    }
  };
  const size = Math.min(h * 0.55, 260);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: h,
        gap: 16,
      }}
    >
      <div style={{ fontFamily: T.display, fontSize: 36, color: music ? T.go : T.hot }}>
        {music ? '🎵 Dance! Toque, toque!' : '🗿 Estátua! Não toque!'}
      </div>
      <button
        key={dance}
        type="button"
        onPointerDown={tap}
        className="lg-btn lg-pulse"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: `8px solid ${music ? T.go : T.hot}`,
          background: music
            ? 'radial-gradient(circle at 35% 30%, #b2f2bb, #2f9e44)'
            : 'radial-gradient(circle at 35% 30%, #ffc9c9, #e03131)',
          fontSize: size * 0.45,
          cursor: 'pointer',
        }}
      >
        {music ? '💃' : '✋'}
      </button>
      <div style={{ color: T.muted, fontSize: 18 }}>Toques na estátua: {mistakes}</div>
    </div>
  );
}
