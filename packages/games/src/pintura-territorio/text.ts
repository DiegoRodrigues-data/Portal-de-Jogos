// Textos da Pintura de Território nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type PinturaText = {
  name: string;
  goal: (name: string, target: number, lives: number) => string;
  keys: { move: string };
  noRecord: string;
  over: string;
  stats: (level: number, opened: number) => string;
  points: (score: number) => string;
  again: string;
  hud: { opened: string; banner: string; revealed: string };
};

export const TEXT: Localized<PinturaText> = {
  'pt-BR': {
    name: 'Pintura de Território',
    goal: (name, target, lives) => `Um véu cobriu a sua área de trabalho. Risque fora do espaço aberto e volte para ele: a parte sem inimigos se abre e o papel de parede aparece. Abra ${target} % para passar de nível. ${name} já está no aberto. Você tem ${lives} vidas, e encostar no rastro custa uma.`,
    keys: { move: 'setas / WASD  andar e riscar' },
    noRecord: 'Ainda sem recorde.',
    over: 'O véu venceu',
    stats: (level, opened) => `nível ${level} · ${opened} % aberto`,
    points: (score) => `${score} pontos`,
    again: 'Pintar de novo (R)',
    hud: { opened: 'ABERTO', banner: 'RECORTE O VÉU!', revealed: 'TELA LIMPA!' },
  },
  en: {
    name: 'Territory Painter',
    goal: (name, target, lives) => `A veil has covered your desktop. Draw out of the open space and come back: the side without enemies opens and your wallpaper shows. Open ${target}% to clear a level. ${name} is already in the open. You have ${lives} lives, and touching your trail costs one.`,
    keys: { move: 'arrows / WASD  move and draw' },
    noRecord: 'No record yet.',
    over: 'The veil won',
    stats: (level, opened) => `level ${level} · ${opened}% open`,
    points: (score) => `${score} points`,
    again: 'Paint again (R)',
    hud: { opened: 'OPEN', banner: 'CUT THE VEIL!', revealed: 'ALL CLEAR!' },
  },
  es: {
    name: 'Pintura de Territorio',
    goal: (name, target, lives) => `Un velo cubrió tu escritorio. Traza fuera del espacio abierto y vuelve: la parte sin enemigos se abre y aparece el fondo de pantalla. Abre el ${target} % para pasar de nivel. ${name} ya está en lo abierto. Tienes ${lives} vidas, y tocar tu rastro cuesta una.`,
    keys: { move: 'flechas / WASD  moverse y trazar' },
    noRecord: 'Todavía sin récord.',
    over: 'El velo ganó',
    stats: (level, opened) => `nivel ${level} · ${opened} % abierto`,
    points: (score) => `${score} puntos`,
    again: 'Pintar otra vez (R)',
    hud: { opened: 'ABIERTO', banner: '¡RECORTA EL VELO!', revealed: '¡PANTALLA LIMPIA!' },
  },
};
