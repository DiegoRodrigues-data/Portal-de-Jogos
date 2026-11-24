// Carrossel de categorias da vitrine: cada habilidade é um cartão colorido com um leque de
// ilustrações dos seus jogos. "Tudo" vem primeiro e começa escolhido. Deslize com o dedo,
// use as setas (mouse) ou as setas do teclado; o cartão escolhido sobe, ganha a borda
// dourada, abre o leque e vai para o meio.
import type { GameMeta, SkillId } from '@portal/shared';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { GuaraHead } from './Guara';
import { GameArt, shade, SkillIcon } from './icons';

/** `background` substitui o degradê da cor ("Tudo" usa as cores de todas as habilidades). */
export type Category = {
  id: SkillId | null;
  label: string;
  color: string;
  background?: string;
  games: GameMeta[];
};

const keyOf = (id: SkillId | null) => id ?? 'tudo';

export function CategoryCarousel({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: SkillId | null;
  onChange: (id: SkillId | null) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const updateEdges = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useLayoutEffect(() => {
    updateEdges();
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateEdges, categories.length]);

  // Leva o cartão escolhido para o meio (só na horizontal: a página não pula).
  const first = useRef(true);
  useEffect(() => {
    const el = scroller.current;
    const btn = el?.querySelector<HTMLElement>(`[data-cat="${keyOf(value)}"]`);
    if (!el || !btn) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({
      left: btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2,
      behavior: first.current || reduce ? 'auto' : 'smooth',
    });
    first.current = false;
  }, [value]);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: 'smooth' });
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const i = categories.findIndex((c) => c.id === value);
    let next = step ? i + step : e.key === 'Home' ? 0 : e.key === 'End' ? categories.length - 1 : -1;
    if (next < 0 && !step) return;
    next = Math.max(0, Math.min(categories.length - 1, next));
    e.preventDefault();
    const cat = categories[next];
    onChange(cat.id);
    scroller.current
      ?.querySelector<HTMLElement>(`[data-cat="${keyOf(cat.id)}"]`)
      ?.focus({ preventScroll: true });
  };

  const fade = `linear-gradient(90deg, ${edges.start ? '#000' : 'transparent'} 0, #000 40px, #000 calc(100% - 40px), ${edges.end ? '#000' : 'transparent'} 100%)`;

  return (
    <div className="relative -mx-4 mb-5">
      <div
        ref={scroller}
        role="radiogroup"
        aria-label="Tipo de jogo"
        onScroll={updateEdges}
        onKeyDown={onKey}
        className="no-scrollbar relative flex snap-x snap-proximity gap-3 overflow-x-auto px-4 pt-3 pb-4 sm:gap-4"
        style={{ maskImage: fade, WebkitMaskImage: fade }}
      >
        {categories.map((c) => (
          <CategoryTile key={keyOf(c.id)} cat={c} selected={c.id === value} onSelect={() => onChange(c.id)} />
        ))}
      </div>
      <Arrow side="left" hidden={edges.start} onClick={() => page(-1)} />
      <Arrow side="right" hidden={edges.end} onClick={() => page(1)} />
    </div>
  );
}

function Arrow({ side, hidden, onClick }: { side: 'left' | 'right'; hidden: boolean; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={side === 'left' ? 'Ver anteriores' : 'Ver mais'}
      onClick={onClick}
      className={clsx(
        'absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border-2 border-gold/70 bg-night-2/95 text-gold shadow-[0_4px_0_0_rgb(0_0_0/0.4)] transition hover:scale-110 active:translate-y-[calc(-50%+2px)] active:shadow-none pointer-fine:grid',
        side === 'left' ? 'left-1' : 'right-1',
        hidden && 'pointer-events-none !opacity-0',
      )}
    >
      <Icon size={28} strokeWidth={3} />
    </button>
  );
}

/** Posições do leque (fechado → aberto quando o cartão está escolhido ou sob o mouse). */
const FAN = [
  { closed: 'translate(-30px, 8px) rotate(-14deg)', open: 'translate(-42px, 4px) rotate(-20deg)' },
  { closed: 'translate(30px, 8px) rotate(14deg)', open: 'translate(42px, 4px) rotate(20deg)' },
];

function CategoryTile({
  cat,
  selected,
  onSelect,
}: {
  cat: Category;
  selected: boolean;
  onSelect: () => void;
}) {
  const count = cat.games.length;
  const empty = count === 0;
  const sides = cat.games.slice(cat.id ? 1 : 0, cat.id ? 3 : 2);
  const center = cat.id ? cat.games[0] : null;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${cat.label}: ${count} ${count === 1 ? 'jogo' : 'jogos'}`}
      tabIndex={selected ? 0 : -1}
      data-cat={keyOf(cat.id)}
      onClick={onSelect}
      className={clsx(
        'group relative flex h-[10.5rem] w-[8.625rem] shrink-0 snap-center flex-col overflow-hidden rounded-[26px] border-[3px] text-left transition duration-300 ease-[cubic-bezier(0.2,1.4,0.4,1)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-[11.25rem] sm:w-[9.5rem]',
        'shadow-[0_8px_0_0_rgb(0_0_0/0.35)] active:translate-y-1 active:shadow-none',
        selected
          ? 'z-[1] -translate-y-1.5 scale-[1.06] border-gold shadow-[0_10px_0_0_rgb(0_0_0/0.35),0_0_24px_0_rgb(255_204_0/0.45)]'
          : 'border-white/10 hover:-translate-y-1',
        empty && !selected && 'opacity-50 saturate-50',
      )}
      style={{
        background:
          cat.background ??
          `radial-gradient(120% 90% at 50% 10%, ${shade(cat.color, 0.42)} 0%, ${shade(cat.color, 0.05)} 60%, ${shade(cat.color, -0.25)} 100%)`,
      }}
    >
      <span
        aria-hidden
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 14% 18%, #fff 0 3px, transparent 4px), radial-gradient(circle at 86% 58%, #fff 0 4px, transparent 5px), radial-gradient(circle at 22% 66%, #fff 0 2px, transparent 3px)',
        }}
      />
      {/* leque de ilustrações */}
      <span aria-hidden className="relative block h-[112px] sm:h-[122px]">
        {sides.map((g, i) => (
          <span
            key={g.id}
            className={clsx(
              'absolute top-3 left-1/2 -ml-[34px] transition-transform duration-300 ease-[cubic-bezier(0.2,1.4,0.4,1)]',
              selected
                ? '[transform:var(--open)]'
                : '[transform:var(--closed)] group-hover:[transform:var(--open)]',
            )}
            style={{ ['--closed' as string]: FAN[i].closed, ['--open' as string]: FAN[i].open }}
          >
            <GameArt gameId={g.id} size={68} />
          </span>
        ))}
        <span
          className={clsx(
            'absolute top-2 left-1/2 -ml-[42px] transition-transform duration-300 ease-[cubic-bezier(0.2,1.4,0.4,1)] group-hover:-translate-y-1.5',
            selected && 'motion-safe:animate-float',
          )}
        >
          {center ? (
            <GameArt gameId={center.id} size={84} />
          ) : (
            <GuaraHead size={70} className="mt-2 ml-[7px] drop-shadow-[0_6px_6px_rgb(0_0_0/0.35)]" />
          )}
        </span>
      </span>
      <span className="absolute top-2 right-2 grid h-7 min-w-7 place-items-center rounded-full bg-night/75 px-1.5 text-xs font-extrabold text-white backdrop-blur">
        {count}
      </span>
      <span className="relative mt-auto flex items-center gap-1 bg-night/70 px-1.5 py-2 backdrop-blur-sm sm:gap-1.5 sm:px-2">
        {cat.id ? (
          <SkillIcon skill={cat.id} size={20} />
        ) : (
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold text-xs text-night">
            ★
          </span>
        )}
        <span className="truncate font-display text-[12px] leading-none text-white sm:text-sm sm:tracking-wide">
          {cat.label}
        </span>
      </span>
    </button>
  );
}
