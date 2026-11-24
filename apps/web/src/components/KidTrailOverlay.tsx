// Avisos da trilha nas páginas das crianças (montado uma vez em App.tsx, fora dos jogos):
// "nova figurinha!" quando uma figurinha foi ganha e, ao voltar de uma partida, o aviso
// gentil de pausa depois de N minutos jogados no dia (padrão 30; o limite da escola ou da
// família vem de GET /kids/me/learning). O aviso só sugere: fecha com um toque.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { DEFAULT_DAILY_LIMIT_MIN, objectiveRanks, useKidLearning, usePlayer } from '../lib/adventure';
import { playedMsToday } from '../lib/telemetry';
import type { Sticker } from '../lib/stickers';
import {
  markStickerSeen,
  noteRanks,
  STICKER_EVENT,
  takePause,
  unseenStickers,
  WHY_INFO,
  type StickerWhy,
} from '../lib/trail';
import { Guara } from './Guara';
import { shade, StickerArt } from './icons';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Páginas das crianças onde os avisos aparecem. */
const KID_PATHS = ['/', '/jogos', '/missao', '/mapa', '/album'];

export function KidTrailOverlay() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { key, age } = usePlayer();
  const learning = useKidLearning();
  const prev = useRef<string | null>(null);
  const [queue, setQueue] = useState<{ sticker: Sticker; why: StickerWhy; index: number }[]>([]);
  const [pauseMin, setPauseMin] = useState<number | null>(null);
  const onKidPage = KID_PATHS.includes(pathname);
  const refetch = learning.refetch;
  const mastery = learning.data?.mastery;
  const limit = learning.data?.dailyLimitMin ?? DEFAULT_DAILY_LIMIT_MIN;

  const refreshStickers = useCallback(() => {
    if (onKidPage && age) setQueue(unseenStickers(key));
  }, [onKidPage, age, key]);

  // a cada troca de página: voltou de uma partida? confere degraus, figurinhas e pausa
  useEffect(() => {
    const from = prev.current;
    prev.current = pathname;
    if (!onKidPage || !age) return;
    const back = !!from?.startsWith('/jogar/');
    if (back) {
      noteRanks(key, objectiveRanks(key, age, mastery));
      void refetch();
      const minutes = playedMsToday(key) / 60_000;
      if (takePause(key, minutes, limit)) setPauseMin(Math.round(minutes));
    }
    refreshStickers();
    // só na troca de página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, key, age]);

  // o servidor respondeu com degraus novos (criança identificada)
  useEffect(() => {
    if (mastery && age && onKidPage) {
      noteRanks(key, objectiveRanks(key, age, mastery));
      refreshStickers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mastery]);

  // figurinha ganha nesta página (missão cumprida)
  useEffect(() => {
    window.addEventListener(STICKER_EVENT, refreshStickers);
    return () => window.removeEventListener(STICKER_EVENT, refreshStickers);
  }, [refreshStickers]);

  if (!onKidPage || !age) return null;
  const first = queue[0];
  if (first) {
    return (
      <NewSticker
        key={first.index}
        sticker={first.sticker}
        why={first.why}
        onClose={(toAlbum) => {
          markStickerSeen(key, first.index);
          setQueue((q) => q.slice(1));
          if (toAlbum) navigate('/album');
        }}
      />
    );
  }
  if (pauseMin !== null) {
    return (
      <PauseNotice
        minutes={pauseMin}
        onClose={(rest) => {
          setPauseMin(null);
          if (rest) navigate('/');
        }}
      />
    );
  }
  return null;
}

function Backdrop({ children }: { children: ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-night/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal
    >
      {children}
    </div>
  );
}

function NewSticker({
  sticker,
  why,
  onClose,
}: {
  sticker: Sticker;
  why: StickerWhy;
  onClose: (toAlbum: boolean) => void;
}) {
  return (
    <Backdrop>
      <div className="pop-in relative flex w-full max-w-sm flex-col items-center gap-3 rounded-[32px] border-[3px] border-gold/60 bg-night-2 px-5 pt-6 pb-5 text-center shadow-[0_0_60px_-10px_rgb(255_204_0/0.5)]">
        <p className="font-display text-3xl text-gold">Nova figurinha!</p>
        <div className="relative my-2">
          <div
            className="sticker-in grid h-44 w-44 place-items-center rounded-[36px] border-4 border-white/40 shadow-[0_10px_0_0_rgb(0_0_0/0.35)]"
            style={{
              background: `radial-gradient(120% 90% at 50% 15%, ${shade(sticker.color, 0.45)} 0%, ${sticker.color} 60%, ${shade(sticker.color, -0.3)} 100%)`,
            }}
          >
            <StickerArt
              id={sticker.id}
              emoji={sticker.emoji}
              size={128}
              className="drop-shadow-[0_6px_4px_rgb(0_0_0/0.35)]"
            />
          </div>
          <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                className="burst absolute h-3.5 w-3.5 rounded-full"
                style={
                  {
                    background: ['#ffcc00', '#4cc9f0', '#2ee59d', '#ff5a5a'][i % 4],
                    '--a': `${i * 30}deg`,
                  } as Vars
                }
              />
            ))}
          </span>
        </div>
        <p className="font-display text-2xl leading-tight text-ink">{sticker.name}</p>
        <p className="text-base leading-snug font-bold text-ink-2">{sticker.fact}</p>
        <span className="chip !py-1 !text-sm !font-extrabold">
          {WHY_INFO[why].icon} {WHY_INFO[why].label}
        </span>
        <div className="mt-2 flex w-full gap-3">
          <button
            type="button"
            onClick={() => onClose(true)}
            className="btn-ghost flex-1 !rounded-2xl !py-3 !text-base"
          >
            🦜 Álbum
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => onClose(false)}
            className="btn-go flex-1 !rounded-2xl !py-3 font-display !text-xl"
          >
            Oba!
          </button>
        </div>
      </div>
    </Backdrop>
  );
}

function PauseNotice({ minutes, onClose }: { minutes: number; onClose: (rest: boolean) => void }) {
  return (
    <Backdrop>
      <div className="pop-in relative flex w-full max-w-sm flex-col items-center gap-3 rounded-[32px] border-[3px] border-sky/50 bg-night-2 px-5 pt-5 pb-5 text-center shadow-[0_20px_50px_-10px_rgb(0_0_0/0.6)]">
        <Guara size={150} expression="yawn" className="guara-bob" />
        <p className="font-display text-3xl leading-tight text-ink">Que tal uma pausa?</p>
        <p className="text-lg font-bold text-ink-2">Beba água e alongue o corpo!</p>
        <p aria-hidden className="text-5xl">
          💧 🤸
        </p>
        <p className="text-sm font-bold text-muted">Você já brincou {minutes} minutos hoje.</p>
        <div className="mt-1 flex w-full flex-col gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => onClose(true)}
            className="btn-go !rounded-2xl !py-3 font-display !text-xl"
          >
            Vou descansar 😴
          </button>
          <button
            type="button"
            onClick={() => onClose(false)}
            className="btn-ghost !rounded-2xl !py-2.5 !text-base"
          >
            Só mais um pouquinho
          </button>
        </div>
      </div>
    </Backdrop>
  );
}
