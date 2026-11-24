# Briefing do mascote: o Guará

Personagem original do GuaráGames (portal de jogos para crianças de 4 a 10 anos), em homenagem ao **lobo-guará**.

## Estilo

Ilustração vetorial "fofa" (kawaii), plana, de livro infantil — referência de estilo (não copiar o desenho):
`~/Downloads/ilustracao-vetorial-de-desenho-animado-de-raposa-vermelha-fofa-dormindo-enrolada_903188-439.avif`

- Contorno contínuo marrom-avermelhado escuro (não preto), espessura média e uniforme.
- Cores chapadas com uma única sombra suave de um tom mais escuro; sem texturas nem gradientes fortes.
- Pelo claro (creme) com bordas em zigue-zague nas bochechas, no peito e na ponta da cauda.
- Olhos pequenos, ovais e escuros com um brilho branco; blush rosa nas bochechas; nariz marrom com brilho.
- Sombra oval suave no chão.

## O personagem (o que o faz ser um lobo-guará, e não uma raposa)

- Pelagem laranja-avermelhada.
- **Orelhas bem grandes** e eretas, com o interior creme.
- **Pernas compridas e finas com "meias" marrom-escuras/pretas** (marca do lobo-guará).
- **Crina escura** curta na nuca/ombros.
- Focinho, garganta e peito creme; **ponta da cauda branca**.
- Proporção chibi: cabeça grande, corpo pequeno, simpático e confiante (é o "amigo" que joga junto).

## O que precisamos

Mesmo personagem, consistente em todas as imagens, **sentado de frente, corpo inteiro**, **fundo transparente (PNG)**,
quadro em pé na proporção **137 × 200** (largura × altura, ex.: 685 × 1000 px), o corpo ocupando ~86 % da largura e
~95 % da altura (ele é usado como parede/alvo dentro dos jogos).

Uma imagem por expressão (nome do arquivo = chave):

| Arquivo         | Expressão                                                  |
| --------------- | ---------------------------------------------------------- |
| `neutral.png`   | neutro, sorriso leve                                       |
| `joy.png`       | alegria (olhos fechados em arco, boca aberta)              |
| `surprise.png`  | surpresa (olhos grandes, boca em "o")                      |
| `sleep.png`     | dormindo (olhos fechados, "z z")                           |
| `wink.png`      | piscadela com língua                                       |
| `sad.png`       | triste (lágrima)                                           |
| `laugh.png`     | gargalhada                                                 |
| `shy.png`       | tímido (olhar para baixo, blush forte)                     |
| `yawn.png`      | bocejo                                                     |
| `hungry.png`    | com fome (língua, babando)                                 |
| `sick.png`      | enjoado (olhos em espiral, bochechas verdes)               |
| `celebrate.png` | comemorando, **as duas patas para cima**, olhos de estrela |
| `clock.png`     | impaciente (olhar de lado)                                 |
| `serious.png`   | sério                                                      |
| `greet.png`     | acenando com a pata direita                                |

E também:

- `head.png`: só a cabeça (orelhas e rosto), quadrada, para o logo e o ícone do site.

## Onde entra no projeto

Salvar em `apps/web/public/mascote/`. O `GameHost`, a página inicial, o logo e a Memória (que usa as caretas como
cartas) passam a usar essas imagens no lugar do SVG provisório (`packages/games/src/host/mascot-svg.ts`).

## Origem da arte (23/11/2026)

- **Guará**: 16 imagens geradas pelo **GitHub Copilot CLI** (motor gpt-image, via skill `/DCR-equipeIA`; o Codex
  estava sem cota). Primeiro a pose neutra, com a ilustração da raposa só como referência de estilo; depois as outras
  15 com a neutra como referência de personagem. Todas aprovadas na conferência visual; sem retoque, só recortadas
  e encaixadas na caixa 137 × 200 por `tools/arte.py mascote` → `apps/web/public/mascote/*.webp`.
- **Ilustrações dos jogos**: 25 imagens do **Copilot** (2 chamadas), com o Guará neutro como referência de estilo e
  personagem; todas aprovadas, recortadas e centralizadas por `tools/arte.py icones` → `apps/web/public/icones/*.webp`.
- O desenho em SVG (`packages/games/src/host/mascot-svg.ts`) fica como reserva se alguma imagem não carregar.
- **Jogos novos, lote 1 (piloto, 23/11/2026)**: 20 ilustrações dos jogos casuais da Fase 13 pelo **Copilot** (1 chamada,
  ~10 min), com os pedidos de `tools/arte-pedidos.py` (cenas de `content/ilustracoes.csv`) e as referências
  `mascote/neutral.webp`, `icones/memoria.webp` e `icones/pega-presente.webp`. 20 de 20 aprovadas na conferência
  visual, sem retoque; recortadas por `tools/arte.py icones`. Faltam os outros lotes (ver `docs/ILUSTRACOES.md`).
- **Jogos novos e figurinhas, lotes 2 a 10 (23/11/2026)**: as 145 ilustrações de jogos e as 24 figurinhas que faltavam,
  pelo **Copilot** (9 chamadas em série, ~70 min, mais 1 chamada para refazer), mesmos pedidos e referências do piloto.
  165 de 169 aprovadas de primeira; 4 reprovadas e refeitas com a cena mais explícita (Bichos do Cerrado: tatu e
  tamanduá misturados; Sílabas Mágicas: "ma"+"ça" com a figura de uma bola; Monte a Frase: "FRAE"; Teia do Cerrado:
  setas em círculo). As reprovadas ficaram guardadas fora do projeto. Figurinhas em `apps/web/public/figurinhas/`
  (`tools/arte.py figurinhas`).
- **Biblioteca de figuras dos itens (24/11/2026)**: 490 figuras (bichos, comidas, objetos, lugares, veículos, partes do
  corpo) pelo **Copilot**, em folhas 3×3 (55 folhas, 4 chamadas, uma para refazer), com `pega-presente.webp` e duas
  figurinhas como referência de estilo. 488 de 490 aprovadas de primeira; banco (cifrão de dólar) e patinete (saiu
  lambreta) refeitos. Recortadas e instaladas por `tools/figuras.py` em `apps/web/public/figuras/`.
- **Botões da trilha (24/11/2026)**: Missão (alvo com flecha), Mapa (mapa do tesouro) e Álbum (álbum aberto com
  figurinhas) pelo **Copilot** (1 chamada, 2 versões de cada), com `pega-presente.webp` e `figurinhas/arara-caninde.webp`
  como referência de estilo. As 6 aprovadas; ficou a versão "a" de cada, a que lê melhor no tamanho do botão.
  Recortadas por `tools/arte.py trilha` em `apps/web/public/trilha/` (192 px); `TrailArt` em `KidTrail.tsx` cai no
  emoji se a imagem não carregar.
