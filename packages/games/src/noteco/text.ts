// Textos do NotEco nos três idiomas (os comuns vêm de shared/text.ts). "NotEco" é
// nome próprio: igual em todos.
import type { Localized } from '../core/i18n';

export type NotEcoText = {
  name: string;
  /** `last`: letra do último ponto; `penalty`: segundos somados por batida. */
  goal: (last: string, penalty: number, name: string) => string;
  brakeKey: string;
  noRecord: string;
  /** Painel de pausa: tempo já formatado e pontos alcançados. */
  progress: (time: string, reached: number, total: number) => string;
  finished: string;
  collisions: (count: number, penalty: number) => string;
  newCourse: string;
  replayCourse: string;
  /** "VAI!" no fim da contagem. */
  go: string;
  /** Fases que não estão em COMMON.phase (ou que aqui têm outro nome). */
  phase: { countdown: string; playing: string; over: string };
  /** Rótulos do placar (maiúsculas). */
  hud: { next: string; finish: string; collisions: string; split: string };
};

export const TEXT: Localized<NotEcoText> = {
  'pt-BR': {
    name: 'NotEco',
    goal: (last, penalty, name) =>
      `Corrida contra o tempo: saia de A e passe pelos pontos em ordem até ${last}. Bater num obstáculo te devolve ao último ponto, parado, com +${penalty} s. ${name} é parede: o foguete ricocheteia nela.`,
    brakeKey: 'S / ↓  frear',
    noRecord: 'Ainda sem recorde.',
    progress: (time, reached, total) => `${time} · ${reached}/${total} pontos`,
    finished: 'Chegou!',
    collisions: (n, penalty) => (n === 0 ? 'Sem colisões.' : `${n} ${n === 1 ? 'colisão' : 'colisões'} · +${penalty} s de penalidade`),
    newCourse: 'Novo percurso (Enter)',
    replayCourse: 'Repetir percurso (R)',
    go: 'VAI!',
    phase: { countdown: 'LARGADA', playing: 'CORRENDO', over: 'CHEGOU' },
    hud: { next: 'PRÓXIMO', finish: 'CHEGADA', collisions: 'COLISÕES', split: 'PARCIAL' },
  },
  en: {
    name: 'NotEco',
    goal: (last, penalty, name) =>
      `Race against the clock: leave A and pass the points in order up to ${last}. Hitting an obstacle sends you back to the last point, stopped, with +${penalty} s. ${name} is a wall: the rocket bounces off her.`,
    brakeKey: 'S / ↓  brake',
    noRecord: 'No record yet.',
    progress: (time, reached, total) => `${time} · ${reached}/${total} points`,
    finished: 'Finished!',
    collisions: (n, penalty) => (n === 0 ? 'No collisions.' : `${n} ${n === 1 ? 'collision' : 'collisions'} · +${penalty} s penalty`),
    newCourse: 'New course (Enter)',
    replayCourse: 'Same course (R)',
    go: 'GO!',
    phase: { countdown: 'STARTING', playing: 'RACING', over: 'FINISHED' },
    hud: { next: 'NEXT', finish: 'FINISH', collisions: 'COLLISIONS', split: 'SPLIT' },
  },
  es: {
    name: 'NotEco',
    goal: (last, penalty, name) =>
      `Carrera contra el reloj: sal de A y pasa por los puntos en orden hasta ${last}. Chocar con un obstáculo te regresa al último punto, detenido, con +${penalty} s. ${name} es una pared: el cohete rebota en ella.`,
    brakeKey: 'S / ↓  frenar',
    noRecord: 'Aún sin récord.',
    progress: (time, reached, total) => `${time} · ${reached}/${total} puntos`,
    finished: '¡Llegaste!',
    collisions: (n, penalty) => (n === 0 ? 'Sin colisiones.' : `${n} ${n === 1 ? 'colisión' : 'colisiones'} · +${penalty} s de penalización`),
    newCourse: 'Nuevo recorrido (Enter)',
    replayCourse: 'Repetir recorrido (R)',
    go: '¡YA!',
    phase: { countdown: 'SALIDA', playing: 'CORRIENDO', over: 'LLEGADA' },
    hud: { next: 'PRÓXIMO', finish: 'LLEGADA', collisions: 'COLISIONES', split: 'PARCIAL' },
  },
};
