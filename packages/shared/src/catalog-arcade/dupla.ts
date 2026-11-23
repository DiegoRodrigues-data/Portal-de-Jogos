// Fichas dos jogos casuais novos do grupo "dupla" (Fase 13). O jogo fica em packages/games/src/<id>/.
// Jogos para dois no mesmo aparelho, cada um com um modo de 1 jogador (contra o Guará ou
// sozinho) que vale para a nota; o modo a dois manda `mode: 'dois-jogadores'`.
// A cooperação do modo a dois não vira habilidade: só o modo de 1 jogador conta na nota.
// Os `prior` saíram dos pilotos automáticos de cada engine.test.ts (mediana de 21 partidas):
// uma criança de 4 anos (com o ajuste da idade) e uma de 10.
import type { GameMeta } from '../game-meta';

export const DUPLA_GAMES: GameMeta[] = [
  {
    id: 'cabo-de-guerra',
    name: 'Cabo de Guerra',
    pitch: 'Toque bem rápido para puxar a corda! Sozinho contra o Guará ou a dois.',
    ages: [5, 10],
    skills: { agilidade: 1, coordenacao: 0.4 },
    kind: 'casual',
    primary: 'score',
    // ~3 toques/s aos 4 anos → 600; ~6,5 toques/s aos 10 → 1500
    prior: [600, 1500],
    icon: '🪢',
    color: '#e8590c',
    together: true,
  },
  {
    id: 'pingue-pongue-do-guara',
    name: 'Pingue-Pongue do Guará',
    pitch: 'Rebata a lobeira com a raquete e não deixe ela passar! Contra o Guará ou a dois.',
    ages: [5, 10],
    skills: { coordenacao: 1, agilidade: 0.6, atencao: 0.4 },
    kind: 'casual',
    primary: 'score',
    // erro de mira de 0,25 da mesa aos 4 anos → ~270; erro de 0,1 aos 10 → ~980
    prior: [300, 1000],
    icon: '🏓',
    color: '#2f9e44',
    together: true,
  },
  {
    id: 'constroem-juntos',
    name: 'Constroem Juntos',
    pitch: 'Arraste e gire as peças para erguer a casa do joão-de-barro. Sozinho ou a dois!',
    ages: [5, 10],
    skills: { espacial: 1, coordenacao: 0.5, planejamento: 0.4 },
    kind: 'casual',
    primary: 'time',
    // segundos montando as 5 casas: ~200 aos 4 anos (pensa 4 s, erra 35 %), ~55 aos 10
    prior: [200, 55],
    icon: '🧱',
    color: '#b5651d',
    together: true,
  },
];
