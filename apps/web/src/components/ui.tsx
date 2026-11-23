import { SKILL_INFO, VOICE_ENABLED, type SkillId } from '@portal/shared';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { errorMessage } from '../lib/api';
import { Volume2 } from 'lucide-react';
import { SkillIcon } from './icons';

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-muted" role="status">
      <span className="h-6 w-6 animate-spin rounded-full border-4 border-line border-t-gold" />
      <span className="font-bold">{label}</span>
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  return (
    <div className="rounded-2xl border-2 border-hot/40 bg-hot/10 p-4 font-bold text-hot">
      {errorMessage(error)}
    </div>
  );
}

export function PageHeader({
  title,
  sub,
  actions,
  icon,
}: {
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        {icon && (
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-line bg-night-3 text-3xl text-gold">
            {icon}
          </div>
        )}
        <div>
          <h1 className="font-display text-2xl leading-tight tracking-wide text-ink sm:text-3xl">{title}</h1>
          {sub && <p className="text-sm font-semibold text-muted">{sub}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Section({
  title,
  children,
  aside,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx('card', className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg tracking-wide text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function SkillChip({ skill, score }: { skill: SkillId; score?: number | null }) {
  const s = SKILL_INFO[skill];
  return (
    <span className="chip !py-1 !pl-1" title={s.about}>
      <SkillIcon skill={skill} size={18} /> {s.short}
      {score != null && <b className="tabular-nums">{score}</b>}
    </span>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-2xl border-2 border-line bg-night-2 p-0.5"
    >
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'rounded-xl px-3 py-1 text-xs font-extrabold',
            o.value === value ? 'bg-gold text-night' : 'text-ink-2 hover:bg-night-3',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Lê um texto em voz alta (crianças que ainda não leem). Desligado por `VOICE_ENABLED`. */
export function speakText(text: string) {
  if (!VOICE_ENABLED) return;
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
  if (!VOICE_ENABLED) return null;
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
      className={clsx(
        'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-night shadow-[0_3px_0_0_#b38f00] active:translate-y-[2px] active:shadow-none',
        className,
      )}
    >
      <Volume2 size={20} strokeWidth={2.5} />
    </button>
  );
}
