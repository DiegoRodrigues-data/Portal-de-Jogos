// Textos comuns aos minijogos, nos três idiomas: painéis (iniciar, pausa, fim),
// teclas repetidas e o placar. O que é só de um jogo fica no text.ts da pasta dele.
import { isTouch } from '../core/device';
import type { Localized } from '../core/i18n';

export type CommonText = {
  start: string;
  startEnter: string;
  resume: string;
  again: string;
  replay: string;
  paused: string;
  pausedHint: string;
  gameOver: string;
  newRecord: string;
  record: (value: string | number) => string;
  /** "Últimos: 01:02.03 · 01:05.00" (resultados recentes). */
  recent: (values: string) => string;
  soundOn: string;
  soundOff: string;
  exit: string;
  /** Dica no lugar da lista de teclas, em aparelhos de toque. */
  touchHint: string;
  keys: { thrust: string; turn: string; move: string; fire: string; pause: string; sound: string };
  /** Rótulos do placar desenhado no canvas (maiúsculas). */
  hud: { score: string; lives: string; level: string; best: string; time: string };
  phase: { start: string; playing: string; paused: string; over: string };
};

const TABLE: Localized<CommonText> = {
  'pt-BR': {
    start: 'Iniciar',
    startEnter: 'Iniciar (Enter)',
    resume: 'Continuar',
    again: 'Jogar de novo (R)',
    replay: 'Repetir (R)',
    paused: 'Pausado',
    pausedHint: 'P continua · Esc sai',
    gameOver: 'Fim de jogo',
    newRecord: 'Novo recorde!',
    record: (v) => `Recorde: ${v}`,
    recent: (v) => `Últimos: ${v}`,
    soundOn: 'Som: ligado (M)',
    soundOff: 'Som: desligado (M)',
    exit: 'Sair (Esc)',
    touchHint: 'Use os botões coloridos na tela ou toque no jogo.',
    keys: {
      thrust: 'W / ↑  acelerar',
      turn: 'A D / ← →  girar',
      move: 'A D / ← →  mover',
      fire: 'espaço  atirar',
      pause: 'P  pausar · Esc  sair',
      sound: 'M  liga/desliga o som',
    },
    hud: { score: 'PONTOS', lives: 'VIDAS', level: 'NÍVEL', best: 'RECORDE', time: 'TEMPO' },
    phase: { start: 'PRONTO', playing: 'JOGANDO', paused: 'PAUSADO', over: 'FIM DE JOGO' },
  },
  en: {
    start: 'Start',
    startEnter: 'Start (Enter)',
    resume: 'Resume',
    again: 'Play again (R)',
    replay: 'Replay (R)',
    paused: 'Paused',
    pausedHint: 'P resumes · Esc quits',
    gameOver: 'Game over',
    newRecord: 'New record!',
    record: (v) => `Record: ${v}`,
    recent: (v) => `Recent: ${v}`,
    soundOn: 'Sound: on (M)',
    soundOff: 'Sound: off (M)',
    exit: 'Quit (Esc)',
    touchHint: 'Use the colored buttons on the screen or tap the game.',
    keys: {
      thrust: 'W / ↑  thrust',
      turn: 'A D / ← →  turn',
      move: 'A D / ← →  move',
      fire: 'space  fire',
      pause: 'P  pause · Esc  quit',
      sound: 'M  sound on/off',
    },
    hud: { score: 'SCORE', lives: 'LIVES', level: 'LEVEL', best: 'RECORD', time: 'TIME' },
    phase: { start: 'READY', playing: 'PLAYING', paused: 'PAUSED', over: 'GAME OVER' },
  },
  es: {
    start: 'Empezar',
    startEnter: 'Empezar (Enter)',
    resume: 'Continuar',
    again: 'Jugar otra vez (R)',
    replay: 'Repetir (R)',
    paused: 'En pausa',
    pausedHint: 'P continúa · Esc sale',
    gameOver: 'Fin del juego',
    newRecord: '¡Nuevo récord!',
    record: (v) => `Récord: ${v}`,
    recent: (v) => `Últimos: ${v}`,
    soundOn: 'Sonido: activado (M)',
    soundOff: 'Sonido: desactivado (M)',
    exit: 'Salir (Esc)',
    touchHint: 'Usa los botones de colores en la pantalla o toca el juego.',
    keys: {
      thrust: 'W / ↑  acelerar',
      turn: 'A D / ← →  girar',
      move: 'A D / ← →  mover',
      fire: 'espacio  disparar',
      pause: 'P  pausa · Esc  salir',
      sound: 'M  activa/desactiva el sonido',
    },
    hud: { score: 'PUNTOS', lives: 'VIDAS', level: 'NIVEL', best: 'RÉCORD', time: 'TIEMPO' },
    phase: { start: 'LISTO', playing: 'JUGANDO', paused: 'EN PAUSA', over: 'FIN DEL JUEGO' },
  },
};

/** Em aparelhos de toque os rótulos perdem o atalho de teclado: "Iniciar (Enter)" → "Iniciar". */
export function stripKeys(value: string): string {
  return value.replace(/\s*\((Enter|R|M|Esc|P|Tab|espaço|space|espacio)\)/g, '');
}

function forTouch(t: CommonText): CommonText {
  return {
    ...t,
    start: stripKeys(t.start),
    startEnter: stripKeys(t.startEnter),
    again: stripKeys(t.again),
    replay: stripKeys(t.replay),
    soundOn: stripKeys(t.soundOn),
    soundOff: stripKeys(t.soundOff),
    exit: stripKeys(t.exit),
    pausedHint: t.touchHint,
  };
}

export const COMMON: Localized<CommonText> = isTouch()
  ? { 'pt-BR': forTouch(TABLE['pt-BR']), en: forTouch(TABLE.en), es: forTouch(TABLE.es) }
  : TABLE;
