// Álbum de figurinhas: bichos do Cerrado ganhos por esforço e constância (partidas, dias
// seguidos, subir de degrau, missão do dia), nunca por ranking. As que faltam aparecem
// como sombra, com o que falta para a próxima.
import { useState, type CSSProperties } from 'react';
import { shade, StickerArt } from '../../components/icons';
import { KidHeader, NeedsPlayer } from '../../components/KidTrail';
import { usePlayer } from '../../lib/adventure';
import { STICKERS, type Sticker } from '../../lib/stickers';
import { loadProgress, sessionsToNext, streakOf, WHY_INFO, type StickerWhy } from '../../lib/trail';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function Album() {
  const { key, age } = usePlayer();
  const [flipped, setFlipped] = useState<string | null>(null);

  if (!age) {
    return (
      <div className="min-h-dvh">
        <KidHeader art="album" title="Meu álbum" />
        <NeedsPlayer />
      </div>
    );
  }

  const p = loadProgress(key);
  const owned = new Map(p.stickers.map((s) => [s.id, s.why]));
  const streak = streakOf(p.days);
  const next = sessionsToNext(p);
  const full = p.stickers.length >= STICKERS.length;

  return (
    <div className="min-h-dvh pb-12">
      <KidHeader art="album" title="Meu álbum" />
      <main className="mx-auto max-w-5xl px-4 pt-4">
        {/* quantas tem e como ganhar mais */}
        <section className="mb-5 flex flex-col items-center gap-3 text-center">
          <p className="font-display text-3xl text-ink">
            <span className="text-gold">{p.stickers.length}</span>
            <span className="text-muted"> / {STICKERS.length}</span>
          </p>
          <div className="h-4 w-full max-w-sm overflow-hidden rounded-full border-2 border-line bg-night-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-gold-2 to-gold transition-[width] duration-700"
              style={{ width: `${(p.stickers.length / STICKERS.length) * 100}%` }}
            />
          </div>
          {full ? (
            <p className="font-display text-xl text-go">Álbum completo! 🎉</p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              <span className="chip !py-1 !text-sm !font-extrabold">
                🎮 {next === 1 ? 'Falta 1 partida' : `Faltam ${next} partidas`}
              </span>
              <span className="chip !py-1 !text-sm !font-extrabold">
                🔥 {streak <= 1 ? 'Jogue amanhã também' : `${streak} dias seguidos`}
              </span>
              <span className="chip !py-1 !text-sm !font-extrabold">⬆️ Subir de degrau</span>
              <span className="chip !py-1 !text-sm !font-extrabold">🎯 Missão do dia</span>
            </div>
          )}
        </section>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {STICKERS.map((s, i) => {
            const why = owned.get(s.id);
            return (
              <div key={s.id} className="rise-in" style={{ '--d': `${Math.min(i, 12) * 0.04}s` } as Vars}>
                {why ? (
                  <StickerCard
                    sticker={s}
                    why={why}
                    flipped={flipped === s.id}
                    onFlip={() => setFlipped(flipped === s.id ? null : s.id)}
                  />
                ) : (
                  <LockedCard sticker={s} n={i + 1} />
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

/** Figurinha ganha: tocar vira e mostra a curiosidade em letra grande. */
function StickerCard({
  sticker,
  why,
  flipped,
  onFlip,
}: {
  sticker: Sticker;
  why: StickerWhy;
  flipped: boolean;
  onFlip: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onFlip}
      aria-label={`${sticker.name}. ${sticker.fact}`}
      className="group relative flex h-full min-h-[210px] w-full flex-col items-center overflow-hidden rounded-[24px] border-[3px] border-white/25 p-3 text-center shadow-[0_7px_0_0_rgb(0_0_0/0.35)] transition hover:-translate-y-1 active:translate-y-1 active:shadow-none"
      style={{
        background: `radial-gradient(120% 90% at 50% 15%, ${shade(sticker.color, 0.45)} 0%, ${sticker.color} 60%, ${shade(sticker.color, -0.3)} 100%)`,
      }}
    >
      <span
        aria-hidden
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 14% 18%, #fff 0 3px, transparent 4px), radial-gradient(circle at 86% 30%, #fff 0 4px, transparent 5px), radial-gradient(circle at 22% 76%, #fff 0 2px, transparent 3px)',
        }}
      />
      {flipped ? (
        <span className="pop-in relative flex flex-1 items-center">
          <span className="rounded-2xl bg-night/70 px-3 py-3 text-base leading-snug font-extrabold text-white backdrop-blur-sm">
            {sticker.fact}
          </span>
        </span>
      ) : (
        <>
          <StickerArt
            id={sticker.id}
            emoji={sticker.emoji}
            size={92}
            className="relative mt-1 drop-shadow-[0_6px_4px_rgb(0_0_0/0.35)] transition group-hover:scale-110 group-hover:-rotate-6"
          />
          <span className="relative mt-2 font-display text-lg leading-tight text-white drop-shadow-[0_2px_2px_rgb(0_0_0/0.4)]">
            {sticker.name}
          </span>
          <span className="relative mt-auto rounded-full bg-night/60 px-2.5 py-0.5 text-[11px] font-extrabold text-ink backdrop-blur-sm">
            {WHY_INFO[why].icon} {WHY_INFO[why].label}
          </span>
        </>
      )}
    </button>
  );
}

/** Figurinha que falta: só a sombra do bicho (dá para adivinhar quem vem). */
function LockedCard({ sticker, n }: { sticker: Sticker; n: number }) {
  return (
    <div
      aria-label="Figurinha ainda não ganha"
      className="relative grid h-full min-h-[210px] place-items-center rounded-[24px] border-[3px] border-dashed border-line bg-night-2/70"
    >
      <span className="absolute top-2 left-3 font-display text-sm text-muted">{n}</span>
      <StickerArt
        id={sticker.id}
        emoji={sticker.emoji}
        size={92}
        className="opacity-40 select-none"
        style={{ filter: 'brightness(0) invert(0.25) sepia(1) hue-rotate(190deg) saturate(3)' }}
      />
    </div>
  );
}
