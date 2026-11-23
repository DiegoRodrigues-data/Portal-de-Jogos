# ROADMAP — GuaráGames · Portal de Jogos

Acompanhamento da implementação completa e funcional do projeto.
Marque cada item conforme for concluído: `[ ]` → `[x]`.

**Legenda de status das fases:** ⬜ Não iniciada · 🟡 Em andamento · ✅ Concluída

---

## Estado atual (23/11/2026)

**Funcional e testado localmente:** monorepo no padrão do Xadrez; 23 jogos do `Char/Mini_Jogos` adaptados para
navegador, toque e celular (+ Forca em inglês e em espanhol = 25 no catálogo), com o mascote Guará; telemetria de cada
partida (fila no aparelho, envio em lote, idempotente); API com escolas, famílias, turmas, crianças (código da turma +
senha de figuras), responsáveis por código, educadores; painéis da escola, da turma e da criança; administração da
plataforma; demonstração com 2.231 partidas simuladas.
**Verificação:** 568 testes dos jogos (motores + telas do portal + gravador), 13 do contrato/telemetria, 12 de
integração da API; lint, typecheck e build; navegação real no Chrome (entrada pela turma, partida, telemetria
chegando ao painel, painéis).
**Faltando:** testar em celular e tablet de verdade; publicar na VPS; voz oficial do Guará; jogos de conteúdo
(planejados nas Fases 7 a 10); telemetria por conteúdo e painéis mais simples (planejados nas Fases 11 e 12).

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
- [x] Repositório Git privado no GitHub
- [ ] Testar em celular (retrato e paisagem) e tablet de verdade: toque longo, arrastar, botões, tela cheia, som
- [ ] Criar o serviço Compose no Dokploy, domínio, variáveis (`JWT_SECRET`, `ADMIN_PASSWORD`, `POSTGRES_PASSWORD`, `PUBLIC_WEB_URL`)
- [ ] Conferências pós-deploy: hash do bundle, `/api/health`, cabeçalhos de cache (`curl -I`)
- [ ] Ambiente de apresentação com `SEED_DEMO=true` (separado da produção)

## Fase 6 — Qualidade da medição ⬜
Os números do painel só valem o que a métrica de cada jogo vale; aqui ficam os ajustes que os testes apontaram.

- [ ] Calibrar as estimativas (`prior`) do catálogo com os percentis reais da tela Plataforma, depois de 2–4 semanas de uso
- [ ] Comparar por nível onde o resultado depende dele: Labirinto (tempo por nível), Campo Minado (tamanho e tela), Pintura (área da tela) — usar `metrics.level`, `mode` e `moves/shortest`
- [ ] Separar a distribuição por aparelho nos jogos em que a tela muda a dificuldade (Fliperama, Campo Minado)
- [ ] Dificuldade adaptativa por idade (velocidades e tempos em `RULES` escalados para 4–6 anos)
- [x] Ajudante comum `touchZones()` em `shared/screens.ts` (áreas da barra e dos botões em pixels do jogo), no lugar das cópias em NotEco, Coleta, Pouso, Labirinto, Salto, Serpente e Campo Minado
- [x] Cruz direcional de 4 botões em `TouchControls` (Labirinto, Serpente, Pintura) e botão com estado liga/desliga (🚩 do Campo Minado)
- [x] Serpente em retrato (os becos sem saída entre o placar, o Guará e a borda viram parede; liberada em pé)
- [x] Palavras raras na Forca (fora, em `RARE_WORDS`) e listas por faixa etária (7–8 curtas, 9–10 maiores)
- [ ] Testes E2E (Playwright): entrada pela turma, partida, painel

## Fase 7 — Base pedagógica e infraestrutura de conteúdo ⬜
Os jogos novos (Fases 8 a 10) só ensinam de verdade se todos seguirem os mesmos princípios e reaproveitarem as mesmas
peças. Esta fase vem antes deles.

**Princípios pedagógicos (valem para todo jogo novo)**
- [ ] Escrever `docs/PEDAGOGIA.md` com os princípios abaixo e uma lista de conferência por jogo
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
- [ ] Revisão dos princípios e dos conteúdos por um(a) pedagogo(a) antes de construir a primeira leva

**Mapa de objetivos de aprendizagem**
- [ ] `packages/shared/src/objectives.ts`: cada objetivo com disciplina, faixa etária, pré-requisitos e o código da
  BNCC correspondente (Educação Infantil: campos de experiência; 1º ao 5º ano: habilidades por componente)
- [ ] Cada jogo novo declara no catálogo quais objetivos treina (além das habilidades de hoje)
- [ ] Decidir as habilidades novas em `skills.ts`: **ciências e natureza**, **mundo e sociedade** (geografia e
  história), **socioemocional**, **artes e criatividade**; pensamento computacional entra em lógica

**Banco de itens**
- [ ] `packages/shared/src/content/`: itens (pergunta, resposta, alternativas com o erro típico de cada uma, nível,
  objetivo, figura e áudio) em arquivos por disciplina, com validação Zod e testes de consistência
- [ ] Ferramenta de autoria simples (planilha → JSON) para pedagogos escreverem itens sem programar
- [ ] Gerador de itens para o que é calculável (contas, sequências, frações), com semente fixa nos testes

**Motor de aprendizagem (comum a todos os jogos)**
- [ ] `packages/games/src/learn/`: escolhe o próximo item (ajuste de nível + revisão espaçada + intercalação), aplica
  as dicas em degraus e devolve o resultado de cada item para a telemetria
- [ ] Estado de revisão por criança guardado no aparelho e sincronizado com a API (o que revisar hoje)

**Moldes de jogo (para muitos jogos custarem pouco)**
- [ ] Tocar na resposta (2 a 4 alternativas grandes) · arrastar e soltar · parear · ordenar · traçar com o dedo ·
  montar com peças (letras, sílabas, blocos) · digitar no teclado da tela · tocar no ritmo · simulação com previsão
  ("o que você acha que vai acontecer?")
- [ ] Cada molde já vem com painel, dicas, retorno, telemetria por item e testes nas telas do portal

**Voz, imagens e acessibilidade**
- [ ] Definir a voz oficial do Guará (gravada ou sintetizada) e religar a narração (`VOICE_ENABLED` em
  `packages/shared/src/constants.ts`; hoje desligada em toda a plataforma). **Bloqueia os jogos de 4–5 anos e os de
  som das letras e idiomas**, que dependem de ouvir
- [ ] Narração em todo enunciado (botão 🔊) e pronúncia nativa gravada para inglês e espanhol
- [ ] Biblioteca de figuras no estilo do Guará (objetos, bichos, alimentos, lugares) e ilustração de cada jogo novo
- [ ] Acessibilidade: letra bastão maiúscula para alfabetização, opção de fonte maior, não depender só de cor,
  alvos de toque ≥ 64 px para 4–5 anos, modo sem tempo

**Trilha da criança (motivação)**
- [ ] "Missão do dia": 3 jogos escolhidos pelo motor (uma revisão, uma novidade, um à escolha), 10–15 min
- [ ] Mapa de aventura pelo Cerrado por disciplina, que mostra o caminho já percorrido
- [ ] Álbum de figurinhas dos bichos do Cerrado, ganhas por esforço e constância (não por acertar mais que os outros)
- [ ] Aviso gentil de pausa depois de 20–30 min seguidos (limite configurável pela escola ou família)

---

## Fase 8 — Jogos novos: 4 e 5 anos (Educação Infantil) ⬜
Sem leitura: tudo com figura e narração. Sem relógio, sem perder vida. Foco em contagem, sons da fala, vocabulário,
corpo e emoções, que são a base da alfabetização e da matemática. **Depende da voz oficial (Fase 7).**

**Matemática**
- [ ] **Conta Bolhas** — conta os bichinhos e toca no número. *Aprende:* contar até 5, depois até 10; ligar
  quantidade ao numeral. *Técnica:* concreto → figura → numeral
- [ ] **Lanche do Guará** — dá um lanche para cada bicho. *Aprende:* correspondência um a um; mais, menos, igual
- [ ] **Olho Rápido** — pontinhos aparecem e somem: quantos eram? *Aprende:* ver quantidades até 5 sem contar
- [ ] **Escadinha dos Números** — o Guará pula na ordem certa. *Aprende:* sequência de 1 a 10, antes e depois
- [ ] **Caixa de Formas** — encaixa cada forma na sua sombra. *Aprende:* círculo, quadrado, triângulo, retângulo
- [ ] **Grande e Pequeno** — põe em ordem de tamanho. *Aprende:* comparar e ordenar (maior, menor, comprido, curto)
- [ ] **Trenzinho de Padrões** — qual vagão vem depois? *Aprende:* padrões de cor, forma e tamanho (AB, AAB, ABC)
- [ ] **Cada Coisa no Seu Lugar** — separa por cor, forma ou tipo. *Aprende:* classificar e explicar o critério

**Linguagem (preparação para ler e escrever)**
- [ ] **Som Inicial** — ouve a palavra e toca a figura que começa igual. *Aprende:* consciência dos sons da fala
- [ ] **Rimas do Guará** — qual figura rima com esta? *Aprende:* rima
- [ ] **Palmas das Sílabas** — um toque para cada pedaço da palavra. *Aprende:* separar sílabas de ouvido
- [ ] **Caça-Letras** — acha a letra que o Guará falou. *Aprende:* nome e forma das letras, começando pelas do nome
- [ ] **Meu Nome** — monta o próprio nome com letras móveis. *Aprende:* escrever o primeiro nome
- [ ] **Traçado Mágico** — segue o caminho com o dedo: linhas, formas, depois letras e números. *Aprende:* movimento
  da escrita (também coordenação fina)
- [ ] **Hora da História** — ouve uma historinha e põe 3 cenas em ordem. *Aprende:* começo, meio e fim; escuta
- [ ] **Qual é a Palavra?** — ouve a dica ("é amarela e a gente descasca") e toca a figura. *Aprende:* vocabulário

**Idiomas (inglês e espanhol, só de ouvido)**
- [ ] **Ouça e Toque** — ouve a palavra e toca a figura (cores, bichos, comidas). *Técnica:* repetição espaçada
- [ ] **Guará Mandou** — "touch your nose!": toca a parte certa do Guará. *Aprende:* corpo e comandos, respondendo
  com ação

**Natureza e mundo**
- [ ] **Bichos do Cerrado** — ouve o som ou vê a sombra: que bicho é? Onde mora, o que come
- [ ] **Dia e Noite** — o que a gente faz de dia e de noite; ordem da rotina
- [ ] **Que Roupa Eu Uso?** — sol, chuva ou frio: veste o Guará. *Aprende:* observar o tempo
- [ ] **Horta do Guará** — planta, rega e espera: põe o crescimento em ordem
- [ ] **Cinco Sentidos** — com que parte do corpo a gente percebe isto?
- [ ] **Onde Está?** — em cima, embaixo, dentro, atrás, ao lado. *Aprende:* palavras de posição

**Emoções e convivência**
- [ ] **Carinhas do Guará** — que careta é esta? Como ele se sente nesta situação? *Aprende:* nomear emoções (usa
  as 16 poses que já temos)
- [ ] **Respira com o Guará** — enche o balão respirando devagar. *Aprende:* acalmar-se. Sem pontos
- [ ] **O Que Eu Faço?** — o amigo caiu, quero o mesmo brinquedo: escolhe uma atitude. *Aprende:* empatia, dividir

**Atenção, autocontrole e movimento**
- [ ] **Estátua!** — toca enquanto a música toca e para quando ela para. *Aprende:* esperar e se controlar
- [ ] **Siga a Trilha** — leva o Guará pelo caminho sem sair da linha. *Aprende:* coordenação fina

**Artes e música**
- [ ] **Ateliê das Cores** — mistura duas cores para chegar na que foi pedida
- [ ] **Bandinha** — repete a batida com tambor e chocalho; forte e fraco, rápido e devagar

---

## Fase 9 — Jogos novos: 6 e 7 anos (1º e 2º ano) ⬜
Fase da alfabetização e dos números até 100. Leitura curta, sempre com apoio de figura e narração opcional.

**Matemática**
- [ ] **Trem dos Números** — completa o vagão que falta. *Aprende:* sequência até 100; contar de 2 em 2, 5 em 5 e
  10 em 10
- [ ] **Amigos do 10** — junta os pares que somam 10. *Aprende:* fatos básicos da adição, com o quadro de dez
- [ ] **Reta Saltitante** — o Guará pula para frente e para trás na reta numérica. *Aprende:* somar e subtrair até
  20, depois até 100
- [ ] **Balança do Guará** — equilibra os dois pratos. *Aprende:* maior, menor, igual; o sinal de igual como
  equilíbrio
- [ ] **Fábrica de Dezenas** — amarra 10 palitos e forma uma dezena. *Aprende:* unidades e dezenas (valor
  posicional)
- [ ] **Historinhas de Conta** — problemas contados com figuras: juntar, tirar, comparar. *Técnica:* desenho da
  situação antes da conta
- [ ] **Dobro e Metade** — espelha ou reparte a quantidade
- [ ] **Cofrinho** — reconhece moedas e cédulas e junta o valor pedido
- [ ] **Que Horas São?** — acerta o relógio: horas cheias e meias; a rotina do dia
- [ ] **Formas pela Cidade** — acha figuras planas e sólidos nos objetos; conta lados e pontas
- [ ] **Medir com o Guará** — mede com palmos, clipes e régua; compara comprimentos e pesos
- [ ] **Gráfico dos Bichos** — monta um gráfico de colunas com figuras e responde "qual tem mais?"
- [ ] **Espelho Mágico** — completa o desenho do outro lado. *Aprende:* simetria

**Leitura e escrita**
- [ ] **Sílabas Mágicas** — junta as sílabas e forma o nome da figura
- [ ] **Fábrica de Palavras** — troca uma letra e nasce outra palavra (pato → gato → rato). *Aprende:* cada som
  muda a palavra
- [ ] **Letra que Falta** — completa a palavra; depois ch, lh, nh, rr, ss, m antes de p e b
- [ ] **Leia e Ligue** — lê a palavra ou a frase e liga à figura. *Aprende:* ler com compreensão
- [ ] **Frase Bagunçada** — põe as palavras em ordem; letra maiúscula e ponto final
- [ ] **Ditado de Figuras** — escreve o nome da figura com letras móveis
- [ ] **Pequenas Leituras** — texto de 2 a 4 frases e uma pergunta: quem? onde? o que aconteceu?
- [ ] **Caça-Palavras do Cerrado** — palavras curtas por tema
- [ ] **Estante em Ordem** — arruma os livros em ordem alfabética
- [ ] **Bilhete para o Guará** — monta um bilhete ou convite escolhendo as partes. *Aprende:* para que serve cada
  tipo de texto

**Idiomas**
- [ ] **Memória Bilíngue** — pares de figura e palavra no outro idioma
- [ ] **Pinte em Inglês** — "paint the triangle blue": cores, números e formas
- [ ] **Mochila do Viajante** — palavras por tema (escola, casa, comida, família), com revisão espaçada
- [ ] **Olá, Amigo!** — cumprimentos e frases curtas: escolhe a resposta certa na conversa

**Ciências**
- [ ] **Corpo em Ação** — partes do corpo, higiene, prato colorido, sono
- [ ] **Turma dos Bichos** — classifica animais: pelo, pena ou escama; o que comem; onde vivem
- [ ] **Ciclo da Vida** — põe em ordem as fases da borboleta, do sapo e da planta
- [ ] **Recicla Guará** — separa o lixo, fecha a torneira, apaga a luz
- [ ] **De Que É Feito?** — madeira, metal, vidro, plástico: de que são feitos os objetos e por quê

**Mundo e sociedade**
- [ ] **Meu Bairro, Meu Mapa** — segue as instruções num mapinha: direita, esquerda, pontos de referência
- [ ] **Ontem, Hoje, Amanhã** — dias da semana, meses, estações; linha do tempo da própria vida
- [ ] **Trânsito Seguro** — semáforo, faixa, cinto: atravessa a cidade com segurança
- [ ] **Profissões** — quem faz o quê e que ferramenta usa

**Lógica e pensamento computacional**
- [ ] **Robô Guará** — monta uma fila de setas para o robô chegar ao alvo; se errar, conserta. *Aprende:* sequência
  de passos e depuração
- [ ] **Receita Certa** — põe em ordem os passos de uma tarefa do dia a dia
- [ ] **Tangram do Guará** — monta a figura com as 7 peças
- [ ] **Encontre a Diferença** — acha o que mudou entre duas cenas
- [ ] **Sudoku de Figuras** — grade 4 × 4 com bichos em vez de números

**Atenção, memória e emoções**
- [ ] **Lista do Mercado** — ouve a lista, que vai crescendo, e busca os itens. *Aprende:* memória de trabalho
- [ ] **Troca-Regra** — separa por cor; de repente a regra vira forma. *Aprende:* flexibilidade para mudar de regra
- [ ] **Termômetro das Emoções** — quanto de raiva ou medo? Escolhe um jeito de se acalmar
- [ ] **Bons Amigos** — situações de recreio: incluir, pedir desculpa, pedir ajuda a um adulto

**Artes e música**
- [ ] **Compositor** — monta uma melodia curta; agudo e grave; repete a que ouviu
- [ ] **Mosaico** — copia e cria padrões com peças coloridas

---

## Fase 10 — Jogos novos: 8 a 10 anos (3º ao 5º ano) ⬜
A criança já lê: entram problemas, textos, mapas e estratégia. Aqui cabe relógio e pontuação, sempre com modo sem
tempo.

**Matemática**
- [ ] **Corrida da Tabuada** — corre pelo corredor e entra na porta da resposta. *Técnica:* fatos misturados e
  revisão espaçada dos que a criança erra
- [ ] **Fábrica de Retângulos** — monta 6 × 7 numa malha e reparte em pedaços fáceis. *Aprende:* multiplicação
  como área
- [ ] **Divide a Colheita** — reparte em partes iguais e vê o que sobra. *Aprende:* divisão e resto
- [ ] **Atalhos de Cálculo** — decompor, arredondar e compensar. *Técnica:* exemplo resolvido, depois sozinho
- [ ] **Estimativa Relâmpago** — chuta o resultado antes de calcular e ganha pela proximidade
- [ ] **Pizzaria das Frações** — monta os pedidos; frações equivalentes; quem pediu mais?
- [ ] **Reta das Frações** — põe frações e decimais no lugar certo da reta
- [ ] **Mercadinho** — paga, confere o troco, compara preços; números com vírgula
- [ ] **Detetive dos Problemas** — problemas de duas etapas: escolhe os dados, a operação e confere se faz sentido
- [ ] **Sequências Secretas** — descobre a regra e o número escondido. *Aprende:* pensamento algébrico
- [ ] **Arquiteto** — desenha a planta com o perímetro e a área pedidos
- [ ] **Tesouro nas Coordenadas** — acha o tesouro pelo par ordenado. *Aprende:* localização no plano
- [ ] **Caça-Ângulos** — reto, agudo ou obtuso; giros de meia volta e um quarto de volta
- [ ] **Laboratório de Medidas** — lê régua, balança e jarra; converte m e cm, kg e g, L e mL
- [ ] **Agenda do Tempo** — horas e minutos, quanto dura, calendário
- [ ] **Repórter de Dados** — lê tabelas e gráficos, faz uma pesquisa e conta o que descobriu
- [ ] **Sorte ou Azar?** — certo, provável, pouco provável, impossível: prevê e testa na roleta

**Língua portuguesa**
- [ ] **Ditado do Guará** — ouve e escreve; as regras de ortografia aparecem aos poucos
- [ ] **Caça ao Erro** — acha e corrige o erro da frase: ortografia, acento, pontuação
- [ ] **Sílaba Forte** — acha a sílaba tônica e decide se leva acento
- [ ] **Pontuação em Cena** — a mesma frase com pontuações diferentes: qual combina com a cena?
- [ ] **Classe das Palavras** — separa substantivos, adjetivos e verbos
- [ ] **Sinônimos e Antônimos** — forma os pares
- [ ] **Detetive de Textos** — lê um texto curto e responde: ideia principal, o que dá para concluir, para que
  serve (bilhete, receita, notícia, fábula)
- [ ] **Monta-Histórias** — organiza os parágrafos; escolhe as palavras que ligam as ideias
- [ ] **Palavras Cruzadas** — por tema e por nível
- [ ] **Dedos Velozes** — digitação no teclado do computador, com as mãos na posição certa

**Idiomas**
- [ ] **Monte a Frase** — põe as palavras em ordem em inglês ou espanhol
- [ ] **Diálogos na Viagem** — na escola, no restaurante, no aeroporto: escolhe a resposta
- [ ] **Escute e Escreva** — ditado curto no outro idioma
- [ ] **Verbos em Ação** — a rotina do dia no presente
- [ ] **Falsos Amigos** — palavras do espanhol parecidas com as do português, com outro sentido
- [ ] Forca em inglês e espanhol (já existem): listas por tema e por nível

**Ciências**
- [ ] **Sistema Solar** — ordena os planetas; dia e noite; estações do ano
- [ ] **Teia do Cerrado** — monta a cadeia alimentar e vê o que acontece quando um bicho some
- [ ] **Ciclo da Água** — acompanha a gota: evaporar, condensar, chover
- [ ] **Corpo por Dentro** — órgãos e sistemas: para que serve cada um
- [ ] **Laboratório de Misturas** — sólido, líquido, gasoso; o que mistura, o que dá para separar
- [ ] **Circuito Aceso** — liga pilha, fio e lâmpada; o que conduz energia
- [ ] **Flutua ou Afunda?** — prevê, testa e explica. *Técnica:* levantar hipótese antes de ver o resultado
- [ ] **Biomas do Brasil** — clima, plantas e bichos de cada bioma

**Geografia e história**
- [ ] **Mapa do Brasil** — quebra-cabeça de regiões, estados e capitais
- [ ] **Rosa dos Ventos** — norte, sul, leste, oeste; legenda e escala num mapa do tesouro
- [ ] **Volta ao Mundo** — continentes, oceanos, países e culturas
- [ ] **Linha do Tempo** — põe em ordem invenções e acontecimentos; povos e culturas que formaram o Brasil
- [ ] **Cidadão Guará** — direitos e deveres, regras de convivência, cuidado com o que é de todos

**Lógica e pensamento computacional**
- [ ] **Robô Guará 2** — repetir ("faça 3 vezes") e decidir ("se tiver pedra, desvie"); acha o erro do programa
- [ ] **Código Secreto** — decifra a mensagem trocando letras por símbolos
- [ ] **Lógica dos Detetives** — usa as pistas para descobrir quem mora em cada casa
- [ ] **Pixel Arte** — pinta o desenho seguindo coordenadas e instruções
- [ ] **Mini-Xadrez do Guará** — movimento das peças e xeque-mate em 1, com ponte para o Peão Brabo

**Educação financeira e vida prática**
- [ ] **Mesada Esperta** — planeja a mesada: precisar × querer, poupar para um objetivo
- [ ] **Internet Segura** — o que posso compartilhar? Em quem confiar? O que fazer se algo incomodar

**Atenção, planejamento e emoções**
- [ ] **Foco Total** — toca só no alvo e ignora as distrações. *Aprende:* atenção e autocontrole
- [ ] **Plano do Dia** — encaixa as tarefas no tempo que tem
- [ ] **No Lugar do Outro** — histórias de conflito: entende os dois lados e escolhe como resolver

**Artes e música**
- [ ] **Leitura de Ritmo** — lê as figuras de ritmo e toca no tempo
- [ ] **Galeria do Guará** — cores quentes e frias, simetria, repetição: monta uma obra com o que aprendeu

---

## Fase 11 — Telemetria que mede aprendizagem ⬜
Hoje a telemetria guarda o resultado da partida (pontos, tempo, acertos e erros) e dá uma nota de 0 a 100 por
habilidade. Para os jogos de conteúdo isso é pouco: a escola e a família precisam saber **o que** a criança já sabe.

**O que registrar**
- [ ] Resultado por item em cada partida (`SessionInput.items`): objetivo, item, acertou, quantas tentativas, tempo
  de resposta, dica usada e qual alternativa errada foi escolhida
- [ ] Tabelas novas: tentativas por item (guardadas por tempo limitado) e resumo por criança × objetivo (permanente)
- [ ] Erros típicos catalogados no banco de itens ("somou em vez de subtrair", "trocou b por d") e contados por
  criança e por turma
- [ ] Sinais de esforço: tentou de novo depois do erro, usou dica, voltou no dia seguinte, desistiu no meio
- [ ] Hábito: dias ativos por semana, minutos por dia, tempo por disciplina

**Como calcular**
- [ ] **Domínio por objetivo** em 4 degraus: *ainda não começou · aprendendo · quase lá · já sabe*. "Já sabe" exige
  acertos sem dica em dias diferentes (mostra que lembrou, não só que acabou de ver)
- [ ] **Evolução da própria criança** (como estava há um mês × agora) como número principal; a comparação com a
  idade vira informação de apoio
- [ ] Separar três coisas que hoje se misturam: **o que sabe** (domínio), **como joga** (habilidades como atenção e
  agilidade) e **quanto pratica** (hábito)
- [ ] Confiança explícita: com poucos dados, o painel diz "ainda estamos conhecendo" em vez de mostrar uma nota
- [ ] Descartar partidas que não medem: toques ao acaso (respostas rápidas demais), partida abandonada, sessão de
  visitante em aparelho de criança identificada
- [ ] Trazer para cá os ajustes da Fase 6 (comparar por nível e por aparelho, calibrar as estimativas com dados
  reais)

**Validar a medida**
- [ ] Piloto com 1 ou 2 turmas: comparar o domínio calculado com a avaliação da professora
- [ ] Botão "isso combina com o que você vê?" no painel do professor, para corrigir o cálculo com o tempo
- [ ] Testes automáticos com crianças simuladas (uma que aprende, uma que chuta, uma que esquece)

**Privacidade**
- [ ] Atualizar a política e o termo para os dados por item; prazo de guarda das tentativas (proposta: 12 meses) e
  resumo anônimo depois disso
- [ ] Exportação e exclusão (que já existem) passam a incluir os dados novos

---

## Fase 12 — Painéis que qualquer pessoa entende ⬜
O painel de hoje tem notas, percentis e mapas de calor: serve para quem gosta de número. A meta é um gestor ou um
pai entender **em um minuto** como a criança está e **o que fazer**.

**Regras para todas as telas**
- [ ] Frase antes de número: "A Ana já sabe somar até 10 e está aprendendo a subtrair", e só depois o gráfico
- [ ] Três níveis: resumo (uma tela) → detalhe por disciplina → dados completos para quem quiser
- [ ] Sem jargão: nada de "percentil" ou "desvio"; cada termo com um "?" que explica em uma frase
- [ ] Os 4 degraus de domínio sempre com ícone e rótulo, nunca só cor
- [ ] Toda informação termina em uma ação: um jogo para jogar, uma atividade de 5 minutos sem tela ou uma conversa
- [ ] Palavras que não rotulam a criança: "ainda aprendendo", nunca "fraco" ou "abaixo"
- [ ] Guia de 1 minuto na primeira visita e página "como ler este painel"
- [ ] Funciona bem no celular (a maioria dos pais vai abrir por ele) e tem versão para imprimir

**Família**
- [ ] **Resumo da semana**: quantos dias brincou, 2 ou 3 conquistas, 1 coisa para praticar com uma sugestão para
  fazer em casa
- [ ] Mensagem semanal por e-mail (com consentimento), com o mesmo resumo e um botão "ver mais"
- [ ] Linha do tempo de conquistas ("aprendeu a ler palavras com LH")
- [ ] Mapa por disciplina com os 4 degraus de domínio, do que já sabe ao que vem a seguir
- [ ] "Jogar junto": jogos sugeridos para adulto e criança fazerem lado a lado
- [ ] Tempo de tela da semana e ajuste do limite diário

**Professor**
- [ ] **Mapa da turma**: alunos × objetivos, com os 4 degraus; clicar num objetivo mostra quem precisa de ajuda
- [ ] **Grupos sugeridos** para reforço: crianças que estão no mesmo ponto do mesmo conteúdo
- [ ] **Conteúdos com mais erros** na turma, com o erro típico e uma sugestão de como retomar em sala
- [ ] **Tarefas**: escolher um objetivo ou uma trilha para a turma, com prazo, e acompanhar quem fez
- [ ] Ficha do aluno pronta para a reunião de pais (uma página, para imprimir ou enviar em PDF)
- [ ] Anotações do professor na ficha do aluno

**Gestor escolar**
- [ ] **Visão da escola em uma tela**: quantas crianças usam, quanto usam e como evoluem por ano e disciplina
- [ ] Adesão por turma (quem está usando e quem parou), com aviso de turma sem uso há 2 semanas
- [ ] Evolução por bimestre, comparando cada turma com ela mesma
- [ ] Cobertura da BNCC: quais objetivos de cada ano a escola já trabalhou no portal
- [ ] Relatório do bimestre em PDF para a coordenação e para as famílias
- [ ] Exportar para planilha (CSV)
- [ ] Rede de escolas: várias unidades na mesma conta, com visão geral

**Testar com gente de verdade**
- [ ] Teste de uso com 5 gestores, 5 professores e 5 famílias: em 1 minuto, a pessoa diz um ponto forte e uma
  coisa a praticar da criança? Ajustar até a maioria conseguir
- [ ] Revisão dos textos automáticos por um(a) pedagogo(a)

---

## Ordem recomendada

1. **Fase 5** (testar em aparelhos reais e publicar): o resto depende de uso de verdade.
2. **Fase 7**, começando pela voz oficial, pelo mapa de objetivos e por dois moldes (tocar na resposta e arrastar e
   soltar). Sem isso, cada jogo novo sai caro e mede pouco.
3. **Primeira leva de jogos** (um por área e por faixa, para fechar os maiores buracos do painel):
   - 4–5 anos: Conta Bolhas, Som Inicial, Ouça e Toque, Carinhas do Guará, Trenzinho de Padrões
   - 6–7 anos: Amigos do 10, Sílabas Mágicas, Leia e Ligue, Memória Bilíngue, Robô Guará
   - 8–10 anos: Corrida da Tabuada, Pizzaria das Frações, Ditado do Guará, Detetive de Textos, Mapa do Brasil
4. **Fase 11 junto com a primeira leva**: o registro por item nasce com o primeiro molde; o cálculo de domínio
   precisa de algumas semanas de dados.
5. **Fase 12** começa pelo resumo da semana (família) e pelo mapa da turma (professor), que são os que mais mudam o
   dia a dia; depois a visão do gestor e os relatórios.
6. **Levas seguintes** das Fases 8 a 10, escolhidas pelo que os painéis mostrarem de lacuna e pelo retorno das
   escolas. A Fase 6 segue em paralelo, para os jogos que já existem.
