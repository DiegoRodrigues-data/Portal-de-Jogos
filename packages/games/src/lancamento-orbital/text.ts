// Textos do Lançamento Orbital nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { OverReason } from './engine';

export type LancamentoText = {
  name: string;
  goal: string;
  /** Linhas de teclas do painel inicial (a de pausa vem de COMMON). */
  keys: string[];
  /** Recorde do nível 1 na tela inicial (o tempo já formatado). */
  firstBest: (time: string) => string;
  noRecord: string;
  launch: string;
  won: string;
  failed: string;
  /** Para ela falar ("sem combustível! de novo?"), mandado como `result`. */
  reasonShort: Record<OverReason, string>;
  /** Para o painel de fim. */
  reasonLong: Record<OverReason, string>;
  wonLevel: (level: number, targetKm: string) => string;
  /** Altitude máxima de quanto era o alvo, em km já formatados. */
  reached: (maxKm: string, targetKm: string) => string;
  fuelLeft: (tons: string, percent: number) => string;
  flight: (level: number, time: string) => string;
  levelBest: (time: string) => string;
  noLevelRecord: string;
  nextLevel: string;
  newLaunch: string;
  /** Desenho no céu. */
  denseAir: (maxDeg: number) => string;
  orbit: (minVx: number) => string;
  go: string;
  separateHint: string;
  /** O mesmo aviso no toque (fala do botão ✂). */
  separateHintTouch: string;
  /** Como jogar no toque (no lugar da lista de teclas). */
  touchHelp: string;
  inOrbit: string;
  /** Fases que não estão em COMMON.phase (ou que aqui têm outro nome). */
  phase: { countdown: string; playing: string; won: string; over: string };
  /** Rótulos do placar (maiúsculas); os quatro primeiros são alinhados à direita com espaços. */
  hud: {
    altitude: string;
    vertical: string;
    horizontal: string;
    tilt: string;
    max: (deg: number) => string;
    stage1: string;
    stage2: string;
    stage1Dropped: string;
    record: string;
  };
};

export const TEXT: Localized<LancamentoText> = {
  'pt-BR': {
    name: 'Lançamento Orbital',
    goal: 'Leve o foguete até a órbita: suba até a altitude alvo com velocidade horizontal suficiente. Incline aos poucos — na atmosfera densa, inclinar demais faz perder o controle. Separe o 1º estágio quando ele secar e desvie dos detritos.',
    keys: [
      'W / ↑  propulsor (segure)',
      'A D / ← →  inclinar',
      'Espaço  separar o estágio (uma vez)',
      'acelerar inclinado leva o foguete para o lado;',
      'soltar o propulsor o traz de volta ao centro',
    ],
    firstBest: (time) => `Recorde (nível 1): ${time}`,
    noRecord: 'Ainda sem recorde.',
    launch: 'Lançar (Enter)',
    won: 'Em órbita!',
    failed: 'Falhou',
    reasonShort: {
      fuel: 'sem combustível',
      debris: 'bateu num detrito',
      tilt: 'perdeu o controle',
      ground: 'caiu',
    },
    reasonLong: {
      fuel: 'O combustível acabou antes da órbita',
      debris: 'Bateu num detrito',
      tilt: 'Inclinou demais na atmosfera densa',
      ground: 'Voltou ao chão',
    },
    wonLevel: (level, km) => `Nível ${level} · alvo ${km} km`,
    reached: (max, target) => `${max} de ${target} km`,
    fuelLeft: (tons, percent) => `Combustível restante: ${tons} t (${percent}%)`,
    flight: (level, time) => `Nível ${level} · ${time} de voo`,
    levelBest: (time) => `Recorde do nível: ${time}`,
    noLevelRecord: 'Ainda sem recorde neste nível.',
    nextLevel: 'Próximo nível (N)',
    newLaunch: 'Novo lançamento (Enter)',
    denseAir: (max) => `atmosfera densa: até ${max}°`,
    orbit: (v) => `ÓRBITA ≥ ${v} m/s`,
    go: 'JÁ!',
    separateHint: 'ESPAÇO: separar o estágio',
    separateHintTouch: '✂: separar o estágio',
    touchHelp: '▲ liga o propulsor (segure), ◀ ▶ inclinam o foguete e ✂ solta o 1º estágio quando ele secar.',
    inOrbit: 'EM ÓRBITA!',
    phase: { countdown: 'CONTAGEM', playing: 'EM VOO', won: 'EM ÓRBITA', over: 'FIM' },
    hud: {
      altitude: 'ALTITUDE',
      vertical: 'VEL. VERT.',
      horizontal: 'VEL. HOR.',
      tilt: 'INCLINAÇÃO',
      max: (deg) => `(máx ${deg}°)`,
      stage1: '1º ESTÁGIO',
      stage2: '2º ESTÁGIO',
      stage1Dropped: '1º ESTÁGIO separado',
      record: 'recorde',
    },
  },
  en: {
    name: 'Orbital Launch',
    goal: 'Take the rocket to orbit: climb to the target altitude with enough horizontal speed. Tilt little by little — in the dense atmosphere, tilting too far makes you lose control. Drop the 1st stage when it runs dry and dodge the debris.',
    keys: [
      'W / ↑  thruster (hold)',
      'A D / ← →  tilt',
      'Space  drop the stage (once)',
      'thrusting while tilted moves the rocket sideways;',
      'releasing the thruster brings it back to center',
    ],
    firstBest: (time) => `Record (level 1): ${time}`,
    noRecord: 'No record yet.',
    launch: 'Launch (Enter)',
    won: 'In orbit!',
    failed: 'Failed',
    reasonShort: { fuel: 'out of fuel', debris: 'hit some debris', tilt: 'lost control', ground: 'crashed' },
    reasonLong: {
      fuel: 'Ran out of fuel before reaching orbit',
      debris: 'Hit some debris',
      tilt: 'Tilted too far in the dense atmosphere',
      ground: 'Fell back to the ground',
    },
    wonLevel: (level, km) => `Level ${level} · target ${km} km`,
    reached: (max, target) => `${max} of ${target} km`,
    fuelLeft: (tons, percent) => `Fuel left: ${tons} t (${percent}%)`,
    flight: (level, time) => `Level ${level} · ${time} in flight`,
    levelBest: (time) => `Level record: ${time}`,
    noLevelRecord: 'No record on this level yet.',
    nextLevel: 'Next level (N)',
    newLaunch: 'New launch (Enter)',
    denseAir: (max) => `dense atmosphere: up to ${max}°`,
    orbit: (v) => `ORBIT ≥ ${v} m/s`,
    go: 'GO!',
    separateHint: 'SPACE: drop the stage',
    separateHintTouch: '✂: drop the stage',
    touchHelp: '▲ fires the thruster (hold), ◀ ▶ tilt the rocket and ✂ drops the 1st stage when it runs dry.',
    inOrbit: 'IN ORBIT!',
    phase: { countdown: 'COUNTDOWN', playing: 'IN FLIGHT', won: 'IN ORBIT', over: 'END' },
    hud: {
      altitude: 'ALTITUDE',
      vertical: 'VERT. SPD',
      horizontal: 'HOR. SPD',
      tilt: 'TILT',
      max: (deg) => `(max ${deg}°)`,
      stage1: '1ST STAGE',
      stage2: '2ND STAGE',
      stage1Dropped: '1ST STAGE dropped',
      record: 'record',
    },
  },
  es: {
    name: 'Lanzamiento Orbital',
    goal: 'Lleva el cohete a la órbita: sube hasta la altitud objetivo con suficiente velocidad horizontal. Inclina poco a poco — en la atmósfera densa, inclinar demasiado hace perder el control. Separa la 1.ª etapa cuando se vacíe y esquiva los escombros.',
    keys: [
      'W / ↑  propulsor (mantén)',
      'A D / ← →  inclinar',
      'Espacio  separar la etapa (una vez)',
      'acelerar inclinado lleva el cohete hacia el lado;',
      'soltar el propulsor lo regresa al centro',
    ],
    firstBest: (time) => `Récord (nivel 1): ${time}`,
    noRecord: 'Aún sin récord.',
    launch: 'Lanzar (Enter)',
    won: '¡En órbita!',
    failed: 'Falló',
    reasonShort: {
      fuel: 'sin combustible',
      debris: 'chocó con un escombro',
      tilt: 'perdió el control',
      ground: 'se cayó',
    },
    reasonLong: {
      fuel: 'Se acabó el combustible antes de la órbita',
      debris: 'Chocó con un escombro',
      tilt: 'Se inclinó demasiado en la atmósfera densa',
      ground: 'Volvió al suelo',
    },
    wonLevel: (level, km) => `Nivel ${level} · objetivo ${km} km`,
    reached: (max, target) => `${max} de ${target} km`,
    fuelLeft: (tons, percent) => `Combustible restante: ${tons} t (${percent}%)`,
    flight: (level, time) => `Nivel ${level} · ${time} de vuelo`,
    levelBest: (time) => `Récord del nivel: ${time}`,
    noLevelRecord: 'Aún sin récord en este nivel.',
    nextLevel: 'Siguiente nivel (N)',
    newLaunch: 'Nuevo lanzamiento (Enter)',
    denseAir: (max) => `atmósfera densa: hasta ${max}°`,
    orbit: (v) => `ÓRBITA ≥ ${v} m/s`,
    go: '¡YA!',
    separateHint: 'ESPACIO: separar la etapa',
    separateHintTouch: '✂: separar la etapa',
    touchHelp:
      '▲ enciende el propulsor (mantenlo), ◀ ▶ inclinan el cohete y ✂ suelta la 1.ª etapa cuando se vacía.',
    inOrbit: '¡EN ÓRBITA!',
    phase: { countdown: 'CUENTA REGRESIVA', playing: 'EN VUELO', won: 'EN ÓRBITA', over: 'FIN' },
    hud: {
      altitude: 'ALTITUD',
      vertical: 'VEL. VERT.',
      horizontal: 'VEL. HOR.',
      tilt: 'INCLINACIÓN',
      max: (deg) => `(máx ${deg}°)`,
      stage1: '1.ª ETAPA',
      stage2: '2.ª ETAPA',
      stage1Dropped: '1.ª ETAPA separada',
      record: 'récord',
    },
  },
};
