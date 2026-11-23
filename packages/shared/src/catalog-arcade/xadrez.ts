// Fichas dos jogos casuais novos do grupo "xadrez" (Fase 13). O jogo fica em packages/games/src/<id>/.
// Pontos: material capturado × 10 + bônus da vitória (maior contra adversário mais forte).
// `prior` medido com os pilotos automáticos dos testes (engine.test.ts de cada jogo).
import type { GameMeta } from '../game-meta';

export const XADREZ_GAMES: GameMeta[] = [
  {
    id: 'xadrez',
    name: 'Xadrez do Guará',
    pitch: 'Jogue xadrez contra o Guará e dê xeque-mate no rei dele!',
    ages: [6, 10],
    skills: { planejamento: 1, logica: 0.8, espacial: 0.5, atencao: 0.4 },
    kind: 'casual',
    primary: 'score',
    // ao acaso contra o Filhote: 0–135 (mediana ~50); motor a 1200 contra o Sabido: 440–640
    prior: [60, 400],
    icon: '♟️',
    color: '#5c7cfa',
    together: true,
  },
  {
    id: 'xadrez-dos-peoes',
    name: 'Xadrez dos Peões',
    pitch: 'Só peões! Leve um peão até o outro lado do tabuleiro para vencer.',
    ages: [5, 7],
    skills: { planejamento: 1, logica: 0.7, espacial: 0.5 },
    kind: 'casual',
    primary: 'score',
    // ao acaso contra o Sonolento: 10–130 (mediana ~40); guloso contra o Comilão: 20–210, vitória ~170
    prior: [40, 170],
    icon: '🏁',
    color: '#12b886',
    together: true,
  },
];
