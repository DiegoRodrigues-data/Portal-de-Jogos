import { SKILL_INFO, type SkillId } from '@portal/shared';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { errorMessage } from '../lib/api';

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-muted" role="status">
      <span className="h-6 w-6 animate-spin rounded-full border-4 border-line border-t-violet" />
      <span className="font-bold">{label}</span>
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  return <div className="rounded-2xl border-2 border-hot/30 bg-hot/5 p-4 font-bold text-hot">{errorMessage(error)}</div>;
}

export function PageHeader({ title, sub, actions, icon }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        {icon && <div className="text-4xl">{icon}</div>}
        <div>
          <h1 className="font-display text-3xl leading-tight font-extrabold text-ink">{title}</h1>
          {sub && <p className="text-sm font-semibold text-muted">{sub}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, children, aside, className }: { title: ReactNode; children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <section className={clsx('card', className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function SkillChip({ skill, score }: { skill: SkillId; score?: number | null }) {
  const s = SKILL_INFO[skill];
  return (
    <span className="chip" title={s.about}>
      <span aria-hidden>{s.icon}</span> {s.short}
      {score != null && <b className="tabular-nums">{score}</b>}
    </span>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-2xl border-2 border-line bg-paper p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx('rounded-xl px-3 py-1 text-xs font-extrabold', o.value === value ? 'bg-violet text-white' : 'text-ink-2 hover:bg-soft')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Lê um texto em voz alta (crianças que ainda não leem). */
export function speakText(text: string) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR';
    u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch {
    // sem voz
  }
}

export function SpeakButton({ text, className }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Ouvir"
      title="Ouvir"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        speakText(text);
      }}
      className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-lg shadow-[0_3px_0_0_#d9a400] active:translate-y-[2px] active:shadow-none', className)}
    >
      🔊
    </button>
  );
}
