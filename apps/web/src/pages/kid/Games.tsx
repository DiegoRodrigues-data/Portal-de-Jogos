// Vitrine dos jogos: filtro por idade (começa na idade de quem joga) e por habilidade.
import { AGES, GAMES, SKILL_INFO, SKILLS, type SkillId } from '@portal/shared';
import clsx from 'clsx';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { GameCard } from '../../components/GameCard';
import { Brand } from '../../components/Guara';
import { playerAge, useKid } from '../../lib/kid';
import { flush, recentGames } from '../../lib/telemetry';
import { School, Sparkles } from 'lucide-react';
import { SkillIcon } from '../../components/icons';

export function Games() {
  const kid = useKid();
  const myAge = playerAge(kid);
  const [age, setAge] = useState<number | null>(myAge);
  const [skill, setSkill] = useState<SkillId | null>(null);
  const navigate = useNavigate();
  useEffect(() => void flush(), []);

  const list = useMemo(
    () =>
      GAMES.filter((g) => (age === null || (age >= g.ages[0] && age <= g.ages[1])) && (!skill || (g.skills[skill] ?? 0) >= 0.5)).sort(
        (a, b) => (skill ? (b.skills[skill] ?? 0) - (a.skills[skill] ?? 0) : a.ages[0] - b.ages[0]),
      ),
    [age, skill],
  );
  const recent = useMemo(() => {
    const ids = [...new Set(recentGames().map((r) => r.gameId))].slice(0, 4);
    return ids.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is (typeof GAMES)[number] => !!g);
  }, []);
  const usedSkills = SKILLS.filter((s) => GAMES.some((g) => (g.skills[s] ?? 0) >= 0.5));

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-10 border-b border-line/70 bg-night/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button onClick={() => navigate('/')} className="flex items-center gap-2" aria-label="Início">
            <Brand size="lg" />
          </button>
          <div className="ml-auto flex items-center gap-2">
            {kid.current ? (
              <span className="flex items-center gap-2 rounded-full border-2 border-line bg-night-2 py-1 pr-3 pl-1 font-extrabold">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-night-3 text-xl">{kid.current.kid.avatar}</span>
                {kid.current.kid.name}
              </span>
            ) : (
              <Link to="/turma" className="btn-ghost !py-1.5 text-xs">
                <School size={16} /> Entrar na turma
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-extrabold text-muted">Idade</span>
          <button onClick={() => setAge(null)} className={clsx('rounded-full px-3 py-1.5 text-sm font-extrabold', age === null ? 'bg-ink text-white' : 'bg-night-2 text-ink-2')}>
            Todas
          </button>
          {AGES.map((a) => (
            <button key={a} onClick={() => setAge(a)} className={clsx('h-9 min-w-9 rounded-full px-2 text-sm font-extrabold', age === a ? 'bg-gold text-night' : 'bg-night-2 text-ink-2')}>
              {a}
            </button>
          ))}
        </div>
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setSkill(null)} className={clsx('flex shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3 py-2 text-sm font-extrabold', !skill ? 'border-gold bg-gold text-night' : 'border-line bg-night-2 text-ink-2')}>
            <Sparkles size={16} /> Tudo
          </button>
          {usedSkills.map((s) => (
            <button
              key={s}
              onClick={() => setSkill(skill === s ? null : s)}
              className={clsx('flex shrink-0 items-center gap-1.5 rounded-2xl border-2 py-1.5 pr-3 pl-1.5 text-sm font-extrabold whitespace-nowrap', skill === s ? 'border-gold bg-gold text-night' : 'border-line bg-night-2 text-ink-2')}
            >
              <SkillIcon skill={s} size={20} /> {SKILL_INFO[s].short}
            </button>
          ))}
        </div>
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
        <h2 className="mb-2 font-display text-xl font-extrabold">{skill ? `Jogos de ${SKILL_INFO[skill].short.toLowerCase()}` : age ? `Jogos para ${age} anos` : 'Todos os jogos'}</h2>
        {list.length === 0 ? (
          <p className="card text-center font-bold text-muted">Ainda não temos jogos desta habilidade para esta idade. Em breve!</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
