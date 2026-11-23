// Ciências (8–10 anos), parte B: Laboratório de Misturas, Circuito Aceso, Flutua ou Afunda?
// e Biomas do Brasil.
import { choices, pick, sample, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option } from '../../types';
import { type Fact, fresh, quiz } from './quiz';

type Thing = { t: string; e?: string };
const thingOpt = (x: Thing): Option => ({ text: x.t, emoji: x.e });

/** Item de separar: `per` coisas de cada lista, uma caixa por lista. */
function sortItem(
  rng: () => number,
  lists: Thing[][],
  per: number,
  o: { key: string; objective: string; prompt: string; hint: string; bins: Option[] },
): Item {
  const picked = lists.map((l) => sample(rng, l, per));
  const things = shuffle(
    rng,
    picked.flatMap((l, bin) => l.map((x) => ({ ...thingOpt(x), bin }))),
  );
  const ids = picked.map((l, b) =>
    l
      .map((x) => lists[b].indexOf(x))
      .sort((a, c) => a - c)
      .join('.'),
  );
  return {
    mold: 'sort',
    key: `${o.key}:${ids.join('|')}`,
    objective: o.objective,
    prompt: o.prompt,
    hint: o.hint,
    bins: o.bins,
    things,
  };
}

// ------------------------------------------------------------------ Laboratório de Misturas

const SOLIDOS: Thing[] = [
  { t: 'Pedra', e: '🪨' },
  { t: 'Gelo', e: '🧊' },
  { t: 'Moeda', e: '🪙' },
  { t: 'Cadeira', e: '🪑' },
  { t: 'Lápis', e: '✏️' },
  { t: 'Livro', e: '📕' },
  { t: 'Chave', e: '🔑' },
  { t: 'Manteiga gelada', e: '🧈' },
];
const LIQUIDOS: Thing[] = [
  { t: 'Leite', e: '🥛' },
  { t: 'Suco', e: '🧃' },
  { t: 'Água da torneira', e: '🚰' },
  { t: 'Mel', e: '🍯' },
  { t: 'Chá', e: '🍵' },
  { t: 'Óleo de cozinha', e: '🫗' },
  { t: 'Xampu', e: '🧴' },
];
const GASES: Thing[] = [
  { t: 'Ar do balão', e: '🎈' },
  { t: 'Vapor da chaleira', e: '♨️' },
  { t: 'Bolhas do refrigerante', e: '🫧' },
  { t: 'Ar que respiramos', e: '🌬️' },
  { t: 'Ar do pneu', e: '🛞' },
  { t: 'Gás do fogão', e: '🔥' },
];
const DISSOLVE: Thing[] = [
  { t: 'Sal', e: '🧂' },
  { t: 'Açúcar', e: '🍬' },
  { t: 'Suco em pó', e: '🧃' },
  { t: 'Café solúvel', e: '☕' },
  { t: 'Achocolatado em pó', e: '🍫' },
];
const NAO_DISSOLVE: Thing[] = [
  { t: 'Areia', e: '⏳' },
  { t: 'Óleo', e: '🫗' },
  { t: 'Pedrinhas', e: '🪨' },
  { t: 'Feijão', e: '🫘' },
  { t: 'Clipes', e: '📎' },
  { t: 'Serragem', e: '🪵' },
  { t: 'Arroz cru', e: '🍚' },
];
const REVERSIVEL: Thing[] = [
  { t: 'Gelo derretendo', e: '🧊' },
  { t: 'Água virando gelo', e: '❄️' },
  { t: 'Chocolate derretido', e: '🍫' },
  { t: 'Cera de vela derretida', e: '🕯️' },
  { t: 'Manteiga derretida', e: '🧈' },
  { t: 'Água fervendo virando vapor', e: '♨️' },
  { t: 'Sal dissolvido na água', e: '🧂' },
];
const IRREVERSIVEL: Thing[] = [
  { t: 'Bolo assado', e: '🎂' },
  { t: 'Ovo frito', e: '🍳' },
  { t: 'Papel queimado', e: '🔥' },
  { t: 'Pão torrado', e: '🍞' },
  { t: 'Prego enferrujado', e: '🔩' },
  { t: 'Fruta apodrecendo', e: '🍌' },
  { t: 'Pipoca estourada', e: '🍿' },
];

const M = {
  catar: 'Catar com a mão',
  peneirar: 'Peneirar',
  filtrar: 'Filtrar (coar)',
  evaporar: 'Deixar a água evaporar',
  ima: 'Passar um ímã',
  decantar: 'Deixar assentar e separar as camadas',
};
const SEP = 'f2-mundo-separacao';
const SEPARAR: Fact[] = [
  {
    k: 'feijao',
    q: 'Feijão misturado com pedrinhas. Como separar?',
    a: M.catar,
    w: [
      [M.filtrar, SEP],
      [M.evaporar, SEP],
      [M.ima, SEP],
    ],
    hint: 'Os grãos são grandes e dá para ver cada pedrinha.',
    ex: 'Pedaços grandes e fáceis de ver dá para catar com a mão.',
    v: { kind: 'big', text: '🫘🪨' },
  },
  {
    k: 'areia',
    q: 'Areia misturada na água. Como separar?',
    a: M.filtrar,
    w: [
      [M.ima, SEP],
      [M.catar, SEP],
    ],
    hint: 'O papel de filtro deixa a água passar e segura os grãos.',
    ex: 'O filtro segura a areia e deixa a água passar.',
    v: { kind: 'big', text: '⏳💧' },
  },
  {
    k: 'sal',
    q: 'Sal dissolvido na água. Como pegar o sal de volta?',
    a: M.evaporar,
    w: [
      [M.filtrar, SEP],
      [M.peneirar, SEP],
      [M.ima, SEP],
    ],
    hint: 'O sal dissolvido passa por qualquer filtro.',
    ex: 'A água evapora e o sal fica no fundo: é assim que se faz sal nas salinas.',
    v: { kind: 'big', text: '🧂💧' },
  },
  {
    k: 'limalha',
    q: 'Pó de ferro misturado na areia. Como separar?',
    a: M.ima,
    w: [
      [M.filtrar, SEP],
      [M.evaporar, SEP],
    ],
    hint: 'Qual dos dois é atraído por um ímã?',
    ex: 'O ímã puxa o ferro e deixa a areia.',
    v: { kind: 'big', text: '🧲⏳' },
  },
  {
    k: 'arroz-farinha',
    q: 'Arroz misturado com farinha. Como separar?',
    a: M.peneirar,
    w: [
      [M.ima, SEP],
      [M.evaporar, SEP],
    ],
    hint: 'A farinha é fininha; o arroz, graúdo.',
    ex: 'A peneira deixa passar a farinha fininha e segura os grãos de arroz.',
    v: { kind: 'big', text: '🍚🌾' },
  },
  {
    k: 'oleo',
    q: 'Óleo e água misturados num copo. Como separar?',
    a: M.decantar,
    w: [
      [M.peneirar, SEP],
      [M.ima, SEP],
    ],
    hint: 'Espere um pouco: o óleo fica em cima.',
    ex: 'O óleo é menos denso e fica por cima; dá para separar as camadas.',
    v: { kind: 'big', text: '🫗💧' },
  },
  {
    k: 'cafe',
    q: 'Pó de café na água quente. Como tirar o pó?',
    a: M.filtrar,
    w: [
      [M.ima, SEP],
      [M.catar, SEP],
    ],
    hint: 'É o que se faz todo dia na cozinha com o coador.',
    ex: 'O coador (um filtro) segura o pó e deixa passar o café.',
    v: { kind: 'big', text: '☕' },
  },
  {
    k: 'clipes',
    q: 'Clipes de metal caíram no arroz cru. Qual o jeito mais rápido?',
    a: M.ima,
    w: [
      [M.filtrar, SEP],
      [M.evaporar, SEP],
    ],
    hint: 'Clipe de ferro gruda em quê?',
    ex: 'O ímã puxa os clipes de ferro de uma vez.',
    v: { kind: 'big', text: '📎🍚' },
  },
  {
    k: 'barro',
    q: 'Água com terra. Qual o melhor jeito de deixar a água mais limpa?',
    a: 'Deixar a terra assentar e depois filtrar',
    w: [
      [M.ima, SEP],
      [M.peneirar, SEP],
    ],
    hint: 'A terra pesada desce para o fundo com o tempo.',
    ex: 'Primeiro a terra assenta (decantação), depois o filtro tira o resto.',
    v: { kind: 'big', text: '🟫💧' },
  },
  {
    k: 'brinquedo',
    q: 'Bloquinhos de brinquedo perdidos na areia do parquinho. Como separar?',
    a: M.peneirar,
    w: [
      [M.evaporar, SEP],
      [M.ima, SEP],
    ],
    hint: 'A areia passa pelos furinhos; os bloquinhos, não.',
    ex: 'A peneira deixa a areia passar e segura os bloquinhos.',
    v: { kind: 'big', text: '🧱⏳' },
  },
];

const MISTURA_PORQUE: Fact[] = [
  {
    k: 'sal-some',
    q: 'Você mexe sal na água e não vê mais o sal. O que aconteceu?',
    a: 'Dissolveu: está lá, a água ficou salgada',
    w: [['Sumiu de vez', 'f2-mundo-dissolver-sumir'], 'Virou gás e saiu do copo'],
    hint: 'Prove a água: ainda tem gosto de sal?',
    ex: 'O sal se dividiu em pedacinhos tão pequenos que não dá para ver, mas continua na água.',
    o: 'cie-f2-misturas',
  },
  {
    k: 'quente',
    q: 'Onde o açúcar dissolve mais rápido?',
    a: 'No chá quente',
    w: ['No suco gelado', 'No copo com gelo'],
    hint: 'O calor ajuda a misturar.',
    ex: 'Na água quente o açúcar dissolve mais depressa.',
    o: 'cie-f2-misturas',
  },
  {
    k: 'oleo-cima',
    q: 'Por que o óleo fica por cima da água?',
    a: 'Ele é mais leve que a mesma quantidade de água',
    w: [['Porque ele se dissolve na água', 'f2-mundo-dissolver-sumir'], 'Porque é mais quente'],
    hint: 'Compare um copo de óleo e um copo de água na balança.',
    ex: 'O óleo é menos denso que a água, por isso boia e não se mistura.',
    o: 'cie-f2-misturas',
  },
  {
    k: 'ar',
    q: 'O ar que respiramos é...',
    a: 'Uma mistura de gases',
    w: ['Só oxigênio', 'Só vapor de água'],
    hint: 'Tem oxigênio, mas não só ele.',
    ex: 'O ar é uma mistura: muito nitrogênio, oxigênio e um pouco de outros gases.',
    o: 'cie-f2-misturas',
  },
  {
    k: 'gelo-volta',
    q: 'O gelo derreteu. Dá para ele virar gelo de novo?',
    a: 'Sim, é só congelar outra vez',
    w: ['Não, nunca mais', 'Só se juntar sal'],
    hint: 'É a mesma água, só mudou de estado.',
    ex: 'Mudanças de estado da água podem ser desfeitas: derrete e congela de novo.',
    o: 'cie-f2-estados-materia',
  },
  {
    k: 'bolo',
    q: 'O bolo assado pode voltar a ser massa crua?',
    a: 'Não: essa transformação não se desfaz',
    w: ['Sim, é só esfriar', 'Sim, é só molhar'],
    hint: 'O forno criou coisas novas na massa.',
    ex: 'Assar transforma os ingredientes em coisas novas: não dá para desfazer.',
    o: 'cie-f2-estados-materia',
  },
  {
    k: 'liquido-forma',
    q: 'O que acontece com a forma de um líquido quando ele muda de pote?',
    a: 'Toma a forma do novo pote',
    w: ['Continua com a forma antiga', 'Vira sólido'],
    hint: 'Pense no suco passando da jarra para o copo.',
    ex: 'Líquidos não têm forma própria: tomam a forma de onde estão.',
    o: 'cie-f2-estados-materia',
  },
  {
    k: 'perfume',
    q: 'Abriram um perfume num canto da sala e logo todos sentiram. Por quê?',
    a: 'O gás do perfume se espalha pelo espaço',
    w: ['O perfume virou sólido', 'O vidro do perfume é mágico'],
    hint: 'Gases ocupam todo o lugar onde estão.',
    ex: 'Parte do perfume vira gás, e gases se espalham por todo o ambiente.',
    o: 'cie-f2-estados-materia',
  },
  {
    k: 'solido',
    q: 'O que um sólido tem que um líquido não tem?',
    a: 'Forma própria',
    w: ['Peso', 'Cor'],
    hint: 'A pedra continua pedra em qualquer pote.',
    ex: 'Sólidos têm forma própria; líquidos tomam a forma do recipiente.',
    o: 'cie-f2-estados-materia',
  },
  {
    k: 'ferrugem',
    q: 'Um prego enferrujou. Essa mudança...',
    a: 'Não se desfaz sozinha',
    w: ['Some quando seca', 'Some quando esfria'],
    hint: 'A ferrugem é um material novo que se formou.',
    ex: 'A ferrugem é uma transformação química: o ferro virou outro material.',
    o: 'cie-f2-estados-materia',
  },
];

export const laboratorioDeMisturas: LearnGameDef = {
  id: 'laboratorio-de-misturas',
  name: 'Laboratório de Misturas',
  howTo: 'Separe sólidos, líquidos e gases, descubra o que se mistura e como separar.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx) {
    if (level === 1)
      return sortItem(rng, [SOLIDOS, LIQUIDOS, GASES], 2, {
        key: 'mist:estado',
        objective: 'cie-f2-estados-materia',
        prompt: 'Sólido, líquido ou gasoso?',
        hint: 'Sólido tem forma própria; líquido escorre; gás se espalha e quase não se vê.',
        bins: [
          { text: 'Sólido', emoji: '🧱' },
          { text: 'Líquido', emoji: '💧' },
          { text: 'Gasoso', emoji: '💨' },
        ],
      });
    if (level === 2)
      return sortItem(rng, [DISSOLVE, NAO_DISSOLVE], 3, {
        key: 'mist:dissolve',
        objective: 'cie-f2-misturas',
        prompt: 'Na água: dissolve ou não dissolve?',
        hint: 'Se mexer bem e não der mais para ver, dissolveu.',
        bins: [
          { text: 'Dissolve', emoji: '🥄' },
          { text: 'Não dissolve', emoji: '👀' },
        ],
      });
    if (level === 3) return quiz(rng, ctx, SEPARAR, { objective: 'cie-f2-misturas', prefix: 'mist:sep' });
    if (level === 4)
      return sortItem(rng, [REVERSIVEL, IRREVERSIVEL], 3, {
        key: 'mist:volta',
        objective: 'cie-f2-estados-materia',
        prompt: 'Dá para desfazer a mudança?',
        hint: 'Derreter e congelar dá para desfazer; assar e queimar, não.',
        bins: [
          { text: 'Dá para desfazer', emoji: '↩️' },
          { text: 'Não dá', emoji: '🚫' },
        ],
      });
    return quiz(rng, ctx, MISTURA_PORQUE, { objective: 'cie-f2-misturas', prefix: 'mist:pq' });
  },
};

// ------------------------------------------------------------------ Circuito Aceso

const CONDUTORES: Thing[] = [
  { t: 'Moeda', e: '🪙' },
  { t: 'Chave', e: '🔑' },
  { t: 'Clipe de metal', e: '📎' },
  { t: 'Parafuso', e: '🔩' },
  { t: 'Colher de metal', e: '🥄' },
  { t: 'Anel de metal', e: '💍' },
  { t: 'Papel-alumínio' },
];
const ISOLANTES: Thing[] = [
  { t: 'Régua de plástico', e: '📏' },
  { t: 'Palito de madeira', e: '🪵' },
  { t: 'Folha de papel', e: '📄' },
  { t: 'Meia de lã', e: '🧦' },
  { t: 'Balão de borracha', e: '🎈' },
  { t: 'Pena', e: '🪶' },
  { t: 'Copo de vidro', e: '🥃' },
  { t: 'Borracha escolar' },
];
const CI = 'f2-mundo-condutor-isolante';
const CA = 'f2-mundo-circuito-aberto';
const ACENDE = '💡 Acende';
const NAO = '⚫ Não acende';

const CIRCUITOS: Fact[] = [
  {
    k: 'fio-solto',
    q: 'Um dos fios se soltou da pilha. A lâmpada...',
    a: NAO,
    w: [[ACENDE, CA]],
    hint: 'A eletricidade precisa de um caminho sem interrupção.',
    ex: 'Com o fio solto o circuito fica aberto e a eletricidade não circula.',
    v: { kind: 'big', text: '🔋 〰️ ✂️ 💡' },
  },
  {
    k: 'interruptor-off',
    q: 'O interruptor do circuito está desligado. A lâmpada...',
    a: NAO,
    w: [[ACENDE, CA]],
    hint: 'Desligar o interruptor abre o caminho.',
    ex: 'O interruptor desligado abre o circuito: não passa eletricidade.',
    v: { kind: 'big', text: '🔋 〰️ 🔘 💡' },
  },
  {
    k: 'tudo-certo',
    q: 'Pilha boa, fios presos nos dois lados e interruptor ligado. A lâmpada...',
    a: ACENDE,
    w: [[NAO, CA]],
    hint: 'O caminho está completo?',
    ex: 'Circuito fechado e pilha boa: a eletricidade circula e a lâmpada acende.',
    v: { kind: 'big', text: '🔋 〰️ 💡 〰️ 🔋' },
  },
  {
    k: 'capa',
    q: 'As pontas do fio ainda têm a capa de plástico e encostam na pilha. A lâmpada...',
    a: NAO,
    w: [[ACENDE, CI]],
    hint: 'O plástico deixa a eletricidade passar?',
    ex: 'O plástico é isolante: é preciso descascar a ponta para o metal encostar na pilha.',
  },
  {
    k: 'pilha-gasta',
    q: 'Tudo ligado certinho, mas a pilha está gasta. A lâmpada...',
    a: NAO,
    w: [[ACENDE, CA]],
    hint: 'Quem dá a energia para o circuito?',
    ex: 'A pilha é a fonte de energia: gasta, ela não empurra a corrente.',
    v: { kind: 'big', text: '🪫 〰️ 💡' },
  },
  {
    k: 'mesmo-polo',
    q: 'Os dois fios estão presos no mesmo lado (+) da pilha. A lâmpada...',
    a: NAO,
    w: [[ACENDE, CA]],
    hint: 'A corrente sai por um lado da pilha e volta pelo outro.',
    ex: 'A eletricidade precisa sair de um polo e voltar pelo outro; no mesmo polo não há caminho.',
    v: { kind: 'big', text: '➕ 🔋 〰️ 💡' },
  },
  {
    k: 'clipe-ponte',
    q: 'O fio foi cortado, mas alguém ligou as pontas com um clipe de metal. A lâmpada...',
    a: ACENDE,
    w: [[NAO, CI]],
    hint: 'O metal do clipe conduz eletricidade?',
    ex: 'O clipe é de metal, um condutor: ele fecha o circuito de novo.',
    v: { kind: 'big', text: '🔋 〰️ 📎 〰️ 💡' },
  },
  {
    k: 'borracha-ponte',
    q: 'O fio foi cortado e as pontas foram ligadas com uma borracha escolar. A lâmpada...',
    a: NAO,
    w: [[ACENDE, CI]],
    hint: 'A borracha deixa a eletricidade passar?',
    ex: 'A borracha é isolante: o caminho continua aberto.',
  },
];

const ELETRICIDADE: Fact[] = [
  {
    k: 'capa-fio',
    q: 'Por que os fios da casa têm capa de plástico?',
    a: 'O plástico é isolante e protege quem encosta',
    w: [['O plástico conduz melhor a eletricidade', CI], 'Só para ficarem coloridos'],
    hint: 'Por dentro tem cobre; por fora, plástico. Por quê?',
    ex: 'O cobre de dentro conduz; o plástico de fora isola e evita choques.',
  },
  {
    k: 'tomada',
    q: 'Por que nunca se põe o dedo ou objetos na tomada?',
    a: 'A eletricidade da tomada é forte e passa pelo corpo',
    w: ['Porque a tomada esquenta o dedo', 'Porque estraga a tomada'],
    hint: 'O corpo humano conduz eletricidade.',
    ex: 'A tomada tem uma eletricidade muito mais forte que a pilha: o choque pode ser grave.',
  },
  {
    k: 'pipa',
    q: 'Por que não se solta pipa perto da rede elétrica?',
    a: 'A linha pode encostar nos fios e dar choque grave',
    w: ['Porque a pipa fica lenta', 'Porque assusta os passarinhos'],
    hint: 'Linha molhada ou com cerol pode conduzir.',
    ex: 'Solte pipa em lugar aberto, longe dos fios: encostar na rede é muito perigoso.',
  },
  {
    k: 'molhado',
    q: 'Por que não mexer em aparelhos ligados com a mão molhada?',
    a: 'A água ajuda a eletricidade a passar pelo corpo',
    w: ['A água apaga a eletricidade', 'Não tem problema nenhum'],
    hint: 'A água da torneira e o suor têm sais.',
    ex: 'Água com sais conduz eletricidade e aumenta o risco de choque.',
  },
  {
    k: 'consertar',
    q: 'O circuito está aberto. Com o que dá para fechar o caminho?',
    a: 'Um clipe de metal',
    w: [
      ['Um palito de madeira', CI],
      ['Uma tira de papel', CI],
      ['Um elástico', CI],
    ],
    hint: 'Precisa ser um condutor.',
    ex: 'Metais são condutores: o clipe fecha o circuito.',
  },
  {
    k: 'corpo',
    q: 'O corpo humano deixa a eletricidade passar?',
    a: 'Sim, por isso o choque é perigoso',
    w: [['Não, o corpo é isolante', CI], 'Só os cabelos'],
    hint: 'Por que existem cuidados com tomadas?',
    ex: 'O corpo conduz eletricidade; o choque pode machucar o coração e os músculos.',
  },
  {
    k: 'polos',
    q: 'Como se chamam os dois lados (polos) de uma pilha?',
    a: 'Positivo (+) e negativo (−)',
    w: ['Norte e sul', 'Quente e frio'],
    hint: 'Olhe os sinais desenhados na pilha.',
    ex: 'A pilha tem polo positivo (+) e negativo (−); a corrente vai de um ao outro pelo circuito.',
  },
  {
    k: 'pilha',
    q: 'O que a pilha faz no circuito?',
    a: 'Dá a energia que faz a corrente andar',
    w: ['Acende sozinha', 'Guarda a luz da lâmpada'],
    hint: 'Sem ela, nada funciona.',
    ex: 'A pilha é a fonte de energia do circuito.',
  },
  {
    k: 'interruptor',
    q: 'Para que serve o interruptor?',
    a: 'Abre e fecha o caminho da eletricidade',
    w: ['Faz a pilha durar para sempre', 'Muda a cor da luz'],
    hint: 'É o botão de liga e desliga.',
    ex: 'Ligado, fecha o circuito; desligado, abre o circuito.',
  },
];

const RIGHT_ACENDE = (x: Thing) => `${x.t} é de metal: conduz e fecha o circuito.`;

export const circuitoAceso: LearnGameDef = {
  id: 'circuito-aceso',
  name: 'Circuito Aceso',
  howTo: 'Descubra quais materiais deixam a eletricidade passar e quando a lâmpada acende.',
  levels: 4,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx) {
    if (level === 1)
      return sortItem(rng, [CONDUTORES, ISOLANTES], 3, {
        key: 'circ:mat',
        objective: 'cie-f2-condutores',
        prompt: 'Deixa a eletricidade passar ou não?',
        hint: 'Metais conduzem; plástico, madeira, papel, borracha e vidro não.',
        bins: [
          { text: 'Condutor', emoji: '⚡' },
          { text: 'Isolante', emoji: '🛑' },
        ],
      });
    if (level === 2) {
      const cond = rng() < 0.5;
      const pool = (cond ? CONDUTORES : ISOLANTES).filter((t) => t.e);
      const x = fresh(rng, pool, ctx, (t) => `circ:teste:${t.t}`);
      const { options, answer } = choices(
        rng,
        { text: cond ? ACENDE : NAO },
        [{ text: cond ? NAO : ACENDE, error: CI }],
        2,
      );
      return {
        mold: 'choice',
        key: `circ:teste:${x.t}`,
        objective: 'cie-f2-condutores',
        prompt: `Com ${x.t.toLowerCase()} no meio do circuito, a lâmpada...`,
        visual: {
          kind: 'row',
          items: [
            { kind: 'big', text: '🔋' },
            { kind: 'big', text: x.e ?? '❓' },
            { kind: 'big', text: '💡' },
          ],
          sep: ['〰️', '〰️'],
        },
        hint: 'Esse objeto é de metal?',
        explain: cond ? RIGHT_ACENDE(x) : `${x.t} é isolante: o caminho fica aberto e a lâmpada não acende.`,
        options,
        answer,
      };
    }
    if (level === 3) return quiz(rng, ctx, CIRCUITOS, { objective: 'cie-f2-condutores', prefix: 'circ:sit' });
    return quiz(rng, ctx, ELETRICIDADE, { objective: 'cie-f2-condutores', prefix: 'circ:pq' });
  },
};

// ------------------------------------------------------------------ Flutua ou Afunda?

type Obj = { t: string; e: string; f: boolean; ex: string; tricky?: boolean };
const FACIL: Obj[] = [
  { t: 'Pedra', e: '🪨', f: false, ex: 'A pedra é mais densa que a água: afunda.' },
  { t: 'Rolha', e: '🍾', f: true, ex: 'A rolha é leve e cheia de ar: flutua.' },
  { t: 'Moeda', e: '🪙', f: false, ex: 'O metal da moeda é bem mais denso que a água: afunda.' },
  { t: 'Folha seca', e: '🍂', f: true, ex: 'A folha seca é leve e espalhada: flutua.' },
  { t: 'Chave', e: '🔑', f: false, ex: 'A chave de metal afunda.' },
  { t: 'Pato de borracha', e: '🦆', f: true, ex: 'O patinho é oco, cheio de ar: flutua.' },
  { t: 'Bola de gude', e: '🔮', f: false, ex: 'O vidro da bolinha é mais denso que a água: afunda.' },
  { t: 'Palito de madeira', e: '🪵', f: true, ex: 'A madeira é menos densa que a água: flutua.' },
  { t: 'Prego', e: '🔩', f: false, ex: 'O ferro do prego afunda.' },
  { t: 'Bola de pingue-pongue', e: '🏓', f: true, ex: 'A bolinha é oca, cheia de ar: flutua.' },
  { t: 'Pena', e: '🪶', f: true, ex: 'A pena é levíssima: flutua.' },
];
const DIFICIL: Obj[] = [
  { t: 'Maçã', e: '🍎', f: true, ex: 'A maçã tem muito ar dentro: flutua.', tricky: true },
  {
    t: 'Laranja com casca',
    e: '🍊',
    f: true,
    ex: 'A casca tem bolsinhas de ar, como uma boia: flutua.',
    tricky: true,
  },
  {
    t: 'Laranja sem casca',
    e: '🍊',
    f: false,
    ex: 'Sem a casca cheia de ar, a laranja afunda.',
    tricky: true,
  },
  { t: 'Cubo de gelo', e: '🧊', f: true, ex: 'O gelo é um pouco menos denso que a água: flutua.' },
  { t: 'Ovo cru', e: '🥚', f: false, ex: 'O ovo fresco é mais denso que a água doce: afunda.' },
  {
    t: 'Tora grande de madeira',
    e: '🪵',
    f: true,
    ex: 'Mesmo grande e pesada, a madeira é menos densa que a água: flutua.',
    tricky: true,
  },
  {
    t: 'Navio de aço',
    e: '🚢',
    f: true,
    ex: 'O navio é oco, cheio de ar: no total é menos denso que a água.',
    tricky: true,
  },
  { t: 'Batata', e: '🥔', f: false, ex: 'A batata é mais densa que a água: afunda.', tricky: true },
  { t: 'Coco seco', e: '🥥', f: true, ex: 'O coco seco tem fibras com ar: flutua (e viaja no mar!).' },
  { t: 'Vela', e: '🕯️', f: true, ex: 'A cera é menos densa que a água: flutua.' },
  { t: 'Bola de massinha', e: '🟠', f: false, ex: 'A massinha em bola é mais densa que a água: afunda.' },
  { t: 'Garrafa vazia e tampada', e: '🧴', f: true, ex: 'A garrafa fechada tem ar dentro: flutua.' },
  { t: 'Banana', e: '🍌', f: true, ex: 'A banana com casca flutua.', tricky: true },
  { t: 'Anel de metal', e: '💍', f: false, ex: 'Mesmo pequeno e leve, o metal afunda.', tricky: true },
];
const FL = '🛟 Flutua';
const AF = '⬇️ Afunda';
const PF = 'f2-mundo-peso-flutua';

const FLUTUA_PQ: Fact[] = [
  {
    k: 'navio',
    q: 'Por que um navio de aço, tão pesado, flutua?',
    a: 'É oco e cheio de ar: ocupa muita água para o seu peso',
    w: [['O aço é mais leve que a água', PF], 'O motor segura o navio'],
    hint: 'O que tem dentro do casco do navio?',
    ex: 'O casco oco empurra muita água para o lado; a água empurra o navio para cima.',
  },
  {
    k: 'tora-moeda',
    q: 'Uma tora grande de madeira flutua e uma moedinha afunda. Por quê?',
    a: 'Depende do material, não só do tamanho',
    w: [
      ['Coisas grandes sempre flutuam', PF],
      ['Coisas pequenas sempre afundam', PF],
    ],
    hint: 'Uma moeda de madeira afundaria?',
    ex: 'O que importa é a densidade do material: madeira é menos densa que a água; metal é mais.',
  },
  {
    k: 'laranja',
    q: 'Por que a laranja com casca flutua e sem casca afunda?',
    a: 'A casca tem bolsinhas de ar, como uma boia',
    w: ['A casca é mais pesada que a fruta', 'Sem casca ela fica maior'],
    hint: 'Aperte a casca: ela é esponjosa.',
    ex: 'A casca tem muito ar e funciona como um colete salva-vidas da laranja.',
  },
  {
    k: 'gelo',
    q: 'Por que o gelo flutua na água?',
    a: 'Ao congelar, a água ocupa mais espaço e fica menos densa',
    w: ['Porque o gelo é frio', 'Porque o gelo é duro'],
    hint: 'Garrafa de água esquecida no congelador estufa ou estoura.',
    ex: 'A água aumenta de volume ao congelar; por isso o gelo é menos denso e boia.',
  },
  {
    k: 'boia',
    q: 'Como a boia ajuda a gente a flutuar?',
    a: 'Ela tem muito ar dentro',
    w: ['Ela é pesada', 'Ela puxa a gente com um ímã'],
    hint: 'O que você sopra para encher a boia?',
    ex: 'O ar da boia deixa o conjunto (você + boia) menos denso que a água.',
  },
  {
    k: 'empuxo',
    q: 'Dentro da piscina você se sente mais leve. Por quê?',
    a: 'A água empurra o corpo para cima',
    w: ['O corpo perde peso de verdade', 'A água esquenta o corpo'],
    hint: 'Tente afundar uma bola na piscina: ela volta.',
    ex: 'A água empurra para cima tudo o que está dentro dela (empuxo).',
  },
  {
    k: 'palpite',
    q: 'Por que é bom dar um palpite antes de testar?',
    a: 'Para comparar o que pensamos com o que acontece',
    w: ['Para não precisar testar', 'Não serve para nada'],
    hint: 'Cientistas fazem isso: chamam de hipótese.',
    ex: 'A hipótese vem antes; o teste mostra se ela estava certa e o que aprender.',
  },
];
const FLUTUA_MUDA: Fact[] = [
  {
    k: 'massinha',
    q: 'A bola de massinha afunda. E se fizer um barquinho com ela?',
    a: 'Flutua: o barco é oco e segura ar',
    w: [['Afunda igual: é a mesma massinha', PF], 'Derrete'],
    hint: 'É o mesmo truque dos navios.',
    ex: 'Com a forma de barco, a massinha empurra mais água e fica com ar dentro: flutua.',
  },
  {
    k: 'ovo-sal',
    q: 'O ovo afunda na água. E na água com muito sal?',
    a: 'Flutua: a água salgada empurra mais',
    w: [['Afunda mais rápido', PF], 'O ovo derrete'],
    hint: 'Água com sal é mais densa.',
    ex: 'O sal deixa a água mais densa; ela empurra mais para cima e o ovo sobe.',
  },
  {
    k: 'mar',
    q: 'Onde é mais fácil boiar: no mar ou na piscina?',
    a: 'No mar, porque a água salgada empurra mais',
    w: ['Na piscina, porque a água é parada', 'Tanto faz'],
    hint: 'Lembre do ovo na água com sal.',
    ex: 'A água do mar é mais densa que a da piscina, por isso ajuda a boiar.',
  },
  {
    k: 'garrafa-areia',
    q: 'A garrafa vazia e tampada flutua. E se enchermos de areia?',
    a: 'Afunda',
    w: [['Continua flutuando: é a mesma garrafa', PF], 'Fica parada no meio da água'],
    hint: 'O que saiu de dentro da garrafa?',
    ex: 'Trocar o ar pela areia deixa a garrafa muito mais densa que a água.',
  },
  {
    k: 'submarino',
    q: 'Como um submarino consegue afundar e subir?',
    a: 'Enche tanques de água para afundar e de ar para subir',
    w: ['Muda de cor', 'Liga e desliga a luz'],
    hint: 'Ar ajuda a flutuar; água deixa mais pesado.',
    ex: 'Os tanques do submarino trocam água por ar para subir e ar por água para descer.',
  },
  {
    k: 'colete',
    q: 'Por que se usa colete salva-vidas no barco?',
    a: 'Ele tem material com ar que ajuda a flutuar',
    w: ['Porque é pesado', 'Só para ficar mais bonito'],
    hint: 'O colete parece uma boia de vestir.',
    ex: 'O material do colete é cheio de ar e mantém a cabeça fora da água.',
  },
];

export const flutuaOuAfunda: LearnGameDef = {
  id: 'flutua-ou-afunda',
  name: 'Flutua ou Afunda?',
  howTo: 'Dê o seu palpite antes de soltar na água; depois descubra por quê.',
  levels: 4,
  rounds: 8,
  timed: true,
  scene: 'mar',
  generate(level, rng, ctx) {
    if (level <= 2) {
      const o = fresh(rng, level === 1 ? FACIL : DIFICIL, ctx, (x) => `flut:${x.t}`);
      const right = o.f ? FL : AF;
      const { options, answer } = choices(
        rng,
        { text: right },
        [{ text: o.f ? AF : FL, error: o.tricky ? PF : undefined }],
        2,
      );
      return {
        mold: 'choice',
        key: `flut:${o.t}`,
        objective: 'cie-f2-flutuar',
        prompt: `Seu palpite: ${o.t.toLowerCase()} flutua ou afunda?`,
        visual: { kind: 'big', text: `${o.e}💧` },
        hint: 'Pense no material: é de metal, pedra, madeira? Tem ar dentro?',
        explain: o.ex,
        options,
        answer,
      };
    }
    if (level === 3) return quiz(rng, ctx, FLUTUA_PQ, { objective: 'cie-f2-flutuar', prefix: 'flut:pq' });
    return quiz(rng, ctx, FLUTUA_MUDA, { objective: 'cie-f2-flutuar', prefix: 'flut:muda' });
  },
};

// ------------------------------------------------------------------ Biomas do Brasil

const BIOMAS = ['Amazônia', 'Cerrado', 'Caatinga', 'Mata Atlântica', 'Pantanal', 'Pampa'];
/** Biomas que costumam ser confundidos com cada um (distratores com erro típico). */
const PARECIDO: Record<string, string> = {
  Amazônia: 'Mata Atlântica',
  'Mata Atlântica': 'Amazônia',
  Cerrado: 'Caatinga',
  Caatinga: 'Cerrado',
  Pantanal: 'Amazônia',
  Pampa: 'Cerrado',
};
const BT = 'f2-mundo-bioma-trocado';

function biomaFact(k: string, q: string, a: string, hint: string, ex: string, v?: string): Fact {
  const others = BIOMAS.filter((b) => b !== a && b !== PARECIDO[a]);
  return {
    k,
    q,
    a,
    w: [[PARECIDO[a], BT], ...others],
    hint,
    ex,
    v: v ? { kind: 'big', text: v } : undefined,
  };
}

const BIOMA_CENAS: Fact[] = [
  biomaFact(
    'amz',
    'Floresta enorme, quente e com chuva quase todo dia. Que bioma é?',
    'Amazônia',
    'É a maior floresta tropical do mundo.',
    'A Amazônia é quente e úmida, com chuva o ano todo e rios enormes.',
    '🌳🌧️🐒🦜',
  ),
  biomaFact(
    'amz2',
    'Bioma do rio Amazonas, do boto-cor-de-rosa e da vitória-régia. Qual é?',
    'Amazônia',
    'O nome do bioma vem do nome do rio.',
    'O rio Amazonas atravessa a Amazônia, casa do boto-cor-de-rosa e da vitória-régia.',
    '🐬🪷🌊',
  ),
  biomaFact(
    'caa',
    'Pouca chuva, sol forte e cactos como o mandacaru. Que bioma é?',
    'Caatinga',
    'Fica no sertão do Nordeste.',
    'A Caatinga tem clima semiárido, com pouca chuva e plantas adaptadas à seca.',
    '🌵☀️🐐',
  ),
  biomaFact(
    'caa2',
    'Bioma que só existe no Brasil, com plantas que perdem as folhas na seca.',
    'Caatinga',
    'Seu nome, em tupi, quer dizer "mata branca".',
    'A Caatinga só existe no Brasil; na seca, a mata fica cinza-esbranquiçada.',
    '🌵🍂',
  ),
  biomaFact(
    'pan',
    'Planície que fica alagada nas cheias, cheia de jacarés. Que bioma é?',
    'Pantanal',
    'O nome lembra "pântano".',
    'O Pantanal é a maior planície alagável do mundo, com cheias e secas todo ano.',
    '🐊💦🐟',
  ),
  biomaFact(
    'pan2',
    'Bioma onde vive o tuiuiú, ave símbolo de uma região alagada.',
    'Pantanal',
    'Fica em Mato Grosso e Mato Grosso do Sul.',
    'O tuiuiú é a ave símbolo do Pantanal.',
    '🐦💦',
  ),
  biomaFact(
    'pam',
    'Campos de capim baixo no Sul, com inverno frio e geada. Que bioma é?',
    'Pampa',
    'É a terra do chimarrão e do gaúcho.',
    'O Pampa tem campos abertos no Rio Grande do Sul e invernos frios.',
    '🌾🐄🌬️',
  ),
  biomaFact(
    'pam2',
    'Bioma do Rio Grande do Sul, com campos usados para criar gado.',
    'Pampa',
    'Campos baixos, quase sem árvores, no extremo sul.',
    'O Pampa ocupa a maior parte do Rio Grande do Sul.',
    '🐄🌾',
  ),
  biomaFact(
    'cer',
    'Árvores baixas de tronco torto, capim e um período seco bem marcado.',
    'Cerrado',
    'É o bioma do lobo-guará.',
    'O Cerrado é a savana brasileira: tem estação seca e chuvosa bem definidas.',
    '🌳🌾🐺',
  ),
  biomaFact(
    'cer2',
    'Bioma onde fica Brasília e onde vive o lobo-guará. Qual é?',
    'Cerrado',
    'Fica no meio do Brasil.',
    'Brasília fica no Cerrado, o segundo maior bioma do Brasil.',
    '🐺🏙️',
  ),
  biomaFact(
    'mat',
    'Floresta perto do litoral, onde vive o mico-leão-dourado. Que bioma é?',
    'Mata Atlântica',
    'O nome lembra o oceano que banha o Brasil.',
    'A Mata Atlântica acompanha o litoral; o mico-leão-dourado é um símbolo dela.',
    '🌳🏖️🐒',
  ),
  biomaFact(
    'mat2',
    'Bioma do litoral que foi o mais derrubado desde 1500. Qual é?',
    'Mata Atlântica',
    'Foi onde os portugueses chegaram e as cidades cresceram.',
    'A Mata Atlântica perdeu a maior parte da floresta; hoje restam pedaços.',
    '🌳🪓🏙️',
  ),
];

const BIOMA_SERES: Record<string, Thing[]> = {
  Amazônia: [
    { t: 'Boto-cor-de-rosa', e: '🐬' },
    { t: 'Vitória-régia', e: '🪷' },
    { t: 'Pirarucu', e: '🐟' },
    { t: 'Sumaúma', e: '🌳' },
  ],
  Cerrado: [
    { t: 'Lobo-guará', e: '🐺' },
    { t: 'Tamanduá-bandeira', e: '🐾' },
    { t: 'Pequi', e: '🟡' },
    { t: 'Seriema', e: '🐦' },
  ],
  Caatinga: [
    { t: 'Mandacaru', e: '🌵' },
    { t: 'Xique-xique', e: '🌵' },
    { t: 'Umbuzeiro', e: '🌳' },
    { t: 'Mocó', e: '🐹' },
  ],
  'Mata Atlântica': [
    { t: 'Mico-leão-dourado', e: '🐒' },
    { t: 'Pau-brasil', e: '🌳' },
    { t: 'Muriqui', e: '🐒' },
    { t: 'Palmito-juçara', e: '🌴' },
  ],
  Pantanal: [
    { t: 'Tuiuiú', e: '🐦' },
    { t: 'Jacaré-do-pantanal', e: '🐊' },
    { t: 'Cervo-do-pantanal', e: '🦌' },
  ],
  Pampa: [
    { t: 'Tuco-tuco', e: '🐭' },
    { t: 'Graxaim', e: '🦊' },
    { t: 'Butiazeiro', e: '🌴' },
  ],
};

const BIOMA_CLIMA: Fact[] = [
  biomaFact(
    'fogo',
    'Em qual bioma muitas árvores têm casca grossa que protege do fogo?',
    'Cerrado',
    'Lá há queimadas naturais na seca.',
    'No Cerrado, a casca grossa protege as árvores do fogo da estação seca.',
  ),
  biomaFact(
    'rios-secam',
    'Em qual bioma chove pouco e muitos rios secam parte do ano?',
    'Caatinga',
    'É o bioma do sertão.',
    'Na Caatinga muitos rios são temporários: só correm na época de chuva.',
  ),
  biomaFact(
    'alagavel',
    'Qual bioma é a maior planície alagável do mundo?',
    'Pantanal',
    'Nas cheias, a água cobre boa parte dele.',
    'O Pantanal é a maior área alagável de água doce do planeta.',
  ),
  biomaFact(
    'floresta',
    'Qual bioma é a maior floresta tropical do mundo?',
    'Amazônia',
    'Ela ocupa quase metade do Brasil.',
    'A Amazônia é a maior floresta tropical do planeta.',
  ),
  biomaFact(
    'geada',
    'Em qual bioma o inverno é frio, com geada nos campos?',
    'Pampa',
    'Fica no ponto mais ao sul do Brasil.',
    'No Pampa o inverno é frio e as geadas são comuns.',
  ),
  biomaFact(
    'populacao',
    'Em qual bioma vive a maior parte da população do Brasil?',
    'Mata Atlântica',
    'Lá ficam cidades como São Paulo, Rio de Janeiro e Salvador.',
    'A maior parte dos brasileiros vive na área da Mata Atlântica.',
  ),
  biomaFact(
    'berco',
    'Qual bioma é chamado de "berço das águas", com nascentes de muitos rios?',
    'Cerrado',
    'É o bioma do Planalto Central.',
    'No Cerrado nascem rios que correm para várias regiões do Brasil.',
  ),
  biomaFact(
    'umbu',
    'Em qual bioma o umbuzeiro guarda água nas raízes para a seca?',
    'Caatinga',
    'É um bioma de pouca chuva.',
    'O umbuzeiro guarda água em batatas nas raízes: adaptação à seca da Caatinga.',
  ),
  biomaFact(
    'segundo',
    'Qual é o segundo maior bioma do Brasil?',
    'Cerrado',
    'O primeiro é a Amazônia.',
    'O Cerrado é o segundo maior bioma, no centro do país.',
  ),
  biomaFact(
    'so-brasil',
    'Qual destes biomas só existe no Brasil?',
    'Caatinga',
    'Os outros também aparecem em países vizinhos.',
    'A Caatinga é exclusivamente brasileira.',
  ),
];

/** Estados em que um bioma cobre claramente a maior parte do território. */
const ESTADO_BIOMA: [string, string, string][] = [
  ['AM', 'Amazonas', 'Amazônia'],
  ['PA', 'Pará', 'Amazônia'],
  ['AC', 'Acre', 'Amazônia'],
  ['RR', 'Roraima', 'Amazônia'],
  ['AP', 'Amapá', 'Amazônia'],
  ['RO', 'Rondônia', 'Amazônia'],
  ['GO', 'Goiás', 'Cerrado'],
  ['DF', 'Distrito Federal', 'Cerrado'],
  ['TO', 'Tocantins', 'Cerrado'],
  ['CE', 'Ceará', 'Caatinga'],
  ['RN', 'Rio Grande do Norte', 'Caatinga'],
  ['PB', 'Paraíba', 'Caatinga'],
  ['PE', 'Pernambuco', 'Caatinga'],
  ['RJ', 'Rio de Janeiro', 'Mata Atlântica'],
  ['ES', 'Espírito Santo', 'Mata Atlântica'],
  ['SC', 'Santa Catarina', 'Mata Atlântica'],
  ['PR', 'Paraná', 'Mata Atlântica'],
  ['SP', 'São Paulo', 'Mata Atlântica'],
  ['RS', 'Rio Grande do Sul', 'Pampa'],
];

const BIOMA_CUIDA: Fact[] = [
  {
    k: 'caatinga-folhas',
    q: 'Por que muitas árvores da Caatinga perdem as folhas na seca?',
    a: 'Para perder menos água',
    w: ['Porque estão morrendo', 'Para deixar o sol entrar'],
    hint: 'As folhas soltam vapor de água.',
    ex: 'Sem folhas, a planta perde menos água; quando chove, as folhas voltam.',
  },
  {
    k: 'raizes',
    q: 'Por que muitas plantas do Cerrado têm raízes muito fundas?',
    a: 'Para alcançar a água lá embaixo na seca',
    w: ['Para não serem levadas pelo vento', 'Para fugir do frio'],
    hint: 'Na seca, a água fica bem no fundo do solo.',
    ex: 'As raízes profundas buscam água no fundo do solo durante a seca.',
  },
  {
    k: 'espinhos',
    q: 'Por que o mandacaru tem espinhos em vez de folhas largas?',
    a: 'Assim perde menos água e se protege',
    w: ['Para enfeitar', 'Porque está doente'],
    hint: 'Folha larga solta muita água.',
    ex: 'Os espinhos são folhas modificadas: perdem pouca água e afastam os bichos.',
  },
  {
    k: 'cheias',
    q: 'O que acontece no Pantanal na época das cheias?',
    a: 'Os rios transbordam e alagam boa parte da planície',
    w: ['Tudo vira deserto', 'Cai neve'],
    hint: 'O Pantanal é uma planície bem plana.',
    ex: 'Na cheia a água se espalha; na seca, volta para os rios e lagoas.',
  },
  {
    k: 'ameaca',
    q: 'O que mais ameaça os biomas brasileiros hoje?',
    a: 'Desmatamento e queimadas',
    w: ['Chuva demais', 'Os bichos que vivem neles'],
    hint: 'É uma ação das pessoas.',
    ex: 'Derrubar a mata e queimar sem controle destrói a casa de plantas e bichos.',
  },
  {
    k: 'amazonia-chuva',
    q: 'Por que cuidar da Amazônia ajuda o Brasil todo?',
    a: 'A floresta manda umidade que vira chuva em outras regiões',
    w: ['Porque lá faz frio', 'Porque a floresta segura o vento do mar'],
    hint: 'Lembre dos "rios voadores".',
    ex: 'O vapor que a floresta solta viaja com o vento e vira chuva no Centro-Oeste e no Sudeste.',
  },
  {
    k: 'parque',
    q: 'O que é um parque nacional?',
    a: 'Uma área protegida por lei para cuidar da natureza',
    w: ['Um parque de diversões do governo', 'Uma fazenda de gado'],
    hint: 'Lá não se pode desmatar.',
    ex: 'Parques nacionais são unidades de conservação: protegem plantas, bichos e rios.',
  },
  {
    k: 'fogo-cerrado',
    q: 'O fogo faz parte da natureza do Cerrado?',
    a: 'Sim, algumas plantas até brotam depois dele, mas queimadas demais destroem',
    w: ['Não, nunca houve fogo no Cerrado', 'Sim, e quanto mais fogo melhor'],
    hint: 'Pense nas cascas grossas das árvores.',
    ex: 'Muitas plantas do Cerrado se adaptaram ao fogo natural, mas incêndios frequentes fazem mal.',
  },
];

export const biomasDoBrasil: LearnGameDef = {
  id: 'biomas-do-brasil',
  name: 'Biomas do Brasil',
  howTo: 'Descubra cada bioma pelo clima, pelas plantas e pelos bichos.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cerrado',
  generate(level, rng, ctx) {
    if (level === 1) return quiz(rng, ctx, BIOMA_CENAS, { objective: 'cie-f2-biomas', prefix: 'bioma:cena' });
    if (level === 2) {
      const bs = sample(rng, BIOMAS, 4);
      const seres = bs.map((b) => pick(rng, BIOMA_SERES[b]));
      return {
        mold: 'match',
        key: `bioma:par:${bs
          .map((b, i) => `${BIOMAS.indexOf(b)}${BIOMA_SERES[b].indexOf(seres[i])}`)
          .sort()
          .join('.')}`,
        objective: 'cie-f2-biomas',
        prompt: 'Ligue cada ser vivo ao seu bioma.',
        hint: 'Pense no clima de que cada um precisa.',
        pairs: bs.map((b, i) => [thingOpt(seres[i]), { text: b }] as [Option, Option]),
      };
    }
    if (level === 3)
      return quiz(rng, ctx, BIOMA_CLIMA, { objective: 'cie-f2-biomas', prefix: 'bioma:clima' });
    if (level === 4) {
      if (rng() < 0.15) {
        const { options, answer } = choices(
          rng,
          { text: 'Mato Grosso e Mato Grosso do Sul' },
          [{ text: 'Bahia e Sergipe' }, { text: 'Paraná e Santa Catarina' }],
          3,
        );
        return {
          mold: 'choice',
          key: 'bioma:mapa:pantanal',
          objective: 'cie-f2-biomas',
          prompt: 'Em quais estados fica o Pantanal?',
          visual: { kind: 'map', highlight: ['MT', 'MS'], labels: 'uf' },
          hint: 'Olhe os estados destacados no Centro-Oeste.',
          explain: 'O Pantanal fica em Mato Grosso e Mato Grosso do Sul (e um pouco em países vizinhos).',
          options,
          answer,
        };
      }
      const [uf, nome, bioma] = fresh(rng, ESTADO_BIOMA, ctx, (x) => `bioma:mapa:${x[0]}`);
      const { options, answer } = choices(
        rng,
        { text: bioma },
        [
          { text: PARECIDO[bioma], error: BT },
          ...shuffle(
            rng,
            BIOMAS.filter((b) => b !== bioma && b !== PARECIDO[bioma]).map((b) => ({ text: b })),
          ),
        ],
        3,
      );
      return {
        mold: 'choice',
        key: `bioma:mapa:${uf}`,
        objective: 'cie-f2-biomas',
        prompt: `Qual bioma cobre a maior parte de ${nome}?`,
        visual: { kind: 'map', highlight: [uf], labels: 'uf' },
        hint: 'Pense na região do estado e no clima de lá.',
        explain: `A maior parte de ${nome} está no bioma ${bioma}.`,
        options,
        answer,
      };
    }
    return quiz(rng, ctx, BIOMA_CUIDA, { objective: 'cie-f2-biomas', prefix: 'bioma:cuida' });
  },
};
