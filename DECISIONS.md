# Decisões, riscos e pendências

## Decisões de arquitetura

| Tema                  | Escolha                                                                                                                                                                                 | Motivo                                                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Nome e mascote        | **GuaráGames**, em homenagem ao lobo-guará; o mascote é o Guará, um lobo-guará cartoon                                                                                                  | Pedido do usuário                                                                                                         |
| Visual                | Design system do Peão Brabo (../Xadrez): tema noturno, destaque dourado, Russo One + Inter, ícones lucide; jogos e habilidades com selos de ícone em gradiente (`components/icons.tsx`) | Pedido do usuário: mesma identidade e iconografia profissional                                                            |
| Base do projeto       | Mesmos padrões do Xadrez: monorepo pnpm + Turbo, Fastify + Drizzle, PGlite em dev, React + Tailwind 4, Dokploy                                                                          | Pedido do usuário; reaproveita o que já foi provado em produção                                                           |
| Jogos                 | Os 23 do `Char/Mini_Jogos`, com os motores intactos e uma camada de compatibilidade (`core/`, `shared/ui.tsx`)                                                                          | Mantém os 500+ testes de jogabilidade e as regras afinadas; a adaptação mexe no mínimo (entrada, escala, telemetria)      |
| Personagem dos jogos  | Mascote próprio **Guará** (lobo-guará cartoon, SVG; arte final pode vir da skill /DCR-equipeIA) na mesma caixa e proporção da personagem original                                       | Vários jogos usam a personagem como parede, alvo ou chão; trocar por um mascote evita reescrever as mecânicas             |
| Celular               | Área lógica mínima (640 px de altura deitado, 480 de largura em pé) mostrada com `transform: scale`                                                                                     | Os motores foram afinados para telas grandes (velocidades em px/s); a escala mantém a dificuldade em qualquer tela        |
| Toque                 | Botões que disparam teclas sintéticas, ou toque/arrasto direto no canvas                                                                                                                | O jogo não precisa saber de toque; cada jogo escolhe o que é mais natural para crianças (arrastar a cesta, tocar a carta) |
| Telemetria            | Resumo por partida (não cada evento), gerado no aparelho, fila local + lote idempotente                                                                                                 | Pouco tráfego, funciona sem rede, reenvio seguro; o resumo basta para as habilidades                                      |
| Nota de habilidade    | Estimativa por idade (catálogo) até haver 20 partidas na faixa etária; depois percentil real; + precisão                                                                                | Começa útil no primeiro dia e se calibra sozinha com os dados; percentil por faixa etária é justo entre idades            |
| Pesos das habilidades | Fixos por jogo no catálogo (principal = 1)                                                                                                                                              | Transparente e fácil de revisar com pedagogos; calibrar com dados fica no roadmap                                         |
| Crianças              | Sem conta: primeiro nome, mês de nascimento, avatar; entrada por código da turma + senha de figuras opcional                                                                            | Crianças de 4 a 10 anos não usam e-mail/senha; minimização de dados (LGPD art. 14)                                        |
| Responsáveis          | Código por criança entregue pela escola; família também pode ser uma "organização" própria                                                                                              | Cobre os dois usos: escola que acompanha a turma e família que usa em casa                                                |
| Visitantes            | Jogam sem entrar; só a idade vai para o servidor, sem identificação                                                                                                                     | Alimenta a distribuição real por idade sem coletar dado pessoal                                                           |
| Gráficos              | Componentes próprios (SVG/HTML), rampa sequencial azul validada (daltonismo e contraste), status com ícone + rótulo                                                                     | Sem dependência pesada; segue as regras da skill de visualização                                                          |
| Idioma                | Portal em português; os jogos mantêm pt-BR/en/es (Forca em inglês e espanhol usa as listas dos outros idiomas)                                                                          | Público brasileiro; os textos em 3 idiomas viram matéria-prima dos jogos de idiomas                                       |
| Login com Google      | Não nesta versão (só e-mail e senha)                                                                                                                                                    | Escolas costumam criar contas para educadores; Google fica para depois se for pedido                                      |

## Riscos e pendências

- **Não testado em celular/tablet real.** Os layouts de toque estão cobertos pelos testes dos motores (6 telas), mas
  toque longo, arrasto, botões segurados e som precisam de aparelho de verdade (ROADMAP, Fase 5).
- **Estimativas do catálogo são chutes informados** (os agentes que adaptaram os jogos mediram com pilotos
  automáticos). Até a calibração com dados reais, notas de jogos com pouca população podem estar deslocadas.
- **Métricas que dependem da tela ou do nível**: Labirinto (tempo por nível), Campo Minado (tamanho do campo muda com
  a tela), Pintura (área), Fliperama. A comparação por percentil mistura níveis/aparelhos (ROADMAP, Fase 6).
- **Demonstração**: as partidas simuladas são coerentes, mas o percentil dentro da própria demo faz a média da escola
  ficar perto de 50 por construção.
- **Uma instância de API** não é requisito (não há estado ao vivo), mas o `MemoryStore` (limites de tentativas) é por
  processo: com várias instâncias, os limites valem por instância.
- **Senha de figuras** é fraca de propósito (81 combinações): serve para uma criança não jogar como outra, não como
  segurança. Há limite de tentativas por criança e IP.
- **Lista de crianças por código da turma** fica visível para quem tem o código (nome e avatar), como em apps
  escolares parecidos. Gere um código novo se vazar.
- **Excluir criança** apaga as partidas dela (direito de exclusão); não há lixeira.
- **Jogos de conteúdo para 4–6 anos** (matemática, letras, idiomas) ainda não existem: o painel mostra "sem dados"
  nessas habilidades para os menores (ROADMAP, Fase 7).

## Voz falada desligada até a voz oficial (23/11/2026)

A leitura em voz alta usava a voz do sistema (Web Speech), que muda de aparelho para aparelho e não combina com o
Guará. A pedido do dono do produto, ela fica desligada em toda a plataforma até a voz oficial ser definida: uma chave
só (`VOICE_ENABLED` em `packages/shared/src/constants.ts`) faz `speakText` (site) e `speak` (jogos) não falarem e
esconde os botões 🔊. Os efeitos sonoros e a música dos jogos continuam.

## Jogos de conteúdo: dados + gerador sobre moldes comuns (23/11/2026)

Os jogos de conteúdo (Fases 7 a 10) não são jogos de canvas como os de arcade: cada um é uma definição
(`LearnGameDef`) com um **gerador de itens** sobre **13 moldes** em DOM (`packages/games/src/learn`). Assim 135 jogos
custam pouco, todos seguem os mesmos princípios pedagógicos (no motor, não em cada jogo) e todo item é conferido
automaticamente (`checkGame`). Figuras são emoji e visuais em SVG (relógio, fração, reta, moedas, mapa do Brasil em
ladrilhos), sem imagens para baixar; a ilustração de cada jogo segue o estilo aprovado (gerada à parte).

- **Motor** (`engine.ts`): nível que se ajusta (3 acertos de primeira sobem, 2 erros descem, alvo ~80 %), revisão
  espaçada Leitner (errado volta 3 itens depois e em 10 min; certo em 1, 3, 7 e 21 dias), intercalação (1 em 4 itens
  de nível já vencido), dicas em degraus (apontar, tirar opções, mostrar) sem punição, duas tentativas e depois a
  resposta com explicação. Nível e revisão ficam no aparelho, por jogador.
- **Pontuação da partida** (métrica principal no catálogo): 65 % acertos de primeira sem dica + 35 % nível alcançado,
  com o mesmo "bom" em todas as idades (o jogo já se ajusta à criança).
- **Voz**: jogos que só funcionam ouvindo têm `needsVoice` e ficam fora da vitrine enquanto `VOICE_ENABLED = false`.

## Domínio por objetivo, e não nota (23/11/2026)

Para os pais e a escola, "nota 72 em matemática" diz pouco. Cada resposta vai para `item_attempts` com o objetivo
(ligado à BNCC) e o erro típico, e o domínio de cada objetivo vira um de **4 degraus** (`learn/mastery.ts`):
"já sabe" exige ≥ 6 respostas, ≥ 80 % de acerto sem dica nas 12 últimas, acertos sem dica em **2 dias diferentes** e
as 3 últimas certas (lembrou, não só acabou de ver); "quase" ≥ 60 %; quem sabia e ficou 45 dias sem praticar aparece
como "relembrar". A nota 0–100 por habilidade continua, mas como "habilidades de jogo" e atrás de "ver todos os dados".

- **Partida ao acaso** (mediana < 0,7 s e < 50 % de acerto): fica registrada, mas fora da nota e do domínio.
- **Retenção**: respostas item a item por 12 meses (tarefa diária apaga); o domínio resumido e as conquistas ficam.
  A exportação da criança inclui tudo (LGPD).
- **Professor corrige**: "combina / sabe menos / sabe mais" fica em `mastery_feedback`; serve para calibrar a regra
  com dados de sala (ainda não altera o degrau).
- **Recortes da distribuição real**: Labirinto por nível, Campo Minado por tamanho e aparelho, Pintura e Fliperama por
  aparelho (`SEGMENTED`), usados quando o recorte tem 20+ partidas.

## Painéis: frase antes de número (23/11/2026)

Toda tela abre com uma frase gerada (`childSentence`, `orgLearning.sentence`): "A Ana já sabe contar objetos até 10 e
está aprendendo a somar até 20". Depois o detalhe por área (degraus com ícone + rótulo, nunca só cor) e, por último,
"ver todos os dados". Cada informação termina numa ação (atividade de 5 minutos sem tela, jogos do conteúdo, grupo de
reforço, tarefa). Não há ranking entre crianças. O resumo semanal por e-mail tem o consentimento gravado
(`users.weekly_email`).

## Revisão completa de 25/11/2026: o que mudou e por quê

Três revisões independentes (API e infraestrutura, web, lógica de medida), cada achado conferido no código antes de
corrigir. Testes novos em `apps/api/test/revisao.test.ts` e nos testes do contrato.

- **Permissões.** A exportação de dados da criança só leva as anotações da equipe para a equipe (a família, que
  baixa pelo código do responsável, não as recebe, como em `/children/:id/notes`). O painel da turma não devolve
  mais os códigos de responsável (só a gestão os vê; com eles um educador podia se vincular como responsável e
  continuar vendo a criança depois de sair da escola). As rotas de aprendizagem da criança passaram a conferir
  `token_version`, então "desconectar dos aparelhos" vale para tudo. "Exigir a senha de figuras" agora é aplicado
  na API: criança sem senha não entra com quaisquer figuras.
- **Sessão.** Trocar a senha virou `PUT /auth/password`, para o cookie de refresh (path `/auth`) ir junto: a
  sessão atual continua e só as outras caem (antes caíam todas). No navegador, a repetição depois de renovar o
  token usa o token novo (antes repetia com o vencido e a ação falhava a cada 15 min); sair ou trocar de conta
  limpa o cache das consultas (computador de escola compartilhado); sem rede ou com a API reiniciando, o painel
  tenta de novo antes de mandar para o login.
- **Telemetria.** O aparelho deixa cada partida dentro dos limites que a API aceita (pergunta esquecida na tela,
  tablet dormindo, criança que erra 20 vezes) e, se a API recusa um lote, divide ao meio até achar a partida
  ruim: só ela é descartada (antes, uma partida inválida apagava até 50). O lote da criança aceita até 2 MB. Jogos
  de conteúdo pausam quando o app vai para o fundo.
- **Medida.** "Já sabe" tem folga para um deslize (só cai com 2 erros nas 3 últimas ou precisão abaixo de 60 %):
  sem isso, uma criança com 90 % de acerto entrava e saía do degrau e cada volta virava conquista; o bimestre
  conta cada objetivo uma vez por criança. Empate nos percentis fica no meio da faixa empatada, não no pior lugar.
  Visitantes: até 200 partidas por endereço por dia e saem do banco depois de 180 dias, para um script não deslocar
  os percentis de todas as crianças. A média dos colegas só aparece com 5 ou mais (com menos, mostrava o perfil de
  uma criança). Memória dos jogos de conteúdo: o carimbo do aparelho não vale depois de agora (tablet adiantado).
- **Operação.** Índices nas chaves usadas pelos cascades (excluir criança ou escola sem varrer `item_attempts`
  partida a partida); limpeza diária de visitantes antigos e de sessões vencidas; id que não é UUID responde 404;
  a API confia só nos dois saltos de proxy nossos (Traefik → nginx), então um `X-Forwarded-For` forjado não burla
  os limites por IP; `SEED_DEMO` fica desligado em produção quando a variável não é dada; o CSV neutraliza
  fórmulas; o bimestre usa o horário de Brasília.
- **Ficou para depois** (decisão do produto ou da infraestrutura): exclusão da conta de um adulto (hoje só a da
  criança); backup fora da VPS e criptografado; bloqueio de login também por conta (hoje só por IP, o que numa
  escola atrás de NAT trava todos por 10 min); precisão dos jogos de conteúdo igual entre moldes (Parear e Separar
  contam erro e acerto de forma diferente de Escolher).

## Piloto e revisão pedagógica: o que o portal já entrega (25/11/2026)

- **Piloto:** o botão "isso combina?" passou a guardar o degrau que o painel mostrava na hora da resposta
  (`mastery_feedback.level`), e a Administração tem o relatório "o painel combina com a professora?" (por degrau,
  por conteúdo e por escola). É a medida da validade do domínio calculado; o roteiro está em `docs/PILOTO.md`.
- **Pedagogo(a):** `pnpm revisao` gera o caderno em `docs/revisao-pedagogica/` (objetivos com BNCC, erros típicos,
  fichas, 4 itens de cada nível de cada jogo, frases dos painéis) em CSV com colunas de parecer. Planilha, e não
  uma tela no portal, porque quem revisa trabalha fora do sistema e devolve comentários linha a linha.

## Resumo semanal por e-mail (25/11/2026)

- **Quem recebe:** só o adulto que ligou o resumo em Minha conta, com a semana das crianças que acompanha (vinculadas
  pelo código do responsável e as da família de que participa). Equipe de escola não recebe as turmas: o painel da
  turma já cumpre esse papel e o e-mail ficaria grande demais.
- **Quando:** segunda-feira a partir das 8h de Brasília; a API confere a cada 15 min. `weekly_emails` (adulto ×
  semana) é reservado antes do envio, então reiniciar a API ou ter duas instâncias não repete; se o SMTP falhar, a
  reserva é desfeita e a próxima rodada tenta de novo. Fora da segunda o envio só sai pelo botão da Administração.
- **Conteúdo:** o mesmo `childWeek` do cartão de Meus filhos (frase, conquistas, uma coisa para praticar com a dica
  para casa, jogos para jogar juntos) e o botão "ver mais" para o painel da criança. Sem número de desempenho nem
  comparação com outras crianças.
- **Cancelar:** link "parar de receber" (página `/descadastrar`, que pede um clique, porque leitores de link de
  antivírus abrem as URLs) e `List-Unsubscribe` com um clique (RFC 8058), exigido pelo Gmail e pelo Yahoo de quem
  manda muito e-mail. O token tem emissor próprio (`guaragames-email`) e não serve para entrar na conta; o
  `verifyToken` também passou a aceitar só `typ: 'adult'` ou `'kid'`.
- **Envio:** `nodemailer` com `SMTP_URL`, sem fila nem provedor específico (o volume é pequeno: um e-mail por adulto
  por semana). Sem `SMTP_URL`, nada sai e o painel continua igual.

## Jogos casuais da Fase 13: um arquivo por grupo (23/11/2026)

Os 22 jogos casuais novos, a Dama e o Xadrez entram no portal por arquivos de grupo, para que vários jogos possam ser
escritos em paralelo sem conflito nos índices: a ficha fica em `packages/shared/src/catalog-arcade/<grupo>.ts`
(`<GRUPO>_GAMES`) e o registro em `packages/games/src/novos/<grupo>.ts` (`<GRUPO>_MINI_GAMES`). Os dois `index.ts`
juntam os grupos em `NEW_ARCADE_GAMES`/`NEW_MINI_GAMES`. Cada jogo segue `docs/PORTAR_JOGO.md` (motor puro, piloto
automático, testes nas telas do portal), e o `prior` de cada um foi medido com um piloto que imita uma criança.

- **Dama**: regras brasileiras (captura obrigatória pela maior quantidade, peça comum captura para trás, dama de longo
  alcance). Para o empate escolhemos uma regra simples, documentada em `dama/board.ts`: N lances seguidos só de damas
  sem captura, ou a mesma posição pela terceira vez. **Dama Rápida** usa tabuleiro 6×6.
- **Xadrez**: o motor do Peão Brabo foi copiado para `xadrez/engine/` (cópia versionada, sem dependências), em vez de
  virar pacote compartilhado entre dois repositórios. O Guará joga pelo Elo (`pickMove`, de 250 até ~1000) conforme a
  idade, com dica, desfazer e o xeque explicado. **Xadrez dos Peões** é a porta de entrada para 5–7 anos.
- **A dois no mesmo aparelho**: a partida vai com `mode: 'dois-jogadores'` e conta só para o hábito (tempo jogado). Ela
  fica fora da nota e do desempenho (`noise`), porque o resultado depende do outro jogador.
- **Dica não é erro** também nos casuais (Canal da Chuva): a eficiência já mede os giros.

## Revisão espaçada sincronizada e itens em planilha (23/11/2026)

- **Memória do jogo** (nível e caixas de revisão de cada jogo de conteúdo) continua no aparelho, mas a criança com
  token sincroniza com a API (`learn_memory`, `GET/PUT /kids/me/learn-memory`). Em conflito, vale a versão com
  `updatedAt` mais novo (a criança costuma usar um aparelho por vez); limite de 120 KB por jogo.
- **Itens em planilha**: pedagogos escrevem um CSV em `content/` e `node tools/planilha-itens.mjs` gera
  `learn/banks/<nome>.ts` com validação. O banco vira jogo de escolher por `bankGame()`. O CSV não é lido em tempo de
  execução, para manter tudo validado e testado no build.
- **Letra grande**: `guara:letra-grande` no aparelho aumenta a fonte da interface (112,5 %) e dos enunciados (1,2×).
