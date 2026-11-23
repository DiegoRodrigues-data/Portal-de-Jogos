// Ciências (8–10 anos), parte A: Sistema Solar, Teia do Cerrado, Ciclo da Água e Corpo por Dentro.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { ChoiceItem, LearnGameDef, Option, Visual } from '../../types';
import { type Fact, fresh, quiz, sampleInOrder } from './quiz';

// ------------------------------------------------------------------ Sistema Solar

const PLANETS = ['Mercúrio', 'Vênus', 'Terra', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Netuno'];
const PLANET_EMOJI: Record<string, string> = { Terra: '🌍', Saturno: '🪐' };

const SKY: Visual = {
  kind: 'scene',
  sky: 'night',
  items: [
    { e: '☀️', x: 16, y: 50, s: 2.2 },
    { e: '🌍', x: 66, y: 50, s: 1.4 },
    { e: '🌙', x: 86, y: 28, s: 0.7 },
  ],
};

const DIA_NOITE: Fact[] = [
  {
    k: 'dia-lado',
    q: 'Que parte da Terra está de dia?',
    a: 'A parte virada para o Sol',
    w: ['A parte virada para a Lua', 'A parte de baixo do planeta'],
    hint: 'Pense numa lanterna iluminando uma bola: que lado fica claro?',
    ex: 'O Sol ilumina a metade da Terra virada para ele; na outra metade é noite.',
  },
  {
    k: 'por-que-dia',
    q: 'Por que existem o dia e a noite?',
    a: 'A Terra gira em torno de si mesma',
    w: [
      ['A Terra dá a volta no Sol', 'f2-mundo-rotacao-translacao'],
      'O Sol se apaga à noite',
      'As nuvens tampam o Sol',
    ],
    hint: 'Gire uma bola perto de uma lâmpada e veja o lado claro mudar.',
    ex: 'A Terra gira em torno de si mesma (rotação): cada lugar passa pelo lado claro e pelo escuro.',
  },
  {
    k: '24h',
    q: 'Quanto tempo a Terra leva para girar uma vez em torno de si?',
    a: 'Cerca de 24 horas',
    w: [['Cerca de 365 dias', 'f2-mundo-rotacao-translacao'], 'Cerca de 1 hora', 'Cerca de 1 semana'],
    hint: 'Uma volta inteira dá um dia e uma noite.',
    ex: 'Uma rotação leva cerca de 24 horas: um dia e uma noite.',
  },
  {
    k: 'sol-estrela',
    q: 'O que é o Sol?',
    a: 'Uma estrela',
    w: ['Um planeta', 'Uma lua', 'Um cometa'],
    hint: 'Ele tem luz própria, como as estrelas do céu.',
    ex: 'O Sol é uma estrela: a mais perto da Terra. Ele tem luz e calor próprios.',
  },
  {
    k: 'lua-luz',
    q: 'A Lua tem luz própria?',
    a: 'Não: ela reflete a luz do Sol',
    w: ['Sim, como uma lâmpada', 'Sim, mas só na lua cheia'],
    hint: 'Pense num espelho: ele brilha sozinho no escuro?',
    ex: 'A Lua não tem luz própria; ela brilha porque reflete a luz do Sol.',
  },
  {
    k: 'sol-nasce',
    q: 'De que lado o Sol aparece de manhã?',
    a: 'Leste',
    w: [['Oeste', 'f2-mundo-direcao-oposta'], 'Norte', 'Sul'],
    hint: 'É o lado onde o dia "nasce".',
    ex: 'A Terra gira de oeste para leste, então o Sol parece nascer no leste e se pôr no oeste.',
  },
  {
    k: 'japao',
    q: 'Quando é meio-dia no Brasil, como está no Japão?',
    a: 'É noite',
    w: ['É meio-dia também', 'É de manhã cedinho'],
    hint: 'O Japão fica quase do lado oposto da Terra.',
    ex: 'O Japão fica quase do outro lado do planeta: quando aqui é meio-dia, lá é perto da meia-noite.',
  },
  {
    k: 'sombra',
    q: 'Ao meio-dia, como fica a sua sombra?',
    a: 'Bem curtinha',
    w: ['Bem comprida', 'Do lado do Sol'],
    hint: 'Ao meio-dia o Sol está bem alto no céu.',
    ex: 'Com o Sol alto a sombra fica curta; de manhã cedo e no fim da tarde ela fica comprida.',
  },
  {
    k: 'estrelas-dia',
    q: 'Por que não vemos as estrelas durante o dia?',
    a: 'A luz do Sol é tão forte que esconde o brilho delas',
    w: ['Elas se apagam de dia', 'Elas vão embora e voltam à noite'],
    hint: 'Uma lanterna aparece num quarto claro?',
    ex: 'As estrelas continuam lá; a luz do Sol é tão forte que não dá para ver o brilho delas.',
  },
];

const PLANET_FACTS: Fact[] = [
  {
    k: 'maior',
    q: 'Qual é o maior planeta do Sistema Solar?',
    a: 'Júpiter',
    w: ['Saturno', 'Terra', 'Netuno'],
    hint: 'É o quinto planeta, um gigante de gases.',
    ex: 'Júpiter é tão grande que caberiam mais de mil Terras dentro dele.',
  },
  {
    k: 'aneis',
    q: 'Qual planeta tem os anéis mais fáceis de ver?',
    a: 'Saturno',
    w: ['Júpiter', 'Marte', 'Vênus'],
    hint: 'É o planeta do emoji 🪐.',
    ex: 'Júpiter, Urano e Netuno também têm anéis, mas os de Saturno são os maiores e mais brilhantes.',
  },
  {
    k: 'vermelho',
    q: 'Qual é o "planeta vermelho"?',
    a: 'Marte',
    w: ['Vênus', 'Mercúrio', 'Júpiter'],
    hint: 'É o vizinho da Terra, depois dela.',
    ex: 'O chão de Marte tem muito ferro enferrujado, por isso ele parece vermelho.',
  },
  {
    k: 'perto',
    q: 'Qual planeta fica mais perto do Sol?',
    a: 'Mercúrio',
    w: ['Vênus', 'Terra', 'Marte'],
    hint: 'É o primeiro da fila e também o menor.',
    ex: 'Mercúrio é o primeiro planeta a partir do Sol e o menor de todos.',
  },
  {
    k: 'quente',
    q: 'Qual é o planeta mais quente?',
    a: 'Vênus',
    w: [['Mercúrio', 'f2-mundo-mais-perto-mais-quente'], 'Marte', 'Júpiter'],
    hint: 'Não é o mais perto do Sol: é o que tem um "cobertor" de gases bem grosso.',
    ex: 'Vênus tem uma atmosfera grossa que prende o calor; por isso é mais quente que Mercúrio.',
  },
  {
    k: 'longe',
    q: 'Qual planeta fica mais longe do Sol?',
    a: 'Netuno',
    w: ['Urano', 'Saturno', 'Plutão'],
    hint: 'É o oitavo planeta.',
    ex: 'Netuno é o oitavo e último planeta. Plutão fica mais longe, mas é um planeta-anão.',
  },
  {
    k: 'quantos',
    q: 'Quantos planetas tem o Sistema Solar?',
    a: '8',
    w: ['9', '7', '10'],
    hint: 'Desde 2006, Plutão não entra mais nessa conta.',
    ex: 'São 8 planetas. Plutão passou a ser chamado de planeta-anão em 2006.',
  },
  {
    k: 'agua-vida',
    q: 'Em qual planeta há muita água líquida e seres vivos conhecidos?',
    a: 'Terra',
    w: ['Marte', 'Vênus', 'Júpiter'],
    hint: 'É o planeta onde você está agora.',
    ex: 'A Terra é o único planeta onde sabemos que existe vida.',
  },
  {
    k: 'rochosos',
    q: 'Quais planetas são rochosos, de chão firme?',
    a: 'Mercúrio, Vênus, Terra e Marte',
    w: ['Júpiter, Saturno, Urano e Netuno', 'Só a Terra', 'Todos os oito'],
    hint: 'São os quatro mais perto do Sol.',
    ex: 'Os quatro primeiros são rochosos; os quatro de fora são gigantes de gás e gelo.',
  },
  {
    k: 'gasoso',
    q: 'Como é o planeta Júpiter?',
    a: 'Gigante, feito principalmente de gases',
    w: ['Pequeno e de chão firme', 'Do tamanho da Terra, com mares'],
    hint: 'Não dá para pousar em Júpiter: não tem chão firme.',
    ex: 'Júpiter é um gigante gasoso: quase todo feito de hidrogênio e hélio.',
  },
  {
    k: 'deitado',
    q: 'Qual planeta gira quase "deitado", de lado?',
    a: 'Urano',
    w: ['Netuno', 'Saturno', 'Terra'],
    hint: 'É o sétimo planeta.',
    ex: 'Urano é tão inclinado que gira como uma bola rolando no chão.',
  },
  {
    k: 'lua-satelite',
    q: 'O que é a Lua?',
    a: 'O satélite natural da Terra',
    w: ['Um planeta', 'Uma estrela'],
    hint: 'Ela gira em volta da Terra.',
    ex: 'A Lua é o satélite natural da Terra: gira ao redor dela.',
  },
  {
    k: 'terceiro',
    q: 'Contando a partir do Sol, em que lugar fica a Terra?',
    a: '3º',
    w: [['4º', 'vizinho'], ['2º', 'vizinho'], '5º'],
    hint: 'Mercúrio, Vênus e...',
    ex: 'Mercúrio (1º), Vênus (2º), Terra (3º).',
  },
  {
    k: 'menor',
    q: 'Qual é o menor planeta do Sistema Solar?',
    a: 'Mercúrio',
    w: ['Marte', 'Terra', 'Vênus'],
    hint: 'É também o mais perto do Sol.',
    ex: 'Mercúrio é o menor planeta: pouco maior que a nossa Lua.',
  },
  {
    k: 'depois-terra',
    q: 'Que planeta vem logo depois da Terra, indo para longe do Sol?',
    a: 'Marte',
    w: ['Vênus', 'Júpiter', 'Mercúrio'],
    hint: 'É o planeta vermelho.',
    ex: 'Depois da Terra vem Marte, e depois Júpiter.',
  },
];

const ESTACOES: Fact[] = [
  {
    k: 'ano',
    q: 'Quanto tempo a Terra leva para dar uma volta completa ao redor do Sol?',
    a: 'Cerca de 365 dias',
    w: [['Cerca de 24 horas', 'f2-mundo-rotacao-translacao'], 'Cerca de 30 dias', 'Cerca de 7 dias'],
    hint: 'Essa volta tem o nome de um período que tem 12 meses.',
    ex: 'A volta ao redor do Sol (translação) leva cerca de 365 dias: um ano.',
  },
  {
    k: 'causa',
    q: 'Por que existem as estações do ano?',
    a: 'A Terra é inclinada enquanto dá a volta no Sol',
    w: [
      ['No verão a Terra fica mais perto do Sol', 'f2-mundo-estacao-distancia'],
      ['A Terra gira em torno de si mesma', 'f2-mundo-rotacao-translacao'],
      'O Sol esquenta e esfria',
    ],
    hint: 'Se fosse pela distância, o planeta inteiro teria verão ao mesmo tempo.',
    ex: 'Por causa da inclinação, ora o sul, ora o norte recebe a luz do Sol mais direta.',
  },
  {
    k: 'verao-dez',
    q: 'No Brasil, em que mês começa o verão?',
    a: 'Dezembro',
    w: ['Junho', 'Março', 'Setembro'],
    hint: 'É o mês das férias grandes e do Natal.',
    ex: 'No hemisfério sul, o verão começa por volta de 21 de dezembro e o inverno em junho.',
  },
  {
    k: 'inverno-jun',
    q: 'No Brasil, em que mês começa o inverno?',
    a: 'Junho',
    w: ['Dezembro', 'Setembro', 'Março'],
    hint: 'É o mês das festas juninas.',
    ex: 'No Brasil, o inverno começa por volta de 21 de junho.',
  },
  {
    k: 'norte-oposto',
    q: 'Quando é verão no Brasil, que estação é nos Estados Unidos?',
    a: 'Inverno',
    w: [['Verão também', 'f2-mundo-estacao-distancia'], 'Primavera'],
    hint: 'Os Estados Unidos ficam no norte do planeta; o Brasil, no sul.',
    ex: 'Os hemisférios têm estações opostas: verão no sul é inverno no norte.',
  },
  {
    k: 'dia-longo',
    q: 'No verão, como são os dias?',
    a: 'Mais longos que as noites',
    w: ['Mais curtos que as noites', 'Sempre iguais às noites'],
    hint: 'No verão ainda está claro na hora do jantar?',
    ex: 'No verão o Sol fica mais tempo no céu: os dias são mais longos que as noites.',
  },
  {
    k: 'equador',
    q: 'Em Belém, perto da linha do Equador, como são as estações?',
    a: 'Quase sem diferença de frio e calor',
    w: ['Com neve no inverno', 'Com um inverno muito frio'],
    hint: 'Perto do Equador o Sol fica alto o ano inteiro.',
    ex: 'Perto do Equador faz calor o ano todo; muda mais a quantidade de chuva.',
  },
  {
    k: 'bissexto',
    q: 'Quantos dias tem um ano bissexto?',
    a: '366',
    w: [['365', 'vizinho'], '360', '400'],
    hint: 'Ele ganha o dia 29 de fevereiro.',
    ex: 'A volta ao redor do Sol leva 365 dias e cerca de 6 horas; a cada 4 anos as sobras viram um dia a mais.',
  },
  {
    k: 'fases-lua',
    q: 'Quanto tempo a Lua leva para passar por todas as fases?',
    a: 'Cerca de um mês',
    w: ['Um dia', 'Um ano', 'Uma hora'],
    hint: 'Da lua cheia até a próxima lua cheia...',
    ex: 'O ciclo das fases (nova, crescente, cheia, minguante) dura cerca de 29 dias e meio.',
  },
  {
    k: 'sol-anda',
    q: 'Por que o Sol parece andar no céu durante o dia?',
    a: 'Porque a Terra está girando',
    w: ['Porque o vento empurra o Sol', 'Porque o Sol dá a volta na Terra todo dia'],
    hint: 'Num carrossel, parece que tudo em volta anda, mas é você que gira.',
    ex: 'Quem gira é a Terra: por isso o Sol parece atravessar o céu do leste para o oeste.',
  },
];

export const sistemaSolar: LearnGameDef = {
  id: 'sistema-solar',
  name: 'Sistema Solar',
  howTo: 'Responda e ponha os planetas em ordem, do mais perto ao mais longe do Sol.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'ceu',
  generate(level, rng, ctx) {
    if (level === 1)
      return quiz(rng, ctx, DIA_NOITE, {
        objective: 'cie-f2-movimentos-terra',
        prefix: 'sol:dia',
        visual: SKY,
      });
    if (level === 3) return quiz(rng, ctx, PLANET_FACTS, { objective: 'cie-f2-planetas', prefix: 'sol:pl' });
    if (level === 5)
      return quiz(rng, ctx, ESTACOES, { objective: 'cie-f2-movimentos-terra', prefix: 'sol:est', total: 4 });
    const n = level === 2 ? 4 : 6;
    const list = sampleInOrder(rng, PLANETS, n);
    return {
      mold: 'order',
      key: `sol:ordem:${list.map((p) => PLANETS.indexOf(p)).join('')}`,
      objective: 'cie-f2-planetas',
      prompt: 'Do mais perto ao mais longe do Sol ☀️',
      hint: 'Lembre: "Minha Vó Tem Muitas Joias, Só Usa No Natal".',
      explain: `☀️ → ${list.join(' → ')}`,
      pieces: list.map((p) => ({ text: p, emoji: PLANET_EMOJI[p] })),
    };
  },
};

// ------------------------------------------------------------------ Teia do Cerrado

type Being = { t: string; e: string; pl: string; plant?: boolean };
const B: Record<string, Being> = {
  capim: { t: 'Capim', e: '🌾', pl: 'o capim', plant: true },
  folhas: { t: 'Folhas', e: '🍃', pl: 'as folhas', plant: true },
  folhasSecas: { t: 'Folhas secas', e: '🍂', pl: 'as folhas secas', plant: true },
  sementes: { t: 'Sementes', e: '🌰', pl: 'as sementes', plant: true },
  flores: { t: 'Flores', e: '🌼', pl: 'as flores', plant: true },
  gafanhoto: { t: 'Gafanhoto', e: '🦗', pl: 'os gafanhotos' },
  calango: { t: 'Calango', e: '🦎', pl: 'os calangos' },
  seriema: { t: 'Seriema', e: '🐦', pl: 'as seriemas' },
  prea: { t: 'Preá', e: '🐹', pl: 'os preás' },
  lobo: { t: 'Lobo-guará', e: '🐺', pl: 'os lobos-guarás' },
  veado: { t: 'Veado-campeiro', e: '🦌', pl: 'os veados-campeiros' },
  oncaParda: { t: 'Onça-parda', e: '🐆', pl: 'as onças-pardas' },
  capivara: { t: 'Capivara', e: '🐾', pl: 'as capivaras' },
  oncaPintada: { t: 'Onça-pintada', e: '🐆', pl: 'as onças-pintadas' },
  cupim: { t: 'Cupim', e: '🐜', pl: 'os cupins' },
  tamandua: { t: 'Tamanduá-bandeira', e: '🐾', pl: 'os tamanduás' },
  rato: { t: 'Rato-do-mato', e: '🐭', pl: 'os ratos-do-mato' },
  cobra: { t: 'Cobra', e: '🐍', pl: 'as cobras' },
  abelha: { t: 'Abelha', e: '🐝', pl: 'as abelhas' },
  bemtevi: { t: 'Bem-te-vi', e: '🐤', pl: 'os bem-te-vis' },
  gaviao: { t: 'Gavião', e: '🦅', pl: 'os gaviões' },
  lagarta: { t: 'Lagarta', e: '🐛', pl: 'as lagartas' },
  sapo: { t: 'Sapo', e: '🐸', pl: 'os sapos' },
  aranha: { t: 'Aranha', e: '🕷️', pl: 'as aranhas' },
};

/** Cadeias do Cerrado (cada um é comido pelo seguinte). */
const CHAINS: string[][] = [
  ['capim', 'gafanhoto', 'calango', 'seriema'],
  ['capim', 'gafanhoto', 'seriema'],
  ['capim', 'prea', 'lobo'],
  ['capim', 'veado', 'oncaParda'],
  ['capim', 'capivara', 'oncaPintada'],
  ['folhasSecas', 'cupim', 'tamandua', 'oncaPintada'],
  ['sementes', 'rato', 'cobra', 'seriema'],
  ['flores', 'abelha', 'bemtevi', 'gaviao'],
  ['folhas', 'lagarta', 'bemtevi', 'gaviao'],
  ['capim', 'gafanhoto', 'sapo', 'cobra', 'gaviao'],
  ['capim', 'gafanhoto', 'aranha', 'bemtevi', 'gaviao'],
];
const HERBIVORES = ['capivara', 'veado', 'prea'];

function windows(len: number): string[][] {
  const out: string[][] = [];
  for (const c of CHAINS)
    for (let i = 0; i + len <= c.length; i++) {
      const w = c.slice(i, i + len);
      if (!out.some((o) => o.join() === w.join())) out.push(w);
    }
  return out;
}
const WIN3 = windows(3);
const WIN4 = windows(4);
const opt = (id: string, error?: string): Option => ({ emoji: B[id].e, text: B[id].t, error });

const TEIA_FACTS: Fact[] = [
  {
    k: 'produtor',
    q: 'Quem faz o próprio alimento usando a luz do Sol?',
    a: 'As plantas, como o capim',
    w: [['O gafanhoto', 'f2-mundo-teia-sentido'], 'A seriema', 'A onça-pintada'],
    hint: 'É quem fica no começo de toda cadeia.',
    ex: 'As plantas são produtoras: com luz do Sol, água e gás carbônico fazem o próprio alimento.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'energia',
    q: 'De onde vem a energia de todas as cadeias alimentares?',
    a: 'Do Sol',
    w: ['Da água', 'Do solo', 'Da onça'],
    hint: 'As plantas precisam dele para fazer o alimento.',
    ex: 'A energia começa no Sol, passa para as plantas e delas para os bichos.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'decompositores',
    q: 'Quem transforma restos de plantas e de bichos mortos em adubo?',
    a: 'Fungos e bactérias',
    w: ['As onças', 'Os gafanhotos', 'As seriemas'],
    hint: 'São seres bem pequenos; alguns aparecem como bolor.',
    ex: 'Fungos e bactérias são decompositores: devolvem ao solo o que as plantas usam.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'seta',
    q: 'Na cadeia "capim → gafanhoto", o que a seta quer dizer?',
    a: 'O capim é comido pelo gafanhoto',
    w: [['O gafanhoto é comido pelo capim', 'f2-mundo-teia-sentido'], 'O capim e o gafanhoto são amigos'],
    hint: 'A seta mostra para onde vai a energia do alimento.',
    ex: 'A seta aponta para quem come: a energia do capim passa para o gafanhoto.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'lobeira',
    q: 'Que fruta do Cerrado é uma das comidas preferidas do lobo-guará?',
    a: 'A fruta-do-lobo (lobeira)',
    w: ['A maçã', 'A uva', 'O morango'],
    hint: 'O nome da fruta já tem o nome do bicho.',
    ex: 'O lobo-guará come frutos, como a lobeira, e pequenos bichos; e espalha as sementes.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'onivoro',
    q: 'O lobo-guará come frutas e também pequenos bichos. Ele é...',
    a: 'Onívoro',
    w: ['Herbívoro', 'Carnívoro'],
    hint: '"Oni" quer dizer "de tudo".',
    ex: 'Quem come plantas e bichos é onívoro, como o lobo-guará (e a gente).',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'herbivoro',
    q: 'A capivara só come plantas. Ela é...',
    a: 'Herbívora',
    w: ['Carnívora', 'Onívora'],
    hint: '"Herba" quer dizer erva, planta.',
    ex: 'Quem só come plantas é herbívoro.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'tamandua',
    q: 'Qual é a comida principal do tamanduá-bandeira?',
    a: 'Formigas e cupins',
    w: ['Capim', 'Frutas', 'Peixes'],
    hint: 'Ele tem uma língua comprida e grudenta.',
    ex: 'O tamanduá-bandeira come milhares de formigas e cupins por dia com a língua comprida.',
    o: 'cie-f2-cadeia-alimentar',
  },
  {
    k: 'topo',
    q: 'Qual destes, quando adulto, quase não é caçado por outro bicho no Cerrado?',
    a: 'A onça-pintada',
    w: ['O gafanhoto', 'O preá', 'O calango'],
    hint: 'É o maior predador do Brasil.',
    ex: 'A onça-pintada fica no topo da cadeia: é predadora, quase nunca presa.',
    o: 'cie-f2-cadeia-alimentar',
  },
];

/** "os calangos" → "calangos"; plural = verbo no plural. */
const bare = (id: string) => B[id].pl.replace(/^(os|as|o|a) /, '');
const plural = (id: string) => /^(os|as) /.test(B[id].pl);
const vb = (id: string, sing: string, pl: string) => (plural(id) ? pl : sing);
/** "comido" concordando com o ser vivo (comido, comida, comidos, comidas). */
const comido = (id: string) => `comid${/^as? /.test(B[id].pl) ? 'a' : 'o'}${plural(id) ? 's' : ''}`;

function teiaEfeito(rng: () => number, cascade: boolean): ChoiceItem {
  const chain = pick(rng, CHAINS);
  if (cascade) {
    // some o predador do topo: a presa aumenta e come mais quem está antes dela
    const top = chain[chain.length - 1];
    const prey = chain[chain.length - 2];
    const food = chain[chain.length - 3];
    const { options, answer } = choices(
      rng,
      { text: `${vb(food, 'Diminui', 'Diminuem')}: sobram mais ${bare(prey)} comendo` },
      [
        { text: vb(food, 'Aumenta também', 'Aumentam também'), error: 'f2-mundo-teia-efeito' },
        { text: 'Nada muda', error: 'f2-mundo-teia-efeito' },
      ],
      3,
    );
    return {
      mold: 'choice',
      key: `teia:cascata:${top}:${prey}`,
      objective: 'cie-f2-equilibrio-teia',
      prompt: `Se ${B[top].pl} sumirem, o que acontece com ${B[food].pl}?`,
      hint: `Primeiro pense: o que acontece com ${B[prey].pl}?`,
      explain: `Sem ${B[top].pl}, ${B[prey].pl} aumentam e comem mais ${bare(food)}.`,
      options,
      answer,
    };
  }
  const i = int(rng, 1, chain.length - 2);
  const gone = chain[i];
  const askPredator = rng() < 0.5;
  const other = askPredator ? chain[i + 1] : chain[i - 1];
  const right = askPredator
    ? 'Ficam com menos comida'
    : `${vb(other, 'É', 'São')} menos ${comido(other)} e ${vb(other, 'pode', 'podem')} aumentar`;
  const wrong: Option[] = askPredator
    ? [
        { text: 'Ficam com mais comida', error: 'f2-mundo-teia-sentido' },
        { text: 'Nada muda', error: 'f2-mundo-teia-efeito' },
      ]
    : [
        {
          text: `${vb(other, 'É', 'São')} mais ${comido(other)} e ${vb(other, 'diminui', 'diminuem')}`,
          error: 'f2-mundo-teia-sentido',
        },
        { text: 'Nada muda', error: 'f2-mundo-teia-efeito' },
      ];
  const { options, answer } = choices(rng, { text: right }, wrong, 3);
  return {
    mold: 'choice',
    key: `teia:some:${gone}:${other}`,
    objective: 'cie-f2-equilibrio-teia',
    prompt: `Se ${B[gone].pl} sumirem, o que acontece com ${B[other].pl}?`,
    hint: askPredator
      ? `Lembre: ${bare(other)} comem ${bare(gone)}.`
      : `Lembre: ${bare(gone)} comem ${bare(other)}.`,
    explain: askPredator
      ? `${B[other].t} perde uma das suas comidas.`
      : `Sem ${B[gone].pl}, ${B[other].pl} ${vb(other, 'deixa', 'deixam')} de ser tão ${comido(other)} e ${vb(other, 'tende', 'tendem')} a aumentar.`,
    options,
    answer,
  };
}

export const teiaDoCerrado: LearnGameDef = {
  id: 'teia-do-cerrado',
  name: 'Teia do Cerrado',
  howTo: 'Monte quem come quem no Cerrado e descubra o que muda quando um bicho some.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cerrado',
  generate(level, rng, ctx) {
    if (level === 1) {
      const chain = pick(rng, CHAINS);
      const i = int(rng, 1, chain.length - 1);
      const askEater = rng() < 0.5 && i < chain.length - 1;
      const who = chain[i];
      if (askEater) {
        const eater = chain[i + 1];
        const herb = pick(
          rng,
          HERBIVORES.filter((h) => h !== who && h !== eater),
        );
        const { options, answer } = choices(
          rng,
          opt(eater),
          [opt(chain[i - 1], 'f2-mundo-teia-sentido'), opt(herb)],
          3,
        );
        return {
          mold: 'choice',
          key: `teia:come:${who}:${eater}`,
          objective: 'cie-f2-cadeia-alimentar',
          prompt: `No Cerrado, quem come ${B[who].pl}?`,
          visual: { kind: 'big', text: B[who].e },
          hint: 'Procure um bicho maior que caça ou come esse ser vivo.',
          explain: `${B[eater].t} come ${B[who].pl}: ${B[who].t} → ${B[eater].t}.`,
          options,
          answer,
        };
      }
      const food = chain[i - 1];
      const tops = shuffle(
        rng,
        ['oncaPintada', 'gaviao', 'oncaParda'].filter((t) => !chain.includes(t)),
      );
      const wrong = [
        ...(i + 1 < chain.length ? [opt(chain[i + 1], 'f2-mundo-teia-sentido')] : []),
        ...tops.map((t) => opt(t)),
      ];
      const { options, answer } = choices(rng, opt(food), wrong, 3);
      return {
        mold: 'choice',
        key: `teia:comida:${who}:${food}`,
        objective: 'cie-f2-cadeia-alimentar',
        prompt: `No Cerrado, o que ${B[who].pl} comem?`,
        visual: { kind: 'big', text: B[who].e },
        hint: 'Procure algo menor, que vem antes na cadeia.',
        explain: `${B[who].t} come ${B[food].pl}: ${B[food].t} → ${B[who].t}.`,
        options,
        answer,
      };
    }
    if (level === 2 || level === 3) {
      const w = fresh(rng, level === 2 ? WIN3 : WIN4, ctx, (x) => `teia:cadeia:${x.join('-')}`);
      return {
        mold: 'order',
        key: `teia:cadeia:${w.join('-')}`,
        objective: 'cie-f2-cadeia-alimentar',
        prompt: 'Monte a cadeia: quem é comido vem antes.',
        hint: 'Comece pela planta, que faz o próprio alimento com a luz do Sol.',
        explain: w.map((x) => B[x].t).join(' → '),
        pieces: w.map((x) => opt(x)),
      };
    }
    if (level === 4) return teiaEfeito(rng, false);
    if (rng() < 0.45) return teiaEfeito(rng, true);
    return quiz(rng, ctx, TEIA_FACTS, { objective: 'cie-f2-cadeia-alimentar', prefix: 'teia:fato' });
  },
};

// ------------------------------------------------------------------ Ciclo da Água

const EV: [string, string] = ['Evaporação', 'f2-mundo-evaporacao-condensacao'];
const CO: [string, string] = ['Condensação', 'f2-mundo-evaporacao-condensacao'];

const CICLO_NOMES: Fact[] = [
  {
    k: 'evap',
    q: 'O Sol esquenta a água do mar e ela vira vapor. Como se chama isso?',
    a: 'Evaporação',
    w: [CO, 'Precipitação'],
    hint: 'O líquido vira gás e sobe.',
    ex: 'Evaporação: a água líquida esquenta e vira vapor.',
    v: { kind: 'big', text: '☀️🌊♨️' },
  },
  {
    k: 'cond',
    q: 'O vapor sobe, esfria e vira gotinhas que formam as nuvens. Como se chama isso?',
    a: 'Condensação',
    w: [EV, 'Precipitação'],
    hint: 'O gás esfria e volta a ser líquido.',
    ex: 'Condensação: o vapor esfria e vira gotinhas de água.',
    v: { kind: 'big', text: '♨️❄️☁️' },
  },
  {
    k: 'prec',
    q: 'As gotas das nuvens ficam pesadas e caem. Como se chama isso?',
    a: 'Precipitação',
    w: ['Evaporação', 'Condensação'],
    hint: 'É a chuva (ou o granizo) caindo.',
    ex: 'Precipitação: a água cai das nuvens como chuva, granizo ou neve.',
    v: { kind: 'big', text: '☁️🌧️' },
  },
  {
    k: 'infil',
    q: 'A água da chuva entra no chão e chega à água subterrânea. Como se chama isso?',
    a: 'Infiltração',
    w: ['Evaporação', 'Condensação'],
    hint: 'A água "se infiltra" entre os grãos de terra.',
    ex: 'Infiltração: a água entra no solo e abastece a água debaixo da terra e as nascentes.',
    v: { kind: 'big', text: '🌧️🟫💧' },
  },
  {
    k: 'transp',
    q: 'As plantas soltam vapor de água pelas folhas. Como se chama isso?',
    a: 'Transpiração',
    w: ['Precipitação', 'Infiltração'],
    hint: 'A gente também solta água pela pele quando sua.',
    ex: 'Transpiração: as folhas liberam vapor de água para o ar.',
    v: { kind: 'big', text: '🌳🍃♨️' },
  },
  {
    k: 'granizo',
    q: 'Pedrinhas de gelo caindo das nuvens são...',
    a: 'Granizo, um tipo de precipitação',
    w: [['Vapor, um tipo de evaporação', 'f2-mundo-evaporacao-condensacao'], 'Orvalho, que sobe do chão'],
    hint: 'É água que cai das nuvens, só que congelada.',
    ex: 'Granizo é precipitação em forma de gelo.',
    v: { kind: 'big', text: '☁️🧊' },
  },
  {
    k: 'escoa',
    q: 'A chuva escorre pelo chão e pelas ruas até chegar aos rios. Como se chama isso?',
    a: 'Escoamento',
    w: ['Condensação', 'Evaporação'],
    hint: 'A água "escorre" por cima do chão.',
    ex: 'Escoamento: a água corre pela superfície até os rios, lagos e mares.',
    v: { kind: 'big', text: '🌧️🛣️🏞️' },
  },
  {
    k: 'neve',
    q: 'Em lugares muito frios, a água cai das nuvens em flocos de gelo. É a...',
    a: 'Neve, um tipo de precipitação',
    w: [['Neblina, um tipo de evaporação', 'f2-mundo-evaporacao-condensacao'], 'Infiltração'],
    hint: 'Também cai das nuvens, como a chuva.',
    ex: 'A neve é precipitação em forma de cristais de gelo.',
    v: { kind: 'big', text: '☁️❄️' },
  },
  {
    k: 'neblina',
    q: 'Numa manhã fria, uma "nuvem" baixinha cobre a rua. O que aconteceu?',
    a: 'O vapor condensou perto do chão: é a neblina',
    w: [['A água da rua evaporou e virou fumaça', 'f2-mundo-evaporacao-condensacao'], 'Começou a nevar'],
    hint: 'É como uma nuvem encostada no chão.',
    ex: 'A neblina é feita de gotinhas: vapor que condensou no ar frio perto do chão.',
    v: { kind: 'big', text: '🌫️🏘️' },
  },
];

const CICLO_CASA: Fact[] = [
  {
    k: 'varal',
    q: 'A roupa molhada secou no varal. Para onde foi a água?',
    a: 'Evaporou e foi para o ar',
    w: [['Condensou na roupa', 'f2-mundo-evaporacao-condensacao'], 'Virou gelo'],
    hint: 'O sol e o vento ajudam a água a virar vapor.',
    ex: 'A água da roupa evaporou: virou vapor e foi para o ar.',
    v: { kind: 'big', text: '👕☀️' },
  },
  {
    k: 'copo',
    q: 'Apareceram gotinhas por fora do copo de água gelada. De onde vieram?',
    a: 'Do vapor do ar, que condensou no copo frio',
    w: [['A água do copo evaporou', 'f2-mundo-evaporacao-condensacao'], 'A água vazou pelo vidro'],
    hint: 'O ar à nossa volta tem vapor de água invisível.',
    ex: 'O vapor do ar encostou no copo frio, esfriou e virou gotinhas: condensação.',
    v: { kind: 'big', text: '🥤🧊💧' },
  },
  {
    k: 'espelho',
    q: 'Depois do banho quente, o espelho fica embaçado. Por quê?',
    a: 'O vapor do banho condensou no espelho frio',
    w: [['A água do espelho evaporou', 'f2-mundo-evaporacao-condensacao'], 'O espelho ficou sujo'],
    hint: 'O vapor quente encostou numa superfície fria.',
    ex: 'O vapor do chuveiro esfriou no espelho e virou gotinhas: condensação.',
    v: { kind: 'big', text: '🚿🪞' },
  },
  {
    k: 'poca',
    q: 'Uma poça de água sumiu num dia de sol. Para onde foi a água?',
    a: 'Evaporou e foi para o ar',
    w: ['Sumiu para sempre', ['Condensou no chão', 'f2-mundo-evaporacao-condensacao']],
    hint: 'A água não some: ela muda de estado.',
    ex: 'O calor do sol fez a água da poça evaporar.',
    v: { kind: 'big', text: '☀️💧' },
  },
  {
    k: 'tampa',
    q: 'Aparecem gotas na tampa da panela com água fervendo. Por quê?',
    a: 'O vapor esfriou na tampa e condensou',
    w: [['A tampa evaporou água', 'f2-mundo-evaporacao-condensacao'], 'A tampa estava molhada antes'],
    hint: 'O vapor sobe e encontra a tampa, mais fria.',
    ex: 'A água ferve e vira vapor; o vapor esfria na tampa e vira gotas.',
    v: { kind: 'big', text: '🍲♨️' },
  },
  {
    k: 'orvalho',
    q: 'De manhã, a grama está molhada sem ter chovido. O que aconteceu?',
    a: 'O vapor do ar condensou na grama fria da noite',
    w: [['A grama evaporou água', 'f2-mundo-evaporacao-condensacao'], 'Choveu escondido'],
    hint: 'Esse molhadinho da manhã se chama orvalho.',
    ex: 'À noite a grama esfria e o vapor do ar condensa nela: é o orvalho.',
    v: { kind: 'big', text: '🌱💧🌅' },
  },
  {
    k: 'bafo',
    q: 'Você sopra num vidro frio e ele embaça. Por quê?',
    a: 'O vapor do seu hálito condensou no vidro',
    w: [['O vidro evaporou', 'f2-mundo-evaporacao-condensacao'], 'O sopro sujou o vidro'],
    hint: 'O ar que sai da boca é quentinho e úmido.',
    ex: 'O hálito tem vapor de água; no vidro frio ele vira gotinhas.',
    v: { kind: 'big', text: '😮‍💨🪟' },
  },
  {
    k: 'gelo',
    q: 'O gelo fora do congelador vira água. Como se chama isso?',
    a: 'Derretimento (fusão)',
    w: ['Evaporação', 'Condensação'],
    hint: 'O sólido vira líquido.',
    ex: 'Derreter (fusão): o gelo, sólido, vira água líquida.',
    v: { kind: 'big', text: '🧊➡️💧' },
  },
  {
    k: 'congelar',
    q: 'A água no congelador vira gelo. Como se chama isso?',
    a: 'Solidificação',
    w: ['Evaporação', 'Condensação'],
    hint: 'O líquido vira sólido.',
    ex: 'Solidificação: a água esfria muito e vira gelo.',
    v: { kind: 'big', text: '💧➡️🧊' },
  },
];

const CICLO_SEQ: string[][] = [
  [
    '☀️ O Sol esquenta a água do mar',
    '♨️ A água evapora e sobe',
    '☁️ O vapor esfria e forma nuvens',
    '🌧️ As gotas caem como chuva',
    '🏞️ A água corre pelos rios até o mar',
  ],
  [
    '🌧️ Chove no campo',
    '🟫 A água infiltra no solo',
    '💧 Ela brota numa nascente',
    '🏞️ A nascente forma um rio',
    '🌊 O rio chega ao mar',
  ],
  [
    '🌧️ Chove na floresta',
    '🌳 As raízes puxam a água do solo',
    '🍃 As folhas soltam vapor',
    '☁️ O vapor forma nuvens',
    '🌦️ Chove de novo, mais longe',
  ],
  [
    '🌧️ A chuva forma uma poça',
    '☀️ O Sol esquenta a poça',
    '♨️ A água da poça evapora',
    '☁️ O vapor sobe e esfria',
    '💧 Viram gotinhas numa nuvem',
  ],
  [
    '🧊 Água gelada num copo',
    '🌬️ O ar em volta tem vapor',
    '❄️ O vapor encosta no copo e esfria',
    '💧 Aparecem gotinhas por fora',
  ],
];

const CICLO_ESTADOS: Fact[] = [
  {
    k: 'rapido',
    q: 'O que faz a água evaporar mais rápido?',
    a: 'Calor e vento',
    w: ['Frio e sombra', 'Escuro e frio'],
    hint: 'Onde a roupa seca mais rápido?',
    ex: 'O calor dá energia para a água virar vapor; o vento leva o vapor embora.',
  },
  {
    k: 'esfriar',
    q: 'Para o vapor virar gotinha de água, ele precisa...',
    a: 'Esfriar',
    w: [['Esquentar', 'f2-mundo-evaporacao-condensacao'], 'Ficar parado no escuro'],
    hint: 'Pense no copo gelado.',
    ex: 'Condensação acontece quando o vapor perde calor e esfria.',
  },
  {
    k: 'nuvem',
    q: 'Do que são feitas as nuvens?',
    a: 'De gotinhas de água e cristais de gelo',
    w: [['Só de vapor invisível', 'f2-mundo-evaporacao-condensacao'], 'De fumaça'],
    hint: 'Se fossem só vapor, não daria para ver.',
    ex: 'As nuvens são milhões de gotinhas (ou cristais de gelo) tão leves que flutuam.',
  },
  {
    k: 'doce',
    q: 'A chuva vem da água do mar. Por que ela não é salgada?',
    a: 'Na evaporação, o sal fica no mar',
    w: ['A nuvem filtra o sal', 'Ela é salgada, mas não dá para sentir'],
    hint: 'Pense no sal que sobra quando a água ferve até secar.',
    ex: 'Só a água evapora; o sal fica para trás. Por isso a chuva é doce.',
  },
  {
    k: 'acaba',
    q: 'A água do planeta acaba quando a gente usa?',
    a: 'Não some, ela circula; mas a água limpa pode faltar',
    w: ['Sim, cada gota usada desaparece', 'Não, e nunca vai faltar água limpa'],
    hint: 'A água dá voltas: rio, nuvem, chuva...',
    ex: 'A água circula no ciclo, mas a água limpa e doce é pouca e precisa de cuidado.',
  },
  {
    k: 'estado-gelo',
    q: 'Em que estado está a água do gelo?',
    a: 'Sólido',
    w: ['Líquido', 'Gasoso'],
    hint: 'O gelo tem forma própria.',
    ex: 'Gelo é água no estado sólido; vapor é gasoso; a água da torneira é líquida.',
  },
  {
    k: 'estado-vapor',
    q: 'Em que estado está o vapor de água?',
    a: 'Gasoso',
    w: ['Sólido', 'Líquido'],
    hint: 'Ele se espalha pelo ar e não dá para pegar.',
    ex: 'O vapor de água é a água no estado gasoso.',
  },
  {
    k: 'oceanos',
    q: 'Onde está quase toda a água da Terra?',
    a: 'Nos oceanos, salgada',
    w: ['Nos rios', 'Nas nuvens', 'Nas geleiras'],
    hint: 'Olhe o globo: que cor ocupa mais espaço?',
    ex: 'Quase toda a água do planeta (cerca de 97 %) está nos oceanos.',
  },
];

const CICLO_PLANTAS: Fact[] = [
  {
    k: 'rios-voadores',
    q: 'O que são os "rios voadores" da Amazônia?',
    a: 'Vapor que a floresta solta e o vento leva, virando chuva longe',
    w: ['Rios que passam por cima das pontes', 'Aviões que levam água'],
    hint: 'As árvores transpiram muito vapor.',
    ex: 'A floresta solta muito vapor; o vento leva essa umidade, que vira chuva em outras regiões.',
  },
  {
    k: 'mata-ciliar',
    q: 'Para que serve a mata na beira dos rios (mata ciliar)?',
    a: 'Protege as margens e segura a terra',
    w: ['Deixa o rio salgado', 'Faz o rio secar'],
    hint: 'Ela é como os cílios que protegem os olhos.',
    ex: 'As raízes da mata ciliar seguram a terra e evitam que ela caia no rio.',
  },
  {
    k: 'infiltrar',
    q: 'Onde a chuva entra melhor no solo?',
    a: 'Num terreno com plantas e folhas',
    w: ['Num chão de cimento', 'Num terreno sem nenhuma planta'],
    hint: 'As raízes abrem caminhos na terra.',
    ex: 'Plantas e folhas seguram a água e ajudam a chuva a infiltrar no solo.',
  },
  {
    k: 'desmatar',
    q: 'Se uma floresta grande for derrubada, o que pode acontecer com a chuva?',
    a: 'Pode chover menos na região',
    w: ['Vai chover mais', 'Nada muda'],
    hint: 'Sem árvores, menos vapor sobe para formar nuvens.',
    ex: 'As árvores devolvem vapor ao ar; sem elas, forma-se menos chuva.',
  },
  {
    k: 'erosao',
    q: 'O que acontece com um morro sem plantas quando chove forte?',
    a: 'A terra escorre e o morro pode desbarrancar',
    w: ['Nada: a chuva só molha', 'O morro cresce'],
    hint: 'Sem raízes, o que segura a terra?',
    ex: 'Sem plantas, a chuva leva a terra (erosão) e o morro pode deslizar.',
  },
  {
    k: 'berco',
    q: 'Por que o Cerrado é chamado de "berço das águas"?',
    a: 'Nele nascem rios importantes do Brasil',
    w: ['Porque chove lá o ano todo', 'Porque fica perto do mar'],
    hint: 'Berço é onde algo nasce.',
    ex: 'O Cerrado guarda água no solo e nele nascem rios de várias regiões do Brasil.',
  },
  {
    k: 'assoreamento',
    q: 'A terra que cai no rio sem mata na beira deixa o rio...',
    a: 'Mais raso',
    w: ['Mais fundo', 'Mais limpo'],
    hint: 'A terra vai se acumulando no fundo.',
    ex: 'A terra se junta no fundo e o rio fica raso: é o assoreamento.',
  },
  {
    k: 'economizar',
    q: 'Qual atitude ajuda a não faltar água limpa?',
    a: 'Fechar a torneira ao escovar os dentes',
    w: ['Lavar a calçada com mangueira', 'Jogar lixo no rio'],
    hint: 'Qual delas gasta menos água e não suja?',
    ex: 'Economizar e não poluir ajudam a ter água limpa para todos.',
  },
];

export const cicloDaAgua: LearnGameDef = {
  id: 'ciclo-da-agua',
  name: 'Ciclo da Água',
  howTo: 'Siga a água: evapora, vira nuvem, chove e volta. Responda e ponha em ordem.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'ceu',
  generate(level, rng, ctx) {
    if (level === 1)
      return quiz(rng, ctx, CICLO_NOMES, { objective: 'cie-f2-ciclo-agua', prefix: 'agua:nome' });
    if (level === 2)
      return quiz(rng, ctx, CICLO_CASA, { objective: 'cie-f2-ciclo-agua', prefix: 'agua:casa' });
    if (level === 4)
      return quiz(rng, ctx, CICLO_ESTADOS, { objective: 'cie-f2-ciclo-agua', prefix: 'agua:est' });
    if (level === 5)
      return quiz(rng, ctx, CICLO_PLANTAS, { objective: 'cie-f2-vegetacao-agua', prefix: 'agua:planta' });
    const s = int(rng, 0, CICLO_SEQ.length - 1);
    const steps = sampleInOrder(rng, CICLO_SEQ[s], 4);
    return {
      mold: 'order',
      key: `agua:ordem:${s}:${steps.map((x) => CICLO_SEQ[s].indexOf(x)).join('')}`,
      objective: s === 2 ? 'cie-f2-vegetacao-agua' : 'cie-f2-ciclo-agua',
      prompt: 'Ponha o caminho da água em ordem.',
      hint: 'O que precisa acontecer antes para o próximo passo existir?',
      explain: steps.join(' → '),
      pieces: steps.map((t) => ({ text: t })),
    };
  },
};

// ------------------------------------------------------------------ Corpo por Dentro

type Organ = { t: string; e?: string; f: string; s: string };
const SYSTEMS: Record<string, { t: string; e: string }> = {
  dig: { t: 'Digestório', e: '🍽️' },
  resp: { t: 'Respiratório', e: '🌬️' },
  circ: { t: 'Circulatório', e: '🩸' },
  nerv: { t: 'Nervoso', e: '⚡' },
  uri: { t: 'Urinário', e: '🚽' },
  loc: { t: 'Locomotor', e: '🏃' },
};
const ORGANS: Organ[] = [
  { t: 'Coração', e: '🫀', f: 'Bombeia o sangue para o corpo todo', s: 'circ' },
  { t: 'Pulmões', e: '🫁', f: 'Trocam gás carbônico por oxigênio', s: 'resp' },
  { t: 'Cérebro', e: '🧠', f: 'Comanda o corpo, pensa e lembra', s: 'nerv' },
  { t: 'Dentes', e: '🦷', f: 'Cortam e trituram a comida', s: 'dig' },
  { t: 'Ossos', e: '🦴', f: 'Sustentam e protegem o corpo', s: 'loc' },
  { t: 'Músculos', e: '💪', f: 'Movimentam o corpo', s: 'loc' },
  { t: 'Língua', e: '👅', f: 'Sente o gosto e ajuda a engolir', s: 'dig' },
  { t: 'Nariz', e: '👃', f: 'Filtra, aquece e umedece o ar', s: 'resp' },
  { t: 'Sangue', e: '🩸', f: 'Leva oxigênio e nutrientes pelo corpo', s: 'circ' },
  { t: 'Estômago', f: 'Digere a comida com o suco gástrico', s: 'dig' },
  { t: 'Intestino delgado', f: 'Absorve os nutrientes da comida', s: 'dig' },
  { t: 'Intestino grosso', f: 'Absorve água e forma as fezes', s: 'dig' },
  { t: 'Rins', f: 'Filtram o sangue e fazem a urina', s: 'uri' },
  { t: 'Bexiga', f: 'Guarda a urina até a hora do xixi', s: 'uri' },
  { t: 'Fígado', f: 'Produz a bile, que ajuda a digerir gordura', s: 'dig' },
  { t: 'Esôfago', f: 'Leva a comida da boca ao estômago', s: 'dig' },
  { t: 'Traqueia', f: 'Leva o ar até os pulmões', s: 'resp' },
  { t: 'Nervos', f: 'Levam mensagens entre o cérebro e o corpo', s: 'nerv' },
  { t: 'Vasos sanguíneos', f: 'São os canos por onde o sangue passa', s: 'circ' },
  { t: 'Medula espinal', f: 'Liga o cérebro ao corpo por dentro da coluna', s: 'nerv' },
  { t: 'Ureteres', f: 'Levam a urina dos rins até a bexiga', s: 'uri' },
  { t: 'Articulações', f: 'Juntam os ossos e deixam dobrar', s: 'loc' },
];

const PATHS: { t: string; o: string; steps: string[] }[] = [
  {
    t: 'Caminho da comida',
    o: 'cie-f2-orgaos',
    steps: ['👄 Boca', 'Esôfago', 'Estômago', 'Intestino delgado', 'Intestino grosso'],
  },
  {
    t: 'Caminho do ar',
    o: 'cie-f2-orgaos',
    steps: ['👃 Nariz', 'Faringe', 'Laringe', 'Traqueia', 'Brônquios', '🫁 Pulmões'],
  },
  { t: 'Caminho da urina', o: 'cie-f2-orgaos', steps: ['Rins', 'Ureteres', 'Bexiga', 'Uretra'] },
  {
    t: 'Caminho do oxigênio',
    o: 'cie-f2-circulacao',
    steps: [
      '👃 O ar entra pelo nariz',
      '🫁 Chega aos pulmões',
      '🩸 Passa para o sangue',
      '🫀 O coração bombeia o sangue',
      '💪 O oxigênio chega aos músculos',
    ],
  },
  {
    t: 'Caminho dos nutrientes',
    o: 'cie-f2-circulacao',
    steps: [
      '🦷 A boca mastiga',
      'O estômago digere',
      'O intestino delgado absorve',
      '🩸 O sangue leva os nutrientes',
      'As células do corpo usam',
    ],
  },
  {
    t: 'Mão na panela quente',
    o: 'cie-f2-orgaos',
    steps: [
      '✋ A mão encosta na panela quente',
      '⚡ Os nervos levam o aviso',
      'A medula espinal responde',
      '💪 Os músculos puxam a mão',
    ],
  },
];

const CORPO_FACTS: Fact[] = [
  {
    k: 'corrida',
    q: 'Por que o coração bate mais rápido quando você corre?',
    a: 'Os músculos precisam de mais oxigênio',
    w: ['Para esquentar o sangue', 'Porque o coração fica com medo'],
    hint: 'Quem está trabalhando mais na corrida?',
    ex: 'Os músculos gastam mais energia; o coração bate rápido para levar mais oxigênio a eles.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'oxigenio',
    q: 'Como o oxigênio do ar chega até os músculos?',
    a: 'Pelos pulmões e depois pelo sangue',
    w: [['Pelo estômago, junto com a comida', 'f2-mundo-orgao-sistema'], 'Direto pela pele'],
    hint: 'Respirar e circular trabalham juntos.',
    ex: 'Nos pulmões o oxigênio passa para o sangue, e o coração bombeia esse sangue até os músculos.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'nutrientes',
    q: 'O que o sangue leva do intestino para o corpo?',
    a: 'Os nutrientes da comida',
    w: ['As fezes', ['O ar que respiramos', 'f2-mundo-orgao-sistema']],
    hint: 'O intestino delgado absorve o que a comida tem de bom.',
    ex: 'O intestino delgado absorve os nutrientes e o sangue os leva para todas as células.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'rins',
    q: 'Quem limpa o sangue, tirando restos que viram urina?',
    a: 'Os rins',
    w: ['O coração', ['O estômago', 'f2-mundo-orgao-sistema']],
    hint: 'São dois órgãos em forma de feijão nas costas.',
    ex: 'Os rins filtram o sangue; os restos e o excesso de água viram urina.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'juntos',
    q: 'Por que digestão e respiração trabalham juntas?',
    a: 'O corpo precisa de nutrientes e de oxigênio para ter energia',
    w: ['Porque os dois ficam na barriga', ['Porque a comida vai para os pulmões', 'f2-mundo-orgao-sistema']],
    hint: 'O que as células precisam para fazer energia?',
    ex: 'As células usam os nutrientes da comida e o oxigênio do ar para produzir energia.',
    o: 'cie-f2-orgaos',
  },
  {
    k: 'gas-carbonico',
    q: 'O que o sangue leva de volta aos pulmões para ser solto no ar?',
    a: 'Gás carbônico',
    w: [['Oxigênio', 'f2-mundo-orgao-sistema'], 'Nutrientes'],
    hint: 'É o que sai quando a gente expira.',
    ex: 'O sangue traz o gás carbônico das células; os pulmões o soltam quando expiramos.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'arteria',
    q: 'Que vaso leva o sangue do coração para o corpo?',
    a: 'Artéria',
    w: [['Veia', 'f2-mundo-orgao-sistema'], 'Nervo'],
    hint: 'As veias trazem o sangue de volta ao coração.',
    ex: 'Artérias levam o sangue do coração para o corpo; veias trazem de volta.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'boca',
    q: 'Onde começa a digestão?',
    a: 'Na boca',
    w: [['No estômago', 'f2-mundo-orgao-sistema'], 'No intestino'],
    hint: 'A saliva já começa a trabalhar.',
    ex: 'A digestão começa na boca: os dentes trituram e a saliva começa a digerir.',
    o: 'cie-f2-orgaos',
  },
  {
    k: 'globulo-branco',
    q: 'Para que servem os glóbulos brancos do sangue?',
    a: 'Defender o corpo de micróbios',
    w: [['Levar oxigênio', 'f2-mundo-orgao-sistema'], 'Deixar o sangue vermelho'],
    hint: 'São os "soldados" do corpo.',
    ex: 'Glóbulos brancos defendem o corpo; os vermelhos levam o oxigênio.',
    o: 'cie-f2-circulacao',
  },
  {
    k: 'respirar',
    q: 'Para que serve respirar?',
    a: 'Levar oxigênio às células e tirar o gás carbônico',
    w: ['Esfriar a barriga', ['Encher o estômago de ar', 'f2-mundo-orgao-sistema']],
    hint: 'O que entra e o que sai quando a gente respira?',
    ex: 'Inspiramos oxigênio, que vai para as células; expiramos gás carbônico.',
    o: 'cie-f2-orgaos',
  },
  {
    k: 'variada',
    q: 'Por que é importante comer de forma variada?',
    a: 'Cada alimento traz nutrientes diferentes',
    w: ['Para encher mais o estômago', 'Não é importante'],
    hint: 'Frutas, verduras, arroz, feijão... cada um ajuda de um jeito.',
    ex: 'Nenhum alimento tem tudo: variar garante os nutrientes que o corpo precisa.',
    o: 'cie-f2-orgaos',
  },
];

const organOpt = (o: Organ): Option => ({ text: o.t, emoji: o.e });

export const corpoPorDentro: LearnGameDef = {
  id: 'corpo-por-dentro',
  name: 'Corpo por Dentro',
  howTo: 'Ligue cada órgão ao que ele faz, separe por sistema e siga os caminhos do corpo.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx) {
    if (level <= 2) {
      const pool = level === 1 ? ORGANS.filter((o) => o.e) : ORGANS;
      const list = sample(rng, pool, level === 1 ? 3 : 4);
      return {
        mold: 'match',
        key: `corpo:par:${list
          .map((o) => ORGANS.indexOf(o))
          .sort((a, b) => a - b)
          .join('.')}`,
        objective: 'cie-f2-orgaos',
        prompt: 'Ligue cada órgão ao que ele faz.',
        hint: 'Comece pelo que você tem mais certeza.',
        pairs: list.map((o) => [organOpt(o), { text: o.f }] as [Option, Option]),
      };
    }
    if (level === 3) {
      const sys = sample(rng, Object.keys(SYSTEMS), 3);
      const things = shuffle(
        rng,
        sys.flatMap((s, bin) =>
          sample(
            rng,
            ORGANS.filter((o) => o.s === s),
            2,
          ).map((o) => ({ ...organOpt(o), bin })),
        ),
      );
      return {
        mold: 'sort',
        key: `corpo:sist:${things
          .map((t) => ORGANS.findIndex((o) => o.t === t.text))
          .sort((a, b) => a - b)
          .join('.')}`,
        objective: 'cie-f2-orgaos',
        prompt: 'Cada órgão no seu sistema.',
        hint: 'Pense no caminho: da comida, do ar, do sangue, da urina...',
        bins: sys.map((s) => ({ text: SYSTEMS[s].t, emoji: SYSTEMS[s].e })),
        things,
      };
    }
    if (level === 4) {
      const p = int(rng, 0, PATHS.length - 1);
      const steps = sampleInOrder(rng, PATHS[p].steps, 4);
      return {
        mold: 'order',
        key: `corpo:cam:${p}:${steps.map((s) => PATHS[p].steps.indexOf(s)).join('')}`,
        objective: PATHS[p].o,
        prompt: `${PATHS[p].t}: ponha em ordem.`,
        hint: 'Siga o caminho de fora para dentro do corpo.',
        explain: steps.join(' → '),
        pieces: steps.map((t) => ({ text: t })),
      };
    }
    return quiz(rng, ctx, CORPO_FACTS, { objective: 'cie-f2-circulacao', prefix: 'corpo:fato' });
  },
};
