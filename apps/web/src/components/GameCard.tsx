import { SKILL_INFO, type GameMeta, type SkillId } from '@portal/shared';
import { Link } from 'react-router';
import { GameArt, shade, SkillIcon } from './icons';
import { SpeakButton } from './ui';

/** Cartão grande de um jogo (área das crianças): toque em qualquer lugar para jogar. */
export function GameCard({ game, big }: { game: GameMeta; big?: boolean }) {
  const skills = (Object.entries(game.skills) as [SkillId, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <Link to={`/jogar/${game.id}`} className="tile group relative flex flex-col overflow-hidden">
      <div
        className="relative grid place-items-center overflow-hidden"
        style={{
          background: `radial-gradient(130% 100% at 50% 0%, ${shade(game.color, 0.45)} 0%, ${shade(game.color, 0.1)} 55%, ${game.color} 100%)`,
          height: big ? 170 : 150,
        }}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 12% 80%, #fff 0 6px, transparent 7px), radial-gradient(circle at 88% 25%, #fff 0 4px, transparent 5px), radial-gradient(circle at 75% 85%, #fff 0 3px, transparent 4px), radial-gradient(circle at 20% 22%, #fff 0 3px, transparent 4px)',
          }}
        />
        <GameArt
          gameId={game.id}
          size={big ? 150 : 132}
          className="relative transition duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:rotate-[-3deg]"
        />
        <span className="absolute top-2 left-2 rounded-full bg-night/70 px-2 py-0.5 text-[11px] font-bold text-ink backdrop-blur">
          {game.ages[0] === game.ages[1] ? `${game.ages[0]} anos` : `${game.ages[0]}+ anos`}
        </span>
        <SpeakButton text={`${game.name}. ${game.pitch}`} className="absolute top-2 right-2 !h-9 !w-9" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="font-display text-base leading-tight tracking-wide text-ink">{game.name}</div>
        <div className="line-clamp-2 text-xs font-medium text-muted">{game.pitch}</div>
        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          {skills.map(([s]) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded-full bg-night-3 py-0.5 pr-2 pl-0.5 text-[11px] font-bold text-ink-2"
              title={SKILL_INFO[s].name}
            >
              <SkillIcon skill={s} size={16} /> {SKILL_INFO[s].short}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
