// Moldura do painel dos adultos, no padrão do Peão Brabo (../Xadrez): barra fixa escura,
// marca à esquerda, navegação em pílulas com ícones, conta e sair à direita e menu
// sanduíche no celular.
import clsx from 'clsx';
import {
  Gamepad2,
  HeartHandshake,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  School,
  Settings2,
  ShieldCheck,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router';
import { isAdmin, useSession } from '../lib/session';
import { Brand } from './Guara';
import { Spinner } from './ui';

/** Escola/família escolhida (?org=), senão a última usada, senão a primeira. */
export function useOrgId(): string | null {
  const me = useSession((s) => s.me);
  const [params] = useSearchParams();
  const fromUrl = params.get('org');
  const stored = localStorage.getItem('guara:org');
  const ids = me?.memberships.map((m) => m.orgId) ?? [];
  return (
    (fromUrl && ids.includes(fromUrl) ? fromUrl : stored && ids.includes(stored) ? stored : ids[0]) ??
    (fromUrl || null)
  );
}

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean };

export function AdultLayout() {
  const { me, ready, logout } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const orgId = useOrgId();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (orgId) localStorage.setItem('guara:org', orgId);
  }, [orgId]);
  useEffect(() => setOpen(false), [location.pathname]);
  if (!ready) return <Spinner />;
  if (!me)
    return (
      <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
    );
  const membership = me.memberships.find((m) => m.orgId === orgId);
  const q = orgId ? `?org=${orgId}` : '';
  const items: Item[] = [
    { to: `/painel${q}`, label: 'Visão geral', icon: LayoutDashboard, end: true },
    ...(membership?.role === 'gestor'
      ? [
          {
            to: `/painel/gerenciar${q}`,
            label: membership.orgKind === 'school' ? 'Turmas e crianças' : 'Crianças',
            icon: Settings2,
          },
        ]
      : []),
    ...(me.guardianOf > 0 ? [{ to: '/painel/meus-filhos', label: 'Meus filhos', icon: HeartHandshake }] : []),
    ...(isAdmin(me) ? [{ to: '/painel/admin', label: 'Plataforma', icon: ShieldCheck }] : []),
  ];
  const pill = ({ isActive }: { isActive: boolean }) =>
    clsx(
      'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold whitespace-nowrap',
      isActive ? 'bg-night-3 text-gold' : 'text-muted hover:text-ink',
    );
  const doLogout = async () => {
    await logout();
    navigate('/');
  };
  const OrgIcon = membership?.orgKind === 'family' ? House : School;
  return (
    <div className="min-h-dvh">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-gold focus:px-3 focus:py-2 focus:text-night"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-night/85 backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-3 sm:px-4">
          <Link to="/painel" aria-label="GuaráGames, painel">
            <Brand />
          </Link>
          {me.memberships.length > 1 ? (
            <label className="hidden items-center gap-1.5 lg:flex">
              <OrgIcon size={16} className="text-gold" />
              <select
                className="rounded-xl border border-line bg-night-2 px-2 py-1 text-sm font-bold text-ink"
                value={orgId ?? ''}
                onChange={(e) => navigate(`/painel?org=${e.target.value}`)}
                aria-label="Escola ou família"
              >
                {me.memberships.map((m) => (
                  <option key={m.orgId} value={m.orgId}>
                    {m.orgName}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            membership && (
              <span className="hidden items-center gap-1.5 text-sm font-bold text-muted lg:flex">
                <OrgIcon size={16} className="text-gold" /> {membership.orgName}
              </span>
            )
          )}
          <nav className="ml-2 hidden gap-1 md:flex" aria-label="Principal">
            {items.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={pill}>
                <l.icon size={16} /> {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Link to="/jogos" className="btn-primary !px-3 !py-1.5">
              <Gamepad2 size={16} /> <span className="hidden sm:inline">Jogos</span>
            </Link>
            <Link
              to="/painel/conta"
              className="hidden items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-bold hover:bg-night-3 sm:flex"
              aria-label="Minha conta"
            >
              <UserRound size={18} /> <span className="max-w-32 truncate">{me.name.split(' ')[0]}</span>
            </Link>
            <button
              className="hidden rounded-xl p-2 hover:bg-night-3 sm:block"
              aria-label="Sair"
              title="Sair"
              onClick={() => void doLogout()}
            >
              <LogOut size={18} />
            </button>
            <button
              className="rounded-xl p-2 hover:bg-night-3 md:hidden"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav
            className="flex flex-col gap-1 border-t border-line px-4 py-2 md:hidden"
            aria-label="Menu móvel"
          >
            {me.memberships.length > 1 && (
              <select
                className="input mb-1"
                value={orgId ?? ''}
                onChange={(e) => navigate(`/painel?org=${e.target.value}`)}
                aria-label="Escola ou família"
              >
                {me.memberships.map((m) => (
                  <option key={m.orgId} value={m.orgId}>
                    {m.orgName}
                  </option>
                ))}
              </select>
            )}
            {items.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={pill}>
                <l.icon size={16} /> {l.label}
              </NavLink>
            ))}
            <NavLink to="/painel/conta" className={pill}>
              <UserRound size={16} /> Minha conta
            </NavLink>
            <button
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-left text-sm font-bold text-muted"
              onClick={() => void doLogout()}
            >
              <LogOut size={16} /> Sair
            </button>
          </nav>
        )}
      </header>
      <main id="conteudo" className="mx-auto max-w-7xl px-3 py-6 sm:px-4">
        <Outlet />
      </main>
    </div>
  );
}
