// Vitrine dos jogos: filtro por idade (começa na idade de quem joga) e por habilidade.
import { AGES, PLAYABLE_GAMES as GAMES, SKILL_INFO, SKILLS, type SkillId } from '@portal/shared';
import clsx from 'clsx';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { GameCard } from '../../components/GameCard';
import { Brand } from '../../components/Guara';
import { playerAge, useKid } from '../../lib/kid';
import { flush, recentGames } from '../../lib/telemetry';
import { School } from 'lucide-react';
import { TextSizeToggle } from '../../components/TextSize';
import { CategoryCarousel, type Category } from '../../components/CategoryCarousel';
import { TrailLinks } from '../../components/KidTrail';
import { SpeakButton } from '../../components/ui';

export function Games() {
  const kid = useKid();
  const myAge = playerAge(kid);
  const [age, setAge] = useState<number | null>(myAge);
  const [skill, setSkill] = useState<SkillId | null>(null);
  const navigate = useNavigate();
  useEffect(() => void flush(), []);

  // Categorias do carrossel: "Tudo" e cada habilidade, com os jogos da idade escolhida
  // (os mais fortes na habilidade primeiro).
  const categories = useMemo<Category[]>(() => {
    const forAge = GAMES.filter((g) => age === null || (age >= g.ages[0] && age <= g.ages[1])).sort(
      (a, b) => a.ages[0] - b.ages[0],
    );
    const all: Category = {
      id: null,
      label: 'Tudo',
      color: '#ffb300',
      background: `radial-gradient(90% 70% at 50% 30%, rgb(255 255 255 / 0.35), transparent 70%), linear-gradient(135deg, ${['memoria', 'atencao', 'logica', 'agilidade', 'coordenacao'].map((s) => SKILL_INFO[s as SkillId].color).join(', ')})`,
      games: forAge,
    };
    const bySkill = SKILLS.filter((s) => GAMES.some((g) => (g.skills[s] ?? 0) >= 0.5)).map((s) => ({
      id: s,
      label: SKILL_INFO[s].short,
      color: SKILL_INFO[s].color,
      games: forAge
        .filter((g) => (g.skills[s] ?? 0) >= 0.5)
        .sort((a, b) => (b.skills[s] ?? 0) - (a.skills[s] ?? 0)),
    }));
    return [all, ...bySkill];
  }, [age]);
  const list = categories.find((c) => c.id === skill)?.games ?? [];
  const recent = useMemo(() => {
    const ids = [...new Set(recentGames().map((r) => r.gameId))].slice(0, 4);
    return ids.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is (typeof GAMES)[number] => !!g);
  }, []);
  const title = skill
    ? `Jogos de ${SKILL_INFO[skill].short.toLowerCase()}`
    : age
      ? `Jogos para ${age} anos`
      : 'Todos os jogos';

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-10 border-b border-line/70 bg-night/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button onClick={() => navigate('/')} className="flex items-center gap-2" aria-label="Início">
            <Brand size="lg" />
          </button>
          <div className="ml-auto flex items-center gap-2">
            <TextSizeToggle />
            {kid.current ? (
              <span className="flex items-center gap-2 rounded-full border-2 border-line bg-night-2 py-1 pr-3 pl-1 font-extrabold">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-night-3 text-xl">
                  {kid.current.kid.avatar}
                </span>
                {kid.current.kid.name}
              </span>
            ) : (
              <Link to="/turma" className="btn-ghost !py-1.5 text-xs whitespace-nowrap">
                <School size={16} /> <span className="sm:hidden">Turma</span>
                <span className="hidden sm:inline">Entrar na turma</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-4">
        <div className="no-scrollbar -mx-4 mb-1 flex items-center gap-2 overflow-x-auto px-4 py-1">
          <span className="mr-1 shrink-0 text-sm font-extrabold text-muted">Idade</span>
          <button
            onClick={() => setAge(null)}
            className={clsx(
              'shrink-0 rounded-full px-3 py-1.5 text-sm font-extrabold',
              age === null ? 'bg-ink text-white' : 'bg-night-2 text-ink-2',
            )}
          >
            Todas
          </button>
          {AGES.map((a) => (
            <button
              key={a}
              onClick={() => setAge(a)}
              className={clsx(
                'h-11 min-w-11 shrink-0 rounded-full px-2 text-base font-extrabold',
                age === a ? 'bg-gold text-night' : 'bg-night-2 text-ink-2',
              )}
            >
              {a}
            </button>
          ))}
        </div>
        {myAge && <TrailLinks className="mt-2 mb-1" />}
        <CategoryCarousel categories={categories} value={skill} onChange={setSkill} />
        {recent.length > 0 && !skill && (
          <section className="mb-6">
            <h2 className="mb-2 font-display text-xl font-extrabold">Jogue de novo</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {recent.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          </section>
        )}
        <h2 className="mb-2 flex items-center gap-2 font-display text-xl font-extrabold">
          {title}
          <SpeakButton text={skill ? `${title}. ${SKILL_INFO[skill].about}` : title} className="!h-8 !w-8" />
        </h2>
        {list.length === 0 ? (
          <p className="card text-center font-bold text-muted">
            Ainda não temos jogos desta habilidade para esta idade. Em breve!
          </p>
        ) : (
          // a grade renasce a cada troca de categoria, com os cartões entrando um a um
          <div
            key={`${skill ?? 'tudo'}-${age ?? 'todas'}`}
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          >
            {list.map((g, i) => (
              <div
                key={g.id}
                className="motion-safe:animate-pop"
                style={{ animationDelay: `${Math.min(i, 12) * 45}ms`, animationFillMode: 'both' }}
              >
                <GameCard game={g} />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
