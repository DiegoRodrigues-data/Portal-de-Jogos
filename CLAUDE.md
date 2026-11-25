# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**GuaráGames** (pacotes `@portal/*`; nome em homenagem ao lobo-guará) é um portal de jogos para crianças de 4 a 10 anos, no computador e no celular, com
telemetria de habilidades e painéis para escolas e famílias. Código, comentários, mensagens e documentação em
português. Segue os padrões do projeto `../Xadrez`; os jogos vieram de `../Char/Mini_Jogos`.

Docs: `README.md` (como rodar, demonstração, deploy), `DECISIONS.md` (por que cada escolha), `ROADMAP.md`
(andamento e próximos jogos — mantenha os checkboxes em dia), `docs/PORTAR_JOGO.md` (adaptar/criar um jogo de
arcade), `docs/PEDAGOGIA.md` (princípios e como escrever um jogo de conteúdo), `docs/ILUSTRACOES.md` (plano das
ilustrações que faltam; cenas em `content/ilustracoes.csv`, lotes por `tools/arte-pedidos.py`), `docs/PILOTO.md`
(piloto com turmas, teste de uso, teste em aparelhos) e `docs/revisao-pedagogica/` (caderno para o(a) pedagogo(a),
gerado por `pnpm revisao`; gere de novo depois de mudar objetivos, erros ou jogos).

## Comandos

Monorepo pnpm 9 + Turborepo, Node >= 22.

```bash
corepack enable     # pnpm vem do corepack
pnpm install
cp .env.example apps/api/.env
pnpm dev            # API :3001 (tsx watch) + web :5173 (Vite faz proxy de /api)
pnpm lint | pnpm typecheck | pnpm test | pnpm build
pnpm test:e2e       # Playwright (apps/web/e2e): sobe API :3101 com PGlite novo + Vite :5174; computador e celular
pnpm db:generate    # drizzle-kit: migração SQL a partir de apps/api/src/db/schema.ts
pnpm revisao        # caderno de revisão pedagógica (CSV) em docs/revisao-pedagogica/
pnpm --filter @portal/games exec vitest run src/memoria     # testes de um jogo
pnpm --filter @portal/api exec vitest run -t "telemetria"   # um teste da API
```

Sem `DATABASE_URL` a API usa PGlite em `apps/api/.data/pglite` (apague a pasta para zerar); com o banco vazio e
`SEED_DEMO=true` nasce a escola de demonstração. Logins da demo na tabela do `README.md` (gestora:
`gestor@gestor.com` / `gestor123456`). A web só tem os testes de ponta a ponta (`pnpm test:e2e`: turma → partida →
painel, visitante, resumo semanal); confira mudanças de tela no navegador, também em tamanho de celular em pé e
deitado.

## Arquitetura

### `packages/shared` (contrato, puro)

- `skills.ts`: as 11 habilidades (nome, ícone, o que é, dica para casa/escola).
- `catalog.ts`: ficha de cada jogo — idades, habilidades com pesos (a principal vale 1), `kind`, métrica principal
  (`score`/`time`/`distance`) e `prior` (valor "bom" aos 4 e aos 10 anos). **Jogo novo precisa da ficha aqui, com o
  mesmo `id` do registro em `packages/games/src/index.ts`.**
- `telemetry.ts`: `sessionPerformance` (métrica principal 75 % + precisão 25 %; prior até haver 20 partidas na faixa
  etária, depois percentis), `skillProfile` (média ponderada por peso × recência, meia-vida 30 dias, confiança e
  tendência), `strengths`/`needs`/`unexplored`, `gamesForSkill`, `parseResult` ("mm:ss.cc", "N m").
- `schemas.ts`: entradas Zod e DTOs (`SessionInput` é o resumo de uma partida; `items` = respostas item a item).
- `learn/`: objetivos de aprendizagem com código BNCC, dica para casa e para a sala (`objectives/<grupo>.ts`), erros
  típicos, `mastery()` (4 degraus: ainda não começou, aprendendo, quase lá, já sabe), `isNoise()` (partida ao acaso),
  DTOs e frases dos painéis (`report.ts`: `childSentence`, `bimesterOf`).
- `catalog-learn/<grupo>.ts`: fichas dos jogos de conteúdo (`learnGame({...})`, com `objectives` e `needsVoice`).
  `PLAYABLE_GAMES` tira os que dependem de voz enquanto `VOICE_ENABLED = false`.

### `packages/games` (os jogos)

- Cada jogo em `src/<id>/`: `engine.ts` (regras puras, `RULES`, `rng`), `engine.test.ts` (com piloto automático e o
  bloco "nas telas do portal": `LANDSCAPE_SCREENS`/`PORTRAIT_SCREENS` de `shared/screens.ts`), `render.ts`, `text.ts`
  (pt-BR/en/es), `index.tsx` (laço, entrada, painéis). Contrato em `types.ts` (`MiniGame`: `touch`, `orientation`,
  `pauseKey`, `directsHer`). Siga `docs/PORTAR_JOGO.md`.
- `core/`: idioma (`useLang`), `GameEvent`/`GamePhase`, gestos e caretas do mascote, `isTouch`, `renderRatio`,
  `localPoint` (**nunca** `e.clientX` direto: a área pode estar reduzida).
- `shared/`: `ui.tsx` (View/Text/Pressable/StyleSheet em DOM, herança do React Native), `Panel.tsx` (painel infantil
  com 🔊), `loop.ts` (`useFrameLoop`, `useGameKeys`, recordes no localStorage), `draw.ts`, `layout.ts` (`arenaLayout`,
  `herBody`: o mascote é parte da cena), `screens.ts` (`hostLayout`: área lógica ≥ 640 px de altura em paisagem,
  ≥ 480 de largura em retrato; mascote embaixo à direita), `audio/` (MIDI embutido, sintetizador WebAudio).
- `host/`: `GameHost` (tela cheia, escala, barra, botões de toque, girar o aparelho), `Mascot` (o Guará: usa a arte
  de `mascot-art.ts` — `/mascote/<pose>.webp`, `artPortrait()` dá as caretas como imagem, com o recorte do rosto por
  pose — e cai no SVG de `mascot-svg.ts` se a imagem não carregar), `TouchControls` (botões que disparam `KeyboardEvent`
  sintético — o jogo só escuta o teclado), `recorder.ts` (`SessionRecorder`: fases → tempo jogado sem pausas; eventos →
  acertos/erros; fecha a partida em `over`/`won`/sair).
- `learn/` (jogos de conteúdo): cada jogo é uma `LearnGameDef` (dados + gerador de itens) em `learn/games/<grupo>/`
  sobre 13 moldes em DOM (`molds/`: escolher, ordenar, parear, montar, digitar, separar, traçar, tocar, robô, sudoku,
  pintar, respirar, estátua) e visuais em SVG (`visuals/`). `engine.ts` (`LearnRun`) faz nível adaptativo, revisão
  espaçada, intercalação, dicas e pontuação; `LearnGame.tsx` vira `MiniGame` (`learnMiniGame`); `store.ts` guarda nível e
  revisão por jogador (`setLearnPlayer`, chamado em `Play.tsx`). Todo grupo tem teste com `checkGame` (valida cada item
  gerado em todos os níveis) e `variety`. Ver todos os moldes em `/jogar/laboratorio`. Itens escritos em planilha:
  `content/<nome>.csv` → `node tools/planilha-itens.mjs` → `learn/banks/<nome>.ts` → `bankGame()`. Figuras dos itens: `Emo` troca o emoji pela ilustração de
  `/figuras/<id>.webp` quando ela existe (`learn/figuras.ts`, gerado por `tools/figuras.py`). A memória do jogo
  (nível e revisão) sincroniza com a API quando há criança com token (`mergeLearnMemory`/`onLearnSave`, em `Play.tsx`).
- Casuais novos (Fase 13, inclusive Dama e Xadrez): registro em `novos/<grupo>.ts` e ficha em
  `shared/src/catalog-arcade/<grupo>.ts`. Jogo a dois no mesmo aparelho manda `mode: 'dois-jogadores'` (fica fora do
  desempenho). O Xadrez usa a cópia do motor do Peão Brabo em `xadrez/engine/`.
- Os jogos são compilados junto com a web (o `tsconfig` da web desliga `noUncheckedIndexedAccess` por isso) e ficam
  num chunk à parte (`Play` em lazy). O resto do site importa só `@portal/games/mascot` (SVG) e
  `@portal/games/mascot-art` (URLs da arte), nunca `@portal/games`, para não puxar os jogos para o bundle principal.
- Mudo dos jogos: `localStorage['minijogos:mudo']` (`shared/audio/player.ts`); o "plop" das bolhas do início respeita
  a mesma chave.

### API (`apps/api`): Fastify 5 + Drizzle

- `buildApp` monta o `Ctx` (config, db, `MemoryStore`, `Clock`). Módulos em `src/modules/*`; rotas validam
  (`lib/validate.ts`) e chamam serviços. Permissões em `modules/access.ts` (admin > gestor > educador; responsável só
  as crianças de `guardian_links`).
- Tokens: adulto = JWT 15 min + cookie `guara_rt` rotativo com detecção de reuso (modelo do Xadrez); mutações com
  cookie exigem `x-guara-csrf: 1`. Criança = JWT 60 dias (`typ: 'kid'`) guardado no aparelho, invalidado ao subir
  `children.token_version` ("desconectar dos aparelhos").
- Telemetria (`modules/telemetry`): lote de até 50 partidas, id gerado no aparelho (`onConflictDoNothing`), descarta
  jogo desconhecido e datas absurdas; visitante manda só a idade. `getDeciles` (cache 10 min) calcula os percentis por
  jogo × faixa etária (`percentile_cont`), usados na chegada e recalculados nos painéis (`modules/dash`).
- Aprendizagem (`modules/learning`): na chegada, respostas das partidas novas vão para `item_attempts` (12 meses) e o
  domínio de cada objetivo é recalculado (`mastery`, mudanças em `mastery_events`). Rotas de aprendizagem e semana da
  criança, mapa da turma (grupos de reforço, erros típicos), tarefas (`assignments`), anotações (`notes`, só equipe),
  "isso combina?" (`mastery_feedback`), limite diário, visão da escola (adesão, bimestres, cobertura BNCC), CSV e rede
  de escolas (`orgs.parent_id`, kind `network`).
- Resumo semanal por e-mail (`modules/email`): segunda 8h de Brasília, a quem ligou `users.weekly_email`, com as
  crianças vinculadas e as da família; `weekly_emails` evita repetir; `SMTP_URL`/`MAIL_FROM` (sem eles não envia);
  cancelar por `/descadastrar` e `List-Unsubscribe` (token com emissor próprio, não serve de login).
- Piloto: "isso combina?" (`mastery_feedback`, com o degrau mostrado) → `GET /admin/pilot` e a seção da
  Administração. Visitante: teto de 200 partidas por IP por dia; limpeza diária (respostas > 12 meses, visitantes
  > 180 dias, sessões vencidas). Rotas da criança passam por `kidFromToken` (confere `token_version`).
- Banco: `src/db/schema.ts`, migrações em `drizzle/` (rodam no boot com advisory lock). PGlite em dev (trava por PID,
  ver Xadrez). Não rode o prettier sobre `drizzle/meta`. Seed de demonstração em `db/bootstrap.ts`.
- Testes (`apps/api/test`): `setupApp()` com PGlite em memória e `ManualClock`.

### Web (`apps/web`): React 19 + Vite 6 + Tailwind 4

- Área das crianças (`pages/kid`): botões grandes, emoji, 🔊 em tudo que é texto importante (**voz desligada** por
  `VOICE_ENABLED = false` em `packages/shared/src/constants.ts` até a voz oficial; `SpeakButton` some, `speakText`/`speak` calam).
  O início usa `components/CerradoNight.tsx` (fundo animado em CSS/SVG; variante `short:` para celular deitado). Quem joga fica em
  `lib/kid.ts` (criança com token ou visitante com idade). `lib/telemetry.ts`: fila no localStorage, envio em lote.
- Vitrine (`pages/kid/Games.tsx`): filtro de idade + `components/CategoryCarousel.tsx` ("Tudo" e uma categoria por
  habilidade, contagem para a idade escolhida).
- Painel (`pages/painel`, `components/AdultLayout.tsx`): escola escolhida em `?org=`. Regra das telas: frase antes de
  número (`SentenceCard`), degraus com ícone + rótulo (`MasteryBadge`, rampa azul de 4 passos), toda informação
  termina numa ação, "?" que explica os termos (`Help`), "ver todos os dados" por último (`components/learning.tsx`).
  Criança: frase, para praticar, semana, mapa por área, conquistas, enganos, anotações, tempo de tela, ficha para
  imprimir. Turma: `ClassMap.tsx`. Escola/família/rede: `SchoolLearning.tsx`. `/painel/como-ler` e `/painel/relatorio`
  (impressão: `@media print` em `styles.css`). Gráficos próprios em `components/charts.tsx`.

### Visual e arte

- Interface no design system do Xadrez: tokens em `apps/web/src/styles.css` (`night*`, `gold`, Russo One + Inter),
  variantes `wide:` (paisagem larga) e `short:` (altura ≤ 520 px). Ícones lucide só na interface dos adultos e em
  controles.
- Para as crianças, a arte é ilustração kawaii gerada por IA (o usuário reprovou mascote desenhado em SVG e selos de
  ícone de traço nos jogos): Guará em `apps/web/public/mascote/*.webp` (16 poses, briefing e origem em
  `docs/MASCOTE_BRIEFING.md`) e uma ilustração por jogo em `apps/web/public/icones/<id>.webp` (`GameArt`/`GameBadge`
  em `components/icons.tsx`, com o selo lucide como reserva). **Jogo novo precisa da ilustração**, no mesmo estilo,
  com `mascote/neutral.webp` como referência; o PNG gerado passa por `python3 tools/arte.py icones <pasta>` (ou
  `mascote`), que recorta pelo alfa e grava o WebP no tamanho certo. Gerar imagem usa a skill `/DCR-equipeIA`, que só
  o usuário pode chamar.

## Deploy (VPS com Dokploy)

- `infra/nginx.conf`: `index.html` (inclusive o fallback) com `Cache-Control: no-cache`; `/assets/` com
  `public, max-age=31536000, immutable`; `/mascote/`, `/icones/`, `/figurinhas/`, `/figuras/` e `/trilha/` (sem hash no nome) com 1 dia; proxy de `/api` (prefixo removido, `proxy_cookie_path /auth /api/auth`).
  Mexeu? Confira com `curl -I`.
- Dokploy **Compose** com `docker-compose.prod.yml` (web nginx, api, postgres, backup). Aliases de rede `guara-api` e
  `guara-db` (outros projetos rodam na mesma VPS). `SEED_DEMO` fica desligado em produção.
- Depois do push com autodeploy, só diga que publicou depois de conferir: hash do bundle no HTML do domínio = build
  local, `/api/health` respondendo e cabeçalhos de cache certos.
