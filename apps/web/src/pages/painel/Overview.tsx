// Visão geral da escola (ou família): números do período, habilidades em média, mapa
// de calor turma × habilidade, faixas etárias, quem precisa de atenção, destaques,
// atividade por dia e jogos mais jogados.
import {
  AGE_BANDS,
  SKILL_INFO,
  SKILLS,
  type ChildDto,
  type OrgOverviewDto,
  type SkillId,
} from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useOrgId } from '../../components/AdultLayout';
import { ActivityColumns, Heatmap, SkillBars, StatTile, StatusBadge } from '../../components/charts';
import { ErrorBox, PageHeader, Section, Segmented, SkillChip, Spinner } from '../../components/ui';
import { get } from '../../lib/api';
import { fmtMinutes, gameName } from '../../lib/format';
import { useSession } from '../../lib/session';
import { MyChildren } from './MyChildren';
import { FamilyWeeks, NetworkView, SchoolLearning } from './SchoolLearning';
import { FirstVisitGuide } from '../../components/learning';
import { Clock, Gamepad2, House, School, TrendingUp, Users } from 'lucide-react';
import { GameBadge } from '../../components/icons';

export const PERIODS = [
  { value: 7, label: '7 dias' },
  { value: 30, label: '30 dias' },
  { value: 90, label: '90 dias' },
];

/** Habilidades com dados na escola (as outras ficam de fora do mapa). */
const skillsWithData = (rows: { scores: Partial<Record<SkillId, number>> }[]) =>
  SKILLS.filter((s) => rows.some((r) => r.scores[s] !== undefined));

export function Overview() {
  const me = useSession((s) => s.me)!;
  const orgId = useOrgId();
  if (!orgId) return me.guardianOf > 0 ? <MyChildren /> : <NoOrg />;
  if (me.memberships.find((m) => m.orgId === orgId)?.orgKind === 'network') {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          icon={<School size={28} />}
          title={me.memberships.find((m) => m.orgId === orgId)!.orgName}
          sub="Rede de escolas"
        />
        <NetworkView orgId={orgId} />
      </div>
    );
  }
  return <OrgOverview orgId={orgId} />;
}

function NoOrg() {
  return (
    <div className="card mx-auto max-w-lg text-center">
      <p className="font-display text-2xl font-extrabold">Nenhuma escola ou família ainda</p>
      <p className="mt-2 font-semibold text-muted">
        Vincule uma criança com o código que a escola entregou, em Minha conta.
      </p>
      <Link to="/painel/conta" className="btn-primary mt-4">
        Vincular criança
      </Link>
    </div>
  );
}

function OrgOverview({ orgId }: { orgId: string }) {
  const [days, setDays] = useState(30);
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['dash-org', orgId, days],
    queryFn: () => get<OrgOverviewDto>(`/dash/orgs/${orgId}?days=${days}`),
  });
  const kids = useQuery({
    queryKey: ['children', orgId],
    queryFn: () => get<ChildDto[]>(`/orgs/${orgId}/children`),
  });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const school = d.org.kind === 'school';
  const avgProfile = SKILLS.map((s) => ({ skill: s, score: d.averages[s] ?? null }));
  const heatSkills = skillsWithData(d.heatmap);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={school ? <School size={28} /> : <House size={28} />}
        title={d.org.name}
        sub={
          school
            ? 'Como as crianças estão indo, habilidade por habilidade'
            : 'Como as crianças da família estão indo'
        }
        actions={<Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />}
      />
      {d.kpis.children === 0 ? (
        <div className="card text-center">
          <p className="font-display text-2xl font-extrabold">Comece cadastrando as crianças</p>
          <p className="mt-1 font-semibold text-muted">
            Depois é só elas entrarem com o código da turma e jogar. Os números aparecem aqui.
          </p>
          {d.org.role === 'gestor' && (
            <Link to={`/painel/gerenciar?org=${orgId}`} className="btn-primary mt-4">
              Cadastrar crianças
            </Link>
          )}
        </div>
      ) : (
        <>
          <FirstVisitGuide />
          {school ? (
            <SchoolLearning orgId={orgId} manage={d.org.role === 'gestor'} />
          ) : (
            <FamilyWeeks orgId={orgId} />
          )}
          <h2 className="mt-2 font-display text-xl">Números do período</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              icon={<Users size={16} />}
              label="Crianças ativas"
              value={`${d.kpis.activeChildren}/${d.kpis.children}`}
              hint={`jogaram nos últimos ${days} dias`}
            />
            <StatTile
              icon={<Gamepad2 size={16} />}
              label="Partidas"
              value={d.kpis.sessions.toLocaleString('pt-BR')}
              hint={`em ${days} dias`}
            />
            <StatTile
              icon={<Clock size={16} />}
              label="Tempo de jogo"
              value={fmtMinutes(d.kpis.minutes)}
              hint="soma do período"
            />
            <StatTile
              icon={<TrendingUp size={16} />}
              label="Por criança ativa"
              value={fmtMinutes(d.kpis.avgMinutesPerChild)}
              hint={`média em ${days} dias`}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-5">
            <Section
              className="lg:col-span-3"
              title={school ? 'Habilidades da escola' : 'Habilidades'}
              aside={<span className="text-xs font-bold text-muted">média das crianças, 0 a 100</span>}
            >
              <SkillBars profile={avgProfile} seriesLabel="Média" />
              <p className="mt-3 text-xs font-semibold text-muted">
                A nota compara cada partida com o esperado para a idade (e, com dados suficientes, com outras
                crianças da mesma faixa etária). 50 é o meio; partidas recentes pesam mais.
              </p>
            </Section>
            <Section
              className="lg:col-span-2"
              title="Atividade"
              aside={<span className="text-xs font-bold text-muted">minutos por dia</span>}
            >
              <ActivityColumns data={d.activity} />
            </Section>
          </div>

          {school && (
            <Section
              title="Turmas × habilidades"
              aside={
                <span className="text-xs font-bold text-muted">toque numa turma para ver as crianças</span>
              }
            >
              <Heatmap
                skills={heatSkills}
                rows={d.heatmap.map((h) => ({
                  id: h.groupId,
                  label: h.groupName,
                  sub: `${h.children} crianças`,
                  scores: h.scores,
                }))}
                onRow={(id) => navigate(`/painel/turma/${id}?org=${orgId}`)}
              />
            </Section>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <Section
              title="Precisam de atenção"
              aside={<StatusBadge kind="critical">nota abaixo de 35</StatusBadge>}
            >
              {d.attention.length === 0 ? (
                <p className="font-semibold text-muted">Ninguém com habilidade muito abaixo no momento.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {d.attention.map((a) => (
                    <li key={a.childId}>
                      <Link
                        to={`/painel/crianca/${a.childId}?org=${orgId}`}
                        className="flex flex-wrap items-center gap-2 py-2 hover:bg-night-3"
                      >
                        <span className="font-extrabold">{a.name}</span>
                        <span className="text-xs font-semibold text-muted">
                          {a.age} anos{a.groupName ? ` · ${a.groupName}` : ''}
                        </span>
                        <span className="ml-auto flex flex-wrap gap-1">
                          {a.skills.slice(0, 3).map((s) => (
                            <SkillChip key={s.skill} skill={s.skill} score={s.score} />
                          ))}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            <Section title="Destaques" aside={<StatusBadge kind="good">nota 80 ou mais</StatusBadge>}>
              {d.highlights.length === 0 ? (
                <p className="font-semibold text-muted">Ainda sem destaques no período.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {d.highlights.map((a) => (
                    <li key={a.childId}>
                      <Link
                        to={`/painel/crianca/${a.childId}?org=${orgId}`}
                        className="flex flex-wrap items-center gap-2 py-2 hover:bg-night-3"
                      >
                        <span className="font-extrabold">{a.name}</span>
                        <span className="text-xs font-semibold text-muted">
                          {a.age} anos{a.groupName ? ` · ${a.groupName}` : ''}
                        </span>
                        <span className="ml-auto flex flex-wrap gap-1">
                          {a.skills.slice(0, 3).map((s) => (
                            <SkillChip key={s.skill} skill={s.skill} score={s.score} />
                          ))}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {school && (
              <Section title="Por faixa etária">
                <Heatmap
                  skills={skillsWithData(d.byAge)}
                  rows={d.byAge
                    .filter((b) => b.children > 0)
                    .map((b) => ({
                      id: b.band,
                      label: AGE_BANDS.find((x) => x.id === b.band)!.label,
                      sub: `${b.children} crianças`,
                      scores: b.scores,
                    }))}
                />
              </Section>
            )}
            <Section title="Jogos mais jogados" className={school ? '' : 'lg:col-span-2'}>
              <ul className="flex flex-col gap-2">
                {d.topGames.slice(0, 8).map((g) => {
                  const max = d.topGames[0]!.sessions;
                  return (
                    <li key={g.gameId} className="grid grid-cols-[10rem_1fr_auto] items-center gap-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2 font-bold">
                        <GameBadge gameId={g.gameId} size={26} />
                        <span className="truncate">{gameName(g.gameId)}</span>
                      </span>
                      <div className="h-3 rounded-md bg-night-3">
                        <div
                          className="h-full rounded-r-[4px] bg-series"
                          style={{ width: `${(g.sessions / max) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold whitespace-nowrap text-ink-2 tabular-nums">
                        {g.sessions} partidas · {g.children} crianças
                      </span>
                    </li>
                  );
                })}
                {d.topGames.length === 0 && (
                  <li className="font-semibold text-muted">Sem partidas no período.</li>
                )}
              </ul>
            </Section>
          </div>

          {!school && kids.data && (
            <Section title="Crianças">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {kids.data.map((c) => (
                  <Link
                    key={c.id}
                    to={`/painel/crianca/${c.id}?org=${orgId}`}
                    className="flex items-center gap-3 rounded-2xl border-2 border-line p-3 hover:bg-night-3"
                  >
                    <span className="grid size-12 place-items-center rounded-full border border-line bg-night-3 text-3xl">
                      {c.avatar}
                    </span>
                    <span>
                      <span className="block font-display text-lg font-extrabold">{c.name}</span>
                      <span className="text-xs font-semibold text-muted">
                        {c.age} anos · {c.sessions} partidas
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </Section>
          )}
          <p className="text-xs font-semibold text-muted">
            {SKILLS.filter((s) => d.averages[s] === undefined)
              .map((s) => SKILL_INFO[s].short)
              .join(', ') || 'Todas as habilidades têm dados.'}
            {SKILLS.some((s) => d.averages[s] === undefined) &&
              ': ainda sem partidas suficientes (ou sem jogos para a idade das crianças).'}
          </p>
        </>
      )}
    </div>
  );
}
