// Início: noite no Cerrado. O Guará cai do céu no seu morrinho e acena; tocar nele faz ele
// pular, trocar de careta e dizer uma frase no balão. Bolhas com os jogos flutuam em volta e estouram no toque.
// Dois caminhos grandes: entrar na turma ou jogar já (visitante); criança já identificada
// neste aparelho vê "Jogar!".
import { artUrl, preloadArt, type Pose } from '@portal/games/mascot-art';
import clsx from 'clsx';
import { Gamepad2, School } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { CerradoNight } from '../../components/CerradoNight';
import { Brand, Guara } from '../../components/Guara';
import { TrailLinks } from '../../components/KidTrail';
import { gameArtUrl } from '../../components/icons';
import { SpeakButton, speakText } from '../../components/ui';
import { useKid } from '../../lib/kid';
import { useSession } from '../../lib/session';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const HAPPY: Pose[] = ['joy', 'laugh', 'wink', 'celebrate', 'surprise', 'greet'];
const PHRASES = [
  'Hihi! Faz cócegas!',
  'Sabia que o lobo-guará mora no Cerrado?',
  'Eu adoro pular! Vamos brincar?',
  'Estoura as bolhas comigo!',
  'Minhas orelhas escutam tudo!',
  'Cada jogo deixa a gente mais esperto!',
];

/** Bolhas de jogos em volta do Guará (as duas últimas só em telas largas e altas). */
const BUBBLES = [
  {
    id: 'memoria',
    pos: 'left-[3%] top-[34%] sm:left-[12%] short:left-0 short:top-[30%]',
    size: 'h-16 w-16 sm:h-20 sm:w-20 short:h-14 short:w-14',
    t: 7,
    d: 0,
  },
  {
    id: 'pega-presente',
    pos: 'right-[3%] top-[26%] sm:right-[12%] short:right-0 short:top-[24%]',
    size: 'h-16 w-16 sm:h-24 sm:w-24 short:h-14 short:w-14',
    t: 8,
    d: -2,
  },
  {
    id: 'limpa-tela',
    pos: 'left-[6%] top-[66%] sm:left-[20%] short:left-[6%] short:top-[64%]',
    size: 'h-14 w-14 sm:h-20 sm:w-20 short:h-12 short:w-12',
    t: 6.5,
    d: -4,
  },
  {
    id: 'pouso-lunar',
    pos: 'right-[5%] top-[62%] sm:right-[19%] short:right-[6%] short:top-[62%]',
    size: 'h-14 w-14 sm:h-20 sm:w-20 short:h-12 short:w-12',
    t: 7.5,
    d: -1,
  },
  {
    id: 'salto-ritmico',
    pos: 'hidden sm:block short:hidden left-[4%] top-[8%]',
    size: 'h-20 w-20',
    t: 9,
    d: -3,
  },
  {
    id: 'blocos-caindo',
    pos: 'hidden sm:block short:hidden right-[4%] top-[4%]',
    size: 'h-20 w-20',
    t: 8.5,
    d: -5,
  },
];

let audio: AudioContext | null = null;
const muted = () => localStorage.getItem('minijogos:mudo') === '1';

/** "Plop" curtinho de bolha estourando (sintetizado; respeita o mudo dos jogos). */
function popSound() {
  if (muted()) return;
  try {
    audio ??= new AudioContext();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880 + Math.random() * 300, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.12);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  } catch {
    // sem som
  }
}

function GameBubble({ id, pos, size, t, d }: (typeof BUBBLES)[number]) {
  const [popped, setPopped] = useState(false);
  const [round, setRound] = useState(0);
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const pop = () => {
    if (popped) return;
    popSound();
    setPopped(true);
    timer.current = window.setTimeout(() => {
      setPopped(false);
      setRound((r) => r + 1);
    }, 1800);
  };
  return (
    <div className={clsx('absolute z-10', pos)}>
      <div className="bubble-float" style={{ '--t': `${t}s`, '--d': `${d}s` } as Vars}>
        <button
          key={round}
          type="button"
          tabIndex={-1}
          aria-hidden
          onPointerDown={pop}
          className={clsx(
            'relative grid place-items-center rounded-full',
            size,
            popped ? 'bubble-pop' : round > 0 && 'pop-in',
          )}
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.55) 0 8%, rgb(255 255 255 / 0.08) 22%, rgb(155 123 255 / 0.12) 70%, rgb(76 201 240 / 0.28) 100%)',
            boxShadow:
              'inset 0 0 0 2px rgb(255 255 255 / 0.35), inset -6px -8px 14px rgb(76 201 240 / 0.25), 0 8px 22px -6px rgb(0 0 0 / 0.5)',
          }}
        >
          <img src={gameArtUrl(id)} alt="" draggable={false} className="h-[82%] w-[82%] object-contain" />
        </button>
        {popped && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center">
            {Array.from({ length: 8 }, (_, i) => (
              <span
                key={i}
                className="spark absolute h-2.5 w-2.5 rounded-full"
                style={{ background: i % 2 ? '#ffcc00' : '#4cc9f0', '--a': `${i * 45}deg` } as Vars}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}

/** O Guará no alto do morrinho: cai do céu, respira, pula e muda de careta quando tocado. */
function HeroGuara({ pose, hop, onTap }: { pose: Pose; hop: number; onTap: () => void }) {
  const [failed, setFailed] = useState(false);
  const url = artUrl(pose);
  return (
    <div className="relative flex flex-col items-center">
      <button
        type="button"
        onClick={onTap}
        aria-label="Fazer cócegas no Guará"
        className="drop-in relative z-[1] -mb-[6%] cursor-pointer rounded-3xl focus-visible:outline-offset-4"
      >
        <span key={hop} className={clsx('block', hop > 0 && 'guara-hop')}>
          <span className="guara-bob block">
            {url && !failed ? (
              <img
                src={url}
                alt=""
                draggable={false}
                onError={() => setFailed(true)}
                className="block h-[clamp(150px,30dvh,290px)] w-auto short:h-[44dvh] drop-shadow-[0_10px_14px_rgb(0_0_0/0.5)] select-none"
              />
            ) : (
              <Guara size={220} expression={pose} />
            )}
          </span>
        </span>
      </button>
      {/* morrinho com capim */}
      <svg
        viewBox="0 0 320 70"
        className="w-[clamp(220px,46dvh,400px)] short:w-[clamp(180px,60dvh,300px)]"
        aria-hidden
      >
        <defs>
          <linearGradient id="hero-mound" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a4aa0" />
            <stop offset=".35" stopColor="#24306a" />
            <stop offset="1" stopColor="#151d42" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="160" cy="20" rx="70" ry="9" fill="#05081a" opacity=".45" />
        <path d="M0 70 Q30 14 160 12 T320 70Z" fill="url(#hero-mound)" />
        <path d="M60 32 Q160 4 260 32" stroke="#9b7bff" strokeOpacity=".35" strokeWidth="2" fill="none" />
        <g stroke="#3a4aa0" strokeWidth="3" strokeLinecap="round">
          <path d="M70 30 l-6 -12 M74 30 l1 -14 M78 30 l7 -11" />
          <path d="M238 30 l-6 -11 M242 30 l1 -13 M246 30 l6 -10" />
        </g>
        <path d="M270 48 q5 -28 13 -32 q9 5 12 32z" fill="#1b2550" />
      </svg>
    </div>
  );
}

export function Home() {
  const { current, signOut } = useKid();
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const hello = current
    ? `Oi, ${current.kid.name}! Vamos brincar?`
    : 'Oi! Eu sou o Guará. Vamos brincar e aprender?';
  const [pose, setPose] = useState<Pose>(current ? 'joy' : 'greet');
  const [said, setSaid] = useState<string | null>(null);
  const line = said ?? hello;
  const [hop, setHop] = useState(0);
  const phrase = useRef(0);

  useEffect(() => {
    preloadArt(HAPPY);
  }, []);

  const tickle = () => {
    const options = HAPPY.filter((p) => p !== pose);
    const next = options[Math.floor(Math.random() * options.length)];
    const text = PHRASES[phrase.current++ % PHRASES.length];
    setPose(next);
    setSaid(text);
    setHop((h) => h + 1);
    if (!muted()) speakText(text); // mudo enquanto VOICE_ENABLED = false
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <CerradoNight />
      <header className="relative z-10 flex items-center justify-between px-5 pt-4">
        <Brand size="lg" />
        <Link to={me ? '/painel' : '/entrar'} className="btn-ghost !py-1.5 text-xs backdrop-blur">
          {me ? 'Painel' : 'Sou adulto'}
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-5 pb-4 short:flex-row short:items-end short:gap-6 short:pb-2">
        <section className="relative flex w-full flex-1 flex-col items-center justify-end self-stretch pt-4 short:pt-0">
          {BUBBLES.map((b) => (
            <GameBubble key={b.id} {...b} />
          ))}
          {/* balão de fala */}
          <div
            key={line}
            className="pop-in relative z-[2] mb-3 max-w-[min(20rem,78vw)] rounded-[26px] border-[3px] border-white/15 bg-night-2/90 px-5 py-3 text-center short:mb-2 short:py-2 shadow-[0_12px_30px_-8px_rgb(0_0_0/0.6)] backdrop-blur"
            style={{ '--d': hop ? '0s' : '0.75s' } as Vars}
          >
            <p className="font-display text-xl leading-tight text-ink sm:text-2xl short:text-base">{line}</p>
            <SpeakButton text={line} className="absolute -top-4 -right-4" />
            <span
              aria-hidden
              className="absolute -bottom-[11px] left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-r-[3px] border-b-[3px] border-white/15 bg-night-2"
            />
          </div>
          <HeroGuara pose={pose} hop={hop} onTap={tickle} />
        </section>

        {current ? (
          <div className="flex w-full max-w-md flex-col gap-3 short:mb-6 short:w-[min(18rem,42vw)]">
            <button
              onClick={() => navigate('/jogos')}
              className="rise-in shine nudge flex items-center justify-center gap-3 rounded-[28px] border-[3px] border-white/25 bg-gradient-to-b from-[#6ff5bf] to-go py-5 font-display text-3xl text-night shadow-[0_8px_0_0_#1a9c69,0_18px_30px_-10px_rgb(0_0_0/0.6)] transition active:translate-y-[6px] active:shadow-[0_2px_0_0_#1a9c69]"
              style={{ '--d': '0.5s' } as Vars}
            >
              <span
                aria-hidden
                className="grid h-12 w-12 place-items-center rounded-full bg-white/40 text-3xl"
              >
                {current.kid.avatar}
              </span>
              Jogar!
            </button>
            <TrailLinks size="lg" delay={0.6} className="py-1 short:gap-3" />
            <button
              onClick={signOut}
              className="rise-in btn-ghost !rounded-2xl backdrop-blur"
              style={{ '--d': '0.85s' } as Vars}
            >
              Não sou {current.kid.name} — trocar
            </button>
          </div>
        ) : (
          <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:gap-5 short:mb-6 short:w-[min(17rem,40vw)] short:grid-cols-1 short:gap-4">
            <BigButton
              to="/turma"
              icon={<School size={30} strokeWidth={2.4} />}
              label="Entrar na turma"
              tone="gold"
              delay={0.45}
            />
            <BigButton
              to="/idade"
              icon={<Gamepad2 size={30} strokeWidth={2.4} />}
              label="Jogar agora"
              tone="go"
              delay={0.6}
              nudge
            />
          </div>
        )}
      </main>

      <footer className="relative z-10 flex justify-center gap-4 pb-3 text-xs font-bold text-muted">
        <Link to="/privacidade">Privacidade</Link>
        <Link to="/sobre">Sobre</Link>
      </footer>
    </div>
  );
}

const TONES = {
  gold: { bg: 'from-[#ffe066] to-gold-2', shadow: '#b38f00' },
  go: { bg: 'from-[#6ff5bf] to-go', shadow: '#1a9c69' },
};

function BigButton({
  to,
  icon,
  label,
  tone,
  delay,
  nudge,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  tone: keyof typeof TONES;
  delay: number;
  nudge?: boolean;
}) {
  const t = TONES[tone];
  return (
    <div className="rise-in" style={{ '--d': `${delay}s` } as Vars}>
      <Link
        to={to}
        className={clsx(
          'shine group flex flex-col items-center gap-2 rounded-[28px] border-[3px] border-white/30 bg-gradient-to-b px-3 py-4 text-center font-display text-xl leading-tight text-night transition hover:-translate-y-1 active:translate-y-[6px] sm:py-5 sm:text-2xl short:flex-row short:justify-center short:gap-3 short:py-3 short:text-lg',
          'shadow-[0_8px_0_0_var(--sh),0_18px_30px_-10px_rgb(0_0_0/0.6)] active:shadow-[0_2px_0_0_var(--sh)]',
          t.bg,
          nudge && 'nudge',
        )}
        style={{ '--sh': t.shadow } as Vars}
      >
        <span
          aria-hidden
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/40 transition group-hover:scale-110 group-hover:-rotate-6 short:h-10 short:w-10"
        >
          {icon}
        </span>
        {label}
      </Link>
    </div>
  );
}
