// Mapa da aventura: um caminho pelo Cerrado para cada área (matemática, linguagem,
// idiomas, ciências...). Cada parada é um objetivo da idade, com o degrau em que a criança
// está (do servidor para a criança identificada; estimado pelos níveis do aparelho para o
// visitante). O trecho dourado é o caminho já percorrido; o Guará fica na próxima parada.
// Tocar numa parada mostra os jogos que treinam aquele objetivo.
import { GuaraHead } from '../../components/Guara';
import {
  MASTERY_INFO,
  SKILL_INFO,
  SKILLS,
  type MasteryLevel,
  type Objective,
  type SkillId,
} from '@portal/shared';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { GameArt, shade } from '../../components/icons';
import { KidHeader, NeedsPlayer } from '../../components/KidTrail';
import {
  gamesForObjective,
  objectiveLevels,
  objectivesForAge,
  useKidLearning,
  usePlayer,
} from '../../lib/adventure';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Figura e cor de cada degrau na trilha. */
const STEP: Record<MasteryLevel, { emoji: string; short: string; ring: string; bg: string }> = {
  'nao-iniciado': { emoji: '⚪', short: 'Começar', ring: '#2c3a78', bg: '#1b2550' },
  aprendendo: { emoji: '🌱', short: 'Aprendendo', ring: '#2ee59d', bg: '#14523f' },
  quase: { emoji: '🌼', short: 'Quase lá', ring: '#4cc9f0', bg: '#16496b' },
  sabe: { emoji: '⭐', short: 'Já sabe', ring: '#ffcc00', bg: '#6b5310' },
};

const ROW = 138;
const XS = [24, 50, 76, 50];
/** Áreas de conteúdo primeiro (matemática, linguagem, idiomas, ciências...), depois as habilidades. */
const AREA_ORDER: SkillId[] = [
  'matematica',
  'linguagem',
  'idiomas',
  'ciencias',
  'sociedade',
  'socioemocional',
  'artes',
  ...SKILLS.filter(
    (s) =>
      !['matematica', 'linguagem', 'idiomas', 'ciencias', 'sociedade', 'socioemocional', 'artes'].includes(s),
  ),
];
const DECOS = ['🌳', '🌾', '🪨', '🌺', '🌵', '🍄', '🌿', '🌻'];

/** Objetivos de uma área em ordem: primeiro os que vêm antes (pré-requisitos), depois pela idade. */
function ordered(list: Objective[]): Objective[] {
  const ids = new Map(list.map((o) => [o.id, o]));
  const depth = new Map<string, number>();
  const depthOf = (o: Objective, seen = new Set<string>()): number => {
    if (depth.has(o.id)) return depth.get(o.id)!;
    if (seen.has(o.id)) return 0;
    seen.add(o.id);
    const d = Math.max(0, ...(o.prereqs ?? []).map((p) => (ids.has(p) ? depthOf(ids.get(p)!, seen) + 1 : 0)));
    depth.set(o.id, d);
    return d;
  };
  return [...list].sort((a, b) => depthOf(a) - depthOf(b) || a.ages[0] - b.ages[0]);
}

export function AdventureMap() {
  const { key, age } = usePlayer();
  const learning = useKidLearning();
  const server = learning.data?.mastery;

  const areas = useMemo(() => {
    if (!age) return [];
    const objs = objectivesForAge(age);
    return AREA_ORDER.map((s) => ({
      skill: s,
      objectives: ordered(objs.filter((o) => o.skill === s)),
    })).filter((a) => a.objectives.length > 0);
  }, [age]);
  const levels = useMemo(() => (age ? objectiveLevels(key, age, server) : {}), [key, age, server]);
  const [area, setArea] = useState<SkillId | null>(null);
  const [open, setOpen] = useState<Objective | null>(null);
  const current = areas.find((a) => a.skill === area) ?? areas[0];

  if (!age) {
    return (
      <div className="min-h-dvh">
        <KidHeader emoji="🗺️" title="Mapa da aventura" />
        <NeedsPlayer />
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-12">
      <KidHeader emoji="🗺️" title="Mapa da aventura" />
      <main className="mx-auto max-w-3xl px-4 pt-4">
        {areas.length === 0 ? (
          <div className="mx-auto flex max-w-sm flex-col items-center gap-3 pt-10 text-center">
            <GuaraHead size={90} />
            <p className="font-display text-2xl text-ink">Novas trilhas chegando em breve!</p>
            <Link to="/jogos" className="btn-go !rounded-2xl !px-6 !py-3 !text-base">
              Ver os jogos
            </Link>
          </div>
        ) : (
          <>
            {/* áreas */}
            <div
              role="tablist"
              aria-label="Áreas"
              className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pt-1 pb-3"
            >
              {areas.map((a) => {
                const info = SKILL_INFO[a.skill];
                const selected = a.skill === current?.skill;
                const stars = a.objectives.filter((o) => levels[o.id] === 'sabe').length;
                return (
                  <button
                    key={a.skill}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setArea(a.skill)}
                    className={clsx(
                      'flex shrink-0 flex-col items-center gap-1 rounded-[22px] border-[3px] px-3 pt-2 pb-1.5 transition active:translate-y-1',
                      selected
                        ? '-translate-y-0.5 border-gold shadow-[0_6px_0_0_rgb(0_0_0/0.35),0_0_18px_0_rgb(255_204_0/0.35)]'
                        : 'border-white/10 shadow-[0_6px_0_0_rgb(0_0_0/0.35)] hover:-translate-y-0.5',
                    )}
                    style={{
                      background: `radial-gradient(120% 90% at 50% 10%, ${shade(info.color, 0.35)} 0%, ${shade(info.color, -0.2)} 100%)`,
                    }}
                  >
                    <span aria-hidden className="text-4xl drop-shadow-[0_3px_2px_rgb(0_0_0/0.35)]">
                      {info.icon}
                    </span>
                    <span className="font-display text-sm tracking-wide whitespace-nowrap text-white">
                      {info.short}
                    </span>
                    <span className="rounded-full bg-night/60 px-2 text-xs font-extrabold text-gold">
                      ⭐ {stars}/{a.objectives.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* legenda dos degraus */}
            <div className="mb-2 flex flex-wrap justify-center gap-2">
              {(['aprendendo', 'quase', 'sabe'] as MasteryLevel[]).map((l) => (
                <span key={l} className="chip !text-sm !font-extrabold">
                  <span aria-hidden>{STEP[l].emoji}</span> {STEP[l].short}
                </span>
              ))}
            </div>

            {current && (
              <Trail
                key={current.skill}
                objectives={current.objectives}
                levels={levels}
                age={age}
                onOpen={setOpen}
              />
            )}
          </>
        )}
      </main>
      {open && (
        <StopSheet
          objective={open}
          level={levels[open.id] ?? 'nao-iniciado'}
          age={age}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function Trail({
  objectives,
  levels,
  age,
  onOpen,
}: {
  objectives: Objective[];
  levels: Record<string, MasteryLevel>;
  age: number;
  onOpen: (o: Objective) => void;
}) {
  const top = 120;
  const pts = objectives.map((_, i) => ({ x: XS[i % XS.length]!, y: top + i * ROW }));
  const height = top + (objectives.length - 1) * ROW + 190;
  const curve = (to: number) =>
    pts
      .slice(0, to + 1)
      .map((p, i) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const a = pts[i - 1]!;
        const mid = (a.y + p.y) / 2;
        return `C ${a.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
      })
      .join(' ');
  // caminho percorrido: até a última parada já começada
  let walked = -1;
  objectives.forEach((o, i) => {
    if ((levels[o.id] ?? 'nao-iniciado') !== 'nao-iniciado') walked = i;
  });
  // o Guará fica na primeira parada que ainda não está firme
  const here = objectives.findIndex((o) => levels[o.id] !== 'sabe');

  return (
    <div className="relative mx-auto mt-2 w-full max-w-xl" style={{ height }}>
      <svg
        aria-hidden
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
      >
        <path
          d={`M 50 0 C 50 ${top / 2} ${pts[0]!.x} ${top / 2} ${pts[0]!.x} ${top}`}
          fill="none"
          stroke="#3a4aa0"
          strokeWidth={14}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity={0.6}
        />
        <path
          d={curve(pts.length - 1)}
          fill="none"
          stroke="#24306a"
          strokeWidth={22}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={curve(pts.length - 1)}
          fill="none"
          stroke="#aab4dc"
          strokeOpacity={0.45}
          strokeWidth={4}
          strokeDasharray="2 12"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {walked > 0 && (
          <path
            d={curve(walked)}
            fill="none"
            stroke="#ffcc00"
            strokeWidth={10}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* enfeites do Cerrado em volta do caminho */}
      {pts.map((p, i) => (
        <span
          key={`deco-${i}`}
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-3xl opacity-70 select-none"
          style={{
            left: `${p.x === 50 ? (i % 2 ? 10 : 90) : 100 - p.x + (p.x < 50 ? 8 : -8)}%`,
            top: p.y + 10,
          }}
        >
          {DECOS[i % DECOS.length]}
        </span>
      ))}

      {objectives.map((o, i) => {
        const level = levels[o.id] ?? 'nao-iniciado';
        const step = STEP[level];
        const game = gamesForObjective(o.id, age)[0];
        return (
          <div
            key={o.id}
            className="rise-in absolute flex w-40 -translate-x-1/2 flex-col items-center"
            style={{ left: `${pts[i]!.x}%`, top: pts[i]!.y - 46, '--d': `${i * 0.07}s` } as Vars}
          >
            {i === here && (
              <span aria-hidden className="absolute -top-11 z-[2] motion-safe:animate-float">
                <GuaraHead size={46} className="drop-shadow-[0_4px_4px_rgb(0_0_0/0.5)]" />
              </span>
            )}
            <button
              type="button"
              onClick={() => onOpen(o)}
              aria-label={`${o.title}: ${MASTERY_INFO[level].label}`}
              className={clsx(
                'relative grid h-[92px] w-[92px] place-items-center rounded-full border-[4px] transition hover:-translate-y-1 hover:scale-105 active:translate-y-1',
                'shadow-[0_7px_0_0_rgb(0_0_0/0.4)] active:shadow-none',
                level === 'nao-iniciado' && 'border-dashed',
                i === here && 'ring-4 ring-gold/40',
              )}
              style={{
                borderColor: step.ring,
                background: `radial-gradient(circle at 50% 30%, ${shade(step.bg, 0.25)}, ${step.bg})`,
              }}
            >
              {game ? <GameArt gameId={game.id} size={68} /> : <span className="text-4xl">🎲</span>}
              <span
                aria-hidden
                className={clsx(
                  'absolute -right-1 -bottom-1 grid h-9 w-9 place-items-center rounded-full border-[3px] border-night bg-night-2 text-xl',
                  level === 'sabe' && 'star-spin',
                )}
              >
                {step.emoji}
              </span>
            </button>
            <span className="mt-2 line-clamp-3 rounded-xl bg-night/75 px-2 py-0.5 text-center text-xs leading-tight font-extrabold text-ink-2 backdrop-blur-sm">
              {o.title}
            </span>
          </div>
        );
      })}

      {/* chegada */}
      <span
        aria-hidden
        className="absolute -translate-x-1/2 text-4xl"
        style={{ left: `${pts[pts.length - 1]!.x}%`, top: pts[pts.length - 1]!.y + 112 }}
      >
        🏆
      </span>
    </div>
  );
}

function StopSheet({
  objective,
  level,
  age,
  onClose,
}: {
  objective: Objective;
  level: MasteryLevel;
  age: number;
  onClose: () => void;
}) {
  const games = gamesForObjective(objective.id, age);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal
    >
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-night/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="pop-in relative w-full max-w-lg rounded-t-[30px] border-[3px] border-white/15 bg-night-2 p-5 pb-8 shadow-[0_-10px_40px_rgb(0_0_0/0.5)] sm:rounded-[30px] sm:pb-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-night-3 text-ink"
        >
          <X size={24} strokeWidth={3} />
        </button>
        <div className="mb-1 flex items-center gap-2 pr-12">
          <span aria-hidden className="text-3xl">
            {STEP[level].emoji}
          </span>
          <span className="text-sm font-extrabold text-muted">{MASTERY_INFO[level].label}</span>
        </div>
        <h2 className="mb-4 pr-6 font-display text-2xl leading-tight text-ink">{objective.title}</h2>
        <div className="flex flex-wrap justify-center gap-4">
          {games.map((g) => (
            <Link
              key={g.id}
              to={`/jogar/${g.id}`}
              className="group flex w-32 flex-col items-center gap-2 text-center"
            >
              <span
                className="grid h-28 w-28 place-items-center rounded-[28px] border-[3px] border-white/20 shadow-[0_6px_0_0_rgb(0_0_0/0.35)] transition group-hover:-translate-y-1 group-active:translate-y-1 group-active:shadow-none"
                style={{
                  background: `radial-gradient(120% 100% at 50% 0%, ${shade(g.color, 0.45)} 0%, ${g.color} 100%)`,
                }}
              >
                <GameArt gameId={g.id} size={92} className="transition group-hover:scale-110" />
              </span>
              <span className="font-display text-base leading-tight text-ink">{g.name}</span>
              <span className="rounded-full bg-go px-4 py-1 font-display text-sm text-night">Jogar!</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
