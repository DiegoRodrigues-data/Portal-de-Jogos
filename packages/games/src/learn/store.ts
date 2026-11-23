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
      const stamped = { ...memory, updatedAt: Date.now() };
      try {
        const all = readAll();
        all[gameId] = stamped;
        localStorage.setItem(storageKey(), JSON.stringify(all));
      } catch {
        // armazenamento cheio ou bloqueado: segue sem guardar
      }
      for (const fn of listeners) fn(player.key, gameId, stamped);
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

type SaveListener = (playerKey: string, gameId: string, memory: GameMemory) => void;
const listeners = new Set<SaveListener>();

/** Avisa a cada gravação (o portal manda para a API quando a criança está identificada). */
export function onLearnSave(fn: SaveListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Junta o que veio da API com o do aparelho: em cada jogo vale a versão mais nova. */
export function mergeLearnMemory(
  playerKey: string,
  remote: Record<string, { data: GameMemory; updatedAt: number }>,
) {
  const key = `guara:aprender:${playerKey}`;
  try {
    const all = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, GameMemory>;
    for (const [gameId, r] of Object.entries(remote)) {
      if ((all[gameId]?.updatedAt ?? 0) < r.updatedAt) all[gameId] = { ...r.data, updatedAt: r.updatedAt };
    }
    localStorage.setItem(key, JSON.stringify(all));
  } catch {
    // sem armazenamento: segue com o que tem
  }
}

/** Letra maior (acessibilidade): escolha guardada no aparelho; vale nos jogos de conteúdo e no portal. */
export const BIG_TEXT_KEY = 'guara:letra-grande';
export function textScale(): number {
  try {
    return localStorage.getItem(BIG_TEXT_KEY) === '1' ? 1.2 : 1;
  } catch {
    return 1;
  }
}
