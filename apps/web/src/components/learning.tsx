// Peças dos painéis de aprendizagem (Fase 12): frase antes de número, degraus sempre com
// ícone e rótulo, toda informação terminando numa ação, e um "?" que explica cada termo.
import {
  ERROR_BY_ID,
  GAME_BY_ID,
  MASTERY_INFO,
  MASTERY_LEVELS,
  OBJECTIVE_BY_ID,
  OBJECTIVES,
  SKILL_INFO,
  type ChildLearningDto,
  type ConquestDto,
  type ErrorCountDto,
  type MasteryDto,
  type MasteryLevel,
  type SkillId,
  type WeekDto,
} from '@portal/shared';
import clsx from 'clsx';
import { CircleHelp, Home, Lightbulb, PartyPopper, Printer, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { fmtDate } from '../lib/format';
import { GameBadge, SkillIcon } from './icons';

/** Rampa azul de 4 passos (ordinal): do "ainda não começou" ao "já sabe". */
export const MASTERY_COLOR: Record<MasteryLevel, { bg: string; fg: string; border: string }> = {
  'nao-iniciado': { bg: 'transparent', fg: '#aab4dc', border: '#2c3a78' },
  aprendendo: { bg: '#184f95', fg: '#ffffff', border: '#184f95' },
  quase: { bg: '#3987e5', fg: '#ffffff', border: '#3987e5' },
  sabe: { bg: '#9ec5f4', fg: '#0b1026', border: '#9ec5f4' },
};

/** Degrau de domínio: ícone + rótulo (nunca só a cor). `compact` = só o ícone, com o rótulo na dica. */
export function MasteryBadge({
  level,
  compact,
  rusty,
}: {
  level: MasteryLevel;
  compact?: boolean;
  rusty?: boolean;
}) {
  const c = MASTERY_COLOR[level];
  const info = MASTERY_INFO[level];
  const label = rusty ? `${info.label} (relembrar)` : info.label;
  return (
    <span
      title={`${label}: ${info.about}`}
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border-2 font-bold whitespace-nowrap',
        compact ? 'h-7 w-7 justify-center text-sm' : 'px-2 py-0.5 text-xs',
      )}
      style={{ background: c.bg, color: c.fg, borderColor: c.border }}
    >
      <span aria-hidden>{info.icon}</span>
      {compact ? <span className="sr-only">{label}</span> : label}
    </span>
  );
}

export function MasteryLegend() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {MASTERY_LEVELS.map((l) => (
        <MasteryBadge key={l} level={l} />
      ))}
      <Help text='"Já sabe" exige acertar sem dica em pelo menos dois dias diferentes: mostra que a criança lembrou, não só que acabou de ver.' />
    </div>
  );
}

/** "?" que explica um termo em uma frase. */
export function Help({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="O que é isso?"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="text-muted hover:text-ink"
      >
        <CircleHelp size={15} />
      </button>
      {open && (
        <span className="absolute top-6 left-1/2 z-20 w-64 -translate-x-1/2 rounded-xl border border-line bg-night-2 p-3 text-xs font-semibold text-ink-2 shadow-xl">
          {text}
        </span>
      )}
    </span>
  );
}

/** Frase-resumo em destaque. */
export function SentenceCard({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="card border-gold/40 bg-gradient-to-br from-night-2 to-night-3">
      <p className="font-display text-lg leading-snug text-ink sm:text-xl">{text}</p>
      {children}
    </div>
  );
}

export const objectiveTitle = (id: string) => OBJECTIVE_BY_ID[id]?.title ?? id;

/** Jogos que treinam um objetivo. */
export const gamesFor = (objective: string) =>
  Object.values(GAME_BY_ID)
    .filter((g) => g.objectives?.includes(objective))
    .map((g) => g.id);

/** Uma coisa para praticar, com a atividade sem tela e os jogos. */
export function PracticeCard({
  objective,
  onPlay,
}: {
  objective: string;
  onPlay?: (gameId: string) => void;
}) {
  const o = OBJECTIVE_BY_ID[objective];
  if (!o) return null;
  return (
    <div className="rounded-2xl border border-line bg-night-3/40 p-4">
      <div className="mb-1 flex items-center gap-2 text-xs font-extrabold text-gold uppercase">
        <Lightbulb size={14} /> Para praticar
      </div>
      <div className="font-extrabold text-ink">{o.title}</div>
      <p className="mt-1 flex gap-2 text-sm font-semibold text-ink-2">
        <Home size={16} className="mt-0.5 shrink-0 text-gold" /> {o.homeTip}
      </p>
      {onPlay && (
        <div className="mt-3 flex flex-wrap gap-2">
          {gamesFor(objective)
            .slice(0, 3)
            .map((g) => (
              <button
                key={g}
                onClick={() => onPlay(g)}
                className="flex items-center gap-2 rounded-xl border-2 border-line px-3 py-1.5 text-sm font-bold hover:bg-night-3"
              >
                <GameBadge gameId={g} size={24} /> {GAME_BY_ID[g]?.name}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

/** Resumo da semana (o que a família mais precisa ver). */
export function WeekCard({ week, onPlay }: { week: WeekDto; onPlay?: (gameId: string) => void }) {
  const max = Math.max(...week.perDay.map((d) => d.minutes), week.dailyLimitMin ?? 0, 10);
  const wd = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return (
    <div className="flex flex-col gap-4">
      <SentenceCard text={week.sentence} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-muted uppercase">
            <PartyPopper size={14} className="text-gold" /> Conquistas da semana
          </div>
          {week.conquests.length === 0 ? (
            <p className="text-sm font-semibold text-muted">
              Nenhum degrau novo nesta semana — praticar um pouco em dias diferentes ajuda a firmar.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {week.conquests.map((c) => (
                <li key={c.objective + c.at} className="flex items-center gap-2 text-sm font-bold">
                  <MasteryBadge level={c.toLevel} compact /> {objectiveTitle(c.objective)}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-line p-4">
          <div className="mb-2 text-xs font-extrabold text-muted uppercase">Tempo de jogo por dia</div>
          <div className="flex h-24 items-end gap-2">
            {week.perDay.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1" title={`${d.minutes} min`}>
                <span className="text-[10px] font-bold text-ink-2 tabular-nums">{d.minutes || ''}</span>
                <div
                  className="w-full max-w-7 rounded-t"
                  style={{
                    height: `${Math.max(2, (d.minutes / max) * 60)}px`,
                    background: week.dailyLimitMin && d.minutes > week.dailyLimitMin ? '#f59f00' : '#3987e5',
                  }}
                />
                <span className="text-[10px] font-bold text-muted">{wd(d.day)}</span>
              </div>
            ))}
          </div>
          {week.dailyLimitMin && (
            <p className="mt-1 text-xs font-semibold text-muted">
              Limite combinado: {week.dailyLimitMin} min por dia (barra laranja = passou).
            </p>
          )}
        </div>
      </div>
      <EffortRow week={week} />
      {week.practice && <PracticeCard objective={week.practice} onPlay={onPlay} />}
      {week.playTogether.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-muted uppercase">
            <Users size={14} className="text-gold" /> Para jogar juntos
          </div>
          <div className="flex flex-wrap gap-2">
            {week.playTogether.map((g) => (
              <button
                key={g}
                onClick={() => onPlay?.(g)}
                className="flex items-center gap-2 rounded-xl border-2 border-line px-3 py-1.5 text-sm font-bold hover:bg-night-3"
              >
                <GameBadge gameId={g} size={24} /> {GAME_BY_ID[g]?.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Mapa por área: os objetivos da idade com o degrau de cada um (do que já sabe ao que vem a seguir). */
export function MasteryBySkill({
  age,
  data,
  staff,
  onFeedback,
}: {
  age: number;
  data: ChildLearningDto;
  staff?: boolean;
  onFeedback?: (objective: string, verdict: MasteryDto['feedback']) => void;
}) {
  const byObj = new Map(data.mastery.map((m) => [m.objective, m]));
  const skills = [
    ...new Set(OBJECTIVES.filter((o) => age >= o.ages[0] - 1 && age <= o.ages[1] + 1).map((o) => o.skill)),
  ] as SkillId[];
  const [open, setOpen] = useState<SkillId | null>(
    skills.find((s) => OBJECTIVES.some((o) => o.skill === s && byObj.has(o.id))) ?? null,
  );
  return (
    <div className="flex flex-col gap-2">
      {skills.map((s) => {
        const list = OBJECTIVES.filter(
          (o) => o.skill === s && age >= o.ages[0] - 1 && age <= o.ages[1] + 1,
        ).sort((a, b) => a.ages[0] - b.ages[0]);
        const counts = MASTERY_LEVELS.map(
          (l) => list.filter((o) => (byObj.get(o.id)?.level ?? 'nao-iniciado') === l).length,
        );
        return (
          <div key={s} className="rounded-2xl border border-line">
            <button
              className="flex w-full items-center gap-3 p-3 text-left"
              onClick={() => setOpen(open === s ? null : s)}
              aria-expanded={open === s}
            >
              <SkillIcon skill={s} size={30} />
              <span className="flex-1 font-extrabold">{SKILL_INFO[s].name}</span>
              <span className="hidden gap-1 sm:flex">
                {MASTERY_LEVELS.map((l, i) =>
                  counts[i] ? (
                    <span key={l} className="flex items-center gap-1 text-xs font-bold text-ink-2">
                      <MasteryBadge level={l} compact /> {counts[i]}
                    </span>
                  ) : null,
                )}
              </span>
              <span className="text-muted">{open === s ? '−' : '+'}</span>
            </button>
            {open === s && (
              <ul className="flex flex-col divide-y divide-line border-t border-line">
                {list.map((o) => {
                  const m = byObj.get(o.id);
                  return (
                    <li key={o.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                      <MasteryBadge level={m?.level ?? 'nao-iniciado'} rusty={m?.rusty} />
                      <span className="min-w-0 flex-1 text-sm font-bold">{o.title}</span>
                      {m && (
                        <span className="text-xs font-semibold text-muted">
                          {m.accuracy !== null
                            ? `${Math.round(m.accuracy * 100)}% de acerto sem dica · `
                            : ''}
                          {m.lastAt ? `praticou em ${fmtDate(m.lastAt)}` : ''}
                        </span>
                      )}
                      {staff && m && onFeedback && (
                        <FeedbackButtons value={m.feedback} onChange={(v) => onFeedback(o.id, v)} />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** "Isso combina com o que você vê?" */
function FeedbackButtons({
  value,
  onChange,
}: {
  value: MasteryDto['feedback'];
  onChange: (v: MasteryDto['feedback']) => void;
}) {
  const opts: [NonNullable<MasteryDto['feedback']>, string][] = [
    ['agree', 'Combina'],
    ['lower', 'Sabe menos'],
    ['higher', 'Sabe mais'],
  ];
  return (
    <span className="flex items-center gap-1 text-xs" title="Isso combina com o que você vê em sala?">
      {opts.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(value === v ? null : v)}
          className={clsx(
            'rounded-full border px-2 py-0.5 font-bold',
            value === v ? 'border-gold bg-gold text-night' : 'border-line text-ink-2 hover:bg-night-3',
          )}
        >
          {l}
        </button>
      ))}
    </span>
  );
}

export function ConquestTimeline({ list }: { list: ConquestDto[] }) {
  if (!list.length)
    return (
      <p className="text-sm font-semibold text-muted">
        As conquistas aparecem aqui quando a criança sobe de degrau num conteúdo.
      </p>
    );
  return (
    <ol className="relative flex flex-col gap-3 border-l-2 border-line pl-4">
      {list.slice(0, 12).map((c) => (
        <li key={c.objective + c.at} className="relative">
          <span
            className="absolute top-1 -left-[23px] h-3 w-3 rounded-full"
            style={{
              background:
                MASTERY_COLOR[c.toLevel].bg === 'transparent' ? '#2c3a78' : MASTERY_COLOR[c.toLevel].bg,
            }}
          />
          <div className="text-xs font-bold text-muted">{fmtDate(c.at)}</div>
          <div className="text-sm font-bold">
            {c.toLevel === 'sabe' ? 'Aprendeu a ' : 'Está quase: '}
            {objectiveTitle(c.objective).charAt(0).toLocaleLowerCase('pt-BR') +
              objectiveTitle(c.objective).slice(1)}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Erros típicos mais frequentes, cada um com a dica de como retomar. */
export function ErrorList({ list, showChildren }: { list: ErrorCountDto[]; showChildren?: boolean }) {
  const known = list.filter((e) => ERROR_BY_ID[e.error]);
  if (!known.length)
    return <p className="text-sm font-semibold text-muted">Sem erros que se repetem nos últimos 60 dias.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {known.map((e) => (
        <li key={e.error}>
          <div className="text-sm font-extrabold">
            {ERROR_BY_ID[e.error]!.label}{' '}
            <span className="font-semibold text-muted">
              · {e.count}×
              {showChildren && e.children
                ? ` em ${e.children} ${e.children === 1 ? 'criança' : 'crianças'}`
                : ''}
            </span>
          </div>
          <div className="flex gap-1.5 text-sm font-semibold text-ink-2">
            <Lightbulb size={15} className="mt-0.5 shrink-0 text-gold" /> {ERROR_BY_ID[e.error]!.tip}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PrintButton({ label = 'Imprimir / salvar PDF' }: { label?: string }) {
  return (
    <button className="btn-ghost print:hidden" onClick={() => window.print()}>
      <Printer size={16} /> {label}
    </button>
  );
}

const GUIDE_KEY = 'guara:guia-painel';

/** Guia de 1 minuto na primeira visita (some ao fechar). */
export function FirstVisitGuide() {
  const [open, setOpen] = useState(() => !localStorage.getItem(GUIDE_KEY));
  if (!open) return null;
  const close = () => {
    localStorage.setItem(GUIDE_KEY, '1');
    setOpen(false);
  };
  return (
    <div className="card border-sky/40 print:hidden">
      <div className="mb-2 font-display text-lg">Como ler este painel (1 minuto)</div>
      <ol className="ml-5 list-decimal space-y-1 text-sm font-semibold text-ink-2">
        <li>A frase no alto resume o que a criança já sabe e o que está aprendendo.</li>
        <li>
          Cada conteúdo tem um degrau: <MasteryBadge level="aprendendo" /> → <MasteryBadge level="quase" /> →{' '}
          <MasteryBadge level="sabe" />. "Já sabe" só aparece quando ela lembrou em dias diferentes.
        </li>
        <li>"Para praticar" traz uma atividade de 5 minutos sem tela e os jogos daquele conteúdo.</li>
        <li>Os números completos ficam em "Ver todos os dados", para quem quiser.</li>
      </ol>
      <div className="mt-3 flex gap-2">
        <button className="btn-primary" onClick={close}>
          Entendi
        </button>
        <Link className="btn-ghost" to="/painel/como-ler">
          Mais detalhes
        </Link>
      </div>
    </div>
  );
}

/** Esforço e tempo por área na semana: o que vale elogiar (tentar de novo, voltar no outro dia). */
function EffortRow({ week }: { week: WeekDto }) {
  const e = week.effort;
  const total = week.bySkill.reduce((a, b) => a + b.minutes, 0);
  if (!week.sessions) return null;
  const chips: [string, string][] = [
    [`${e.finished}`, e.finished === 1 ? 'partida até o fim' : 'partidas até o fim'],
    [
      `${e.retried}`,
      e.retried === 1 ? 'vez que tentou de novo depois de errar' : 'vezes que tentou de novo depois de errar',
    ],
    [`${e.daysInARow}`, e.daysInARow === 1 ? 'dia seguido' : 'dias seguidos'],
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-line p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-muted uppercase">
          Esforço{' '}
          <Help text="Tentar de novo depois de errar e voltar em dias seguidos são as atitudes que mais ajudam a aprender. Partidas abandonadas no meio também aparecem aqui." />
        </div>
        <ul className="flex flex-col gap-1 text-sm font-semibold text-ink-2">
          {chips.map(([n, l]) => (
            <li key={l}>
              <b className="text-ink tabular-nums">{n}</b> {l}
            </li>
          ))}
          {e.hints > 0 && (
            <li>
              <b className="text-ink tabular-nums">{e.hints}</b>{' '}
              {e.hints === 1 ? 'dica pedida' : 'dicas pedidas'}
            </li>
          )}
          {e.quits > 0 && (
            <li className="text-muted">
              {e.quits} {e.quits === 1 ? 'partida deixada no meio' : 'partidas deixadas no meio'}
            </li>
          )}
        </ul>
      </div>
      <div className="rounded-2xl border border-line p-4">
        <div className="mb-2 text-xs font-extrabold text-muted uppercase">Tempo por área</div>
        <ul className="flex flex-col gap-1.5">
          {week.bySkill.slice(0, 6).map((b) => (
            <li key={b.skill} className="flex items-center gap-2 text-sm">
              <SkillIcon skill={b.skill} size={18} />
              <span className="w-24 truncate font-bold">{SKILL_INFO[b.skill].short}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-night-3">
                <span
                  className="block h-full bg-[#3987e5]"
                  style={{ width: `${total ? (b.minutes / total) * 100 : 0}%` }}
                />
              </span>
              <span className="w-14 text-right text-xs font-bold text-ink-2 tabular-nums">
                {b.minutes} min
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** A criança comparada com ela mesma: degraus há 30 dias e hoje. */
export function Evolution({ evolution }: { evolution: ChildLearningDto['evolution'] }) {
  const levels: MasteryLevel[] = ['aprendendo', 'quase', 'sabe'];
  const changed = levels.some((l) => evolution.before[l] !== evolution.now[l]);
  if (!changed && !evolution.now.sabe && !evolution.now.quase && !evolution.now.aprendendo) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold text-ink-2">
      <span className="text-xs font-extrabold text-muted uppercase">Há um mês → hoje</span>
      {levels.map((l) => (
        <span key={l} className="flex items-center gap-1.5">
          <MasteryBadge level={l} compact />
          <span className="tabular-nums">
            {evolution.before[l]} → <b className="text-ink">{evolution.now[l]}</b>
          </span>
        </span>
      ))}
    </div>
  );
}
