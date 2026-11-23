// Ontem, Hoje, Amanhã: antes e depois (rotina e fases da vida), dias da semana, meses e
// estações do ano (as do Hemisfério Sul: o Natal é no verão, as festas juninas no inverno).
import { int, pick } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { o, quizItem, t, type Quiz } from './util';

const VIDAS: Option[][] = [
  [o('👶', 'Bebê'), o('👧', 'Criança'), o('👩', 'Adulta'), o('👵', 'Idosa')],
  [o('👶', 'Bebê'), o('👦', 'Criança'), o('👨', 'Adulto'), o('👴', 'Idoso')],
  [o('👶', 'Bebê'), o('🧒', 'Criança'), o('🧑', 'Adulto'), o('🧓', 'Idoso')],
];
const ROTINAS: { id: string; q: string; s: Option[] }[] = [
  {
    id: 'dia',
    q: 'Ponha as partes do dia em ordem.',
    s: [o('🌅', 'Manhã'), o('☀️', 'Tarde'), o('🌙', 'Noite')],
  },
  {
    id: 'manha',
    q: 'O que vem primeiro? Ponha em ordem.',
    s: [o('⏰', 'Acordar'), o('🪥', 'Escovar os dentes'), o('🎒', 'Ir para a escola')],
  },
  {
    id: 'tenis',
    q: 'O que vem primeiro? Ponha em ordem.',
    s: [o('🧦', 'Calçar as meias'), o('👟', 'Calçar o tênis'), o('🏃', 'Sair para brincar')],
  },
  {
    id: 'noite',
    q: 'O que vem primeiro? Ponha em ordem.',
    s: [o('🛁', 'Tomar banho'), o('👕', 'Vestir o pijama'), o('😴', 'Dormir')],
  },
  {
    id: 'refeicoes',
    q: 'Ponha as refeições do dia em ordem.',
    s: [o('🥣', 'Café da manhã'), o('🍽️', 'Almoço'), o('🌙', 'Jantar')],
  },
  {
    id: 'bolo',
    q: 'O que vem primeiro? Ponha em ordem.',
    s: [o('🥚', 'Misturar a massa'), o('🔥', 'Assar no forno'), o('🎂', 'Comer o bolo')],
  },
];

const DIAS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];
const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const ESTACOES: Option[] = [o('🏖️', 'Verão'), o('🍂', 'Outono'), o('🧣', 'Inverno'), o('🌸', 'Primavera')];
const PELA = ['pelo verão', 'pelo outono', 'pelo inverno', 'pela primavera'];
const mod = (a: number, n: number) => ((a % n) + n) % n;

const DIA_FATOS: Quiz[] = [
  {
    k: 'semana-7',
    q: 'Quantos dias tem uma semana?',
    pic: '📅',
    right: t('7'),
    wrong: [t('5', 'f1-mundo-dia-pulado'), t('12', 'f1-mundo-dia-pulado')],
    hint: 'Conte de domingo até sábado.',
    explain: 'A semana tem 7 dias: de domingo a sábado.',
  },
  {
    k: 'fim-de-semana',
    q: 'Quais dias são o fim de semana?',
    pic: '🛝',
    right: t('Sábado e domingo'),
    wrong: [t('Segunda e terça', 'f1-mundo-dia-pulado'), t('Quarta e quinta', 'f1-mundo-dia-pulado')],
    hint: 'São os dias em que quase não tem aula.',
    explain: 'Sábado e domingo formam o fim de semana.',
  },
];
const MES_FATOS: Quiz[] = [
  {
    k: 'ano-12',
    q: 'Quantos meses tem um ano?',
    pic: '🗓️',
    right: t('12'),
    wrong: [t('7', 'f1-mundo-dia-pulado'), t('10', 'f1-mundo-dia-pulado')],
    hint: 'De janeiro a dezembro.',
    explain: 'O ano tem 12 meses: de janeiro a dezembro. (7 é o número de dias da semana.)',
  },
  {
    k: 'primeiro-mes',
    q: 'Qual é o primeiro mês do ano?',
    pic: '🎆',
    right: t('Janeiro'),
    wrong: [t('Dezembro', 'f1-mundo-ontem-amanha'), t('Fevereiro', 'f1-mundo-dia-pulado')],
    hint: 'É o mês do Ano-Novo.',
    explain: 'Janeiro é o primeiro mês; dezembro é o último.',
  },
  {
    k: 'ultimo-mes',
    q: 'Qual é o último mês do ano?',
    pic: '🎄',
    right: t('Dezembro'),
    wrong: [t('Janeiro', 'f1-mundo-ontem-amanha'), t('Novembro', 'f1-mundo-dia-pulado')],
    hint: 'É o mês do Natal.',
    explain: 'Dezembro é o último mês do ano.',
  },
];
const EST = 'f1-mundo-estacao-trocada';
const est = (i: number, error?: string): Option => (error ? { ...ESTACOES[i], error } : ESTACOES[i]);
const ESTACAO_FATOS: Quiz[] = [
  {
    k: 'frio',
    q: 'Em que estação faz mais frio?',
    pic: '🥶',
    right: est(2),
    wrong: [est(0, EST), est(3, EST)],
    hint: 'É quando a gente usa casaco e cachecol.',
    explain: 'O inverno é a estação mais fria do ano.',
  },
  {
    k: 'calor',
    q: 'Em que estação faz mais calor?',
    pic: '🥵',
    right: est(0),
    wrong: [est(2, EST), est(1, EST)],
    hint: 'É a estação de ir à praia e tomar sorvete.',
    explain: 'O verão é a estação mais quente do ano.',
  },
  {
    k: 'folhas',
    q: 'Em que estação muitas árvores perdem as folhas?',
    pic: '🍁',
    right: est(1),
    wrong: [est(3, EST), est(0, EST)],
    hint: 'As folhas secas caem no chão.',
    explain: 'No outono, muitas árvores perdem as folhas.',
  },
  {
    k: 'flores',
    q: 'Em que estação muitas plantas dão flores?',
    pic: '🌼',
    right: est(3),
    wrong: [est(1, EST), est(2, EST)],
    hint: 'O nome dela parece com "primeira".',
    explain: 'Na primavera, muitas plantas florescem.',
  },
  {
    k: 'natal',
    q: 'No Brasil, o Natal acontece em que estação?',
    pic: '🎄',
    right: est(0),
    wrong: [est(2, EST), est(1, EST)],
    hint: 'Em dezembro, aqui no Brasil, faz calor.',
    explain: 'No Brasil o verão começa em dezembro; por isso o Natal é no verão.',
  },
  {
    k: 'junina',
    q: 'As festas juninas são em junho. Que estação começa em junho?',
    pic: '🌽',
    right: est(2),
    wrong: [est(0, EST), est(3, EST)],
    hint: 'Nas festas juninas a gente usa roupa quentinha e toma bebida quente.',
    explain: 'No Brasil, o inverno começa em junho.',
  },
  {
    k: 'quatro',
    q: 'Quantas estações tem o ano?',
    pic: '🌍',
    right: t('4'),
    wrong: [t('2', EST), t('12', EST)],
    hint: 'Verão, outono, inverno e...',
    explain: 'São 4 estações: verão, outono, inverno e primavera.',
  },
];

export const ontemHojeAmanha: LearnGameDef = {
  id: 'ontem-hoje-amanha',
  name: 'Ontem, Hoje, Amanhã',
  howTo: 'Ponha em ordem o que vem antes e depois, e descubra os dias, os meses e as estações.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    if (level === 1) {
      if (rng() < 0.5) {
        const v = int(rng, 0, VIDAS.length - 1);
        const drop = int(rng, 1, 2); // tira uma fase do meio: fica com 3
        const pieces = VIDAS[v].filter((_, i) => i !== drop);
        return {
          mold: 'order',
          key: `vida:${v}:${drop}`,
          objective: 'soc-f1-linha-do-tempo',
          prompt: 'Ponha a vida em ordem: do mais novo ao mais velho.',
          hint: 'Todo mundo começa bebê.',
          explain: pieces.map((p) => `${p.emoji} ${p.text}`).join(' → '),
          pieces,
        };
      }
      const r = pick(rng, ROTINAS);
      return {
        mold: 'order',
        key: `rotina:${r.id}`,
        objective: 'soc-f1-linha-do-tempo',
        prompt: r.q,
        hint: 'O que acontece antes de tudo?',
        explain: r.s.map((p) => `${p.emoji} ${p.text}`).join(' → '),
        pieces: r.s,
      };
    }
    if (level === 2) {
      // ontem, hoje e amanhã
      const h = int(rng, 0, 6);
      const amanha = rng() < 0.55;
      const certo = mod(h + (amanha ? 1 : -1), 7);
      const oposto = mod(h + (amanha ? -1 : 1), 7);
      const pulado = mod(h + (amanha ? 2 : -2), 7);
      return quizItem(
        rng,
        {
          k: `${amanha ? 'amanha' : 'ontem'}:${h}`,
          q: amanha
            ? `Hoje é ${DIAS[h].toLowerCase()}. Amanhã será...`
            : `Hoje é ${DIAS[h].toLowerCase()}. Ontem foi...`,
          pic: amanha ? '📅➡️' : '⬅️📅',
          right: t(DIAS[certo]),
          wrong: [
            t(DIAS[oposto], 'f1-mundo-ontem-amanha'),
            t(DIAS[pulado], 'f1-mundo-dia-pulado'),
            t(DIAS[h], 'f1-mundo-ontem-amanha'),
          ],
          hint: amanha ? 'Amanhã é o dia que vem depois de hoje.' : 'Ontem é o dia que veio antes de hoje.',
          explain: `${DIAS[mod(h - 1, 7)]} (ontem) → ${DIAS[h]} (hoje) → ${DIAS[mod(h + 1, 7)]} (amanhã).`,
        },
        'soc-f1-dias-meses',
        'dias',
      );
    }
    if (level === 3) {
      if (rng() < 0.2) return quizItem(rng, pick(rng, DIA_FATOS), 'soc-f1-dias-meses', 'dias');
      const s = int(rng, 0, 6);
      const n = 4;
      const pieces = Array.from({ length: n }, (_, i) => t(DIAS[mod(s + i, 7)]));
      return {
        mold: 'order',
        key: `semana:${s}`,
        objective: 'soc-f1-dias-meses',
        prompt: `Ponha os dias em ordem, começando por ${DIAS[s].toLowerCase()}.`,
        hint: 'Diga os dias da semana em voz alta: domingo, segunda, terça...',
        explain: pieces.map((p) => p.text).join(' → ') + '. Depois do sábado, vem o domingo de novo.',
        pieces,
      };
    }
    if (level === 4) {
      const r = rng();
      if (r < 0.2) return quizItem(rng, pick(rng, MES_FATOS), 'soc-f1-dias-meses', 'meses');
      const m = int(rng, 0, 11);
      if (r < 0.6) {
        return quizItem(
          rng,
          {
            k: `depois:${m}`,
            q: `Que mês vem depois de ${MESES[m].toLowerCase()}?`,
            pic: '🗓️',
            right: t(MESES[mod(m + 1, 12)]),
            wrong: [
              t(MESES[mod(m - 1, 12)], 'f1-mundo-ontem-amanha'),
              t(MESES[mod(m + 2, 12)], 'f1-mundo-dia-pulado'),
            ],
            hint: 'Diga os meses em voz alta desde janeiro.',
            explain: `${MESES[mod(m - 1, 12)]} → ${MESES[m]} → ${MESES[mod(m + 1, 12)]}.`,
          },
          'soc-f1-dias-meses',
          'meses',
        );
      }
      const pieces = Array.from({ length: 4 }, (_, i) => t(MESES[mod(m + i, 12)]));
      return {
        mold: 'order',
        key: `meses:${m}`,
        objective: 'soc-f1-dias-meses',
        prompt: `Ponha os meses em ordem, começando por ${MESES[m].toLowerCase()}.`,
        hint: 'Janeiro, fevereiro, março, abril, maio, junho...',
        explain: pieces.map((p) => p.text).join(' → '),
        pieces,
      };
    }
    // nível 5: estações
    if (rng() < 0.65) return quizItem(rng, pick(rng, ESTACAO_FATOS), 'soc-f1-estacoes', 'estacao');
    const s = int(rng, 0, 3);
    const pieces = Array.from({ length: 4 }, (_, i) => ESTACOES[(s + i) % 4]);
    return {
      mold: 'order',
      key: `estacoes:${s}`,
      objective: 'soc-f1-estacoes',
      prompt: `As estações se repetem todo ano. Comece ${PELA[s]}.`,
      hint: 'Verão, outono, inverno, primavera... e o verão volta.',
      explain: pieces.map((p) => `${p.emoji} ${p.text}`).join(' → '),
      pieces,
    };
  },
};
