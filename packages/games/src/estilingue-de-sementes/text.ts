// Textos do Estilingue de Sementes nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type EstilingueText = {
  name: string;
  goal: (name: string) => string;
  keys: { aim: string; power: string; shoot: string };
  touch: string;
  noRecord: string;
  won: string;
  over: string;
  points: (score: number) => string;
  /** "12 buracos plantados · fase 4". */
  stats: (planted: number, level: number) => string;
  hud: {
    level: (n: number, of: number) => string;
    seeds: string;
    holes: string;
    wind: string;
    banner: (n: number) => string;
    planted: string;
  };
};

export const TEXT: Localized<EstilingueText> = {
  'pt-BR': {
    name: 'Estilingue de Sementes',
    goal: (name) =>
      `Ajude o ${name} a plantar o Cerrado! Puxe o estilingue para trás e solte: a semente voa em arco. Acerte os buracos da terra antes de acabar as sementes. Cuidado com o vento e o cupinzeiro!`,
    keys: { aim: '↑ ↓  mirar mais alto / baixo', power: '← →  menos / mais força', shoot: 'espaço  lançar' },
    touch: 'Encoste na tela, puxe para trás e solte.',
    noRecord: 'Ainda sem recorde.',
    won: 'Canteiro plantado!',
    over: 'Acabaram as sementes',
    points: (score) => `${score} pontos`,
    stats: (planted, level) =>
      `${planted} ${planted === 1 ? 'buraco plantado' : 'buracos plantados'} · fase ${level}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      seeds: 'SEMENTES',
      holes: 'BURACOS',
      wind: 'VENTO',
      banner: (n) => `FASE ${n}`,
      planted: 'PLANTOU!',
    },
  },
  en: {
    name: 'Seed Slingshot',
    goal: (name) =>
      `Help ${name} plant the savanna! Pull the slingshot back and let go: the seed flies in an arc. Hit the holes in the ground before you run out of seeds. Watch out for the wind and the termite mound!`,
    keys: { aim: '↑ ↓  aim higher / lower', power: '← →  less / more power', shoot: 'space  launch' },
    touch: 'Touch the screen, pull back and let go.',
    noRecord: 'No record yet.',
    won: 'Garden planted!',
    over: 'Out of seeds',
    points: (score) => `${score} points`,
    stats: (planted, level) =>
      `${planted} ${planted === 1 ? 'hole planted' : 'holes planted'} · level ${level}`,
    hud: {
      level: (n, of) => `LEVEL ${n} OF ${of}`,
      seeds: 'SEEDS',
      holes: 'HOLES',
      wind: 'WIND',
      banner: (n) => `LEVEL ${n}`,
      planted: 'PLANTED!',
    },
  },
  es: {
    name: 'Tirachinas de Semillas',
    goal: (name) =>
      `¡Ayuda al ${name} a plantar el Cerrado! Tira del tirachinas hacia atrás y suelta: la semilla vuela en arco. Acierta los hoyos de la tierra antes de quedarte sin semillas. ¡Cuidado con el viento y el termitero!`,
    keys: { aim: '↑ ↓  apuntar más alto / bajo', power: '← →  menos / más fuerza', shoot: 'espacio  lanzar' },
    touch: 'Toca la pantalla, tira hacia atrás y suelta.',
    noRecord: 'Todavía sin récord.',
    won: '¡Jardín plantado!',
    over: 'Se acabaron las semillas',
    points: (score) => `${score} puntos`,
    stats: (planted, level) =>
      `${planted} ${planted === 1 ? 'hoyo plantado' : 'hoyos plantados'} · fase ${level}`,
    hud: {
      level: (n, of) => `FASE ${n} DE ${of}`,
      seeds: 'SEMILLAS',
      holes: 'HOYOS',
      wind: 'VIENTO',
      banner: (n) => `FASE ${n}`,
      planted: '¡PLANTÓ!',
    },
  },
};
