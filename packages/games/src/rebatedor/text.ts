// Textos do Rebatedor nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type RebatedorText = {
  name: string;
  goal: (name: string) => string;
  /** Teclas próprias do jogo (o "mover" comum não diz o quê). */
  keys: { move: string; launch: string };
  noRecord: string;
  reached: (level: number) => string;
  /** "12 blocos · melhor sequência x4". */
  stats: (broken: number, chain: number) => string;
  /** Placar e avisos desenhados no canvas (maiúsculas). */
  hud: {
    stage: string;
    bricks: string;
    chain: string;
    launchHint: string;
    launchTouch: string;
    cleared: string;
  };
};

export const TEXT: Localized<RebatedorText> = {
  'pt-BR': {
    name: 'Rebatedor',
    goal: (name) =>
      `Rebata a bola com a raquete e quebre todos os blocos! Arraste o dedo na tela para mover a raquete. A bola quica em ${name} também. Blocos com borda precisam de dois toques. Três vidas.`,
    keys: { move: 'A D / ← →  mover a raquete', launch: 'Espaço / W / ↑  lançar a bola' },
    noRecord: 'Ainda sem recorde.',
    reached: (level) => `Chegou à fase ${level}`,
    stats: (broken, chain) => `${broken} ${broken === 1 ? 'bloco' : 'blocos'} · melhor sequência x${chain}`,
    hud: {
      stage: 'FASE',
      bricks: 'BLOCOS',
      chain: 'SEQUÊNCIA',
      launchHint: 'ESPAÇO lança',
      launchTouch: 'TOQUE para lançar',
      cleared: 'FASE LIMPA',
    },
  },
  en: {
    name: 'Rebounder',
    goal: (name) =>
      `Bounce the ball with the paddle and break every brick! Drag your finger on the screen to move the paddle. The ball bounces off ${name} too. Framed bricks take two hits. Three lives.`,
    keys: { move: 'A D / ← →  move the paddle', launch: 'Space / W / ↑  launch the ball' },
    noRecord: 'No record yet.',
    reached: (level) => `Reached stage ${level}`,
    stats: (broken, chain) => `${broken} ${broken === 1 ? 'brick' : 'bricks'} · best streak x${chain}`,
    hud: {
      stage: 'STAGE',
      bricks: 'BRICKS',
      chain: 'STREAK',
      launchHint: 'SPACE launches',
      launchTouch: 'TAP to launch',
      cleared: 'STAGE CLEAR',
    },
  },
  es: {
    name: 'Rebotador',
    goal: (name) =>
      `¡Rebota la pelota con la paleta y rompe todos los bloques! Arrastra el dedo en la pantalla para mover la paleta. La pelota también rebota en ${name}. Los bloques con borde aguantan dos golpes. Tres vidas.`,
    keys: { move: 'A D / ← →  mover la paleta', launch: 'Espacio / W / ↑  lanzar la pelota' },
    noRecord: 'Todavía sin récord.',
    reached: (level) => `Llegaste a la fase ${level}`,
    stats: (broken, chain) => `${broken} ${broken === 1 ? 'bloque' : 'bloques'} · mejor racha x${chain}`,
    hud: {
      stage: 'FASE',
      bricks: 'BLOQUES',
      chain: 'RACHA',
      launchHint: 'ESPACIO lanza',
      launchTouch: 'TOCA para lanzar',
      cleared: 'FASE SUPERADA',
    },
  },
};
