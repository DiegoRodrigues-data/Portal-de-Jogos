// Relatório de uma criança: pontos fortes, o que melhorar (com dicas), habilidades
// comparadas com os colegas da mesma idade, jogos recomendados, atividade e partidas.
import { GAME_BY_ID, SKILL_INFO, type ChildReportDto, type KidLoginResponse } from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ActivityColumns, SkillBars, StatTile, StatusBadge } from '../../components/charts';
import { ErrorBox, PageHeader, Section, Segmented, Spinner } from '../../components/ui';
import { api, get, post } from '../../lib/api';
import { fmtDate, fmtDateTime, fmtMinutes, fmtValue, gameName } from '../../lib/format';
import { useKid } from '../../lib/kid';
import { PERIODS } from './Overview';
import { CalendarDays, Clock, Download, Gamepad2, Lightbulb, Shapes } from 'lucide-react';
import { GameBadge, SkillIcon } from '../../components/icons';

const RESULT = { win: 'completou', over: 'terminou', quit: 'saiu antes' };

export function ChildPage() {
  const { id = '' } = useParams();
  const [days, setDays] = useState(30);
  const navigate = useNavigate();
  const signIn = useKid((s) => s.signIn);
  const q = useQuery({ queryKey: ['dash-child', id, days], queryFn: () => get<ChildReportDto>(`/dash/children/${id}?days=${days}`) });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const c = d.child;
  const byScore = Object.fromEntries(d.profile.map((p) => [p.skill, p]));

  const playHere = async (gameId?: string) => {
    if (!confirm(`Abrir os jogos neste aparelho como ${c.name}? As partidas vão para o relatório dela(e).`)) return;
    signIn(await post<KidLoginResponse>(`/children/${c.id}/play-here`));
    navigate(gameId ? `/jogar/${gameId}` : '/jogos');
  };
  const exportData = async () => {
    const data = await api<unknown>(`/children/${c.id}/export`);
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `guaragames-${c.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={c.avatar}
        title={c.name}
        sub={`${c.age} anos${c.groupName ? ` · ${c.groupName}` : ''}${c.lastPlayedAt ? ` · jogou por último em ${fmtDate(c.lastPlayedAt)}` : ' · ainda não jogou'}`}
        actions={
          <>
            <Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />
            <button className="btn-primary" onClick={() => void playHere()}>
              <Gamepad2 size={18} /> Jogar neste aparelho
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={<Gamepad2 size={16} />} label="Partidas" value={d.totals.sessions} hint={`em ${days} dias`} />
        <StatTile icon={<Clock size={16} />} label="Tempo de jogo" value={fmtMinutes(d.totals.minutes)} hint={`em ${days} dias`} />
        <StatTile icon={<CalendarDays size={16} />} label="Dias com jogo" value={d.totals.days} hint={`de ${days}`} />
        <StatTile icon={<Shapes size={16} />} label="Jogos diferentes" value={d.games.length} hint="nos últimos 4 meses" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Pontos fortes" aside={<StatusBadge kind="good" />}>
          {d.strengths.length === 0 ? (
            <p className="font-semibold text-muted">Ainda não dá para dizer: precisa de mais partidas (pelo menos 3 por habilidade).</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {d.strengths.map((s) => (
                <li key={s} className="flex gap-3">
                  <SkillIcon skill={s} size={40} />
                  <div>
                    <div className="font-extrabold">
                      {SKILL_INFO[s].name} <span className="tabular-nums text-ink-2">· {byScore[s]?.score}</span>
                    </div>
                    <div className="text-sm font-semibold text-muted">{SKILL_INFO[s].about}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="O que melhorar" aside={<StatusBadge kind="warning">com dicas</StatusBadge>}>
          {d.needs.length === 0 ? (
            <p className="font-semibold text-muted">Nenhuma habilidade abaixo de 50 com dados suficientes.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {d.needs.map((s) => (
                <li key={s} className="flex gap-3">
                  <SkillIcon skill={s} size={40} />
                  <div>
                    <div className="font-extrabold">
                      {SKILL_INFO[s].name} <span className="tabular-nums text-ink-2">· {byScore[s]?.score}</span>
                    </div>
                    <div className="flex gap-1.5 text-sm font-medium text-ink-2">
                      <Lightbulb size={16} className="mt-0.5 shrink-0 text-gold" /> {SKILL_INFO[s].tip}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {d.unexplored.length > 0 && (
            <p className="mt-3 text-xs font-semibold text-muted">
              Ainda pouco praticadas: {d.unexplored.map((s) => SKILL_INFO[s].short).join(', ')}.
            </p>
          )}
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Section className="lg:col-span-3" title="Habilidades" aside={<span className="text-xs font-bold text-muted">0 a 100 · barra clara = poucos dados</span>}>
          <SkillBars profile={d.profile} reference={d.peers} referenceLabel="Colegas da mesma idade" seriesLabel={c.name} />
        </Section>
        <Section className="lg:col-span-2" title="Jogos recomendados">
          {d.recommendations.length === 0 ? (
            <p className="font-semibold text-muted">Continue variando os jogos!</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {d.recommendations.map((r) => (
                <li key={r.skill}>
                  <div className="mb-1.5 text-sm font-extrabold text-ink-2">
                    <span className="inline-flex items-center gap-1.5">
                      Para <SkillIcon skill={r.skill} size={18} /> {SKILL_INFO[r.skill].short.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.games.map((g) => (
                      <button key={g} onClick={() => void playHere(g)} className="flex items-center gap-2 rounded-2xl border-2 border-line px-3 py-2 text-sm font-bold hover:bg-night-3" title={GAME_BY_ID[g]?.pitch}>
                        <GameBadge gameId={g} size={28} />
                        {gameName(g)}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Atividade" aside={<span className="text-xs font-bold text-muted">minutos por dia</span>}>
          <ActivityColumns data={d.activity} />
        </Section>
        <Section title="Jogos que mais joga">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="pb-1">Jogo</th>
                <th>Partidas</th>
                <th>Melhor</th>
                <th>Desempenho</th>
              </tr>
            </thead>
            <tbody>
              {d.games.slice(0, 8).map((g) => (
                <tr key={g.gameId} className="border-t border-line">
                  <td className="py-1.5 font-bold">
                    <span className="inline-flex items-center gap-2">
                      <GameBadge gameId={g.gameId} size={24} /> {gameName(g.gameId)}
                    </span>
                  </td>
                  <td className="tabular-nums">{g.sessions}</td>
                  <td className="tabular-nums">{fmtValue(g.gameId, g.best)}</td>
                  <td className="tabular-nums">{g.avgPerformance ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.games.length === 0 && <p className="font-semibold text-muted">Ainda sem partidas.</p>}
        </Section>
      </div>

      <Section title="Últimas partidas">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="pb-1">Quando</th>
                <th>Jogo</th>
                <th>Resultado</th>
                <th>Nível</th>
                <th>Tempo</th>
                <th>Desempenho</th>
              </tr>
            </thead>
            <tbody>
              {d.recent.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="py-1.5 whitespace-nowrap">{fmtDateTime(s.startedAt)}</td>
                  <td className="font-bold whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <GameBadge gameId={s.gameId} size={22} /> {gameName(s.gameId)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {fmtValue(s.gameId, s.value)} <span className="text-xs text-muted">({RESULT[s.result]})</span>
                  </td>
                  <td className="tabular-nums">{s.level}</td>
                  <td className="tabular-nums">{fmtMinutes(Math.max(1, Math.round(s.durationMs / 60000)))}</td>
                  <td className="tabular-nums">{s.performance === null ? '—' : Math.round(s.performance * 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-muted">
        <button className="btn-ghost !py-1.5 text-xs" onClick={() => void exportData()}>
          <Download size={14} /> Baixar dados (JSON)
        </button>
        {c.guardianCode && (
          <span>
            Código do responsável: <b className="font-mono text-ink">{c.guardianCode}</b> (entregue à família para acompanhar no painel)
          </span>
        )}
      </div>
    </div>
  );
}
