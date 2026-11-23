// Textos do Blocos Caindo nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type BlocosText = {
  name: string;
  goal: (name: string, linesPerLevel: number) => string;
  keys: { move: string; soft: string; rotate: string; drop: string; hold: string };
  noRecord: string;
  over: string;
  stats: (level: number, lines: number) => string;
  points: (score: number) => string;
  again: string;
  hud: { lines: string; next: string; hold: string; four: string };
};

export const TEXT: Localized<BlocosText> = {
  'pt-BR': {
    name: 'Blocos Caindo',
    goal: (name, linesPerLevel) =>
      `Encaixe as peças e complete linhas: cada linha cheia some, e quatro de uma vez valem bem mais. A cada ${linesPerLevel} linhas sobe o nível e tudo cai mais rápido. Acaba quando o poço enche até o topo. ${name} está na torcida.`,
    keys: {
      move: 'A D / ← →  mover',
      soft: 'S / ↓  descer rápido',
      rotate: 'W / ↑  girar',
      drop: 'espaço  soltar de uma vez',
      hold: 'C  guardar a peça',
    },
    noRecord: 'Ainda sem recorde.',
    over: 'Poço cheio',
    stats: (level, lines) => `nível ${level} · ${lines} linhas`,
    points: (score) => `${score} pontos`,
    again: 'Jogar de novo (R)',
    hud: { lines: 'LINHAS', next: 'PRÓXIMA', hold: 'GUARDADA', four: 'QUATRO!' },
  },
  en: {
    name: 'Falling Blocks',
    goal: (name, linesPerLevel) =>
      `Fit the pieces together and complete lines: each full line disappears, and four at once are worth much more. Every ${linesPerLevel} lines the level goes up and everything falls faster. It ends when the well fills to the top. ${name} is cheering for you.`,
    keys: {
      move: 'A D / ← →  move',
      soft: 'S / ↓  fall faster',
      rotate: 'W / ↑  rotate',
      drop: 'space  drop at once',
      hold: 'C  hold the piece',
    },
    noRecord: 'No record yet.',
    over: 'Well full',
    stats: (level, lines) => `level ${level} · ${lines} lines`,
    points: (score) => `${score} points`,
    again: 'Play again (R)',
    hud: { lines: 'LINES', next: 'NEXT', hold: 'HOLD', four: 'FOUR!' },
  },
  es: {
    name: 'Bloques Cayendo',
    goal: (name, linesPerLevel) =>
      `Encaja las piezas y completa líneas: cada línea llena desaparece, y cuatro de una vez valen mucho más. Cada ${linesPerLevel} líneas sube el nivel y todo cae más rápido. Termina cuando el pozo se llena hasta arriba. ${name} te está animando.`,
    keys: {
      move: 'A D / ← →  mover',
      soft: 'S / ↓  bajar rápido',
      rotate: 'W / ↑  girar',
      drop: 'espacio  soltar de golpe',
      hold: 'C  guardar la pieza',
    },
    noRecord: 'Todavía sin récord.',
    over: 'Pozo lleno',
    stats: (level, lines) => `nivel ${level} · ${lines} líneas`,
    points: (score) => `${score} puntos`,
    again: 'Jugar otra vez (R)',
    hud: { lines: 'LÍNEAS', next: 'SIGUIENTE', hold: 'GUARDADA', four: '¡CUATRO!' },
  },
};
