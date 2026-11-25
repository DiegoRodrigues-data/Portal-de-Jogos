// Relatório de uma criança: pontos fortes, o que melhorar (com dicas), habilidades
// comparadas com os colegas da mesma idade, jogos recomendados, atividade e partidas.
import {
  GAME_BY_ID,
  SKILL_INFO,
  type ChildLearningDto,
  type ChildReportDto,
  type KidLoginResponse,
  type MasteryDto,
  type WeekDto,
} from '@portal/shared';
import clsx from 'clsx';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ActivityColumns, SkillBars, StatTile, StatusBadge } from '../../components/charts';
import { ErrorBox, PageHeader, Section, Segmented, Spinner } from '../../components/ui';
import { api, del, get, post, put } from '../../lib/api';
import { useSession } from '../../lib/session';
import {
  ConquestTimeline,
  ErrorList,
  Evolution,
  FirstVisitGuide,
  Help,
  MasteryBySkill,
  MasteryLegend,
  PracticeCard,
  PrintButton,
  SentenceCard,
  WeekCard,
} from '../../components/learning';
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
  const q = useQuery({
    queryKey: ['dash-child', id, days],
    queryFn: () => get<ChildReportDto>(`/dash/children/${id}?days=${days}`),
  });
  const learning = useQuery({
    queryKey: ['child-learning', id],
    queryFn: () => get<ChildLearningDto>(`/dash/children/${id}/learning`),
  });
  const week = useQuery({
    queryKey: ['child-week', id],
    queryFn: () => get<WeekDto>(`/dash/children/${id}/week`),
  });
  const me = useSession((s) => s.me);
  const qc = useQueryClient();
  const [showAll, setShowAll] = useState(false);
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const c = d.child;
  const byScore = Object.fromEntries(d.profile.map((p) => [p.skill, p]));
  const role = me?.roles.includes('admin')
    ? 'gestor'
    : me?.memberships.find((m) => m.orgId === c.orgId)?.role;
  const staff = role === 'gestor' || role === 'educador';
  const feedback = async (objective: string, verdict: MasteryDto['feedback']) => {
    await put(`/dash/children/${c.id}/mastery/${objective}`, { verdict });
    void qc.invalidateQueries({ queryKey: ['child-learning', id] });
  };

  const playHere = async (gameId?: string) => {
    if (!confirm(`Abrir os jogos neste aparelho como ${c.name}? As partidas vão para o relatório dela(e).`))
      return;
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
            <PrintButton label="Ficha para imprimir" />
            <button className="btn-primary print:hidden" onClick={() => void playHere()}>
              <Gamepad2 size={18} /> Jogar neste aparelho
            </button>
          </>
        }
      />

      <FirstVisitGuide />
      {learning.data && (
        <SentenceCard text={learning.data.sentence}>
          {learning.data.next && (
            <div className="mt-3">
              <PracticeCard objective={learning.data.next} onPlay={(g) => void playHere(g)} />
            </div>
          )}
          <Evolution evolution={learning.data.evolution} />
        </SentenceCard>
      )}

      {week.data && (
        <Section
          title="Resumo da semana"
          aside={
            <Help text="Os últimos 7 dias: dias em que brincou, o que subiu de degrau e uma coisa para praticar em casa." />
          }
        >
          <WeekCard week={{ ...week.data, practice: null }} onPlay={(g) => void playHere(g)} />
        </Section>
      )}

      {learning.data && (
        <Section title="O que já sabe e o que vem a seguir" aside={<MasteryLegend />}>
          <MasteryBySkill age={c.age} data={learning.data} staff={staff} onFeedback={feedback} />
          {staff && (
            <p className="mt-2 text-xs font-semibold text-muted">
              "Combina / sabe menos / sabe mais": diga se o degrau bate com o que você vê em sala — isso ajuda
              a acertar o cálculo.
            </p>
          )}
        </Section>
      )}

      {learning.data && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Conquistas">
            <ConquestTimeline list={learning.data.timeline} />
          </Section>
          <Section
            title="Enganos que se repetem"
            aside={
              <Help text="Respostas erradas que revelam um engano específico (ex.: contar um objeto duas vezes), com uma dica de como ajudar." />
            }
          >
            <ErrorList list={learning.data.errors} />
            {learning.data.reflections.easy + learning.data.reflections.ok + learning.data.reflections.hard >
              0 && (
              <p className="mt-3 text-xs font-semibold text-muted">
                No fim das partidas, {c.name} disse que foi fácil {learning.data.reflections.easy}×, mais ou
                menos {learning.data.reflections.ok}× e difícil {learning.data.reflections.hard}×.
              </p>
            )}
          </Section>
        </div>
      )}

      {staff && <Notes childId={c.id} />}
      {(role === 'gestor' || !staff) && (
        <DailyLimit childId={c.id} value={week.data?.dailyLimitMin ?? null} />
      )}

      <button
        className="btn-ghost self-start print:hidden"
        onClick={() => setShowAll((v) => !v)}
        aria-expanded={showAll}
      >
        {showAll ? 'Esconder os dados completos' : 'Ver todos os dados (habilidades, jogos e partidas)'}
      </button>
      {showAll && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              icon={<Gamepad2 size={16} />}
              label="Partidas"
              value={d.totals.sessions}
              hint={`em ${days} dias`}
            />
            <StatTile
              icon={<Clock size={16} />}
              label="Tempo de jogo"
              value={fmtMinutes(d.totals.minutes)}
              hint={`em ${days} dias`}
            />
            <StatTile
              icon={<CalendarDays size={16} />}
              label="Dias com jogo"
              value={d.totals.days}
              hint={`de ${days}`}
            />
            <StatTile
              icon={<Shapes size={16} />}
              label="Jogos diferentes"
              value={d.games.length}
              hint="nos últimos 4 meses"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Section title="Pontos fortes" aside={<StatusBadge kind="good" />}>
              {d.strengths.length === 0 ? (
                <p className="font-semibold text-muted">
                  Ainda não dá para dizer: precisa de mais partidas (pelo menos 3 por habilidade).
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {d.strengths.map((s) => (
                    <li key={s} className="flex gap-3">
                      <SkillIcon skill={s} size={40} />
                      <div>
                        <div className="font-extrabold">
                          {SKILL_INFO[s].name}{' '}
                          <span className="tabular-nums text-ink-2">· {byScore[s]?.score}</span>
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
                <p className="font-semibold text-muted">
                  Nenhuma habilidade abaixo de 50 com dados suficientes.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {d.needs.map((s) => (
                    <li key={s} className="flex gap-3">
                      <SkillIcon skill={s} size={40} />
                      <div>
                        <div className="font-extrabold">
                          {SKILL_INFO[s].name}{' '}
                          <span className="tabular-nums text-ink-2">· {byScore[s]?.score}</span>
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
            <Section
              className="lg:col-span-3"
              title="Habilidades"
              aside={
                <span className="text-xs font-bold text-muted">0 a 100 · barra clara = poucos dados</span>
              }
            >
              <SkillBars
                profile={d.profile}
                reference={d.peers}
                referenceLabel="Colegas da mesma idade"
                seriesLabel={c.name}
              />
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
                          Para <SkillIcon skill={r.skill} size={18} />{' '}
                          {SKILL_INFO[r.skill].short.toLowerCase()}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {r.games.map((g) => (
                          <button
                            key={g}
                            onClick={() => void playHere(g)}
                            className="flex items-center gap-2 rounded-2xl border-2 border-line px-3 py-2 text-sm font-bold hover:bg-night-3"
                            title={GAME_BY_ID[g]?.pitch}
                          >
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
            <Section
              title="Atividade"
              aside={<span className="text-xs font-bold text-muted">minutos por dia</span>}
            >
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
                        {fmtValue(s.gameId, s.value)}{' '}
                        <span className="text-xs text-muted">({RESULT[s.result]})</span>
                      </td>
                      <td className="tabular-nums">{s.level}</td>
                      <td className="tabular-nums">
                        {fmtMinutes(Math.max(1, Math.round(s.durationMs / 60000)))}
                      </td>
                      <td className="tabular-nums">
                        {s.performance === null ? '—' : Math.round(s.performance * 100)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-muted print:hidden">
        <button className="btn-ghost !py-1.5 text-xs" onClick={() => void exportData()}>
          <Download size={14} /> Baixar dados (JSON)
        </button>
        {c.guardianCode && (
          <span>
            Código do responsável: <b className="font-mono text-ink">{c.guardianCode}</b> (entregue à família
            para acompanhar no painel)
          </span>
        )}
      </div>
    </div>
  );
}

type Note = { id: string; text: string; authorName: string; mine: boolean; createdAt: string };

/** Anotações da equipe da escola (a família não vê). */
function Notes({ childId }: { childId: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['notes', childId],
    queryFn: () => get<Note[]>(`/children/${childId}/notes`),
  });
  const [text, setText] = useState('');
  const add = async () => {
    if (!text.trim()) return;
    await post(`/children/${childId}/notes`, { text });
    setText('');
    void qc.invalidateQueries({ queryKey: ['notes', childId] });
  };
  const remove = async (id: string) => {
    await del(`/notes/${id}`);
    void qc.invalidateQueries({ queryKey: ['notes', childId] });
  };
  return (
    <Section
      title="Anotações da escola"
      aside={<span className="text-xs font-bold text-muted">só a equipe vê</span>}
    >
      <div className="flex gap-2 print:hidden">
        <input
          className="input flex-1"
          value={text}
          maxLength={2000}
          placeholder="Ex.: conta nos dedos; precisa de apoio para ler o enunciado"
          aria-label="Nova anotação"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void add()}
        />
        <button className="btn-primary" onClick={() => void add()} disabled={!text.trim()}>
          Anotar
        </button>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {(q.data ?? []).map((n) => (
          <li key={n.id} className="rounded-xl border border-line p-3 text-sm">
            <div className="font-semibold text-ink">{n.text}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted">
              {n.authorName} · {fmtDate(n.createdAt)}
              {n.mine && (
                <button className="ml-auto font-bold text-hot print:hidden" onClick={() => void remove(n.id)}>
                  apagar
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Limite diário de jogo (aviso de pausa no aparelho). */
function DailyLimit({ childId, value }: { childId: string; value: number | null }) {
  const qc = useQueryClient();
  const set = async (v: number | null) => {
    await put(`/children/${childId}/limit`, { dailyLimitMin: v });
    void qc.invalidateQueries({ queryKey: ['child-week', childId] });
  };
  return (
    <Section
      title="Tempo de tela"
      aside={
        <Help text="Depois desse tempo no dia, o Guará sugere uma pausa (beber água, alongar). Não bloqueia: é um combinado." />
      }
    >
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <span className="text-sm font-semibold text-ink-2">Aviso de pausa depois de</span>
        {[null, 20, 30, 45, 60].map((v) => (
          <button
            key={String(v)}
            onClick={() => void set(v)}
            className={clsx(
              'rounded-full px-3 py-1 text-sm font-bold',
              value === v ? 'bg-gold text-night' : 'bg-night-3 text-ink-2',
            )}
          >
            {v === null ? 'padrão (30 min)' : `${v} min`}
          </button>
        ))}
      </div>
    </Section>
  );
}
