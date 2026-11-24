# Plano das ilustrações (jogos novos e figurinhas)

**Andamento:** concluído em 23/11/2026. Os 190 jogos e as 24 figurinhas têm ilustração (Copilot, 11 chamadas;
185 de 189 aprovadas de primeira, 4 refeitas). Jogo novo: acrescente a cena em `content/ilustracoes.csv` e rode
`python3 tools/arte-pedidos.py <pasta>`, que só monta o que falta.

Situação antes do plano: só os 25 jogos de origem tinham ilustração; os jogos das Fases 8 a 13 e as figurinhas do
álbum apareciam com o selo de ícone ou com emoji.

## O que falta: 189 imagens

| Prioridade | O quê                                                                        | Quantas | Por quê nesta ordem                                                              |
| ---------- | ---------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------- |
| 1          | Jogos casuais da Fase 13 (inclui Dama e Xadrez)                              | 24      | os mais procurados na vitrine "Tudo"                                             |
| 2          | Jogos de conteúdo que começam aos 4 anos                                     | 28      | as crianças menores dependem mais da figura (ainda não leem o nome)              |
| 3          | Jogos de conteúdo que começam aos 5 ou 6 anos                                | 49      |                                                                                  |
| 4          | Jogos de conteúdo de 7 anos em diante                                        | 58      |                                                                                  |
| 5          | Jogos que dependem de voz (fora da vitrine enquanto a voz estiver desligada) | 6       | só aparecem quando a voz voltar                                                  |
| 6          | Figurinhas do álbum do Cerrado                                               | 24      | trocam o emoji, que às vezes erra a cor do bicho (a arara-canindé aparece verde) |

A cena de cada uma está em **`content/ilustracoes.csv`** (uma frase por imagem, em português), na ordem acima.
Dá para revisar e mudar as cenas antes de gerar, inclusive com a pedagoga. Cada cena tem o Guará fazendo a ação
do jogo, com 1 a 3 objetos que contam do que se trata. Nas figurinhas aparece só o bicho, com as cores reais, e
o Guará só na figurinha dele.

## Estilo e referências

O mesmo estilo dos 25 ícones aprovados, gerados pelo Copilot em 23/11, todos aprovados:

- ilustração vetorial kawaii, contorno marrom-avermelhado (nunca preto) e cores chapadas;
- fundo transparente e composição compacta num quadrado;
- sem texto. Só número ou letra grande quando a cena pede.

Personagem e referências: `docs/MASCOTE_BRIEFING.md`. Cada pedido leva três referências: `mascote/neutral.webp`
(personagem) e `icones/memoria.webp` e `icones/pega-presente.webp` (estilo). O texto de estilo fica em
`tools/arte-pedidos.py`.

## Como gerar

1. `python3 tools/arte-pedidos.py <pasta de trabalho> [--prioridade 1]` monta os lotes de até 20 pedidos. Cada lote
   é um `pedidos.json` no formato do `chamar.py` da skill /DCR-equipeIA. Entram só as imagens que ainda não
   existem, então dá para rodar de novo depois de um lote.
2. A skill /DCR-equipeIA (só o usuário chama) gera cada lote com o **Copilot**, em série e em segundo plano. Os
   arquivos ficam na pasta de trabalho, nunca direto no projeto. O **Codex** fica de reserva se o Copilot bater o
   limite (rende ~30 imagens por janela).
3. **Conferência de cada imagem** (Claude olha uma por uma, numa folha de contato por lote):
   - **O Guará:** é ele e não uma raposa (orelhas bem grandes, pernas finas com meias escuras, crina escura,
     ponta da cauda branca).
   - **A cena:** dá para reconhecer o jogo mesmo pequena (o selo da lista tem 40 px).
   - **Sem defeitos de imagem:** nada de texto inventado ou letras tortas, fundo transparente de verdade, nada
     cortado na borda.
   - **Figurinhas:** cores reais do bicho (a arara-canindé azul e amarela, o jabuti-piranga com manchas vermelhas…).
   - **Reprovada:** fica guardada com o sufixo `-reprovada` (nunca apagada) e é gerada de novo uma vez. Se falhar
     outra vez, vai para você decidir.
4. As aprovadas passam por `python3 tools/arte.py icones <pasta>` (WebP 384 px em `apps/web/public/icones/`) ou
   `python3 tools/arte.py figurinhas <pasta>` (WebP 256 px em `apps/web/public/figurinhas/`). O portal usa a
   imagem assim que o arquivo existe: `GameArt` e `StickerArt` caem no selo ou no emoji enquanto ela não existe.
5. Conferir no navegador (vitrine, carrossel, missão, álbum) e registrar a origem em `docs/MASCOTE_BRIEFING.md`
   ("Origem da arte"): ferramenta, data e quantas foram refeitas.

## Lotes, custo e tempo

- **11 lotes:**
  - 9 de jogos: 20 + 20 + … + 5. O último reúne os 5 que dependem de voz e entram depois dos outros.
  - 2 de figurinhas: 20 + 4.
- **Copilot:** cada lote é uma chamada, ou seja, 1 requisição premium (modelo `auto`, multiplicador 1), mais os
  créditos de imagem de cada figura.
  - Estimativa: **11 requisições + ~189 imagens**, e mais 1 ou 2 chamadas para refazer as reprovadas (~10 %).
  - Tempo: ~10 min por lote em série, ou seja, ~2 h no total, em segundo plano.

## Proposta de execução

1. **Piloto:** só o lote 1 (20 jogos casuais). Mostro a folha de contato para você aprovar o resultado.
2. Com o piloto aprovado, os lotes 2 a 8 em sequência, com conferência a cada lote.
3. Figurinhas (lotes 10 e 11) e, por último, os 5 jogos de voz (lote 9).
4. Commit por etapa, com a origem registrada.

**O que precisa de você:**

- (opcional) revisar as cenas em `content/ilustracoes.csv`;
- chamar `/DCR-equipeIA` autorizando este escopo: Copilot (Codex de reserva), até 13 chamadas e ~200 imagens. As
  referências são o Guará neutro e dois ícones aprovados, e o resultado vai para a pasta de trabalho e, depois de
  conferido, para `apps/web/public/icones` e `apps/web/public/figurinhas`.

Fora deste plano, para depois:

- a "biblioteca de figuras" dentro dos jogos de conteúdo (feita em 24/11/2026, seção abaixo);
- arte para os botões da trilha (Missão, Mapa, Álbum): feita em 24/11/2026 pelo Copilot (1 chamada), em
  `apps/web/public/trilha/` (`tools/arte.py trilha`); usada nos botões redondos e no cabeçalho das três páginas.

## Biblioteca de figuras (itens dos jogos de conteúdo)

**Andamento:** concluída em 24/11/2026. As 490 figuras foram geradas pelo Copilot em 55 folhas (4 chamadas, uma delas
para refazer). 488 saíram aprovadas de primeira; o banco (veio com cifrão de dólar) e o patinete (saiu lambreta)
foram refeitos.

Os itens dos jogos de conteúdo usam emoji: uma maçã para contar, um cachorro para o som inicial e assim por diante.
A biblioteca troca cada emoji de **coisa concreta** pela ilustração no estilo do Guará. São bichos, comidas,
plantas, objetos, lugares, veículos e partes do corpo. Continuam emoji os rostos e as emoções, as pessoas e as
profissões, os gestos, as setas, os símbolos e as cores. Também continuam emoji o xadrez (que tem desenho próprio)
e as fases da lua, os relógios e os globos, porque neles a forma exata importa.

- **Onde aparece:**
  - nos cartões de resposta, nas figuras para contar, no quadro de dez e nos gráficos de figurinhas;
  - nas sequências, nas cenas, na figura grande e no botão de tocar.

  O componente `Emo` (`packages/games/src/learn/Emo.tsx`) mostra a ilustração quando existe e o emoji enquanto ela
  carrega, ou se faltar. Assim nada some da tela, nem nos itens que piscam. As figuras do item são baixadas assim
  que ele é sorteado.

- **Lista:** `content/figuras.csv` (emoji, id, descrição para o pedido, usos). Gerada por
  `python3 tools/figuras.py levantar` a partir dos jogos, que mantém as descrições já editadas. Hoje são
  **490 figuras**.
- **Geração em folhas:** cada pedido é uma folha 3×3 com 9 figuras, numa ordem fixa. As 490 cabem em 55 folhas,
  ou seja, **3 chamadas ao Copilot** (20 folhas cada).
  - `tools/figuras.py fatiar <lote>` recorta cada célula. Também avisa quando uma figura encosta na borda da célula
    e pode ter saído cortada.
  - O mesmo comando monta folhas de contato com o id embaixo de cada figura.
- **Conferência:**
  - cada figura tem que ser o objeto pedido e reconhecível por uma criança de 4 anos;
  - cores reais, sem rosto em coisas (só os bichos têm carinha) e sem texto;
  - figura reprovada é guardada fora do projeto e entra na próxima folha.
- **Instalação:** `tools/figuras.py instalar <pasta>` grava WebP de 192 px em `apps/web/public/figuras/` e gera
  `learn/figuras.ts`. Só as figuras instaladas passam a aparecer. Emoji novo num jogo: rode `levantar` e
  depois `pedidos`, que só monta o que falta.
