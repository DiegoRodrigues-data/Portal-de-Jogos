// Entrada da criança: código da turma → toca no próprio avatar → senha de figuras.
import { PIN_FIGURES, type KidLoginResponse, type RosterDto } from '@portal/shared';
import clsx from 'clsx';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Guara } from '../../components/Guara';
import { ErrorBox, SpeakButton } from '../../components/ui';
import { api } from '../../lib/api';
import { useKid } from '../../lib/kid';

export function ClassLogin() {
  const navigate = useNavigate();
  const signIn = useKid((s) => s.signIn);
  const [code, setCode] = useState(() => localStorage.getItem('guara:turma') ?? '');
  const [roster, setRoster] = useState<RosterDto | null>(null);
  const [chosen, setChosen] = useState<RosterDto['children'][number] | null>(null);
  const [pin, setPin] = useState<number[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const loadRoster = async (c = code) => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<RosterDto>(`/kids/groups/${encodeURIComponent(c.trim().toUpperCase())}`, {
        token: null,
      });
      localStorage.setItem('guara:turma', c.trim().toUpperCase());
      setRoster(r);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const login = async (childId: string, figures?: number[]) => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<KidLoginResponse>('/kids/login', {
        method: 'POST',
        body: { code: code.trim().toUpperCase(), childId, ...(figures ? { pin: figures } : {}) },
        token: null,
      });
      signIn(r);
      navigate('/jogos');
    } catch (e) {
      setError(e);
      setPin([]);
    } finally {
      setBusy(false);
    }
  };

  const title = !roster
    ? 'Qual é o código da sua turma?'
    : !chosen
      ? 'Quem é você?'
      : 'Toque nas suas duas figuras';
  return (
    <div className="flex min-h-dvh flex-col items-center gap-5 p-5 pt-16 text-center">
      <button
        onClick={() => (chosen ? (setChosen(null), setPin([])) : roster ? setRoster(null) : navigate('/'))}
        className="btn-ghost absolute top-4 left-4 min-h-11 text-sm"
      >
        ← Voltar
      </button>
      <Guara size={100} expression={chosen ? 'wink' : 'joy'} />
      <div className="flex items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">{title}</h1>
        <SpeakButton text={title} />
      </div>
      {roster && !chosen && (
        <p className="-mt-3 font-bold text-muted">
          {roster.group.name} · {roster.group.orgName}
        </p>
      )}
      {error != null && <ErrorBox error={error} />}

      {!roster && (
        <form
          className="flex w-full max-w-sm flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void loadRoster();
          }}
        >
          <input
            value={code}
            onChange={(e) =>
              setCode(
                e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, '')
                  .slice(0, 8),
              )
            }
            className="input !rounded-3xl !py-4 text-center font-display !text-4xl font-extrabold tracking-[0.3em] uppercase"
            placeholder="ABC123"
            autoCapitalize="characters"
            autoComplete="off"
            aria-label="Código da turma"
          />
          <button
            disabled={code.length < 4 || busy}
            className="btn-go !rounded-3xl !py-4 font-display !text-2xl"
          >
            Entrar
          </button>
          <p className="text-sm font-semibold text-muted">
            O código fica com a professora ou com quem cuida de você.
          </p>
        </form>
      )}

      {roster && !chosen && (
        <div className="grid w-full max-w-3xl grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {roster.children.map((c) => (
            <button
              key={c.id}
              disabled={busy}
              onClick={() => (c.hasPin || roster.group.pinRequired ? setChosen(c) : void login(c.id))}
              className="flex flex-col items-center gap-1 rounded-3xl border-4 border-line bg-night-2 p-3 shadow-[0_5px_0_0_rgb(0_0_0/0.35)] active:translate-y-1 active:shadow-none"
            >
              <span className="text-5xl" aria-hidden>
                {c.avatar}
              </span>
              <span className="font-display text-lg font-extrabold text-ink">{c.name}</span>
            </button>
          ))}
          {roster.children.length === 0 && (
            <p className="col-span-full font-bold text-muted">
              Esta turma ainda não tem crianças cadastradas.
            </p>
          )}
        </div>
      )}

      {chosen && (
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 rounded-full bg-night-2 px-4 py-2 font-display text-2xl font-extrabold">
            <span aria-hidden>{chosen.avatar}</span> {chosen.name}
          </div>
          <div className="flex gap-3" aria-live="polite">
            {[0, 1].map((i) => (
              <div
                key={i}
                className={clsx(
                  'grid h-16 w-16 place-items-center rounded-2xl border-4 text-4xl',
                  pin[i] !== undefined ? 'border-gold bg-night-2' : 'border-dashed border-line bg-night-3',
                )}
              >
                {pin[i] !== undefined ? PIN_FIGURES[pin[i]!] : ''}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {PIN_FIGURES.map((f, i) => (
              <button
                key={f}
                disabled={busy}
                onClick={() => {
                  const next = [...pin, i];
                  setPin(next);
                  if (next.length === 2) void login(chosen.id, next);
                }}
                className="grid h-20 w-20 place-items-center rounded-3xl border-4 border-line bg-night-2 text-5xl shadow-[0_5px_0_0_rgb(0_0_0/0.35)] active:translate-y-1 active:shadow-none"
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
