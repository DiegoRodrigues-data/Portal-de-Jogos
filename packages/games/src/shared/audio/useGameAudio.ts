// Som de uma partida: a música do jogo toca enquanto a fase é 'playing' (pausa
// guardando a posição, recomeça numa partida nova), as vinhetas saem dos eventos
// genéricos (nível, vida, fim, vitória, recorde) e os efeitos dos eventos do motor,
// pela tabela de cada jogo. O mudo é global (tecla M em useGameKeys, botão no painel).
import { useEffect, useRef } from 'react';

import type { GameEvent } from '../../core/signals';
import type { MiniGameProps } from '../../types';
import { jingle, pauseMusic, playMusic, Sfx, sfx, SongId, stopAll, thrust } from './player';

export type { Sfx, SongId } from './player';

const JINGLE: Partial<Record<GameEvent, SongId>> = {
  levelUp: 'nivel',
  lifeLost: 'vida',
  struck: 'vida',
  over: 'fim',
  win: 'vitoria',
  record: 'vitoria',
};

export function useGameAudio<K extends string>(
  song: SongId,
  phase: string,
  onEvent: MiniGameProps['onEvent'],
  sounds: Partial<Record<K, Sfx>>,
) {
  const prev = useRef(phase);
  useEffect(() => {
    if (phase === 'playing') {
      playMusic(song, prev.current !== 'paused');
    } else {
      pauseMusic();
    }
    prev.current = phase;
  }, [phase, song]);
  useEffect(() => stopAll, []);

  return {
    /** O `onEvent` do jogo, com a vinheta do evento. */
    onEvent: ((event, info) => {
      const j = JINGLE[event];
      if (j) {
        jingle(j);
      }
      onEvent(event, info);
    }) as MiniGameProps['onEvent'],
    /** Efeito sonoro de um evento do motor (os que não estão na tabela ficam mudos). */
    engine: (kind: K) => {
      const s = sounds[kind];
      if (s) {
        sfx(s);
      }
    },
    /** Ronco do propulsor; chamar a cada quadro. */
    thrust,
  };
}
