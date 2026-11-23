// Ditado do Guará: ouve a palavra (numa frase) e escreve. As regras de ortografia
// aparecem aos poucos, uma família por nível. Depende da voz (needsVoice na ficha).
import { pick } from '../../gen';
import type { LearnGameDef } from '../../types';
import { cap, lower } from './util';

type Rule =
  | 'ss'
  | 's'
  | 'ç'
  | 'c'
  | 'rr'
  | 'r'
  | 'r0'
  | 'g'
  | 'gem'
  | 'j'
  | 'jd'
  | 'x'
  | 'xd'
  | 'xen'
  | 'ch'
  | 'chen'
  | 'eza'
  | 'esa'
  | 'oso'
  | 'isar'
  | 'izar'
  | 'h';

const REGULAR = 'lin-f2-ortografia-regular';
const MEMORIZAR = 'lin-f2-ortografia-memorizar';
const SUFIXOS = 'lin-f2-sufixos';

export const RULES: Record<Rule, { obj: string; hint: string; explain: string }> = {
  ss: {
    obj: REGULAR,
    hint: 'Som de S entre duas vogais: escreva com SS.',
    explain: 'Entre vogais, um S só soa como Z; para o som de S usamos SS.',
  },
  s: {
    obj: REGULAR,
    hint: 'Som de Z entre duas vogais: aqui é um S só.',
    explain: 'Entre duas vogais, um S só tem som de Z.',
  },
  ç: {
    obj: REGULAR,
    hint: 'Som de S antes de A, O ou U: pode ser Ç.',
    explain: 'O Ç faz som de S antes de A, O e U, e nunca começa palavra.',
  },
  c: {
    obj: REGULAR,
    hint: 'Antes de E e I, a letra C tem som de S.',
    explain: 'C antes de E e de I tem som de S: CE, CI.',
  },
  rr: {
    obj: REGULAR,
    hint: 'R forte entre duas vogais: escreva com RR.',
    explain: 'Entre vogais, o R forte se escreve com RR.',
  },
  r: {
    obj: REGULAR,
    hint: 'R fraco entre vogais: um R só.',
    explain: 'Entre vogais, um R só tem som fraco, como em ARARA.',
  },
  r0: {
    obj: REGULAR,
    hint: 'No começo da palavra, o R já é forte.',
    explain: 'No começo da palavra, um R só já tem som forte. Nenhuma palavra começa com RR.',
  },
  g: {
    obj: MEMORIZAR,
    hint: 'Aqui o som de J vem com G (GE, GI).',
    explain: 'GE e GI soam como JE e JI: esta palavra se escreve com G.',
  },
  gem: {
    obj: SUFIXOS,
    hint: 'Substantivo terminado em -GEM: com G.',
    explain: 'Substantivos terminados em -GEM (viagem, garagem, coragem) se escrevem com G.',
  },
  j: {
    obj: MEMORIZAR,
    hint: 'Esta palavra se escreve com J.',
    explain: 'JE e JI soam como GE e GI: esta palavra se escreve com J.',
  },
  jd: {
    obj: MEMORIZAR,
    hint: 'Pense na palavra de origem: ela tem J?',
    explain: 'Palavra que vem de outra com J mantém o J (laranja → laranjeira, loja → lojista).',
  },
  x: {
    obj: MEMORIZAR,
    hint: 'O som de CH aqui é com X.',
    explain: 'X e CH podem ter o mesmo som: esta palavra se escreve com X.',
  },
  xd: {
    obj: MEMORIZAR,
    hint: 'Depois de ditongo (AI, EI, OU), use X.',
    explain: 'Depois de ditongo usamos X: caixa, peixe, ameixa.',
  },
  xen: {
    obj: MEMORIZAR,
    hint: 'Depois de EN no começo da palavra, use X.',
    explain: 'Depois de EN- no começo da palavra usamos X: enxada, enxame.',
  },
  ch: {
    obj: MEMORIZAR,
    hint: 'O som aqui é escrito com CH.',
    explain: 'CH e X podem ter o mesmo som: esta palavra se escreve com CH.',
  },
  chen: {
    obj: MEMORIZAR,
    hint: 'Encher vem de cheio.',
    explain: 'Encher vem de cheio, por isso fica com CH (é a exceção do EN- com X).',
  },
  eza: {
    obj: SUFIXOS,
    hint: 'Vem de um adjetivo (belo → beleza): termina em -EZA.',
    explain: 'Substantivos que vêm de adjetivos terminam em -EZA, com Z: belo → beleza.',
  },
  esa: {
    obj: SUFIXOS,
    hint: 'Diz de onde a pessoa é ou um título: -ESA.',
    explain: 'Origem e títulos femininos terminam em -ESA, com S: portuguesa, princesa.',
  },
  oso: {
    obj: SUFIXOS,
    hint: 'Adjetivo terminado em -OSO.',
    explain: 'Adjetivos terminados em -OSO (gostoso, cheiroso) se escrevem com S.',
  },
  isar: {
    obj: SUFIXOS,
    hint: 'A palavra de origem já tem S? Então é -ISAR.',
    explain: 'Se a palavra de origem tem S (pesquisa, aviso), o verbo termina em -ISAR.',
  },
  izar: {
    obj: SUFIXOS,
    hint: 'A palavra de origem não tem S: é -IZAR.',
    explain: 'Se a palavra de origem não tem S (real, atual), o verbo termina em -IZAR.',
  },
  h: {
    obj: MEMORIZAR,
    hint: 'Atenção ao começo: tem uma letra que não faz som.',
    explain: 'O H do começo da palavra não tem som: é preciso lembrar que ele está lá.',
  },
};

/** [palavra, regra, frase de exemplo, emoji?] */
type Word = [string, Rule, string, string?];

const WORDS: Word[][] = [
  // 1. som de S e de Z: s, ss, ç, c
  [
    ['PÁSSARO', 'ss', 'O pássaro fez um ninho.', '🐦'],
    ['OSSO', 'ss', 'O cachorro enterrou o osso.', '🦴'],
    ['MASSA', 'ss', 'A massa está quentinha.', '🍝'],
    ['PESSOA', 'ss', 'Cada pessoa pegou um livro.'],
    ['TOSSE', 'ss', 'O xarope acalmou a tosse.'],
    ['ASSOBIO', 'ss', 'Ouvi um assobio na rua.'],
    ['PÊSSEGO', 'ss', 'O pêssego está maduro.', '🍑'],
    ['PASSEIO', 'ss', 'Fizemos um passeio no parque.'],
    ['CASA', 's', 'A casa tem janela azul.', '🏠'],
    ['ROSA', 's', 'A rosa tem espinhos.', '🌹'],
    ['MESA', 's', 'Ponha o prato na mesa.'],
    ['BLUSA', 's', 'A blusa ficou apertada.', '👚'],
    ['MÚSICA', 's', 'A música começou.', '🎵'],
    ['PRESENTE', 's', 'Ganhei um presente.', '🎁'],
    ['PALHAÇO', 'ç', 'O palhaço fez todo mundo rir.', '🤡'],
    ['CABEÇA', 'ç', 'Pus o boné na cabeça.'],
    ['ABRAÇO', 'ç', 'Ganhei um abraço apertado.', '🤗'],
    ['PEDAÇO', 'ç', 'Quer um pedaço de bolo?', '🍰'],
    ['POÇO', 'ç', 'Tiraram água do poço.'],
    ['ALMOÇO', 'ç', 'O almoço está pronto.'],
    ['CAROÇO', 'ç', 'O abacate tem um caroço grande.', '🥑'],
    ['CEBOLA', 'c', 'A cebola fez meus olhos arderem.', '🧅'],
    ['CIDADE', 'c', 'A cidade acordou cedo.', '🏙️'],
    ['CENOURA', 'c', 'O coelho comeu a cenoura.', '🥕'],
    ['CINEMA', 'c', 'Fomos ao cinema no sábado.', '🎬'],
    ['BICICLETA', 'c', 'Aprendi a andar de bicicleta.', '🚲'],
  ],
  // 2. r e rr
  [
    ['CARRO', 'rr', 'O carro parou no sinal.', '🚗'],
    ['TERRA', 'rr', 'A Terra gira em volta do Sol.', '🌍'],
    ['FERRO', 'rr', 'O portão é de ferro.'],
    ['GARRAFA', 'rr', 'Encha a garrafa de água.'],
    ['CACHORRO', 'rr', 'O cachorro abanou o rabo.', '🐶'],
    ['BARRIGA', 'rr', 'Comi tanto que a barriga doeu.'],
    ['MORRO', 'rr', 'Subimos o morro a pé.', '⛰️'],
    ['ARROZ', 'rr', 'Arroz com feijão é gostoso.', '🍚'],
    ['TORRE', 'rr', 'A torre é muito alta.', '🗼'],
    ['CORRIDA', 'rr', 'Ganhei a corrida.', '🏃'],
    ['BEZERRO', 'rr', 'O bezerro mama na vaca.'],
    ['CARO', 'r', 'Esse brinquedo é caro.'],
    ['PERA', 'r', 'A pera está doce.', '🍐'],
    ['ARARA', 'r', 'A arara é colorida.', '🦜'],
    ['CORUJA', 'r', 'A coruja enxerga no escuro.', '🦉'],
    ['PIRULITO', 'r', 'Ganhei um pirulito.', '🍭'],
    ['BARATA', 'r', 'A barata fugiu.', '🪳'],
    ['FERIADO', 'r', 'Amanhã é feriado.'],
    ['RATO', 'r0', 'O rato comeu o queijo.', '🐭'],
    ['RODA', 'r0', 'A roda da bicicleta furou.', '🛞'],
    ['RIO', 'r0', 'O rio está cheio.'],
    ['REDE', 'r0', 'O vovô cochilou na rede.'],
  ],
  // 3. g e j
  [
    ['GELO', 'g', 'O gelo derreteu.', '🧊'],
    ['GIRAFA', 'g', 'A girafa comeu as folhas altas.', '🦒'],
    ['GENTE', 'g', 'Tinha muita gente na festa.'],
    ['GEMA', 'g', 'A gema do ovo é amarela.', '🥚'],
    ['TIGELA', 'g', 'Pus a sopa na tigela.', '🥣'],
    ['MÁGICO', 'g', 'O mágico tirou um coelho da cartola.', '🎩'],
    ['RELÓGIO', 'g', 'O relógio parou.', '⏰'],
    ['GELADEIRA', 'g', 'A geladeira está cheia.'],
    ['VIAGEM', 'gem', 'A viagem foi longa.', '🧳'],
    ['GARAGEM', 'gem', 'O carro está na garagem.'],
    ['CORAGEM', 'gem', 'Ela teve coragem de pular.'],
    ['LARANJA', 'j', 'Tomei suco de laranja.', '🍊'],
    ['JEITO', 'j', 'Ele tem jeito para desenhar.'],
    ['JILÓ', 'j', 'O jiló é amargo.'],
    ['CANJICA', 'j', 'Comemos canjica na festa junina.'],
    ['JIBOIA', 'j', 'A jiboia dormia no galho.', '🐍'],
    ['BERINJELA', 'j', 'A berinjela é roxa.', '🍆'],
    ['CEREJA', 'j', 'A cereja é vermelha.', '🍒'],
    ['LARANJEIRA', 'jd', 'A laranjeira deu flores.'],
    ['SUJEIRA', 'jd', 'Varremos a sujeira do chão.'],
    ['LOJISTA', 'jd', 'O lojista abriu a porta.'],
  ],
  // 4. x e ch
  [
    ['XÍCARA', 'x', 'A xícara de chá está quente.', '☕'],
    ['ABACAXI', 'x', 'O abacaxi é azedinho.', '🍍'],
    ['BRUXA', 'x', 'A bruxa voou na vassoura.', '🧙‍♀️'],
    ['LIXO', 'x', 'Jogue o papel no lixo.', '🗑️'],
    ['ROXO', 'x', 'O céu ficou roxo.'],
    ['XAROPE', 'x', 'Tomei xarope para a tosse.'],
    ['CAIXA', 'xd', 'Guardei os brinquedos na caixa.', '📦'],
    ['PEIXE', 'xd', 'O peixe nadou rápido.', '🐟'],
    ['AMEIXA', 'xd', 'A ameixa está doce.'],
    ['FAIXA', 'xd', 'Atravesse na faixa.'],
    ['ENXADA', 'xen', 'O agricultor usou a enxada.'],
    ['ENXAME', 'xen', 'Vimos um enxame de abelhas.', '🐝'],
    ['ENXUGAR', 'xen', 'Vou enxugar a louça.'],
    ['CHUVA', 'ch', 'A chuva molhou o quintal.', '🌧️'],
    ['CHAVE', 'ch', 'Perdi a chave de casa.', '🔑'],
    ['CHAPÉU', 'ch', 'O chapéu protege do sol.', '👒'],
    ['CHINELO', 'ch', 'Meu chinelo é azul.', '🩴'],
    ['BICHO', 'ch', 'Que bicho é esse?', '🐛'],
    ['MOCHILA', 'ch', 'A mochila está pesada.', '🎒'],
    ['SALSICHA', 'ch', 'Comi pão com salsicha.', '🌭'],
    ['CHOCOLATE', 'ch', 'O chocolate derreteu.', '🍫'],
    ['ENCHER', 'chen', 'Vamos encher os balões.', '🎈'],
  ],
  // 5. -am e -ão: gerado à parte (VERBS)
  [],
  // 6. -eza, -esa, -oso, -isar/-izar e h no começo
  [
    ['BELEZA', 'eza', 'Que beleza de jardim!'],
    ['TRISTEZA', 'eza', 'A tristeza passou logo.'],
    ['RIQUEZA', 'eza', 'A floresta é uma riqueza.'],
    ['LIMPEZA', 'eza', 'Fizemos a limpeza da sala.'],
    ['CERTEZA', 'eza', 'Tenho certeza da resposta.'],
    ['GENTILEZA', 'eza', 'Gentileza gera gentileza.'],
    ['PRINCESA', 'esa', 'A princesa salvou o dragão.', '👸'],
    ['PORTUGUESA', 'esa', 'A vovó é portuguesa.'],
    ['FRANCESA', 'esa', 'Comi uma torta francesa.'],
    ['JAPONESA', 'esa', 'Minha amiga é japonesa.'],
    ['CAMPONESA', 'esa', 'A camponesa colheu o milho.'],
    ['GOSTOSO', 'oso', 'O bolo ficou gostoso.'],
    ['CHEIROSO', 'oso', 'O sabonete é cheiroso.'],
    ['CORAJOSO', 'oso', 'O bombeiro é corajoso.'],
    ['CARINHOSO', 'oso', 'Meu gato é carinhoso.'],
    ['FAMOSO', 'oso', 'O cantor é famoso.'],
    ['PESQUISAR', 'isar', 'Vamos pesquisar sobre os planetas.'],
    ['AVISAR', 'isar', 'Preciso avisar a professora.'],
    ['ANALISAR', 'isar', 'Vamos analisar o mapa.'],
    ['ORGANIZAR', 'izar', 'Vou organizar os livros.'],
    ['REALIZAR', 'izar', 'Ela quer realizar um sonho.'],
    ['ATUALIZAR', 'izar', 'Precisamos atualizar o cartaz.'],
    ['HORA', 'h', 'Está na hora do recreio.', '⏰'],
    ['HOJE', 'h', 'Hoje é dia de festa.'],
    ['HOMEM', 'h', 'O homem plantou uma árvore.'],
    ['HISTÓRIA', 'h', 'A professora contou uma história.', '📖'],
    ['HORTA', 'h', 'A horta tem alface e couve.', '🥬'],
    ['HOSPITAL', 'h', 'O hospital fica perto da praça.', '🏥'],
    ['HIPOPÓTAMO', 'h', 'O hipopótamo mergulhou no rio.', '🦛'],
    ['HELICÓPTERO', 'h', 'O helicóptero pousou.', '🚁'],
  ],
];

/** [passado, futuro, complemento] */
const VERBS: [string, string, string][] = [
  ['CANTARAM', 'CANTARÃO', 'no coral'],
  ['BRINCARAM', 'BRINCARÃO', 'no parque'],
  ['COMERAM', 'COMERÃO', 'todo o lanche'],
  ['CORRERAM', 'CORRERÃO', 'na praia'],
  ['PULARAM', 'PULARÃO', 'corda no recreio'],
  ['DORMIRAM', 'DORMIRÃO', 'cedo'],
  ['ESTUDARAM', 'ESTUDARÃO', 'para a prova'],
  ['JOGARAM', 'JOGARÃO', 'futebol na quadra'],
  ['DANÇARAM', 'DANÇARÃO', 'na festa junina'],
  ['NADARAM', 'NADARÃO', 'no rio'],
  ['CHEGARAM', 'CHEGARÃO', 'cedo à escola'],
  ['VIAJARAM', 'VIAJARÃO', 'para o Nordeste'],
  ['PLANTARAM', 'PLANTARÃO', 'uma árvore'],
  ['DESENHARAM', 'DESENHARÃO', 'um mapa'],
];
const SUBJECTS = ['os meninos', 'as meninas', 'meus primos', 'os alunos', 'eles', 'elas'];

export const ditadoDoGuara: LearnGameDef = {
  id: 'ditado-do-guara',
  name: 'Ditado do Guará',
  howTo: 'Ouça a palavra e escreva com as letras do teclado.',
  levels: 6,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level === 5) {
      const [past, fut, comp] = pick(rng, VERBS);
      const future = rng() < 0.5;
      const w = future ? fut : past;
      const subj = pick(rng, SUBJECTS);
      const frase = `${future ? 'Amanhã' : 'Ontem'}, ${subj} ${lower(w)} ${comp}.`;
      return {
        mold: 'type',
        key: `ditado:${w}`,
        objective: 'lin-f2-am-ao',
        prompt: 'Escreva a palavra que você ouviu.',
        say: `${cap(lower(w))}. ${frase} ${cap(lower(w))}.`,
        hint: 'Ontem ou amanhã? Passado termina em -AM; futuro, em -ÃO.',
        explain: future
          ? `Futuro (amanhã): termina em -ÃO, com a força no fim: ${w}.`
          : `Passado (ontem): termina em -AM, com a força antes: ${w}.`,
        answer: w,
        keyboard: 'letters',
      };
    }
    const [w, rule, frase, emoji] = pick(rng, WORDS[level - 1]);
    const r = RULES[rule];
    const spoken = cap(lower(w));
    return {
      mold: 'type',
      key: `ditado:${w}`,
      objective: r.obj,
      prompt: 'Escreva a palavra que você ouviu.',
      say: `${spoken}. ${frase} ${spoken}.`,
      visual: emoji ? { kind: 'big', text: emoji } : undefined,
      hint: r.hint,
      explain: `${r.explain} Fica: ${w}.`,
      answer: w,
      keyboard: 'letters',
    };
  },
};
