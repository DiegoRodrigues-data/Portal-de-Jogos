// Grandezas e medidas: Laboratório de Medidas e Agenda do Tempo.
import { int, pick, shuffle } from '../../gen';
import type { LearnGameDef } from '../../types';
import { dec, fmt, numOpts, textOpts } from './util';

// ------------------------------------------------------------------ Laboratório de Medidas

type Unit = 'mm' | 'cm' | 'm' | 'km' | 'g' | 'kg' | 'mL' | 'L';
const UNIT_NAME: Record<Unit, string> = {
  mm: 'milímetros (mm)',
  cm: 'centímetros (cm)',
  m: 'metros (m)',
  km: 'quilômetros (km)',
  g: 'gramas (g)',
  kg: 'quilogramas (kg)',
  mL: 'mililitros (mL)',
  L: 'litros (L)',
};
const FAMILY: Unit[][] = [
  ['mm', 'cm', 'm', 'km'],
  ['g', 'kg'],
  ['mL', 'L'],
];
const WHAT = ['o comprimento', 'a massa (o "peso")', 'a capacidade (quanto cabe)'];

const MEASURE_THINGS: { t: string; e: string; u: Unit }[] = [
  { t: 'o comprimento de um lápis', e: '✏️', u: 'cm' },
  { t: 'a largura de um caderno', e: '📓', u: 'cm' },
  { t: 'o tamanho de uma formiga', e: '🐜', u: 'mm' },
  { t: 'a altura de um prédio', e: '🏢', u: 'm' },
  { t: 'o comprimento da sala de aula', e: '🏫', u: 'm' },
  { t: 'a distância entre duas cidades', e: '🛣️', u: 'km' },
  { t: 'a distância da Terra até a Lua', e: '🌙', u: 'km' },
  { t: 'o peso de uma melancia', e: '🍉', u: 'kg' },
  { t: 'o peso de uma pessoa', e: '🧍', u: 'kg' },
  { t: 'o peso de um saco de arroz', e: '🍚', u: 'kg' },
  { t: 'o peso de uma borracha', e: '🧽', u: 'g' },
  { t: 'o peso de uma folha de papel', e: '📄', u: 'g' },
  { t: 'o peso de um morango', e: '🍓', u: 'g' },
  { t: 'a água de uma piscina', e: '🏊', u: 'L' },
  { t: 'a água de um balde', e: '🪣', u: 'L' },
  { t: 'o remédio de uma colher', e: '🥄', u: 'mL' },
  { t: 'o suco de um copo', e: '🥤', u: 'mL' },
  { t: 'a gasolina do tanque de um carro', e: '🚗', u: 'L' },
];

const RULER_THINGS = [
  { n: 'O lápis', e: '✏️' },
  { n: 'O giz de cera', e: '🖍️' },
  { n: 'O pincel', e: '🖌️' },
  { n: 'O clipe', e: '📎' },
  { n: 'O pente', e: '🪮' },
  { n: 'O parafuso', e: '🔩' },
  { n: 'O graveto', e: '🪵' },
  { n: 'A pena', e: '🪶' },
  { n: 'A cenoura', e: '🥕' },
];

/** Escalas dos instrumentos do nível 3: passo entre tracinhos e de quantos em quantos há número. */
const SCALES = [
  { what: 'A balança', e: '⚖️', unit: 'g', max: 1000, step: 100, every: 2 },
  { what: 'A balança', e: '⚖️', unit: 'g', max: 500, step: 50, every: 2 },
  { what: 'A balança', e: '⚖️', unit: 'kg', max: 10, step: 1, every: 2 },
  { what: 'A jarra', e: '🫗', unit: 'mL', max: 1000, step: 100, every: 2 },
  { what: 'A jarra', e: '🫗', unit: 'mL', max: 500, step: 50, every: 2 },
  { what: 'A jarra', e: '🫗', unit: 'mL', max: 2000, step: 250, every: 4 },
  { what: 'O termômetro', e: '🌡️', unit: '°C', max: 40, step: 2, every: 5 },
];

/** Conversões inteiras (nível 4): de, para, fator. */
const CONV: { from: string; to: string; f: number }[] = [
  { from: 'm', to: 'cm', f: 100 },
  { from: 'cm', to: 'mm', f: 10 },
  { from: 'km', to: 'm', f: 1000 },
  { from: 'kg', to: 'g', f: 1000 },
  { from: 'L', to: 'mL', f: 1000 },
];
const CV = 'f2-mat-conversao';
const HALVES: { text: string; ans: string; wrong: { text: string; error?: string }[] }[] = [
  {
    text: 'Meio quilo',
    ans: '500 g',
    wrong: [{ text: '50 g', error: CV }, { text: '5.000 g', error: CV }, { text: '250 g' }],
  },
  {
    text: 'Meio litro',
    ans: '500 mL',
    wrong: [{ text: '50 mL', error: CV }, { text: '5.000 mL', error: CV }, { text: '250 mL' }],
  },
  {
    text: 'Um quarto de litro',
    ans: '250 mL',
    wrong: [{ text: '25 mL', error: CV }, { text: '500 mL' }, { text: '400 mL' }],
  },
  {
    text: 'Meio metro',
    ans: '50 cm',
    wrong: [{ text: '5 cm', error: CV }, { text: '500 cm', error: CV }, { text: '25 cm' }],
  },
  {
    text: 'Um quarto de quilo',
    ans: '250 g',
    wrong: [{ text: '25 g', error: CV }, { text: '500 g' }, { text: '400 g' }],
  },
];

export const laboratorioDeMedidas: LearnGameDef = {
  id: 'laboratorio-de-medidas',
  name: 'Laboratório de Medidas',
  howTo: 'Escolha a unidade certa, leia a régua, a balança e a jarra e troque as unidades.',
  levels: 5,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level === 1) {
      const th = pick(rng, MEASURE_THINGS);
      const fam = FAMILY.findIndex((f) => f.includes(th.u));
      const same = FAMILY[fam].filter((u) => u !== th.u);
      const other = FAMILY.filter((_, i) => i !== fam).flat();
      return {
        mold: 'choice',
        key: `med:unidade:${th.e}`,
        objective: 'mat-f2-unidade-medida',
        prompt: `Para medir ${th.t}, qual unidade é melhor?`,
        visual: { kind: 'big', text: th.e },
        hint: `Primeiro: é comprimento, peso ou quanto cabe? Depois: é coisa pequena ou grande?`,
        explain: `Para ${th.t}, usamos ${UNIT_NAME[th.u]}: é ${WHAT[fam]}.`,
        ...textOpts(
          rng,
          UNIT_NAME[th.u],
          [
            { text: UNIT_NAME[pick(rng, same)], error: 'f2-mat-unidade-tamanho' },
            { text: UNIT_NAME[pick(rng, other)], error: 'f2-mat-unidade-errada' },
          ],
          3,
        ),
      };
    }
    if (level === 2) {
      const th = pick(rng, RULER_THINGS);
      const s = rng() < 0.3 ? 0 : int(rng, 1, 6);
      const len = int(rng, 3, 9);
      const e = s + len;
      return {
        mold: 'choice',
        key: `med:regua:${s}-${e}`,
        objective: 'mat-f2-ler-medidas',
        prompt: `${th.n} ${th.e} foi medido na régua, do começo ao fim da seta. Quantos centímetros mede?`,
        visual: { kind: 'numberline', min: 0, max: 15, step: 1, jumps: [{ from: s, to: e }] },
        hint:
          s === 0
            ? 'Começa no zero: veja onde termina.'
            : `Não começa no zero! Conte os centímetros de ${s} até ${e}.`,
        explain: `De ${s} até ${e}: ${e} − ${s} = ${len} cm.`,
        ...numOpts(
          rng,
          len,
          [
            { value: e, error: 'f2-mat-regua-sem-zero' },
            { value: len + 1, error: 'f2-mat-contou-tracinhos' },
          ],
          { min: 1, show: (n) => `${n} cm` },
        ),
      };
    }
    if (level === 3) {
      const sc = pick(rng, SCALES);
      const ticks = sc.max / sc.step;
      let k: number;
      do k = int(rng, 1, ticks - 1);
      while (k % sc.every === 0);
      const v = k * sc.step;
      const lastLabel = Math.floor(k / sc.every) * sc.every * sc.step;
      const small = (k % sc.every) * (sc.step >= 10 ? 10 : 1);
      const show = (n: number) => `${fmt(n)} ${sc.unit}`;
      return {
        mold: 'choice',
        key: `med:escala:${sc.unit}:${sc.max}:${v}`,
        objective: 'mat-f2-ler-medidas',
        prompt: `${sc.what} ${sc.e} está marcando o "?". Quanto marca?`,
        visual: {
          kind: 'numberline',
          min: 0,
          max: sc.max,
          step: sc.step,
          labels: Array.from({ length: Math.floor(ticks / sc.every) + 1 }, (_, i) => i * sc.every * sc.step),
          point: v,
        },
        hint: `Descubra quanto vale cada tracinho: entre ${fmt(0)} e ${fmt(sc.every * sc.step)} há ${sc.every} espaços.`,
        explain: `Cada tracinho vale ${fmt(sc.step)} ${sc.unit}; o ponto está em ${show(v)}.`,
        ...numOpts(
          rng,
          v,
          [
            { value: lastLabel + small, error: 'f2-mat-escala' },
            { value: v + sc.step, error: 'vizinho' },
            { value: v - sc.step, error: 'vizinho' },
          ],
          { total: 3, min: 1, show },
        ),
      };
    }
    if (level === 4) {
      if (rng() < 0.3) {
        const h = pick(rng, HALVES);
        return {
          mold: 'choice',
          key: `med:meio:${h.ans}`,
          objective: 'mat-f2-converter-medidas',
          prompt: `${h.text} é igual a quanto?`,
          hint: '1 kg = 1.000 g, 1 L = 1.000 mL e 1 m = 100 cm. Meio é a metade; um quarto é a metade da metade.',
          explain: `${h.text} = ${h.ans}.`,
          ...textOpts(rng, h.ans, shuffle(rng, h.wrong), 3),
        };
      }
      const c = pick(rng, CONV);
      const n = int(rng, 2, 9);
      const wrongF = c.f === 100 ? [10, 1000] : c.f === 1000 ? [100, 10] : [100, 1];
      return {
        mold: 'choice',
        key: `med:conv:${n}${c.from}`,
        objective: 'mat-f2-converter-medidas',
        prompt: `${n} ${c.from} são quantos ${c.to}?`,
        visual: { kind: 'big', text: `${n} ${c.from} = ? ${c.to}` },
        hint: `Lembre: 1 ${c.from} = ${fmt(c.f)} ${c.to}.`,
        explain: `1 ${c.from} = ${fmt(c.f)} ${c.to}, então ${n} ${c.from} = ${n} × ${fmt(c.f)} = ${fmt(n * c.f)} ${c.to}.`,
        ...numOpts(
          rng,
          n * c.f,
          wrongF.map((f) => ({ value: n * f, error: 'f2-mat-conversao' })),
          { total: 3, deltas: [c.f, -c.f], show: (x) => `${fmt(x)} ${c.to}` },
        ),
      };
    }
    // nível 5: com vírgula (digitar)
    const { kind, to, f } = pick(rng, [
      { kind: 'kg', to: 'g', f: 1000 },
      { kind: 'L', to: 'mL', f: 1000 },
      { kind: 'm', to: 'cm', f: 100 },
      { kind: 'km', to: 'm', f: 1000 },
    ]);
    let t: number;
    do t = int(rng, 11, 49);
    while (t % 10 === 0);
    const ans = (t * f) / 10;
    return {
      mold: 'type',
      key: `med:virgula:${dec(t, 1)}${kind}`,
      objective: 'mat-f2-converter-medidas',
      prompt: `${dec(t, 1)} ${kind} são quantos ${to}?`,
      visual: { kind: 'big', text: `${dec(t, 1)} ${kind} = ? ${to}` },
      hint: `${Math.floor(t / 10)} ${kind} inteiro${t >= 20 ? 's' : ''} mais ${t % 10} décimo${t % 10 > 1 ? 's' : ''}. 1 ${kind} = ${fmt(f)} ${to}.`,
      explain: `${Math.floor(t / 10)} ${kind} = ${fmt(Math.floor(t / 10) * f)} ${to} e 0,${t % 10} ${kind} = ${fmt(((t % 10) * f) / 10)} ${to}: ${fmt(ans)} ${to}.`,
      answer: String(ans),
      accept: [fmt(ans)],
      keyboard: 'numbers',
    };
  },
};

// ------------------------------------------------------------------ Agenda do Tempo

const hm = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
/** Hora `h:m` mais `delta` minutos, no relógio de 12 horas. */
const plus = (h: number, m: number, delta: number) => {
  const t = h * 60 + m + delta;
  return hm(((Math.floor(t / 60) + 11) % 12) + 1, t % 60);
};
function dur(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
const WEEK = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const DAYS_IN: Record<string, number> = {
  janeiro: 31,
  março: 31,
  abril: 30,
  maio: 31,
  junho: 30,
  julho: 31,
  agosto: 31,
  setembro: 30,
  outubro: 31,
  novembro: 30,
  dezembro: 31,
};
const ACTIVITIES = [
  'O filme 🎬',
  'A aula de natação 🏊',
  'O jogo de futebol ⚽',
  'A festa 🎉',
  'A viagem de ônibus 🚌',
  'O ensaio da banda 🥁',
  'A visita ao museu 🏛️',
  'O piquenique 🧺',
];

export const agendaDoTempo: LearnGameDef = {
  id: 'agenda-do-tempo',
  name: 'Agenda do Tempo',
  howTo: 'Leia o relógio, calcule quanto tempo dura cada coisa e use o calendário.',
  levels: 5,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    if (level === 1) {
      const h = int(rng, 1, 12);
      const m = int(rng, 1, 11) * 5;
      const wrong: { text: string; error?: string }[] = [];
      if (m / 5 !== h) wrong.push({ text: hm(m / 5, (h % 12) * 5), error: 'f2-mat-ponteiros-trocados' });
      wrong.push({ text: hm(h, m / 5), error: 'f2-mat-minutos-numero' });
      if (m >= 30) wrong.push({ text: hm((h % 12) + 1, m), error: 'f2-mat-ponteiro-hora' });
      else wrong.push({ text: hm(h, (m + 5) % 60), error: 'vizinho' });
      return {
        mold: 'choice',
        key: `tempo:le:${hm(h, m)}`,
        objective: 'mat-f2-ler-horas',
        prompt: 'Que horas o relógio está marcando?',
        visual: { kind: 'clock', h, m },
        hint: 'O ponteiro pequeno marca a hora. O grande marca os minutos: conte de 5 em 5 a partir do 12.',
        explain: `Ponteiro pequeno ${m >= 30 ? `passou do ${h}` : `no ${h}`}; o grande no ${m / 5}: ${m / 5} × 5 = ${m} minutos. ${hm(h, m)}.`,
        ...textOpts(rng, hm(h, m), shuffle(rng, wrong), 4),
      };
    }
    if (level === 2) {
      const h = int(rng, 1, 11);
      const m = int(rng, 0, 11) * 5;
      const n = pick(rng, [15, 20, 25, 30, 40, 45, 50]);
      const tot = m + n;
      const right = plus(h, m, n);
      const wrong: { text: string; error?: string }[] = [];
      if (tot >= 60) {
        wrong.push({ text: hm(h, tot - 60), error: 'f2-mat-passou-da-hora' });
        if (tot < 100) wrong.push({ text: `${h}:${tot}`, error: 'f2-mat-hora-centena' });
      }
      wrong.push({ text: plus(h, m, n + 5), error: 'vizinho' }, { text: plus(h, m, n - 5) });
      return {
        mold: 'choice',
        key: `tempo:depois:${hm(h, m)}+${n}`,
        objective: 'mat-f2-ler-horas',
        prompt: `Que horas serão daqui a ${n} minutos?`,
        visual: { kind: 'clock', h, m },
        hint: 'Leia a hora do relógio e some os minutos. Passou de 60 minutos? Vira mais uma hora.',
        explain: `${hm(h, m)} + ${n} min = ${right}.${tot >= 60 ? ' 60 minutos fazem 1 hora.' : ''}`,
        ...textOpts(rng, right, wrong, 3),
      };
    }
    if (level === 3) {
      const a = pick(rng, ACTIVITIES);
      const sh = int(rng, 7, 17);
      const sm = int(rng, 0, 11) * 5;
      const d = int(rng, 5, 34) * 5;
      const end = sh * 60 + sm + d;
      const eh = Math.floor(end / 60);
      const em = end % 60;
      const decimal = eh * 100 + em - (sh * 100 + sm);
      const wrong: { text: string; error?: string }[] = [];
      if (em < sm) {
        const dh = Math.floor(decimal / 100);
        wrong.push({ text: `${dh ? `${dh} h ` : ''}${decimal % 100} min`, error: 'f2-mat-hora-centena' });
      }
      wrong.push({ text: dur(d + 60), error: 'vizinho' }, { text: dur(Math.abs(d - 10)) });
      if (d > 60) wrong.push({ text: dur(d - 60), error: 'vizinho' });
      return {
        mold: 'choice',
        key: `tempo:dura:${hm(sh, sm)}+${d}`,
        objective: 'mat-f2-duracao',
        prompt: `${a} começou às ${hm(sh, sm)} e terminou às ${hm(eh, em)}. Quanto tempo durou?`,
        hint: `Conte as horas cheias a partir de ${hm(sh, sm)} e depois os minutos que faltam.`,
        explain: `De ${hm(sh, sm)} a ${hm(eh, em)}: ${dur(d)}. Lembre: 1 hora tem 60 minutos, não 100.`,
        ...textOpts(rng, dur(d), wrong, 3),
      };
    }
    if (level === 4) {
      const kind = int(rng, 0, 2);
      if (kind === 0) {
        const d = int(rng, 0, 6);
        let n: number;
        do n = int(rng, 2, 20);
        while (n % 7 === 0);
        const ans = (d + n) % 7;
        return {
          mold: 'choice',
          key: `tempo:semana:${d}+${n}`,
          objective: 'mat-f2-calendario',
          prompt: `Hoje é ${WEEK[d]}. Que dia da semana será daqui a ${n} dias?`,
          visual: { kind: 'big', text: '📅' },
          hint: `A semana tem 7 dias: daqui a 7 dias é ${WEEK[d]} de novo. Conte a partir de amanhã.`,
          explain: `Daqui a ${n} dias: ${n >= 7 ? `${Math.floor(n / 7)} semana${n >= 14 ? 's' : ''} e ${n % 7} dia${n % 7 > 1 ? 's' : ''}` : `${n} dias`} → ${WEEK[ans]}.`,
          ...textOpts(
            rng,
            WEEK[ans],
            [
              { text: WEEK[(ans + 6) % 7], error: 'f2-mat-contou-o-dia' },
              { text: WEEK[(ans + 1) % 7], error: 'vizinho' },
              { text: WEEK[(ans + 3) % 7] },
            ],
            3,
          ),
        };
      }
      if (kind === 1) {
        const mo = int(rng, 0, 11);
        const n = int(rng, 2, 8);
        const ans = (mo + n) % 12;
        return {
          mold: 'choice',
          key: `tempo:mes:${mo}+${n}`,
          objective: 'mat-f2-calendario',
          prompt: `Estamos em ${MONTHS[mo]}. Que mês será daqui a ${n} meses?`,
          visual: { kind: 'big', text: '🗓️' },
          hint: 'Diga os meses em ordem a partir do próximo, contando nos dedos. Depois de dezembro vem janeiro.',
          explain: `${MONTHS[mo]} + ${n} meses = ${MONTHS[ans]}.`,
          ...textOpts(
            rng,
            MONTHS[ans],
            [
              { text: MONTHS[(ans + 11) % 12], error: 'f2-mat-contou-o-dia' },
              { text: MONTHS[(ans + 1) % 12], error: 'vizinho' },
            ],
            3,
          ),
        };
      }
      const facts = [
        ...Object.entries(DAYS_IN).map(([mo, d]) => ({
          q: `Quantos dias tem o mês de ${mo}?`,
          a: d,
          extra: [{ value: d === 31 ? 30 : 31, error: 'vizinho' }, { value: 28 }],
        })),
        ...[2, 3, 4, 5].map((w) => ({
          q: `Quantos dias têm ${w} semanas?`,
          a: w * 7,
          extra: [{ value: w * 5 }, { value: w + 7 }],
        })),
        { q: 'Quantos meses tem um ano?', a: 12, extra: [{ value: 10 }, { value: 52 }] },
        { q: 'Quantas semanas tem um ano, mais ou menos?', a: 52, extra: [{ value: 12 }, { value: 365 }] },
        {
          q: 'Quantos dias tem um ano (que não é bissexto)?',
          a: 365,
          extra: [{ value: 360 }, { value: 366 }],
        },
      ];
      const f = pick(rng, facts);
      return {
        mold: 'choice',
        key: `tempo:fato:${f.q.replace(/\W+/g, '').slice(0, 40)}`,
        objective: 'mat-f2-calendario',
        prompt: f.q,
        visual: { kind: 'big', text: '📅' },
        hint: 'Olhe um calendário: conte as semanas e os dias. Os dedos fechados da mão ajudam a lembrar os meses de 31 dias.',
        explain: `A resposta é ${f.a}.`,
        ...numOpts(rng, f.a, f.extra, { total: 3, min: 1, deltas: [1, -1] }),
      };
    }
    // nível 5: trocar unidades de tempo
    const conv = [
      ...[2, 3, 4].map((n) => ({
        q: `${n} horas são quantos minutos?`,
        a: n * 60,
        why: `1 hora = 60 minutos; ${n} × 60.`,
      })),
      ...[2, 3, 5].map((n) => ({
        q: `${n} minutos são quantos segundos?`,
        a: n * 60,
        why: `1 minuto = 60 segundos; ${n} × 60.`,
      })),
      ...[1, 2, 3].map((n) => ({
        q: `${n === 1 ? '1 dia tem' : `${n} dias têm`} quantas horas?`,
        a: n * 24,
        why: `1 dia = 24 horas; ${n} × 24.`,
      })),
      ...[2, 3, 4].map((n) => ({
        q: `${n} semanas são quantos dias?`,
        a: n * 7,
        why: `1 semana = 7 dias; ${n} × 7.`,
      })),
      { q: 'Meia hora são quantos minutos?', a: 30, why: 'A metade de 60 é 30.' },
      { q: 'Um quarto de hora são quantos minutos?', a: 15, why: 'A quarta parte de 60 é 15.' },
      { q: '120 minutos são quantas horas?', a: 2, why: '120 ÷ 60 = 2.' },
      { q: '90 minutos são 1 hora e quantos minutos?', a: 30, why: '90 − 60 = 30.' },
      { q: '75 minutos são 1 hora e quantos minutos?', a: 15, why: '75 − 60 = 15.' },
      { q: '48 horas são quantos dias?', a: 2, why: '48 ÷ 24 = 2.' },
    ];
    const c = pick(rng, conv);
    return {
      mold: 'type',
      key: `tempo:conv:${c.q.replace(/\W+/g, '').slice(0, 40)}`,
      objective: 'mat-f2-duracao',
      prompt: c.q,
      visual: { kind: 'big', text: '⏱️' },
      hint: '1 minuto = 60 segundos; 1 hora = 60 minutos; 1 dia = 24 horas; 1 semana = 7 dias.',
      explain: `${c.why} Resposta: ${c.a}.`,
      answer: String(c.a),
      keyboard: 'numbers',
    };
  },
};
