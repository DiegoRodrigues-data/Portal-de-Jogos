// Quem está jogando (o portal informa) e onde o motor guarda nível e revisão de cada
// jogo: localStorage, separado por jogador (criança ou visitante) neste aparelho.
import type { GameMemory, LearnStore } from './engine';

let player: { key: string; age: number; name?: string } = { key: 'visitante', age: 7 };

/** O portal chama ao abrir um jogo: `key` = id da criança (ou "visitante"), `age` em anos, primeiro nome. */
export function setLearnPlayer(key: string, age: number, name?: string) {
  player = {
    key,
    age: Math.max(4, Math.min(10, Math.round(age))),
    name: name?.split(' ')[0]?.toLocaleUpperCase('pt-BR'),
  };
}

export const learnPlayer = () => player;

const storageKey = () => `guara:aprender:${player.key}`;

function readAll(): Record<string, GameMemory> {
  try {
    return JSON.parse(localStorage.getItem(storageKey()) ?? '{}') as Record<string, GameMemory>;
  } catch {
    return {};
  }
}

export function learnStore(): LearnStore {
  return {
    load: (gameId) => readAll()[gameId] ?? null,
    save: (gameId, memory) => {
      try {
        const all = readAll();
        all[gameId] = memory;
        localStorage.setItem(storageKey(), JSON.stringify(all));
      } catch {
        // armazenamento cheio ou bloqueado: segue sem guardar
      }
    },
  };
}

/** Revisões vencidas por jogo, para a missão do dia. */
export function dueByGame(now = Date.now()): Record<string, number> {
  const all = readAll();
  return Object.fromEntries(
    Object.entries(all).map(([id, m]) => [id, m.review.filter((c) => c.due <= now).length]),
  );
}

/** Nível alcançado em cada jogo (para o mapa da aventura). */
export function levelsByGame(): Record<string, number> {
  return Object.fromEntries(Object.entries(readAll()).map(([id, m]) => [id, m.level]));
}
