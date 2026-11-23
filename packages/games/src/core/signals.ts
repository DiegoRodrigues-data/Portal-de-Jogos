// Acontecimentos genéricos de uma partida, que os jogos mandam por `onEvent`. O portal
// toca as vinhetas, anima o mascote e conta tudo na telemetria (GameHost).
export type GameEvent =
  | 'start'
  | 'hit' // acertou/pegou algo
  | 'combo' // vários seguidos
  | 'missed' // deixou escapar / errou
  | 'lifeLost'
  | 'struck' // acertaram o mascote
  | 'levelUp'
  | 'over'
  | 'win' // chegou / pousou / completou (jogos de tempo)
  | 'record'
  | 'quit';

/** Fase da partida, como o jogo a mostra (`onPhase`): o portal mede o tempo jogado por ela. */
export type GamePhase = 'start' | 'countdown' | 'playing' | 'paused' | 'over' | (string & {});
