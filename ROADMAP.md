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
**Faltando:** testar em celular e tablet de verdade; publicar na VPS; jogos novos (matemática, idiomas e leitura para
os menores).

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
- [ ] Ajudante comum `touchZones()` em `shared/screens.ts` (áreas da barra e dos botões em pixels do jogo), no lugar das cópias em NotEco, Coleta, Pouso, Labirinto, Salto, Serpente e Campo Minado
- [ ] Cruz direcional de 4 botões em `TouchControls` (Labirinto, Serpente, Pintura) e botão com estado liga/desliga (🚩 do Campo Minado)
- [ ] Serpente em retrato (a comida às vezes nasce onde a cabeça não alcança com 18 colunas)
- [ ] Palavras raras na Forca (lista no relatório do port) e listas por faixa etária
- [ ] Testes E2E (Playwright): entrada pela turma, partida, painel

## Fase 7 — Novos mini-jogos (rascunho para refinar juntos) ⬜
Hoje matemática só aparece de leve no Campo Minado (8+), idiomas só na Forca (8+) e leitura/escrita só a partir de
7 anos. As crianças de 4 a 6 anos quase não têm jogos de conteúdo. Proposta, em ordem de prioridade:

**Infraestrutura para jogos de conteúdo**
- [ ] Banco de itens por habilidade e idade (`packages/shared/src/content/`): questões com nível, resposta e áudio (TTS)
- [ ] Telemetria por item (qual conta, qual letra, qual palavra errou) e tela "conteúdos com mais erros" no painel
- [ ] Definir a voz oficial do Guará (gravada ou sintetizada) e religar a narração (`VOICE_ENABLED` em
  `packages/shared/src/constants.ts`; hoje desligada em toda a plataforma)
- [ ] Narração em todo enunciado (botão 🔊) para quem ainda não lê, com a voz oficial

**Matemática**
- [ ] Conta Bolhas (4–6): quantos itens há? toque no número (contagem e reconhecimento de quantidade)
- [ ] Trem dos Números (5–7): complete o vagão que falta na sequência (sequência numérica, antes/depois)
- [ ] Balança do Guará (6–8): mais, menos ou igual; somar dos dois lados para equilibrar
- [ ] Mercadinho (7–10): pagar e dar troco com moedas e cédulas
- [ ] Corrida da Tabuada (8–10): corredor com portas de resposta (multiplicação e divisão)
- [ ] Pizzaria das Frações (8–10): montar pedidos com frações

**Leitura e escrita**
- [ ] Letra Inicial (4–6): ouve a palavra e toca a letra com que ela começa
- [ ] Traçado de Letras (4–6): seguir o contorno da letra com o dedo (também coordenação fina)
- [ ] Sílabas Mágicas (6–8): juntar sílabas para formar a palavra da figura
- [ ] Rimas do Guará (5–7): qual palavra rima? (consciência fonológica)
- [ ] Ditado do Guará (7–10): ouvir e escrever no teclado da tela
- [ ] Caça-Palavras (7–10)

**Idiomas**
- [ ] Ouça e Toque (4–7): ouvir a palavra em inglês/espanhol e tocar a figura
- [ ] Memória Bilíngue (6–10): pares figura ↔ palavra no outro idioma
- [ ] Cores e Formas em Inglês (5–8)

**Lógica, atenção e espacial para os menores**
- [ ] Padrões e Sequências (4–7): qual vem depois? (cor, forma, tamanho)
- [ ] Encontre a Diferença (5–9)
- [ ] Tangram do Guará (6–10)

---

## Ordem recomendada

1. Fase 5 (testar em aparelhos reais e publicar) — o resto depende de dados de verdade.
2. Fase 6 em paralelo com o uso: a calibração precisa de semanas de partidas; `touchZones()` e a cruz direcional
   saem antes, porque os jogos novos vão usá-los.
3. Fase 7 começa pela infraestrutura de conteúdo; depois um jogo de cada área para 4–6 anos (Conta Bolhas, Letra
   Inicial, Ouça e Toque), que fecham as lacunas maiores do painel.
