# Piloto, teste de uso e teste em aparelhos

Roteiros para as etapas do ROADMAP que dependem de gente de verdade: o piloto com turmas (Fase 11), o teste de
uso dos painéis (Fase 12) e o teste em celular e tablet (Fase 5). O portal já tem o que cada etapa precisa medir;
aqui fica como conduzir e onde ler o resultado.

## 1. Piloto com 1 ou 2 turmas (validar o domínio calculado)

**Pergunta:** o degrau que o portal calcula ("aprendendo", "quase lá", "já sabe") combina com o que a professora
vê em sala?

1. **Preparar (1 dia).** Na produção, a gestora cria a escola, as turmas e as crianças (nome e mês de
   nascimento); imprime as fichas de entrada da turma e os códigos de responsável para as famílias.
2. **Jogar (4 a 6 semanas).** 2 ou 3 vezes por semana, 15 minutos por criança, de preferência com a "Missão do
   dia". A professora pode criar tarefas com os conteúdos que está trabalhando.
3. **Avaliar (semana 4 em diante).** Na página de cada criança, em cada conteúdo do mapa por área, a professora
   toca em **Combina**, **Sabe menos** ou **Sabe mais**. Meta: 5 a 8 conteúdos por criança, os que ela conhece
   bem. O portal guarda o degrau que o painel mostrava na hora da resposta.
4. **Ler o resultado.** Administração → **"Piloto: o painel combina com a professora?"**: a porcentagem que
   combina, por degrau, por conteúdo (do que menos combina) e por escola.
   - **70 % ou mais combina:** o cálculo está bom para levar a mais escolas.
   - **"Sabe menos" concentrado em "já sabe":** o portal promove cedo demais; aumente a exigência em
     `packages/shared/src/learn/mastery.ts` (janela `MASTERY_WINDOW`, acertos sem dica, dias diferentes).
   - **"Sabe mais" concentrado em "aprendendo":** os itens podem estar difíceis para a idade, ou a criança chuta
     no começo da partida; confira os itens do conteúdo em `docs/revisao-pedagogica/itens.csv`.
   - **Um conteúdo com muito desacordo:** quase sempre é o jogo (item ambíguo, opção errada que também serve)
     ou o objetivo mal dito; leve ao pedagogo(a).
5. **Calibrar o catálogo (depois de 2 a 4 semanas de partidas).** Administração → "Calibrar o catálogo" mostra
   a mediana real de cada jogo por faixa etária; copie a sugestão para o `prior` da ficha em
   `packages/shared/src/catalog*.ts`.

## 2. Teste de uso dos painéis (5 gestores, 5 professores, 5 famílias)

**Pergunta:** em 1 minuto, a pessoa diz um ponto forte e uma coisa a praticar da criança?

- **Ambiente:** o de apresentação (`SEED_DEMO=true`, separado da produção), com os logins da demonstração do
  `README.md`. Família: `familia@guaragames.local`; professor: `educadora@guaragames.local`; gestão:
  `gestor@gestor.com`.
- **Sessão (15 min por pessoa, um de cada vez):**
  1. Sem explicar nada, entregue o celular (famílias) ou o computador (escola) já no painel.
  2. Peça, com o relógio rodando: _"Me diga uma coisa em que a criança vai bem e uma que ela precisa praticar."_
     (professor: _"Quem da turma precisa de ajuda em quê?"_; gestor: _"Qual turma está usando menos?"_). Anote o
     tempo e se acertou.
  3. Peça para achar uma atividade para fazer com a criança (família) ou montar uma tarefa (professor).
  4. Pergunte o que foi difícil e que palavra não entendeu. Não ajude durante as tarefas.
- **Anotar** (uma linha por pessoa): perfil, aparelho, tempo da tarefa 2, acertou (sim/não/parcial), onde travou,
  palavras que não entendeu.
- **Critério:** pelo menos 4 de 5 em cada grupo acertam em até 1 minuto. Onde travar, mude a tela e teste de novo
  com outras pessoas.

## 3. Teste em celular e tablet de verdade

O Playwright (`pnpm test:e2e`) roda num celular simulado; falta o toque de verdade. Num celular Android, num
iPhone e num tablet, em pé e deitado:

- [ ] Entrar pela turma (figuras grandes, senha de figuras) e como visitante
- [ ] Tela cheia, girar o aparelho, botão de sair do jogo e voltar
- [ ] Um jogo de cada molde (lista em `/jogar/laboratorio`): tocar, arrastar e soltar, ligar pares, traçar com o
      dedo, teclado da tela, robô, pintar
- [ ] Jogos de arcade com os botões de toque (cruz direcional, toque longo, segurar e soltar)
- [ ] Som e música (e o mudo), inclusive depois de bloquear e desbloquear o aparelho
- [ ] Partida jogada sem internet chega ao painel quando a internet volta
- [ ] Painel da família no celular: resumo da semana, página da criança, ficha para imprimir
- [ ] Página inicial no "Adicionar à tela inicial"
