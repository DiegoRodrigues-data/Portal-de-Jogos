import type { AdminOverviewDto } from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { StatTile } from '../../components/charts';
import { ErrorBox, PageHeader, Section, Spinner } from '../../components/ui';
import { get } from '../../lib/api';
import { fmtDate, fmtMinutes, gameIcon, gameName } from '../../lib/format';

type Norm = { gameId: string; band: string; count: number; p: number[] };

export function Admin() {
  const q = useQuery({ queryKey: ['admin'], queryFn: () => get<AdminOverviewDto>('/admin/overview') });
  const norms = useQuery({ queryKey: ['admin-norms'], queryFn: () => get<Norm[]>('/admin/norms') });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader icon="🛰️" title="Plataforma" sub="Escolas, famílias e uso dos jogos" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Adultos" value={d.totals.users} />
        <StatTile label="Escolas e famílias" value={d.totals.orgs} />
        <StatTile label="Crianças" value={d.totals.children} />
        <StatTile label="Partidas" value={d.totals.sessions.toLocaleString('pt-BR')} />
        <StatTile label="De visitantes" value={d.totals.guestSessions.toLocaleString('pt-BR')} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Escolas e famílias">
          <table className="w-full text-sm">
            <tbody>
              {d.orgs.map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="py-1.5 font-bold">
                    {o.kind === 'school' ? '🏫' : '🏠'} {o.name}
                  </td>
                  <td className="tabular-nums">{o.children} crianças</td>
                  <td className="tabular-nums">{o.sessions} partidas</td>
                  <td className="text-xs text-muted">{fmtDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
        <Section title="Uso por jogo">
          <table className="w-full text-sm">
            <tbody>
              {d.games.map((g) => (
                <tr key={g.gameId} className="border-t border-line">
                  <td className="py-1.5 font-bold">
                    {gameIcon(g.gameId)} {gameName(g.gameId)}
                  </td>
                  <td className="tabular-nums">{g.sessions} partidas</td>
                  <td className="tabular-nums">{fmtMinutes(g.minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
      <Section title="Distribuição real por faixa etária" aside={<span className="text-xs font-bold text-muted">percentis 10, 50 e 90 da métrica principal (a partir de 20 partidas substituem a estimativa do catálogo)</span>}>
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
                  <tr key={n.gameId + n.band} className="border-t border-line">
                    <td className="py-1 font-bold">{gameName(n.gameId)}</td>
                    <td>{n.band}</td>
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
