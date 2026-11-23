// Moldes de toque: escolher, ordenar/montar, parear, separar e digitar.
import { useEffect, useMemo, useState } from 'react';

import { isTouch } from '../../core/device';
import { T } from '../theme';
import type { BuildItem, ChoiceItem, MatchItem, Option, OrderItem, SortItem, TypeItem } from '../types';
import {
  BigButton,
  Card,
  type CardState,
  type MoldProps,
  OptionFace,
  optionKey,
  stableShuffle,
  tone,
} from './common';

// ------------------------------------------------------------------ escolher

export function Choice({ item, hint, reveal, locked, w, h, big, answer }: MoldProps<ChoiceItem>) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const n = item.options.length;
  // dica 2: tira metade das erradas (sempre as mesmas)
  const removed = useMemo(() => {
    if (hint < 2) return new Set<number>();
    const ws = item.options.map((_, i) => i).filter((i) => i !== item.answer);
    return new Set(stableShuffle(item.key, ws).slice(0, Math.max(1, Math.ceil(ws.length / 2))));
  }, [hint, item]);
  const cols = n <= 4 ? n : 3;
  const rows = Math.ceil(n / cols);
  const gap = 16;
  const cw = Math.min((w - gap * (cols - 1)) / cols, big ? 260 : 230);
  const ch = Math.min((h - gap * (rows - 1)) / rows, cw * 1.05, big ? 230 : 200);
  const tap = (i: number) => {
    if (locked || right || wrong.includes(i) || removed.has(i)) return;
    if (i === item.answer) {
      setRight(true);
      answer(true);
    } else {
      setWrong((x) => [...x, i]);
      answer(false, item.options[i].error ?? null);
    }
  };
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, ${cw}px)`,
        gap,
        justifyContent: 'center',
        alignContent: 'center',
        height: h,
      }}
    >
      {item.options.map((o, i) => {
        let state: CardState = 'idle';
        if (i === item.answer && right) state = 'right';
        else if (i === item.answer && (reveal || hint >= 3)) state = 'glow';
        else if (wrong.includes(i)) state = reveal ? 'dim' : 'wrong';
        else if (removed.has(i) || (reveal && i !== item.answer)) state = 'dim';
        return (
          <Card key={i} o={o} state={state} w={cw} h={ch} onTap={() => tap(i)} disabled={state === 'dim'} />
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ ordenar e montar

type Piece = { id: number; o: Option };

/** Ordenar peças (OrderItem) ou montar com fichas (BuildItem): tocar na ficha a põe na próxima casa. */
export function Assemble({
  item,
  hint,
  reveal,
  locked,
  w,
  h,
  big,
  attempt,
  answer,
}: MoldProps<OrderItem | BuildItem>) {
  const target: Option[] = item.mold === 'order' ? item.pieces : item.target.map((t) => ({ text: t }));
  const bankOpts: Option[] = item.mold === 'order' ? item.pieces : item.bank.map((t) => ({ text: t }));
  const bank: Piece[] = useMemo(
    () =>
      stableShuffle(
        item.key,
        bankOpts.map((o, id) => ({ id, o })),
      ),
    // o item (e as fichas) só mudam junto com a key
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [item.key],
  );
  const [slots, setSlots] = useState<(number | null)[]>(() => target.map(() => null));
  const [state, setState] = useState<'idle' | 'right' | 'wrong'>('idle');
  const same = (a: Option, b: Option) => optionKey(a) === optionKey(b);

  // dicas 2 e 3: fixa as primeiras casas com a peça certa
  const fixed = reveal
    ? target.length
    : hint >= 3
      ? target.length - 1
      : hint >= 2
        ? Math.ceil(target.length / 2)
        : 0;
  useEffect(() => {
    if (fixed === 0) return;
    setSlots((cur) => {
      const next = [...cur];
      const usedIds = new Set<number>();
      for (let i = 0; i < fixed; i++) {
        const p = bank.find((b) => same(b.o, target[i]) && !usedIds.has(b.id));
        if (p) {
          usedIds.add(p.id);
          next[i] = p.id;
        }
      }
      // tira das outras casas peças repetidas
      for (let i = fixed; i < next.length; i++) if (next[i] !== null && usedIds.has(next[i]!)) next[i] = null;
      return next;
    });
  }, [fixed]); // eslint-disable-line react-hooks/exhaustive-deps

  // errou: limpa o que não está fixo
  useEffect(() => {
    if (attempt === 0) return;
    const t = setTimeout(() => {
      setSlots((cur) => cur.map((s, i) => (i < fixed ? s : null)));
      setState('idle');
    }, 700);
    return () => clearTimeout(t);
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const placed = new Set(slots.filter((s): s is number => s !== null));
  const check = (next: (number | null)[]) => {
    if (next.some((s) => s === null)) return;
    const got = next.map((id) => bank.find((b) => b.id === id)!.o);
    const ok = got.every((o, i) => same(o, target[i]));
    if (ok) {
      setState('right');
      answer(true);
    } else {
      setState('wrong');
      const multiset = (l: Option[]) => l.map(optionKey).sort().join('|');
      answer(false, multiset(got) === multiset(target) ? 'ordem-trocada' : null);
    }
  };
  const put = (id: number) => {
    if (locked || state === 'right' || placed.has(id)) return;
    const i = slots.indexOf(null);
    if (i < 0) return;
    tone(520 + i * 60, 90);
    const next = [...slots];
    next[i] = id;
    setSlots(next);
    check(next);
  };
  const takeBack = (i: number) => {
    if (locked || state === 'right' || i < fixed || slots[i] === null) return;
    const next = [...slots];
    next[i] = null;
    setSlots(next);
  };

  const n = target.length;
  const nb = bank.length;
  const slotW = Math.min((w - 10 * (n - 1)) / n, big ? 170 : 150);
  const rowH = Math.min(h * 0.42, slotW * 1.05, big ? 160 : 140);
  const perRow = Math.min(nb, Math.max(1, Math.floor((w + 10) / (Math.min(slotW, 150) + 10))));
  const bankW = Math.min(slotW, (w - 10 * (perRow - 1)) / perRow);
  const bankRows = Math.ceil(nb / perRow);
  const bankH = Math.min(rowH, (h - rowH - 40) / bankRows - 10);
  const shown = reveal ? target.map((o) => o) : null;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 28,
        height: h,
      }}
    >
      <div style={{ display: 'flex', gap: 10 }} className={state === 'wrong' ? 'lg-shake' : ''}>
        {slots.map((id, i) => {
          const o = shown ? shown[i] : id !== null ? bank.find((b) => b.id === id)!.o : null;
          const st: CardState =
            state === 'right' || reveal ? 'done' : state === 'wrong' ? 'wrong' : i < fixed ? 'glow' : 'idle';
          return o ? (
            <Card key={i} o={o} state={st} w={slotW} h={rowH} onTap={() => takeBack(i)} />
          ) : (
            <div
              key={i}
              style={{
                width: slotW,
                height: rowH,
                borderRadius: 22,
                border: `4px dashed ${i === slots.indexOf(null) ? T.gold : T.line}`,
                background: 'rgba(255,255,255,.04)',
              }}
            />
          );
        })}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${perRow}, ${bankW}px)`,
          gap: 10,
          justifyContent: 'center',
        }}
      >
        {bank.map((p) => (
          <Card
            key={p.id}
            o={p.o}
            state={placed.has(p.id) || reveal ? 'dim' : 'idle'}
            w={bankW}
            h={bankH}
            onTap={() => put(p.id)}
            disabled={placed.has(p.id)}
          />
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ parear

export function Match({ item, hint, locked, w, h, big, complete }: MoldProps<MatchItem>) {
  const n = item.pairs.length;
  const rightOrder = useMemo(
    () =>
      stableShuffle(
        item.key,
        item.pairs.map((_, i) => i),
      ),
    [item.key, item.pairs],
  );
  const [done, setDone] = useState<number[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [bad, setBad] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [firstError, setFirstError] = useState<string | null>(null);

  useEffect(() => {
    if (hint < 2) return;
    setDone((d) => {
      const want = hint >= 3 ? n - 1 : Math.ceil(n / 2);
      const next = [...d];
      for (let i = 0; i < n && next.length < want; i++) if (!next.includes(i)) next.push(i);
      return next;
    });
  }, [hint, n]);

  const finish = (d: number[]) => {
    if (d.length === n)
      setTimeout(() => complete(mistakes === 0 && hint < 2, { tries: mistakes + 1, error: firstError }), 350);
  };
  const tapLeft = (i: number) => !locked && !done.includes(i) && setSel(i);
  const tapRight = (j: number) => {
    if (locked || sel === null || done.includes(j)) return;
    if (sel === j) {
      tone(660, 120);
      const d = [...done, j];
      setDone(d);
      setSel(null);
      finish(d);
    } else {
      tone(200, 160, 'triangle');
      setMistakes((m) => m + 1);
      setFirstError((e) => e ?? item.pairs[j][1].error ?? null);
      setBad(j);
      setTimeout(() => setBad(null), 450);
    }
  };
  const cardH = Math.min((h - 12 * (n - 1)) / n, big ? 130 : 110);
  const cardW = Math.min(w * 0.4, cardH * 2.2);
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        gap: Math.min(120, w * 0.12),
        alignItems: 'center',
        height: h,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {item.pairs.map((p, i) => (
          <Card
            key={i}
            o={p[0]}
            state={done.includes(i) ? 'done' : sel === i ? 'selected' : 'idle'}
            w={cardW}
            h={cardH}
            onTap={() => tapLeft(i)}
          />
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {rightOrder.map((j) => (
          <Card
            key={j}
            o={item.pairs[j][1]}
            state={done.includes(j) ? 'done' : bad === j ? 'wrong' : 'idle'}
            w={cardW}
            h={cardH}
            onTap={() => tapRight(j)}
          />
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ separar

export function Sort({ item, hint, locked, w, h, big, complete }: MoldProps<SortItem>) {
  const order = useMemo(
    () =>
      stableShuffle(
        item.key,
        item.things.map((_, i) => i),
      ),
    [item.key, item.things],
  );
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [bad, setBad] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [firstError, setFirstError] = useState<string | null>(null);
  const left = order.filter((i) => placed[i] === undefined);

  useEffect(() => {
    if (hint < 2) return;
    setPlaced((p) => {
      const next = { ...p };
      const todo = order.filter((i) => next[i] === undefined);
      const k = hint >= 3 ? Math.max(0, todo.length - 1) : Math.ceil(todo.length / 2);
      todo.slice(0, k).forEach((i) => (next[i] = item.things[i].bin));
      return next;
    });
  }, [hint]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (Object.keys(placed).length === item.things.length) {
      const t = setTimeout(
        () => complete(mistakes === 0 && hint < 2, { tries: mistakes + 1, error: firstError }),
        350,
      );
      return () => clearTimeout(t);
    }
  }, [placed]); // eslint-disable-line react-hooks/exhaustive-deps

  const drop = (bin: number) => {
    if (locked || sel === null) return;
    if (item.things[sel].bin === bin) {
      tone(660, 110);
      setPlaced((p) => ({ ...p, [sel]: bin }));
      setSel(null);
    } else {
      tone(200, 160, 'triangle');
      setMistakes((m) => m + 1);
      setFirstError((e) => e ?? item.things[sel].error ?? null);
      setBad(bin);
      setTimeout(() => setBad(null), 450);
    }
  };
  const nb = item.bins.length;
  const binW = Math.min((w - 14 * (nb - 1)) / nb, 300);
  const binH = Math.min(h * 0.46, 260);
  const tw = Math.min(big ? 120 : 100, (w - 10 * (left.length - 1)) / Math.max(1, left.length));
  const small = Math.min(54, binW / 4);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        height: h,
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', gap: 10, minHeight: tw, flexWrap: 'wrap', justifyContent: 'center' }}>
        {left.map((i) => (
          <Card
            key={i}
            o={item.things[i]}
            state={sel === i ? 'selected' : 'idle'}
            w={tw}
            h={tw}
            onTap={() => !locked && setSel(i)}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 14 }}>
        {item.bins.map((b, bi) => (
          <button
            key={bi}
            type="button"
            onClick={() => drop(bi)}
            className={`lg-btn ${bad === bi ? 'lg-shake' : ''}`}
            style={{
              width: binW,
              height: binH,
              borderRadius: 24,
              border: `4px solid ${sel !== null && hint >= 3 && item.things[sel].bin === bi ? T.go : bad === bi ? T.hot : T.line}`,
              background: 'rgba(255,255,255,.05)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: 8,
              gap: 6,
              cursor: 'pointer',
              color: T.ink,
            }}
          >
            <div style={{ height: binH * 0.38, display: 'flex', alignItems: 'center' }}>
              <OptionFace o={b} size={binH * 0.4} />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center' }}>
              {Object.entries(placed)
                .filter(([, bin]) => bin === bi)
                .map(([i]) => (
                  <div key={i} style={{ width: small, height: small, display: 'grid', placeItems: 'center' }}>
                    <OptionFace o={item.things[Number(i)]} size={small} />
                  </div>
                ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ digitar

const ABC = ['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZÇ'];
const ACCENTS = 'ÁÉÍÓÚÃÕÂÊÔÀÑ';
const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR');

export function TypeIn({ item, hint, reveal, locked, w, h, attempt, answer }: MoldProps<TypeItem>) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'right' | 'wrong'>('idle');
  const answerUp = norm(item.answer);
  const prefix =
    hint >= 3
      ? answerUp.slice(0, Math.max(1, answerUp.length - 1))
      : hint >= 2
        ? answerUp.slice(0, Math.ceil(answerUp.length / 2))
        : '';

  useEffect(() => {
    if (attempt === 0) return;
    const t = setTimeout(() => {
      setText('');
      setState('idle');
    }, 700);
    return () => clearTimeout(t);
  }, [attempt]);
  useEffect(() => {
    if (prefix && !text.startsWith(prefix)) setText(prefix);
  }, [prefix]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (value = text) => {
    if (locked || state === 'right' || !value.trim()) return;
    const ok = [item.answer, ...(item.accept ?? [])].some((a) => norm(a) === norm(value));
    setState(ok ? 'right' : 'wrong');
    answer(ok, null);
  };
  const press = (k: string) => {
    if (locked || state === 'right') return;
    if (k === '⌫') setText((t) => (t.length > prefix.length ? t.slice(0, -1) : t));
    else if (k === 'OK') submit();
    else if (text.length < 24) {
      tone(700, 40, 'square', 0.05);
      setText((t) => t + k);
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Enter') press('OK');
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key.length === 1 && /[\p{L}\p{N} ,.?!'-]/u.test(e.key))
        press(e.key.toLocaleUpperCase('pt-BR'));
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const shown = reveal ? answerUp : text;
  // sem teclado físico (celular/tablet), o de letras da tela substitui o do computador
  const keyboard = item.keyboard === 'physical' && isTouch() ? 'letters' : item.keyboard;
  const rows =
    keyboard === 'numbers'
      ? ['123', '456', '789', ',0⌫']
      : keyboard === 'letters'
        ? [...ABC, ACCENTS + '⌫', ' ']
        : [];
  const keyW = keyboard === 'numbers' ? Math.min(96, w / 4) : Math.min(64, (w - 20) / 12.5);
  const keyH = Math.min(keyboard === 'numbers' ? 72 : 56, (h - 150) / Math.max(1, rows.length + 0.5));
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        height: h,
      }}
    >
      <div
        className={state === 'wrong' ? 'lg-shake' : ''}
        style={{
          minWidth: Math.min(w, 260),
          padding: '10px 22px',
          borderRadius: 18,
          border: `4px solid ${state === 'right' || reveal ? T.go : state === 'wrong' ? T.hot : T.gold}`,
          background: T.night3,
          fontFamily: T.school,
          fontSize: 44,
          letterSpacing: '0.08em',
          color: T.ink,
          textAlign: 'center',
          minHeight: 72,
        }}
      >
        {shown || <span style={{ opacity: 0.35 }}>_</span>}
      </div>
      {rows.length === 0 && (
        <div style={{ color: T.muted, fontSize: 18 }}>Use o teclado do computador. Enter confere.</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
        {rows.map((row, r) => (
          <div key={r} style={{ display: 'flex', gap: 6 }}>
            {[...row].map((k) => (
              <button
                key={k}
                type="button"
                className="lg-btn"
                onClick={() => press(k)}
                aria-label={k === ' ' ? 'espaço' : k}
                style={{
                  width: k === ' ' ? keyW * 5 : keyW,
                  height: keyH,
                  borderRadius: 12,
                  border: `2px solid ${T.line}`,
                  background: k === '⌫' ? T.night2 : T.night3,
                  color: T.ink,
                  fontFamily: T.display,
                  fontSize: keyH * 0.45,
                  cursor: 'pointer',
                  boxShadow: '0 4px 0 rgba(0,0,0,.35)',
                }}
              >
                {k === ' ' ? 'espaço' : k}
              </button>
            ))}
          </div>
        ))}
      </div>
      <BigButton onTap={() => submit()} disabled={!text.trim() || state === 'right'} color={T.go}>
        Pronto ✓
      </BigButton>
    </div>
  );
}
