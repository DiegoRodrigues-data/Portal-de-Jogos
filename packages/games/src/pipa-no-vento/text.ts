// Textos da Pipa no Vento nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PipaText = {
  name: string;
  goal: (name: string) => string;
  legend: (points: number) => string;
  keys: { move: string };
  /** Como jogar no toque (no lugar da lista de teclas). */
  touch: string;
  noRecord: string;
  over: string;
  points: (score: number) => string;
  stats: (seconds: number, flowers: number, level: number) => string;
  again: string;
  hud: { banner: string; wind: string; gust: string };
};

export const TEXT: Localized<PipaText> = {
  'pt-BR': {
    name: 'Pipa no Vento',
    goal: (name) =>
      `${name} segura a linha. Arraste para puxar a pipa e não deixe ela cair! A seta piscando avisa que o vento vai mudar: puxe contra ele.`,
    legend: (points) =>
      `cada segundo no ar +1 · flor de ipê +${points} · chão, bordas e o Guará derrubam a pipa`,
    keys: { move: 'setas / W A S D ou o mouse  puxar a linha' },
    touch: 'Arraste o dedo para puxar a pipa.',
    noRecord: 'Ainda sem recorde.',
    over: 'A pipa caiu!',
    points: (score) => `${score} pontos`,
    stats: (seconds, flowers, level) => `${seconds} s no ar · ${flowers} flores · nível ${level}`,
    again: 'Soltar de novo (R)',
    hud: { banner: 'SEGURE A PIPA NO AR!', wind: 'VENTO', gust: 'VENTO!' },
  },
  en: {
    name: 'Kite in the Wind',
    goal: (name) =>
      `${name} holds the string. Drag to pull the kite and don't let it fall! The blinking arrow warns that the wind will change: pull against it.`,
    legend: (points) =>
      `each second in the air +1 · ipê flower +${points} · the ground, the edges and the Guará bring the kite down`,
    keys: { move: 'arrows / W A S D or the mouse  pull the string' },
    touch: 'Drag your finger to pull the kite.',
    noRecord: 'No record yet.',
    over: 'The kite fell!',
    points: (score) => `${score} points`,
    stats: (seconds, flowers, level) => `${seconds} s in the air · ${flowers} flowers · level ${level}`,
    again: 'Fly again (R)',
    hud: { banner: 'KEEP THE KITE UP!', wind: 'WIND', gust: 'WIND!' },
  },
  es: {
    name: 'Cometa en el Viento',
    goal: (name) =>
      `${name} sostiene el hilo. ¡Arrastra para tirar de la cometa y no la dejes caer! La flecha que parpadea avisa que el viento va a cambiar: tira en contra.`,
    legend: (points) =>
      `cada segundo en el aire +1 · flor de ipê +${points} · el suelo, los bordes y el Guará tumban la cometa`,
    keys: { move: 'flechas / W A S D o el ratón  tirar del hilo' },
    touch: 'Arrastra el dedo para tirar de la cometa.',
    noRecord: 'Todavía sin récord.',
    over: '¡La cometa cayó!',
    points: (score) => `${score} puntos`,
    stats: (seconds, flowers, level) => `${seconds} s en el aire · ${flowers} flores · nivel ${level}`,
    again: 'Volar otra vez (R)',
    hud: { banner: '¡MANTÉN LA COMETA EN EL AIRE!', wind: 'VIENTO', gust: '¡VIENTO!' },
  },
};
