import { SKILL_INFO, type GameMeta, type SkillId } from '@portal/shared';
import { Link } from 'react-router';
import { SpeakButton } from './ui';

/** Cartão grande de um jogo (área das crianças): toque em qualquer lugar para jogar. */
export function GameCard({ game, big }: { game: GameMeta; big?: boolean }) {
  const skills = (Object.entries(game.skills) as [SkillId, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <Link
      to={`/jogar/${game.id}`}
      className="group relative flex flex-col overflow-hidden rounded-[28px] border-4 border-white bg-paper shadow-[0_8px_0_0_rgb(42_31_74/0.12)] transition active:translate-y-1 active:shadow-none hover:-translate-y-0.5"
    >
      <div className="relative grid place-items-center" style={{ background: game.color, height: big ? 150 : 120 }}>
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #fff 0 12%, transparent 13%), radial-gradient(circle at 85% 70%, #fff 0 9%, transparent 10%)' }} />
        <span className="text-6xl drop-shadow-[0_4px_0_rgb(0_0_0/0.15)] transition group-hover:scale-110" aria-hidden>
          {game.icon}
        </span>
        <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-extrabold text-ink">
          {game.ages[0] === game.ages[1] ? `${game.ages[0]} anos` : `${game.ages[0]}+ anos`}
        </span>
        <SpeakButton text={`${game.name}. ${game.pitch}`} className="absolute top-2 right-2 !h-9 !w-9 !text-base" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="font-display text-lg leading-tight font-extrabold text-ink">{game.name}</div>
        <div className="line-clamp-2 text-xs font-semibold text-ink-2">{game.pitch}</div>
        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          {skills.map(([s]) => (
            <span key={s} className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-bold text-ink-2" title={SKILL_INFO[s].name}>
              {SKILL_INFO[s].icon} {SKILL_INFO[s].short}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
