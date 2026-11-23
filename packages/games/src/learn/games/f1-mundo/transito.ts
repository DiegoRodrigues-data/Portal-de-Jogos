// Trânsito Seguro: semáforo (dos carros e do pedestre), faixa, cinto, cadeirinha,
// capacete, placas e a ordem certa para atravessar a cidade. Regras do Código de Trânsito
// Brasileiro: criança até 10 anos vai no banco de trás, com a cadeirinha ou o assento certo.
import { pick } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import { o, quizItem, t, type Quiz } from './util';

const R = 'f1-mundo-risco-transito';
const S = 'f1-mundo-sinal-trocado';
const COR = { vermelho: '#e03131', amarelo: '#fab005', verde: '#2f9e44' };

/** Luz do semáforo (círculo colorido) + figura: o nome da cor vem sempre no enunciado. */
const luz = (cor: keyof typeof COR, fig: string): Visual => ({
  kind: 'row',
  items: [
    { kind: 'shape', shape: 'circle', color: COR[cor], size: 'md' },
    { kind: 'big', text: fig },
  ],
});

const SEMAFORO: (Quiz & { cor: keyof typeof COR; fig: string })[] = [
  {
    k: 'pedestre-vermelho',
    cor: 'vermelho',
    fig: '🧍',
    q: 'O bonequinho do semáforo está vermelho. O que você faz?',
    right: o('✋', 'Espero na calçada'),
    wrong: [o('🏃', 'Atravesso correndo', S), o('🚶', 'Atravesso devagar', S)],
    hint: 'Vermelho quer dizer: pare!',
    explain: 'Bonequinho vermelho: o pedestre espera na calçada. Os carros estão passando.',
  },
  {
    k: 'pedestre-verde',
    cor: 'verde',
    fig: '🚶',
    q: 'O bonequinho do semáforo ficou verde. O que você faz?',
    right: o('👀', 'Olho para os dois lados e atravesso na faixa'),
    wrong: [o('🏃', 'Saio correndo sem olhar', R), o('🧍', 'Fico parado para sempre', S)],
    hint: 'Verde quer dizer: pode ir, com cuidado.',
    explain: 'Bonequinho verde: pode atravessar na faixa, mas sempre olhando para os dois lados.',
  },
  {
    k: 'carro-vermelho',
    cor: 'vermelho',
    fig: '🚗',
    q: 'O semáforo dos carros está vermelho. O que o carro faz?',
    right: o('🛑', 'Para'),
    wrong: [o('💨', 'Acelera', S), o('➡️', 'Segue em frente', S)],
    hint: 'Vermelho quer dizer: pare!',
    explain: 'Sinal vermelho: os carros param.',
  },
  {
    k: 'carro-amarelo',
    cor: 'amarelo',
    fig: '🚗',
    q: 'O semáforo dos carros ficou amarelo. O que o carro faz?',
    right: o('⚠️', 'Diminui e se prepara para parar'),
    wrong: [o('💨', 'Acelera para passar', S), o('🎉', 'Buzina e comemora', S)],
    hint: 'O amarelo avisa que o vermelho vem aí.',
    explain: 'Sinal amarelo: atenção! O carro diminui e se prepara para parar.',
  },
  {
    k: 'carro-verde',
    cor: 'verde',
    fig: '🚗',
    q: 'O semáforo dos carros está verde. E você, a pé na calçada?',
    right: o('✋', 'Espero: é a vez dos carros'),
    wrong: [o('🏃', 'Atravesso correndo', S), o('⚽', 'Vou buscar a bola na rua', R)],
    hint: 'Se é verde para os carros, eles estão passando.',
    explain: 'Verde para os carros quer dizer que eles vão passar: o pedestre espera.',
  },
  {
    k: 'pedestre-pressa',
    cor: 'vermelho',
    fig: '🧍',
    q: 'Você está com pressa e o bonequinho está vermelho.',
    right: o('✋', 'Espero mesmo assim'),
    wrong: [o('🏃', 'Atravesso correndo', R), o('🚗', 'Passo entre os carros', R)],
    hint: 'A pressa muda a cor do semáforo?',
    explain: 'Mesmo com pressa, esperamos o bonequinho verde. Chegar seguro é mais importante.',
  },
  {
    k: 'verde-carro-vindo',
    cor: 'verde',
    fig: '🚶',
    q: 'O bonequinho ficou verde, mas um carro ainda não parou.',
    right: o('✋', 'Espero o carro parar'),
    wrong: [o('🏃', 'Atravesso na frente dele', R), o('🙈', 'Atravesso sem olhar', R)],
    hint: 'O motorista pode não ter visto você.',
    explain: 'Mesmo com o verde, só atravessamos quando os carros pararam de verdade.',
  },
  {
    k: 'bicicleta-vermelho',
    cor: 'vermelho',
    fig: '🚲',
    q: 'Você está de bicicleta e o semáforo ficou vermelho.',
    right: o('🛑', 'Paro a bicicleta'),
    wrong: [o('💨', 'Passo rápido', S), o('↪️', 'Subo na calçada e passo', R)],
    hint: 'O semáforo vale para quem anda de bicicleta também.',
    explain: 'Quem anda de bicicleta também para no vermelho.',
  },
];

const PEDESTRE: Quiz[] = [
  {
    k: 'onde-atravessar',
    q: 'Onde atravessar a rua?',
    pic: '🚸',
    right: o('🦓', 'Na faixa de pedestres'),
    wrong: [o('🚗', 'Entre os carros parados', R), o('↪️', 'Na curva', R)],
    hint: 'É a faixa listrada no chão.',
    explain: 'Atravessamos na faixa de pedestres, onde os motoristas esperam por nós.',
  },
  {
    k: 'olhar',
    q: 'Antes de atravessar, para onde olhar?',
    pic: '👀',
    right: o('↔️', 'Para os dois lados'),
    wrong: [o('📱', 'Para o celular', R), o('⬆️', 'Só para a frente', R)],
    hint: 'Os carros podem vir dos dois lados.',
    explain: 'Olhamos para um lado, para o outro e de novo para o primeiro antes de atravessar.',
  },
  {
    k: 'maos-dadas',
    q: 'Na calçada movimentada, como a criança anda?',
    pic: '🏙️',
    right: o('🤝', 'De mãos dadas com um adulto'),
    wrong: [o('🏃', 'Correndo na beira da rua', R), o('🛴', 'De patinete no meio da rua', R)],
    hint: 'Quem pode segurar sua mão?',
    explain: 'Criança anda de mãos dadas com um adulto e longe da beira da rua.',
  },
  {
    k: 'bola-rua',
    q: 'A bola rolou para a rua. E agora?',
    pic: '⚽',
    right: o('🧑', 'Peço ajuda a um adulto'),
    wrong: [o('🏃', 'Corro atrás dela', R), o('🙈', 'Pulo na rua sem olhar', R)],
    hint: 'A rua é lugar de carro, não de criança sozinha.',
    explain: 'Nunca corremos atrás da bola na rua: chamamos um adulto para buscar.',
  },
  {
    k: 'onde-brincar',
    q: 'Onde é lugar de brincar de bola?',
    pic: '⚽',
    right: o('🏞️', 'No parque ou na quadra'),
    wrong: [o('🛣️', 'No meio da rua', R), o('🅿️', 'No estacionamento', R)],
    hint: 'Onde não passam carros?',
    explain: 'Brincamos longe dos carros: no parque, na quadra, no quintal.',
  },
  {
    k: 'ponto',
    q: 'Esperando o ônibus, onde ficar?',
    pic: '🚏',
    right: o('🚏', 'No ponto, em cima da calçada'),
    wrong: [o('🛣️', 'Na rua, para ver o ônibus chegar', R), o('🏃', 'Correndo atrás do ônibus', R)],
    hint: 'A calçada é o lugar do pedestre.',
    explain: 'Esperamos no ponto, na calçada, e só subimos com o ônibus parado.',
  },
  {
    k: 'noite',
    q: 'À noite, como ser bem visto pelos motoristas?',
    pic: '🌙',
    right: o('🦺', 'Roupa clara ou com faixa que brilha'),
    wrong: [o('🥷', 'Roupa toda escura', R), o('🙈', 'Andar no escuro, longe da luz', R)],
    hint: 'O que aparece mais no escuro?',
    explain: 'Roupa clara ou com faixa refletiva ajuda o motorista a ver você.',
  },
  {
    k: 'sem-faixa',
    q: 'A rua não tem faixa nem semáforo. Como atravessar?',
    pic: '🛣️',
    right: o('🤝', 'Com um adulto, num lugar onde se vê bem os dois lados'),
    wrong: [o('🚙', 'Saindo de trás de um carro estacionado', R), o('🏃', 'Correndo sem olhar', R)],
    hint: 'De trás de um carro estacionado, o motorista não vê você.',
    explain: 'Sem faixa, atravessamos com um adulto, num lugar aberto, olhando bem os dois lados.',
  },
  {
    k: 'calcada',
    q: 'Onde o pedestre anda?',
    pic: '🚶',
    right: o('🏙️', 'Na calçada'),
    wrong: [o('🛣️', 'No meio da rua', R), o('🚗', 'Junto dos carros', R)],
    hint: 'A rua é dos carros. E a do pedestre?',
    explain: 'O pedestre anda na calçada, longe da beira da rua.',
  },
  {
    k: 'garagem',
    q: 'Um carro está saindo da garagem na sua frente.',
    pic: '🚗',
    right: o('✋', 'Paro e espero ele sair'),
    wrong: [o('🏃', 'Passo correndo na frente', R), o('🙈', 'Continuo andando sem olhar', R)],
    hint: 'O motorista que sai de ré enxerga pouco.',
    explain: 'Paramos e esperamos: quem sai da garagem pode não ver uma criança.',
  },
];

const PROTECAO: Quiz[] = [
  {
    k: 'banco',
    q: 'No carro, onde a criança vai sentada?',
    pic: '🚗',
    right: o('💺', 'No banco de trás, na cadeirinha ou no assento'),
    wrong: [o('⬆️', 'No banco da frente', R), o('🫂', 'No colo de alguém', R)],
    hint: 'O lugar mais protegido do carro fica atrás.',
    explain: 'Criança até 10 anos vai no banco de trás, com cadeirinha ou assento de elevação e cinto.',
  },
  {
    k: 'cinto',
    q: 'Entrou no carro e sentou. E o cinto?',
    pic: '🚗',
    right: o('✅', 'Prendo antes de o carro sair'),
    wrong: [o('🤷', 'Só se a viagem for longa', R), o('🙅', 'Não preciso', R)],
    hint: 'Até para ir ali na esquina...',
    explain: 'O cinto vai preso sempre, em toda viagem, curta ou longa, em todos os bancos.',
  },
  {
    k: 'bicicleta',
    q: 'Para andar de bicicleta, o que usar na cabeça?',
    pic: '🚲',
    right: o('⛑️', 'Capacete'),
    wrong: [o('🧢', 'Boné', R), o('🕶️', 'Óculos escuros', R)],
    hint: 'Protege a cabeça se você cair.',
    explain: 'O capacete protege a cabeça numa queda. Bem preso, com a fivela fechada.',
  },
  {
    k: 'patins',
    q: 'Vai andar de patins ou skate. O que protege?',
    pic: '🛼',
    right: o('⛑️', 'Capacete, joelheira e cotoveleira'),
    wrong: [o('🩴', 'Chinelo', R), o('🎧', 'Fone de ouvido', R)],
    hint: 'O que protege a cabeça, os joelhos e os cotovelos?',
    explain: 'Capacete, joelheiras e cotoveleiras protegem nas quedas.',
  },
  {
    k: 'sair-carro',
    q: 'Por que lado sair do carro?',
    pic: '🚪',
    right: o('🚶', 'Pelo lado da calçada'),
    wrong: [o('🛣️', 'Pelo lado da rua', R), o('🪟', 'Pela janela', R)],
    hint: 'De que lado não passam carros?',
    explain: 'Saímos do carro pelo lado da calçada, longe dos carros que passam.',
  },
  {
    k: 'janela',
    q: 'Com o carro andando, a criança pode pôr o braço para fora?',
    pic: '🪟',
    right: o('🙅', 'Não: braço e cabeça ficam dentro'),
    wrong: [o('👋', 'Pode, para dar tchau', R), o('🤷', 'Só um pouquinho', R)],
    hint: 'Do lado de fora passam outros carros, postes e motos.',
    explain: 'Braços e cabeça ficam sempre dentro do carro.',
  },
  {
    k: 'onibus',
    q: 'Dentro do ônibus em movimento, o que fazer?',
    pic: '🚌',
    right: o('🪑', 'Ficar sentado ou segurar firme'),
    wrong: [o('🤸', 'Brincar de pular no corredor', R), o('🚪', 'Ficar encostado na porta', R)],
    hint: 'O ônibus pode frear de repente.',
    explain: 'No ônibus, ficamos sentados ou segurando firme, longe da porta.',
  },
  {
    k: 'cinto-todos',
    q: 'No carro, quem precisa usar o cinto?',
    pic: '🚗',
    right: o('👨‍👩‍👧', 'Todo mundo, na frente e atrás'),
    wrong: [o('🧑', 'Só o motorista', R), o('⬆️', 'Só quem vai na frente', R)],
    hint: 'Numa freada, quem vai atrás também é jogado para a frente.',
    explain: 'Todo mundo usa cinto, em todos os bancos.',
  },
  {
    k: 'moto',
    q: 'Uma criança pequena pode andar de moto?',
    pic: '🏍️',
    right: o('🙅', 'Não: só a partir dos 10 anos, de capacete'),
    wrong: [o('👍', 'Pode, sem capacete', R), o('🤷', 'Pode, no colo do motorista', R)],
    hint: 'A moto protege pouco quem vai nela.',
    explain: 'No Brasil, criança com menos de 10 anos não pode andar de moto.',
  },
];

const PLACAS: Quiz[] = [
  {
    k: 'pare',
    q: 'Esta placa diz para o motorista...',
    pic: '🛑',
    right: t('Parar'),
    wrong: [t('Correr', S), t('Buzinar', S)],
    hint: 'Está escrito nela: PARE.',
    explain: 'Placa de PARE: o motorista para totalmente antes de seguir.',
  },
  {
    k: 'escolares',
    q: 'O que esta placa avisa?',
    pic: '🚸',
    right: t('Cuidado: crianças atravessando'),
    wrong: [t('Proibido crianças', S), t('Parquinho fechado', S)],
    hint: 'Ela fica perto das escolas.',
    explain: 'A placa avisa que crianças atravessam ali: o motorista vai devagar.',
  },
  {
    k: 'sem-bicicleta',
    q: 'O que esta placa quer dizer?',
    pic: '🚳',
    right: t('Proibido andar de bicicleta'),
    wrong: [t('Pode andar de bicicleta', S), t('Loja de bicicletas', S)],
    hint: 'O risco por cima quer dizer "não pode".',
    explain: 'A bicicleta riscada quer dizer: proibido bicicleta aqui.',
  },
  {
    k: 'sem-pedestre',
    q: 'O que esta placa quer dizer?',
    pic: '🚷',
    right: t('Proibido passar a pé'),
    wrong: [t('Faixa de pedestres', S), t('Pode passar a pé', S)],
    hint: 'O risco por cima quer dizer "não pode".',
    explain: 'O pedestre riscado quer dizer: proibido passar a pé.',
  },
  {
    k: 'contramao',
    q: 'O que esta placa quer dizer?',
    pic: '⛔',
    right: t('Proibido entrar'),
    wrong: [t('Pode entrar', S), t('Estacionamento', S)],
    hint: 'Vermelho com uma faixa: não pode.',
    explain: 'Esta placa quer dizer: proibido entrar por aqui.',
  },
  {
    k: 'atencao',
    q: 'O que esta placa quer dizer?',
    pic: '⚠️',
    right: t('Atenção: cuidado'),
    wrong: [t('Pode correr', S), t('Fim da rua', S)],
    hint: 'O ponto de exclamação chama a atenção.',
    explain: 'O triângulo com "!" avisa: atenção, tenha cuidado.',
  },
  {
    k: 'estacionamento',
    q: 'O que esta placa quer dizer?',
    pic: '🅿️',
    right: t('Lugar de estacionar'),
    wrong: [t('Proibido estacionar', S), t('Pare', S)],
    hint: 'P de "parar o carro e deixar ali".',
    explain: 'A placa com P mostra onde os carros podem estacionar.',
  },
  {
    k: 'obra',
    q: 'O que esta placa quer dizer?',
    pic: '🚧',
    right: t('Obra na rua: cuidado'),
    wrong: [t('Pode correr', S), t('Parquinho', S)],
    hint: 'Ela aparece quando estão consertando a rua.',
    explain: 'A barreira listrada avisa que há obra: todos passam devagar e com cuidado.',
  },
  {
    k: 'ponto',
    q: 'O que esta placa mostra?',
    pic: '🚏',
    right: t('Ponto de ônibus'),
    wrong: [t('Proibido ônibus', S), t('Pare', S)],
    hint: 'É ali que a gente espera para pegar o ônibus.',
    explain: 'A placa marca o ponto de ônibus: lugar de esperar, na calçada.',
  },
];

const SEQS: { id: string; q: string; s: Option[]; obj: string }[] = [
  {
    id: 'atravessar',
    q: 'Ponha em ordem: como atravessar a rua?',
    s: [
      o('✋', 'Parar na calçada'),
      o('🚦', 'Esperar o bonequinho verde'),
      o('👀', 'Olhar para os dois lados'),
      o('🦓', 'Atravessar na faixa'),
    ],
    obj: 'soc-f1-transito-pedestre',
  },
  {
    id: 'onibus',
    q: 'Ponha em ordem: como pegar o ônibus?',
    s: [
      o('🚏', 'Esperar no ponto'),
      o('👋', 'Dar sinal para o ônibus'),
      o('🛑', 'Esperar o ônibus parar'),
      o('🚌', 'Subir segurando firme'),
    ],
    obj: 'soc-f1-transito-pedestre',
  },
  {
    id: 'carro',
    q: 'Ponha em ordem: como andar de carro?',
    s: [
      o('🚪', 'Entrar pelo lado da calçada'),
      o('💺', 'Sentar na cadeirinha, atrás'),
      o('✅', 'Prender o cinto'),
      o('🚗', 'Agora o carro pode sair'),
    ],
    obj: 'soc-f1-transito-protecao',
  },
  {
    id: 'bicicleta',
    q: 'Ponha em ordem: como andar de bicicleta?',
    s: [o('⛑️', 'Pôr o capacete'), o('🔒', 'Fechar a fivela'), o('🚲', 'Pedalar longe dos carros')],
    obj: 'soc-f1-transito-protecao',
  },
];

export const transitoSeguro: LearnGameDef = {
  id: 'transito-seguro',
  name: 'Trânsito Seguro',
  howTo: 'Escolha o jeito seguro de andar pela cidade.',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const s = pick(rng, SEMAFORO);
      return quizItem(rng, s, 'soc-f1-transito-pedestre', 'transito', 3, luz(s.cor, s.fig));
    }
    if (level === 2) return quizItem(rng, pick(rng, PEDESTRE), 'soc-f1-transito-pedestre', 'transito');
    if (level === 3) return quizItem(rng, pick(rng, PROTECAO), 'soc-f1-transito-protecao', 'transito');
    if (level === 4) return quizItem(rng, pick(rng, PLACAS), 'soc-f1-transito-pedestre', 'placa');
    const q = pick(rng, SEQS);
    // às vezes tira um passo do meio (a ordem continua certa) para variar
    const drop = q.s.length === 4 && rng() < 0.5 ? 1 + Math.floor(rng() * 2) : -1;
    const pieces = q.s.filter((_, i) => i !== drop);
    return {
      mold: 'order',
      key: `seq:${q.id}:${drop}`,
      objective: q.obj,
      prompt: q.q,
      hint: 'O que a gente faz antes de tudo?',
      explain: pieces.map((p) => `${p.emoji} ${p.text}`).join(' → '),
      pieces,
    };
  },
};
