# Pedagogia dos jogos de conteúdo

Como os jogos de conteúdo do GuaráGames ensinam, e como escrever um jogo novo. Vale para todo jogo em
`packages/games/src/learn/games/`. Os princípios estão no motor (`learn/engine.ts`) e nos moldes
(`learn/molds/`); o jogo só escolhe o molde e gera bons itens.

> Proposta inicial, escrita sem revisão de pedagogo(a). Antes da primeira leva ir para as escolas, um(a)
> pedagogo(a) revisa os princípios, os objetivos e os itens (ROADMAP, Fase 7).

## Princípios (e onde cada um está no código)

| Princípio                                                    | Como aparece                                                                                                          |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **Um objetivo por item**, dito em uma frase e ligado à BNCC  | `Item.objective` → `OBJECTIVES` (`packages/shared/src/learn/objectives/`)                                             |
| **Do concreto ao abstrato**                                  | Os níveis do gerador: nível 1 com objetos (emoji, quadro de dez), depois figuras, por último números e letras         |
| **Dificuldade que se ajusta** (~80 % de acerto)              | Motor: 3 acertos de primeira sobem o nível, 2 erros descem                                                            |
| **Recordar em vez de reler**                                 | A criança sempre responde antes de ver a resposta; `flashMs` para lembrar o que sumiu                                 |
| **Revisão espaçada**                                         | Motor: errado volta 3 itens depois e na próxima partida; certo volta em 1, 3, 7 e 21 dias                             |
| **Prática intercalada**                                      | Motor: a partir do nível 2, 1 em cada 4 itens é de um nível já vencido                                                |
| **Retorno imediato que explica**                             | `Item.explain` aparece quando a resposta é mostrada; sem "X" vermelho nem perda de vida                               |
| **Dicas em degraus**, sem punição                            | Botão 💡: 1 = `Item.hint`; 2 = o molde tira opções erradas ou monta parte; 3 = mostra                                 |
| **Elogio ao esforço**                                        | Frases do motor ("Que esforço bonito!"); nada de ranking entre crianças                                               |
| **Partidas curtas**                                          | `rounds`: 5–6 itens (4–5 anos), 6–8 (6–7), 8–10 (8–10); relógio só com `timed` (8+), sempre opcional                  |
| **Pouca coisa na tela; sem leitura obrigatória antes dos 7** | Enunciados de até ~8 palavras; para 4–5 anos, figuras e não texto nas opções                                          |
| **Pensar sobre o que fez**                                   | Fim da partida: "Como foi para você?" (fácil / mais ou menos / difícil) → `metrics.reflection`                        |
| **Erros que ensinam**                                        | Cada distrator pode ter `error` (erro típico); o painel do professor mostra os mais comuns com a dica de como retomar |

## Lista de conferência de um jogo novo

- [ ] Ficha no catálogo (`packages/shared/src/catalog-learn/<grupo>.ts`, com `learnGame({...})`) com o mesmo `id`
      do jogo, idades, habilidades com pesos (a principal vale 1), `objectives` e `needsVoice` se depender de ouvir.
- [ ] Objetivos novos em `packages/shared/src/learn/objectives/<grupo>.ts`: título começando por verbo e sem jargão,
      código BNCC real, `homeTip` (5 minutos sem tela) e `classTip` (como retomar em sala).
- [ ] Gerador puro (só usa o `rng` recebido), com 3 a 6 níveis do concreto ao abstrato, `key` estável e curta
      (igual para o mesmo conteúdo), `hint` em todo item e `explain` onde houver o que explicar.
- [ ] Distratores plausíveis, de preferência os erros típicos (`error`), nunca absurdos.
- [ ] Teste em `<grupo>.test.ts` com `checkGame(def)` vazio e `variety(def, nível)` ≥ 3 em cada nível.
- [ ] Conteúdo adequado: sem violência, sem marcas, respeito à diversidade; palavras do português do Brasil.
- [ ] Sem depender de cor sozinha (cor + forma ou nome) e sem leitura obrigatória para 4–5 anos.

## Moldes

| Molde     | Para quê                                                   | Campos                                                                  |
| --------- | ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| `choice`  | Tocar na resposta (2–6 opções)                             | `options`, `answer`                                                     |
| `order`   | Pôr em ordem (números, cenas, passos)                      | `pieces` na ordem certa                                                 |
| `match`   | Ligar pares                                                | `pairs`                                                                 |
| `build`   | Montar com fichas (letras, sílabas, palavras)              | `target`, `bank` (= target + distratores)                               |
| `type`    | Digitar (teclado de letras, de números ou o do computador) | `answer`, `accept`, `keyboard`                                          |
| `sort`    | Separar em 2–4 caixas                                      | `bins`, `things[].bin`                                                  |
| `trace`   | Traçar com o dedo (caixa 0..100)                           | `strokes` (caminhos SVG, na ordem e no sentido certos)                  |
| `tap`     | Tocar N vezes ou repetir um ritmo                          | `count` ou `rhythm` (ms)                                                |
| `robot`   | Programar o robô numa grade                                | `cols`, `rows`, `start`, `goal`, `walls`, `turns`, `loops`, `maxBlocks` |
| `sudoku`  | Sudoku de figuras 4×4                                      | `symbols`, `solution`, `givens`                                         |
| `paint`   | Pintar a malha (copiar o modelo ou seguir coordenadas)     | `palette`, `target`, `show`                                             |
| `breathe` | Respiração guiada (sem certo e errado)                     | `cycles`, `inMs`, `outMs`                                               |
| `freeze`  | Estátua (autocontrole)                                     | `durationMs`, `stops`                                                   |

**Visuais** (`Item.visual` e `Option.visual`): `emojis` (contar), `big` (texto/numeral/emoji grande, `font: 'school'`
para letra de escola), `tenframe`, `clock`, `fraction`, `numberline`, `coins` (real, em centavos), `shape`, `bars`,
`balance`, `angle`, `chess`, `coords`, `map` (Brasil em ladrilhos; dados em `learn/data/brasil.ts`), `pattern`,
`scene` (emoji posicionados), `row` (vários lado a lado com separadores "+", "=").

Exemplos completos de cada molde: `packages/games/src/learn/games/base/index.ts`. Para ver todos na tela:
`/jogar/laboratorio`.

## Voz

A narração está desligada (`VOICE_ENABLED = false`) até a voz oficial do Guará. Todo item já traz `say` (ou usa o
enunciado). Jogos que só funcionam ouvindo (som inicial, ditado, idiomas de ouvido) têm `needsVoice: true` na ficha
e ficam fora da vitrine enquanto a voz estiver desligada.

## Escrever itens numa planilha (sem programar)

Para jogos de perguntas ("tocar na resposta"), os itens podem ser escritos numa planilha:

1. Copie `content/curiosidades-do-cerrado.csv` (abre no Excel, Google Planilhas ou LibreOffice) e escreva uma
   pergunta por linha. Colunas: `nivel` (1, 2, 3…), `objetivo` (id de um objetivo em
   `packages/shared/src/learn/objectives/`), `enunciado`, `figura` (emoji, opcional), `resposta`, `errada1`…`errada3`
   com o `erro1`…`erro3` (erro típico, opcional), `dica` e `explicacao`.
2. Salve como CSV e rode `node tools/planilha-itens.mjs content/<nome>.csv`: o script confere as linhas e gera
   `packages/games/src/learn/banks/<nome>.ts`.
3. Registre o jogo com `bankGame({ id, name, howTo }, ROWS)` (ver "Curiosidades do Cerrado" em
   `learn/games/base/index.ts`) e a ficha no catálogo; os testes conferem objetivos, erros típicos e itens.
