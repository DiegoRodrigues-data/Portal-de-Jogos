// Fichas dos jogos casuais novos do grupo "toque" (Fase 13). O jogo fica em packages/games/src/<id>/.
import type { GameMeta } from '../game-meta';

export const TOQUE_GAMES: GameMeta[] = [
  {
    id: 'ponte-do-guara',
    name: 'Ponte do Guará',
    pitch: 'Desenhe uma ponte e ajude o Guará a atravessar o buraco!',
    ages: [5, 10],
    skills: { planejamento: 1, espacial: 0.8, coordenacao: 0.4, logica: 0.3 },
    kind: 'casual',
    primary: 'score',
    // 12 fases de 100 + até 100 pela tinta que sobra. Piloto de traço tremido e ponte curta em ~40 %
    // das tentativas aos 4 anos (com o ajuste): mediana de 455 a 907; aos 10 (erra ~12 %): ~1540
    prior: [600, 1500],
    icon: '🌉',
    color: '#c2410c',
  },
  {
    id: 'balao-flutuante',
    name: 'Balão Flutuante',
    pitch: 'Segure para o balão do Guará subir e solte para descer. Passe entre os galhos!',
    ages: [5, 10],
    skills: { coordenacao: 1, atencao: 0.6, planejamento: 0.4 },
    kind: 'casual',
    primary: 'distance',
    // piloto com reação de 0,45 s e mira imprecisa aos 4 anos (com o ajuste de idade): mediana de
    // 575 m; reação de 0,25 s aos 10: mediana de 2400 m
    prior: [500, 2400],
    icon: '🎈',
    color: '#f76707',
  },
  {
    id: 'canal-da-chuva',
    name: 'Canal da Chuva',
    pitch: 'Gire os canos e leve a água da nuvem até a horta!',
    ages: [5, 10],
    skills: { logica: 1, espacial: 0.8, planejamento: 0.5 },
    kind: 'casual',
    primary: 'score',
    // 10 fases de 100 + até 50 de eficiência (giros mínimos ÷ giros usados). Piloto que dá voltas a
    // mais e toca fora do caminho aos 4 anos: mediana ~1100; quase sem giros a mais aos 10: ~1300
    prior: [1100, 1300],
    icon: '🌧️',
    color: '#1c7ed6',
  },
  {
    id: 'pipa-no-vento',
    name: 'Pipa no Vento',
    pitch: 'Puxe a linha contra o vento e segure a pipa do Guará no ar!',
    ages: [5, 10],
    skills: { coordenacao: 1, planejamento: 0.6, atencao: 0.5 },
    kind: 'casual',
    primary: 'score',
    // 1 ponto por segundo no ar + 10 por flor. Piloto que corrige o dedo a cada 0,3–0,7 s com
    // tremor de 30–70 px: ~360–400 aos 10 (antecipando parte do vento); aos 4, mesmo com o ajuste,
    // o piloto é otimista (não se distrai), então o "bom" fica em ~200
    prior: [200, 400],
    icon: '🪁',
    color: '#4cc9f0',
  },
  {
    id: 'torre-de-cupinzeiro',
    name: 'Torre de Cupinzeiro',
    pitch: 'Solte os blocos de barro bem em cima e faça o cupinzeiro mais alto!',
    ages: [5, 10],
    skills: { coordenacao: 1, atencao: 0.6, ritmo: 0.4 },
    kind: 'casual',
    primary: 'score',
    // piloto com erro de toque de ~0,12 s aos 4 anos (com o ajuste de idade): mediana de 10 a 13
    // andares; ~0,05 s aos 10: 16 a 21
    prior: [10, 20],
    icon: '🏗️',
    color: '#b5653a',
  },
];
