// Contrato dos minijogos do portal. Cada jogo vive na sua pasta (src/<id>/) e exporta
// um MiniGame; o registro fica em src/index.ts. O GameHost (apps/web) mostra o jogo em
// tela cheia, com o mascote Lumi no lugar da personagem dos jogos originais, botões de
// toque nos celulares e a telemetria da partida.
import type { ComponentType } from 'react';

import type { Localized } from './core/i18n';
import type { Expression, Gesture } from './core/mascot';
import type { GameEvent, GamePhase } from './core/signals';

/** Retângulo em pixels do jogo. */
export type Box = { x: number; y: number; width: number; height: number };

/** Detalhes de um acontecimento. `metrics` são números do jogo que vão para a telemetria (ex.: `{ reactionMs: 312 }`). */
export type GameEventInfo = {
  mode: string;
  score: number;
  result?: string;
  metrics?: Record<string, number>;
  /** Respostas item a item (jogos de conteúdo): substitui a lista da partida. */
  items?: {
    objective: string;
    item: string;
    correct: boolean;
    tries: number;
    ms: number;
    hints: number;
    error: string | null;
  }[];
};

export type MiniGameProps = {
  /** Tamanho da área de jogo, em pixels do jogo (o GameHost pode mostrá-la reduzida). */
  width: number;
  height: number;
  /** Onde o mascote está. O jogo deixa o painel do outro lado e pode usá-lo como alvo, parede ou chão. */
  character: Box;
  /** Nome do mascote no idioma em uso. */
  characterName: string;
  /**
   * Acontecimentos da partida: o mascote reage, as vinhetas tocam e a telemetria conta.
   * `result` é o resultado formatado quando não é pontuação ("01:23.45", "1234 m").
   */
  onEvent: (event: GameEvent, info: GameEventInfo) => void;
  /** Fase atual do jogo ('start', 'playing', 'paused', 'over'...): a telemetria mede o tempo de jogo por ela. */
  onPhase?: (phase: GamePhase) => void;
  /** Ponto do jogo para onde o mascote deve olhar (a nave, por exemplo). */
  onLook?: (x: number, y: number) => void;
  /** Fecha o jogo. */
  onExit: () => void;
  /** Faz o mascote executar um gesto na hora (jogos em que ele é parte da mecânica). */
  onGesture?: (gesture: Gesture) => void;
  /** Imagem e rosto (em pixels da imagem) de uma careta do mascote, para desenhar no canvas. */
  portrait?: (expression: Expression) => Portrait;
  /** Move o mascote no jogo, mantendo o tamanho; null o esconde. Ao sair do jogo ele volta sozinho. */
  onPlaceHer?: (at: { x: number; y: number } | null) => void;
  /**
   * Idade de quem joga, em anos (visitante: a idade que disse). Os jogos para os menores
   * deixam velocidades, tempos e alvos mais fáceis (`ageFactor` de shared/age). Sem ela,
   * o jogo fica como sempre.
   */
  age?: number;
};

export type Portrait = { url: string; face: Box };

/**
 * Botão de toque: aperta a tecla `code` (KeyboardEvent.code) como se fosse o teclado.
 * `hold` mantém a tecla apertada enquanto o dedo estiver no botão (mover, acelerar).
 * `toggle`: botão liga/desliga; fica aceso enquanto o jogo disser que está ligado
 * (`setTouchToggle(code, on)` de host/TouchControls), como o modo bandeira do Campo Minado.
 */
export type TouchButton = { code: string; label: string; hold?: boolean; color?: string; toggle?: boolean };

/**
 * Cruz direcional (setas ↑ ↓ ← →) num canto de baixo: o dedo pode deslizar de um braço
 * para o outro. `hold` segura a seta enquanto o dedo estiver nela (padrão); sem `hold`,
 * cada braço tocado é um aperto só (virar a Serpente).
 */
export type TouchDpad = { side?: 'left' | 'right'; hold?: boolean };

/**
 * Botões de toque nos dois cantos de baixo da tela (o polegar esquerdo e o direito).
 * Com `dpad`, a cruz ocupa o canto dela (padrão: o esquerdo) no lugar dos botões dele.
 */
export type TouchLayout = { left?: TouchButton[]; right?: TouchButton[]; dpad?: TouchDpad };

export type MiniGame = {
  id: string;
  /** Nome no portal e no título do painel, em cada idioma. */
  name: Localized<string>;
  Component: ComponentType<MiniGameProps>;
  /** Os gestos do mascote são parte do jogo: enquanto ele roda, o portal não dispara os dele. */
  directsHer?: boolean;
  /** Botões de toque (celular/tablet). Sem eles, o jogo se joga tocando direto na tela. */
  touch?: TouchLayout;
  /** 'landscape': em retrato o portal pede para girar o aparelho. */
  orientation?: 'landscape' | 'any';
  /** Tecla que pausa (o botão ⏸ do portal a aperta). Padrão 'KeyP'; a Forca usa 'Tab' (P é letra). */
  pauseKey?: string;
};
