// Fichas dos jogos casuais novos do grupo "dama" (Fase 13). O jogo fica em packages/games/src/<id>/.
import type { GameMeta } from '../game-meta';

// Pontos da partida: 10 por peça capturada + resultado × nível do Guará (vitória 100, empate 30).
// O "bom" foi medido com o piloto automático (dama/engine.ts, 30 partidas por par): quem joga
// como o nível 1 contra o Guará 1 faz ~140; quem vence o nível 1 jogando como o 2, ~220; quem
// joga como o 3–4 contra o Guará 3 (padrão aos 10 anos), ~190–320.
export const DAMA_GAMES: GameMeta[] = [
  {
    id: 'dama',
    name: 'Dama',
    pitch: 'Desafie o Guará na dama: capture as peças dele e chegue ao outro lado para virar dama!',
    ages: [7, 10],
    skills: { planejamento: 1, logica: 0.8, espacial: 0.5, atencao: 0.4 },
    kind: 'casual',
    primary: 'score',
    prior: [140, 260],
    icon: '⚫',
    color: '#8c5530',
    together: true,
  },
  {
    id: 'dama-rapida',
    name: 'Dama Rápida',
    pitch: 'Uma dama pequenina e rápida: toque na peça e veja aonde ela pode ir!',
    ages: [5, 7],
    skills: { planejamento: 1, logica: 0.7, espacial: 0.5, atencao: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [110, 220],
    icon: '🔴',
    color: '#d9480f',
    together: true,
  },
];
