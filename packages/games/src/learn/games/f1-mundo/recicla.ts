// Recicla Guará: coleta seletiva com as cores usadas no Brasil (azul papel, vermelho
// plástico, amarelo metal, verde vidro, marrom orgânico) e atitudes que economizam água e luz.
import { pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { o, quizItem, type Quiz } from './util';

type Mat = 'papel' | 'plastico' | 'metal' | 'vidro' | 'organico';
const MATS: Mat[] = ['papel', 'plastico', 'metal', 'vidro', 'organico'];

/** As lixeiras: cor + quadradinho da cor + nome (nunca só a cor). */
const BIN: Record<Mat, Option & { cor: string }> = {
  papel: { emoji: '🟦', text: 'Papel', color: '#4dabf7', cor: 'Azul' },
  plastico: { emoji: '🟥', text: 'Plástico', color: '#ff6b6b', cor: 'Vermelha' },
  metal: { emoji: '🟨', text: 'Metal', color: '#ffd43b', cor: 'Amarela' },
  vidro: { emoji: '🟩', text: 'Vidro', color: '#69db7c', cor: 'Verde' },
  organico: { emoji: '🟫', text: 'Orgânico', color: '#c08552', cor: 'Marrom' },
};
const binOpt = (m: Mat): Option => ({ emoji: BIN[m].emoji, text: BIN[m].text, color: BIN[m].color });

const LIXO: Record<Mat, Option[]> = {
  papel: [
    o('📰', 'Jornal'),
    o('📦', 'Caixa de papelão'),
    o('📄', 'Folha de papel'),
    o('✉️', 'Envelope'),
    o('📓', 'Caderno velho'),
  ],
  plastico: [
    o('🧴', 'Frasco de xampu'),
    o('🥤', 'Copo de plástico'),
    o('🪣', 'Balde quebrado'),
    o('🛍️', 'Sacolinha'),
  ],
  metal: [
    o('🥫', 'Lata'),
    o('📎', 'Clipe'),
    o('🔩', 'Parafuso'),
    o('🧷', 'Alfinete'),
    o('🔑', 'Chave velha'),
    o('🥄', 'Colher velha'),
  ],
  vidro: [o('🫙', 'Pote de vidro'), { text: 'Garrafa de vidro' }],
  organico: [
    o('🍌', 'Casca de banana'),
    o('🍎', 'Resto de maçã'),
    o('🥚', 'Casca de ovo'),
    o('🍉', 'Casca de melancia'),
    o('🍂', 'Folhas secas'),
    o('🍊', 'Casca de laranja'),
    o('🥔', 'Casca de batata'),
  ],
};

const ATITUDES: Quiz[] = [
  {
    k: 'torneira-pingando',
    q: 'A torneira ficou pingando. O que fazer?',
    pic: '🚰',
    right: o('✋', 'Fechar bem a torneira'),
    wrong: [o('🙈', 'Deixar pingar', 'f1-mundo-desperdicio'), o('🪣', 'Abrir mais', 'f1-mundo-desperdicio')],
    hint: 'Cada gota que cai é água que se perde.',
    explain: 'Uma torneira pingando desperdiça muitos litros de água por dia.',
  },
  {
    k: 'escovar',
    q: 'Enquanto escova os dentes, a torneira fica...',
    pic: '🪥',
    right: o('✋', 'Fechada'),
    wrong: [
      o('🚰', 'Aberta o tempo todo', 'f1-mundo-desperdicio'),
      o('💦', 'Aberta bem forte', 'f1-mundo-desperdicio'),
    ],
    hint: 'Você só precisa da água para molhar e enxaguar.',
    explain: 'Fechar a torneira enquanto escova economiza muita água.',
  },
  {
    k: 'luz-quarto',
    q: 'Saiu do quarto e a luz ficou acesa. E agora?',
    pic: '💡',
    right: o('🌑', 'Apagar a luz'),
    wrong: [
      o('💡', 'Deixar acesa', 'f1-mundo-desperdicio'),
      o('🔦', 'Acender mais uma', 'f1-mundo-desperdicio'),
    ],
    hint: 'Alguém está usando essa luz?',
    explain: 'Luz acesa sem ninguém no quarto gasta energia à toa.',
  },
  {
    k: 'tv-ligada',
    q: 'A TV está ligada e ninguém está vendo.',
    pic: '📺',
    right: o('🔌', 'Desligar a TV'),
    wrong: [
      o('📺', 'Deixar ligada', 'f1-mundo-desperdicio'),
      o('🔊', 'Aumentar o volume', 'f1-mundo-desperdicio'),
    ],
    hint: 'Aparelho ligado gasta energia mesmo sem ninguém.',
    explain: 'Desligamos o que não estamos usando para economizar energia.',
  },
  {
    k: 'banho',
    q: 'Como tomar um banho que economiza água?',
    pic: '🚿',
    right: o('⏱️', 'Banho rápido'),
    wrong: [
      o('🛁', 'Ficar uma hora no chuveiro', 'f1-mundo-desperdicio'),
      o('🎶', 'Deixar o chuveiro aberto cantando', 'f1-mundo-desperdicio'),
    ],
    hint: 'Quanto mais tempo o chuveiro fica aberto...',
    explain: 'Banho rápido e chuveiro fechado enquanto se ensaboa economizam água.',
  },
  {
    k: 'geladeira',
    q: 'A porta da geladeira ficou aberta.',
    pic: '🧊',
    right: o('🚪', 'Fechar logo'),
    wrong: [
      o('🤔', 'Ficar escolhendo com ela aberta', 'f1-mundo-desperdicio'),
      o('🙈', 'Deixar aberta', 'f1-mundo-desperdicio'),
    ],
    hint: 'O frio escapa e a geladeira gasta mais energia.',
    explain: 'Geladeira aberta deixa o frio sair e gasta mais energia.',
  },
  {
    k: 'papel-verso',
    q: 'A folha de desenho só foi usada de um lado.',
    pic: '📄',
    right: o('✏️', 'Desenhar do outro lado'),
    wrong: [
      o('🗑️', 'Jogar fora', 'f1-mundo-desperdicio'),
      o('✂️', 'Picar e jogar no chão', 'f1-mundo-desperdicio'),
    ],
    hint: 'Ainda dá para usar?',
    explain: 'Usar os dois lados da folha poupa papel, que é feito de árvores.',
  },
  {
    k: 'lixo-parque',
    q: 'Terminou o lanche no parque. E o papel?',
    pic: '🌳',
    right: o('🗑️', 'Jogar na lixeira'),
    wrong: [
      o('🌱', 'Deixar na grama', 'f1-mundo-desperdicio'),
      o('💨', 'Soltar no vento', 'f1-mundo-desperdicio'),
    ],
    hint: 'Lixo no chão pode ir parar no rio.',
    explain: 'Lixo vai na lixeira; no chão, ele suja e pode chegar aos rios e ao mar.',
  },
  {
    k: 'sacola',
    q: 'Vai fazer compras. Como levar as coisas?',
    pic: '🛒',
    right: o('👜', 'Sacola de pano'),
    wrong: [
      o('🛍️', 'Muitas sacolinhas novas', 'f1-mundo-desperdicio'),
      o('🗑️', 'Usar e jogar fora', 'f1-mundo-desperdicio'),
    ],
    hint: 'Qual sacola dá para usar muitas vezes?',
    explain: 'A sacola de pano é usada muitas vezes e evita lixo de plástico.',
  },
  {
    k: 'garrafa',
    q: 'Sobrou uma garrafa de plástico vazia.',
    pic: '🧴',
    right: o('♻️', 'Pôr na reciclagem'),
    wrong: [o('🌊', 'Jogar no rio', 'f1-mundo-desperdicio'), o('🔥', 'Queimar', 'f1-mundo-desperdicio')],
    hint: 'O plástico pode virar outra coisa.',
    explain: 'O plástico reciclado vira coisas novas; no rio, ele polui por muitos anos.',
  },
];

function sortTrash(rng: () => number, nBins: number, perBin: number) {
  const mats = sample(rng, MATS, nBins);
  const chosen = mats.flatMap((m) =>
    sample(rng, LIXO[m], perBin).map((x) => ({
      ...x,
      bin: mats.indexOf(m),
      error: 'f1-mundo-lixeira-trocada',
    })),
  );
  return {
    mold: 'sort' as const,
    key: `lixo:${chosen.map((x) => x.emoji ?? 'garrafa').join('')}`,
    objective: 'cie-f1-separar-lixo',
    prompt: 'Ponha cada lixo na lixeira certa.',
    hint: 'Pergunte: do que isso é feito? Papel, plástico, metal, vidro ou resto de comida?',
    explain: mats.map((m) => `${BIN[m].cor.toLowerCase()}: ${BIN[m].text!.toLowerCase()}`).join('; '),
    bins: mats.map(binOpt),
    things: shuffle(rng, chosen),
  };
}

export const reciclaGuara: LearnGameDef = {
  id: 'recicla-guara',
  name: 'Recicla Guará',
  howTo: 'Ponha cada lixo na lixeira da cor certa e escolha o que economiza água e luz.',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) return sortTrash(rng, 2, 2);
    if (level === 2) return sortTrash(rng, 3, 2);
    if (level === 3) {
      const m = pick(rng, MATS);
      if (rng() < 0.6) {
        const x = pick(rng, LIXO[m]);
        return quizItem(
          rng,
          {
            k: `onde-${x.emoji ?? x.text}`,
            q: `Em que lixeira vai: ${x.text}?`,
            pic: x.emoji,
            right: binOpt(m),
            wrong: MATS.filter((n) => n !== m).map((n) => ({
              ...binOpt(n),
              error: 'f1-mundo-lixeira-trocada',
            })),
            hint: 'Do que isso é feito?',
            explain: `${x.text}: lixeira ${BIN[m].cor.toLowerCase()}, de ${BIN[m].text!.toLowerCase()}.`,
          },
          'cie-f1-separar-lixo',
          'lixo',
          4,
        );
      }
      return quizItem(
        rng,
        {
          k: `cor-${m}`,
          q: `De que cor é a lixeira de ${BIN[m].text!.toLowerCase()}?`,
          pic: pick(rng, LIXO[m]).emoji,
          right: { emoji: BIN[m].emoji, text: BIN[m].cor, color: BIN[m].color },
          wrong: MATS.filter((n) => n !== m).map((n) => ({
            emoji: BIN[n].emoji,
            text: BIN[n].cor,
            color: BIN[n].color,
            error: 'f1-mundo-lixeira-trocada',
          })),
          hint: 'Azul papel, vermelho plástico, amarelo metal, verde vidro, marrom orgânico.',
          explain: `A lixeira de ${BIN[m].text!.toLowerCase()} é ${BIN[m].cor.toLowerCase()}.`,
        },
        'cie-f1-separar-lixo',
        'lixo',
        3,
      );
    }
    if (level === 4) return sortTrash(rng, 4, 2);
    return quizItem(rng, pick(rng, ATITUDES), 'cie-f1-economizar', 'economia');
  },
};
