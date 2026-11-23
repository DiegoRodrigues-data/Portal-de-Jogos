# Decisões, riscos e pendências

## Decisões de arquitetura

| Tema | Escolha | Motivo |
| --- | --- | --- |
| Nome e mascote | **GuaráGames**, em homenagem ao lobo-guará; o mascote é o Guará, um lobo-guará cartoon | Pedido do usuário |
| Visual | Design system do Peão Brabo (../Xadrez): tema noturno, destaque dourado, Russo One + Inter, ícones lucide; jogos e habilidades com selos de ícone em gradiente (`components/icons.tsx`) | Pedido do usuário: mesma identidade e iconografia profissional |
| Base do projeto | Mesmos padrões do Xadrez: monorepo pnpm + Turbo, Fastify + Drizzle, PGlite em dev, React + Tailwind 4, Dokploy | Pedido do usuário; reaproveita o que já foi provado em produção |
| Jogos | Os 23 do `Char/Mini_Jogos`, com os motores intactos e uma camada de compatibilidade (`core/`, `shared/ui.tsx`) | Mantém os 500+ testes de jogabilidade e as regras afinadas; a adaptação mexe no mínimo (entrada, escala, telemetria) |
| Personagem dos jogos | Mascote próprio **Guará** (lobo-guará cartoon, SVG; arte final pode vir da skill /DCR-equipeIA) na mesma caixa e proporção da personagem original | Vários jogos usam a personagem como parede, alvo ou chão; trocar por um mascote evita reescrever as mecânicas |
| Celular | Área lógica mínima (640 px de altura deitado, 480 de largura em pé) mostrada com `transform: scale` | Os motores foram afinados para telas grandes (velocidades em px/s); a escala mantém a dificuldade em qualquer tela |
| Toque | Botões que disparam teclas sintéticas, ou toque/arrasto direto no canvas | O jogo não precisa saber de toque; cada jogo escolhe o que é mais natural para crianças (arrastar a cesta, tocar a carta) |
| Telemetria | Resumo por partida (não cada evento), gerado no aparelho, fila local + lote idempotente | Pouco tráfego, funciona sem rede, reenvio seguro; o resumo basta para as habilidades |
| Nota de habilidade | Estimativa por idade (catálogo) até haver 20 partidas na faixa etária; depois percentil real; + precisão | Começa útil no primeiro dia e se calibra sozinha com os dados; percentil por faixa etária é justo entre idades |
| Pesos das habilidades | Fixos por jogo no catálogo (principal = 1) | Transparente e fácil de revisar com pedagogos; calibrar com dados fica no roadmap |
| Crianças | Sem conta: primeiro nome, mês de nascimento, avatar; entrada por código da turma + senha de figuras opcional | Crianças de 4 a 10 anos não usam e-mail/senha; minimização de dados (LGPD art. 14) |
| Responsáveis | Código por criança entregue pela escola; família também pode ser uma "organização" própria | Cobre os dois usos: escola que acompanha a turma e família que usa em casa |
| Visitantes | Jogam sem entrar; só a idade vai para o servidor, sem identificação | Alimenta a distribuição real por idade sem coletar dado pessoal |
| Gráficos | Componentes próprios (SVG/HTML), rampa sequencial azul validada (daltonismo e contraste), status com ícone + rótulo | Sem dependência pesada; segue as regras da skill de visualização |
| Idioma | Portal em português; os jogos mantêm pt-BR/en/es (Forca em inglês e espanhol usa as listas dos outros idiomas) | Público brasileiro; os textos em 3 idiomas viram matéria-prima dos jogos de idiomas |
| Login com Google | Não nesta versão (só e-mail e senha) | Escolas costumam criar contas para educadores; Google fica para depois se for pedido |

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
