# ROADMAP — GuaráGames · Portal de Jogos

Acompanhamento da implementação completa e funcional do projeto.
Marque cada item conforme for concluído: `[ ]` → `[x]`.

**Legenda de status das fases:** ⬜ Não iniciada · 🟡 Em andamento · ✅ Concluída

---

## Estado atual (25/11/2026)

**Funcional e testado localmente:** 190 jogos — 46 de habilidade e educativos (arcade, com dificuldade pela idade,
inclusive Dama e Xadrez) e 144 de conteúdo sobre 13 moldes, de 4 a 10 anos, em matemática, leitura e escrita,
idiomas, ciências, mundo e sociedade, emoções, lógica, atenção e artes (6 esperam a voz oficial), todos com
ilustração; 236 objetivos de aprendizagem ligados à BNCC, com erros típicos; motor com nível adaptativo, revisão
espaçada, intercalação e dicas; telemetria por resposta e domínio em 4 degraus; painéis em linguagem simples para
família, professor, gestão e rede; resumo semanal por e-mail; trilha da criança (missão do dia, mapa, álbum, aviso
de pausa); API com escolas, famílias, turmas, crianças, tarefas e anotações; demonstração com partidas e respostas
simuladas. Pronto para o que depende de gente: caderno de revisão pedagógica (`pnpm revisao`), relatório do piloto
na Administração e roteiros em `docs/PILOTO.md`.
**Verificação:** 1.599 testes dos jogos (motores, telas do portal, todo item gerado de todo jogo de conteúdo), 21
do contrato/telemetria/domínio, 34 de integração da API, 10 de ponta a ponta (Playwright, computador e celular);
lint, typecheck e build; revisão completa do código em 25/11/2026 (`DECISIONS.md`).
**No ar:** https://guaragames.diegorodrigues.com.br (25/11/2026, Dokploy).
**Faltando:** testar em aparelhos de verdade; SMTP do resumo semanal; voz oficial; revisão
pedagógica dos conteúdos e códigos BNCC; piloto e teste de uso com escolas e famílias.

---

## Fase 1 — Base ✅

- [x] Monorepo pnpm + Turbo, Fastify + Drizzle (PGlite em dev), React 19 + Vite 6 + Tailwind 4 (padrão do Xadrez)
- [x] Contrato compartilhado: habilidades (`skills.ts`), catálogo dos jogos (`catalog.ts`), esquemas Zod
- [x] Telemetria pura e testada: desempenho por partida, perfil de habilidades, pontos fortes, o que melhorar, recomendações

## Fase 2 — Jogos no portal ✅

- [x] Núcleo `packages/games/src/core` no lugar do app de desktop (idioma, sinais, mascote, toque/escala)
- [x] `GameHost`: tela cheia, área lógica com escala para celular, barra (pausa, som, tela cheia, sair), girar o aparelho
- [x] Mascote Guará (lobo-guará cartoon) em SVG, com 14 caretas e 14 gestos, substituindo a personagem dos jogos originais
- [x] Painel dos jogos infantil, com leitura em voz alta (desligada até a voz oficial) e sem atalhos de teclado no toque
- [x] Botões de toque que apertam teclas sintéticas (`TouchControls`)
- [x] 23 jogos adaptados (toque, `onPhase`, `renderRatio`, `localPoint`, métricas) com testes nas 6 telas do portal
- [x] Forca em inglês e em espanhol (idiomas)
- [x] Gravador de telemetria (`SessionRecorder`) com testes

## Fase 3 — API, contas e telemetria ✅

- [x] Adultos: cadastro (escola, família, responsável com código), login, refresh rotativo, troca de senha
- [x] Escolas/famílias, turmas com código, crianças (avatar, mês de nascimento, senha de figuras), educadores
- [x] Entrada da criança no aparelho (código → avatar → figuras) e "jogar neste aparelho" pelo adulto
- [x] Telemetria: lote idempotente, visitante só com idade, distribuição real por faixa etária (percentis)
- [x] LGPD: dados mínimos, exportar JSON, excluir criança com frase de segurança, auditoria
- [x] Demonstração (escola com 3 turmas + família) com partidas simuladas

## Fase 4 — Portal e painéis ✅

- [x] Área das crianças: início, idade do visitante, vitrine por idade e habilidade (carrossel de categorias com "Tudo" primeiro), "jogue de novo"
- [x] Início animado: noite no Cerrado (estrelas, lua, vaga-lumes, ipê), Guará que pula ao toque, bolhas de jogos que estouram
- [x] Painel da escola: números, habilidades, turmas × habilidades, faixas etárias, atenção, destaques, atividade, jogos
- [x] Painel da turma e relatório da criança (dicas, colegas da mesma idade, recomendações, partidas)
- [x] Gestão: turmas, crianças (uma a uma ou lista colada), senha de figuras, educadores
- [x] Responsável: meus filhos; plataforma: visão geral e distribuição real por jogo

## Fase 5 — Produção 🟡

- [x] Dockerfiles, `docker-compose.prod.yml`, Nginx com cache correto, backup diário
- [x] Repositório Git no GitHub — código aberto (MIT) desde 27/12/2026, com o histórico conferido (sem chaves nem dados sigilosos)
- [ ] Testar em celular (retrato e paisagem) e tablet de verdade: toque longo, arrastar, botões, tela cheia, som — lista de conferência em `docs/PILOTO.md`
- [x] Criar o serviço Compose no Dokploy, domínio, variáveis (`JWT_SECRET`, `ADMIN_PASSWORD`, `POSTGRES_PASSWORD`, `PUBLIC_WEB_URL`; para o resumo por e-mail, `SMTP_URL` e `MAIL_FROM`) — 25/11/2026: projeto Games → GuaraGames, https://guaragames.diegorodrigues.com.br, autodeploy no push; falta o SMTP (o resumo fica só no painel até lá)
- [x] Conferências pós-deploy: hash do bundle, `/api/health`, cabeçalhos de cache (`curl -I`) — 25/11/2026: bundle igual ao build local, health com Postgres, `no-cache` no HTML e no fallback, `immutable` nos assets, certificado Let's Encrypt, demonstração desligada
- [ ] Ambiente de apresentação com `SEED_DEMO=true` (separado da produção)

## Fase 6 — Qualidade da medição 🟡

Os números do painel só valem o que a métrica de cada jogo vale; aqui ficam os ajustes que os testes apontaram.

- [ ] Calibrar as estimativas (`prior`) do catálogo com os percentis reais da tela Plataforma, depois de 2–4 semanas de uso — a tela de sugestão está pronta em Administração → "Calibrar o catálogo"; falta ter 2–4 semanas de partidas reais
- [x] Comparar por nível onde o resultado depende dele: Labirinto (tempo por nível), Campo Minado (tamanho e tela), Pintura (área da tela) — usar `metrics.level`, `mode` e `moves/shortest`
- [x] Separar a distribuição por aparelho nos jogos em que a tela muda a dificuldade (Fliperama, Campo Minado)
- [x] Dificuldade adaptativa por idade (velocidades e tempos em `RULES` escalados para 4–6 anos)
- [x] Ajudante comum `touchZones()` em `shared/screens.ts` (áreas da barra e dos botões em pixels do jogo), no lugar das cópias em NotEco, Coleta, Pouso, Labirinto, Salto, Serpente e Campo Minado
- [x] Cruz direcional de 4 botões em `TouchControls` (Labirinto, Serpente, Pintura) e botão com estado liga/desliga (🚩 do Campo Minado)
- [x] Serpente em retrato (os becos sem saída entre o placar, o Guará e a borda viram parede; liberada em pé)
- [x] Palavras raras na Forca (fora, em `RARE_WORDS`) e listas por faixa etária (7–8 curtas, 9–10 maiores)
- [x] Testes E2E (Playwright): entrada pela turma, partida, painel — `pnpm test:e2e` (`apps/web/e2e/`), no computador e no celular em pé, com API e banco próprios; inclui visitante e o resumo semanal (exemplo em Minha conta e cancelar pelo link)

## Fase 7 — Base pedagógica e infraestrutura de conteúdo 🟡

Os jogos novos (Fases 8 a 10) só ensinam de verdade se todos seguirem os mesmos princípios e reaproveitarem as mesmas
peças. Esta fase vem antes deles.

**Princípios pedagógicos (valem para todo jogo novo)**

- [x] Escrever `docs/PEDAGOGIA.md` com os princípios abaixo e uma lista de conferência por jogo
  - **Um objetivo de aprendizagem por partida**, dito em uma frase ("somar até 10"), ligado à BNCC
  - **Do concreto ao abstrato**: primeiro objetos, depois figuras, por último símbolos (números, letras)
  - **Dificuldade que se ajusta**: o jogo sobe ou desce de nível para a criança acertar perto de 80 % (desafio
    possível, sem frustração nem tédio)
  - **Recordar em vez de reler**: a criança sempre responde antes de ver a resposta (prática de recuperação)
  - **Revisão espaçada**: o que foi errado volta logo; o que foi acertado volta depois de 1, 3, 7 e 21 dias
  - **Prática intercalada**: depois de aprendido, o conteúdo aparece misturado com outros
  - **Retorno imediato e que explica**: no erro, mostra o porquê com imagem, sem "X" vermelho nem perda de vida
  - **Dicas em degraus**: 1ª dica aponta, 2ª mostra um exemplo resolvido, 3ª resolve junto; usar dica não é punido
  - **Elogio ao esforço** ("você tentou de outro jeito!"), nunca à "inteligência"; sem ranking entre crianças
  - **Partidas curtas**: 2–3 min (4–5 anos), 3–5 min (6–7), 5–8 min (8–10); sem relógio para os menores de 7
  - **Pouca coisa na tela** e nenhuma leitura obrigatória antes dos 7 anos (figura + narração)
  - **Pensar sobre o que fez**: ao fim, uma pergunta ("o que foi mais difícil?") com carinhas
- [ ] Revisão dos princípios e dos conteúdos por um(a) pedagogo(a) antes de construir a primeira leva — material pronto: caderno em `docs/revisao-pedagogica/` (`pnpm revisao`: objetivos com BNCC, erros típicos, fichas, itens de exemplo de cada nível, frases dos painéis, com colunas de parecer); falta o(a) pedagogo(a)

**Mapa de objetivos de aprendizagem**

- [x] `packages/shared/src/objectives.ts`: cada objetivo com disciplina, faixa etária, pré-requisitos e o código da
      BNCC correspondente (Educação Infantil: campos de experiência; 1º ao 5º ano: habilidades por componente)
- [x] Cada jogo novo declara no catálogo quais objetivos treina (além das habilidades de hoje)
- [x] Decidir as habilidades novas em `skills.ts`: **ciências e natureza**, **mundo e sociedade** (geografia e
      história), **socioemocional**, **artes e criatividade**; pensamento computacional entra em lógica

**Banco de itens**

- [x] `packages/shared/src/content/`: itens (pergunta, resposta, alternativas com o erro típico de cada uma, nível,
      objetivo, figura e áudio) em arquivos por disciplina, com validação Zod e testes de consistência
- [x] Ferramenta de autoria simples (planilha → JSON) para pedagogos escreverem itens sem programar — `tools/planilha-itens.mjs` lê um CSV de `content/` e grava `learn/banks/<nome>.ts` (valida as colunas); `bankGame()` vira jogo de escolher. Primeiro banco: **Curiosidades do Cerrado** (ver `docs/PEDAGOGIA.md`)
- [x] Gerador de itens para o que é calculável (contas, sequências, frações), com semente fixa nos testes

**Motor de aprendizagem (comum a todos os jogos)**

- [x] `packages/games/src/learn/`: escolhe o próximo item (ajuste de nível + revisão espaçada + intercalação), aplica
      as dicas em degraus e devolve o resultado de cada item para a telemetria
- [x] Estado de revisão por criança guardado no aparelho e sincronizado com a API (o que revisar hoje) — tabela `learn_memory`, `GET/PUT /kids/me/learn-memory`; vale a versão mais nova (`updatedAt`), então a criança continua de onde parou em outro aparelho

**Moldes de jogo (para muitos jogos custarem pouco)**

- [x] Tocar na resposta (2 a 4 alternativas grandes) · arrastar e soltar · parear · ordenar · traçar com o dedo ·
      montar com peças (letras, sílabas, blocos) · digitar no teclado da tela · tocar no ritmo · simulação com previsão
      ("o que você acha que vai acontecer?")
- [x] Cada molde já vem com painel, dicas, retorno, telemetria por item e testes nas telas do portal

**Voz, imagens e acessibilidade**

- [ ] Definir a voz oficial do Guará (gravada ou sintetizada) e religar a narração (`VOICE_ENABLED` em
      `packages/shared/src/constants.ts`; hoje desligada em toda a plataforma). Hoje 6 jogos que só funcionam
      ouvindo (`needsVoice`) ficam fora da vitrine por isso
- [ ] Narração em todo enunciado (botão 🔊) e pronúncia nativa gravada para inglês e espanhol
- [x] Ilustração de cada jogo novo e das figurinhas do álbum — as 165 de jogos e 24 figurinhas geradas pelo Copilot e conferidas em 23/11/2026 (`docs/ILUSTRACOES.md`)
- [x] Biblioteca de figuras no estilo do Guará (objetos, bichos, alimentos, lugares) para os itens dos jogos de conteúdo — 490 figuras em `apps/web/public/figuras/` (Copilot, 24/11/2026); rostos, pessoas, gestos e símbolos continuam emoji (`docs/ILUSTRACOES.md`)
- [x] Acessibilidade: letra bastão maiúscula para alfabetização, opção de fonte maior, não depender só de cor,
      alvos de toque ≥ 64 px para 4–5 anos, modo sem tempo — feito: letra de escola, alvos grandes, modo sem tempo, cor sempre com forma ou nome e a opção "Letra grande" (na vitrine e na conta; aumenta a interface e os enunciados)

**Trilha da criança (motivação)**

- [x] "Missão do dia": 3 jogos escolhidos pelo motor (uma revisão, uma novidade, um à escolha), 10–15 min
- [x] Mapa de aventura pelo Cerrado por disciplina, que mostra o caminho já percorrido
- [x] Álbum de figurinhas dos bichos do Cerrado, ganhas por esforço e constância (não por acertar mais que os outros)
- [x] Aviso gentil de pausa depois de 20–30 min seguidos (limite configurável pela escola ou família)

---

## Fase 8 — Jogos novos: 4 e 5 anos (Educação Infantil) ✅

Sem leitura: tudo com figura e narração. Sem relógio, sem perder vida. Foco em contagem, sons da fala, vocabulário,
corpo e emoções, que são a base da alfabetização e da matemática. **Depende da voz oficial (Fase 7).**

**Matemática**

- [x] **Conta Bolhas** — conta os bichinhos e toca no número. _Aprende:_ contar até 5, depois até 10; ligar
      quantidade ao numeral. _Técnica:_ concreto → figura → numeral
- [x] **Lanche do Guará** — dá um lanche para cada bicho. _Aprende:_ correspondência um a um; mais, menos, igual
- [x] **Olho Rápido** — pontinhos aparecem e somem: quantos eram? _Aprende:_ ver quantidades até 5 sem contar
- [x] **Escadinha dos Números** — o Guará pula na ordem certa. _Aprende:_ sequência de 1 a 10, antes e depois
- [x] **Caixa de Formas** — encaixa cada forma na sua sombra. _Aprende:_ círculo, quadrado, triângulo, retângulo
- [x] **Grande e Pequeno** — põe em ordem de tamanho. _Aprende:_ comparar e ordenar (maior, menor, comprido, curto)
- [x] **Trenzinho de Padrões** — qual vagão vem depois? _Aprende:_ padrões de cor, forma e tamanho (AB, AAB, ABC)
- [x] **Cada Coisa no Seu Lugar** — separa por cor, forma ou tipo. _Aprende:_ classificar e explicar o critério

**Linguagem (preparação para ler e escrever)**

- [x] **Som Inicial** — ouve a palavra e toca a figura que começa igual. _Aprende:_ consciência dos sons da fala
- [x] **Rimas do Guará** — qual figura rima com esta? _Aprende:_ rima
- [x] **Palmas das Sílabas** — um toque para cada pedaço da palavra. _Aprende:_ separar sílabas de ouvido
- [x] **Caça-Letras** — acha a letra que o Guará falou. _Aprende:_ nome e forma das letras, começando pelas do nome
- [x] **Meu Nome** — monta o próprio nome com letras móveis. _Aprende:_ escrever o primeiro nome
- [x] **Traçado Mágico** — segue o caminho com o dedo: linhas, formas, depois letras e números. _Aprende:_ movimento
      da escrita (também coordenação fina)
- [x] **Hora da História** — ouve uma historinha e põe 3 cenas em ordem. _Aprende:_ começo, meio e fim; escuta
- [x] **Qual é a Palavra?** — ouve a dica ("é amarela e a gente descasca") e toca a figura. _Aprende:_ vocabulário

**Idiomas (inglês e espanhol, só de ouvido)**

- [x] **Ouça e Toque** — ouve a palavra e toca a figura (cores, bichos, comidas). _Técnica:_ repetição espaçada
- [x] **Guará Mandou** — "touch your nose!": toca a parte certa do Guará. _Aprende:_ corpo e comandos, respondendo
      com ação

**Natureza e mundo**

- [x] **Bichos do Cerrado** — ouve o som ou vê a sombra: que bicho é? Onde mora, o que come
- [x] **Dia e Noite** — o que a gente faz de dia e de noite; ordem da rotina
- [x] **Que Roupa Eu Uso?** — sol, chuva ou frio: veste o Guará. _Aprende:_ observar o tempo
- [x] **Horta do Guará** — planta, rega e espera: põe o crescimento em ordem
- [x] **Cinco Sentidos** — com que parte do corpo a gente percebe isto?
- [x] **Onde Está?** — em cima, embaixo, dentro, atrás, ao lado. _Aprende:_ palavras de posição

**Emoções e convivência**

- [x] **Carinhas do Guará** — que careta é esta? Como ele se sente nesta situação? _Aprende:_ nomear emoções (usa
      as 16 poses que já temos)
- [x] **Respira com o Guará** — enche o balão respirando devagar. _Aprende:_ acalmar-se. Sem pontos
- [x] **O Que Eu Faço?** — o amigo caiu, quero o mesmo brinquedo: escolhe uma atitude. _Aprende:_ empatia, dividir

**Atenção, autocontrole e movimento**

- [x] **Estátua!** — toca enquanto a música toca e para quando ela para. _Aprende:_ esperar e se controlar
- [x] **Siga a Trilha** — leva o Guará pelo caminho sem sair da linha. _Aprende:_ coordenação fina

**Artes e música**

- [x] **Ateliê das Cores** — mistura duas cores para chegar na que foi pedida
- [x] **Bandinha** — repete a batida com tambor e chocalho; forte e fraco, rápido e devagar

---

## Fase 9 — Jogos novos: 6 e 7 anos (1º e 2º ano) ✅

Fase da alfabetização e dos números até 100. Leitura curta, sempre com apoio de figura e narração opcional.

**Matemática**

- [x] **Trem dos Números** — completa o vagão que falta. _Aprende:_ sequência até 100; contar de 2 em 2, 5 em 5 e
      10 em 10
- [x] **Amigos do 10** — junta os pares que somam 10. _Aprende:_ fatos básicos da adição, com o quadro de dez
- [x] **Reta Saltitante** — o Guará pula para frente e para trás na reta numérica. _Aprende:_ somar e subtrair até
      20, depois até 100
- [x] **Balança do Guará** — equilibra os dois pratos. _Aprende:_ maior, menor, igual; o sinal de igual como
      equilíbrio
- [x] **Fábrica de Dezenas** — amarra 10 palitos e forma uma dezena. _Aprende:_ unidades e dezenas (valor
      posicional)
- [x] **Historinhas de Conta** — problemas contados com figuras: juntar, tirar, comparar. _Técnica:_ desenho da
      situação antes da conta
- [x] **Dobro e Metade** — espelha ou reparte a quantidade
- [x] **Cofrinho** — reconhece moedas e cédulas e junta o valor pedido
- [x] **Que Horas São?** — acerta o relógio: horas cheias e meias; a rotina do dia
- [x] **Formas pela Cidade** — acha figuras planas e sólidos nos objetos; conta lados e pontas
- [x] **Medir com o Guará** — mede com palmos, clipes e régua; compara comprimentos e pesos
- [x] **Gráfico dos Bichos** — monta um gráfico de colunas com figuras e responde "qual tem mais?"
- [x] **Espelho Mágico** — completa o desenho do outro lado. _Aprende:_ simetria

**Leitura e escrita**

- [x] **Sílabas Mágicas** — junta as sílabas e forma o nome da figura
- [x] **Fábrica de Palavras** — troca uma letra e nasce outra palavra (pato → gato → rato). _Aprende:_ cada som
      muda a palavra
- [x] **Letra que Falta** — completa a palavra; depois ch, lh, nh, rr, ss, m antes de p e b
- [x] **Leia e Ligue** — lê a palavra ou a frase e liga à figura. _Aprende:_ ler com compreensão
- [x] **Frase Bagunçada** — põe as palavras em ordem; letra maiúscula e ponto final
- [x] **Ditado de Figuras** — escreve o nome da figura com letras móveis
- [x] **Pequenas Leituras** — texto de 2 a 4 frases e uma pergunta: quem? onde? o que aconteceu?
- [x] **Caça-Palavras do Cerrado** — palavras curtas por tema
- [x] **Estante em Ordem** — arruma os livros em ordem alfabética
- [x] **Bilhete para o Guará** — monta um bilhete ou convite escolhendo as partes. _Aprende:_ para que serve cada
      tipo de texto

**Idiomas**

- [x] **Memória Bilíngue** — pares de figura e palavra no outro idioma
- [x] **Pinte em Inglês** — "paint the triangle blue": cores, números e formas
- [x] **Mochila do Viajante** — palavras por tema (escola, casa, comida, família), com revisão espaçada
- [x] **Olá, Amigo!** — cumprimentos e frases curtas: escolhe a resposta certa na conversa

**Ciências**

- [x] **Corpo em Ação** — partes do corpo, higiene, prato colorido, sono
- [x] **Turma dos Bichos** — classifica animais: pelo, pena ou escama; o que comem; onde vivem
- [x] **Ciclo da Vida** — põe em ordem as fases da borboleta, do sapo e da planta
- [x] **Recicla Guará** — separa o lixo, fecha a torneira, apaga a luz
- [x] **De Que É Feito?** — madeira, metal, vidro, plástico: de que são feitos os objetos e por quê

**Mundo e sociedade**

- [x] **Meu Bairro, Meu Mapa** — segue as instruções num mapinha: direita, esquerda, pontos de referência
- [x] **Ontem, Hoje, Amanhã** — dias da semana, meses, estações; linha do tempo da própria vida
- [x] **Trânsito Seguro** — semáforo, faixa, cinto: atravessa a cidade com segurança
- [x] **Profissões** — quem faz o quê e que ferramenta usa

**Lógica e pensamento computacional**

- [x] **Robô Guará** — monta uma fila de setas para o robô chegar ao alvo; se errar, conserta. _Aprende:_ sequência
      de passos e depuração
- [x] **Receita Certa** — põe em ordem os passos de uma tarefa do dia a dia
- [x] **Tangram do Guará** — monta a figura com as 7 peças
- [x] **Encontre a Diferença** — acha o que mudou entre duas cenas
- [x] **Sudoku de Figuras** — grade 4 × 4 com bichos em vez de números

**Atenção, memória e emoções**

- [x] **Lista do Mercado** — ouve a lista, que vai crescendo, e busca os itens. _Aprende:_ memória de trabalho
- [x] **Troca-Regra** — separa por cor; de repente a regra vira forma. _Aprende:_ flexibilidade para mudar de regra
- [x] **Termômetro das Emoções** — quanto de raiva ou medo? Escolhe um jeito de se acalmar
- [x] **Bons Amigos** — situações de recreio: incluir, pedir desculpa, pedir ajuda a um adulto

**Artes e música**

- [x] **Compositor** — monta uma melodia curta; agudo e grave; repete a que ouviu
- [x] **Mosaico** — copia e cria padrões com peças coloridas

---

## Fase 10 — Jogos novos: 8 a 10 anos (3º ao 5º ano) ✅

A criança já lê: entram problemas, textos, mapas e estratégia. Aqui cabe relógio e pontuação, sempre com modo sem
tempo.

**Matemática**

- [x] **Corrida da Tabuada** — corre pelo corredor e entra na porta da resposta. _Técnica:_ fatos misturados e
      revisão espaçada dos que a criança erra
- [x] **Fábrica de Retângulos** — monta 6 × 7 numa malha e reparte em pedaços fáceis. _Aprende:_ multiplicação
      como área
- [x] **Divide a Colheita** — reparte em partes iguais e vê o que sobra. _Aprende:_ divisão e resto
- [x] **Atalhos de Cálculo** — decompor, arredondar e compensar. _Técnica:_ exemplo resolvido, depois sozinho
- [x] **Estimativa Relâmpago** — chuta o resultado antes de calcular e ganha pela proximidade
- [x] **Pizzaria das Frações** — monta os pedidos; frações equivalentes; quem pediu mais?
- [x] **Reta das Frações** — põe frações e decimais no lugar certo da reta
- [x] **Mercadinho** — paga, confere o troco, compara preços; números com vírgula
- [x] **Detetive dos Problemas** — problemas de duas etapas: escolhe os dados, a operação e confere se faz sentido
- [x] **Sequências Secretas** — descobre a regra e o número escondido. _Aprende:_ pensamento algébrico
- [x] **Arquiteto** — desenha a planta com o perímetro e a área pedidos
- [x] **Tesouro nas Coordenadas** — acha o tesouro pelo par ordenado. _Aprende:_ localização no plano
- [x] **Caça-Ângulos** — reto, agudo ou obtuso; giros de meia volta e um quarto de volta
- [x] **Laboratório de Medidas** — lê régua, balança e jarra; converte m e cm, kg e g, L e mL
- [x] **Agenda do Tempo** — horas e minutos, quanto dura, calendário
- [x] **Repórter de Dados** — lê tabelas e gráficos, faz uma pesquisa e conta o que descobriu
- [x] **Sorte ou Azar?** — certo, provável, pouco provável, impossível: prevê e testa na roleta

**Língua portuguesa**

- [x] **Ditado do Guará** — ouve e escreve; as regras de ortografia aparecem aos poucos
- [x] **Caça ao Erro** — acha e corrige o erro da frase: ortografia, acento, pontuação
- [x] **Sílaba Forte** — acha a sílaba tônica e decide se leva acento
- [x] **Pontuação em Cena** — a mesma frase com pontuações diferentes: qual combina com a cena?
- [x] **Classe das Palavras** — separa substantivos, adjetivos e verbos
- [x] **Sinônimos e Antônimos** — forma os pares
- [x] **Detetive de Textos** — lê um texto curto e responde: ideia principal, o que dá para concluir, para que
      serve (bilhete, receita, notícia, fábula)
- [x] **Monta-Histórias** — organiza os parágrafos; escolhe as palavras que ligam as ideias
- [x] **Palavras Cruzadas** — por tema e por nível
- [x] **Dedos Velozes** — digitação no teclado do computador, com as mãos na posição certa

**Idiomas**

- [x] **Monte a Frase** — põe as palavras em ordem em inglês ou espanhol
- [x] **Diálogos na Viagem** — na escola, no restaurante, no aeroporto: escolhe a resposta
- [x] **Escute e Escreva** — ditado curto no outro idioma
- [x] **Verbos em Ação** — a rotina do dia no presente
- [x] **Falsos Amigos** — palavras do espanhol parecidas com as do português, com outro sentido
- [x] Forca em inglês e espanhol (já existem): listas por tema e por nível

**Ciências**

- [x] **Sistema Solar** — ordena os planetas; dia e noite; estações do ano
- [x] **Teia do Cerrado** — monta a cadeia alimentar e vê o que acontece quando um bicho some
- [x] **Ciclo da Água** — acompanha a gota: evaporar, condensar, chover
- [x] **Corpo por Dentro** — órgãos e sistemas: para que serve cada um
- [x] **Laboratório de Misturas** — sólido, líquido, gasoso; o que mistura, o que dá para separar
- [x] **Circuito Aceso** — liga pilha, fio e lâmpada; o que conduz energia
- [x] **Flutua ou Afunda?** — prevê, testa e explica. _Técnica:_ levantar hipótese antes de ver o resultado
- [x] **Biomas do Brasil** — clima, plantas e bichos de cada bioma

**Geografia e história**

- [x] **Mapa do Brasil** — quebra-cabeça de regiões, estados e capitais
- [x] **Rosa dos Ventos** — norte, sul, leste, oeste; legenda e escala num mapa do tesouro
- [x] **Volta ao Mundo** — continentes, oceanos, países e culturas
- [x] **Linha do Tempo** — põe em ordem invenções e acontecimentos; povos e culturas que formaram o Brasil
- [x] **Cidadão Guará** — direitos e deveres, regras de convivência, cuidado com o que é de todos

**Lógica e pensamento computacional**

- [x] **Robô Guará 2** — repetir ("faça 3 vezes") e decidir ("se tiver pedra, desvie"); acha o erro do programa
- [x] **Código Secreto** — decifra a mensagem trocando letras por símbolos
- [x] **Lógica dos Detetives** — usa as pistas para descobrir quem mora em cada casa
- [x] **Pixel Arte** — pinta o desenho seguindo coordenadas e instruções
- [x] **Mini-Xadrez do Guará** — movimento das peças e xeque-mate em 1, com ponte para o Peão Brabo

**Educação financeira e vida prática**

- [x] **Mesada Esperta** — planeja a mesada: precisar × querer, poupar para um objetivo
- [x] **Internet Segura** — o que posso compartilhar? Em quem confiar? O que fazer se algo incomodar

**Atenção, planejamento e emoções**

- [x] **Foco Total** — toca só no alvo e ignora as distrações. _Aprende:_ atenção e autocontrole
- [x] **Plano do Dia** — encaixa as tarefas no tempo que tem
- [x] **No Lugar do Outro** — histórias de conflito: entende os dois lados e escolhe como resolver

**Artes e música**

- [x] **Leitura de Ritmo** — lê as figuras de ritmo e toca no tempo
- [x] **Galeria do Guará** — cores quentes e frias, simetria, repetição: monta uma obra com o que aprendeu

---

## Fase 11 — Telemetria que mede aprendizagem 🟡

Hoje a telemetria guarda o resultado da partida (pontos, tempo, acertos e erros) e dá uma nota de 0 a 100 por
habilidade. Para os jogos de conteúdo isso é pouco: a escola e a família precisam saber **o que** a criança já sabe.

**O que registrar**

- [x] Resultado por item em cada partida (`SessionInput.items`): objetivo, item, acertou, quantas tentativas, tempo
      de resposta, dica usada e qual alternativa errada foi escolhida
- [x] Tabelas novas: tentativas por item (guardadas por tempo limitado) e resumo por criança × objetivo (permanente)
- [x] Erros típicos catalogados no banco de itens ("somou em vez de subtrair", "trocou b por d") e contados por
      criança e por turma
- [x] Sinais de esforço: tentou de novo depois do erro, usou dica, voltou no dia seguinte, desistiu no meio — no cartão da semana (`effort`: tentou de novo, pediu dica, terminou × saiu no meio, dias seguidos)
- [x] Hábito: dias ativos por semana, minutos por dia, tempo por disciplina — o cartão da semana mostra os minutos por área (`bySkill`)

**Como calcular**

- [x] **Domínio por objetivo** em 4 degraus: _ainda não começou · aprendendo · quase lá · já sabe_. "Já sabe" exige
      acertos sem dica em dias diferentes (mostra que lembrou, não só que acabou de ver)
- [x] **Evolução da própria criança** (como estava há um mês × agora) como número principal; a comparação com a
      idade vira informação de apoio — "Há um mês × agora" (quantos conteúdos em cada degrau, refeito a partir de `mastery_events`) logo abaixo da frase, na página da criança
- [x] Separar três coisas que hoje se misturam: **o que sabe** (domínio), **como joga** (habilidades como atenção e
      agilidade) e **quanto pratica** (hábito)
- [x] Confiança explícita: com poucos dados, o painel diz "ainda estamos conhecendo" em vez de mostrar uma nota
- [x] Descartar partidas que não medem: toques ao acaso (respostas rápidas demais), partida abandonada, sessão de
      visitante em aparelho de criança identificada
- [x] Trazer para cá os ajustes da Fase 6 (comparar por nível e por aparelho, calibrar as estimativas com dados
      reais)

**Validar a medida**

- [ ] Piloto com 1 ou 2 turmas: comparar o domínio calculado com a avaliação da professora — pronto no portal: o "isso combina?" guarda o degrau mostrado e a Administração tem o relatório "o painel combina com a professora?"; roteiro em `docs/PILOTO.md`; falta fazer com as turmas
- [x] Botão "isso combina com o que você vê?" no painel do professor, para corrigir o cálculo com o tempo
- [x] Testes automáticos com crianças simuladas (uma que aprende, uma que chuta, uma que esquece)

**Privacidade**

- [x] Atualizar a política e o termo para os dados por item; prazo de guarda das tentativas (proposta: 12 meses) e
      resumo anônimo depois disso
- [x] Exportação e exclusão (que já existem) passam a incluir os dados novos

---

## Fase 12 — Painéis que qualquer pessoa entende 🟡

O painel de hoje tem notas, percentis e mapas de calor: serve para quem gosta de número. A meta é um gestor ou um
pai entender **em um minuto** como a criança está e **o que fazer**.

**Regras para todas as telas**

- [x] Frase antes de número: "A Ana já sabe somar até 10 e está aprendendo a subtrair", e só depois o gráfico
- [x] Três níveis: resumo (uma tela) → detalhe por disciplina → dados completos para quem quiser
- [x] Sem jargão: nada de "percentil" ou "desvio"; cada termo com um "?" que explica em uma frase
- [x] Os 4 degraus de domínio sempre com ícone e rótulo, nunca só cor
- [x] Toda informação termina em uma ação: um jogo para jogar, uma atividade de 5 minutos sem tela ou uma conversa
- [x] Palavras que não rotulam a criança: "ainda aprendendo", nunca "fraco" ou "abaixo"
- [x] Guia de 1 minuto na primeira visita e página "como ler este painel"
- [ ] Funciona bem no celular (a maioria dos pais vai abrir por ele) e tem versão para imprimir — conferido no navegador em tamanho de celular; falta aparelho de verdade

**Família**

- [x] **Resumo da semana**: quantos dias brincou, 2 ou 3 conquistas, 1 coisa para praticar com uma sugestão para
      fazer em casa
- [x] Mensagem semanal por e-mail (com consentimento), com o mesmo resumo e um botão "ver mais" — sai toda segunda às 8h pelo SMTP de `SMTP_URL`, com link e `List-Unsubscribe` para cancelar e teste de envio na Administração (`modules/email`)
- [x] Linha do tempo de conquistas ("aprendeu a ler palavras com LH")
- [x] Mapa por disciplina com os 4 degraus de domínio, do que já sabe ao que vem a seguir
- [x] "Jogar junto": jogos sugeridos para adulto e criança fazerem lado a lado
- [x] Tempo de tela da semana e ajuste do limite diário

**Professor**

- [x] **Mapa da turma**: alunos × objetivos, com os 4 degraus; clicar num objetivo mostra quem precisa de ajuda
- [x] **Grupos sugeridos** para reforço: crianças que estão no mesmo ponto do mesmo conteúdo
- [x] **Conteúdos com mais erros** na turma, com o erro típico e uma sugestão de como retomar em sala
- [x] **Tarefas**: escolher um objetivo ou uma trilha para a turma, com prazo, e acompanhar quem fez
- [x] Ficha do aluno pronta para a reunião de pais (uma página, para imprimir ou enviar em PDF)
- [x] Anotações do professor na ficha do aluno

**Gestor escolar**

- [x] **Visão da escola em uma tela**: quantas crianças usam, quanto usam e como evoluem por ano e disciplina
- [x] Adesão por turma (quem está usando e quem parou), com aviso de turma sem uso há 2 semanas
- [x] Evolução por bimestre, comparando cada turma com ela mesma
- [x] Cobertura da BNCC: quais objetivos de cada ano a escola já trabalhou no portal
- [x] Relatório do bimestre em PDF para a coordenação e para as famílias
- [x] Exportar para planilha (CSV)
- [x] Rede de escolas: várias unidades na mesma conta, com visão geral

**Testar com gente de verdade**

- [ ] Teste de uso com 5 gestores, 5 professores e 5 famílias (roteiro em `docs/PILOTO.md`): em 1 minuto, a pessoa diz um ponto forte e uma
      coisa a praticar da criança? Ajustar até a maioria conseguir
- [ ] Revisão dos textos automáticos por um(a) pedagogo(a) — vão no caderno (`textos-dos-paineis.csv`)

---

## Fase 13 — Jogos casuais novos ✅

Hoje os 25 jogos casuais cobrem bem reflexo, mira e memória para 6–10 anos. Faltam: jogos para 4–5 anos, mecânicas de
toque (arrastar, segurar, desenhar), física e construção, jogo a dois no mesmo aparelho e jogos de tabuleiro.
Todos seguem o padrão dos atuais (`docs/PORTAR_JOGO.md`): motor puro com `RULES` e piloto automático, testes "nas
telas do portal", `onEvent`/`onPhase` para a telemetria, dificuldade pela idade (`ageTuning`), ficha no catálogo,
cenário do Cerrado com o Guará e ilustração no estilo aprovado.

**4 e 5 anos (toque simples, sem perder)**

- [x] **Bolhas do Riacho** — estoura bolhas que sobem devagar; algumas trazem bichinhos para soltar com cuidado (coordenação)
- [x] **Vaga-lumes** — toca os vaga-lumes que piscam na ordem, que vai crescendo (memória, atenção)
- [x] **Esconde no Ipê** — bichos se escondem atrás das flores: quem saiu? (atenção visual)
- [x] **Pula-Pedra** — o Guará atravessa o riacho tocando a próxima pedra no ritmo da música (ritmo)
- [x] **Chuva de Frutas** — arrasta a cesta e pega só a fruta pedida (coordenação, atenção)

**Arrastar, segurar e desenhar**

- [x] **Ponte do Guará** — desenha uma linha para o Guará atravessar o buraco; tinta limitada, física simples (planejamento, espacial)
- [x] **Canal da Chuva** — arrasta peças de cano para levar a água até a horta (lógica, espacial)
- [x] **Balão Flutuante** — segura para subir, solta para descer, desviando dos galhos (controle motor fino)
- [x] **Pipa no Vento** — arrasta a linha para manter a pipa no ar com o vento mudando (coordenação, antecipação) — o vento também leva a mão (`slack`): quem fica parado cai em menos de 90 s e faz menos que o "bom" da ficha
- [x] **Torre de Cupinzeiro** — empilha blocos que balançam, o mais alto possível (coordenação, paciência)

**Física e quebra-cabeça (7–10 anos)**

- [x] **Estilingue de Sementes** — mira e força para plantar as sementes nos buracos (espacial, estimativa)
- [x] **Dominó de Pedras** — arruma as peças para a reação em cadeia chegar ao alvo (planejamento, causa e efeito)
- [x] **Espelhos de Luz** — gira espelhos para levar o raio de sol até a flor (lógica espacial)
- [x] **Desliza-Gelo** — o Guará só para quando bate em algo: ache o caminho até a saída (planejamento)

**Agilidade e ritmo**

- [x] **Corrida da Seriema** — corrida infinita pelo cerrado: pula buracos, abaixa sob galhos (agilidade)
- [x] **Batucada** — toca os tambores quando as notas chegam à linha, com músicas brasileiras de domínio público (ritmo)
- [x] **Sinal Verde** — só toca quando cor e forma combinam; a regra muda no meio (autocontrole, atenção) — cada cor tem também uma textura (bolinhas, listras), para quem é daltônico

**A dois, no mesmo aparelho (família e sala)**

- [x] Modo dois jogadores (tela dividida, cada um com seu lado; telemetria só da criança identificada) — feito dentro de cada jogo, com toque multiponto, em vez de no `GameHost`; a partida vai com `mode: 'dois-jogadores'` e fica fora do desempenho; fichas com `together: true`
- [x] **Cabo de Guerra** — cada um toca no seu lado o mais rápido que puder (agilidade)
- [x] **Pingue-Pongue do Guará** — uma raquete em cada ponta da tela (coordenação)
- [x] **Constroem Juntos** — um segura a peça, o outro gira para encaixar (cooperação)

**Tabuleiro: Dama e Xadrez**

- [x] **Dama** (regras oficiais brasileiras: tabuleiro 8×8, 12 peças, peça comum captura para trás, captura
      obrigatória e pela maior quantidade, dama de longo alcance; empate por repetição/lances sem captura). Motor puro com
      gerador de lances testado (posições conhecidas e contagem de lances), adversário Guará com níveis por idade (de
      "joga ao acaso entre os lances legais" a busca alfa-beta rasa), dica do melhor lance, desfazer para os menores e
      destaque das capturas obrigatórias. Modo dois jogadores no mesmo aparelho. Telemetria: vitória, número de lances,
      capturas, nível do adversário (`mode`) para a comparação por recorte
- [x] **Xadrez** reaproveitando o motor do Peão Brabo (`../Xadrez/packages/engine`: 0x88, alfa-beta, `pickMove` que
      joga "como gente" de 250 a 2400 de Elo, sem dependências, roda em Web Worker) — trazer como pacote compartilhado
      (ou cópia versionada) em vez de reescrever. Para crianças: Guará adversário com níveis por idade (Elo 250 a ~1000),
      peças e tabuleiro no visual do portal, lances possíveis destacados ao tocar na peça, dica e desfazer, aviso de
      xeque explicado ("seu rei está em perigo"), modo dois jogadores e telemetria (resultado, lances, nível do
      adversário em `mode`). Ponte com o Mini-Xadrez do Guará (jogo de conteúdo que ensina movimento e mate em 1) e,
      quando fizer sentido, convite para o Peão Brabo
- [x] Variantes de tabuleiro para os menores: **Xadrez dos Peões** (só peões: quem chegar ao outro lado vence) e
      **Dama Rápida** (tabuleiro 6×6), para 5–7 anos

---

## Ordem recomendada

1. **Revisão pedagógica** (princípios, objetivos, códigos BNCC marcados como aproximação nos arquivos de objetivos e os
   fatos dos jogos) e **ilustrações** dos jogos novos — antes de levar às escolas.
2. **Fase 5**: aparelhos reais e publicação; a calibração do catálogo (Fase 6) e o piloto com turmas (Fase 11)
   dependem de uso de verdade.
3. **Voz oficial** do Guará: religa a narração e libera os 6 jogos que dependem de ouvir.
4. **Fase 13** (jogos casuais novos): começar por Ponte do Guará, Torre de Cupinzeiro, Corrida da Seriema, Pula-Pedra
   e Cabo de Guerra (fecham as lacunas de toque, 4–5 anos, física e jogo a dois); Dama e Xadrez em seguida, com o
   motor do Peão Brabo reaproveitado.
5. Com gente de verdade (roteiros em `docs/PILOTO.md`): piloto com 1 ou 2 turmas, teste de uso com gestores,
   professores e famílias, e aparelhos reais. Pendências técnicas que ficaram da revisão de 25/11/2026 (exclusão de
   conta de adulto, backup fora da VPS, bloqueio de login por conta): ver `DECISIONS.md`.
