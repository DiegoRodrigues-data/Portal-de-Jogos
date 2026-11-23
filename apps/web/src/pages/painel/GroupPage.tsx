// Turma: mapa por conteúdo (ClassMap), média por habilidade e a matriz criança × habilidade.
import { SKILL_INFO, SKILLS, type GroupReportDto } from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Heatmap, SkillBars } from '../../components/charts';
import { ErrorBox, PageHeader, Section, Segmented, SkillChip, Spinner } from '../../components/ui';
import { get } from '../../lib/api';
import { fmtMinutes } from '../../lib/format';
import { ClassMap } from './ClassMap';
import { PERIODS } from './Overview';
import { TriangleAlert, Users } from 'lucide-react';

export function GroupPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const org = params.get('org');
  const [days, setDays] = useState(30);
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['dash-group', id, days],
    queryFn: () => get<GroupReportDto>(`/dash/groups/${id}?days=${days}`),
  });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const skills = SKILLS.filter((s) => d.averages[s] !== undefined);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={<Users size={28} />}
        title={d.group.name}
        sub={`${d.group.children} crianças · código para entrar: ${d.group.code}`}
        actions={<Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />}
      />
      <ClassMap groupId={id} org={org} />
      <h2 className="mt-2 font-display text-xl">Habilidades de jogo</h2>
      <div className="grid gap-5 lg:grid-cols-5">
        <Section className="lg:col-span-2" title="Média da turma">
          <SkillBars
            profile={SKILLS.map((s) => ({ skill: s, score: d.averages[s] ?? null }))}
            seriesLabel="Média"
          />
        </Section>
        <Section className="lg:col-span-3" title="Resumo por criança">
          <ul className="divide-y divide-line">
            {d.children.map((c) => (
              <li key={c.child.id}>
                <button
                  onClick={() => navigate(`/painel/crianca/${c.child.id}${org ? `?org=${org}` : ''}`)}
                  className="flex w-full flex-wrap items-center gap-2 py-2 text-left hover:bg-night-3"
                >
                  <span className="text-2xl">{c.child.avatar}</span>
                  <span className="font-extrabold">{c.child.name}</span>
                  <span className="text-xs font-semibold text-muted">
                    {c.child.age} anos · {fmtMinutes(c.minutes)} em {days} dias
                  </span>
                  <span className="ml-auto flex flex-wrap gap-1">
                    {c.strengths.slice(0, 2).map((s) => (
                      <SkillChip key={s} skill={s} />
                    ))}
                    {c.needs.slice(0, 1).map((s) => (
                      <span key={s} className="chip !border-[#fab219]/60 !bg-[#fab219]/15">
                        <TriangleAlert size={12} className="text-[#fab219]" /> {SKILL_INFO[s].short}
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            ))}
            {d.children.length === 0 && (
              <li className="py-2 font-semibold text-muted">Turma sem crianças.</li>
            )}
          </ul>
        </Section>
      </div>
      <Section
        title="Crianças × habilidades"
        aside={<span className="text-xs font-bold text-muted">toque numa criança para o relatório</span>}
      >
        <Heatmap
          skills={skills}
          rows={d.children.map((c) => ({
            id: c.child.id,
            label: `${c.child.avatar} ${c.child.name}`,
            sub: `${c.child.age} anos`,
            scores: Object.fromEntries(c.profile.map((p) => [p.skill, p.sessions >= 2 ? p.score : null])),
          }))}
          onRow={(cid) => navigate(`/painel/crianca/${cid}${org ? `?org=${org}` : ''}`)}
        />
      </Section>
    </div>
  );
}
