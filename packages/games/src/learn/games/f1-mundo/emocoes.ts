// Termômetro das Emoções e Bons Amigos. Emoção não tem certo e errado; o que o jogo marca
// como certo é o nome mais comum para aquela situação e o jeito de agir que não machuca
// ninguém. As explicações acolhem quem sentiria diferente.
import { int, pick, sample } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { o, quizItem, type Quiz } from './util';

type Emo = 'alegria' | 'tristeza' | 'raiva' | 'medo' | 'surpresa' | 'nojo' | 'vergonha' | 'calma';
const EMO: Record<Emo, { faces: string[]; nome: string }> = {
  alegria: { faces: ['😀', '😄', '😊'], nome: 'Alegria' },
  tristeza: { faces: ['😢', '😞', '🙁'], nome: 'Tristeza' },
  raiva: { faces: ['😠', '😡'], nome: 'Raiva' },
  medo: { faces: ['😨', '😱', '😰'], nome: 'Medo' },
  surpresa: { faces: ['😮', '😲', '😯'], nome: 'Surpresa' },
  nojo: { faces: ['🤢'], nome: 'Nojo' },
  vergonha: { faces: ['😳', '🫣'], nome: 'Vergonha' },
  calma: { faces: ['😌'], nome: 'Calma' },
};
const EMOS = Object.keys(EMO) as Emo[];
const emoOpt = (e: Emo, error?: string): Option =>
  error
    ? { emoji: EMO[e].faces[0], text: EMO[e].nome, error }
    : { emoji: EMO[e].faces[0], text: EMO[e].nome };

/** Situação → emoção mais comum; `tambem` = emoções que também cabem (ficam fora dos distratores). */
type Sit = { k: string; s: string; pic: string; e: Emo; tambem?: Emo[] };
const MINHAS: Sit[] = [
  { k: 'presente', s: 'Ganhei um presente de aniversário.', pic: '🎁', e: 'alegria', tambem: ['surpresa'] },
  { k: 'sorvete', s: 'Meu sorvete caiu no chão.', pic: '🍦', e: 'tristeza', tambem: ['raiva'] },
  { k: 'trovao', s: 'Um trovão bem forte de noite.', pic: '⛈️', e: 'medo', tambem: ['surpresa'] },
  { k: 'pegaram', s: 'Pegaram meu brinquedo sem pedir.', pic: '🧸', e: 'raiva', tambem: ['tristeza'] },
  { k: 'mudou', s: 'Meu melhor amigo mudou de cidade.', pic: '🚚', e: 'tristeza' },
  { k: 'festa', s: 'Fizeram uma festa surpresa para mim!', pic: '🎉', e: 'surpresa', tambem: ['alegria'] },
  { k: 'estragada', s: 'A comida estragada está com cheiro ruim.', pic: '🗑️', e: 'nojo' },
  { k: 'tropecei', s: 'Tropecei na frente da turma toda.', pic: '🏫', e: 'vergonha', tambem: ['tristeza'] },
  { k: 'parque', s: 'Vou ao parque com meus primos!', pic: '🛝', e: 'alegria' },
  {
    k: 'latido',
    s: 'Um cachorro grande latiu bem perto de mim.',
    pic: '🐕',
    e: 'medo',
    tambem: ['surpresa'],
  },
  { k: 'fila', s: 'Furaram a fila na minha frente.', pic: '🧍', e: 'raiva' },
  { k: 'perdi', s: 'Perdi meu brinquedo favorito.', pic: '🧸', e: 'tristeza', tambem: ['raiva'] },
  { k: 'escuro', s: 'Ouvi um barulho estranho no escuro.', pic: '🌑', e: 'medo' },
  { k: 'caixa', s: 'Abri a caixa e tinha um gatinho dentro!', pic: '📦', e: 'surpresa', tambem: ['alegria'] },
  { k: 'gosma', s: 'Pisei numa coisa melada e gosmenta.', pic: '🦶', e: 'nojo', tambem: ['surpresa'] },
  { k: 'desenho', s: 'Terminei meu desenho e ficou lindo!', pic: '🖍️', e: 'alegria' },
  {
    k: 'rasgou',
    s: 'Um colega rasgou meu desenho de propósito.',
    pic: '📄',
    e: 'raiva',
    tambem: ['tristeza'],
  },
  {
    k: 'esqueci',
    s: 'Esqueci minha fala na apresentação.',
    pic: '🎤',
    e: 'vergonha',
    tambem: ['medo', 'tristeza'],
  },
  {
    k: 'rede',
    s: 'Deito na rede e fico ouvindo os passarinhos.',
    pic: '🐦',
    e: 'calma',
    tambem: ['alegria'],
  },
];

/** Termômetro: rostos do pouquinho ao muito. */
const TERMO: { e: Emo; faces: string[]; de: string }[] = [
  { e: 'tristeza', faces: ['🙁', '😢', '😭'], de: 'da tristeza' },
  { e: 'medo', faces: ['😟', '😨', '😱'], de: 'do medo' },
  { e: 'raiva', faces: ['😒', '😠', '😡'], de: 'da raiva' },
  { e: 'alegria', faces: ['🙂', '😀', '😆'], de: 'da alegria' },
];
const NIVEL = ['um pouquinho', 'médio', 'muito'];

const AG = 'f1-mundo-reacao-agressiva';
const GS = 'f1-mundo-guardar-sentimento';
const CALMA: { k: string; q: string; pic: string; certos: Option[]; errados: Option[] }[] = [
  {
    k: 'raiva',
    q: 'Estou com MUITA raiva. O que me ajuda?',
    pic: '😡',
    certos: [
      o('🌬️', 'Respirar fundo, bem devagar'),
      o('🔢', 'Contar até 10'),
      o('🚶', 'Sair um pouco e me acalmar'),
      o('🗣️', 'Dizer com palavras o que me chateou'),
    ],
    errados: [
      o('👊', 'Bater em alguém', AG),
      o('📢', 'Gritar com todo mundo', AG),
      o('💥', 'Jogar os brinquedos longe', AG),
    ],
  },
  {
    k: 'medo',
    q: 'Estou com medo do escuro. O que me ajuda?',
    pic: '😨',
    certos: [
      o('🧑', 'Contar para um adulto de confiança'),
      o('💡', 'Acender uma luz fraquinha'),
      o('🧸', 'Abraçar meu bichinho'),
    ],
    errados: [o('🤐', 'Esconder o medo de todo mundo', GS), o('😭', 'Chorar escondido sem contar', GS)],
  },
  {
    k: 'tristeza',
    q: 'Estou muito triste. O que me ajuda?',
    pic: '😢',
    certos: [
      o('🤗', 'Pedir um abraço'),
      o('🗣️', 'Conversar com alguém de confiança'),
      o('🖍️', 'Desenhar o que estou sentindo'),
    ],
    errados: [o('🤐', 'Fingir que está tudo bem', GS), o('👊', 'Descontar em alguém', AG)],
  },
  {
    k: 'nervoso',
    q: 'Antes da apresentação, sinto um frio na barriga. O que me ajuda?',
    pic: '😰',
    certos: [o('🌬️', 'Respirar fundo, bem devagar'), o('🗣️', 'Contar para a professora como me sinto')],
    errados: [o('🤐', 'Esconder e não falar com ninguém', GS), o('😠', 'Brigar com os colegas', AG)],
  },
  {
    k: 'frustrado',
    q: 'Meu castelo de blocos caiu de novo! O que me ajuda?',
    pic: '🧱',
    certos: [o('🌬️', 'Respirar e tentar outra vez'), o('🙋', 'Pedir ajuda a alguém')],
    errados: [o('💥', 'Chutar os blocos', AG), o('😡', 'Gritar com quem está perto', AG)],
  },
];

export const termometroDasEmocoes: LearnGameDef = {
  id: 'termometro-das-emocoes',
  name: 'Termômetro das Emoções',
  howTo: 'Descubra o nome da emoção, quanto ela está forte e o que ajuda a se acalmar.',
  levels: 4,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    if (level === 1) {
      const e = pick(rng, EMOS);
      const face = pick(rng, EMO[e].faces);
      return quizItem(
        rng,
        {
          k: `rosto:${face}`,
          q: 'Que emoção este rosto mostra?',
          pic: face,
          right: { text: EMO[e].nome },
          wrong: EMOS.filter((x) => x !== e).map((x) => ({
            text: EMO[x].nome,
            error: 'f1-mundo-emocao-trocada',
          })),
          hint: 'Faça essa cara no espelho. Como você se sente?',
          explain: `${face} mostra ${EMO[e].nome.toLowerCase()}.`,
        },
        'emo-f1-nomear-emocoes',
        'emo',
      );
    }
    if (level === 2) {
      const s = pick(rng, MINHAS);
      return quizItem(
        rng,
        {
          k: `sit:${s.k}`,
          q: `${s.s} Como eu me sinto?`,
          pic: s.pic,
          right: emoOpt(s.e),
          wrong: EMOS.filter((x) => x !== s.e && !(s.tambem ?? []).includes(x)).map((x) =>
            emoOpt(x, 'f1-mundo-emocao-trocada'),
          ),
          hint: 'Imagine que isso aconteceu com você agora.',
          explain: `Muita gente sentiria ${EMO[s.e].nome.toLowerCase()}. Tudo bem sentir diferente: o importante é dar nome ao que sentimos.`,
        },
        'emo-f1-nomear-emocoes',
        'emo',
      );
    }
    if (level === 3) {
      const t = pick(rng, TERMO);
      if (rng() < 0.4) {
        return {
          mold: 'order',
          key: `termo:ordem:${t.e}`,
          objective: 'emo-f1-nomear-emocoes',
          prompt: `Termômetro ${t.de}: do pouquinho até o muito.`,
          hint: 'Qual rosto mostra a emoção mais fraquinha?',
          explain: t.faces.map((f, i) => `${f} ${NIVEL[i]}`).join(' → '),
          pieces: t.faces.map((f) => ({ emoji: f })),
        };
      }
      const n = int(rng, 0, 2);
      return quizItem(
        rng,
        {
          k: `termo:${t.e}:${n}`,
          q: `O termômetro ${t.de} está em "${NIVEL[n]}". Qual rosto combina?`,
          right: { emoji: t.faces[n] },
          wrong: t.faces.filter((_, i) => i !== n).map((f) => ({ emoji: f, error: 'f1-mundo-intensidade' })),
          hint: 'Quanto mais forte a emoção, mais o rosto mostra.',
          explain: t.faces.map((f, i) => `${f} ${NIVEL[i]}`).join(', '),
        },
        'emo-f1-nomear-emocoes',
        'emo',
        3,
        {
          kind: 'row',
          items: [
            { kind: 'big', text: '🌡️' },
            { kind: 'bars', bars: [{ label: EMO[t.e].faces[0], value: n + 1 }], max: 3 },
          ],
        },
      );
    }
    // nível 4: o que ajuda a se acalmar
    const c = pick(rng, CALMA);
    const i = int(rng, 0, c.certos.length - 1);
    return quizItem(
      rng,
      {
        k: `calma:${c.k}:${i}`,
        q: c.q,
        pic: c.pic,
        right: c.certos[i],
        wrong: sample(rng, c.errados, 2),
        hint: 'Qual jeito ajuda você e não machuca ninguém?',
        explain: `Sentir ${c.k === 'nervoso' || c.k === 'frustrado' ? 'isso' : c.k} é normal. ${c.certos[i].text} ajuda a passar, sem machucar ninguém.`,
      },
      'emo-f1-acalmar-estrategias',
      'emo',
    );
  },
};

// ------------------------------------------------------------------ Bons Amigos

const EX = 'f1-mundo-excluir';
const FG = 'f1-mundo-fugir-conflito';
const NA = 'f1-mundo-nao-pediu-ajuda';

const INCLUIR: Quiz[] = [
  {
    k: 'novo',
    q: 'Tem uma criança nova sozinha no recreio.',
    pic: '🧒',
    right: o('🤝', 'Chamar para brincar junto'),
    wrong: [o('🙈', 'Fingir que não viu', EX), o('😝', 'Rir dela', EX)],
    hint: 'Como você se sentiria no primeiro dia, sozinho?',
    explain: 'Chamar para brincar faz a criança nova se sentir bem-vinda.',
  },
  {
    k: 'menina-bola',
    q: 'No futebol, alguém disse que menina não pode jogar.',
    pic: '⚽',
    right: o('👫', 'Todo mundo pode jogar'),
    wrong: [
      o('🚫', 'Deixar só os meninos', 'f1-mundo-estereotipo'),
      o('🤷', 'Deixar as meninas de fora', EX),
    ],
    hint: 'Precisa ser menino para chutar uma bola?',
    explain: 'Qualquer criança pode jogar bola, pular corda ou brincar de boneca.',
  },
  {
    k: 'cadeira',
    q: 'Um colega usa cadeira de rodas e quer brincar.',
    pic: '🧑‍🦽',
    right: o('🎲', 'Escolher uma brincadeira em que todos joguem'),
    wrong: [o('🙅', 'Dizer que ele não pode', EX), o('🏃', 'Ir brincar longe dele', EX)],
    hint: 'Dá para inventar um jeito de todo mundo brincar junto?',
    explain: 'Quase toda brincadeira pode ser adaptada para todos participarem.',
  },
  {
    k: 'outro-pais',
    q: 'Uma colega veio de outro país e fala diferente.',
    pic: '🌎',
    right: o('😊', 'Ajudar e aprender palavras com ela'),
    wrong: [o('🗣️', 'Imitar o jeito dela para fazer graça', EX), o('🙈', 'Não falar com ela', EX)],
    hint: 'Como seria chegar num lugar onde todos falam outra língua?',
    explain: 'Ajudar a colega e aprender com ela é bom para as duas.',
  },
  {
    k: 'timido',
    q: 'Um colega tímido olha a brincadeira de longe.',
    pic: '🫣',
    right: o('🙋', 'Perguntar se ele quer brincar'),
    wrong: [o('🙄', 'Dizer que ele é esquisito', EX), o('🏃', 'Continuar sem chamar', EX)],
    hint: 'Às vezes a pessoa quer brincar, mas tem vergonha de pedir.',
    explain: 'Quem é tímido pode estar esperando um convite.',
  },
  {
    k: 'time',
    q: 'Estão escolhendo os times e sobrou um colega.',
    pic: '🏀',
    right: o('😀', 'Chamar o colega com alegria'),
    wrong: [o('😒', 'Reclamar porque ele ficou no seu time', EX), o('🙅', 'Dizer que não quer ele', EX)],
    hint: 'Como se sente quem é escolhido por último?',
    explain: 'Receber o colega com alegria faz o time todo ficar mais unido.',
  },
  {
    k: 'oculos',
    q: 'Estão rindo de um colega porque ele usa óculos.',
    pic: '👓',
    right: o('🛡️', 'Dizer: "Para! Isso não é legal"'),
    wrong: [o('😂', 'Rir junto', EX), o('🏷️', 'Inventar um apelido para ele', EX)],
    hint: 'Ser diferente não é motivo de risada.',
    explain: 'Defender o colega e chamar um adulto, se precisar, ajuda a parar a gozação.',
  },
  {
    k: 'balanco',
    q: 'Só tem um balanço e duas crianças querem brincar.',
    pic: '🛝',
    right: o('🔁', 'Revezar: cada um um pouco'),
    wrong: [
      o('💪', 'Empurrar e pegar primeiro', 'f1-mundo-reacao-agressiva'),
      o('🙅', 'Não deixar o outro brincar', EX),
    ],
    hint: 'Como os dois podem brincar?',
    explain: 'Revezando, os dois brincam e ninguém fica de fora.',
  },
];

const CONFLITOS: Quiz[] = [
  {
    k: 'esbarrou',
    q: 'Você esbarrou no colega e ele caiu.',
    pic: '🤕',
    right: o('🙏', 'Pedir desculpa e ajudar a levantar'),
    wrong: [o('🏃', 'Sair correndo', FG), o('👉', 'Dizer que a culpa foi dele', FG)],
    hint: 'Mesmo sem querer, ele se machucou.',
    explain: 'Pedir desculpa e ajudar mostra que você se importa, mesmo sem ter sido de propósito.',
  },
  {
    k: 'rasgou',
    q: 'Você rasgou sem querer o desenho da amiga.',
    pic: '📄',
    right: o('🙏', 'Pedir desculpa e ajudar a consertar'),
    wrong: [
      o('🤫', 'Esconder o desenho', FG),
      o('😝', 'Dizer que estava feio mesmo', 'f1-mundo-reacao-agressiva'),
    ],
    hint: 'Como ela vai se sentir? O que pode melhorar?',
    explain: 'Pedir desculpa e oferecer ajuda (colar, fazer outro junto) conserta a amizade.',
  },
  {
    k: 'perdeu',
    q: 'Você perdeu o jogo.',
    pic: '🎲',
    right: o('🤝', 'Dar parabéns e jogar de novo'),
    wrong: [
      o('💥', 'Jogar as peças no chão', 'f1-mundo-reacao-agressiva'),
      o('🚪', 'Dizer que nunca mais brinca', FG),
    ],
    hint: 'Perder faz parte do jogo.',
    explain: 'Dá raiva perder, mas dar parabéns e jogar de novo deixa a brincadeira continuar.',
  },
  {
    k: 'ganhou',
    q: 'Você ganhou o jogo.',
    pic: '🏆',
    right: o('😊', 'Dizer: "Foi legal jogar com você!"'),
    wrong: [o('😝', 'Zombar de quem perdeu', EX), o('📢', 'Gritar "eu sou o melhor!"', EX)],
    hint: 'Como está se sentindo quem perdeu?',
    explain: 'Ganhar sem zombar faz todo mundo querer jogar de novo.',
  },
  {
    k: 'outra-brincadeira',
    q: 'Seu amigo quer brincar de outra coisa.',
    pic: '🤔',
    right: o('🤝', 'Combinar: um pouco de cada brincadeira'),
    wrong: [o('😠', 'Brigar até ele desistir', 'f1-mundo-reacao-agressiva'), o('🚶', 'Ir embora bravo', FG)],
    hint: 'Tem um jeito de os dois ficarem contentes?',
    explain: 'Combinar e revezar as brincadeiras é um jeito justo de resolver.',
  },
  {
    k: 'fila',
    q: 'Alguém furou a fila do escorregador.',
    pic: '🛝',
    right: o('🗣️', 'Dizer com calma: "A fila é ali atrás"'),
    wrong: [
      o('💪', 'Empurrar o colega', 'f1-mundo-reacao-agressiva'),
      o('📢', 'Xingar o colega', 'f1-mundo-reacao-agressiva'),
    ],
    hint: 'Dá para resolver falando?',
    explain: 'Falar com calma resolve sem briga. Se não der certo, chame um adulto.',
  },
  {
    k: 'aceitar',
    q: 'Seu amigo pediu desculpa por ter te empurrado sem querer.',
    pic: '🙏',
    right: o('😊', 'Aceitar a desculpa'),
    wrong: [
      o('💪', 'Empurrar de volta', 'f1-mundo-reacao-agressiva'),
      o('🙅', 'Nunca mais falar com ele', FG),
    ],
    hint: 'Ele não fez de propósito e pediu desculpa.',
    explain: 'Aceitar a desculpa deixa a amizade continuar.',
  },
  {
    k: 'batendo',
    q: 'Um colega está batendo em outro no recreio.',
    pic: '😣',
    right: o('🧑‍🏫', 'Chamar um adulto'),
    wrong: [o('👊', 'Bater também', 'f1-mundo-reacao-agressiva'), o('👀', 'Ficar só olhando', NA)],
    hint: 'Quem pode parar a briga com segurança?',
    explain: 'Quando alguém pode se machucar, chamamos um adulto na hora.',
  },
  {
    k: 'machucou',
    q: 'Um colega caiu e se machucou no parquinho.',
    pic: '🩹',
    right: o('🧑‍🏫', 'Avisar um adulto e ficar perto dele'),
    wrong: [o('😝', 'Rir do tombo', EX), o('🏃', 'Continuar brincando', NA)],
    hint: 'Quem sabe cuidar de machucados?',
    explain: 'Avisar um adulto e fazer companhia ajuda o colega machucado.',
  },
  {
    k: 'implica',
    q: 'Um colega implica com você todo dia.',
    pic: '😞',
    right: o('🗣️', 'Contar para a professora ou para a família'),
    wrong: [
      o('🤐', 'Guardar segredo e aguentar', 'f1-mundo-guardar-sentimento'),
      o('👊', 'Bater nele', 'f1-mundo-reacao-agressiva'),
    ],
    hint: 'Isso precisa de ajuda de um adulto.',
    explain: 'Quando alguém implica sempre, contamos a um adulto de confiança. Não é fofoca: é pedir ajuda.',
  },
  {
    k: 'desconhecido',
    q: 'Um desconhecido chama você no portão da escola.',
    pic: '🚪',
    right: o('🙅', 'Não ir e avisar um adulto'),
    wrong: [o('🚶', 'Ir com ele', NA), o('🍬', 'Aceitar o doce dele', NA)],
    hint: 'Com quem você pode sair da escola?',
    explain: 'Nunca vamos com desconhecidos: ficamos e avisamos um adulto da escola.',
  },
  {
    k: 'perdido',
    q: 'Você se perdeu da sua família no mercado.',
    pic: '🏪',
    right: o('🧑‍💼', 'Pedir ajuda a um funcionário do mercado'),
    wrong: [o('🚪', 'Sair sozinho para a rua', NA), o('🚗', 'Ir com qualquer pessoa', NA)],
    hint: 'Quem trabalha ali pode chamar sua família.',
    explain: 'Fique dentro do mercado e peça ajuda a quem trabalha lá (no caixa, por exemplo).',
  },
];

type Outro = { k: string; s: string; pic: string; e: Emo; tambem?: Emo[] };
const OUTROS: Outro[] = [
  { k: 'bia', s: 'Ninguém quis brincar com a Bia.', pic: '👧', e: 'tristeza' },
  { k: 'leo', s: 'O Léo ganhou uma medalha na corrida.', pic: '🏅', e: 'alegria', tambem: ['surpresa'] },
  { k: 'davi', s: 'Derrubaram o castelo do Davi de propósito.', pic: '🏰', e: 'raiva', tambem: ['tristeza'] },
  {
    k: 'caio',
    s: 'O Caio viu uma aranha enorme no banheiro.',
    pic: '🕷️',
    e: 'medo',
    tambem: ['surpresa', 'nojo'],
  },
  { k: 'lia', s: 'A Lia achou uma minhoca no meio do lanche.', pic: '🪱', e: 'nojo', tambem: ['surpresa'] },
  {
    k: 'ana',
    s: 'A turma cantou parabéns para a Ana sem ela saber.',
    pic: '🎂',
    e: 'surpresa',
    tambem: ['alegria'],
  },
  {
    k: 'theo',
    s: 'O Theo esqueceu a fala na peça da escola.',
    pic: '🎭',
    e: 'vergonha',
    tambem: ['tristeza', 'medo'],
  },
  { k: 'malu', s: 'O cachorrinho da Malu fugiu.', pic: '🐶', e: 'tristeza', tambem: ['medo'] },
  { k: 'joao', s: 'O João ganhou um irmãozinho.', pic: '👶', e: 'alegria' },
  { k: 'iara', s: 'Pegaram o lanche da Iara sem pedir.', pic: '🥪', e: 'raiva', tambem: ['tristeza'] },
  { k: 'kaua', s: 'O Kauã vai tomar vacina e está tremendo.', pic: '💉', e: 'medo' },
  { k: 'aiko', s: 'A Aiko está lendo na rede, bem tranquila.', pic: '📖', e: 'calma', tambem: ['alegria'] },
];

export const bonsAmigos: LearnGameDef = {
  id: 'bons-amigos',
  name: 'Bons Amigos',
  howTo: 'Leia a situação do recreio e escolha o que um bom amigo faz.',
  levels: 4,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    if (level === 1) {
      const both = [
        ...INCLUIR.map((q) => ({ q, obj: 'emo-f1-incluir' })),
        ...CONFLITOS.slice(0, 4).map((q) => ({ q, obj: 'emo-f1-conflitos' })),
      ];
      const { q, obj } = pick(rng, both);
      return quizItem(rng, q, obj, 'amigos', 2);
    }
    if (level === 2) return quizItem(rng, pick(rng, INCLUIR), 'emo-f1-incluir', 'amigos');
    if (level === 3) return quizItem(rng, pick(rng, CONFLITOS), 'emo-f1-conflitos', 'amigos');
    const s = pick(rng, OUTROS);
    return quizItem(
      rng,
      {
        k: `sente:${s.k}`,
        q: `${s.s} Como será que se sente?`,
        pic: s.pic,
        right: emoOpt(s.e),
        wrong: EMOS.filter((x) => x !== s.e && !(s.tambem ?? []).includes(x)).map((x) =>
          emoOpt(x, 'f1-mundo-emocao-trocada'),
        ),
        hint: 'Imagine que aconteceu com você. O que você sentiria?',
        explain: `Provavelmente ${EMO[s.e].nome.toLowerCase()}. Perceber o que o outro sente ajuda a saber como ajudar.`,
      },
      'emo-f1-empatia',
      'amigos',
    );
  },
};
