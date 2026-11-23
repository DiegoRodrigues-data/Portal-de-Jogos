// Catálogo dos jogos: para que idade, que habilidades treinam (pesos 0..1, a principal
// vale 1) e como medir o desempenho de uma partida. Usado pelo portal (vitrine, filtros,
// recomendações) e pela API (telemetria e painéis). O jogo em si fica em @portal/games
// com o mesmo `id`.
import type { SkillId } from './skills';

/** casual: arcade de habilidade; educativo: treina um conteúdo de leve; aprendizagem: ensina um conteúdo. */
export type GameKind = 'casual' | 'educativo' | 'aprendizagem';

/**
 * Métrica principal de uma partida: `score` (pontos, maior é melhor), `time` (segundos
 * para completar, menor é melhor, só vale quando venceu) ou `distance` (metros).
 */
export type PrimaryMetric = 'score' | 'time' | 'distance';

export type GameMeta = {
  id: string;
  name: string;
  /** Uma frase para a criança (o portal lê em voz alta). */
  pitch: string;
  /** Idade mínima e máxima recomendadas (anos). */
  ages: [number, number];
  skills: Partial<Record<SkillId, number>>;
  kind: GameKind;
  primary: PrimaryMetric;
  /**
   * Valor "bom" esperado da métrica principal aos 4 e aos 10 anos (interpolado entre eles).
   * Só vale até haver dados: com 20 partidas por faixa etária, o portal passa a comparar
   * com a distribuição real (percentis).
   */
  prior: [number, number];
  /** Emoji e cor do cartão. */
  icon: string;
  color: string;
  /** Idioma das palavras (jogos de idiomas). */
  wordLang?: 'pt-BR' | 'en' | 'es';
};

export const GAMES: GameMeta[] = [
  {
    id: 'siga-o-mestre',
    name: 'Siga o Mestre',
    pitch: 'O Guará faz uma sequência de gestos. Repita na mesma ordem!',
    ages: [4, 10],
    skills: { memoria: 1, atencao: 0.7, ritmo: 0.3 },
    kind: 'educativo',
    primary: 'score',
    prior: [100, 450],
    icon: '🎶',
    color: '#ae3ec9',
  },
  {
    id: 'memoria',
    name: 'Memória',
    pitch: 'Vire as cartas e encontre os pares iguais.',
    ages: [4, 10],
    skills: { memoria: 1, atencao: 0.6, espacial: 0.2 },
    kind: 'educativo',
    primary: 'time',
    prior: [420, 150],
    icon: '🃏',
    color: '#7048e8',
  },
  {
    id: 'pega-presente',
    name: 'Pega-Presente',
    pitch: 'O Guará joga presentes. Pegue com a cesta e fuja das bombas!',
    ages: [4, 10],
    skills: { coordenacao: 1, agilidade: 0.7, atencao: 0.4 },
    kind: 'casual',
    primary: 'score',
    prior: [300, 2500],
    icon: '🎁',
    color: '#e64980',
  },
  {
    id: 'limpa-tela',
    name: 'Limpa-Tela',
    pitch: 'Estoure as bolhas da mesma cor em cadeia.',
    ages: [4, 10],
    skills: { atencao: 1, coordenacao: 0.6, planejamento: 0.4 },
    kind: 'casual',
    primary: 'score',
    prior: [4000, 18000],
    icon: '🫧',
    color: '#15aabf',
  },
  {
    id: 'esconde-esconde',
    name: 'Esconde-Esconde',
    pitch: 'O Guará se escondeu! Use a lanterna e siga a pista quente ou fria.',
    ages: [4, 10],
    skills: { espacial: 1, atencao: 0.7, logica: 0.4 },
    kind: 'educativo',
    primary: 'score',
    prior: [250, 1500],
    icon: '🔦',
    color: '#f08c00',
  },
  {
    id: 'labirinto-cronometrado',
    name: 'Labirinto',
    pitch: 'Ache a chave e depois a porta de saída do labirinto.',
    ages: [5, 10],
    skills: { espacial: 1, planejamento: 0.7, logica: 0.4 },
    kind: 'educativo',
    primary: 'time',
    prior: [100, 25],
    icon: '🗝️',
    color: '#2f9e44',
  },
  {
    id: 'duelo-reflexo',
    name: 'Duelo de Reflexo',
    pitch: 'Espere o sinal e toque mais rápido que o Guará. Cuidado com o blefe!',
    ages: [5, 10],
    skills: { agilidade: 1, atencao: 0.8 },
    kind: 'casual',
    primary: 'score',
    prior: [150, 1500],
    icon: '⚡',
    color: '#f59f00',
  },
  {
    id: 'salto-ritmico',
    name: 'Salto Rítmico',
    pitch: 'Pule os blocos e abaixe dos obstáculos no ritmo certo.',
    ages: [5, 10],
    skills: { ritmo: 1, agilidade: 0.8, atencao: 0.3 },
    kind: 'casual',
    primary: 'distance',
    prior: [100, 800],
    icon: '🏃',
    color: '#d6336c',
  },
  {
    id: 'guardia',
    name: 'Guardiã',
    pitch: 'Monstrinhos querem chegar no Guará. Proteja ele com o orbe!',
    ages: [6, 10],
    skills: { coordenacao: 1, agilidade: 0.8, atencao: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [300, 3000],
    icon: '🛡️',
    color: '#0ca678',
  },
  {
    id: 'serpente-orbital',
    name: 'Serpente',
    pitch: 'Guie a cobrinha para comer e crescer sem bater em nada.',
    ages: [6, 10],
    skills: { coordenacao: 0.8, espacial: 1, planejamento: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [60, 500],
    icon: '🐍',
    color: '#37b24d',
  },
  {
    id: 'rebatedor',
    name: 'Rebatedor',
    pitch: 'Rebata a bola e quebre todos os blocos.',
    ages: [6, 10],
    skills: { coordenacao: 1, ritmo: 0.6, agilidade: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [300, 3500],
    icon: '🏓',
    color: '#1c7ed6',
  },
  {
    id: 'pintura-territorio',
    name: 'Pintura de Território',
    pitch: 'Risque e feche áreas para descobrir a figura, sem deixar os bichos tocarem no risco.',
    ages: [6, 10],
    skills: { espacial: 1, planejamento: 0.8, coordenacao: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [500, 5000],
    icon: '🖌️',
    color: '#f76707',
  },
  {
    id: 'desvio-infinito',
    name: 'Desvio Infinito',
    pitch: 'Desvie dos blocos que descem cada vez mais rápido.',
    ages: [6, 10],
    skills: { agilidade: 1, coordenacao: 0.8, atencao: 0.5 },
    kind: 'casual',
    primary: 'distance',
    prior: [200, 1500],
    icon: '🚀',
    color: '#4263eb',
  },
  {
    id: 'forca',
    name: 'Forca dos Balões',
    pitch: 'Descubra a palavra letra por letra antes que os balões estourem.',
    ages: [7, 10],
    skills: { linguagem: 1, logica: 0.4 },
    kind: 'aprendizagem',
    primary: 'score',
    prior: [50, 800],
    icon: '🎈',
    color: '#3b5bdb',
    wordLang: 'pt-BR',
  },
  {
    id: 'forca-ingles',
    name: 'Forca em Inglês',
    pitch: 'Adivinhe palavras em inglês letra por letra.',
    ages: [8, 10],
    skills: { idiomas: 1, linguagem: 0.4 },
    kind: 'aprendizagem',
    primary: 'score',
    prior: [20, 450],
    icon: '🇬🇧',
    color: '#1098ad',
    wordLang: 'en',
  },
  {
    id: 'forca-espanhol',
    name: 'Forca em Espanhol',
    pitch: 'Adivinhe palavras em espanhol letra por letra.',
    ages: [8, 10],
    skills: { idiomas: 1, linguagem: 0.4 },
    kind: 'aprendizagem',
    primary: 'score',
    prior: [20, 450],
    icon: '🇪🇸',
    color: '#0b7285',
    wordLang: 'es',
  },
  {
    id: 'noteco',
    name: 'NotEco',
    pitch: 'Pilote o foguete pelas letras na ordem do alfabeto: A, B, C…',
    ages: [7, 10],
    skills: { coordenacao: 1, linguagem: 0.4, planejamento: 0.5 },
    kind: 'educativo',
    primary: 'time',
    prior: [240, 70],
    icon: '🔤',
    color: '#5c7cfa',
  },
  {
    id: 'blocos-caindo',
    name: 'Blocos Caindo',
    pitch: 'Gire e encaixe as peças para completar linhas.',
    ages: [7, 10],
    skills: { espacial: 1, logica: 0.6, planejamento: 0.6 },
    kind: 'casual',
    primary: 'score',
    prior: [400, 3500],
    icon: '🧱',
    color: '#e03131',
  },
  {
    id: 'coleta-orbital',
    name: 'Coleta Orbital',
    pitch: 'Pilote a nave e pegue os cristais antes que sumam.',
    ages: [7, 10],
    skills: { coordenacao: 1, planejamento: 0.5, agilidade: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [200, 2000],
    icon: '💎',
    color: '#7950f2',
  },
  {
    id: 'fliperama',
    name: 'Fliperama',
    pitch: 'Não deixe a bola cair: acione os flippers na hora certa!',
    ages: [7, 10],
    skills: { ritmo: 1, coordenacao: 0.7, agilidade: 0.5 },
    kind: 'casual',
    primary: 'score',
    prior: [2500, 20000],
    icon: '🕹️',
    color: '#c2255c',
  },
  {
    id: 'campo-minado',
    name: 'Campo Minado',
    pitch: 'Use os números para descobrir onde estão as minas.',
    ages: [8, 10],
    skills: { logica: 1, matematica: 0.5, planejamento: 0.6 },
    kind: 'educativo',
    primary: 'time',
    prior: [420, 100],
    icon: '💣',
    color: '#495057',
  },
  {
    id: 'astro-defensor',
    name: 'Astro Defensor',
    pitch: 'Pilote a nave e desfaça os asteroides com seus tiros.',
    ages: [8, 10],
    skills: { coordenacao: 1, agilidade: 0.8, atencao: 0.4 },
    kind: 'casual',
    primary: 'score',
    prior: [300, 3000],
    icon: '☄️',
    color: '#364fc7',
  },
  {
    id: 'defesa-de-base',
    name: 'Defesa de Base',
    pitch: 'Mire o canhão e pare os mísseis antes que cheguem na base.',
    ages: [8, 10],
    skills: { agilidade: 1, atencao: 0.8, coordenacao: 0.6 },
    kind: 'casual',
    primary: 'score',
    prior: [300, 3000],
    icon: '🏰',
    color: '#5f3dc4',
  },
  {
    id: 'pouso-lunar',
    name: 'Pouso Lunar',
    pitch: 'Pouse a cápsula devagar e reta na plataforma.',
    ages: [8, 10],
    skills: { coordenacao: 1, planejamento: 0.8 },
    kind: 'casual',
    primary: 'time',
    prior: [90, 35],
    icon: '🌙',
    color: '#868e96',
  },
  {
    id: 'lancamento-orbital',
    name: 'Lançamento Orbital',
    pitch: 'Leve o foguete até a órbita sem gastar todo o combustível.',
    ages: [9, 10],
    skills: { planejamento: 1, coordenacao: 0.6, logica: 0.5 },
    kind: 'educativo',
    primary: 'time',
    prior: [120, 68],
    icon: '🛰️',
    color: '#1971c2',
  },
];

export const GAME_BY_ID: Record<string, GameMeta> = Object.fromEntries(GAMES.map((g) => [g.id, g]));

export const AGES = [4, 5, 6, 7, 8, 9, 10] as const;

/** Faixas etárias dos painéis e da comparação com a distribuição real. */
export const AGE_BANDS = [
  { id: '4-5', min: 4, max: 5, label: '4 e 5 anos' },
  { id: '6-7', min: 6, max: 7, label: '6 e 7 anos' },
  { id: '8-10', min: 8, max: 10, label: '8 a 10 anos' },
] as const;

export type AgeBandId = (typeof AGE_BANDS)[number]['id'];

export function ageBand(ageYears: number): AgeBandId {
  return ageYears <= 5 ? '4-5' : ageYears <= 7 ? '6-7' : '8-10';
}

/** Jogos indicados para uma idade (as idades fora de 4..10 usam a mais próxima). */
export function gamesForAge(age: number): GameMeta[] {
  const a = Math.max(4, Math.min(10, age));
  return GAMES.filter((g) => a >= g.ages[0] && a <= g.ages[1]);
}

/** Peso de uma habilidade num jogo (0 quando ele não treina). */
export function skillWeight(game: GameMeta, skill: SkillId): number {
  return game.skills[skill] ?? 0;
}
