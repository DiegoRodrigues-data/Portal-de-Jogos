// Fichas dos jogos casuais novos do grupo "agilidade" (Fase 13). O jogo fica em packages/games/src/<id>/.
import type { GameMeta } from '../game-meta';

// Os `prior` saíram de jogadores automáticos com o jeito de uma criança (erram o tempo,
// às vezes não veem, às vezes se adiantam), rodados com o ajuste de idade dos 4 anos e sem
// ajuste (10 anos): a mediana de várias sementes, arredondada (ver os engine.test.ts).
export const AGILIDADE_GAMES: GameMeta[] = [
  {
    id: 'corrida-da-seriema',
    name: 'Corrida da Seriema',
    pitch: 'Ajude a seriema a correr pelo cerrado: pule os buracos e abaixe dos galhos!',
    ages: [5, 10],
    skills: { agilidade: 1, ritmo: 0.6, atencao: 0.4 },
    kind: 'casual',
    primary: 'distance',
    prior: [250, 1100],
    icon: '🐦',
    color: '#e67700',
  },
  {
    id: 'batucada',
    name: 'Batucada',
    pitch: 'Toque o tambor certo quando a nota chegar e faça a roda dançar!',
    ages: [6, 10],
    skills: { ritmo: 1, artes: 0.5, atencao: 0.4, coordenacao: 0.3 },
    kind: 'casual',
    primary: 'score',
    prior: [6000, 15000],
    icon: '🥁',
    color: '#c2255c',
  },
  {
    id: 'sinal-verde',
    name: 'Sinal Verde',
    pitch: 'Toque só quando a cor e a forma forem as da placa. Se for outra, espere!',
    ages: [6, 10],
    skills: { atencao: 1, socioemocional: 0.5, agilidade: 0.4 },
    kind: 'casual',
    primary: 'score',
    prior: [1800, 2500],
    icon: '🚦',
    color: '#2f9e44',
  },
];
