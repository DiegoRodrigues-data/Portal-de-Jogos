# Caderno de revisão pedagógica

Planilhas para um(a) pedagogo(a) revisar o conteúdo do GuaráGames antes de ele ir para as escolas (ROADMAP,
Fases 7 e 12). Abrem no Excel e no Google Planilhas: separador `;`, UTF-8. Cada planilha tem duas colunas em
branco no fim, **parecer** e **sugestão**, para a revisão.

| Planilha                 | O que tem                                                                                                                       | O que conferir                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `objetivos.csv`          | os 236 objetivos de aprendizagem: área, idades, código da BNCC, o que vem antes, dicas, jogos                                   | o objetivo está bem dito? a idade está certa? o código da BNCC corresponde? a dica para casa e a dica para a sala servem? |
| `erros-tipicos.csv`      | os enganos que o portal reconhece e a sugestão de como retomar                                                                  | o engano existe de verdade nessa idade? a sugestão ajuda?                                                                 |
| `jogos.csv`              | os 190 jogos: tipo, idades, frase para a criança, habilidades com o peso, objetivos                                             | a faixa de idade e os objetivos de cada jogo fazem sentido?                                                               |
| `itens.csv`              | 4 itens de exemplo de cada nível de cada jogo de conteúdo: enunciado, o que aparece, resposta, outras opções, dica e explicação | o item é correto, claro para a idade, sem ambiguidade? as opções erradas fazem sentido? a dica e a explicação ajudam?     |
| `textos-dos-paineis.csv` | o que cada degrau de domínio quer dizer e exemplos da frase-resumo da criança                                                   | o texto é claro para família e professor? rotula a criança?                                                               |

Os princípios estão em [`docs/PEDAGOGIA.md`](../PEDAGOGIA.md); vale ler antes (uma página).

## Como o caderno é gerado

```bash
pnpm revisao     # tools/caderno-revisao.ts → docs/revisao-pedagogica/*.csv
```

Os itens são sorteados com semente fixa, então rodar de novo dá o mesmo caderno enquanto os jogos não mudarem.
Gere de novo depois de mudar objetivos, erros ou jogos, antes de mandar para revisão.

## Depois da revisão

- Objetivos, erros e dicas: `packages/shared/src/learn/objectives/<grupo>.ts`.
- Fichas dos jogos: `packages/shared/src/catalog-learn/<grupo>.ts` (conteúdo) e `catalog-arcade/` (casuais).
- Itens: o gerador de cada jogo em `packages/games/src/learn/games/<grupo>/`; jogos de perguntas escritas em
  planilha ficam em `content/<nome>.csv` (`node tools/planilha-itens.mjs`).
- Frases dos painéis: `packages/shared/src/learn/report.ts` e `types.ts` (`MASTERY_INFO`).
- Rode `pnpm test` (cada item gerado de cada jogo é conferido) e marque no ROADMAP.
