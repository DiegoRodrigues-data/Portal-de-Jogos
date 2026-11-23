// Textos do Labirinto Cronometrado nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';

export type LabirintoText = {
  name: string;
  goal: (name: string) => string;
  /** Linha da tecla de andar no painel inicial. */
  walkKeys: string;
  /** Recorde do nível na tela inicial (o tempo já formatado). */
  levelBest: (level: number, time: string) => string;
  noRecord: string;
  won: string;
  timeUp: string;
  levelRows: (level: number, rows: number) => string;
  moves: (moves: number, shortest: number) => string;
  newMaze: string;
  nextLevel: string;
  /** "JÁ!" no fim da contagem. */
  go: string;
  /** Aviso perto da porta quando chega sem a chave. */
  missingKey: string;
  /** Fases que não estão em COMMON.phase. */
  phase: { countdown: string; won: string; over: string };
  /** Rótulos do placar (maiúsculas). */
  hud: { left: string; keyTaken: string; keyMissing: string; rows: (rows: number) => string; moves: string };
};

export const TEXT: Localized<LabirintoText> = {
  'pt-BR': {
    name: 'Labirinto Cronometrado',
    goal: (name) =>
      `O labirinto cobre a tela toda e contorna ${name}. Pegue a chave dourada e chegue à porta do outro canto no menor tempo. Sem a chave, a porta não abre.`,
    walkKeys: 'W A S D / setas  andar (segure para seguir)',
    levelBest: (level, time) => `Recorde nível ${level}: ${time}`,
    noRecord: 'Ainda sem recorde.',
    won: 'Saiu do labirinto!',
    timeUp: 'Tempo esgotado',
    levelRows: (level, rows) => `Nível ${level} · ${rows} linhas`,
    moves: (moves, shortest) => `${moves} passos (mínimo ${shortest})`,
    newMaze: 'Novo labirinto (Enter)',
    nextLevel: 'Próximo nível (N)',
    go: 'JÁ!',
    missingKey: 'FALTA A CHAVE',
    phase: { countdown: 'PREPARE-SE', won: 'CONCLUÍDO', over: 'TEMPO ESGOTADO' },
    hud: { left: 'RESTA', keyTaken: 'CHAVE ✓ apanhada', keyMissing: 'CHAVE ✗ falta', rows: (n) => `${n} LINHAS`, moves: 'PASSOS' },
  },
  en: {
    name: 'Timed Maze',
    goal: (name) =>
      `The maze covers the whole screen and goes around ${name}. Grab the golden key and reach the door in the far corner as fast as you can. Without the key, the door won't open.`,
    walkKeys: 'W A S D / arrows  move (hold to keep going)',
    levelBest: (level, time) => `Level ${level} record: ${time}`,
    noRecord: 'No record yet.',
    won: 'Out of the maze!',
    timeUp: "Time's up",
    levelRows: (level, rows) => `Level ${level} · ${rows} rows`,
    moves: (moves, shortest) => `${moves} steps (minimum ${shortest})`,
    newMaze: 'New maze (Enter)',
    nextLevel: 'Next level (N)',
    go: 'GO!',
    missingKey: 'KEY MISSING',
    phase: { countdown: 'GET READY', won: 'CLEARED', over: "TIME'S UP" },
    hud: { left: 'LEFT', keyTaken: 'KEY ✓ taken', keyMissing: 'KEY ✗ missing', rows: (n) => `${n} ROWS`, moves: 'STEPS' },
  },
  es: {
    name: 'Laberinto Cronometrado',
    goal: (name) =>
      `El laberinto cubre toda la pantalla y rodea a ${name}. Toma la llave dorada y llega a la puerta de la otra esquina en el menor tiempo. Sin la llave, la puerta no abre.`,
    walkKeys: 'W A S D / flechas  andar (mantén para seguir)',
    levelBest: (level, time) => `Récord nivel ${level}: ${time}`,
    noRecord: 'Aún sin récord.',
    won: '¡Saliste del laberinto!',
    timeUp: 'Se acabó el tiempo',
    levelRows: (level, rows) => `Nivel ${level} · ${rows} filas`,
    moves: (moves, shortest) => `${moves} pasos (mínimo ${shortest})`,
    newMaze: 'Nuevo laberinto (Enter)',
    nextLevel: 'Siguiente nivel (N)',
    go: '¡YA!',
    missingKey: 'FALTA LA LLAVE',
    phase: { countdown: 'PREPÁRATE', won: 'COMPLETADO', over: 'TIEMPO AGOTADO' },
    hud: { left: 'QUEDA', keyTaken: 'LLAVE ✓ tomada', keyMissing: 'LLAVE ✗ falta', rows: (n) => `${n} FILAS`, moves: 'PASOS' },
  },
};
