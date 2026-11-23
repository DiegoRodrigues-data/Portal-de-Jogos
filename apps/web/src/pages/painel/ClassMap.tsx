// Painel do professor: mapa da turma por objetivo (os 4 degraus), grupos de reforço
// sugeridos, enganos mais comuns com a dica de como retomar, itens difíceis e tarefas.
import { GAME_BY_ID, OBJECTIVE_BY_ID, OBJECTIVES, SKILL_INFO, type GroupMapDto } from '@portal/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Trash2, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { SkillIcon } from '../../components/icons';
import {
  ErrorList,
  gamesFor,
  Help,
  MasteryBadge,
  MasteryLegend,
  objectiveTitle,
  SentenceCard,
} from '../../components/learning';
import { ErrorBox, Section, Spinner } from '../../components/ui';
import { del, get, post } from '../../lib/api';
import { fmtDate } from '../../lib/format';

export function ClassMap({ groupId, org }: { groupId: string; org: string | null }) {
  const q = useQuery({
    queryKey: ['group-map', groupId],
    queryFn: () => get<GroupMapDto>(`/dash/groups/${groupId}/map`),
  });
  const navigate = useNavigate();
  const [focus, setFocus] = useState<string | null>(null);
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const name = new Map(d.children.map((c) => [c.id, c]));
  const open = (id: string) => navigate(`/painel/crianca/${id}${org ? `?org=${org}` : ''}`);
  const needHelp = focus
    ? d.children.filter((c) => ['aprendendo', 'quase'].includes(c.levels[focus] ?? ''))
    : [];
  return (
    <>
      <SentenceCard text={d.sentence} />
      <Section title="Mapa da turma" aside={<MasteryLegend />}>
        {d.objectives.length === 0 ? (
          <p className="font-semibold text-muted">
            O mapa aparece quando a turma joga os jogos de conteúdo (matemática, leitura, idiomas…).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-night-2 pr-3 pb-2 text-left text-xs text-muted">
                    Conteúdo (toque para ver quem precisa de ajuda)
                  </th>
                  {d.children.map((c) => (
                    <th key={c.id} className="px-0.5 pb-2">
                      <button
                        onClick={() => open(c.id)}
                        title={c.name}
                        className="flex w-8 flex-col items-center text-lg"
                      >
                        {c.avatar}
                        <span className="w-8 truncate text-[9px] font-bold text-muted">{c.name}</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.objectives.map((o) => (
                  <tr key={o} className={focus === o ? 'bg-gold/10' : ''}>
                    <td className="sticky left-0 z-10 max-w-72 bg-night-2 py-1 pr-3">
                      <button
                        className="flex items-center gap-2 text-left font-bold hover:text-gold"
                        onClick={() => setFocus(focus === o ? null : o)}
                      >
                        {OBJECTIVE_BY_ID[o] && <SkillIcon skill={OBJECTIVE_BY_ID[o]!.skill} size={18} />}
                        <span className="line-clamp-2">{objectiveTitle(o)}</span>
                      </button>
                    </td>
                    {d.children.map((c) => (
                      <td key={c.id} className="px-0.5 py-1 text-center">
                        <MasteryBadge level={c.levels[o] ?? 'nao-iniciado'} compact />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {focus && (
          <div className="mt-3 rounded-2xl border border-gold/40 p-3 text-sm">
            <div className="font-extrabold">{objectiveTitle(focus)}</div>
            <div className="mt-1 font-semibold text-ink-2">
              {needHelp.length
                ? `Precisam de ajuda: ${needHelp.map((c) => c.name).join(', ')}.`
                : 'Ninguém em "aprendendo" ou "quase" neste conteúdo.'}
            </div>
            {OBJECTIVE_BY_ID[focus] && (
              <div className="mt-1 font-semibold text-muted">
                Como retomar em sala: {OBJECTIVE_BY_ID[focus]!.classTip}
              </div>
            )}
          </div>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section
          title="Grupos de reforço sugeridos"
          aside={
            <Help text="Crianças no mesmo degrau do mesmo conteúdo: dá para trabalhar juntas, com a dica de como retomar." />
          }
        >
          {d.groups.length === 0 ? (
            <p className="font-semibold text-muted">
              Sem grupos por enquanto (precisa de 2 ou mais crianças no mesmo ponto).
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {d.groups.map((g) => (
                <li key={g.objective + g.level} className="rounded-2xl border border-line p-3">
                  <div className="flex items-center gap-2 font-extrabold">
                    <UsersRound size={16} className="text-gold" /> {objectiveTitle(g.objective)}{' '}
                    <MasteryBadge level={g.level} compact />
                  </div>
                  <div className="mt-1 text-sm font-semibold text-ink-2">
                    {g.childIds.map((id) => `${name.get(id)?.avatar} ${name.get(id)?.name}`).join(' · ')}
                  </div>
                  {OBJECTIVE_BY_ID[g.objective] && (
                    <div className="mt-1 text-xs font-semibold text-muted">
                      {OBJECTIVE_BY_ID[g.objective]!.classTip}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Enganos mais comuns na turma">
          <ErrorList list={d.topErrors} showChildren />
          {d.hardItems.length > 0 && (
            <>
              <div className="mt-4 mb-1 text-xs font-extrabold text-muted uppercase">
                Itens com mais erros
              </div>
              <ul className="text-sm">
                {d.hardItems.slice(0, 6).map((h) => (
                  <li key={h.item} className="flex justify-between gap-2 border-t border-line py-1">
                    <span className="font-semibold">
                      <code className="text-ink">{h.item}</code>{' '}
                      <span className="text-muted">({objectiveTitle(h.objective)})</span>
                    </span>
                    <span className="font-bold tabular-nums">{Math.round(h.wrongRate * 100)}% erra</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      </div>
      <Assignments groupId={groupId} data={d} />
    </>
  );
}

/** Tarefas: escolher um conteúdo (ou jogos) para a turma, com prazo, e ver quem fez. */
function Assignments({ groupId, data }: { groupId: string; data: GroupMapDto }) {
  const qc = useQueryClient();
  const [objective, setObjective] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const total = data.children.length;
  const create = async () => {
    if (!objective) return;
    setBusy(true);
    try {
      await post(`/groups/${groupId}/assignments`, {
        title: objectiveTitle(objective),
        objectives: [objective],
        dueAt: due ? new Date(`${due}T23:59:00`).toISOString() : null,
      });
      setObjective('');
      setDue('');
      void qc.invalidateQueries({ queryKey: ['group-map', groupId] });
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    await del(`/assignments/${id}`);
    void qc.invalidateQueries({ queryKey: ['group-map', groupId] });
  };
  const options = OBJECTIVES.filter((o) => gamesFor(o.id).length > 0).sort(
    (a, b) => a.skill.localeCompare(b.skill) || a.ages[0] - b.ages[0],
  );
  return (
    <Section
      title="Tarefas da turma"
      aside={
        <Help text="A tarefa aparece na missão do dia de cada criança da turma, com os jogos daquele conteúdo." />
      }
    >
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-60 flex-1 flex-col gap-1">
          <span className="label">Conteúdo</span>
          <select className="input" value={objective} onChange={(e) => setObjective(e.target.value)}>
            <option value="">Escolha…</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {SKILL_INFO[o.skill].short} · {o.title} ({o.ages[0]}–{o.ages[1]} anos)
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">Prazo (opcional)</span>
          <input type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <button className="btn-primary" disabled={!objective || busy} onClick={() => void create()}>
          <ClipboardList size={16} /> Criar tarefa
        </button>
      </div>
      {objective && (
        <p className="mt-2 text-xs font-semibold text-muted">
          Jogos:{' '}
          {gamesFor(objective)
            .map((g) => GAME_BY_ID[g]?.name)
            .join(', ')}
        </p>
      )}
      <ul className="mt-4 flex flex-col gap-2">
        {data.assignments.map((a) => {
          const did = a.done.filter((x) => x.sessions > 0).length;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3">
              <span className="font-extrabold">{a.title}</span>
              <span className="text-xs font-semibold text-muted">
                criada em {fmtDate(a.createdAt)}
                {a.dueAt ? ` · prazo ${fmtDate(a.dueAt)}` : ''}
              </span>
              <span className="ml-auto flex items-center gap-2 text-sm font-bold">
                <span className="h-2 w-28 overflow-hidden rounded-full bg-night-3">
                  <span
                    className="block h-full bg-[#3987e5]"
                    style={{ width: `${total ? (did / total) * 100 : 0}%` }}
                  />
                </span>
                {did} de {total} fizeram
              </span>
              <button
                className="text-muted hover:text-hot"
                aria-label="Apagar tarefa"
                onClick={() => void remove(a.id)}
              >
                <Trash2 size={16} />
              </button>
            </li>
          );
        })}
        {data.assignments.length === 0 && (
          <li className="text-sm font-semibold text-muted">Nenhuma tarefa ainda.</li>
        )}
      </ul>
    </Section>
  );
}
