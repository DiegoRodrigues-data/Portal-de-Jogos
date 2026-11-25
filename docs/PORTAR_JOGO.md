# Como adaptar (ou criar) um jogo para o portal

Os jogos vieram do app de desktop `Char/Mini_Jogos` (só teclado, com a personagem na área de trabalho). No portal eles
rodam no navegador, no computador e no celular, com o mascote **Guará** no lugar da personagem e telemetria de cada
partida. Referências já adaptadas: `packages/games/src/memoria` (só toque/clique) e `src/astro-defensor` (teclas
seguradas + botões de toque).

## O que já funciona sem mexer no jogo

- `react-native` virou `../shared/ui` (View/Text/Pressable/StyleSheet em DOM); `src/i18n`, `src/brain/signals` e
  `src/rig/*` viraram `../core/*`.
- O `GameHost` (`src/host/GameHost.tsx`) mostra o jogo em tela cheia sobre um cenário noturno do Cerrado (o "papel de parede"
  que o véu do jogo cobre), com o Guará numa caixa no canto de baixo à direita (`character`), a barra (pausa, som,
  tela cheia, sair) e os botões de toque. `onGesture`, `onLook`, `onPlaceHer` e `portrait` funcionam como antes.
- Área lógica: em paisagem o jogo sempre tem ≥ 640 px de altura, em retrato ≥ 480 px de largura; telas menores
  mostram a área reduzida (`transform: scale`). Por isso **nunca use `e.clientX/Y` direto**.
- `Panel`/`PanelButtons`/`Keys` (`src/shared/Panel.tsx`): visual infantil, alto-falante que lê o painel em voz alta (desligado por `VOICE_ENABLED` até a voz oficial),
  rótulos sem "(Enter)" no toque e a lista de teclas vira uma dica dos botões.

## Lista de adaptação (por jogo, em `src/<id>/index.tsx`)

1. **Fase para a telemetria**: receber `onPhase` nas props e `useEffect(() => onPhase?.(phase), [phase, onPhase]);`.
2. **Início de partida**: na função que começa a partida, `onEvent('start', { mode, score: 0 })` (incluir `onEvent` nas
   dependências do `useCallback`).
3. **Resolução do canvas**: trocar `window.devicePixelRatio || 1` por `renderRatio()` (`../core/device`).
4. **Ponteiro**: trocar `e.clientX`/`e.clientY` por `localPoint(e, width, height)` (`../core/device`); depois subtrair
   `layout.arena.x` como antes, se o jogo fazia isso.
5. **Acertos e erros**: a precisão da criança sai de `hit`/`combo` contra `missed`/`lifeLost`/`struck`. Se o motor tem
   um evento de erro que não chega ao `onEvent` (letra errada, carta errada, toque fora), mande `missed`. Não mude a
   pontuação nem as regras.
6. **Métricas** (opcional, no evento de fim): `metrics: { level, ... }` com números que digam algo sobre a criança
   (tempo de reação médio em ms, linhas, palavras, sequência máxima). `metrics.level` vira o nível da partida.
7. **Registro** (`export const <jogo>: MiniGame`):
   - `touch`: botões de toque com `TOUCH` (`../host/TouchControls`: `left`, `right`, `up`, `down`, `fire`, `action`,
     `enter`) ou botões próprios `{ code, label, hold?, color? }`. `hold: true` para mover/acelerar; sem `hold` para
     ações únicas. Polegar esquerdo = direção, direito = ação. Para andar nas quatro direções, use a cruz
     direcional (`dpad: { side: 'left', hold }`, o dedo desliza de uma seta para outra). Botão de modo (ex.: 🚩)
     com `toggle: true` fica aceso enquanto o jogo disser `setTouchToggle(code, true)`. Jogos que se jogam
     tocando direto na tela não têm `touch`.
   - O que não pode ficar embaixo dos controles do portal (barra de cima e botões de toque) sai de
     `touchZones(width, height, scale, { left, right })` (`../shared/screens`), em pixels do jogo.
   - `orientation: 'landscape'` (em retrato o portal pede para girar) ou `'any'` (funciona em pé também).
   - `pauseKey` se a pausa não for `KeyP` (ex.: Forca usa `Tab`).
8. **Idade** (jogos para 4–6 anos): `age` nas props → `ageTuning(age)` (`../shared/age`) guardado no estado do
   motor; velocidades × `pace`, tempos × `time`, alvos × `size`. Sem idade (ou 7+), nada muda.
9. **Toda ação essencial precisa existir no toque**: escolher opções, virar, marcar bandeira (toque longo ou botão de
   modo), digitar letras (teclado na tela), etc. Iniciar/Jogar de novo já vêm do painel.
10. **Textos** (`text.ts`, três idiomas): o mascote é o Guará (`characterName`, masculino: "o Guará", "nele"); troque menções à área de trabalho,
    janela, papel de parede e teclas ditas como única forma de jogar. Frases curtas e diretas (crianças de 4 a 10).
11. **Testes** (`engine.test.ts`): manter os existentes e acrescentar um bloco "nas telas do portal" com
    `LANDSCAPE_SCREENS` (e `PORTRAIT_SCREENS` se `orientation: 'any'`) de `../shared/screens`, rodando o piloto
    automático / teste de jogabilidade que o arquivo já tem. Se o jogo falhar numa tela pequena, ajuste o
    layout (não a dificuldade) ou deixe o jogo só em paisagem.

## Para conferir

```bash
cd packages/games
pnpm exec vitest run src/<id>
pnpm exec tsc -p tsconfig.json
```

Ver no navegador: `pnpm --filter @portal/web dev` e abrir `/jogar/<id>`. Toque: DevTools → modo dispositivo
(o portal detecta toque por `(pointer: coarse)`).

## Jogo novo

Pasta `src/<id>/` com `engine.ts` (regras puras, números em `RULES`, aleatoriedade por `rng`), `engine.test.ts`
(com piloto automático nas telas do portal), `render.ts`, `text.ts` e `index.tsx` seguindo a lista acima; uma linha
em `src/index.ts`; e a ficha no catálogo (`packages/shared/src/catalog.ts`: idades, habilidades com pesos, métrica
principal e o valor esperado aos 4 e aos 10 anos).
