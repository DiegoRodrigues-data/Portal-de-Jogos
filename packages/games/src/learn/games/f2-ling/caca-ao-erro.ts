// Caça ao Erro: acha a palavra errada da frase e escolhe a correção (ortografia,
// acento e pontuação, um tipo por nível; o último mistura tudo).
import { choices, pick, sample } from '../../gen';
import type { Item, LearnGameDef, Option } from '../../types';

/** Frase com "__" no lugar da palavra; `r` certa, `w` errada (com o erro típico), `a` outra errada. */
type Slip = { s: string; r: string; w: [string, string]; a?: [string, string] };

const SSC = 'f2-ling-s-ss-c';
const RR = 'f2-ling-r-rr';
const GJ = 'f2-ling-g-j';
const XCH = 'f2-ling-x-ch';
const SZ = 'f2-ling-s-z';
const MN = 'f2-ling-m-n';
const H = 'f2-ling-sem-h';
const FALA = 'f2-ling-escreveu-como-fala';
const AMAO = 'f2-ling-am-ao';
const FALTOU = 'f2-ling-acento-faltou';
const SOBROU = 'f2-ling-acento-sobrou';
const TONICA = 'f2-ling-tonica-errada';
const INTENCAO = 'f2-ling-pontuacao-intencao';
const VIRGULA = 'f2-ling-virgula';

const ORTO: Slip[] = [
  { s: 'Ganhei um __ da vovó.', r: 'abraço', w: ['abrasso', SSC], a: ['abraso', SSC] },
  { s: 'O __ latiu a noite toda.', r: 'cachorro', w: ['caxorro', XCH], a: ['cachoro', RR] },
  { s: 'Depois da chuva, a __ ficou molhada.', r: 'terra', w: ['tera', RR] },
  { s: 'O __ do tênis desamarrou.', r: 'cadarço', w: ['cadarso', SSC] },
  { s: 'A __ do vovô é de madeira.', r: 'casa', w: ['caza', SZ], a: ['cassa', SSC] },
  { s: 'Ele ganhou a __ da escola.', r: 'corrida', w: ['corida', RR] },
  { s: 'O __ voou para o ninho.', r: 'pássaro', w: ['pásaro', SSC], a: ['passaro', FALTOU] },
  { s: 'Guardei os brinquedos na __.', r: 'caixa', w: ['caicha', XCH], a: ['caxa', FALA] },
  { s: 'Hoje eu comi __ no almoço.', r: 'peixe', w: ['peiche', XCH], a: ['pexe', FALA] },
  { s: 'O __ derreteu no sol.', r: 'gelo', w: ['jelo', GJ] },
  { s: 'A __ comeu as folhas altas.', r: 'girafa', w: ['jirafa', GJ], a: ['girrafa', RR] },
  { s: 'Fiz uma __ para a mamãe.', r: 'surpresa', w: ['surpreza', SZ], a: ['supresa', FALA] },
  { s: 'Ponha o __ na cabeça.', r: 'chapéu', w: ['xapéu', XCH], a: ['chapeu', FALTOU] },
  { s: 'Hoje o dia está muito __.', r: 'quente', w: ['quenti', FALA] },
  { s: 'O __ brincou com a bola.', r: 'menino', w: ['mininu', FALA], a: ['minino', FALA] },
  { s: 'Tomei __ para a tosse.', r: 'xarope', w: ['charope', XCH] },
  { s: 'A sopa está na __.', r: 'tigela', w: ['tijela', GJ] },
  { s: 'O ônibus fez uma longa __.', r: 'viagem', w: ['viajem', GJ] },
  { s: 'A professora leu uma __.', r: 'história', w: ['istória', H], a: ['historia', FALTOU] },
  { s: 'Está na __ do recreio.', r: 'hora', w: ['ora', H] },
  { s: 'O __ apagou o fogo.', r: 'bombeiro', w: ['bonbeiro', MN] },
  { s: 'Brincamos no __ do sítio.', r: 'campo', w: ['canpo', MN] },
  { s: 'A __ ficou acesa a noite toda.', r: 'lâmpada', w: ['lânpada', MN], a: ['lampada', FALTOU] },
  { s: 'Ontem eles __ muito.', r: 'brincaram', w: ['brincarão', AMAO] },
  { s: 'Amanhã eles __ no parque.', r: 'correrão', w: ['correram', AMAO] },
  { s: 'O sabonete é bem __.', r: 'cheiroso', w: ['cheirozo', SZ] },
  { s: 'Que __ de flor!', r: 'beleza', w: ['belesa', SZ] },
  { s: 'Jogue o papel no __.', r: 'lixo', w: ['licho', XCH] },
  { s: 'Comi __ com feijão.', r: 'arroz', w: ['aroz', RR], a: ['arros', SZ] },
];

const ACENTO: Slip[] = [
  { s: 'Meu pai tomou __ com leite.', r: 'café', w: ['cafe', FALTOU], a: ['cáfe', TONICA] },
  { s: 'O __ nadou no rio.', r: 'jacaré', w: ['jacare', FALTOU], a: ['jácare', TONICA] },
  { s: 'Comprei um __ novo.', r: 'lápis', w: ['lapis', FALTOU], a: ['lapís', TONICA] },
  { s: 'A __ tocou no rádio.', r: 'música', w: ['musica', FALTOU], a: ['musíca', TONICA] },
  { s: 'Peguei o __ para a escola.', r: 'ônibus', w: ['onibus', FALTOU], a: ['onibús', TONICA] },
  { s: 'O __ me deu um remédio.', r: 'médico', w: ['medico', FALTOU], a: ['medíco', TONICA] },
  { s: 'A __ deu muitas flores.', r: 'árvore', w: ['arvore', FALTOU], a: ['arvóre', TONICA] },
  { s: 'Esse exercício é __.', r: 'fácil', w: ['facil', FALTOU], a: ['facíl', TONICA] },
  { s: 'O gato dormiu no __.', r: 'sofá', w: ['sofa', FALTOU], a: ['sófa', TONICA] },
  { s: 'Você viu o meu __?', r: 'boné', w: ['bone', FALTOU], a: ['bóne', TONICA] },
  { s: 'Ela mora no __ andar.', r: 'último', w: ['ultimo', FALTOU], a: ['ultímo', TONICA] },
  { s: 'O __ voou alto.', r: 'avião', w: ['aviao', FALTOU] },
  { s: 'Comi uma __ vermelha.', r: 'maçã', w: ['maça', FALTOU] },
  { s: 'Pus pouco __ no suco.', r: 'açúcar', w: ['açucar', FALTOU], a: ['áçucar', TONICA] },
  { s: 'O __ brilhou forte.', r: 'sol', w: ['sól', SOBROU] },
  { s: 'Ponha o prato na __.', r: 'mesa', w: ['mêsa', SOBROU], a: ['mesá', TONICA] },
  { s: 'A __ molhou o quintal.', r: 'chuva', w: ['chúva', SOBROU] },
  { s: 'O __ nadou no lago.', r: 'pato', w: ['páto', SOBROU], a: ['patô', TONICA] },
  { s: 'O __ caiu no chão.', r: 'copo', w: ['cópo', SOBROU] },
  { s: 'Ganhei uma __ nova.', r: 'bola', w: ['bóla', SOBROU], a: ['bolá', TONICA] },
  { s: 'O __ tem pelo macio.', r: 'coelho', w: ['coêlho', SOBROU] },
  { s: 'O __ cavou um buraco.', r: 'tatu', w: ['tatú', SOBROU], a: ['tátu', TONICA] },
  { s: 'Meu __ me buscou na escola.', r: 'avô', w: ['avo', FALTOU] },
  { s: 'A __ é cheia de livros.', r: 'biblioteca', w: ['bibliotéca', SOBROU] },
];

/** Pontuação: a frase certa e as erradas (com o erro típico). */
const PONTO: { r: string; w: [string, string]; a?: [string, string] }[] = [
  {
    r: 'Onde está o meu boné?',
    w: ['Onde está o meu boné.', INTENCAO],
    a: ['Onde, está o meu boné?', VIRGULA],
  },
  {
    r: 'Comprei maçã, banana e uva.',
    w: ['Comprei maçã banana e uva.', VIRGULA],
    a: ['Comprei, maçã banana e uva.', VIRGULA],
  },
  { r: 'Que susto você me deu!', w: ['Que susto você me deu?', INTENCAO] },
  {
    r: 'Quantos anos você tem?',
    w: ['Quantos anos você tem.', INTENCAO],
    a: ['Quantos anos, você tem?', VIRGULA],
  },
  { r: 'Ana, venha jantar!', w: ['Ana venha jantar!', VIRGULA], a: ['Ana, venha jantar?', INTENCAO] },
  { r: 'Na feira tinha alface, cenoura e tomate.', w: ['Na feira tinha alface cenoura e tomate.', VIRGULA] },
  { r: 'Você quer suco ou água?', w: ['Você quer suco ou água.', INTENCAO] },
  {
    r: 'Pedro, cuidado com o degrau!',
    w: ['Pedro cuidado com o degrau!', VIRGULA],
    a: ['Pedro, cuidado com o degrau?', INTENCAO],
  },
  { r: 'Por que o céu é azul?', w: ['Por que o céu é azul.', INTENCAO] },
  {
    r: 'Levei lápis, borracha e régua.',
    w: ['Levei lápis borracha e régua.', VIRGULA],
    a: ['Levei, lápis, borracha e régua.', VIRGULA],
  },
  { r: 'Como você se chama?', w: ['Como você se chama.', INTENCAO] },
  { r: 'Oba, hoje tem piquenique!', w: ['Oba, hoje tem piquenique?', INTENCAO] },
  {
    r: 'Mãe, posso brincar lá fora?',
    w: ['Mãe posso brincar lá fora?', VIRGULA],
    a: ['Mãe, posso brincar lá fora.', INTENCAO],
  },
  { r: 'Vi gatos, cães e coelhos no abrigo.', w: ['Vi gatos cães e coelhos no abrigo.', VIRGULA] },
  { r: 'Que bolo gostoso!', w: ['Que bolo gostoso?', INTENCAO], a: ['Que, bolo gostoso!', VIRGULA] },
  { r: 'Lia, você trouxe o livro?', w: ['Lia você trouxe o livro?', VIRGULA] },
];

const WHY: Record<string, string> = {
  [SSC]: 'Entre vogais, um S só soa como Z; o som de S se escreve com SS ou Ç.',
  [RR]: 'Entre vogais, o R forte é RR e o fraco é um R só.',
  [GJ]: 'GE/GI e JE/JI soam igual: é preciso lembrar a grafia.',
  [XCH]: 'X e CH soam igual: depois de ditongo (ai, ei) vem X; nas outras, é lembrar a grafia.',
  [SZ]: 'Pense na família: belo → beleza (Z); surpresa e cheiroso são com S.',
  [MN]: 'Antes de P e B, sempre M.',
  [H]: 'O H do começo não tem som, mas está lá.',
  [FALA]: 'Na fala o som muda, mas a escrita continua a mesma.',
  [AMAO]: 'Passado (ontem) termina em -AM; futuro (amanhã), em -ÃO.',
  [FALTOU]: 'Esta palavra leva acento (ou til).',
  [SOBROU]: 'Esta palavra não leva acento.',
  [TONICA]: 'O acento fica na sílaba mais forte.',
};

const HINT_FIND: Record<string, string> = {
  [SSC]: 'Leia devagar: alguma palavra tem S, SS ou Ç no lugar errado?',
  [RR]: 'Procure uma palavra com R forte ou fraco escrito do jeito errado.',
  [GJ]: 'Procure uma palavra com G ou J.',
  [XCH]: 'Procure uma palavra com X ou CH.',
  [SZ]: 'Procure uma palavra com S ou Z.',
  [MN]: 'Procure uma palavra com N antes de P ou B.',
  [H]: 'Alguma palavra perdeu uma letra do começo?',
  [FALA]: 'Alguma palavra foi escrita do jeito que se fala?',
  [AMAO]: 'Olhe o tempo da frase: ontem ou amanhã?',
  [FALTOU]: 'Procure uma palavra que deveria ter acento.',
  [SOBROU]: 'Procure um acento que não devia estar ali.',
  [TONICA]: 'Procure um acento fora da sílaba forte.',
};

/** Palavras da frase (sem pontuação) para serem os distratores de "qual está errada?". */
const words = (s: string) =>
  [...new Set(s.split(/\s+/).map((x) => x.replace(/[.,!?]/g, '')))].filter((x) => x.length >= 3);

function find(rng: () => number, slip: Slip, objective: string, level: number): Item {
  const [wrong, tag] = slip.w;
  const sentence = slip.s.replace('__', wrong);
  const others = words(slip.s.replace('__', '')).filter((x) => x !== wrong);
  const { options, answer } = choices(
    rng,
    { text: wrong },
    sample(rng, others, 3).map((t) => ({ text: t })),
    level >= 3 ? 4 : 3,
  );
  return {
    mold: 'choice',
    key: `erro:f:${slip.r}`,
    objective,
    prompt: 'Qual palavra está com erro?',
    visual: { kind: 'big', text: sentence },
    hint: HINT_FIND[tag],
    explain: `O certo é «${slip.r}». ${WHY[tag]}`,
    options,
    answer,
  };
}

function fix(rng: () => number, slip: Slip, objective: string): Item {
  const [wrong, tag] = slip.w;
  const wrongOpts: Option[] = [{ text: wrong, error: tag }];
  if (slip.a) wrongOpts.push({ text: slip.a[0], error: slip.a[1] });
  const { options, answer } = choices(rng, { text: slip.r }, wrongOpts, 3);
  return {
    mold: 'choice',
    key: `erro:c:${slip.r}`,
    objective,
    prompt: 'Qual é o jeito certo de escrever?',
    visual: { kind: 'big', text: slip.s.replace('__', '___') },
    hint: HINT_FIND[tag]
      .replace('Procure uma palavra', 'Pense na palavra')
      .replace('Alguma palavra', 'A palavra'),
    explain: `${slip.s.replace('__', slip.r)} ${WHY[tag]}`,
    options,
    answer,
  };
}

function punct(rng: () => number, i: number): Item {
  const p = PONTO[i];
  const wrongOpts: Option[] = [{ text: p.w[0], error: p.w[1] }];
  if (p.a) wrongOpts.push({ text: p.a[0], error: p.a[1] });
  const comma = p.w[1] === VIRGULA || p.r.includes(',');
  const { options, answer } = choices(rng, { text: p.r }, wrongOpts, 3);
  return {
    mold: 'choice',
    key: `erro:p:${i}`,
    objective: comma ? 'lin-f2-pontuacao-falas' : 'lin-f2-pontuacao',
    prompt: 'Qual frase está pontuada certo?',
    hint: comma
      ? 'Leia em voz alta: onde você faz uma pausa? Lista e nome de quem é chamado pedem vírgula.'
      : 'Leia em voz alta: é pergunta, espanto ou só uma informação?',
    explain: comma
      ? `${p.r} A vírgula separa os itens da lista e o nome de quem é chamado.`
      : `${p.r} Pergunta termina com ?, espanto com ! e informação com ponto final.`,
    options,
    answer,
  };
}

export const cacaAoErro: LearnGameDef = {
  id: 'caca-ao-erro',
  name: 'Caça ao Erro',
  howTo: 'Leia a frase, ache o erro e escolha o jeito certo.',
  levels: 6,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng) {
    const kind =
      level === 6
        ? pick(rng, ['of', 'oc', 'af', 'ac', 'p'] as const)
        : (['of', 'oc', 'af', 'ac', 'p'] as const)[level - 1];
    if (kind === 'p') return punct(rng, Math.floor(rng() * PONTO.length));
    const ace = kind[0] === 'a';
    const slip = pick(rng, ace ? ACENTO : ORTO);
    const objective = ace ? 'lin-f2-acentuar' : 'lin-f2-revisar';
    return kind[1] === 'f' ? find(rng, slip, objective, level) : fix(rng, slip, objective);
  },
};
