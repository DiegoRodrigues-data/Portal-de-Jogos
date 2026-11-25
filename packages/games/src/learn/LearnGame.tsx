// Tela de um jogo de conteúdo: início, itens um a um (enunciado, visual, molde), dicas
// em degraus, retorno que explica, subida de nível e o fim com a pergunta "como foi?".
// Funciona dentro do GameHost como qualquer MiniGame (telemetria por onEvent/onPhase).
import { GAME_BY_ID, VOICE_ENABLED } from '@portal/shared';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { speak } from '../shared/Panel';
import type { MiniGame, MiniGameProps } from '../types';
import { preloadFiguras } from './Emo';
import { type AnswerResult, LearnRun } from './engine';
import { seeded } from './gen';
import { Assemble, Choice, Match, Sort, TypeIn } from './molds/basic';
import { Breathe, Freeze, Paint, Robot, Sudoku, Tap, Trace } from './molds/action';
import { BigButton, type MoldProps } from './molds/common';
import { learnPlayer, learnStore, textScale } from './store';
import { LEARN_CSS, T } from './theme';
import type { Item, LearnGameDef } from './types';
import { VisualView } from './visuals/Visual';

const PRAISE = [
  'Isso!',
  'Muito bem!',
  'Você conseguiu!',
  'Mandou bem!',
  'Boa! Você pensou direitinho.',
  'Que caprichado!',
];
const PAUSE_KEY = 'F8';

type Feedback = { kind: 'right' | 'retry' | 'reveal' | 'done' | 'hint'; text: string } | null;

function Mold(props: MoldProps & { item: Item }) {
  const { item } = props;
  switch (item.mold) {
    case 'choice':
      return <Choice {...props} item={item} />;
    case 'order':
    case 'build':
      return <Assemble {...props} item={item} />;
    case 'match':
      return <Match {...props} item={item} />;
    case 'sort':
      return <Sort {...props} item={item} />;
    case 'type':
      return <TypeIn {...props} item={item} />;
    case 'tap':
      return <Tap {...props} item={item} />;
    case 'robot':
      return <Robot {...props} item={item} />;
    case 'sudoku':
      return <Sudoku {...props} item={item} />;
    case 'paint':
      return <Paint {...props} item={item} />;
    case 'trace':
      return <Trace {...props} item={item} />;
    case 'breathe':
      return <Breathe {...props} item={item} />;
    case 'freeze':
      return <Freeze {...props} item={item} />;
  }
}

function Sheet({ children, w }: { children: ReactNode; w: number }) {
  return (
    <div
      className="lg-pop"
      style={{
        width: Math.min(w, 560),
        padding: 28,
        borderRadius: 28,
        background: 'rgba(18,26,58,.96)',
        border: `2px solid ${T.line}`,
        boxShadow: '0 20px 50px -10px rgba(0,0,0,.7)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        textAlign: 'center',
        color: T.ink,
        fontFamily: T.sans,
      }}
    >
      {children}
    </div>
  );
}

function LearnGameView({
  def,
  width,
  height,
  character,
  onEvent,
  onPhase,
  onExit,
}: MiniGameProps & { def: LearnGameDef }) {
  const meta = GAME_BY_ID[def.id];
  const ages: [number, number] = meta?.ages ?? [4, 10];
  const [screen, setScreen] = useState<'start' | 'play' | 'end'>('start');
  const [run, setRun] = useState<LearnRun | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [hint, setHint] = useState<0 | 1 | 2 | 3>(0);
  const [attempt, setAttempt] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [timed, setTimed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reflection, setReflection] = useState<number | null>(null);
  const [flashGone, setFlashGone] = useState(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => onPhase?.('start'), []); // eslint-disable-line react-hooks/exhaustive-deps

  const player = learnPlayer();
  const big = player.age <= 5;
  const mode = timed ? 'com-tempo' : 'nivel';

  // área livre do mascote (embaixo à direita)
  const landscape = width > height;
  const area = landscape
    ? { w: Math.max(width * 0.6, character.x - 24), h: height }
    : { w: width, h: Math.max(height * 0.6, character.y - 8) };

  const info = useCallback(
    (r: LearnRun, extra: Record<string, number> = {}) => ({
      mode,
      score: r.score(),
      items: r.results,
      metrics: {
        level: r.level,
        correct: r.results.filter((x) => x.correct).length,
        total: r.results.length,
        ...extra,
      },
    }),
    [mode],
  );

  const showItem = (r: LearnRun) => {
    const it = r.next();
    if (!it) {
      finish(r);
      return;
    }
    preloadFiguras(it);
    setItem(it);
    setHint(0);
    setAttempt(0);
    setReveal(false);
    setLocked(false);
    setFeedback(null);
    setFlashGone(false);
    if (it.flashMs) later(() => setFlashGone(true), it.flashMs);
    speak(it.say ?? it.prompt, meta?.wordLang);
  };

  const start = () => {
    const r = new LearnRun(def, {
      rng: seeded(Date.now() & 0xffffffff),
      store: learnStore(),
      now: () => Date.now(),
      age: player.age,
      ages,
      name: player.name,
    });
    setRun(r);
    setScreen('play');
    setElapsed(0);
    setReflection(null);
    onEvent('start', { mode, score: 0 });
    onPhase?.('playing');
    showItem(r);
  };

  const finish = (r: LearnRun) => {
    r.save();
    onEvent('win', info(r));
    onPhase?.('paused');
    setScreen('end');
  };

  const handle = (r: LearnRun, res: AnswerResult) => {
    if (!res.done) {
      setAttempt((a) => a + 1);
      setLocked(true);
      setFeedback({ kind: 'retry', text: `Quase! ${item?.hint ?? 'Olhe de novo com calma.'}` });
      onEvent('missed', info(r));
      later(() => setLocked(false), 750);
      return;
    }
    setLocked(true);
    if (res.levelChange === 1) {
      onEvent('levelUp', info(r));
      setToast(`Subiu para o nível ${r.level}! ⭐`);
      later(() => setToast(null), 1800);
    }
    if (res.correct) {
      onEvent('hit', info(r));
      setFeedback({
        kind: 'right',
        text:
          attempt > 0 ? 'Isso! Tentar de novo funcionou.' : PRAISE[Math.floor(Math.random() * PRAISE.length)],
      });
      later(() => showItem(r), 1100);
    } else if (res.reveal) {
      onEvent('missed', info(r));
      setReveal(true);
      setFeedback({
        kind: 'reveal',
        text: item?.explain ? `Olha a resposta: ${item.explain}` : 'Olha a resposta certa brilhando.',
      });
    } else {
      onEvent('hit', info(r));
      setFeedback({ kind: 'done', text: 'Você conseguiu! Da próxima vez, tente acertar de primeira.' });
      later(() => showItem(r), 1500);
    }
  };

  const answer = (correct: boolean, error?: string | null) =>
    run && !locked && handle(run, run.answer(correct, error));
  const complete = (correct: boolean, extra?: { tries?: number; error?: string | null }) =>
    run && handle(run, run.complete(correct, extra));

  const askHint = () => {
    if (!run || locked || hint >= 3 || !item) return;
    const step = run.hint();
    setHint(step);
    const text =
      step === 1
        ? (item.hint ?? 'Olhe com calma: o que o enunciado pede?')
        : step === 2
          ? 'Tirei uma parte do caminho para você.'
          : 'Agora a resposta está brilhando.';
    setFeedback({ kind: 'hint', text: `💡 ${text}` });
  };

  // pausa (botão ⏸ do portal aperta F8)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.code !== PAUSE_KEY || screen !== 'play') return;
      setPaused((p) => {
        onPhase?.(p ? 'playing' : 'paused');
        return !p;
      });
    };
    // trocar de app ou bloquear o tablet pausa: o tempo fora não conta como tempo jogado
    const hide = () => {
      if (document.visibilityState !== 'hidden' || screen !== 'play') return;
      setPaused((p) => {
        if (!p) onPhase?.('paused');
        return true;
      });
    };
    window.addEventListener('keydown', on);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('keydown', on);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [screen, onPhase]);

  useEffect(() => {
    if (!timed || screen !== 'play' || paused) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timed, screen, paused]);

  const style = useMemo(() => <style>{LEARN_CSS}</style>, []);

  if (screen === 'start') {
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: area.w,
          height: area.h,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {style}
        <Sheet w={area.w - 40}>
          <div style={{ fontFamily: T.display, fontSize: 34, color: T.gold }}>{def.name}</div>
          <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.35 }}>{def.howTo}</div>
          {def.timed && (
            <label
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                fontSize: 18,
                color: T.muted,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={timed}
                onChange={(e) => setTimed(e.target.checked)}
                style={{ width: 22, height: 22 }}
              />{' '}
              Jogar com relógio
            </label>
          )}
          <div style={{ display: 'flex', gap: 12 }}>
            <BigButton onTap={start} color={T.go}>
              ▶ Jogar
            </BigButton>
            <BigButton onTap={onExit} color={T.night3} style={{ color: T.ink }}>
              Sair
            </BigButton>
          </div>
        </Sheet>
      </div>
    );
  }

  if (screen === 'end' && run) {
    const n = run.results.length;
    const clean = run.results.filter((r) => r.correct && r.hints === 0).length;
    const stars = clean / Math.max(1, n) >= 0.8 ? 3 : clean / Math.max(1, n) >= 0.5 ? 2 : 1;
    const reflect = (v: number) => {
      setReflection(v);
      onEvent('win', info(run, { reflection: v }));
      onPhase?.('over');
    };
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: area.w,
          height: area.h,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {style}
        <Sheet w={area.w - 40}>
          <div style={{ fontSize: 56, letterSpacing: 8 }}>{'⭐'.repeat(stars)}</div>
          <div style={{ fontFamily: T.display, fontSize: 30, color: T.gold }}>Que esforço bonito!</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>
            Você respondeu {n} {n === 1 ? 'pergunta' : 'perguntas'} e acertou {clean} de primeira. Nível{' '}
            {run.level} de {def.levels}.
          </div>
          {reflection === null ? (
            <>
              <div style={{ fontSize: 20, color: T.muted }}>Como foi para você?</div>
              <div style={{ display: 'flex', gap: 14 }}>
                {[
                  ['😀', 'Fácil', 1],
                  ['😐', 'Mais ou menos', 2],
                  ['😣', 'Difícil', 3],
                ].map(([e, l, v]) => (
                  <button
                    key={v}
                    type="button"
                    className="lg-btn"
                    onClick={() => reflect(v as number)}
                    style={{
                      width: 120,
                      padding: '10px 0',
                      borderRadius: 20,
                      border: `3px solid ${T.line}`,
                      background: T.night3,
                      color: T.ink,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      fontWeight: 800,
                    }}
                  >
                    <span style={{ fontSize: 44 }}>{e}</span>
                    {l}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div style={{ fontSize: 20, color: T.go, fontWeight: 800 }}>
              {reflection === 3 ? 'Tudo bem! Difícil é o que faz a gente crescer.' : 'Obrigado por contar!'}
            </div>
          )}
          <div style={{ display: 'flex', gap: 12 }}>
            <BigButton onTap={start} color={T.go}>
              ↺ Jogar de novo
            </BigButton>
            <BigButton onTap={onExit} color={T.night3} style={{ color: T.ink }}>
              Sair
            </BigButton>
          </div>
        </Sheet>
      </div>
    );
  }

  if (!run || !item) return null;
  const headerH = 58;
  const plen = item.prompt.length;
  // enunciado longo quebra em linhas (letra nunca menor que 18 px)
  const promptH = plen <= 40 ? 64 : plen <= 90 ? 88 : 116;
  const visualH = item.visual ? Math.min(area.h * 0.34, 260) : 0;
  const moldH = area.h - headerH - promptH - visualH - 36;
  const fbColor =
    feedback?.kind === 'right' || feedback?.kind === 'done'
      ? T.go
      : feedback?.kind === 'retry'
        ? T.hot
        : feedback?.kind === 'hint'
          ? T.gold
          : T.sky;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: area.w,
        height: area.h,
        padding: '8px 16px',
        boxSizing: 'border-box',
        color: T.ink,
        fontFamily: T.sans,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {style}
      {/* cabeçalho: progresso, nível, dica, relógio */}
      <div
        style={{
          height: headerH,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          paddingRight: landscape ? 0 : 150,
        }}
      >
        <div style={{ display: 'flex', gap: 6 }}>
          {Array.from({ length: run.rounds }, (_, i) => {
            const r = run.results[i];
            return (
              <span
                key={i}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  background: r ? (r.correct ? T.go : T.gold2) : i === run.index - 1 ? T.ink : T.line,
                  boxShadow: i === run.index - 1 ? `0 0 0 3px ${T.night}, 0 0 0 5px ${T.ink}` : undefined,
                }}
              />
            );
          })}
        </div>
        <span style={{ fontFamily: T.display, color: T.gold, fontSize: 18 }}>Nível {run.level}</span>
        {timed && (
          <span style={{ fontFamily: T.display, fontSize: 18, color: T.muted }}>
            ⏱ {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
          </span>
        )}
        <button
          type="button"
          className="lg-btn"
          onClick={askHint}
          disabled={locked || hint >= 3}
          style={{
            marginLeft: 'auto',
            padding: '8px 16px',
            borderRadius: 16,
            border: `3px solid ${T.gold}`,
            background: 'rgba(255,204,0,.12)',
            color: T.gold,
            fontFamily: T.display,
            fontSize: 18,
            cursor: 'pointer',
            opacity: hint >= 3 ? 0.4 : 1,
          }}
        >
          💡 Dica
        </button>
        {VOICE_ENABLED && (
          <button
            type="button"
            className="lg-btn"
            onClick={() => speak(item.say ?? item.prompt, meta?.wordLang)}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              border: 'none',
              background: T.gold,
              fontSize: 22,
              cursor: 'pointer',
            }}
          >
            🔊
          </button>
        )}
      </div>
      <div
        key={item.key + run.index}
        className="lg-pop"
        style={{
          height: promptH,
          display: 'flex',
          alignItems: 'center',
          fontFamily: T.display,
          fontSize:
            textScale() *
            Math.max(
              18,
              Math.min(plen <= 40 ? 32 : 24, (area.w * 1.6 * (plen <= 40 ? 1 : 2.4)) / Math.max(20, plen)),
            ),
          textAlign: 'center',
          lineHeight: 1.15,
        }}
      >
        {item.prompt}
      </div>
      {item.visual && (
        <div style={{ height: visualH, width: '100%', display: 'grid', placeItems: 'center' }}>
          <VisualView v={item.visual} h={visualH - 8} hide={!!item.flashMs && flashGone && !reveal} />
        </div>
      )}
      <div
        key={`m-${item.key}-${run.index}`}
        style={{ marginTop: 12, width: '100%', height: moldH, position: 'relative' }}
      >
        {item.flashMs && !flashGone && !reveal ? (
          // memória: as respostas só aparecem depois que a figura some
          <div
            style={{
              height: moldH,
              display: 'grid',
              placeItems: 'center',
              fontFamily: T.display,
              fontSize: 28,
              color: T.gold,
            }}
          >
            👀 Observe bem…
          </div>
        ) : (
          <Mold
            item={item}
            hint={hint}
            reveal={reveal}
            locked={locked || paused}
            w={area.w - 32}
            h={moldH}
            big={big}
            attempt={attempt}
            answer={answer}
            complete={complete}
          />
        )}
      </div>

      {feedback && (
        <div
          className="lg-pop"
          style={{
            position: 'absolute',
            top: headerH + promptH + 4,
            left: '50%',
            transform: 'translateX(-50%)',
            maxWidth: area.w * 0.8,
            padding: '12px 22px',
            borderRadius: 20,
            background: 'rgba(11,16,38,.95)',
            border: `3px solid ${fbColor}`,
            color: T.ink,
            fontSize: 21,
            fontWeight: 800,
            textAlign: 'center',
            zIndex: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span>{feedback.text}</span>
          {feedback.kind === 'reveal' && (
            <BigButton
              onTap={() => showItem(run)}
              color={T.sky}
              style={{ fontSize: 18, padding: '8px 16px' }}
            >
              Entendi →
            </BigButton>
          )}
        </div>
      )}
      {feedback?.kind === 'right' && (
        <div
          className="lg-burst"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            pointerEvents: 'none',
            fontSize: 160,
            color: T.go,
            textShadow: '0 0 30px rgba(46,229,157,.7)',
          }}
        >
          ✓
        </div>
      )}
      {toast && (
        <div
          className="lg-pop"
          style={{
            position: 'absolute',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 22px',
            borderRadius: 18,
            background: T.gold,
            color: T.night,
            fontFamily: T.display,
            fontSize: 24,
            zIndex: 4,
          }}
        >
          {toast}
        </div>
      )}
      {paused && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(5,8,24,.6)',
            zIndex: 5,
          }}
        >
          <Sheet w={420}>
            <div style={{ fontFamily: T.display, fontSize: 30, color: T.gold }}>Pausado</div>
            <div style={{ display: 'flex', gap: 12 }}>
              <BigButton
                onTap={() => {
                  setPaused(false);
                  onPhase?.('playing');
                }}
                color={T.go}
              >
                ▶ Continuar
              </BigButton>
              <BigButton onTap={onExit} color={T.night3} style={{ color: T.ink }}>
                Sair
              </BigButton>
            </div>
          </Sheet>
        </div>
      )}
    </div>
  );
}

/** Transforma a definição de um jogo de conteúdo num MiniGame do portal. */
export function learnMiniGame(def: LearnGameDef): MiniGame {
  const Component = (props: MiniGameProps) => <LearnGameView def={def} {...props} />;
  Component.displayName = `Learn(${def.id})`;
  return {
    id: def.id,
    name: { 'pt-BR': def.name, en: def.name, es: def.name },
    Component,
    orientation: 'any',
    pauseKey: PAUSE_KEY,
  };
}
