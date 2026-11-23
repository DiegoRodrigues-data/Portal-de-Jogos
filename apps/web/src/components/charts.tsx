// Gráficos do painel (SVG/HTML próprios, sem biblioteca). Regras: uma cor por gráfico
// (azul da rampa sequencial), notas 0..100 numa escala azul clara→escura, texto sempre
// em tinta (nunca na cor da série), dica ao passar o mouse/tocar e números visíveis
// (o gráfico também se lê como tabela).
import { SKILL_INFO, type SkillId, type SkillScore } from '@portal/shared';
import clsx from 'clsx';
import { useState, type ReactNode } from 'react';

import { fmtDay, fmtMinutes } from '../lib/format';
import { SkillIcon } from './icons';

/**
 * Rampa sequencial azul (da skill de visualização) no modo escuro: nota baixa = tom escuro,
 * perto da superfície; nota alta = tom claro, que se destaca no fundo noturno.
 */
const RAMP = [
  '#0d366b',
  '#104281',
  '#184f95',
  '#1c5cab',
  '#256abf',
  '#2a78d6',
  '#3987e5',
  '#5598e7',
  '#6da7ec',
  '#86b6ef',
  '#9ec5f4',
  '#cde2fb',
];
/** Cor da série no fundo escuro (slot 1 do modo escuro). */
export const SERIES = '#3987e5';
const DARK_TEXT = '#0b1026';

/** Cor de uma nota 0..100 na rampa; texto claro nos tons escuros. */
export function scoreColor(score: number) {
  const i = Math.max(0, Math.min(RAMP.length - 1, Math.floor((score / 100) * RAMP.length)));
  return { bg: RAMP[i]!, fg: i >= 8 ? DARK_TEXT : '#ffffff' };
}

// ------------------------------------------------------------------ dica

export function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null);
  const show = (e: { clientX: number; clientY: number }, content: ReactNode) =>
    setTip({ x: e.clientX, y: e.clientY, content });
  const hide = () => setTip(null);
  const node = tip ? (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 max-w-64 rounded-xl border border-line bg-night-2 px-3 py-2 text-xs font-semibold text-ink shadow-lg"
      style={{ left: Math.min(tip.x + 14, window.innerWidth - 260), top: tip.y + 14 }}
    >
      {tip.content}
    </div>
  ) : null;
  return { show, hide, node };
}

// ------------------------------------------------------------------ número em destaque

export function StatTile({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="card flex flex-col gap-1 !p-4">
      <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-muted uppercase">
        {icon && (
          <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-night-3 text-gold">
            {icon}
          </span>
        )}
        {label}
      </div>
      <div className="font-display text-3xl leading-none text-ink">{value}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ barras de habilidade

/**
 * Uma barra por habilidade (0..100) e, opcional, um traço com a média de referência
 * (colegas da mesma faixa etária, ou a escola). Habilidades sem dados aparecem vazias.
 */
export function SkillBars({
  profile,
  reference,
  referenceLabel = 'Média da faixa etária',
  seriesLabel = 'Nota',
  onSkill,
}: {
  profile: {
    skill: SkillId;
    score: number | null;
    confidence?: SkillScore['confidence'];
    trend?: number | null;
  }[];
  reference?: Partial<Record<SkillId, number>>;
  referenceLabel?: string;
  seriesLabel?: string;
  onSkill?: (s: SkillId) => void;
}) {
  const tip = useTip();
  const hasRef = !!reference && Object.keys(reference).length > 0;
  return (
    <div>
      {hasRef && (
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs font-bold text-ink-2" aria-hidden>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-5 rounded-sm" style={{ background: SERIES }} />{' '}
            {seriesLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3.5 w-0.5 bg-ink" /> {referenceLabel}
          </span>
        </div>
      )}
      <ul className="flex flex-col gap-2.5">
        {profile.map((p) => {
          const info = SKILL_INFO[p.skill];
          const ref = reference?.[p.skill];
          return (
            <li
              key={p.skill}
              className={clsx(
                'grid grid-cols-[8.5rem_1fr_3.2rem] items-center gap-2 sm:grid-cols-[11rem_1fr_3.5rem]',
                onSkill && 'cursor-pointer',
              )}
              onClick={() => onSkill?.(p.skill)}
              onPointerMove={(e) =>
                tip.show(
                  e,
                  <div>
                    <div className="font-extrabold">{info.name}</div>
                    <div>
                      {p.score === null ? 'Ainda sem partidas suficientes' : `${seriesLabel}: ${p.score}`}
                    </div>
                    {ref !== undefined && (
                      <div>
                        {referenceLabel}: {ref}
                      </div>
                    )}
                    {p.trend != null && <div>Últimas 2 semanas: {p.trend > 0 ? `+${p.trend}` : p.trend}</div>}
                    {p.confidence && p.confidence !== 'sem-dados' && (
                      <div className="text-muted">Confiança: {p.confidence}</div>
                    )}
                  </div>,
                )
              }
              onPointerLeave={tip.hide}
            >
              <span className="flex min-w-0 items-center gap-2 text-sm font-bold text-ink-2">
                <SkillIcon skill={p.skill} size={22} />
                <span className="truncate">{info.short}</span>
              </span>
              <div
                className="relative h-5 rounded-md bg-night-3"
                role="img"
                aria-label={`${info.name}: ${p.score ?? 'sem dados'}${ref !== undefined ? `, referência ${ref}` : ''}`}
              >
                {p.score !== null && (
                  <div
                    className="absolute inset-y-0 left-0 rounded-r-[4px]"
                    style={{
                      width: `${Math.max(1.5, p.score)}%`,
                      background: SERIES,
                      opacity: p.confidence === 'baixa' ? 0.45 : 1,
                    }}
                  />
                )}
                {ref !== undefined && (
                  <div
                    className="absolute -inset-y-1 w-0.5 rounded bg-ink"
                    style={{ left: `calc(${ref}% - 1px)` }}
                  />
                )}
              </div>
              <span className="text-right text-sm font-extrabold tabular-nums text-ink">
                {p.score ?? '—'}
                {p.trend != null && Math.abs(p.trend) >= 5 && (
                  <span
                    className={clsx('ml-0.5 text-[10px]', p.trend > 0 ? 'text-go-2' : 'text-hot')}
                    aria-label={p.trend > 0 ? 'subindo' : 'caindo'}
                  >
                    {p.trend > 0 ? '▲' : '▼'}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {tip.node}
    </div>
  );
}

// ------------------------------------------------------------------ atividade por dia

export function ActivityColumns({
  data,
}: {
  data: { day: string; sessions: number; minutes: number; children?: number }[];
}) {
  const tip = useTip();
  const max = Math.max(10, ...data.map((d) => d.minutes));
  const nice = Math.ceil(max / 10) * 10;
  const total = data.reduce((a, d) => a + d.minutes, 0);
  return (
    <div>
      <div
        className="relative flex h-36 items-end gap-[2px] border-b border-line"
        role="img"
        aria-label={`Minutos jogados por dia, total ${fmtMinutes(total)}`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
        <span className="pointer-events-none absolute -top-4 right-0 text-[10px] font-bold text-muted">
          {nice} min
        </span>
        {data.map((d) => (
          <div
            key={d.day}
            className="flex h-full flex-1 items-end"
            onPointerMove={(e) =>
              tip.show(
                e,
                <div>
                  <div className="font-extrabold">{fmtDay(d.day)}</div>
                  <div>{fmtMinutes(d.minutes)} jogando</div>
                  <div>{d.sessions} partidas</div>
                  {d.children !== undefined && <div>{d.children} crianças</div>}
                </div>,
              )
            }
            onPointerLeave={tip.hide}
          >
            <div
              className="w-full rounded-t-[4px]"
              style={{
                height: `${(d.minutes / nice) * 100}%`,
                minHeight: d.minutes > 0 ? 3 : 0,
                background: SERIES,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] font-bold text-muted">
        <span>{data[0] && fmtDay(data[0].day)}</span>
        <span>{data.at(-1) && fmtDay(data.at(-1)!.day)}</span>
      </div>
      <details className="mt-2 text-xs text-ink-2">
        <summary className="cursor-pointer font-bold text-muted">Ver tabela</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-muted">
              <th className="py-1">Dia</th>
              <th>Minutos</th>
              <th>Partidas</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.sessions > 0)
              .map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="py-1">{fmtDay(d.day)}</td>
                  <td>{d.minutes}</td>
                  <td>{d.sessions}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
      {tip.node}
    </div>
  );
}

// ------------------------------------------------------------------ mapa de calor

/** Linhas (turmas, faixas, crianças) × habilidades, com a nota escrita em cada célula. */
export function Heatmap({
  rows,
  skills,
  onRow,
}: {
  rows: { id: string; label: ReactNode; sub?: string; scores: Partial<Record<SkillId, number | null>> }[];
  skills: SkillId[];
  onRow?: (id: string) => void;
}) {
  const tip = useTip();
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-[3px] text-sm">
        <thead>
          <tr>
            <th />
            {skills.map((s) => (
              <th
                key={s}
                className="min-w-11 px-0.5 pb-1 text-center align-bottom text-[11px] font-extrabold text-ink-2"
                title={SKILL_INFO[s].name}
              >
                <div aria-hidden className="mb-1 flex justify-center">
                  <SkillIcon skill={s} size={24} />
                </div>
                <div className="leading-tight">{SKILL_INFO[s].short}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={clsx(onRow && 'cursor-pointer')} onClick={() => onRow?.(r.id)}>
              <th className="pr-2 text-left font-bold whitespace-nowrap text-ink">
                {r.label}
                {r.sub && <div className="text-[11px] font-semibold text-muted">{r.sub}</div>}
              </th>
              {skills.map((s) => {
                const v = r.scores[s];
                const c = v != null ? scoreColor(v) : null;
                return (
                  <td
                    key={s}
                    className="h-9 rounded-md text-center text-xs font-extrabold tabular-nums"
                    style={
                      c ? { background: c.bg, color: c.fg } : { background: '#1b2550', color: '#aab4dc' }
                    }
                    onPointerMove={(e) =>
                      tip.show(
                        e,
                        <div>
                          <div className="font-extrabold">
                            {typeof r.label === 'string' ? r.label : (r.sub ?? '')}
                          </div>
                          <div>
                            {SKILL_INFO[s].name}: {v ?? 'sem dados'}
                          </div>
                        </div>,
                      )
                    }
                    onPointerLeave={tip.hide}
                  >
                    {v ?? '·'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center gap-2 text-[11px] font-bold text-muted" aria-hidden>
        <span>0</span>
        <div className="flex h-2.5 w-40 overflow-hidden rounded">
          {RAMP.map((c) => (
            <span key={c} className="flex-1" style={{ background: c }} />
          ))}
        </div>
        <span>100</span>
        <span className="ml-2">· sem dados</span>
      </div>
      {tip.node}
    </div>
  );
}

// ------------------------------------------------------------------ selos de status

const STATUS = {
  good: { color: '#0ca30c', icon: '★', label: 'Ponto forte' },
  warning: { color: '#fab219', icon: '!', label: 'Acompanhar' },
  critical: { color: '#d03b3b', icon: '!!', label: 'Precisa de atenção' },
};

export function StatusBadge({ kind, children }: { kind: keyof typeof STATUS; children?: ReactNode }) {
  const s = STATUS[kind];
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-night-2 px-2 py-0.5 text-xs font-bold text-ink">
      <span
        className="inline-grid h-4 min-w-4 place-items-center rounded-full px-0.5 text-[9px] text-white"
        style={{ background: s.color }}
        aria-hidden
      >
        {s.icon}
      </span>
      {children ?? s.label}
    </span>
  );
}
