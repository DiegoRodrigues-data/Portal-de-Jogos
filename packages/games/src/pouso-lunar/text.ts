// Textos do Pouso Lunar nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { CrashReason, Phase } from './engine';

export type PousoText = {
  name: string;
  goal: (name: string) => string;
  /** Limites do pouso bom (m/s, m/s, graus). */
  limits: (vy: number, vx: number, tilt: number) => string;
  /** Tecla do propulsor (o "acelerar" comum não serve aqui). */
  keyThrust: string;
  /** Como jogar no toque (no lugar da lista de teclas). */
  touchHelp: string;
  noRecord: string;
  recordLevel1: (time: string) => string;
  landed: string;
  crashed: string;
  level: (level: number) => string;
  fuelLeft: (percent: number) => string;
  touch: (vy: string, vx: string, tilt: number) => string;
  backToLevel1: (level: number) => string;
  newLevelRecord: (level: number) => string;
  levelRecord: (level: number, time: string) => string;
  levelNoRecord: (level: number) => string;
  recentLandings: (values: string) => string;
  nextLevel: string;
  newTerrain: string;
  /** Motivo da queda no painel. */
  crash: {
    terrain: string;
    hard: (vy: string, max: number) => string;
    drift: (vx: string, max: number) => string;
    tilt: (tilt: number, max: number) => string;
    fuel: string;
    her: (name: string) => string;
  };
  /** O que ela diz na queda ("pouso duro! de novo?"). */
  reasonShort: Record<CrashReason, string>;
  phase: Record<Phase, string>;
  /** Placar e avisos desenhados no canvas (maiúsculas). */
  hud: {
    platform: string;
    vertical: string;
    horizontal: string;
    tilt: string;
    fuel: string;
    noFuel: string;
    altitude: string;
    max: string;
    landed: string;
    banner: string;
  };
};

export const TEXT: Localized<PousoText> = {
  'pt-BR': {
    name: 'Pouso Lunar',
    goal: (name) =>
      `Pouse a cápsula na plataforma amarela, devagar e reta, no menor tempo, sem bater em ${name}. O combustível só gasta com o propulsor ligado. Cada pouso leva a um nível com plataforma mais estreita e menos combustível; uma queda volta ao nível 1.`,
    limits: (vy, vx, tilt) =>
      `Pouso bom: descida até ${vy} m/s, lateral até ${vx} m/s, inclinação até ${tilt}°. As patas ficam verdes quando dá.`,
    keyThrust: 'W / ↑  propulsor',
    touchHelp: '◀ ▶ giram a cápsula e ▲ liga o propulsor (segure).',
    noRecord: 'Ainda sem recorde.',
    recordLevel1: (time) => `Recorde (nível 1): ${time}`,
    landed: 'Pousou!',
    crashed: 'Queda!',
    level: (level) => `Nível ${level}`,
    fuelLeft: (percent) => `Combustível restante: ${percent}%`,
    touch: (vy, vx, tilt) => `Toque: ↓ ${vy} m/s · ↔ ${vx} m/s · ${tilt}°`,
    backToLevel1: (level) => `Chegou ao nível ${level}. Volta ao nível 1.`,
    newLevelRecord: (level) => `Novo recorde do nível ${level}!`,
    levelRecord: (level, time) => `Recorde do nível ${level}: ${time}`,
    levelNoRecord: (level) => `Nível ${level} ainda sem recorde.`,
    recentLandings: (values) => `Últimos pousos: ${values}`,
    nextLevel: 'Próximo nível (N)',
    newTerrain: 'Novo relevo (Enter)',
    crash: {
      terrain: 'Tocou o relevo fora da plataforma',
      hard: (vy, max) => `Pouso duro: desceu a ${vy} m/s (máx ${max})`,
      drift: (vx, max) => `De lado: ${vx} m/s na horizontal (máx ${max})`,
      tilt: (tilt, max) => `Torta: ${tilt}° de inclinação (máx ${max}°)`,
      fuel: 'Acabou o combustível antes do pouso',
      her: (name) => `Bateu em ${name}`,
    },
    reasonShort: {
      terrain: 'fora da plataforma',
      hard: 'pouso duro',
      drift: 'escorregou',
      tilt: 'pousou torta',
      fuel: 'sem combustível',
      her: 'bateu em mim',
    },
    phase: { start: 'PRONTO', playing: 'EM VOO', paused: 'PAUSADO', over: 'FIM' },
    hud: {
      platform: 'PLATAFORMA',
      vertical: 'VERTICAL',
      horizontal: 'HORIZONTAL',
      tilt: 'INCLINAÇÃO',
      fuel: 'COMBUSTÍVEL',
      noFuel: 'SEM COMBUSTÍVEL',
      altitude: 'ALTITUDE',
      max: 'máx',
      landed: 'POUSOU!',
      banner: 'POUSE NA PLATAFORMA!',
    },
  },
  en: {
    name: 'Lunar Landing',
    goal: (name) =>
      `Land the capsule on the yellow pad, slow and level, as fast as you can, without hitting ${name}. Fuel only burns while the thruster is on. Each landing leads to a level with a narrower pad and less fuel; a crash sends you back to level 1.`,
    limits: (vy, vx, tilt) =>
      `Good landing: descent up to ${vy} m/s, sideways up to ${vx} m/s, tilt up to ${tilt}°. The legs turn green when it's safe.`,
    keyThrust: 'W / ↑  thruster',
    touchHelp: '◀ ▶ turn the capsule and ▲ fires the thruster (hold it).',
    noRecord: 'No record yet.',
    recordLevel1: (time) => `Record (level 1): ${time}`,
    landed: 'Landed!',
    crashed: 'Crash!',
    level: (level) => `Level ${level}`,
    fuelLeft: (percent) => `Fuel left: ${percent}%`,
    touch: (vy, vx, tilt) => `Touchdown: ↓ ${vy} m/s · ↔ ${vx} m/s · ${tilt}°`,
    backToLevel1: (level) => `Reached level ${level}. Back to level 1.`,
    newLevelRecord: (level) => `New level ${level} record!`,
    levelRecord: (level, time) => `Level ${level} record: ${time}`,
    levelNoRecord: (level) => `No level ${level} record yet.`,
    recentLandings: (values) => `Recent landings: ${values}`,
    nextLevel: 'Next level (N)',
    newTerrain: 'New terrain (Enter)',
    crash: {
      terrain: 'Touched the ground off the pad',
      hard: (vy, max) => `Hard landing: came down at ${vy} m/s (max ${max})`,
      drift: (vx, max) => `Sideways: ${vx} m/s horizontal (max ${max})`,
      tilt: (tilt, max) => `Crooked: ${tilt}° of tilt (max ${max}°)`,
      fuel: 'Ran out of fuel before landing',
      her: (name) => `Hit ${name}`,
    },
    reasonShort: {
      terrain: 'off the pad',
      hard: 'hard landing',
      drift: 'it slid',
      tilt: 'landed crooked',
      fuel: 'out of fuel',
      her: 'you hit me',
    },
    phase: { start: 'READY', playing: 'FLYING', paused: 'PAUSED', over: 'END' },
    hud: {
      platform: 'PAD',
      vertical: 'VERTICAL',
      horizontal: 'HORIZONTAL',
      tilt: 'TILT',
      fuel: 'FUEL',
      noFuel: 'OUT OF FUEL',
      altitude: 'ALTITUDE',
      max: 'max',
      landed: 'LANDED!',
      banner: 'LAND ON THE PAD!',
    },
  },
  es: {
    name: 'Alunizaje',
    goal: (name) =>
      `Aterriza la cápsula en la plataforma amarilla, despacio y derecha, en el menor tiempo, sin chocar con ${name}. El combustible solo se gasta con el propulsor encendido. Cada aterrizaje lleva a un nivel con una plataforma más estrecha y menos combustible; un choque vuelve al nivel 1.`,
    limits: (vy, vx, tilt) =>
      `Buen aterrizaje: descenso hasta ${vy} m/s, lateral hasta ${vx} m/s, inclinación hasta ${tilt}°. Las patas se ponen verdes cuando se puede.`,
    keyThrust: 'W / ↑  propulsor',
    touchHelp: '◀ ▶ giran la cápsula y ▲ enciende el propulsor (mantenlo).',
    noRecord: 'Todavía sin récord.',
    recordLevel1: (time) => `Récord (nivel 1): ${time}`,
    landed: '¡Aterrizó!',
    crashed: '¡Choque!',
    level: (level) => `Nivel ${level}`,
    fuelLeft: (percent) => `Combustible restante: ${percent}%`,
    touch: (vy, vx, tilt) => `Contacto: ↓ ${vy} m/s · ↔ ${vx} m/s · ${tilt}°`,
    backToLevel1: (level) => `Llegaste al nivel ${level}. Vuelves al nivel 1.`,
    newLevelRecord: (level) => `¡Nuevo récord del nivel ${level}!`,
    levelRecord: (level, time) => `Récord del nivel ${level}: ${time}`,
    levelNoRecord: (level) => `Nivel ${level} todavía sin récord.`,
    recentLandings: (values) => `Últimos aterrizajes: ${values}`,
    nextLevel: 'Siguiente nivel (N)',
    newTerrain: 'Nuevo terreno (Enter)',
    crash: {
      terrain: 'Tocó el terreno fuera de la plataforma',
      hard: (vy, max) => `Aterrizaje duro: bajó a ${vy} m/s (máx ${max})`,
      drift: (vx, max) => `De lado: ${vx} m/s en horizontal (máx ${max})`,
      tilt: (tilt, max) => `Torcida: ${tilt}° de inclinación (máx ${max}°)`,
      fuel: 'Se acabó el combustible antes de aterrizar',
      her: (name) => `Chocó con ${name}`,
    },
    reasonShort: {
      terrain: 'fuera de la plataforma',
      hard: 'aterrizaje duro',
      drift: 'se resbaló',
      tilt: 'aterrizó torcida',
      fuel: 'sin combustible',
      her: 'chocaste conmigo',
    },
    phase: { start: 'LISTO', playing: 'EN VUELO', paused: 'EN PAUSA', over: 'FIN' },
    hud: {
      platform: 'PLATAFORMA',
      vertical: 'VERTICAL',
      horizontal: 'HORIZONTAL',
      tilt: 'INCLINACIÓN',
      fuel: 'COMBUSTIBLE',
      noFuel: 'SIN COMBUSTIBLE',
      altitude: 'ALTITUD',
      max: 'máx',
      landed: '¡ATERRIZÓ!',
      banner: '¡ATERRIZA EN LA PLATAFORMA!',
    },
  },
};
