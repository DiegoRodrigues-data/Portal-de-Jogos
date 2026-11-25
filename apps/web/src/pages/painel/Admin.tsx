import type { AdminOverviewDto, MasteryLevel, PilotReportDto, VerdictCounts } from '@portal/shared';
import { GAME_BY_ID } from '@portal/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StatTile } from '../../components/charts';
import { ErrorBox, PageHeader, Section, Spinner } from '../../components/ui';
import { get, post, put } from '../../lib/api';
import { fmtDate, fmtMinutes, gameName } from '../../lib/format';
import { House, Mail, School, ShieldCheck } from 'lucide-react';
import { GameBadge } from '../../components/icons';
import { MasteryBadge, objectiveTitle } from '../../components/learning';

type Norm = { segment?: string | null; gameId: string; band: string; count: number; p: number[] };

export function Admin() {
  const q = useQuery({ queryKey: ['admin'], queryFn: () => get<AdminOverviewDto>('/admin/overview') });
  const norms = useQuery({ queryKey: ['admin-norms'], queryFn: () => get<Norm[]>('/admin/norms') });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={<ShieldCheck size={28} />}
        title="Plataforma"
        sub="Escolas, famílias e uso dos jogos"
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Adultos" value={d.totals.users} />
        <StatTile label="Escolas e famílias" value={d.totals.orgs} />
        <StatTile label="Crianças" value={d.totals.children} />
        <StatTile label="Partidas" value={d.totals.sessions.toLocaleString('pt-BR')} />
        <StatTile label="De visitantes" value={d.totals.guestSessions.toLocaleString('pt-BR')} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Networks orgs={d.orgs} />
        <Section title="Escolas e famílias">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {d.orgs.map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="py-1.5 font-bold">
                      <span className="inline-flex items-center gap-2">
                        {o.kind === 'school' ? (
                          <School size={16} className="text-gold" />
                        ) : (
                          <House size={16} className="text-gold" />
                        )}{' '}
                        {o.name}
                      </span>
                    </td>
                    <td className="tabular-nums">{o.children} crianças</td>
                    <td className="tabular-nums">{o.sessions} partidas</td>
                    <td className="text-xs text-muted">{fmtDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
        <Section title="Uso por jogo">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {d.games.map((g) => (
                  <tr key={g.gameId} className="border-t border-line">
                    <td className="py-1.5 font-bold">
                      <span className="inline-flex items-center gap-2">
                        <GameBadge gameId={g.gameId} size={24} /> {gameName(g.gameId)}
                      </span>
                    </td>
                    <td className="tabular-nums">{g.sessions} partidas</td>
                    <td className="tabular-nums">{fmtMinutes(g.minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
      <EmailSettings />
      <Pilot />
      <Calibration norms={norms.data ?? []} />
      <Section
        title="Distribuição real por faixa etária"
        aside={
          <span className="text-xs font-bold text-muted">
            percentis 10, 50 e 90 da métrica principal (a partir de 20 partidas substituem a estimativa do
            catálogo)
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th>Jogo</th>
                <th>Faixa</th>
                <th>Partidas</th>
                <th>P10</th>
                <th>P50</th>
                <th>P90</th>
              </tr>
            </thead>
            <tbody>
              {(norms.data ?? [])
                .sort((a, b) => a.gameId.localeCompare(b.gameId) || a.band.localeCompare(b.band))
                .map((n) => (
                  <tr key={n.gameId + n.band + (n.segment ?? '')} className="border-t border-line">
                    <td className="py-1 font-bold">{gameName(n.gameId)}</td>
                    <td>
                      {n.band}
                      {n.segment ? <span className="text-xs text-muted"> · {n.segment}</span> : null}
                    </td>
                    <td className="tabular-nums">{n.count}</td>
                    <td className="tabular-nums">{Math.round(n.p[0]!)}</td>
                    <td className="tabular-nums">{Math.round(n.p[4]!)}</td>
                    <td className="tabular-nums">{Math.round(n.p[8]!)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

/** Redes de escolas: criar uma rede e ligar escolas a ela (a rede vê os números de cada escola). */
function Networks({ orgs }: { orgs: { id: string; name: string; kind: string }[] }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const networks = orgs.filter((o) => o.kind === 'network');
  const schools = orgs.filter((o) => o.kind === 'school');
  const create = async () => {
    await post('/admin/networks', { name });
    setName('');
    void qc.invalidateQueries({ queryKey: ['admin'] });
  };
  return (
    <Section title="Redes de escolas">
      <div className="flex gap-2">
        <input
          className="input flex-1"
          placeholder="Nome da rede (ex.: Secretaria de Educação de …)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn-primary" disabled={name.trim().length < 2} onClick={() => void create()}>
          Criar rede
        </button>
      </div>
      {networks.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          {schools.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <span className="flex-1 font-bold">{s.name}</span>
              <select
                className="input !w-auto !py-1"
                defaultValue=""
                onChange={(e) =>
                  void put(`/admin/orgs/${s.id}/network`, { parentId: e.target.value || null })
                }
              >
                <option value="">sem rede</option>
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs font-semibold text-muted">
        Para a gestão da rede ver o painel, cadastre o(a) gestor(a) como membro da rede.
      </p>
    </Section>
  );
}

/**
 * Calibração do catálogo: com 20+ partidas nas faixas 4–5 e 8–10, a mediana real de cada
 * faixa é a sugestão de `prior` (valor "bom" aos 4 e aos 10 anos) em packages/shared/src/catalog.ts.
 */
function Calibration({ norms }: { norms: Norm[] }) {
  const base = norms.filter((n) => !n.segment && n.count >= 20);
  const games = [...new Set(base.map((n) => n.gameId))];
  const rows = games
    .map((g) => ({
      g,
      young: base.find((n) => n.gameId === g && n.band === '4-5'),
      old: base.find((n) => n.gameId === g && n.band === '8-10'),
    }))
    .filter((r) => r.young || r.old);
  return (
    <Section
      title="Calibrar o catálogo"
      aside={<span className="text-xs font-bold text-muted">mediana real → prior sugerido</span>}
    >
      {rows.length === 0 ? (
        <p className="text-sm font-semibold text-muted">
          Ainda sem partidas suficientes (20 por faixa) para sugerir ajustes.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="pb-1">Jogo</th>
                <th>Prior atual</th>
                <th>Sugestão [4 anos, 10 anos]</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ g, young, old }) => (
                <tr key={g} className="border-t border-line">
                  <td className="py-1 font-bold">{gameName(g)}</td>
                  <td className="tabular-nums">{JSON.stringify(GAME_BY_ID[g]?.prior)}</td>
                  <td className="font-mono tabular-nums">
                    [{young ? Math.round(young.p[4]!) : '?'}, {old ? Math.round(old.p[4]!) : '?'}]
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}

const answers = (c: VerdictCounts) => c.agree + c.lower + c.higher;
const pct = (n: number, d: number) => `${Math.round((100 * n) / Math.max(1, d))}%`;

/** Uma linha do relatório do piloto: quantas respostas e quanto combina, sabe menos, sabe mais. */
function VerdictCells({ c }: { c: VerdictCounts }) {
  const n = answers(c);
  return (
    <>
      <td className="pr-3 tabular-nums">{n}</td>
      <td className="pr-3 font-bold tabular-nums">{pct(c.agree, n)}</td>
      <td className="pr-3 tabular-nums">{pct(c.lower, n)}</td>
      <td className="tabular-nums">{pct(c.higher, n)}</td>
    </>
  );
}

function VerdictHead({ first }: { first: string }) {
  return (
    <thead>
      <tr className="text-left text-xs text-muted">
        <th className="pr-3 pb-1">{first}</th>
        <th className="pr-3">Respostas</th>
        <th className="pr-3">Combina</th>
        <th className="pr-3">Sabe menos</th>
        <th>Sabe mais</th>
      </tr>
    </thead>
  );
}

/**
 * Piloto com turmas: o degrau que o portal calcula comparado com o que a professora vê em sala (botões
 * "Combina / Sabe menos / Sabe mais" na página da criança). Mostra onde o cálculo precisa de ajuste.
 */
function Pilot() {
  const q = useQuery({ queryKey: ['admin-pilot'], queryFn: () => get<PilotReportDto>('/admin/pilot') });
  const r = q.data;
  const n = r ? answers(r.total) : 0;
  return (
    <Section
      title="Piloto: o painel combina com a professora?"
      aside={
        <span className="text-xs font-bold text-muted">respostas a "isso combina com o que você vê?"</span>
      }
    >
      {q.error ? (
        <ErrorBox error={q.error} />
      ) : !r ? (
        <Spinner />
      ) : n === 0 ? (
        <p className="text-sm font-semibold text-muted">
          Ainda não há respostas. No piloto, peça a cada professora que abra a página de cada criança e, em
          cada conteúdo, toque em "Combina", "Sabe menos" ou "Sabe mais".
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="font-display text-lg leading-snug">
            Em {pct(r.total.agree, n)} das {n} respostas, quem ensina disse que o degrau combina com o que vê
            em sala ({r.people} {r.people === 1 ? 'pessoa' : 'pessoas'}, {r.children}{' '}
            {r.children === 1 ? 'criança' : 'crianças'}).
            {r.total.lower > r.total.higher * 2
              ? ' Quando não combina, o painel costuma achar que a criança sabe mais do que sabe.'
              : r.total.higher > r.total.lower * 2
                ? ' Quando não combina, o painel costuma achar que a criança sabe menos do que sabe.'
                : ''}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <VerdictHead first="Degrau no painel" />
              <tbody>
                {r.byLevel.map((b) => (
                  <tr key={b.level ?? 'sem'} className="border-t border-line">
                    <td className="py-1.5 pr-3">
                      {b.level ? (
                        <MasteryBadge level={b.level as MasteryLevel} />
                      ) : (
                        <span className="text-xs text-muted">antes do registro do degrau</span>
                      )}
                    </td>
                    <VerdictCells c={b.counts} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {r.objectives.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <VerdictHead first="Conteúdos com 3 ou mais respostas (do que menos combina)" />
                <tbody>
                  {r.objectives.map((o) => (
                    <tr key={o.objective} className="border-t border-line">
                      <td className="py-1.5 font-bold">{objectiveTitle(o.objective)}</td>
                      <VerdictCells c={o.counts} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <VerdictHead first="Escola ou família" />
              <tbody>
                {r.orgs.map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="py-1.5 font-bold">{o.name}</td>
                    <VerdictCells c={o.counts} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Section>
  );
}

/** Resumo semanal por e-mail: se o SMTP está configurado, teste de envio e envio manual da semana. */
function EmailSettings() {
  const q = useQuery({
    queryKey: ['admin-email'],
    queryFn: () => get<{ mailer: string | null; from: string; consenting: number }>('/admin/email'),
  });
  const [to, setTo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const run = async (f: () => Promise<string>) => {
    setMsg(null);
    setError(null);
    try {
      setMsg(await f());
    } catch (e) {
      setError(e);
    }
  };
  if (!q.data) return null;
  const on = !!q.data.mailer;
  return (
    <Section
      title={
        <span className="flex items-center gap-2">
          <Mail size={18} className="text-gold" /> Resumo semanal por e-mail
        </span>
      }
    >
      <p className="text-sm font-semibold text-ink-2">
        {on
          ? `Servidor de e-mail configurado; remetente ${q.data.from}. Sai toda segunda-feira, a partir das 8h.`
          : 'Servidor de e-mail não configurado: defina SMTP_URL (e MAIL_FROM) nas variáveis da API para o resumo sair.'}{' '}
        {q.data.consenting} {q.data.consenting === 1 ? 'adulto pediu' : 'adultos pediram'} o resumo.
      </p>
      {on && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            className="input max-w-xs"
            type="email"
            placeholder="e-mail para o teste"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <button
            className="btn-ghost"
            disabled={!to.includes('@')}
            onClick={() =>
              void run(async () => {
                await post('/admin/email/test', { to });
                return `Teste enviado para ${to}.`;
              })
            }
          >
            Mandar teste
          </button>
          <button
            className="btn-ghost"
            onClick={() =>
              void run(async () => {
                const r = await post<{ sent: number; failed: number }>('/admin/email/weekly');
                return `Resumo da semana: ${r.sent} enviados${r.failed ? `, ${r.failed} falharam` : ''} (quem já recebeu nesta semana não recebe de novo).`;
              })
            }
          >
            Mandar o resumo agora
          </button>
        </div>
      )}
      {msg && <p className="mt-2 text-sm font-bold text-go">{msg}</p>}
      {error != null && (
        <div className="mt-2">
          <ErrorBox error={error} />
        </div>
      )}
    </Section>
  );
}
