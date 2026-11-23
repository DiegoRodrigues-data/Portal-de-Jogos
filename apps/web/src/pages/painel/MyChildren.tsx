// Responsável: as crianças que acompanha por código (de qualquer escola).
import type { ChildDto } from '@portal/shared';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ErrorBox, PageHeader, Spinner } from '../../components/ui';
import { get } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { HeartHandshake } from 'lucide-react';
import { FamilyWeeks } from './SchoolLearning';

export function MyChildren() {
  const q = useQuery({ queryKey: ['me-children'], queryFn: () => get<ChildDto[]>('/me/children') });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorBox error={q.error} />;
  return (
    <div>
      <PageHeader
        icon={<HeartHandshake size={28} />}
        title="Meus filhos"
        sub="Crianças vinculadas com o código do responsável"
        actions={
          <Link to="/painel/conta" className="btn-ghost">
            + Vincular outra
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {q.data!.map((c) => (
          <Link
            key={c.id}
            to={`/painel/crianca/${c.id}`}
            className="card flex items-center gap-4 hover:bg-night-3"
          >
            <span className="grid h-16 w-16 place-items-center rounded-3xl bg-night-3 text-5xl">
              {c.avatar}
            </span>
            <span>
              <span className="block font-display text-2xl font-extrabold">{c.name}</span>
              <span className="text-sm font-semibold text-muted">
                {c.age} anos{c.groupName ? ` · ${c.groupName}` : ''}
              </span>
              <span className="block text-xs font-semibold text-muted">
                {c.lastPlayedAt ? `Jogou em ${fmtDate(c.lastPlayedAt)}` : 'Ainda não jogou'}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-5">
        <FamilyWeeks />
      </div>
    </div>
  );
}
