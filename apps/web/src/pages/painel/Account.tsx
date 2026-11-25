import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ErrorBox, PageHeader, Section } from '../../components/ui';
import { get, post, put } from '../../lib/api';
import { useSession } from '../../lib/session';
import { UserRound } from 'lucide-react';
import { TextSizeToggle } from '../../components/TextSize';

export function Account() {
  const me = useSession((s) => s.me)!;
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const run = async (f: () => Promise<void>) => {
    setError(null);
    setMsg(null);
    try {
      await f();
    } catch (e) {
      setError(e);
    }
  };
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader icon={<UserRound size={28} />} title={me.name} sub={me.email} />
      {msg && <div className="rounded-2xl bg-go/10 p-3 font-bold text-go">{msg}</div>}
      {error != null && <ErrorBox error={error} />}
      <Section title="Acompanhar uma criança">
        <p className="mb-3 text-sm font-semibold text-muted">
          A escola entrega um código de 8 letras para cada criança. Com ele, você vê o relatório dela aqui.
        </p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const r = await post<{ name: string }>('/me/children/link', { code });
              await useSession.getState().bootstrap();
              setCode('');
              setMsg(`${r.name} vinculada(o)!`);
              navigate('/painel/meus-filhos');
            });
          }}
        >
          <input
            className="input font-mono tracking-widest uppercase"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CÓDIGO"
            aria-label="Código do responsável"
            maxLength={12}
          />
          <button className="btn-primary" disabled={code.length < 4}>
            Vincular
          </button>
        </form>
      </Section>
      <Section title="Tamanho da letra">
        <div className="flex items-center gap-3 text-sm font-semibold text-ink-2">
          <TextSizeToggle /> Letra maior no portal e nos jogos (vale neste aparelho).
        </div>
      </Section>
      <Section title="Resumo semanal por e-mail">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5"
            checked={me.weeklyEmail}
            onChange={(e) =>
              void run(async () => {
                await put('/me/prefs', { weeklyEmail: e.target.checked });
                await useSession.getState().bootstrap();
                setMsg(
                  e.target.checked
                    ? 'Combinado: você vai receber o resumo da semana.'
                    : 'Resumo semanal desligado.',
                );
              })
            }
          />
          <span className="text-sm font-semibold text-ink-2">
            Quero receber, toda segunda-feira, o resumo da semana de cada criança que acompanho: dias que
            brincou, conquistas e uma sugestão para fazer em casa. O e-mail é o mesmo resumo que aparece em
            Meus filhos.
          </span>
        </label>
        <div className="mt-3">
          <button
            className="btn-ghost"
            onClick={() =>
              void run(async () =>
                setPreview(
                  preview ? null : await get<{ subject: string; html: string }>('/me/weekly-email/preview'),
                ),
              )
            }
          >
            {preview ? 'Fechar o exemplo' : 'Ver como fica o e-mail desta semana'}
          </button>
        </div>
        {preview && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-line">
            <div className="bg-night-3 px-3 py-2 text-sm font-bold">{preview.subject}</div>
            {/* sem scripts nem links ativos: é só para ver */}
            <iframe
              title="Exemplo do e-mail"
              sandbox=""
              srcDoc={preview.html}
              className="h-[520px] w-full bg-white"
            />
          </div>
        )}
      </Section>
      <Section title="Trocar senha">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await put('/auth/password', pw);
              setPw({ currentPassword: '', newPassword: '' });
              setMsg('Senha trocada. As outras sessões foram encerradas.');
            });
          }}
        >
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            placeholder="Senha atual"
            aria-label="Senha atual"
            value={pw.currentPassword}
            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
          />
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            placeholder="Nova senha (8+)"
            aria-label="Nova senha, com 8 ou mais caracteres"
            minLength={8}
            value={pw.newPassword}
            onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
          />
          <button className="btn-primary self-start">Trocar senha</button>
        </form>
      </Section>
    </div>
  );
}
