// Textos da Ponte do Guará nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PonteText = {
  name: string;
  goal: (name: string) => string;
  legend: string;
  keys: { draw: string; go: string; undo: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  won: string;
  points: (n: number) => string;
  stats: (cleared: number, saved: number, falls: number) => string;
  again: string;
  hud: {
    stage: string;
    ink: string;
    go: string;
    banner: string;
    arrived: string;
    fell: string;
    stuck: string;
  };
};

export const TEXT: Localized<PonteText> = {
  'pt-BR': {
    name: 'Ponte do Guará',
    goal: (name) =>
      `Desenhe uma ponte sobre o buraco e aperte IR: ${name} anda sozinho até a toca. A tinta acaba!`,
    legend: 'Sobrou tinta? Mais pontos. Rampa muito em pé ele não sobe.',
    keys: {
      draw: 'arraste o mouse  desenhar',
      go: 'espaço / Enter  ir',
      undo: 'Backspace / Z  desfazer · C  apagar tudo',
    },
    touch: 'Arraste o dedo para desenhar. Toque em IR para ele andar.',
    noRecord: 'Ainda sem recorde.',
    over: 'Acabaram os corações!',
    won: 'Todas as pontes!',
    points: (n) => `${n} pontos`,
    stats: (cleared, saved, falls) => `${cleared} fases · ${saved}% de tinta sobrando · ${falls} quedas`,
    again: 'Jogar de novo (R)',
    hud: {
      stage: 'FASE',
      ink: 'TINTA',
      go: 'IR',
      banner: 'DESENHE A PONTE!',
      arrived: 'CHEGOU!',
      fell: 'CAIU!',
      stuck: 'MUITO EM PÉ!',
    },
  },
  en: {
    name: 'Guará Bridge',
    goal: (name) =>
      `Draw a bridge over the hole and press GO: ${name} walks by himself to his den. Ink runs out!`,
    legend: 'Ink left over? More points. He can’t climb a ramp that is too steep.',
    keys: {
      draw: 'drag the mouse  draw',
      go: 'space / Enter  go',
      undo: 'Backspace / Z  undo · C  erase all',
    },
    touch: 'Drag your finger to draw. Tap GO to make him walk.',
    noRecord: 'No record yet.',
    over: 'Out of hearts!',
    won: 'All the bridges!',
    points: (n) => `${n} points`,
    stats: (cleared, saved, falls) => `${cleared} levels · ${saved}% ink left · ${falls} falls`,
    again: 'Play again (R)',
    hud: {
      stage: 'LEVEL',
      ink: 'INK',
      go: 'GO',
      banner: 'DRAW THE BRIDGE!',
      arrived: 'MADE IT!',
      fell: 'OOPS, HE FELL!',
      stuck: 'TOO STEEP!',
    },
  },
  es: {
    name: 'Puente del Guará',
    goal: (name) =>
      `Dibuja un puente sobre el hoyo y pulsa IR: ${name} camina solo hasta su madriguera. ¡La tinta se acaba!`,
    legend: '¿Sobró tinta? Más puntos. Una rampa muy empinada no la sube.',
    keys: {
      draw: 'arrastra el ratón  dibujar',
      go: 'espacio / Enter  ir',
      undo: 'Retroceso / Z  deshacer · C  borrar todo',
    },
    touch: 'Arrastra el dedo para dibujar. Toca IR para que camine.',
    noRecord: 'Todavía sin récord.',
    over: '¡Se acabaron los corazones!',
    won: '¡Todos los puentes!',
    points: (n) => `${n} puntos`,
    stats: (cleared, saved, falls) => `${cleared} fases · ${saved}% de tinta sobrante · ${falls} caídas`,
    again: 'Jugar otra vez (R)',
    hud: {
      stage: 'FASE',
      ink: 'TINTA',
      go: 'IR',
      banner: '¡DIBUJA EL PUENTE!',
      arrived: '¡LLEGÓ!',
      fell: '¡SE CAYÓ!',
      stuck: '¡MUY EMPINADO!',
    },
  },
};
