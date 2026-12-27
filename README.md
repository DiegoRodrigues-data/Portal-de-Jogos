# GuaráGames · Portal de Jogos

O nome homenageia o **lobo-guará**, o maior canídeo da América do Sul e símbolo do Cerrado.

Portal de jogos para crianças de **4 a 10 anos**, no computador, tablet ou celular. Os jogos (casuais, educativos e
de aprendizagem) são organizados por **idade** e por **habilidade** — coordenação motora, agilidade, atenção,
memória, lógica, noção espacial, ritmo, planejamento, leitura e escrita, matemática e idiomas — e **toda partida vira
telemetria**: um painel mostra a gestores de escola e às famílias os pontos fortes de cada criança e o que vale
praticar, com dicas e jogos recomendados.

Segue a arquitetura do projeto `../Xadrez` (Peão Brabo). Os jogos vieram de `../Char/Mini_Jogos`, adaptados para o
navegador e para o toque, com o mascote **Guará** (um lobo-guará cartoon) no lugar da personagem original.

## Como rodar localmente

Requisitos: **Node 22+** e **pnpm 9** (via `corepack`). Docker é opcional.

```bash
corepack enable                  # ou use "corepack pnpm" no lugar de "pnpm"
pnpm install
cp .env.example apps/api/.env
pnpm dev                         # API em :3001 e web em :5173
```

Sem `DATABASE_URL` a API usa **PGlite** (Postgres em WASM) em `apps/api/.data/pglite`; apague a pasta para zerar.
Com o banco vazio, `SEED_DEMO=true` cria uma escola de demonstração (3 turmas, 32 crianças) e uma família, com
partidas simuladas dos últimos 60 dias:

| Quem                                         | E-mail                       | Senha                                                   |
| -------------------------------------------- | ---------------------------- | ------------------------------------------------------- |
| Gestora da escola                            | `gestor@gestor.com`          | `gestor123456`                                          |
| Educadora                                    | `educadora@guaragames.local` | `guara12345`                                            |
| Responsável (família + 2 crianças da escola) | `familia@guaragames.local`   | `guara12345`                                            |
| Administração da plataforma                  | `admin@guaragames.local`     | `admin12345` (variáveis `ADMIN_EMAIL`/`ADMIN_PASSWORD`) |

Para entrar como criança: em `/`, "Entrar na minha turma", e o código da turma que aparece em Painel → Turmas e
crianças. Ou "Jogar agora" como visitante (só a idade).

## Comandos

| Comando                                       | O que faz                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                                    | API (tsx watch) + web (Vite)                                            |
| `pnpm test`                                   | testes (Vitest): motores dos jogos nas telas do portal, telemetria, API |
| `pnpm test:e2e`                               | ponta a ponta (Playwright): turma → partida → painel, no PC e celular   |
| `pnpm lint` / `pnpm typecheck` / `pnpm build` | qualidade e build de produção                                           |
| `pnpm db:generate`                            | gera migração SQL a partir de `apps/api/src/db/schema.ts`               |

## Estrutura

```
apps/
  api/        Fastify 5 + Drizzle (Postgres/PGlite): contas, escolas, turmas, crianças, telemetria, painéis
  web/        React 19 + Vite 6 + Tailwind 4 + TanStack Query + Zustand: área das crianças e painel dos adultos
packages/
  shared/     habilidades, catálogo dos jogos, cálculo de desempenho e perfil, esquemas Zod
  games/      os jogos de arcade (motores puros + canvas), os de conteúdo (learn/), GameHost, mascote Guará, botões de toque, gravador de telemetria
infra/        nginx.conf e scripts de backup
docs/         PORTAR_JOGO.md (como adaptar ou criar um jogo)
```

Detalhes: [CLAUDE.md](CLAUDE.md) (arquitetura), [DECISIONS.md](DECISIONS.md) (decisões e riscos),
[ROADMAP.md](ROADMAP.md) (andamento e próximos jogos).

## Como funciona

- **Crianças** não têm e-mail nem senha: a escola (ou a família) cadastra primeiro nome, mês de nascimento e avatar.
  No aparelho, a criança digita o código da turma, toca no próprio bichinho e, se a escola quiser, toca duas figuras
  (senha de figuras). O aparelho lembra dela por 60 dias.
- **Partidas** ficam numa fila no aparelho e sobem em lotes (funciona sem rede e reenvia depois, sem duplicar).
- **Nota de habilidade (0–100)**: cada partida é comparada com o esperado para a idade e, quando há 20+ partidas na
  mesma faixa etária, com a distribuição real (percentis); a precisão (acertos × erros) também conta. Cada habilidade
  é a média ponderada das partidas dos jogos que a treinam (pesos no catálogo), com as recentes pesando mais.
- **Painéis**: escola (números, habilidades, turmas × habilidades, faixas etárias, quem precisa de atenção, destaques,
  atividade, jogos), turma (criança × habilidade) e criança (pontos fortes, o que melhorar com dicas, comparação com
  colegas da mesma idade, jogos recomendados, partidas). Responsáveis veem só as crianças vinculadas pelo código.

## Jogos de conteúdo e aprendizagem

Além dos jogos de habilidade (arcade), o portal tem **jogos de conteúdo** para 4 a 10 anos — matemática, leitura e
escrita, idiomas, ciências, mundo e sociedade, emoções, lógica e artes — escritos sobre moldes comuns
(`packages/games/src/learn`, ver `docs/PEDAGOGIA.md`). O jogo se ajusta à criança (nível), traz de volta o que ela
errou (revisão espaçada), dá dicas em degraus e explica a resposta. Cada resposta vai para o painel ligada a um
**objetivo de aprendizagem da BNCC**, que aparece em 4 degraus: ainda não começou, aprendendo, quase lá e já sabe.

- Família: resumo da semana (dias que brincou, conquistas, uma coisa para praticar em casa, tempo de tela).
- Professor: mapa da turma por conteúdo, grupos de reforço sugeridos, enganos mais comuns, tarefas e anotações.
- Gestão: adesão por turma, evolução por bimestre, cobertura da BNCC, planilha (CSV), relatório para imprimir e
  visão de rede de escolas.
- Criança: missão do dia, mapa da aventura e álbum de figurinhas do Cerrado; aviso de pausa pelo tempo combinado.

A narração está desligada até a voz oficial do Guará; os jogos que só funcionam ouvindo ficam fora da vitrine.
Para ver todos os moldes: `/jogar/laboratorio`. A criança com conta continua de onde parou em outro aparelho (o nível
e a revisão de cada jogo sincronizam com a API). "Letra grande" fica na vitrine e na conta.

**Escrever perguntas sem programar:** uma planilha em `content/<nome>.csv` (colunas em `docs/PEDAGOGIA.md`) e
`node tools/planilha-itens.mjs content/<nome>.csv` gera o banco de itens validado.

## Jogos casuais (Fase 13)

Além dos 25 jogos de arcade de origem, há jogos casuais para 4–5 anos (toque simples, sem perder), de arrastar,
segurar e desenhar, de física e quebra-cabeça, de agilidade e ritmo, **a dois no mesmo aparelho** (a partida conta
só como tempo jogado, não entra na nota) e de tabuleiro: **Dama** (regras brasileiras), **Dama Rápida** (6×6),
**Xadrez** (o Guará joga pelo motor do Peão Brabo, com níveis por idade, dica e desfazer) e **Xadrez dos Peões**.

## Deploy (VPS com Dokploy)

1. No Dokploy, crie um serviço **Compose** apontando para este repositório e o arquivo `docker-compose.prod.yml`.
2. Variáveis: `POSTGRES_PASSWORD`, `JWT_SECRET` (longo e aleatório), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PUBLIC_WEB_URL`
   (ex.: `https://jogos.seudominio.com`). Opcional: `SIGNUP_OPEN=false` para só a administração criar escolas.
   Resumo semanal por e-mail (opcional): `SMTP_URL` (ex.: `smtps://usuario:senha@smtp.provedor.com:465`) e
   `MAIL_FROM` (remetente aceito pelo provedor, com SPF/DKIM do domínio). Sem `SMTP_URL`, o resumo fica só no
   painel. Depois do deploy, em Administração → "Resumo semanal por e-mail", mande um teste.
3. Em **Domains**, aponte o domínio para o serviço **web**, porta **80**, com HTTPS. Se aparecer `404 page not found`
   com o certificado `TRAEFIK DEFAULT CERT` e os containers saudáveis, o domínio foi criado depois do container:
   confira serviço/porta e faça um novo Deploy.
4. Faça o Deploy. A API aplica as migrações ao subir e cria a conta de administração.
5. Confira depois de cada deploy:

```bash
curl -s https://SEU_DOMINIO/api/health                               # {"status":"ok","dbKind":"postgres","mail":"smtp",...}
curl -sI https://SEU_DOMINIO/ | grep -i cache-control                 # no-cache
curl -sI https://SEU_DOMINIO/painel/x | grep -i cache-control         # no-cache (fallback da SPA)
curl -s https://SEU_DOMINIO/ | grep -o '/assets/index-[^"]*\.js'      # mesmo hash do build local
curl -sI https://SEU_DOMINIO/assets/<arquivo>.js | grep -i cache-control   # public, max-age=31536000, immutable
```

Backups diários do Postgres no volume `backups` (14 dias); para restaurar, pare a `api` e rode
`infra/backup/restore.sh /backups/guara-<data>.sql.gz` no container `backup`.

## Licença

Código aberto sob a licença [MIT](LICENSE). As senhas que aparecem neste repositório são só da demonstração local: em
produção a API recusa os valores padrão de `JWT_SECRET` e `ADMIN_PASSWORD`, e `SEED_DEMO` fica desligado.
