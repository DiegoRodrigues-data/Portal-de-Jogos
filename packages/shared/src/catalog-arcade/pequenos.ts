// Fichas dos jogos casuais novos do grupo "pequenos" (Fase 13). O jogo fica em packages/games/src/<id>/.
// Para 4 e 5 anos: toque simples, sem perder (a partida acaba por tempo ou por rodadas),
// sem leitura obrigatória. Os `prior` saem dos pilotos automáticos de cada engine.test.ts
// (bloco "prior"): a média de 4 partidas na tela de computador de uma criança pequena que
// joga bem, com o ajuste dos 4 anos, e de quem joga bem sem ajuste (10 anos).
import type { GameMeta } from '../game-meta';

export const PEQUENOS_GAMES: GameMeta[] = [
  {
    id: 'bolhas-do-riacho',
    name: 'Bolhas do Riacho',
    pitch: 'Estoure as bolhas do riacho e segure o dedo para soltar os bichinhos.',
    ages: [4, 6],
    skills: { coordenacao: 1, atencao: 0.4, agilidade: 0.3 },
    kind: 'casual',
    primary: 'score',
    // pilotos: 1013 (4 anos) e 1830 (10 anos)
    prior: [1000, 1800],
    icon: '🐸',
    color: '#1098ad',
  },
  {
    id: 'vaga-lumes',
    name: 'Vaga-lumes',
    pitch: 'Olhe os vaga-lumes piscarem e toque neles na mesma ordem.',
    ages: [4, 7],
    skills: { memoria: 1, atencao: 0.6, espacial: 0.4 },
    kind: 'casual',
    primary: 'score',
    // pilotos: 350 (4 anos, guarda 4 piscadas) e 683 (10 anos, guarda 7)
    prior: [350, 680],
    icon: '✨',
    color: '#74b816',
  },
  {
    id: 'esconde-no-ipe',
    name: 'Esconde no Ipê',
    pitch: 'Os bichos se escondem nas flores do ipê. Quem foi embora?',
    ages: [4, 7],
    skills: { atencao: 1, memoria: 0.7 },
    kind: 'casual',
    primary: 'score',
    // pilotos: 165 (4 anos, lembra de 3 bichos) e 395 (10 anos, lembra de 6)
    prior: [170, 400],
    icon: '🌼',
    color: '#fab005',
  },
  {
    id: 'pula-pedra',
    name: 'Pula-Pedra',
    pitch: 'Ajude o Guará a pular de pedra em pedra no ritmo da música.',
    ages: [4, 7],
    skills: { ritmo: 1, atencao: 0.4, coordenacao: 0.3 },
    kind: 'casual',
    primary: 'score',
    // pilotos: 515 (4 anos, um pulo a cada duas batidas) e 1719 (10 anos, um por batida)
    prior: [500, 1700],
    icon: '🪨',
    color: '#5c940d',
  },
  {
    id: 'chuva-de-frutas',
    name: 'Chuva de Frutas',
    pitch: 'Arraste a cesta e pegue só a fruta que o Guará pediu.',
    ages: [4, 6],
    skills: { coordenacao: 1, atencao: 0.8 },
    kind: 'casual',
    primary: 'score',
    // pilotos: 145 (4 anos) e 248 (10 anos)
    prior: [150, 250],
    icon: '🍌',
    color: '#e8590c',
  },
];
