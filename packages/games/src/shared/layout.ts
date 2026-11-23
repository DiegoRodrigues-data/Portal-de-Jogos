// Layout dos minijogos: o jogo ocupa a área de trabalho inteira e ela faz parte da
// cena (arenaLayout), com o corpo dela como caixa de colisão (herBody). Puro: os
// motores e os testes podem importar.

export type Box = { x: number; y: number; width: number; height: number };

const MARGIN = 24;
const HUD_WIDTH = 280;
const HUD_HEIGHT = 200; // ~8 linhas

export type ArenaLayout = {
  /** Área do jogo na janela: a tela inteira, sem moldura (centrada e limitada a `maxAspect` só em monitores ultrawide). */
  arena: Box;
  /** Ela, em coordenadas da arena: nada importante nasce ou fica atrás dela; o jogo pode usá-la como parte da cena. */
  her: Box;
  /** Lado em que ela está, e a faixa horizontal livre dela (coordenadas da arena). */
  herRight: boolean;
  free: { x: number; width: number };
  /** Placar no canto de cima oposto ao dela (coordenadas da janela, para `drawHudAt`)... */
  hud: { x: number; y: number; align: 'left' | 'right' };
  /** ...e o retângulo que ele ocupa, em coordenadas da arena (para nada nascer embaixo). */
  hudBox: Box;
};

/**
 * Layout imersivo, como o do Astro Defensor e da Coleta Orbital: o jogo ocupa a
 * área de trabalho inteira e ela faz parte da cena.
 */
export function arenaLayout(width: number, height: number, character: Box, maxAspect = 2.1): ArenaLayout {
  const w = Math.min(width, height * maxAspect);
  const arena = { x: (width - w) / 2, y: 0, width: w, height };
  const her = {
    x: character.x - arena.x,
    y: character.y - arena.y,
    width: character.width,
    height: character.height,
  };
  const herRight = her.x + her.width / 2 > w / 2;
  const free = herRight
    ? { x: 0, width: Math.max(0, Math.min(w, her.x)) }
    : { x: Math.max(0, her.x + her.width), width: Math.max(0, w - her.x - her.width) };
  return {
    arena,
    her,
    herRight,
    free,
    hud: herRight
      ? { x: arena.x + MARGIN, y: 20, align: 'left' }
      : { x: arena.x + w - MARGIN, y: 20, align: 'right' },
    hudBox: { x: herRight ? 0 : w - HUD_WIDTH - MARGIN, y: 0, width: HUD_WIDTH + MARGIN, height: HUD_HEIGHT },
  };
}

/**
 * O corpo dela dentro da caixa do sprite (que tem margem transparente): para ela ser
 * parede, obstáculo ou alvo sem a bola/nave bater no ar em volta da cabeça.
 */
export function herBody(her: Box): Box {
  return {
    x: her.x + her.width * 0.07,
    y: her.y + her.height * 0.05,
    width: her.width * 0.86,
    height: her.height * 0.95,
  };
}
