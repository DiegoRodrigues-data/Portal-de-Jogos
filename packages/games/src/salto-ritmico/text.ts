// Textos do Salto Rítmico nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Notice, OverReason, Phase } from './engine';

export type SaltoText = {
  name: string;
  goal: (name: string, metersPerLevel: number) => string;
  keys: { jump: string; crouch: string };
  noRecord: string;
  reason: Record<OverReason, string>;
  over: string;
  /** "12 obstáculos superados · 30 pulos · nível 2". */
  stats: (cleared: number, jumps: number, level: number) => string;
  /** "Últimas: 120 m · 98 m" (distâncias recentes). */
  recent: (values: string) => string;
  again: string;
  phase: Record<Phase, string>;
  /** Placar e avisos desenhados no canvas (maiúsculas, menos o "raspou!"). */
  hud: {
    distance: string;
    speed: string;
    obstacles: string;
    banner: string;
    nearMiss: string;
    notice: Record<Notice, string>;
  };
};

export const TEXT: Localized<SaltoText> = {
  'pt-BR': {
    name: 'Salto Rítmico',
    goal: (name, perLevel) =>
      `O corredor não para! Os obstáculos saem de trás de ${name}. Pule os blocos e os buracos (segure para pular mais alto) e abaixe sob as peças que voam. A cada ${perLevel} m, fica mais rápido.`,
    keys: {
      jump: 'W / ↑ / espaço  pular (segure: mais alto)',
      crouch: 'S / ↓  agachar (no ar: desce rápido)',
    },
    noRecord: 'Ainda sem recorde.',
    reason: { block: 'Bateu num obstáculo', air: 'Bateu num obstáculo aéreo', pit: 'Caiu num buraco' },
    over: 'Fim de corrida',
    stats: (cleared, jumps, level) =>
      `${cleared} ${cleared === 1 ? 'obstáculo superado' : 'obstáculos superados'} · ${jumps} ${jumps === 1 ? 'pulo' : 'pulos'} · nível ${level}`,
    recent: (values) => `Últimas: ${values}`,
    again: 'Correr de novo (R)',
    phase: { start: 'PRONTO', playing: 'CORRENDO', paused: 'PAUSADO', over: 'FIM DE JOGO' },
    hud: {
      distance: 'DISTÂNCIA',
      speed: 'VELOCIDADE',
      obstacles: 'OBSTÁCULOS',
      banner: 'PULE E AGACHE!',
      nearMiss: 'raspou!',
      notice: { faster: 'MAIS RÁPIDO', maxSpeed: 'VELOCIDADE MÁXIMA' },
    },
  },
  en: {
    name: 'Rhythm Jump',
    goal: (name, perLevel) =>
      `The runner never stops! The obstacles come out from behind ${name}. Jump over blocks and pits (hold to jump higher) and duck under the flying pieces. Every ${perLevel} m, it gets faster.`,
    keys: { jump: 'W / ↑ / space  jump (hold: higher)', crouch: 'S / ↓  duck (in the air: drop fast)' },
    noRecord: 'No record yet.',
    reason: { block: 'Hit an obstacle', air: 'Hit a flying obstacle', pit: 'Fell into a pit' },
    over: 'Run over',
    stats: (cleared, jumps, level) =>
      `${cleared} ${cleared === 1 ? 'obstacle cleared' : 'obstacles cleared'} · ${jumps} ${jumps === 1 ? 'jump' : 'jumps'} · level ${level}`,
    recent: (values) => `Recent: ${values}`,
    again: 'Run again (R)',
    phase: { start: 'READY', playing: 'RUNNING', paused: 'PAUSED', over: 'GAME OVER' },
    hud: {
      distance: 'DISTANCE',
      speed: 'SPEED',
      obstacles: 'OBSTACLES',
      banner: 'JUMP AND DUCK!',
      nearMiss: 'close one!',
      notice: { faster: 'FASTER', maxSpeed: 'TOP SPEED' },
    },
  },
  es: {
    name: 'Salto Rítmico',
    goal: (name, perLevel) =>
      `¡El corredor no se detiene! Los obstáculos salen de detrás de ${name}. Salta los bloques y los hoyos (mantén para saltar más alto) y agáchate bajo las piezas que vuelan. Cada ${perLevel} m, va más rápido.`,
    keys: {
      jump: 'W / ↑ / espacio  saltar (mantén: más alto)',
      crouch: 'S / ↓  agacharse (en el aire: baja rápido)',
    },
    noRecord: 'Todavía sin récord.',
    reason: { block: 'Chocó con un obstáculo', air: 'Chocó con un obstáculo aéreo', pit: 'Cayó en un hoyo' },
    over: 'Fin de la carrera',
    stats: (cleared, jumps, level) =>
      `${cleared} ${cleared === 1 ? 'obstáculo superado' : 'obstáculos superados'} · ${jumps} ${jumps === 1 ? 'salto' : 'saltos'} · nivel ${level}`,
    recent: (values) => `Últimas: ${values}`,
    again: 'Correr otra vez (R)',
    phase: { start: 'LISTO', playing: 'CORRIENDO', paused: 'EN PAUSA', over: 'FIN DEL JUEGO' },
    hud: {
      distance: 'DISTANCIA',
      speed: 'VELOCIDAD',
      obstacles: 'OBSTÁCULOS',
      banner: '¡SALTA Y AGÁCHATE!',
      nearMiss: '¡por poco!',
      notice: { faster: 'MÁS RÁPIDO', maxSpeed: 'VELOCIDAD MÁXIMA' },
    },
  },
};
