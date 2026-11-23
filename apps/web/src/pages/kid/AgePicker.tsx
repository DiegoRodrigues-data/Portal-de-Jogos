import { AGES } from '@portal/shared';
import { useNavigate } from 'react-router';
import { Guara } from '../../components/Guara';
import { SpeakButton } from '../../components/ui';
import { useKid } from '../../lib/kid';

const COLORS = ['#f06595', '#f59f00', '#2ec27e', '#4dabf7', '#7048e8', '#e8590c', '#0ca678'];

export function AgePicker() {
  const setGuestAge = useKid((s) => s.setGuestAge);
  const navigate = useNavigate();
  const q = 'Quantos anos você tem?';
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 p-5 text-center">
      <button onClick={() => navigate('/')} className="btn-ghost absolute top-4 left-4 !py-1.5 text-xs">
        ← Voltar
      </button>
      <Guara size={120} expression="surprise" />
      <div className="flex items-center gap-3">
        <h1 className="font-display text-4xl font-extrabold text-ink">{q}</h1>
        <SpeakButton text={q} />
      </div>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
        {AGES.map((a, i) => (
          <button
            key={a}
            onClick={() => {
              setGuestAge(a);
              navigate('/jogos');
            }}
            className="grid h-20 w-20 place-items-center rounded-3xl border-4 border-line font-display text-4xl font-extrabold text-white shadow-[0_6px_0_0_rgb(0_0_0/0.35)] active:translate-y-1 active:shadow-none"
            style={{ background: COLORS[i] }}
            aria-label={`${a} anos`}
          >
            {a}
          </button>
        ))}
      </div>
      <p className="max-w-sm text-sm font-semibold text-muted">
        Sem entrar na turma, o jogo guarda só a idade (sem nome) para melhorar os jogos.
      </p>
    </div>
  );
}
