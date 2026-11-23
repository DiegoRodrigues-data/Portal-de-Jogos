// Habilidades que o portal mede. Cada jogo treina algumas, com pesos (catalog.ts), e a
// telemetria de cada partida soma no perfil da criança (telemetry.ts).

export const SKILLS = [
  'coordenacao',
  'agilidade',
  'atencao',
  'memoria',
  'logica',
  'espacial',
  'ritmo',
  'planejamento',
  'linguagem',
  'matematica',
  'idiomas',
  'ciencias',
  'sociedade',
  'socioemocional',
  'artes',
] as const;

export type SkillId = (typeof SKILLS)[number];

export type SkillInfo = {
  id: SkillId;
  name: string;
  /** Nome curto para gráficos e chips. */
  short: string;
  icon: string;
  /** Cor do gráfico (contraste ok no claro e no escuro). */
  color: string;
  /** O que a habilidade quer dizer, para gestores e famílias. */
  about: string;
  /** Como ajudar em casa ou na escola quando ela está baixa. */
  tip: string;
};

export const SKILL_INFO: Record<SkillId, SkillInfo> = {
  coordenacao: {
    id: 'coordenacao',
    name: 'Coordenação motora',
    short: 'Coordenação',
    icon: '🎯',
    color: '#e8590c',
    about: 'Controle fino de mão e olho: mirar, guiar, acompanhar algo em movimento.',
    tip: 'Atividades de recorte, desenho, encaixe e jogos de mira com calma, aumentando a velocidade aos poucos.',
  },
  agilidade: {
    id: 'agilidade',
    name: 'Agilidade e reflexos',
    short: 'Agilidade',
    icon: '⚡',
    color: '#f59f00',
    about: 'Reagir rápido e certo ao que aparece na tela.',
    tip: 'Brincadeiras de reação (estátua, “vivo ou morto”) e jogos curtos com pausas.',
  },
  atencao: {
    id: 'atencao',
    name: 'Atenção e foco',
    short: 'Atenção',
    icon: '👀',
    color: '#1c7ed6',
    about: 'Manter o foco, perceber detalhes e não se distrair com o que não importa.',
    tip: 'Jogos de encontrar diferenças, sessões curtas sem distrações e rotina previsível.',
  },
  memoria: {
    id: 'memoria',
    name: 'Memória',
    short: 'Memória',
    icon: '🧠',
    color: '#ae3ec9',
    about: 'Guardar e lembrar sequências, lugares e pares.',
    tip: 'Jogo da memória com cartas, recontar histórias, repetir sequências de palmas.',
  },
  logica: {
    id: 'logica',
    name: 'Raciocínio lógico',
    short: 'Lógica',
    icon: '🧩',
    color: '#2f9e44',
    about: 'Deduzir a partir de pistas, encaixar peças, resolver problemas.',
    tip: 'Quebra-cabeças, jogos de tabuleiro simples e perguntas do tipo “por quê?”.',
  },
  espacial: {
    id: 'espacial',
    name: 'Noção espacial',
    short: 'Espacial',
    icon: '🧭',
    color: '#0ca678',
    about: 'Entender posição, direção, caminhos e formas no espaço.',
    tip: 'Labirintos no papel, montar blocos, brincadeiras de esquerda/direita e mapas do bairro.',
  },
  ritmo: {
    id: 'ritmo',
    name: 'Ritmo e tempo',
    short: 'Ritmo',
    icon: '🎵',
    color: '#d6336c',
    about: 'Agir na hora certa: pular, rebater, sincronizar com o movimento.',
    tip: 'Música com palmas, pular corda, instrumentos de percussão.',
  },
  planejamento: {
    id: 'planejamento',
    name: 'Planejamento e estratégia',
    short: 'Planejamento',
    icon: '♟️',
    color: '#5f3dc4',
    about: 'Pensar antes de agir, prever consequências e escolher a melhor ordem.',
    tip: 'Jogos de tabuleiro, planejar o passo a passo de uma tarefa, xadrez para iniciantes.',
  },
  linguagem: {
    id: 'linguagem',
    name: 'Leitura e escrita',
    short: 'Escrita',
    icon: '✏️',
    color: '#3b5bdb',
    about: 'Letras, ordem do alfabeto, ortografia e vocabulário.',
    tip: 'Ler junto todos os dias, brincar de forca e de soletrar, escrever listas e bilhetes.',
  },
  matematica: {
    id: 'matematica',
    name: 'Matemática',
    short: 'Matemática',
    icon: '🔢',
    color: '#c2255c',
    about: 'Contar, comparar quantidades, somar e subtrair, perceber padrões numéricos.',
    tip: 'Contar objetos do dia a dia, jogos de dados e de cartas com números.',
  },
  idiomas: {
    id: 'idiomas',
    name: 'Idiomas',
    short: 'Idiomas',
    icon: '🌎',
    color: '#1098ad',
    about: 'Vocabulário e escrita em inglês e espanhol.',
    tip: 'Músicas e desenhos no idioma, rotular objetos da casa em inglês/espanhol.',
  },
  ciencias: {
    id: 'ciencias',
    name: 'Ciências e natureza',
    short: 'Ciências',
    icon: '🔬',
    color: '#37b24d',
    about: 'Observar a natureza, o corpo e os materiais; levantar hipóteses e conferir.',
    tip: 'Perguntar "o que você acha que vai acontecer?" antes de experiências simples: plantar feijão, misturar água e óleo.',
  },
  sociedade: {
    id: 'sociedade',
    name: 'Mundo e sociedade',
    short: 'Mundo',
    icon: '🗺️',
    color: '#d9480f',
    about: 'Lugares, mapas, tempo e história; regras de convivência e cidadania.',
    tip: 'Desenhar juntos o caminho de casa até a escola, ver fotos antigas da família, conversar sobre regras da casa.',
  },
  socioemocional: {
    id: 'socioemocional',
    name: 'Emoções e convivência',
    short: 'Emoções',
    icon: '💛',
    color: '#e64980',
    about: 'Reconhecer e nomear o que sente, acalmar-se, entender o outro e resolver conflitos.',
    tip: 'Nomear as emoções no dia a dia ("você ficou frustrado") e combinar juntos um jeito de se acalmar.',
  },
  artes: {
    id: 'artes',
    name: 'Artes e música',
    short: 'Artes',
    icon: '🎨',
    color: '#9c36b5',
    about: 'Cores, formas, padrões, ritmo e melodia; criar e apreciar.',
    tip: 'Desenhar, cantar e batucar juntos; visitar e conversar sobre obras de arte e músicas.',
  },
};
