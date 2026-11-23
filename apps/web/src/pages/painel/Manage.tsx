// Gestão da escola/família: turmas (com o código das crianças), crianças (cadastro,
// lista colada de uma vez, avatar, senha de figuras, código do responsável, excluir)
// e educadores.
import {
  AVATARS,
  PIN_FIGURES,
  type ChildDto,
  type GroupDto,
  type MemberDto,
  type OrgDto,
} from '@portal/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { useState } from 'react';
import { Link } from 'react-router';
import { useOrgId } from '../../components/AdultLayout';
import { ErrorBox, PageHeader, Section, Spinner } from '../../components/ui';
import { del, get, patch, post } from '../../lib/api';
import { Lock, Settings2 } from 'lucide-react';

const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 9 }, (_, i) => thisYear - 3 - i);
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

type ChildForm = {
  name: string;
  year: number;
  month: number;
  groupId: string | null;
  avatar: string;
  pin: number[] | null;
};

function ChildEditor({
  initial,
  groups,
  onSave,
  onCancel,
  busy,
}: {
  initial: ChildForm;
  groups: GroupDto[];
  onSave: (f: ChildForm) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [f, setF] = useState(initial);
  const [pinOn, setPinOn] = useState(!!initial.pin);
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border-2 border-gold/30 bg-night-3/50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...f, pin: pinOn && f.pin?.length === 2 ? f.pin : null });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="sm:col-span-2">
          <span className="label">Primeiro nome ou apelido</span>
          <input
            className="input"
            value={f.name}
            maxLength={40}
            required
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </label>
        <label>
          <span className="label">Mês de nascimento</span>
          <select
            className="input"
            value={f.month}
            onChange={(e) => setF({ ...f, month: Number(e.target.value) })}
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Ano</span>
          <select
            className="input"
            value={f.year}
            onChange={(e) => setF({ ...f, year: Number(e.target.value) })}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y} ({thisYear - y} anos)
              </option>
            ))}
          </select>
        </label>
      </div>
      {groups.length > 1 && (
        <label>
          <span className="label">Turma</span>
          <select
            className="input"
            value={f.groupId ?? ''}
            onChange={(e) => setF({ ...f, groupId: e.target.value || null })}
          >
            <option value="">Sem turma</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div>
        <span className="label">Avatar</span>
        <div className="flex flex-wrap gap-1">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a}
              onClick={() => setF({ ...f, avatar: a })}
              className={clsx(
                'grid h-10 w-10 place-items-center rounded-xl text-2xl',
                f.avatar === a ? 'bg-gold' : 'bg-night-2',
              )}
            >
              {a}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="flex items-center gap-2 font-bold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={pinOn}
            onChange={(e) => setPinOn(e.target.checked)}
          />
          Senha de figuras (a criança toca duas figuras, em ordem, para entrar)
        </label>
        {pinOn && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-9 gap-1">
              {PIN_FIGURES.map((p, i) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setF({ ...f, pin: [...(f.pin && f.pin.length < 2 ? f.pin : []), i] })}
                  className="grid h-10 w-10 place-items-center rounded-xl bg-night-2 text-2xl"
                >
                  {p}
                </button>
              ))}
            </div>
            <span className="rounded-xl bg-night-2 px-3 py-1.5 text-2xl" aria-label="Senha escolhida">
              {f.pin?.map((i) => PIN_FIGURES[i]).join(' → ') || '—'}
            </span>
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy || (pinOn && f.pin?.length !== 2)}>
          Salvar
        </button>
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

const toBody = (f: ChildForm) => ({
  name: f.name.trim(),
  birthMonth: `${f.year}-${String(f.month).padStart(2, '0')}`,
  groupId: f.groupId,
  avatar: f.avatar,
  pin: f.pin,
});
const fromChild = (c: ChildDto): ChildForm => ({
  name: c.name,
  year: Number(c.birthMonth.slice(0, 4)),
  month: Number(c.birthMonth.slice(5)),
  groupId: c.groupId,
  avatar: c.avatar,
  pin: null,
});

/** "Ana; 2019-03" ou "Ana, 03/2019" por linha. */
function parseBulk(text: string, groupId: string | null) {
  const out: ReturnType<typeof toBody>[] = [];
  const bad: string[] = [];
  for (const line of text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)) {
    const m = /^(.+?)[;,\t]\s*(?:(\d{4})-(\d{1,2})|(\d{1,2})\/(\d{4}))\s*$/.exec(line);
    if (!m) {
      bad.push(line);
      continue;
    }
    const year = Number(m[2] ?? m[5]);
    const month = Number(m[3] ?? m[4]);
    out.push({
      name: m[1]!.trim(),
      birthMonth: `${year}-${String(month).padStart(2, '0')}`,
      groupId,
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)]!,
      pin: null,
    });
  }
  return { out, bad };
}

export function Manage() {
  const orgId = useOrgId()!;
  const qc = useQueryClient();
  const org = useQuery({ queryKey: ['org', orgId], queryFn: () => get<OrgDto>(`/orgs/${orgId}`) });
  const groups = useQuery({
    queryKey: ['groups', orgId],
    queryFn: () => get<GroupDto[]>(`/orgs/${orgId}/groups`),
  });
  const kids = useQuery({
    queryKey: ['children', orgId],
    queryFn: () => get<ChildDto[]>(`/orgs/${orgId}/children`),
  });
  const members = useQuery({
    queryKey: ['members', orgId],
    queryFn: () => get<MemberDto[]>(`/orgs/${orgId}/members`),
  });
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [groupName, setGroupName] = useState('');
  const [bulk, setBulk] = useState<string | null>(null);
  const [member, setMember] = useState({
    name: '',
    email: '',
    password: '',
    role: 'educador' as 'educador' | 'gestor',
  });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const run = async (f: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await f();
      await qc.invalidateQueries();
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (org.isLoading || groups.isLoading || kids.isLoading) return <Spinner />;
  if (org.error) return <ErrorBox error={org.error} />;
  const o = org.data!;
  const school = o.kind === 'school';
  const gs = groups.data ?? [];
  const list = (kids.data ?? []).filter((c) => !filter || c.groupId === filter);
  const defaultGroup = filter || gs[0]?.id || null;
  const blank: ChildForm = {
    name: '',
    year: thisYear - 7,
    month: 1,
    groupId: defaultGroup,
    avatar: AVATARS[0]!,
    pin: null,
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={<Settings2 size={28} />}
        title={school ? 'Turmas e crianças' : 'Crianças da família'}
        sub={o.name}
      />
      {error != null && <ErrorBox error={error} />}

      <Section
        title={school ? 'Turmas' : 'Código para as crianças entrarem'}
        aside={
          <span className="text-xs font-bold text-muted">
            a criança abre o GuaráGames, toca em “Entrar na minha turma” e digita o código
          </span>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {gs.map((g) => (
            <div key={g.id} className="rounded-2xl border-2 border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/painel/turma/${g.id}?org=${orgId}`}
                  className="font-display text-lg font-extrabold hover:text-gold"
                >
                  {g.name}
                </Link>
                <span className="text-xs font-bold text-muted">{g.children} crianças</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="rounded-xl bg-night-3 px-3 py-1 font-mono text-2xl font-extrabold tracking-[0.2em]">
                  {g.code}
                </span>
                <button
                  className="btn-ghost !px-2 !py-1 text-xs"
                  onClick={() => void navigator.clipboard?.writeText(g.code)}
                >
                  Copiar
                </button>
              </div>
              {school && (
                <div className="mt-2 flex gap-2 text-xs">
                  <button
                    className="font-bold text-ink-2 underline"
                    onClick={() => {
                      const name = prompt('Novo nome da turma', g.name);
                      if (name) void run(() => patch(`/groups/${g.id}`, { name }));
                    }}
                  >
                    Renomear
                  </button>
                  <button
                    className="font-bold text-ink-2 underline"
                    onClick={() =>
                      confirm('Gerar um código novo? O atual deixa de funcionar.') &&
                      void run(() => post(`/groups/${g.id}/new-code`))
                    }
                  >
                    Novo código
                  </button>
                  <button
                    className="font-bold text-hot underline"
                    onClick={() =>
                      confirm(`Excluir a turma ${g.name}? As crianças continuam na escola, sem turma.`) &&
                      void run(() => del(`/groups/${g.id}`))
                    }
                  >
                    Excluir
                  </button>
                </div>
              )}
            </div>
          ))}
          {school && (
            <form
              className="flex flex-col justify-center gap-2 rounded-2xl border-2 border-dashed border-line p-3"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run(() => post(`/orgs/${orgId}/groups`, { name: groupName }))) setGroupName('');
              }}
            >
              <input
                className="input"
                placeholder="Nome da nova turma (ex.: 1º ano B)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                maxLength={60}
              />
              <button className="btn-primary" disabled={!groupName.trim() || busy}>
                + Criar turma
              </button>
            </form>
          )}
        </div>
        {school && (
          <label className="mt-4 flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={o.pinRequired}
              onChange={(e) =>
                void run(() => patch(`/orgs/${orgId}`, { name: o.name, pinRequired: e.target.checked }))
              }
            />
            Exigir a senha de figuras de todas as crianças (recomendado em turmas que dividem tablets)
          </label>
        )}
      </Section>

      <Section
        title={`Crianças (${kids.data?.length ?? 0})`}
        aside={
          <div className="flex flex-wrap gap-2">
            {gs.length > 1 && (
              <select
                className="input !w-auto !py-1.5 text-sm"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filtrar por turma"
              >
                <option value="">Todas as turmas</option>
                {gs.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
            <button className="btn-ghost !py-1.5 text-sm" onClick={() => setBulk(bulk === null ? '' : null)}>
              Colar lista
            </button>
            <button className="btn-primary !py-1.5 text-sm" onClick={() => setEditing('new')}>
              + Criança
            </button>
          </div>
        }
      >
        {bulk !== null && (
          <div className="mb-4 flex flex-col gap-2 rounded-2xl border-2 border-gold/30 bg-night-3/50 p-4">
            <p className="text-sm font-semibold text-ink-2">
              Uma criança por linha: <b>Nome; AAAA-MM</b> ou <b>Nome, MM/AAAA</b> (mês e ano de nascimento).
              Entram na turma <b>{gs.find((g) => g.id === defaultGroup)?.name ?? 'sem turma'}</b>.
            </p>
            <textarea
              className="input min-h-32 font-mono text-sm"
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
              placeholder={'Ana; 2019-03\nBruno, 11/2018'}
            />
            {(() => {
              const { out, bad } = parseBulk(bulk, defaultGroup);
              return (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    className="btn-primary"
                    disabled={out.length === 0 || bad.length > 0 || busy}
                    onClick={async () =>
                      (await run(() => post(`/orgs/${orgId}/children/bulk`, { children: out }))) &&
                      setBulk(null)
                    }
                  >
                    Cadastrar {out.length}
                  </button>
                  {bad.length > 0 && (
                    <span className="text-sm font-bold text-hot">
                      Linhas sem data reconhecida: {bad.slice(0, 3).join(' · ')}
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
        )}
        {editing === 'new' && (
          <div className="mb-4">
            <ChildEditor
              initial={blank}
              groups={gs}
              busy={busy}
              onCancel={() => setEditing(null)}
              onSave={async (f) =>
                (await run(() => post(`/orgs/${orgId}/children`, toBody(f)))) && setEditing(null)
              }
            />
          </div>
        )}
        <ul className="divide-y divide-line">
          {list.map((c) =>
            editing === c.id ? (
              <li key={c.id} className="py-3">
                <ChildEditor
                  initial={fromChild(c)}
                  groups={gs}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSave={async (f) => {
                    const body = toBody(f);
                    // sem mexer na senha: só manda pin se ligou e escolheu
                    const { pin, ...rest } = body;
                    if (await run(() => patch(`/children/${c.id}`, pin ? body : rest))) setEditing(null);
                  }}
                />
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  {c.hasPin && (
                    <button
                      className="font-bold text-ink-2 underline"
                      onClick={() => void run(() => patch(`/children/${c.id}`, { pin: null }))}
                    >
                      Remover senha de figuras
                    </button>
                  )}
                  <button
                    className="font-bold text-ink-2 underline"
                    onClick={() => void run(() => post(`/children/${c.id}/guardian-code`))}
                  >
                    Novo código do responsável
                  </button>
                  <button
                    className="font-bold text-ink-2 underline"
                    onClick={() => void run(() => post(`/children/${c.id}/logout-devices`))}
                  >
                    Desconectar dos aparelhos
                  </button>
                  <button
                    className="font-bold text-hot underline"
                    onClick={() => {
                      const phrase = prompt(
                        `Excluir ${c.name} e TODAS as partidas dela(e)? Isto não pode ser desfeito. Digite EXCLUIR DEFINITIVAMENTE para confirmar.`,
                      );
                      if (phrase)
                        void run(() => del(`/children/${c.id}`, { phrase })).then(
                          (ok) => ok && setEditing(null),
                        );
                    }}
                  >
                    Excluir criança
                  </button>
                </div>
              </li>
            ) : (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="text-3xl">{c.avatar}</span>
                <Link to={`/painel/crianca/${c.id}?org=${orgId}`} className="font-extrabold hover:text-gold">
                  {c.name}
                </Link>
                <span className="text-xs font-semibold text-muted">
                  {c.age} anos{c.groupName ? ` · ${c.groupName}` : ''} · {c.sessions} partidas{' '}
                  {c.hasPin && <Lock size={12} className="inline" aria-label="senha de figuras" />}
                </span>
                {c.guardianCode && (
                  <span
                    className="text-xs font-semibold text-muted"
                    title="Entregue à família para acompanhar no painel"
                  >
                    responsável: <b className="font-mono text-ink">{c.guardianCode}</b>
                  </span>
                )}
                <button className="btn-ghost ml-auto !px-3 !py-1 text-xs" onClick={() => setEditing(c.id)}>
                  Editar
                </button>
              </li>
            ),
          )}
          {list.length === 0 && <li className="py-3 font-semibold text-muted">Nenhuma criança ainda.</li>}
        </ul>
      </Section>

      {school && (
        <Section
          title="Educadores e gestores"
          aside={
            <span className="text-xs font-bold text-muted">
              educadores veem os painéis; gestores também cadastram
            </span>
          }
        >
          <ul className="mb-4 divide-y divide-line">
            {(members.data ?? []).map((m) => (
              <li key={m.userId} className="flex flex-wrap items-center gap-2 py-2">
                <span className="font-bold">{m.name}</span>
                <span className="text-xs text-muted">{m.email}</span>
                <span className="chip">{m.role}</span>
                <button
                  className="ml-auto text-xs font-bold text-hot underline"
                  onClick={() =>
                    confirm(`Remover ${m.name} da escola?`) &&
                    void run(() => del(`/orgs/${orgId}/members/${m.userId}`))
                  }
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
          <form
            className="grid gap-2 sm:grid-cols-5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await run(() =>
                  post(`/orgs/${orgId}/members`, {
                    ...member,
                    ...(member.password ? {} : { password: undefined }),
                  }),
                )
              )
                setMember({ name: '', email: '', password: '', role: 'educador' });
            }}
          >
            <input
              className="input"
              placeholder="Nome"
              required
              value={member.name}
              onChange={(e) => setMember({ ...member, name: e.target.value })}
            />
            <input
              className="input"
              type="email"
              placeholder="E-mail"
              required
              value={member.email}
              onChange={(e) => setMember({ ...member, email: e.target.value })}
            />
            <input
              className="input"
              type="text"
              placeholder="Senha inicial (conta nova)"
              value={member.password}
              onChange={(e) => setMember({ ...member, password: e.target.value })}
            />
            <select
              className="input"
              value={member.role}
              onChange={(e) => setMember({ ...member, role: e.target.value as 'educador' })}
            >
              <option value="educador">Educador(a)</option>
              <option value="gestor">Gestor(a)</option>
            </select>
            <button className="btn-primary" disabled={busy}>
              Adicionar
            </button>
          </form>
        </Section>
      )}
    </div>
  );
}
