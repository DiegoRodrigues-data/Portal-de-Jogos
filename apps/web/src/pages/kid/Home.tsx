// Início: o Guará dá oi e três caminhos grandes — criança da turma, jogar já (visitante)
// ou adulto (painel). Criança já identificada neste aparelho vai direto para os jogos.
import { Link, useNavigate } from 'react-router';
import { Brand, Guara } from '../../components/Guara';
import { SpeakButton } from '../../components/ui';
import { useKid } from '../../lib/kid';
import { useSession } from '../../lib/session';
import { Gamepad2, School } from 'lucide-react';

export function Home() {
  const { current, signOut } = useKid();
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const hello = current ? `Oi, ${current.kid.name}! Vamos brincar?` : 'Oi! Eu sou o Guará. Bem-vindo ao GuaráGames! Vamos brincar e aprender?';
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 pt-4">
        <Brand size="lg" />
        <Link to={me ? '/painel' : '/entrar'} className="btn-ghost !py-1.5 text-xs">
          {me ? 'Painel' : 'Sou adulto'}
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-5 py-6 text-center">
        <div className="flex items-end gap-4">
          <Guara size={170} expression={current ? 'joy' : 'neutral'} className="animate-float" />
          <div className="relative mb-16 max-w-xs rounded-3xl border-4 border-line bg-night-2 px-5 py-4 text-left shadow-lg">
            <p className="font-display text-2xl leading-tight font-extrabold text-ink">{hello}</p>
            <SpeakButton text={hello} className="absolute -top-4 -right-4" />
          </div>
        </div>
        {current ? (
          <div className="flex w-full max-w-md flex-col gap-3">
            <button onClick={() => navigate('/jogos')} className="btn-go !rounded-3xl !py-5 font-display !text-3xl">
              <span aria-hidden>{current.kid.avatar}</span> Jogar!
            </button>
            <button onClick={signOut} className="btn-ghost !rounded-2xl">
              Não sou {current.kid.name} — trocar
            </button>
          </div>
        ) : (
          <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
            <Link to="/turma" className="btn-primary !flex-col !rounded-3xl !py-6 font-display !text-2xl">
              <School size={40} strokeWidth={2.2} aria-hidden />
              Entrar na minha turma
            </Link>
            <Link to="/idade" className="btn-go !flex-col !rounded-3xl !py-6 font-display !text-2xl">
              <Gamepad2 size={40} strokeWidth={2.2} aria-hidden />
              Jogar agora
            </Link>
          </div>
        )}
      </main>
      <footer className="flex justify-center gap-4 pb-4 text-xs font-bold text-muted">
        <Link to="/privacidade">Privacidade</Link>
        <Link to="/sobre">Sobre</Link>
      </footer>
    </div>
  );
}
