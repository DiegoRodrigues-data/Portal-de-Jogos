// Privacidade (dados de crianças: LGPD, art. 14) e Sobre.
import { GAMES, SKILL_INFO, SKILLS } from '@portal/shared';
import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { errorMessage, post } from '../lib/api';
import { Brand } from '../components/Guara';

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh px-4 py-8">
      <article className="card mx-auto max-w-3xl">
        <Link to="/" className="mb-4 flex items-center gap-2">
          <Brand size="lg" />
        </Link>
        <h1 className="mb-4 font-display text-3xl font-extrabold">{title}</h1>
        <div className="flex flex-col gap-3 text-[15px] leading-relaxed font-semibold text-ink-2 [&_h2]:mt-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc">
          {children}
        </div>
      </article>
    </div>
  );
}

export function Privacy() {
  return (
    <Page title="Privacidade">
      <p>
        O GuaráGames foi feito para crianças. Por isso coletamos o mínimo e só para mostrar a escolas e
        famílias como cada criança está indo.
      </p>
      <h2>O que guardamos da criança</h2>
      <ul>
        <li>
          Primeiro nome ou apelido, mês e ano de nascimento (para a idade) e um avatar de bichinho. Nada de
          sobrenome, foto, documento, e-mail ou localização.
        </li>
        <li>
          As partidas: jogo, data, duração, pontos, nível, acertos e erros. É com isso que calculamos as
          habilidades.
        </li>
        <li>
          Nos jogos de conteúdo, cada resposta: o conteúdo (ligado a um objetivo da BNCC), se acertou de
          primeira, quantas tentativas, o tempo até responder, se usou dica e o tipo de engano. As respostas
          ficam guardadas por 12 meses; depois só fica o resumo do que a criança já sabe.
        </li>
        <li>No fim de alguns jogos, a resposta da criança a "como foi?" (fácil, mais ou menos, difícil).</li>
        <li>
          Anotações que a equipe da escola faz na ficha da criança (a família não vê) e o limite diário de
          jogo combinado com a escola ou a família.
        </li>
        <li>
          Quem joga sem entrar na turma (visitante) só informa a idade; as partidas não ficam ligadas a
          ninguém.
        </li>
      </ul>
      <h2>Quem cadastra e quem vê</h2>
      <ul>
        <li>
          As crianças são cadastradas por um adulto: a escola (com a autorização das famílias) ou o próprio
          responsável, conforme a LGPD (art. 14).
        </li>
        <li>
          Gestores e educadores veem as crianças da escola; responsáveis veem só as crianças vinculadas a eles
          pelo código que a escola entrega.
        </li>
        <li>Não há anúncios, chat, nem venda ou compartilhamento de dados com terceiros.</li>
      </ul>
      <h2>Direitos</h2>
      <ul>
        <li>
          O resumo semanal por e-mail só vai para o adulto que pediu, e cada e-mail traz o link para parar de
          receber.
        </li>
        <li>
          O relatório de cada criança tem o botão “Baixar dados” (partidas, respostas, domínio e conquistas;
          para a equipe da escola, também as anotações).
        </li>
        <li>
          A gestão pode excluir a criança, o que apaga também todas as partidas, respostas e anotações dela,
          na hora.
        </li>
        <li>
          No aparelho ficam a fila de partidas ainda não enviadas, quem está jogando, o nível e a revisão de
          cada jogo, a missão do dia e as figurinhas (apague com “trocar de criança” ou limpando os dados do
          navegador).
        </li>
        <li>
          O resumo semanal por e-mail só é enviado a quem marcar que quer recebê-lo, e pode ser desligado a
          qualquer momento.
        </li>
      </ul>
    </Page>
  );
}

export function About() {
  return (
    <Page title="Sobre o GuaráGames">
      <p>
        Portal de jogos para crianças de 4 a 10 anos que funciona no computador, no tablet e no celular. São{' '}
        {GAMES.length} jogos casuais, educativos e de aprendizagem, e cada partida vira telemetria: o painel
        mostra a escolas e famílias os pontos fortes de cada criança e o que vale praticar.
      </p>
      <h2>Habilidades acompanhadas</h2>
      <ul>
        {SKILLS.map((s) => (
          <li key={s}>
            <b>{SKILL_INFO[s].name}</b>: {SKILL_INFO[s].about}
          </li>
        ))}
      </ul>
      <h2>Como a nota é calculada</h2>
      <p>
        Cada jogo tem uma métrica principal (pontos, tempo ou distância). A partida é comparada com o esperado
        para a idade e, quando já há partidas suficientes de outras crianças da mesma faixa etária, com a
        distribuição real delas. A precisão (acertos contra erros) também conta. A nota de cada habilidade é a
        média ponderada das partidas dos jogos que a treinam, com as recentes pesando mais. É um indicador
        para conversar e planejar, não um diagnóstico.
      </p>
    </Page>
  );
}

/** Link "parar de receber" do resumo semanal: confirma com um botão (leitores de link só abrem a página). */
export function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get('t') ?? '';
  const [state, setState] = useState<'ask' | 'busy' | 'done' | { error: string }>('ask');
  const stop = async () => {
    setState('busy');
    try {
      await post('/email/unsubscribe', { t: token });
      setState('done');
    } catch (e) {
      setState({ error: errorMessage(e) });
    }
  };
  return (
    <Page title="Resumo semanal por e-mail">
      {state === 'done' ? (
        <p>
          Pronto: você não vai mais receber o resumo da semana. O resumo continua no painel, em Meus filhos, e
          dá para ligar de novo em{' '}
          <Link to="/painel/conta" className="text-gold underline">
            Minha conta
          </Link>
          .
        </p>
      ) : (
        <>
          <p>
            Quer parar de receber, toda segunda-feira, o resumo da semana das crianças que você acompanha?
          </p>
          {typeof state === 'object' && <p className="font-bold text-hot">{state.error}</p>}
          <div>
            <button className="btn-primary" disabled={!token || state === 'busy'} onClick={() => void stop()}>
              Parar de receber
            </button>
          </div>
        </>
      )}
    </Page>
  );
}
