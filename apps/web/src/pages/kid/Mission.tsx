// Missão do dia: três jogos escolhidos para quem joga (10–15 minutos). As tarefas da turma
// vêm primeiro; depois uma revisão, uma novidade e uma escolha. Cada jogo fica marcado como
// feito ao ser jogado (por dia e por jogador, no aparelho).
import { GAME_BY_ID } from '@portal/shared';
import clsx from 'clsx';
import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { CerradoNight } from '../../components/CerradoNight';
import { Guara } from '../../components/Guara';
import { GameArt, shade } from '../../components/icons';
import { KidHeader, NeedsPlayer } from '../../components/KidTrail';
import { buildMission, useKidAssignments, usePlayer } from '../../lib/adventure';
import {
  checkMission,
  dayKey,
  loadMission,
  missionDone,
  saveMission,
  todayGames,
  type Mission as MissionData,
  type MissionKind,
  type MissionSlot,
} from '../../lib/trail';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const KIND: Record<MissionKind, { emoji: string; label: string; color: string }> = {
  tarefa: { emoji: '📌', label: 'Da turma', color: '#ff5a5a' },
  revisao: { emoji: '🔁', label: 'Revisão', color: '#4cc9f0' },
  novidade: { emoji: '✨', label: 'Novidade', color: '#ffcc00' },
  escolha: { emoji: '🎲', label: 'Você escolhe', color: '#9b7bff' },
};

export function Mission() {
  const { key, age, current } = usePlayer();
  const assignments = useKidAssignments();
  const waiting = !!current && assignments.isPending && assignments.fetchStatus !== 'idle';
  const [mission, setMission] = useState<MissionData | null>(null);

  useEffect(() => {
    if (!age) return;
    const saved = loadMission(key);
    if (saved?.day === dayKey() && saved.slots.length > 0) {
      setMission(saved);
      return;
    }
    if (waiting) return; // as tarefas da turma entram na missão
    const m = { day: dayKey(), slots: buildMission(key, age, assignments.data ?? []) };
    saveMission(key, m);
    setMission(m);
  }, [key, age, waiting, assignments.data]);

  // jogou os jogos da missão por outro caminho (vitrine): a figurinha da missão sai aqui
  useEffect(() => {
    if (mission) checkMission(key);
  }, [key, mission]);

  if (!age) {
    return (
      <div className="min-h-dvh">
        <KidHeader art="missao" title="Missão do dia" />
        <NeedsPlayer />
      </div>
    );
  }

  const done = mission ? missionDone(mission, todayGames(key)) : [];
  const count = done.filter(Boolean).length;
  const all = !!mission && mission.slots.length > 0 && count === mission.slots.length;

  return (
    <div className="relative min-h-dvh overflow-hidden pb-10">
      <CerradoNight />
      <div className="relative z-10">
        <KidHeader art="missao" title="Missão do dia" />
        <main className="mx-auto max-w-5xl px-4 pt-4">
          <section className="mb-5 flex items-end justify-center gap-3">
            <Guara
              size={120}
              expression={all ? 'celebrate' : count > 0 ? 'joy' : 'greet'}
              className="drop-in"
            />
            <div className="pop-in mb-6 rounded-[24px] border-[3px] border-white/15 bg-night-2/90 px-5 py-3 text-center shadow-[0_12px_30px_-8px_rgb(0_0_0/0.6)] backdrop-blur">
              <p className="font-display text-xl leading-tight text-ink sm:text-2xl">
                {all ? 'Missão cumprida!' : count > 0 ? 'Muito bem! Continua!' : 'Três jogos para hoje!'}
              </p>
              <p aria-label={`${count} de ${done.length} feitos`} className="mt-1 text-3xl tracking-widest">
                {done.map((d, i) => (
                  <span key={i} className={clsx('inline-block', d ? 'star-spin' : 'opacity-30 grayscale')}>
                    ⭐
                  </span>
                ))}
              </p>
            </div>
          </section>

          {!mission ? (
            <p className="text-center font-bold text-muted">Preparando a missão…</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-3">
              {mission.slots.map((slot, i) => (
                <div
                  key={`${slot.kind}-${slot.game ?? i}`}
                  className="rise-in"
                  style={{ '--d': `${0.15 + i * 0.12}s` } as Vars}
                >
                  <MissionCard slot={slot} n={i + 1} done={done[i]} />
                </div>
              ))}
            </div>
          )}

          {all && (
            <div className="pop-in mt-6 flex justify-center">
              <Link to="/album" className="btn-primary !rounded-2xl !px-6 !py-3 !text-base">
                🦜 Ver meu álbum
              </Link>
            </div>
          )}
          <p className="mt-6 text-center text-sm font-bold text-muted">⏱️ Uns 15 minutinhos de brincadeira</p>
        </main>
      </div>
    </div>
  );
}

function Tag({ kind, n }: { kind: MissionKind; n: number }) {
  const k = KIND[kind];
  return (
    <span className="absolute top-2 left-2 z-[1] flex items-center gap-1.5 rounded-full bg-night/80 py-1 pr-3 pl-1 text-sm font-extrabold text-ink backdrop-blur">
      <span
        className="grid h-7 w-7 place-items-center rounded-full font-display text-sm text-night"
        style={{ background: k.color }}
      >
        {n}
      </span>
      <span aria-hidden>{k.emoji}</span>
      {k.label}
    </span>
  );
}

function DoneStamp() {
  return (
    <span
      aria-label="Feito"
      className="pop-in absolute top-2 right-2 z-[1] grid h-14 w-14 rotate-[-12deg] place-items-center rounded-full border-4 border-white bg-go font-display text-3xl text-night shadow-[0_6px_14px_rgb(0_0_0/0.45)]"
    >
      ✓
    </span>
  );
}

function MissionCard({ slot, n, done }: { slot: MissionSlot; n: number; done: boolean }) {
  if (!slot.game) {
    return (
      <div
        className={clsx(
          'relative flex h-full flex-col overflow-hidden rounded-[26px] border-[3px] bg-night-2/95 shadow-[0_8px_0_0_rgb(0_0_0/0.35)]',
          done ? 'border-go' : 'border-violet/60',
        )}
      >
        <Tag kind="escolha" n={n} />
        {done && <DoneStamp />}
        <div className="grid flex-1 grid-cols-3 gap-2 px-3 pt-14 pb-4">
          {(slot.options ?? []).map((id) => {
            const g = GAME_BY_ID[id];
            if (!g) return null;
            return (
              <Link
                key={id}
                to={`/jogar/${id}`}
                className="group flex flex-col items-center gap-1 text-center"
              >
                <span
                  className="grid h-[84px] w-[84px] place-items-center rounded-full border-[3px] border-white/20 shadow-[0_5px_0_0_rgb(0_0_0/0.35)] transition group-hover:-translate-y-1 group-active:translate-y-1 group-active:shadow-none"
                  style={{
                    background: `radial-gradient(120% 100% at 50% 0%, ${shade(g.color, 0.45)} 0%, ${g.color} 100%)`,
                  }}
                >
                  <GameArt gameId={id} size={70} className="transition group-hover:scale-110" />
                </span>
                <span className="line-clamp-2 text-xs leading-tight font-extrabold text-ink-2">{g.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }
  const g = GAME_BY_ID[slot.game];
  if (!g) return null;
  return (
    <Link
      to={`/jogar/${g.id}`}
      className={clsx(
        'group relative flex h-full flex-col overflow-hidden rounded-[26px] border-[3px] bg-night-2 shadow-[0_8px_0_0_rgb(0_0_0/0.35)] transition hover:-translate-y-1 active:translate-y-1 active:shadow-none',
        done ? 'border-go' : 'border-white/15 hover:border-gold/70',
      )}
    >
      <Tag kind={slot.kind} n={n} />
      {done && <DoneStamp />}
      <div
        className="relative grid h-[190px] place-items-center"
        style={{
          background: `radial-gradient(130% 100% at 50% 0%, ${shade(g.color, 0.45)} 0%, ${shade(g.color, 0.1)} 55%, ${g.color} 100%)`,
        }}
      >
        <GameArt
          gameId={g.id}
          size={150}
          className={clsx(
            'mt-6 transition duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:rotate-[-3deg]',
            done && 'opacity-80',
          )}
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="font-display text-xl leading-tight tracking-wide text-ink">{g.name}</span>
        {slot.kind === 'tarefa' && slot.title && (
          <span className="line-clamp-1 text-xs font-bold text-muted">{slot.title}</span>
        )}
        <span
          className={clsx(
            'mt-auto self-start rounded-full px-4 py-1.5 font-display text-base',
            done ? 'bg-night-3 text-go' : 'bg-go text-night',
          )}
        >
          {done ? 'Jogar de novo' : 'Jogar!'}
        </span>
      </div>
    </Link>
  );
}
