// Probabilidade e estatística: Repórter de Dados e Sorte ou Azar?
import { int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import { numOpts } from './util';

// ------------------------------------------------------------------ Repórter de Dados

const SURVEYS: { title: string; who: string; q: string; items: [string, string][] }[] = [
  {
    title: 'a fruta preferida',
    who: 'crianças',
    q: 'Quantas crianças',
    items: [
      ['🍎', 'maçã'],
      ['🍌', 'banana'],
      ['🍉', 'melancia'],
      ['🍇', 'uva'],
      ['🍓', 'morango'],
    ],
  },
  {
    title: 'o bicho preferido',
    who: 'crianças',
    q: 'Quantas crianças',
    items: [
      ['🐶', 'cachorro'],
      ['🐱', 'gato'],
      ['🐰', 'coelho'],
      ['🐢', 'tartaruga'],
      ['🐦', 'passarinho'],
    ],
  },
  {
    title: 'como vão para a escola',
    who: 'alunos',
    q: 'Quantos alunos',
    items: [
      ['🚶', 'a pé'],
      ['🚌', 'de ônibus'],
      ['🚗', 'de carro'],
      ['🚲', 'de bicicleta'],
    ],
  },
  {
    title: 'a cor preferida',
    who: 'crianças',
    q: 'Quantas crianças',
    items: [
      ['❤️', 'vermelho'],
      ['💙', 'azul'],
      ['💚', 'verde'],
      ['💛', 'amarelo'],
      ['💜', 'roxo'],
    ],
  },
  {
    title: 'o esporte preferido',
    who: 'crianças',
    q: 'Quantas crianças',
    items: [
      ['⚽', 'futebol'],
      ['🏐', 'vôlei'],
      ['🏀', 'basquete'],
      ['🏊', 'natação'],
      ['🤸', 'ginástica'],
    ],
  },
  {
    title: 'o lanche preferido',
    who: 'crianças',
    q: 'Quantas crianças',
    items: [
      ['🥪', 'sanduíche'],
      ['🍿', 'pipoca'],
      ['🧀', 'pão de queijo'],
      ['🍌', 'fruta'],
    ],
  },
  {
    title: 'o instrumento preferido',
    who: 'crianças',
    q: 'Quantas crianças',
    items: [
      ['🥁', 'tambor'],
      ['🎸', 'violão'],
      ['🎹', 'teclado'],
      ['🪈', 'flauta'],
    ],
  },
];

function survey(rng: () => number, n: number, max: number) {
  const s = pick(rng, SURVEYS);
  const items = sample(rng, s.items, Math.min(n, s.items.length));
  const values = sample(
    rng,
    Array.from({ length: max }, (_, i) => i + 1),
    items.length,
  );
  return { ...s, items, values };
}

export const reporterDeDados: LearnGameDef = {
  id: 'reporter-de-dados',
  name: 'Repórter de Dados',
  howTo: 'Leia os gráficos da pesquisa da turma e responda como um repórter.',
  levels: 4,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const sv = survey(rng, level === 1 ? 3 : 4, level === 1 ? 7 : 9);
      const visual: Visual = {
        kind: 'bars',
        bars: sv.items.map(([e], i) => ({ label: e, value: sv.values[i] })),
        pictogram: level === 1 ? '🙋' : undefined,
      };
      if (level === 1) {
        const i = int(rng, 0, sv.items.length - 1);
        const v = sv.values[i];
        return {
          mold: 'choice',
          key: `dados:quantos:${sv.title}:${sv.values.join('.')}:${i}`.slice(0, 80),
          objective: 'mat-f2-ler-graficos',
          prompt: `Pesquisa: ${sv.title}. ${sv.q} escolheram ${sv.items[i][0]} (${sv.items[i][1]})?`,
          visual,
          hint: `Ache a coluna do ${sv.items[i][0]} e conte as figuras dela.`,
          explain: `A coluna do ${sv.items[i][0]} tem ${v}.`,
          ...numOpts(
            rng,
            v,
            sv.values
              .filter((_, j) => j !== i)
              .map((value) => ({ value, error: 'f2-mat-leu-coluna-errada' })),
            { min: 1 },
          ),
        };
      }
      const most = rng() < 0.6;
      const best = sv.values.indexOf(most ? Math.max(...sv.values) : Math.min(...sv.values));
      const worst = sv.values.indexOf(most ? Math.min(...sv.values) : Math.max(...sv.values));
      const options: Option[] = sv.items.map(([emoji, text], i) => ({
        emoji,
        text,
        error: i === best ? undefined : i === worst ? 'f2-mat-leu-coluna-errada' : undefined,
      }));
      return {
        mold: 'choice',
        key: `dados:${most ? 'mais' : 'menos'}:${sv.title}:${sv.values.join('.')}`.slice(0, 80),
        objective: 'mat-f2-ler-graficos',
        prompt: `Pesquisa: ${sv.title}. Qual opção foi a ${most ? 'MAIS' : 'MENOS'} escolhida?`,
        visual,
        hint: most ? 'Procure a coluna mais alta.' : 'Procure a coluna mais baixa.',
        explain: `${sv.items[best][0]} ${sv.items[best][1]}: ${sv.values[best]}, a coluna mais ${most ? 'alta' : 'baixa'}.`,
        options,
        answer: best,
      };
    }
    const sv = survey(rng, 4, level === 3 ? 20 : 40);
    const visual: Visual = {
      kind: 'bars',
      bars: sv.items.map(([e], i) => ({ label: e, value: sv.values[i] })),
    };
    if (level === 3) {
      const [i, j] = sample(rng, [0, 1, 2, 3].slice(0, sv.items.length), 2).sort(
        (a, b) => sv.values[b] - sv.values[a],
      );
      const a = sv.values[i];
      const b = sv.values[j];
      return {
        mold: 'choice',
        key: `dados:dif:${sv.title}:${a}-${b}`.slice(0, 80),
        objective: 'mat-f2-problemas-graficos',
        prompt: `Pesquisa: ${sv.title}. ${sv.q} a mais escolheram ${sv.items[i][0]} do que ${sv.items[j][0]}?`,
        visual,
        hint: `Quanto falta para a coluna do ${sv.items[j][0]} ficar igual à do ${sv.items[i][0]}?`,
        explain: `${a} − ${b} = ${a - b}.`,
        ...numOpts(
          rng,
          a - b,
          [
            { value: a + b, error: 'f2-mat-diferenca-total' },
            { value: a, error: 'f2-mat-leu-coluna-errada' },
          ],
          { total: 4, min: 1 },
        ),
      };
    }
    const kind = int(rng, 0, 2);
    const total = sv.values.reduce((s, v) => s + v, 0);
    const max = Math.max(...sv.values);
    const min = Math.min(...sv.values);
    const iMax = sv.values.indexOf(max);
    const iMin = sv.values.indexOf(min);
    const q =
      kind === 0
        ? {
            text: `${sv.q} responderam à pesquisa, ao todo?`,
            ans: total,
            hint: 'Some todas as colunas.',
            explain: `${sv.values.join(' + ')} = ${total}.`,
          }
        : kind === 1
          ? {
              text: `Qual é a diferença entre a coluna mais alta e a mais baixa?`,
              ans: max - min,
              hint: 'Ache a maior e a menor coluna e faça a conta de menos.',
              explain: `${sv.items[iMax][0]} ${max} − ${sv.items[iMin][0]} ${min} = ${max - min}.`,
            }
          : {
              text: `${sv.q} a mais precisariam escolher ${sv.items[iMin][0]} para empatar com ${sv.items[iMax][0]}?`,
              ans: max - min,
              hint: 'Quanto falta para a coluna mais baixa ficar igual à mais alta?',
              explain: `${max} − ${min} = ${max - min}.`,
            };
    return {
      mold: 'type',
      key: `dados:conta:${kind}:${sv.title}:${sv.values.join('.')}`.slice(0, 80),
      objective: 'mat-f2-problemas-graficos',
      prompt: `Pesquisa: ${sv.title}. ${q.text}`,
      visual,
      hint: q.hint,
      explain: q.explain,
      answer: String(q.ans),
      keyboard: 'numbers',
    };
  },
};

// ------------------------------------------------------------------ Sorte ou Azar?

const BALLS = [
  { e: '🔴', n: 'vermelha' },
  { e: '🔵', n: 'azul' },
  { e: '🟢', n: 'verde' },
  { e: '🟡', n: 'amarela' },
];

/** Caixa de bolinhas: cena com as bolinhas em grade (embaralhadas). */
function box(rng: () => number, counts: number[], colors: string[], x0 = 0, width = 100) {
  const balls = shuffle(
    rng,
    counts.flatMap((n, i) => Array.from({ length: n }, () => colors[i])),
  );
  const cols = width >= 100 ? 4 : 3;
  return balls.map((e, k) => ({
    e,
    x: x0 + (width / (cols + 1)) * ((k % cols) + 1),
    y: 18 + Math.floor(k / cols) * 26,
  }));
}

const CHANCE = ['Certo', 'Provável', 'Pouco provável', 'Impossível'];

export const sorteOuAzar: LearnGameDef = {
  id: 'sorte-ou-azar',
  name: 'Sorte ou Azar?',
  howTo: 'Olhe a caixa de bolinhas e diga a chance de cada uma sair, sem olhar.',
  levels: 4,
  rounds: 8,
  scene: 'ceu',
  generate(level, rng) {
    if (level <= 2) {
      const [ask, other, third] = sample(rng, BALLS, 3);
      const total = int(rng, level === 1 ? 4 : 6, level === 1 ? 8 : 12);
      // categoria: 0 certo, 1 provável, 2 pouco provável, 3 impossível (no nível 1, provável/pouco = "pode sair")
      const cat = level === 1 ? pick(rng, [0, 1, 3]) : int(rng, 0, 3);
      let mine: number;
      if (cat === 0) mine = total;
      else if (cat === 3) mine = 0;
      else if (level === 1) mine = int(rng, 1, total - 1);
      else if (cat === 1) mine = int(rng, Math.ceil(total * 0.75), total - 1);
      else mine = int(rng, 1, Math.floor(total * 0.2) || 1);
      const rest = total - mine;
      const split = rest > 1 && level === 2 && rng() < 0.4 ? int(rng, 1, rest - 1) : 0;
      const counts = [mine, rest - split, split];
      const colors = [ask.e, other.e, third.e];
      const visual: Visual = { kind: 'scene', items: box(rng, counts, colors) };
      const key = `sorte:${level}:${counts.join('.')}:${ask.e}${other.e}${split ? third.e : ''}`;
      const prompt = `Tirando uma bolinha sem olhar, sair ${ask.e} (${ask.n}) é...`;
      const explain =
        mine === 0
          ? `Não tem nenhuma ${ask.e} na caixa: é impossível.`
          : mine === total
            ? `Todas as bolinhas são ${ask.e}: é certo.`
            : `Tem ${mine} ${ask.e} em ${total} bolinhas: ${mine * 2 > total ? 'a maioria' : 'poucas'}.`;
      if (level === 1) {
        const labels = ['Certo', 'Pode sair ou não', 'Impossível'];
        const right = cat === 0 ? 0 : cat === 3 ? 2 : 1;
        return {
          mold: 'choice',
          key,
          objective: 'mat-f2-chance',
          prompt,
          visual,
          hint: 'Conte quantas bolinhas dessa cor tem na caixa: todas, algumas ou nenhuma?',
          explain,
          options: labels.map((text, i) => (i === right ? { text } : { text, error: 'f2-mat-chance' })),
          answer: right,
        };
      }
      return {
        mold: 'choice',
        key,
        objective: 'mat-f2-chance',
        prompt,
        visual,
        hint: 'Todas: certo. A maioria: provável. Poucas: pouco provável. Nenhuma: impossível.',
        explain,
        options: CHANCE.map((text, i) =>
          i === cat
            ? { text }
            : {
                text,
                error:
                  (i === 2 && cat === 3) || (i === 3 && cat === 2)
                    ? 'f2-mat-impossivel-pouco'
                    : 'f2-mat-chance',
              },
        ),
        answer: cat,
      };
    }
    if (level === 3) {
      const cs = sample(rng, BALLS, 3);
      const counts = sample(rng, [1, 2, 3, 4, 5, 6], 3);
      const best = counts.indexOf(Math.max(...counts));
      const least = counts.indexOf(Math.min(...counts));
      return {
        mold: 'choice',
        key: `sorte:cor:${counts.join('.')}:${cs.map((c) => c.e).join('')}`,
        objective: 'mat-f2-chance',
        prompt: 'Tirando uma bolinha sem olhar, que cor tem MAIS chance de sair?',
        visual: {
          kind: 'scene',
          items: box(
            rng,
            counts,
            cs.map((c) => c.e),
          ),
        },
        hint: 'A cor que tem mais bolinhas na caixa sai mais vezes.',
        explain: `Tem ${counts.map((n, i) => `${n} ${cs[i].e}`).join(', ')}: ${cs[best].e} tem mais.`,
        options: cs.map((c, i) => ({
          emoji: c.e,
          text: c.n,
          error: i === best ? undefined : i === least ? 'f2-mat-chance' : undefined,
        })),
        answer: best,
      };
    }
    // nível 4: em qual caixa é mais fácil?
    const [want, other] = sample(rng, BALLS, 2);
    let a: [number, number];
    let b: [number, number];
    const equal = rng() < 0.25;
    if (equal) {
      const r = int(rng, 1, 2);
      const o = int(rng, 1, 2);
      const m = 2;
      a = [r, o];
      b = [r * m, o * m];
    } else {
      // armadilha: a caixa com MAIS bolinhas da cor tem MENOS chance
      do {
        a = [int(rng, 1, 3), int(rng, 0, 2)];
        b = [int(rng, a[0] + 1, 5), int(rng, 2, 4)];
      } while (a[0] * (b[0] + b[1]) <= b[0] * (a[0] + a[1]) || a[0] + a[1] > 6 || b[0] + b[1] > 9);
    }
    if (rng() < 0.5) [a, b] = [b, a];
    const pa = a[0] * (b[0] + b[1]);
    const pb = b[0] * (a[0] + a[1]);
    const right = pa > pb ? 0 : pa < pb ? 1 : 2;
    const moreBalls = a[0] > b[0] ? 0 : a[0] < b[0] ? 1 : -1;
    const labels = ['Na caixa da esquerda', 'Na caixa da direita', 'Tanto faz: a chance é igual'];
    const wall = [10, 30, 50, 70, 90].map((y) => ({ e: '▪️', x: 50, y, s: 0.5 }));
    return {
      mold: 'choice',
      key: `sorte:caixas:${a.join('.')}:${b.join('.')}:${want.e}`,
      objective: 'mat-f2-chance-comparar',
      prompt: `Em qual caixa é mais fácil tirar ${want.e} sem olhar?`,
      visual: {
        kind: 'scene',
        items: [...box(rng, a, [want.e, other.e], 0, 48), ...wall, ...box(rng, b, [want.e, other.e], 52, 48)],
      },
      hint: `Não olhe só quantas ${want.e} tem: compare com as outras bolinhas de cada caixa.`,
      explain: `Esquerda: ${a[0]} ${want.e} de ${a[0] + a[1]}. Direita: ${b[0]} ${want.e} de ${b[0] + b[1]}. ${
        right === 2
          ? 'A chance é a mesma.'
          : `Na ${right === 0 ? 'esquerda' : 'direita'} as ${want.e} são uma parte maior da caixa.`
      }`,
      options: labels.map((text, i) =>
        i === right
          ? { text }
          : { text, error: i === moreBalls ? 'f2-mat-chance-quantidade' : 'f2-mat-chance' },
      ),
      answer: right,
    };
  },
};
