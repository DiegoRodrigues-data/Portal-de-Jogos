// "Como ler este painel": os termos em linguagem simples, para gestores, professores e famílias.
import { MASTERY_INFO, MASTERY_LEVELS } from '@portal/shared';
import { BookOpenText } from 'lucide-react';
import { MasteryBadge } from '../../components/learning';
import { PageHeader, Section } from '../../components/ui';

export function Guide() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader
        icon={<BookOpenText size={28} />}
        title="Como ler este painel"
        sub="Em um minuto, o que cada parte quer dizer"
      />
      <Section title="Os degraus de cada conteúdo">
        <ul className="flex flex-col gap-3">
          {MASTERY_LEVELS.map((l) => (
            <li key={l} className="flex items-start gap-3">
              <MasteryBadge level={l} />
              <span className="text-sm font-semibold text-ink-2">{MASTERY_INFO[l].about}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-semibold text-muted">
          "Já sabe" só aparece quando a criança acerta sem dica em pelo menos dois dias diferentes — assim
          sabemos que ela lembrou, e não só que acabou de ver. Se faz muito tempo que não pratica, aparece
          "relembrar".
        </p>
      </Section>
      <Section title="O que é cada parte">
        <dl className="flex flex-col gap-3 text-sm">
          {[
            ['Frase do alto', 'Resume o que a criança já sabe e o que está aprendendo agora.'],
            [
              'Para praticar',
              'Um conteúdo perto de virar "já sabe", com uma atividade de 5 minutos sem tela e os jogos que treinam.',
            ],
            ['Resumo da semana', 'Dias em que brincou, tempo de tela, conquistas e o que fazer em casa.'],
            [
              'Enganos que se repetem',
              'Respostas erradas que mostram um engano específico (ex.: contar um objeto duas vezes), com a dica de como ajudar.',
            ],
            [
              'Habilidades de jogo (0 a 100)',
              'Como a criança joga (atenção, agilidade, memória...). 50 é o esperado para a idade. Não é nota de escola.',
            ],
            [
              'Grupos de reforço',
              'Crianças da turma no mesmo ponto do mesmo conteúdo, para trabalhar juntas.',
            ],
            [
              'Objetivos da BNCC',
              'Cada conteúdo do portal está ligado a uma habilidade da Base Nacional Comum Curricular.',
            ],
          ].map(([t, d]) => (
            <div key={t}>
              <dt className="font-extrabold text-ink">{t}</dt>
              <dd className="font-semibold text-ink-2">{d}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Cuidados">
        <ul className="ml-5 list-disc space-y-1 text-sm font-semibold text-ink-2">
          <li>O painel não compara crianças em ranking: cada uma é comparada com ela mesma.</li>
          <li>Com poucos dados, ele diz "ainda estamos conhecendo" em vez de mostrar uma nota.</li>
          <li>Partidas jogadas tocando ao acaso ficam de fora.</li>
          <li>
            Professor: use "combina / sabe menos / sabe mais" quando o degrau não bater com o que você vê.
          </li>
        </ul>
      </Section>
    </div>
  );
}
