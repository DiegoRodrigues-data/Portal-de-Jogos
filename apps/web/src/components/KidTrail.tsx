// Peças comuns da trilha da criança: o cabeçalho das páginas Missão, Mapa e Álbum e os três
// botões redondos que levam a elas (vitrine e início).
import clsx from 'clsx';
import { ArrowLeft } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { usePlayer } from '../lib/adventure';
import { dayKey, loadMission, loadProgress, missionDone, todayGames } from '../lib/trail';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export type TrailId = 'missao' | 'mapa' | 'album';

const TRAIL_EMOJI: Record<TrailId, string> = { missao: '🎯', mapa: '🗺️', album: '🦜' };

/**
 * Figura da trilha: a ilustração em /trilha/<id>.webp (no estilo do Guará) ou, se ela não
 * carregar, o emoji. `className` dá o tamanho da imagem; `emojiClass`, o do emoji.
 */
export function TrailArt({
  id,
  className,
  emojiClass,
}: {
  id: TrailId;
  className: string;
  emojiClass: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <span aria-hidden className={clsx('leading-none', emojiClass)}>
        {TRAIL_EMOJI[id]}
      </span>
    );
  return (
    <img
      src={`/trilha/${id}.webp`}
      alt=""
      aria-hidden
      draggable={false}
      onError={() => setFailed(true)}
      className={clsx('shrink-0 object-contain', className)}
    />
  );
}

/** Cabeçalho das páginas da trilha: voltar, título com figura e quem joga. */
export function KidHeader({ art, title }: { art: TrailId; title: string }) {
  const navigate = useNavigate();
  const { current, age } = usePlayer();
  const back = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/jogos');
  };
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-night/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
        <button
          type="button"
          onClick={back}
          aria-label="Voltar"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-gold/70 bg-night-2 text-gold shadow-[0_4px_0_0_rgb(0_0_0/0.4)] transition active:translate-y-1 active:shadow-none"
        >
          <ArrowLeft size={26} strokeWidth={3} />
        </button>
        <h1 className="flex min-w-0 items-center gap-2 font-display text-2xl tracking-wide text-ink sm:text-3xl">
          <TrailArt
            id={art}
            className="h-10 w-10 drop-shadow-[0_3px_3px_rgb(0_0_0/0.35)] sm:h-12 sm:w-12"
            emojiClass="text-3xl sm:text-4xl"
          />
          <span className="truncate">{title}</span>
        </h1>
        <div className="ml-auto shrink-0">
          {current ? (
            <span className="flex items-center gap-2 rounded-full border-2 border-line bg-night-2 py-1 pr-3 pl-1 font-extrabold">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-night-3 text-xl">
                {current.kid.avatar}
              </span>
              <span className="hidden sm:inline">{current.kid.name}</span>
            </span>
          ) : age ? (
            <span className="rounded-full border-2 border-line bg-night-2 px-3 py-1.5 text-sm font-extrabold">
              {age} anos
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** Sem idade nem criança: pede a idade antes (a trilha depende dela). */
export function NeedsPlayer() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-5 pt-16 text-center">
      <span aria-hidden className="text-7xl">
        🎈
      </span>
      <p className="font-display text-2xl text-ink">Primeiro, conta para o Guará quantos anos você tem!</p>
      <Link to="/idade" className="btn-go !rounded-2xl !px-6 !py-4 !text-lg">
        Escolher a idade
      </Link>
    </div>
  );
}

const LINKS = [
  { to: '/missao', art: 'missao', label: 'Missão', bg: 'from-[#ffe066] to-gold-2', sh: '#b38f00' },
  { to: '/mapa', art: 'mapa', label: 'Mapa', bg: 'from-[#7ee8fa] to-[#1c9fd6]', sh: '#13698f' },
  { to: '/album', art: 'album', label: 'Álbum', bg: 'from-[#c3a6ff] to-[#7048e8]', sh: '#4527a0' },
] as const;

/** Três botões redondos e grandes: Missão do dia, Mapa da aventura e Álbum de figurinhas. */
export function TrailLinks({
  size = 'md',
  className,
  delay = 0,
}: {
  size?: 'md' | 'lg';
  className?: string;
  delay?: number;
}) {
  const { key, age } = usePlayer();
  let badge: Record<string, ReactNode> = {};
  if (age) {
    const mission = loadMission(key);
    const done = mission?.day === dayKey() ? missionDone(mission, todayGames(key)) : null;
    const stickers = loadProgress(key).stickers.length;
    badge = {
      '/missao': done ? (done.every(Boolean) ? '✓' : `${done.filter(Boolean).length}/${done.length}`) : '!',
      '/album': stickers > 0 ? stickers : null,
    };
  }
  const big = size === 'lg';
  return (
    <nav aria-label="Trilha" className={clsx('flex items-start justify-center gap-4 sm:gap-6', className)}>
      {LINKS.map((l, i) => (
        <Link
          key={l.to}
          to={l.to}
          className="rise-in group flex flex-col items-center gap-1"
          style={{ '--d': `${delay + i * 0.08}s` } as Vars}
        >
          <span
            className={clsx(
              'relative grid place-items-center rounded-full border-[3px] border-white/30 bg-gradient-to-b transition group-hover:-translate-y-1 group-active:translate-y-[5px]',
              'shadow-[0_6px_0_0_var(--sh),0_14px_24px_-10px_rgb(0_0_0/0.6)] group-active:shadow-[0_1px_0_0_var(--sh)]',
              big ? 'h-[76px] w-[76px] short:h-14 short:w-14' : 'h-16 w-16',
              l.bg,
            )}
            style={{ '--sh': l.sh } as Vars}
          >
            <span
              aria-hidden
              className="drop-shadow-[0_3px_2px_rgb(0_0_0/0.35)] transition group-hover:scale-110 group-hover:-rotate-6"
            >
              <TrailArt
                id={l.art}
                className={big ? 'h-[54px] w-[54px] short:h-10 short:w-10' : 'h-[46px] w-[46px]'}
                emojiClass={big ? 'text-[40px] short:text-3xl' : 'text-[34px]'}
              />
            </span>
            {badge[l.to] != null && (
              <span
                className={clsx(
                  'absolute -top-1 -right-1 grid h-7 min-w-7 place-items-center rounded-full border-2 border-night px-1 text-xs font-extrabold',
                  badge[l.to] === '!'
                    ? 'bg-hot text-white motion-safe:animate-pulse-soft'
                    : 'bg-go text-night',
                )}
              >
                {badge[l.to]}
              </span>
            )}
          </span>
          <span
            className={clsx(
              'font-display tracking-wide text-ink',
              big ? 'text-base short:text-sm' : 'text-sm',
            )}
          >
            {l.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}
