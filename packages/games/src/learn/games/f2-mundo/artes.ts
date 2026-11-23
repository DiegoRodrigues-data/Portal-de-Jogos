// Artes e música (8–10 anos): Leitura de Ritmo e Galeria do Guará.
import { choices, int, numberChoices, pick, sample, shuffle } from '../../gen';
import type { Item, LearnGameDef, Option, Visual } from '../../types';
import { type Fact, quiz } from './quiz';

// ------------------------------------------------------------------ Leitura de Ritmo

type Fig = 'Q' | 'E' | 'H' | 'R';
/** Figuras: símbolo, sílaba de leitura, tempos e onde cai cada toque (em tempos). */
const FIG: Record<Fig, { g: string; s: string; beats: number; on: number[] }> = {
  Q: { g: '♩', s: 'TÁ', beats: 1, on: [0] },
  E: { g: '♫', s: 'TI-TI', beats: 1, on: [0, 0.5] },
  H: { g: '𝅗𝅥', s: 'TÁ-Á', beats: 2, on: [0] },
  R: { g: '🤫', s: '(sh)', beats: 1, on: [] },
};
const BEAT_MS = 600;
const FD = 'f2-mundo-figura-duracao';

/** Sequência que soma `beats` tempos, começando com uma nota. */
function rhythmSeq(rng: () => number, figs: Fig[], beats: number, need?: Fig): Fig[] {
  for (;;) {
    const seq: Fig[] = [];
    let total = 0;
    while (total < beats) {
      const f = pick(
        rng,
        figs.filter(
          (x) =>
            total + FIG[x].beats <= beats && (x !== 'R' || (seq.length > 0 && seq[seq.length - 1] !== 'R')),
        ),
      );
      seq.push(f);
      total += FIG[f].beats;
    }
    if (!need || seq.includes(need)) return seq;
  }
}

function scoreVisual(seq: Fig[]): Visual {
  let acc = 0;
  const sep = seq.map((f) => {
    acc += FIG[f].beats;
    return acc % 4 === 0 ? '|' : '';
  });
  return { kind: 'row', items: seq.map((f) => ({ kind: 'big', text: FIG[f].g })), sep };
}

function onsets(seq: Fig[]): number[] {
  const out: number[] = [];
  let t = 0;
  for (const f of seq) {
    for (const o of FIG[f].on) out.push(Math.round((t + o) * BEAT_MS));
    t += FIG[f].beats;
  }
  return out;
}

const RITMO_FATOS: Fact[] = [
  {
    k: 'seminima',
    q: 'Quantos tempos vale a semínima ♩ (TÁ)?',
    a: '1 tempo',
    w: [
      ['2 tempos', FD],
      ['Meio tempo', FD],
    ],
    hint: 'É a figura do pulso, como o tique-taque.',
    ex: 'A semínima ♩ vale 1 tempo.',
  },
  {
    k: 'colcheias',
    q: '♫ são duas colcheias (TI-TI). Juntas, valem quanto?',
    a: '1 tempo',
    w: [
      ['2 tempos', FD],
      ['4 tempos', FD],
    ],
    hint: 'São dois toques rápidos no lugar de um TÁ.',
    ex: 'Duas colcheias ♫ cabem em 1 tempo: cada uma vale meio tempo.',
  },
  {
    k: 'minima',
    q: 'Quantos tempos vale a mínima 𝅗𝅥 (TÁ-Á)?',
    a: '2 tempos',
    w: [
      ['1 tempo', FD],
      ['4 tempos', FD],
    ],
    hint: 'O som fica esticado: TÁ-Á.',
    ex: 'A mínima vale 2 tempos: o mesmo que duas semínimas.',
  },
  {
    k: 'colcheia',
    q: 'Uma colcheia ♪ sozinha vale quanto?',
    a: 'Meio tempo',
    w: [
      ['1 tempo', FD],
      ['2 tempos', FD],
    ],
    hint: 'Duas delas formam um tempo.',
    ex: 'A colcheia ♪ vale meio tempo.',
  },
  {
    k: 'pausa',
    q: 'O que a pausa pede para fazer?',
    a: 'Ficar em silêncio pelo tempo dela',
    w: ['Tocar mais forte', 'Tocar duas vezes'],
    hint: 'Pausa também é música.',
    ex: 'A pausa é um silêncio medido: conta o tempo sem tocar.',
  },
  {
    k: 'silaba-ta',
    q: 'Que sílaba usamos para ler ♩?',
    a: 'TÁ',
    w: [
      ['TI-TI', FD],
      ['TÁ-Á', FD],
    ],
    hint: 'Um som curto, um tempo.',
    ex: '♩ = TÁ; ♫ = TI-TI; mínima = TÁ-Á.',
  },
  {
    k: 'silaba-titi',
    q: 'Que sílabas usamos para ler ♫?',
    a: 'TI-TI',
    w: [
      ['TÁ', FD],
      ['TÁ-Á', FD],
    ],
    hint: 'Dois sons rapidinhos.',
    ex: '♫ = TI-TI: dois toques no mesmo tempo.',
  },
  {
    k: 'cabem-colcheias',
    q: 'Quantas colcheias cabem no tempo de uma semínima?',
    a: '2',
    w: [
      ['1', FD],
      ['4', FD],
    ],
    hint: 'TI-TI no lugar de TÁ.',
    ex: 'Duas colcheias = uma semínima.',
  },
  {
    k: 'cabem-seminimas',
    q: 'Quantas semínimas cabem numa mínima?',
    a: '2',
    w: [
      ['1', FD],
      ['3', FD],
    ],
    hint: 'TÁ-Á tem dois tempos.',
    ex: 'Uma mínima = duas semínimas.',
  },
  {
    k: 'pulso',
    q: 'O que é o pulso da música?',
    a: 'A batida regular, como o tique-taque do relógio',
    w: ['A música mais alta', 'O nome do cantor'],
    hint: 'É o que a gente marca batendo o pé.',
    ex: 'O pulso é a batida constante que segura o ritmo.',
  },
];

export const leituraDeRitmo: LearnGameDef = {
  id: 'leitura-de-ritmo',
  name: 'Leitura de Ritmo',
  howTo: 'Leia as figuras de ritmo (TÁ, TI-TI, TÁ-Á, pausa) e toque no tempo certo.',
  levels: 5,
  rounds: 8,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    if (level === 1)
      return quiz(rng, ctx, RITMO_FATOS, { objective: 'art-f2-figuras-ritmicas', prefix: 'ritmo:fig' });
    if (level === 2) {
      const total = int(rng, 3, 6);
      const seq = rhythmSeq(rng, ['Q', 'E', 'H', 'R'], total);
      const askBeats = rng() < 0.5;
      const value = askBeats ? total : onsets(seq).length;
      const naive = seq.length;
      const { options, answer } = numberChoices(rng, value, {
        min: 1,
        max: 12,
        total: 3,
        extra: naive !== value ? [{ value: naive, error: FD }] : [],
      });
      return {
        mold: 'choice',
        key: `ritmo:conta:${askBeats ? 't' : 'p'}:${seq.join('')}`,
        objective: 'art-f2-figuras-ritmicas',
        prompt: askBeats ? 'Quantos tempos tem este ritmo?' : 'Quantas palmas você bate neste ritmo?',
        visual: scoreVisual(seq),
        hint: askBeats
          ? '♩ e ♫ valem 1 tempo cada; a mínima, 2; a pausa 🤫, 1.'
          : '♩ = 1 palma, ♫ = 2 palmas, mínima = 1 palma longa, pausa = nenhuma.',
        explain: `${seq.map((f) => FIG[f].s).join(' ')}: ${askBeats ? `${value} tempos` : `${value} palmas`}.`,
        options,
        answer,
      };
    }
    const figs: Fig[] = level === 3 ? ['Q', 'E'] : level === 4 ? ['Q', 'E', 'R'] : ['Q', 'E', 'H', 'R'];
    const beats = level === 5 ? 8 : 4;
    const seq = rhythmSeq(rng, figs, beats, level === 4 ? 'R' : level === 5 ? 'H' : undefined);
    return {
      mold: 'tap',
      key: `ritmo:toca:${seq.join('')}`,
      objective: 'art-f2-pulso',
      prompt: `Leia e toque: ${seq.map((f) => FIG[f].s).join(' ')}`,
      say: `Leia e toque o ritmo: ${seq.map((f) => FIG[f].s).join(', ')}`,
      visual: scoreVisual(seq),
      hint: 'Fale as sílabas baixinho enquanto toca; na pausa, fique quietinho.',
      explain: `${seq.map((f) => `${FIG[f].g} ${FIG[f].s}`).join(' · ')}`,
      rhythm: onsets(seq),
      emoji: '🥁',
    };
  },
};

// ------------------------------------------------------------------ Galeria do Guará

const QUENTES = [
  { t: 'Vermelho', c: '#e03131' },
  { t: 'Laranja', c: '#f76707' },
  { t: 'Amarelo', c: '#f59f00' },
  { t: 'Vermelho-escuro', c: '#a61e4d' },
  { t: 'Amarelo-ouro', c: '#fab005' },
];
const FRIAS = [
  { t: 'Azul', c: '#1c7ed6' },
  { t: 'Verde', c: '#2f9e44' },
  { t: 'Roxo', c: '#7048e8' },
  { t: 'Azul-claro', c: '#4dabf7' },
  { t: 'Verde-água', c: '#12b886' },
  { t: 'Anil', c: '#364fc7' },
];
const COR: Record<string, string> = {
  vermelho: '#e03131',
  amarelo: '#fab005',
  azul: '#1c7ed6',
  laranja: '#f76707',
  verde: '#2f9e44',
  roxo: '#7048e8',
};
const MISTURAS: [string, string, string][] = [
  ['amarelo', 'azul', 'verde'],
  ['vermelho', 'amarelo', 'laranja'],
  ['vermelho', 'azul', 'roxo'],
];
const CM = 'f2-mundo-cor-mistura';
const QF = 'f2-mundo-quente-fria';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const CORES_FATOS: Fact[] = [
  {
    k: 'primarias',
    q: 'Quais são as cores primárias das tintas?',
    a: 'Vermelho, amarelo e azul',
    w: [['Verde, laranja e roxo', CM], 'Preto, branco e cinza'],
    hint: 'São as cores que não se fazem misturando outras.',
    ex: 'Vermelho, amarelo e azul são primárias; misturando duas delas saem as secundárias.',
  },
  {
    k: 'secundaria',
    q: 'O laranja é uma cor...',
    a: 'Secundária: vermelho + amarelo',
    w: [
      ['Primária: não dá para fazer', CM],
      ['Secundária: azul + amarelo', CM],
    ],
    hint: 'Pense numa mexerica: tem um pouco de vermelho e de amarelo.',
    ex: 'Laranja = vermelho + amarelo.',
  },
  {
    k: 'rosa',
    q: 'Vermelho + branco dá...',
    a: 'Rosa',
    w: [
      ['Roxo', CM],
      ['Laranja', CM],
    ],
    hint: 'O branco deixa a cor mais clara.',
    ex: 'Branco clareia: vermelho + branco = rosa.',
  },
  {
    k: 'cinza',
    q: 'Preto + branco dá...',
    a: 'Cinza',
    w: [
      ['Marrom', CM],
      ['Azul-escuro', CM],
    ],
    hint: 'É a cor de um dia nublado.',
    ex: 'Preto + branco = cinza.',
  },
  {
    k: 'fazer-verde',
    q: 'Para fazer verde, que cores misturo?',
    a: 'Amarelo e azul',
    w: [
      ['Vermelho e azul', CM],
      ['Vermelho e amarelo', CM],
    ],
    hint: 'Uma é a cor do sol; a outra, do céu.',
    ex: 'Amarelo + azul = verde.',
  },
  {
    k: 'fazer-roxo',
    q: 'Para fazer roxo, que cores misturo?',
    a: 'Vermelho e azul',
    w: [
      ['Amarelo e azul', CM],
      ['Vermelho e amarelo', CM],
    ],
    hint: 'Pense na uva: um pouco de vermelho e de azul.',
    ex: 'Vermelho + azul = roxo (violeta).',
  },
];

const SIMETRICAS = ['A', 'H', 'M', 'O', 'T', 'U', 'V', 'W', 'X', 'Y'];
const ASSIMETRICAS = ['F', 'G', 'J', 'L', 'N', 'P', 'R', 'S', 'Z'];
const PADRAO_SETS = [
  ['circle:#e03131', 'triangle:#1c7ed6', 'square:#f59f00'],
  ['🔺', '🔵', '🟨'],
  ['star:#ae3ec9', 'heart:#e03131', 'diamond:#1c7ed6'],
  ['🌸', '🍃', '🌼'],
];
const UNIDADES: Record<string, number[]> = {
  ABC: [0, 1, 2],
  AABB: [0, 0, 1, 1],
  ABAC: [0, 1, 0, 2],
  ABBC: [0, 1, 1, 2],
};

const ARTISTAS: Fact[] = [
  {
    k: 'abaporu',
    q: 'Quem pintou o "Abaporu", com um pé enorme, um cacto e o sol?',
    a: 'Tarsila do Amaral',
    w: [['Candido Portinari', 'f2-mundo-artista-trocado'], 'Romero Britto', 'Alfredo Volpi'],
    hint: 'Uma pintora do Modernismo brasileiro.',
    ex: 'Tarsila do Amaral pintou o Abaporu em 1928; o nome vem do tupi e quer dizer "homem que come gente".',
  },
  {
    k: 'cafe',
    q: 'Quem pintou "Café", com trabalhadores na colheita, e muitas crianças soltando pipa?',
    a: 'Candido Portinari',
    w: [['Tarsila do Amaral', 'f2-mundo-artista-trocado'], 'Romero Britto', 'Aleijadinho'],
    hint: 'Ele nasceu numa fazenda de café no interior de São Paulo.',
    ex: 'Portinari pintou o trabalho no campo e as brincadeiras da infância.',
  },
  {
    k: 'britto',
    q: 'Quem pinta com cores fortes e contornos pretos, num estilo pop alegre?',
    a: 'Romero Britto',
    w: [['Candido Portinari', 'f2-mundo-artista-trocado'], 'Aleijadinho', 'Mestre Vitalino'],
    hint: 'É um artista pernambucano que mora nos Estados Unidos.',
    ex: 'Romero Britto, nascido no Recife, é conhecido pelas cores vivas e contornos pretos.',
  },
  {
    k: 'volpi',
    q: 'Quem pintou muitas bandeirinhas de festa junina?',
    a: 'Alfredo Volpi',
    w: [['Tarsila do Amaral', 'f2-mundo-artista-trocado'], 'Romero Britto', 'Burle Marx'],
    hint: 'Ele repetia as bandeirinhas como num padrão.',
    ex: 'Volpi ficou famoso pelas bandeirinhas: formas simples repetidas com muitas cores.',
  },
  {
    k: 'aleijadinho',
    q: 'Quem esculpiu os profetas de pedra-sabão de Congonhas (MG)?',
    a: 'Aleijadinho',
    w: [['Mestre Vitalino', 'f2-mundo-artista-trocado'], 'Romero Britto', 'Tarsila do Amaral'],
    hint: 'Um artista do barroco mineiro.',
    ex: 'Aleijadinho (Antônio Francisco Lisboa) esculpiu os doze profetas em Congonhas.',
  },
  {
    k: 'vitalino',
    q: 'Quem fazia bonecos de barro em Caruaru (PE), mostrando a vida no sertão?',
    a: 'Mestre Vitalino',
    w: [['Aleijadinho', 'f2-mundo-artista-trocado'], 'Alfredo Volpi', 'Candido Portinari'],
    hint: 'Um artista popular do Nordeste.',
    ex: 'Mestre Vitalino modelava em barro cenas do dia a dia: vaqueiros, bandas, retirantes.',
  },
  {
    k: 'guerra-paz',
    q: 'Quem pintou os grandes painéis "Guerra e Paz", na sede da ONU?',
    a: 'Candido Portinari',
    w: [['Romero Britto', 'f2-mundo-artista-trocado'], 'Tarsila do Amaral', 'Os Gêmeos'],
    hint: 'O mesmo pintor do quadro "Café".',
    ex: 'Os painéis Guerra e Paz, de Portinari, ficam na ONU, em Nova York.',
  },
  {
    k: 'athos',
    q: 'Que artista fez os azulejos coloridos de muitos prédios de Brasília?',
    a: 'Athos Bulcão',
    w: ['Aleijadinho', 'Mestre Vitalino', 'Tarsila do Amaral'],
    hint: 'Os azulejos dele repetem formas como num padrão.',
    ex: 'Athos Bulcão criou painéis de azulejos com formas que se repetem e se combinam.',
  },
  {
    k: 'burle',
    q: 'Quem desenhou o calçadão de ondas de Copacabana e muitos jardins?',
    a: 'Roberto Burle Marx',
    w: ['Alfredo Volpi', 'Romero Britto', 'Candido Portinari'],
    hint: 'Um paisagista: artista que cria jardins.',
    ex: 'Burle Marx desenhou jardins e o calçadão de Copacabana.',
  },
  {
    k: 'gemeos',
    q: 'Que dupla de irmãos grafiteiros pinta personagens amarelos em muros pelo mundo?',
    a: 'Os Gêmeos',
    w: ['Mestre Vitalino', 'Athos Bulcão', 'Aleijadinho'],
    hint: 'O nome da dupla diz que são irmãos nascidos juntos.',
    ex: 'Os Gêmeos, de São Paulo, são famosos pelo grafite com bonecos amarelos.',
  },
  {
    k: 'anita',
    q: 'Que pintora participou da Semana de Arte Moderna de 1922 e pintou "A Boba"?',
    a: 'Anita Malfatti',
    w: [['Tarsila do Amaral', 'f2-mundo-artista-trocado'], 'Beatriz Milhazes'],
    hint: 'O nome dela começa com A.',
    ex: 'Anita Malfatti foi uma das pioneiras do Modernismo e esteve na Semana de 1922.',
  },
  {
    k: 'operarios',
    q: 'Em que obra de Tarsila aparecem trabalhadores de muitos rostos diferentes?',
    a: 'Operários',
    w: [['Café', 'f2-mundo-artista-trocado'], 'Abaporu', 'Guerra e Paz'],
    hint: 'O nome é o de quem trabalha nas fábricas.',
    ex: '"Operários" (1933) mostra a diversidade de pessoas que trabalhavam nas fábricas.',
  },
  {
    k: 'lygia',
    q: 'Lygia Clark criou esculturas de metal com dobradiças que o público podia mexer. Como se chamam?',
    a: 'Bichos',
    w: ['Profetas', 'Bandeirinhas', 'Operários'],
    hint: 'O nome lembra animais.',
    ex: 'Os "Bichos" de Lygia Clark mudam de forma quando alguém mexe neles.',
  },
];

const ELEMENTOS: Fact[] = [
  {
    k: 'calma',
    q: 'Um quadro só com azul, verde e roxo passa uma sensação mais...',
    a: 'Calma e fresca',
    w: [['Quente e agitada', QF], 'Sem nenhuma sensação'],
    hint: 'Essas cores lembram água e gelo.',
    ex: 'Cores frias costumam passar calma; cores quentes, energia e calor.',
    o: 'art-f2-cores',
  },
  {
    k: 'complementar-azul',
    q: 'Cores complementares ficam opostas no círculo das cores. Qual é a do azul?',
    a: 'Laranja',
    w: [
      ['Verde', CM],
      ['Roxo', CM],
    ],
    hint: 'É a secundária feita sem azul.',
    ex: 'Azul e laranja são complementares: juntos, um faz o outro brilhar.',
    o: 'art-f2-cores',
  },
  {
    k: 'complementar-vermelho',
    q: 'Qual é a cor complementar do vermelho?',
    a: 'Verde',
    w: [
      ['Laranja', CM],
      ['Roxo', CM],
    ],
    hint: 'É a secundária feita sem vermelho.',
    ex: 'Vermelho e verde são complementares.',
    o: 'art-f2-cores',
  },
  {
    k: 'complementar-amarelo',
    q: 'Qual é a cor complementar do amarelo?',
    a: 'Roxo',
    w: [
      ['Laranja', CM],
      ['Verde', CM],
    ],
    hint: 'É a secundária feita sem amarelo.',
    ex: 'Amarelo e roxo (violeta) são complementares.',
    o: 'art-f2-cores',
  },
  {
    k: 'releitura',
    q: 'O que é fazer uma releitura de uma obra?',
    a: 'Criar uma obra nova inspirada em outra',
    w: ['Copiar igualzinho', 'Ler o nome da obra em voz alta'],
    hint: 'Você muda algo e põe o seu jeito.',
    ex: 'Na releitura, a obra original inspira e você cria algo seu.',
    o: 'art-f2-artistas',
  },
  {
    k: 'repeticao-volpi',
    q: 'Volpi repetia bandeirinhas nos quadros. Isso é usar...',
    a: 'Repetição, que cria ritmo visual',
    w: ['Sombra', 'Perspectiva'],
    hint: 'A mesma forma aparece várias vezes.',
    ex: 'Repetir formas cria padrões e um "ritmo" para os olhos.',
    o: 'art-f2-simetria-repeticao',
  },
  {
    k: 'mosaico',
    q: 'Do que é feito um mosaico?',
    a: 'De pedacinhos colados lado a lado',
    w: ['De uma tinta só', 'De barro modelado'],
    hint: 'Pense num piso de caquinhos.',
    ex: 'Mosaico junta pedacinhos (pedras, azulejos, papel) para formar uma imagem.',
    o: 'art-f2-simetria-repeticao',
  },
  {
    k: 'escultura',
    q: 'O que é uma escultura?',
    a: 'Uma obra em três dimensões, que dá para ver em volta',
    w: ['Um desenho no papel', 'Uma música'],
    hint: 'Os profetas de Aleijadinho são exemplos.',
    ex: 'Esculturas têm altura, largura e profundidade.',
    o: 'art-f2-artistas',
  },
  {
    k: 'xilogravura',
    q: 'A xilogravura, usada nos folhetos de cordel, é uma imagem...',
    a: 'Feita com um "carimbo" entalhado em madeira',
    w: ['Pintada com spray', 'Tirada com celular'],
    hint: '"Xilo" quer dizer madeira.',
    ex: 'Na xilogravura, o artista entalha a madeira, passa tinta e carimba no papel.',
    o: 'art-f2-artistas',
  },
];

export const galeriaDoGuara: LearnGameDef = {
  id: 'galeria-do-guara',
  name: 'Galeria do Guará',
  howTo: 'Brinque com cores, simetria e padrões e conheça artistas do Brasil.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    if (level === 1) {
      const q = sample(rng, QUENTES, 3);
      const f = sample(rng, FRIAS, 3);
      return {
        mold: 'sort',
        key: `gal:qf:${q
          .map((x) => QUENTES.indexOf(x))
          .sort()
          .join('')}:${f
          .map((x) => FRIAS.indexOf(x))
          .sort()
          .join('')}`,
        objective: 'art-f2-cores',
        prompt: 'Cor quente ou cor fria?',
        hint: 'Quentes lembram fogo e sol; frias lembram água, mata e gelo.',
        bins: [
          { text: 'Quentes', emoji: '🔥' },
          { text: 'Frias', emoji: '❄️' },
        ],
        things: shuffle(rng, [
          ...q.map((x) => ({ text: x.t, color: x.c, bin: 0 })),
          ...f.map((x) => ({ text: x.t, color: x.c, bin: 1 })),
        ]),
      };
    }
    if (level === 2) {
      if (rng() < 0.4) return quiz(rng, ctx, CORES_FATOS, { objective: 'art-f2-cores', prefix: 'gal:cor' });
      const [a, b, r] = pick(rng, MISTURAS);
      const others = MISTURAS.map((m) => m[2]).filter((x) => x !== r);
      const opt = (n: string, error?: string): Option => ({ text: cap(n), color: COR[n], error });
      const { options, answer } = choices(
        rng,
        opt(r),
        others.map((o) => opt(o, CM)),
        3,
      );
      const [x, y] = shuffle(rng, [a, b]);
      return {
        mold: 'choice',
        key: `gal:mist:${[a, b].sort().join('+')}`,
        objective: 'art-f2-cores',
        prompt: `${cap(x)} + ${y} dá qual cor?`,
        visual: {
          kind: 'row',
          items: [
            { kind: 'shape', shape: 'circle', color: COR[x] },
            { kind: 'shape', shape: 'circle', color: COR[y] },
          ],
          sep: ['+'],
        },
        hint: 'Imagine as duas tintas se misturando no pincel.',
        explain: `${cap(a)} + ${b} = ${r}.`,
        options,
        answer,
      };
    }
    if (level === 3) {
      if (rng() < 0.5) {
        const right = pick(rng, SIMETRICAS);
        const { options, answer } = choices(
          rng,
          { text: right },
          sample(rng, ASSIMETRICAS, 3).map((t) => ({ text: t })),
          4,
        );
        return {
          mold: 'choice',
          key: `gal:sim:${right}:${options
            .map((o) => o.text)
            .sort()
            .join('')}`,
          objective: 'art-f2-simetria-repeticao',
          prompt: 'Qual letra tem simetria? (dobrando ao meio, de pé, as metades se encaixam)',
          hint: 'Imagine um espelho em pé no meio da letra.',
          explain: `${right} tem um eixo de simetria vertical: o lado esquerdo é o espelho do direito.`,
          options,
          answer,
        };
      }
      const set = pick(rng, PADRAO_SETS);
      const kind = pick(rng, Object.keys(UNIDADES));
      const unit = UNIDADES[kind];
      const len = unit.length * 2 + 1;
      const seq = Array.from({ length: len }, (_, i) => set[unit[i % unit.length]]);
      const missing = int(rng, unit.length, len - 1);
      const toOpt = (t: string): Option =>
        t.includes(':') ? { visual: { kind: 'pattern', items: [t] } } : { emoji: t };
      const { options, answer } = choices(
        rng,
        toOpt(seq[missing]),
        set.filter((s) => s !== seq[missing]).map((s) => ({ ...toOpt(s), error: 'padrao-incompleto' })),
        3,
      );
      return {
        mold: 'choice',
        key: `gal:pad:${PADRAO_SETS.indexOf(set)}:${kind}:${missing}`,
        objective: 'art-f2-simetria-repeticao',
        prompt: 'Na faixa decorada, o que falta no lugar do "?"',
        visual: { kind: 'pattern', items: seq, missing },
        hint: 'Ache o pedaço que se repete e diga em voz alta.',
        explain: `A unidade que se repete é ${unit.map((i) => (set[i].includes(':') ? '◆' : set[i])).join(' ')}.`,
        options,
        answer,
      };
    }
    if (level === 4) return quiz(rng, ctx, ARTISTAS, { objective: 'art-f2-artistas', prefix: 'gal:art' });
    return quiz(rng, ctx, ELEMENTOS, { objective: 'art-f2-cores', prefix: 'gal:elem' });
  },
};
