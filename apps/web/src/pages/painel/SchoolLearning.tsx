// Visão do gestor em uma tela: frase-resumo, adesão por turma (com aviso de turma parada),
// evolução por bimestre (cada turma comparada com ela mesma), cobertura dos objetivos
// da BNCC por área, planilha e relatório para imprimir. Também a visão da família
// (resumo da semana de cada criança) e a da rede de escolas.
import { bimesterLabel, SKILL_INFO, type ChildDto, type OrgLearningDto, type WeekDto } from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Download, FileText } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { SkillIcon } from '../../components/icons';
import { Help, PrintButton, SentenceCard, WeekCard } from '../../components/learning';
import { ErrorBox, Section, Spinner } from '../../components/ui';
import { download, get } from '../../lib/api';
import { fmtDate } from '../../lib/format';

export function SchoolLearning({ orgId, manage }: { orgId: string; manage: boolean }) {
  const q = useQuery({
    queryKey: ['org-learning', orgId],
    queryFn: () => get<OrgLearningDto>(`/dash/orgs/${orgId}/learning`),
  });
  const navigate = useNavigate();
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const groupsName = new Map(d.adoption.map((a) => [a.groupId, a.name]));
  const bims = [...new Set(d.bimesters.map((b) => b.bimester))].slice(-4);
  return (
    <>
      <SentenceCard text={d.sentence}>
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          {manage && (
            <button
              className="btn-ghost"
              onClick={() => void download(`/dash/orgs/${orgId}/export.csv`, 'guaragames-escola.csv')}
            >
              <Download size={16} /> Planilha (CSV)
            </button>
          )}
          <Link className="btn-ghost" to={`/painel/relatorio?org=${orgId}`}>
            <FileText size={16} /> Relatório do bimestre
          </Link>
        </div>
      </SentenceCard>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section
          title="Adesão por turma"
          aside={
            <Help text="Crianças que jogaram nos últimos 14 dias. Turma sem jogar há 2 semanas aparece com aviso." />
          }
        >
          <ul className="flex flex-col gap-2">
            {d.adoption.map((a) => (
              <li key={a.groupId}>
                <button
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-night-3"
                  onClick={() => navigate(`/painel/turma/${a.groupId}?org=${orgId}`)}
                >
                  <span className="w-28 truncate font-extrabold">{a.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-night-3">
                    <span
                      className="block h-full bg-[#3987e5]"
                      style={{ width: `${a.children ? (a.active14 / a.children) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="w-20 text-right text-sm font-bold tabular-nums">
                    {a.active14}/{a.children}
                  </span>
                  {a.idle && (
                    <span
                      className="flex items-center gap-1 text-xs font-bold text-[#fab219]"
                      title={a.lastAt ? `Última partida em ${fmtDate(a.lastAt)}` : 'Nunca jogou'}
                    >
                      <AlertTriangle size={14} /> parada
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Section>
        <Section
          title="Objetivos da BNCC trabalhados"
          aside={
            <Help text="Dos objetivos de aprendizagem do portal para as idades da escola, quantos as crianças já praticaram (azul) e quantos alguma criança já sabe (claro)." />
          }
        >
          <ul className="flex flex-col gap-2">
            {d.coverage.map((c) => (
              <li key={c.skill} className="flex items-center gap-3">
                <SkillIcon skill={c.skill} size={22} />
                <span className="w-28 truncate text-sm font-bold">{SKILL_INFO[c.skill].short}</span>
                <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-night-3">
                  <span
                    className="absolute inset-y-0 left-0 bg-[#184f95]"
                    style={{ width: `${(c.worked / c.total) * 100}%` }}
                  />
                  <span
                    className="absolute inset-y-0 left-0 bg-[#9ec5f4]"
                    style={{ width: `${(c.mastered / c.total) * 100}%` }}
                  />
                </span>
                <span className="w-16 text-right text-xs font-bold text-ink-2 tabular-nums">
                  {c.worked}/{c.total}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      {bims.length > 0 && (
        <Section
          title="Evolução por bimestre"
          aside={
            <Help text="Cada turma comparada com ela mesma: partidas, minutos e conteúdos que viraram 'já sabe' em cada bimestre." />
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="pb-1">Turma</th>
                  {bims.map((b) => (
                    <th key={b} className="px-2">
                      {bimesterLabel(b)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.adoption.map((a) => (
                  <tr key={a.groupId} className="border-t border-line">
                    <td className="py-1.5 font-bold">{groupsName.get(a.groupId)}</td>
                    {bims.map((b) => {
                      const x = d.bimesters.find((y) => y.bimester === b && y.groupId === a.groupId);
                      return (
                        <td key={b} className="px-2 tabular-nums">
                          {x ? (
                            <>
                              <b>{x.mastered}</b>{' '}
                              <span className="text-xs text-muted">
                                já sabe · {x.sessions} partidas · {Math.round(x.minutes)} min
                              </span>
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </>
  );
}

/** Família: o resumo da semana de cada criança. */
export function FamilyWeeks({ orgId }: { orgId?: string }) {
  const kids = useQuery({
    queryKey: orgId ? ['children', orgId] : ['me-children'],
    queryFn: () => get<ChildDto[]>(orgId ? `/orgs/${orgId}/children` : '/me/children'),
  });
  if (kids.isLoading) return <Spinner />;
  if (kids.error) return <ErrorBox error={kids.error} />;
  return (
    <>
      {(kids.data ?? []).map((c) => (
        <ChildWeek key={c.id} child={c} />
      ))}
    </>
  );
}

function ChildWeek({ child }: { child: ChildDto }) {
  const q = useQuery({
    queryKey: ['child-week', child.id],
    queryFn: () => get<WeekDto>(`/dash/children/${child.id}/week`),
  });
  return (
    <Section
      title={
        <span className="flex items-center gap-2">
          <span className="text-2xl">{child.avatar}</span> {child.name}: a semana
        </span>
      }
      aside={
        <Link className="text-sm font-bold text-gold" to={`/painel/crianca/${child.id}`}>
          ver tudo →
        </Link>
      }
    >
      {q.error ? <ErrorBox error={q.error} /> : q.data ? <WeekCard week={q.data} /> : <Spinner />}
    </Section>
  );
}

type NetworkDto = {
  schools: {
    orgId: string;
    name: string;
    children: number;
    activeWeek: number;
    sessionsWeek: number;
    mastered: number;
    idleGroups: number;
    objectivesWorked: number;
  }[];
};

/** Rede de escolas: os mesmos números do gestor, escola por escola. */
export function NetworkView({ orgId }: { orgId: string }) {
  const q = useQuery({
    queryKey: ['network', orgId],
    queryFn: () => get<NetworkDto>(`/dash/networks/${orgId}`),
  });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  return (
    <Section title="Escolas da rede">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="pb-1">Escola</th>
              <th>Crianças</th>
              <th>Brincaram na semana</th>
              <th>Partidas na semana</th>
              <th>"Já sabe"</th>
              <th>Objetivos trabalhados</th>
              <th>Turmas paradas</th>
            </tr>
          </thead>
          <tbody>
            {q.data!.schools.map((s) => (
              <tr key={s.orgId} className="border-t border-line">
                <td className="py-1.5 font-bold">{s.name}</td>
                <td className="tabular-nums">{s.children}</td>
                <td className="tabular-nums">{s.activeWeek}</td>
                <td className="tabular-nums">{s.sessionsWeek}</td>
                <td className="tabular-nums">{s.mastered}</td>
                <td className="tabular-nums">{s.objectivesWorked}</td>
                <td className="tabular-nums">{s.idleGroups || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {q.data!.schools.length === 0 && (
        <p className="font-semibold text-muted">
          Nenhuma escola ligada a esta rede ainda (a administração da plataforma liga).
        </p>
      )}
      <div className="mt-3">
        <PrintButton />
      </div>
    </Section>
  );
}
