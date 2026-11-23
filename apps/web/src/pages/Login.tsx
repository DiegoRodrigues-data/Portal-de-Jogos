import type { AuthResponse } from '@portal/shared';
import clsx from 'clsx';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Brand } from '../components/Guara';
import { ErrorBox } from '../components/ui';
import { post } from '../lib/api';
import { useSession } from '../lib/session';
import { House, KeyRound, School, type LucideIcon } from 'lucide-react';

type Kind = 'school' | 'family' | 'guardian';

const KINDS: { kind: Kind; icon: LucideIcon; title: string; text: string }[] = [
  {
    kind: 'school',
    icon: School,
    title: 'Sou de uma escola',
    text: 'Cadastre turmas e crianças e acompanhe a escola toda.',
  },
  {
    kind: 'family',
    icon: House,
    title: 'Sou de uma família',
    text: 'Cadastre seus filhos e acompanhe cada um em casa.',
  },
  {
    kind: 'guardian',
    icon: KeyRound,
    title: 'Tenho um código da escola',
    text: 'A escola me deu o código do meu filho.',
  },
];

function AuthShell({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-lg">
        <Link to="/" className="mb-4 flex items-center gap-2">
          <Brand size="lg" />
        </Link>
        <h1 className="mb-4 font-display text-2xl font-extrabold">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Login() {
  const apply = useSession((s) => s.apply);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  return (
    <AuthShell title="Entrar no painel">
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            apply(await post<AuthResponse>('/auth/login', { email, password }));
            navigate(params.get('next') || '/painel');
          } catch (err) {
            setError(err);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          <span className="label">E-mail</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          <span className="label">Senha</span>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error != null && <ErrorBox error={error} />}
        <button disabled={busy} className="btn-primary !py-3 text-base">
          Entrar
        </button>
        <p className="text-center text-sm font-semibold text-muted">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-extrabold text-gold">
            Cadastre-se grátis
          </Link>
        </p>
        {import.meta.env.DEV && (
          <p className="rounded-xl bg-night-3 p-2 text-center text-xs text-ink-2">
            Demonstração: gestora <b>gestor@gestor.com</b> / <b>gestor123456</b> · educadora{' '}
            <b>educadora@guaragames.local</b> ou responsável <b>familia@guaragames.local</b> /{' '}
            <b>guara12345</b>
          </p>
        )}
      </form>
    </AuthShell>
  );
}

export function Signup() {
  const apply = useSession((s) => s.apply);
  const navigate = useNavigate();
  const [kind, setKind] = useState<Kind>('school');
  const [form, setForm] = useState({ name: '', email: '', password: '', orgName: '', guardianCode: '' });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });
  return (
    <AuthShell title="Criar conta de adulto">
      <div className="mb-4 grid gap-2">
        {KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            onClick={() => setKind(k.kind)}
            className={clsx(
              'flex items-center gap-3 rounded-2xl border-2 p-3 text-left',
              kind === k.kind ? 'border-gold bg-night-3' : 'border-line bg-night-2',
            )}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-night-3 text-gold">
              <k.icon size={22} />
            </span>
            <span>
              <span className="block font-extrabold">{k.title}</span>
              <span className="text-xs font-semibold text-muted">{k.text}</span>
            </span>
          </button>
        ))}
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            apply(
              await post<AuthResponse>('/auth/signup', {
                name: form.name,
                email: form.email,
                password: form.password,
                kind,
                ...(kind !== 'guardian' && form.orgName ? { orgName: form.orgName } : {}),
                ...(kind === 'guardian' ? { guardianCode: form.guardianCode } : {}),
              }),
            );
            navigate(kind === 'guardian' ? '/painel/meus-filhos' : '/painel/gerenciar');
          } catch (err) {
            setError(err);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          <span className="label">Seu nome</span>
          <input className="input" value={form.name} onChange={set('name')} required maxLength={60} />
        </label>
        {kind !== 'guardian' && (
          <label>
            <span className="label">
              {kind === 'school' ? 'Nome da escola' : 'Nome da família (opcional)'}
            </span>
            <input
              className="input"
              value={form.orgName}
              onChange={set('orgName')}
              maxLength={80}
              required={kind === 'school'}
            />
          </label>
        )}
        {kind === 'guardian' && (
          <label>
            <span className="label">Código do responsável</span>
            <input
              className="input font-mono tracking-widest uppercase"
              value={form.guardianCode}
              onChange={set('guardianCode')}
              required
              maxLength={12}
            />
          </label>
        )}
        <label>
          <span className="label">E-mail</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            required
          />
        </label>
        <label>
          <span className="label">Senha (8 ou mais caracteres)</span>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={form.password}
            onChange={set('password')}
            required
          />
        </label>
        <label className="flex items-start gap-2 text-sm font-semibold text-ink-2">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
          />
          <span>
            Sou responsável pelas crianças que vou cadastrar (ou a escola tem a autorização das famílias) e li
            a{' '}
            <Link to="/privacidade" className="font-extrabold text-gold" target="_blank">
              política de privacidade
            </Link>
            .
          </span>
        </label>
        {error != null && <ErrorBox error={error} />}
        <button disabled={busy || !consent} className="btn-primary !py-3 text-base">
          Criar conta
        </button>
        <p className="text-center text-sm font-semibold text-muted">
          Já tem conta?{' '}
          <Link to="/entrar" className="font-extrabold text-gold">
            Entrar
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
