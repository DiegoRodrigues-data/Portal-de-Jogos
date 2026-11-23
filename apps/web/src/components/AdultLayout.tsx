// Moldura do painel dos adultos: barra com a escola/família atual, navegação e conta.
import clsx from 'clsx';
import { useEffect } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import { isAdmin, useSession } from '../lib/session';
import { Lumi } from './Lumi';
import { Spinner } from './ui';

/** Escola/família escolhida (?org=), senão a primeira. */
export function useOrgId(): string | null {
  const me = useSession((s) => s.me);
  const [params] = useSearchParams();
  const fromUrl = params.get('org');
  const stored = localStorage.getItem('guara:org');
  const ids = me?.memberships.map((m) => m.orgId) ?? [];
  return (fromUrl && ids.includes(fromUrl) ? fromUrl : stored && ids.includes(stored) ? stored : ids[0]) ?? (fromUrl || null);
}

export function AdultLayout() {
  const { me, ready, logout } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const orgId = useOrgId();
  useEffect(() => {
    if (orgId) localStorage.setItem('guara:org', orgId);
  }, [orgId]);
  if (!ready) return <Spinner />;
  if (!me) return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  const membership = me.memberships.find((m) => m.orgId === orgId);
  const q = orgId ? `?org=${orgId}` : '';
  const link = ({ isActive }: { isActive: boolean }) => clsx('rounded-xl px-3 py-1.5 text-sm font-extrabold whitespace-nowrap', isActive ? 'bg-violet text-white' : 'text-ink-2 hover:bg-soft');
  return (
    <div className="min-h-dvh bg-cream">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2">
            <Lumi size={38} />
            <span className="font-display text-xl font-extrabold text-violet">GuaráGames</span>
            <span className="hidden text-xs font-extrabold tracking-wider text-muted uppercase sm:inline">painel</span>
          </Link>
          {me.memberships.length > 1 && (
            <select
              className="input !w-auto !py-1.5 text-sm font-bold"
              value={orgId ?? ''}
              onChange={(e) => navigate(`${location.pathname.startsWith('/painel/turma') || location.pathname.startsWith('/painel/crianca') ? '/painel' : location.pathname}?org=${e.target.value}`)}
              aria-label="Escola ou família"
            >
              {me.memberships.map((m) => (
                <option key={m.orgId} value={m.orgId}>
                  {m.orgKind === 'school' ? '🏫' : '🏠'} {m.orgName}
                </option>
              ))}
            </select>
          )}
          {me.memberships.length === 1 && membership && (
            <span className="text-sm font-bold text-ink-2">
              {membership.orgKind === 'school' ? '🏫' : '🏠'} {membership.orgName}
            </span>
          )}
          <nav className="flex items-center gap-1 overflow-x-auto">
            <NavLink to={`/painel${q}`} end className={link}>
              Visão geral
            </NavLink>
            {membership?.role === 'gestor' && (
              <NavLink to={`/painel/gerenciar${q}`} className={link}>
                {membership.orgKind === 'school' ? 'Turmas e crianças' : 'Crianças'}
              </NavLink>
            )}
            {me.guardianOf > 0 && (
              <NavLink to="/painel/meus-filhos" className={link}>
                Meus filhos
              </NavLink>
            )}
            {isAdmin(me) && (
              <NavLink to="/painel/admin" className={link}>
                Plataforma
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/jogos" className="btn-sun !py-1.5 text-xs">
              🎮 Jogos
            </Link>
            <NavLink to="/painel/conta" className={link}>
              {me.name.split(' ')[0]}
            </NavLink>
            <button
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="btn-ghost !px-3 !py-1.5 text-xs"
            >
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
