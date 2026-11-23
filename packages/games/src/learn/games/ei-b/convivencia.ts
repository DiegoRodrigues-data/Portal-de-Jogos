// Emoções e convivência (4 e 5 anos): dar nome às emoções pelo rosto, perceber como alguém se
// sente numa situação e escolher atitudes gentis (ajudar, dividir, esperar a vez, conversar).
import { choices, pick, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option, Visual } from '../../types';
import { fresh } from './util';

// ------------------------------------------------------------------ Carinhas do Guará

type Emo = 'feliz' | 'triste' | 'bravo' | 'medo' | 'surpreso' | 'amor';
const EMO: Record<Emo, { faces: string[]; nome: string; estado: string; dica: string }> = {
  feliz: {
    faces: ['😀', '😄', '😊'],
    nome: 'feliz',
    estado: 'feliz',
    dica: 'A boca sorri, virada para cima.',
  },
  triste: {
    faces: ['😢', '😞', '😭'],
    nome: 'triste',
    estado: 'triste',
    dica: 'A boca fica para baixo e às vezes sai lágrima.',
  },
  bravo: {
    faces: ['😠', '😡'],
    nome: 'brava',
    estado: 'bravo',
    dica: 'As sobrancelhas descem e a cara fica fechada.',
  },
  medo: {
    faces: ['😨', '😱'],
    nome: 'com medo',
    estado: 'com medo',
    dica: 'Os olhos arregalam e a pessoa quer fugir.',
  },
  surpreso: {
    faces: ['😲', '😮'],
    nome: 'surpresa',
    estado: 'surpreso',
    dica: 'A boca abre em "ó", sem estar assustada.',
  },
  amor: {
    faces: ['🥰', '😍'],
    nome: 'cheia de amor',
    estado: 'cheio de amor',
    dica: 'Os olhos ficam doces, cheios de carinho.',
  },
};
const OPOSTA: Partial<Record<Emo, Emo>> = {
  feliz: 'triste',
  triste: 'feliz',
  medo: 'surpreso',
  surpreso: 'medo',
};
const emoError = (right: Emo, wrong: Emo) =>
  OPOSTA[right] === wrong
    ? right === 'feliz' || right === 'triste'
      ? 'ei-b-emocao-oposta'
      : 'ei-b-medo-surpresa'
    : undefined;

/** Situações: o que aconteceu, a cena e a emoção esperada (e as que também fazem sentido). */
type Situacao = { id: string; frase: string; cena: string[]; emo: Emo; tambem: Emo[] };
const SIT = (id: string, frase: string, cena: string[], emo: Emo, tambem: Emo[] = []): Situacao => ({
  id,
  frase,
  cena,
  emo,
  tambem,
});
export const SITUACOES: Situacao[] = [
  SIT('presente', 'Ela ganhou um presente.', ['👧', '🎁'], 'feliz', ['surpreso', 'amor']),
  SIT('sorvete', 'O sorvete dele caiu no chão.', ['👦', '🍦'], 'triste', ['bravo']),
  SIT('torre', 'Derrubaram a torre que ela montou.', ['👧', '🧱'], 'bravo', ['triste', 'surpreso']),
  SIT('trovao', 'Um trovão bem forte, no escuro.', ['🧒', '⛈️'], 'medo', ['surpreso']),
  SIT('abraco', 'A vovó deu um abraço apertado.', ['👵', '🧒'], 'amor', ['feliz']),
  SIT('aniversario', 'Hoje é a festa de aniversário dele.', ['👦', '🎂'], 'feliz', ['amor', 'surpreso']),
  SIT('ursinho', 'Ela perdeu o ursinho preferido.', ['👧', '🧸'], 'triste', ['medo']),
  SIT('brinquedo', 'Pegaram o carrinho dele sem pedir.', ['👦', '🚗'], 'bravo', ['triste']),
  SIT('cachorro', 'Um cachorro enorme latiu para ela.', ['👧', '🐕'], 'medo', ['surpreso']),
  SIT('magico', 'O mágico tirou um coelho da cartola!', ['🎩', '🐰'], 'surpreso', ['feliz']),
  SIT('sozinho', 'Ninguém quis brincar com ele no recreio.', ['👦', '🛝'], 'triste'),
  SIT('aranha', 'Uma aranha subiu no braço dele.', ['🧒', '🕷️'], 'medo', ['surpreso']),
  SIT('gatinho', 'Ela fez carinho no gatinho.', ['👧', '🐱'], 'amor', ['feliz']),
  SIT('joelho', 'Ele caiu e machucou o joelho.', ['👦', '🩹'], 'triste'),
  SIT('balao', 'Um balão estourou de repente: pou!', ['🧒', '🎈'], 'surpreso', ['medo']),
  SIT('medalha', 'Ela ganhou uma medalha na corrida.', ['👧', '🏅'], 'feliz', ['surpreso']),
  SIT('desenho', 'O irmão rabiscou o desenho dele.', ['👦', '🖍️'], 'bravo', ['triste']),
  SIT('surpresa', 'Abriu a porta e todos gritaram: surpresa!', ['🧒', '🎉'], 'surpreso', ['feliz']),
  SIT('bebe', 'Ele segurou o irmãozinho que nasceu.', ['👦', '👶'], 'amor', ['feliz']),
  SIT('mudou', 'O melhor amigo dela mudou de cidade.', ['👧', '🚚'], 'triste'),
];

const ALL_EMO = Object.keys(EMO) as Emo[];
const cena = (s: Situacao): Visual => ({
  kind: 'scene',
  items: [
    { e: s.cena[0], x: 36, y: 55, s: 2.4 },
    { e: s.cena[1], x: 66, y: 60, s: 1.9 },
  ],
});

export const carinhasDoGuara: LearnGameDef = {
  id: 'carinhas-do-guara',
  name: 'Carinhas do Guará',
  howTo: 'Descubra o que cada carinha está sentindo.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    if (level <= 2) {
      // dar nome à emoção: "toque na carinha triste"
      const pool: Emo[] = level === 1 ? ['feliz', 'triste', 'bravo'] : ALL_EMO;
      // prefere uma emoção que ainda não saiu nesta partida (com qualquer carinha)
      const left = pool.filter((x) => ![...ctx.used].some((k) => k.startsWith(`carinha:${x}:`)));
      const e = pick(rng, left.length ? left : pool);
      const face = (x: Emo) => pick(rng, EMO[x].faces);
      // distratores: a emoção oposta primeiro (o engano mais comum)
      const others = shuffle(
        rng,
        pool.filter((x) => x !== e),
      ).sort((a, b) => (OPOSTA[e] === a ? -1 : 0) - (OPOSTA[e] === b ? -1 : 0));
      const right = face(e);
      return {
        mold: 'choice',
        key: `carinha:${e}:${right}`,
        objective: 'emo-ei-nomear',
        prompt: `Toque na carinha ${EMO[e].nome}.`,
        hint: EMO[e].dica,
        explain: `${right} Esta é a carinha ${EMO[e].nome}. ${EMO[e].dica}`,
        ...choices(
          rng,
          { emoji: right },
          others.map((x) => ({ emoji: face(x), error: emoError(e, x) })),
          level === 1 ? 2 : 3,
        ),
      };
    }
    // como ele se sente nesta situação?
    const s = fresh(rng, SITUACOES, (x) => `sente:${x.id}`, ctx);
    const wrong: Option[] = shuffle(
      rng,
      ALL_EMO.filter((x) => x !== s.emo && !s.tambem.includes(x)),
    )
      .sort((a, b) => (OPOSTA[s.emo] === a ? -1 : 0) - (OPOSTA[s.emo] === b ? -1 : 0))
      .map((x) => ({ emoji: EMO[x].faces[0], error: emoError(s.emo, x) }));
    return {
      mold: 'choice',
      key: `sente:${s.id}`,
      objective: 'emo-ei-situacao',
      prompt: `${s.frase} Como se sente?`,
      visual: cena(s),
      hint: 'E se fosse com você? Como você ia ficar?',
      explain: `Quem passa por isso costuma ficar ${EMO[s.emo].estado}. Tudo bem sentir isso!`,
      ...choices(rng, { emoji: EMO[s.emo].faces[0] }, wrong, level === 3 ? 3 : 4),
    };
  },
};

// ------------------------------------------------------------------ O Que Eu Faço?

type Acao = { e: string; text: string; error?: string };
const A = (e: string, text: string, error?: string): Acao => ({ e, text, error });
const AJUDAR = A('🤝', 'ajudar');
const RIR = A('😂', 'rir', 'ei-b-rir-do-outro');
const FUGIR = A('🏃', 'sair correndo', 'ei-b-ignorar');
const IGNORAR = A('🙈', 'fingir que não viu', 'ei-b-ignorar');
const EMPURRAR = A('💢', 'empurrar', 'ei-b-agressao');
const PUXAR = A('😤', 'puxar com força', 'ei-b-agressao');
const GRITAR = A('📢', 'gritar', 'ei-b-agressao');
const JOGAR = A('💥', 'jogar as coisas', 'ei-b-agressao');
const FURAR = A('⏩', 'passar na frente', 'ei-b-nao-esperar');
const ESCONDER = A('🫣', 'esconder', 'ei-b-nao-esperar');
const SOZINHO = A('😋', 'comer tudo sozinho', 'ei-b-nao-esperar');

type Caso = {
  id: string;
  frase: string;
  cena: string;
  certo: Acao;
  errados: Acao[];
  tipo: 'ajuda' | 'conflito';
  porque: string;
};
const K = (
  tipo: Caso['tipo'],
  id: string,
  frase: string,
  cena: string,
  certo: Acao,
  errados: Acao[],
  porque: string,
): Caso => ({ tipo, id, frase, cena, certo, errados, porque });

export const CASOS: Caso[] = [
  K(
    'ajuda',
    'caiu',
    'Seu amigo caiu e está chorando.',
    '🧒😭',
    AJUDAR,
    [RIR, FUGIR, IGNORAR],
    'Ajudar a levantar e chamar um adulto mostra que você se importa.',
  ),
  K(
    'ajuda',
    'sozinho',
    'Um colega está sozinho e triste.',
    '🧒😢',
    A('👋', 'chamar para brincar'),
    [IGNORAR, RIR],
    'Chamar para brincar deixa o colega feliz de novo.',
  ),
  K(
    'ajuda',
    'lanche',
    'Seu amigo esqueceu o lanche.',
    '🧒🥪',
    A('🥪', 'dividir o lanche'),
    [SOZINHO, RIR, IGNORAR],
    'Dividir é cuidar do amigo.',
  ),
  K(
    'ajuda',
    'sacolas',
    'A vovó está com sacolas pesadas.',
    '👵🛍️',
    A('🤝', 'ajudar a carregar'),
    [IGNORAR, FUGIR],
    'Ajudar quem precisa deixa tudo mais leve.',
  ),
  K(
    'ajuda',
    'sede',
    'O cachorrinho está com sede.',
    '🐶💧',
    A('💧', 'dar água'),
    [IGNORAR, FUGIR],
    'Os bichos também precisam do nosso cuidado.',
  ),
  K(
    'ajuda',
    'novo',
    'Chegou um aluno novo na turma.',
    '🧒🏫',
    A('👋', 'dizer oi'),
    [IGNORAR, RIR],
    'Dizer oi ajuda quem é novo a se sentir em casa.',
  ),
  K(
    'ajuda',
    'bebe',
    'O bebê está dormindo.',
    '👶😴',
    A('🤫', 'falar baixinho'),
    [GRITAR, A('🥁', 'tocar tambor', 'ei-b-ignorar')],
    'Falar baixinho respeita o sono do bebê.',
  ),
  K(
    'ajuda',
    'guardar',
    'A brincadeira acabou. Tem brinquedo no chão.',
    '🧸🧱',
    A('📦', 'ajudar a guardar'),
    [FUGIR, IGNORAR],
    'Quem brinca junto guarda junto.',
  ),
  K(
    'ajuda',
    'desenho',
    'Seu amigo mostrou o desenho dele.',
    '🧒🖍️',
    A('👏', 'elogiar'),
    [RIR, IGNORAR],
    'Elogiar deixa o amigo contente com o que fez.',
  ),
  K(
    'ajuda',
    'planta',
    'A plantinha da sala está murcha.',
    '🥀',
    A('💧', 'regar'),
    [IGNORAR, FUGIR],
    'As plantas precisam de água para viver.',
  ),
  K(
    'conflito',
    'mesmo',
    'Vocês dois querem o mesmo brinquedo.',
    '🧒🧸🧒',
    A('🔄', 'revezar'),
    [PUXAR, ESCONDER, GRITAR],
    'Revezando, cada um brinca um pouco e ninguém briga.',
  ),
  K(
    'conflito',
    'fila',
    'Tem fila para o escorregador.',
    '🛝🧒🧒',
    A('⏳', 'esperar a vez'),
    [FURAR, EMPURRAR],
    'Esperar a vez é justo com todo mundo.',
  ),
  K(
    'conflito',
    'suco',
    'Você derrubou o suco do amigo.',
    '🧃💦',
    A('🙇', 'pedir desculpas'),
    [FUGIR, RIR, ESCONDER],
    'Pedir desculpas e ajudar a limpar conserta o que aconteceu.',
  ),
  K(
    'conflito',
    'raiva',
    'Você está com muita raiva.',
    '😠',
    A('🌬️', 'respirar fundo'),
    [EMPURRAR, JOGAR, GRITAR],
    'Respirar fundo acalma; depois dá para conversar.',
  ),
  K(
    'conflito',
    'perdeu',
    'Você perdeu no jogo.',
    '🎲😞',
    A('👏', 'dar parabéns'),
    [JOGAR, GRITAR],
    'Perder faz parte. Na próxima a gente tenta de novo!',
  ),
  K(
    'conflito',
    'lapis',
    'O amigo pegou seu lápis sem pedir.',
    '✏️🧒',
    A('💬', 'conversar com calma'),
    [EMPURRAR, GRITAR, PUXAR],
    'Conversando com calma, o amigo entende e devolve.',
  ),
  K(
    'conflito',
    'falando',
    'Um amigo está contando uma história.',
    '🧒🗣️',
    A('👂', 'ouvir'),
    [A('📢', 'falar junto, bem alto', 'ei-b-nao-esperar'), IGNORAR],
    'Ouvir e esperar a vez de falar é respeitar.',
  ),
  K(
    'conflito',
    'balanco',
    'Só tem um balanço e vocês são dois.',
    '🧒🧒',
    A('🔄', 'revezar'),
    [FURAR, EMPURRAR],
    'Revezando, os dois brincam.',
  ),
  K(
    'conflito',
    'jeito',
    'O amigo quer brincar de outro jeito.',
    '🧒🤷',
    A('🤝', 'combinar juntos'),
    [GRITAR, A('😤', 'ir embora bravo', 'ei-b-nao-esperar')],
    'Combinando, dá para brincar do jeito dos dois.',
  ),
  K(
    'conflito',
    'ganhou',
    'O amigo ganhou a corrida, e você não.',
    '🏃🏅',
    A('👏', 'dar parabéns'),
    [EMPURRAR, A('😤', 'ficar emburrado', 'ei-b-nao-esperar')],
    'Dar parabéns é ser bom amigo, ganhando ou perdendo.',
  ),
];

export const oQueEuFaco: LearnGameDef = {
  id: 'o-que-eu-faco',
  name: 'O Que Eu Faço?',
  howTo: 'Ouça o que aconteceu e escolha a atitude mais gentil.',
  levels: 3,
  rounds: 5,
  scene: 'sala',
  generate(level, rng, ctx) {
    const pool = CASOS.filter((c) =>
      level === 1 ? c.tipo === 'ajuda' : level === 3 ? c.tipo === 'conflito' : true,
    );
    const c = fresh(rng, pool, (x) => `atitude:${x.id}`, ctx);
    const opt = (a: Acao): Option => ({ emoji: a.e, text: a.text, error: a.error });
    return {
      mold: 'choice',
      key: `atitude:${c.id}`,
      objective: c.tipo === 'ajuda' ? 'soc-ei-ajudar' : 'soc-ei-conflitos',
      prompt: `${c.frase} O que você faz?`,
      visual: { kind: 'big', text: c.cena },
      hint: 'Pense: o que deixa todo mundo bem?',
      explain: c.porque,
      ...choices(
        rng,
        { emoji: c.certo.e, text: c.certo.text },
        shuffle(rng, c.errados).map(opt),
        level === 1 ? 2 : 3,
      ),
    };
  },
};
