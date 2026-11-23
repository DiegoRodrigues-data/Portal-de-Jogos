// Problemas e pensamento algébrico: Detetive dos Problemas e Sequências Secretas.
import { int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef } from '../../types';
import { fmt, NAMES, numOpts, textOpts, type Wrong } from './util';

// ------------------------------------------------------------------ Detetive dos Problemas

type Op = '+' | '−' | '×' | '÷';
const calc = (a: number, op: Op, b: number) =>
  op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;

/** Problema de uma etapa: os dois números na ordem da conta e a operação certa. */
type OneStep = { id: string; text: string; a: number; b: number; op: Op; wrong: Op[] };

function oneStep(rng: () => number): OneStep {
  const [A, B] = sample(rng, NAMES, 2);
  switch (int(rng, 0, 7)) {
    case 0: {
      const a = int(rng, 15, 60);
      const b = int(rng, 8, 40);
      return {
        id: `fig${a}+${b}`,
        text: `${A} tinha ${a} figurinhas e ganhou ${b}. Com quantas ficou?`,
        a,
        b,
        op: '+',
        wrong: ['−', '×'],
      };
    }
    case 1: {
      const a = int(rng, 30, 90);
      const b = int(rng, 8, a - 10);
      return {
        id: `gas${a}-${b}`,
        text: `${A} tinha ${a} reais e gastou ${b} num brinquedo. Quanto sobrou?`,
        a,
        b,
        op: '−',
        wrong: ['+', '×'],
      };
    }
    case 2: {
      const a = int(rng, 40, 95);
      const b = int(rng, 12, a - 8);
      return {
        id: `pag${a}-${b}`,
        text: `${B} leu ${a} páginas e ${A} leu ${b}. Quantas páginas ${B} leu a mais?`,
        a,
        b,
        op: '−',
        wrong: ['+', '÷'],
      };
    }
    case 3: {
      const a = int(rng, 30, 80);
      const b = int(rng, 10, a - 5);
      return {
        id: `alb${a}-${b}`,
        text: `O álbum tem ${a} figurinhas. ${A} já colou ${b}. Quantas faltam?`,
        a,
        b,
        op: '−',
        wrong: ['+', '×'],
      };
    }
    case 4: {
      const a = int(rng, 3, 9);
      const b = int(rng, 4, 12);
      return {
        id: `cx${a}x${b}`,
        text: `São ${a} caixas com ${b} lápis em cada uma. Quantos lápis ao todo?`,
        a,
        b,
        op: '×',
        wrong: ['+', '÷'],
      };
    }
    case 5: {
      const a = int(rng, 3, 9);
      const b = int(rng, 4, 10);
      return {
        id: `pct${a}x${b}`,
        text: `Cada pacote tem ${b} biscoitos. Quantos biscoitos há em ${a} pacotes?`,
        a,
        b,
        op: '×',
        wrong: ['+', '−'],
      };
    }
    case 6: {
      const k = int(rng, 3, 8);
      const q = int(rng, 3, 9);
      return {
        id: `bala${k * q}/${k}`,
        text: `${k * q} balas repartidas igualmente entre ${k} crianças. Quantas para cada uma?`,
        a: k * q,
        b: k,
        op: '÷',
        wrong: ['×', '−'],
      };
    }
    default: {
      const k = pick(rng, [4, 5, 6]);
      const q = int(rng, 3, 9);
      return {
        id: `ovo${k * q}/${k}`,
        text: `${k * q} ovos guardados em caixas de ${k}. Quantas caixas ficam cheias?`,
        a: k * q,
        b: k,
        op: '÷',
        wrong: ['×', '−'],
      };
    }
  }
}

/** Problema de duas etapas: resposta, resultado de uma etapa só e um erro de operação. */
type TwoStep = { id: string; text: string; ans: number; half: Wrong[]; wrongOp: number; explain: string };

function twoStep(rng: () => number): TwoStep {
  const [A, B] = sample(rng, NAMES, 2);
  switch (int(rng, 0, 7)) {
    case 0: {
      const a = int(rng, 10, 40);
      const b = int(rng, 5, 30);
      const c = int(rng, 5, a + b - 3);
      return {
        id: `mesada${a}+${b}-${c}`,
        text: `${A} tinha ${a} reais. Ganhou ${b} da avó e gastou ${c} num livro. Com quanto ficou?`,
        ans: a + b - c,
        half: [{ value: a + b, error: 'f2-mat-uma-etapa' }],
        wrongOp: a + b + c,
        explain: `${a} + ${b} = ${a + b}; ${a + b} − ${c} = ${a + b - c}.`,
      };
    }
    case 1: {
      const t = int(rng, 3, 6);
      const n = int(rng, 20, 30);
      const f = int(rng, 3, 15);
      return {
        id: `escola${t}x${n}-${f}`,
        text: `Uma escola tem ${t} turmas com ${n} alunos cada. Hoje ${f} alunos faltaram. Quantos vieram?`,
        ans: t * n - f,
        half: [{ value: t * n, error: 'f2-mat-uma-etapa' }],
        wrongOp: t * n + f,
        explain: `${t} × ${n} = ${t * n}; ${t * n} − ${f} = ${t * n - f}.`,
      };
    }
    case 2: {
      const q = int(rng, 2, 4);
      const p = int(rng, 4, 12);
      const P = [20, 50, 100].find((x) => x > q * p) ?? 100;
      return {
        id: `cad${q}x${p}:${P}`,
        text: `${A} comprou ${q} cadernos de ${p} reais e pagou com ${P} reais. Quanto recebeu de troco?`,
        ans: P - q * p,
        half: [
          { value: q * p, error: 'f2-mat-uma-etapa' },
          { value: P - p, error: 'f2-mat-uma-etapa' },
        ],
        wrongOp: P + q * p,
        explain: `${q} × ${p} = ${q * p}; ${P} − ${q * p} = ${P - q * p}.`,
      };
    }
    case 3: {
      const d = int(rng, 5, 15);
      const k = int(rng, 3, 7);
      const p = d * k + int(rng, 10, 80);
      return {
        id: `livro${p}:${d}x${k}`,
        text: `Um livro tem ${p} páginas. ${A} leu ${d} páginas por dia durante ${k} dias. Quantas páginas faltam?`,
        ans: p - d * k,
        half: [{ value: d * k, error: 'f2-mat-uma-etapa' }],
        wrongOp: p - d - k,
        explain: `${d} × ${k} = ${d * k}; ${p} − ${d * k} = ${p - d * k}.`,
      };
    }
    case 4: {
      const a = int(rng, 12, 40);
      const b = int(rng, 4, 11);
      return {
        id: `fig${a}+${b}`,
        text: `${A} tem ${a} figurinhas. ${B} tem ${b} a mais que ${A}. Quantas os dois têm juntos?`,
        ans: 2 * a + b,
        half: [{ value: a + b, error: 'f2-mat-uma-etapa' }],
        wrongOp: 2 * a - b,
        explain: `${B} tem ${a} + ${b} = ${a + b}; juntos: ${a} + ${a + b} = ${2 * a + b}.`,
      };
    }
    case 5: {
      const g = pick(rng, [3, 4, 5]);
      const total = g * int(rng, 4, 9);
      const x = int(rng, 4, total - 4);
      return {
        id: `festa${x}+${total - x}/${g}`,
        text: `Na festa havia ${x} meninas e ${total - x} meninos. Formaram grupos de ${g} crianças. Quantos grupos?`,
        ans: total / g,
        half: [{ value: total, error: 'f2-mat-uma-etapa' }],
        wrongOp: total - g,
        explain: `${x} + ${total - x} = ${total}; ${total} ÷ ${g} = ${total / g}.`,
      };
    }
    case 6: {
      const m = int(rng, 8, 15);
      const s = int(rng, 2, m - 3);
      const w = int(rng, 3, 6);
      return {
        id: `junta${m}-${s}x${w}`,
        text: `${A} ganha ${m} reais por semana e gasta ${s}. Quanto junta em ${w} semanas?`,
        ans: (m - s) * w,
        half: [
          { value: m * w, error: 'f2-mat-uma-etapa' },
          { value: m - s, error: 'f2-mat-uma-etapa' },
        ],
        wrongOp: (m + s) * w,
        explain: `Sobram ${m} − ${s} = ${m - s} por semana; ${m - s} × ${w} = ${(m - s) * w}.`,
      };
    }
    default: {
      const r = int(rng, 3, 6);
      const c = int(rng, 4, 8);
      const e = int(rng, 2, 9);
      return {
        id: `bombom${r}x${c}-${e}`,
        text: `Uma caixa tem ${r} fileiras de ${c} bombons. ${A} comeu ${e}. Quantos bombons sobraram?`,
        ans: r * c - e,
        half: [{ value: r * c, error: 'f2-mat-uma-etapa' }],
        wrongOp: r * c + e,
        explain: `${r} × ${c} = ${r * c}; ${r * c} − ${e} = ${r * c - e}.`,
      };
    }
  }
}

export const detetiveDosProblemas: LearnGameDef = {
  id: 'detetive-dos-problemas',
  name: 'Detetive dos Problemas',
  howTo: 'Leia o problema como um detetive: ache a conta certa e confira se a resposta faz sentido.',
  levels: 5,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const p = oneStep(rng);
      const expr = (op: Op) => `${p.a} ${op} ${p.b}`;
      return {
        mold: 'choice',
        key: `det:op:${p.id}`,
        objective: 'mat-f2-escolher-operacao',
        prompt: p.text,
        say: `${p.text} Qual conta resolve?`,
        visual: { kind: 'big', text: '🔎 Qual conta resolve?' },
        hint: 'Juntar ou ganhar: mais. Tirar ou comparar: menos. Grupos iguais: vezes. Repartir: dividir.',
        explain: `A conta é ${expr(p.op)} = ${fmt(calc(p.a, p.op, p.b))}.`,
        ...textOpts(
          rng,
          expr(p.op),
          p.wrong.map((op) => ({ text: expr(op), error: 'f2-mat-trocou-operacao' })),
          3,
        ),
      };
    }
    if (level === 2) {
      const p = oneStep(rng);
      const ans = calc(p.a, p.op, p.b);
      return {
        mold: 'choice',
        key: `det:um:${p.id}`,
        objective: 'mat-f2-escolher-operacao',
        prompt: p.text,
        hint: 'Primeiro decida a conta (mais, menos, vezes ou dividir). Depois calcule.',
        explain: `${p.a} ${p.op} ${p.b} = ${fmt(ans)}.`,
        ...numOpts(
          rng,
          ans,
          p.wrong
            .map((op) => ({ value: calc(p.a, op, p.b), error: 'f2-mat-trocou-operacao' }))
            .filter((w) => Number.isInteger(w.value)),
          { min: 1 },
        ),
      };
    }
    if (level === 3 || level === 5) {
      const p = twoStep(rng);
      const base = {
        key: `det:dois:${p.id}`,
        objective: 'mat-f2-problemas-duas-etapas',
        prompt: p.text,
        hint: 'Este problema tem duas contas. Descubra primeiro o que falta saber.',
        explain: p.explain,
      };
      if (level === 5) return { ...base, mold: 'type', answer: String(p.ans), keyboard: 'numbers' };
      return {
        ...base,
        mold: 'choice',
        ...numOpts(rng, p.ans, [...p.half, { value: p.wrongOp, error: 'f2-mat-trocou-operacao' }], {
          total: 4,
          min: 1,
        }),
      };
    }
    // nível 4: a resposta faz sentido?
    const p = oneStep(rng);
    const ans = calc(p.a, p.op, p.b);
    const claims = p.wrong.map((op) => calc(p.a, op, p.b)).filter((v) => Number.isInteger(v) && v > 0);
    const claim = rng() < 0.3 || !claims.length ? ans : pick(rng, claims);
    const right = claim === ans ? 0 : claim > ans ? 1 : 2;
    const [who] = sample(rng, NAMES, 1);
    const labels = ['Sim, faz sentido', 'Não: é muito', 'Não: é pouco'];
    return {
      mold: 'choice',
      key: `det:sentido:${p.id}:${claim}`,
      objective: 'mat-f2-conferir-resposta',
      prompt: `${p.text} ${who} respondeu ${fmt(claim)}. Faz sentido?`,
      visual: { kind: 'big', text: `🕵️ ${fmt(claim)}?` },
      hint: 'Estime: a resposta deve ser maior ou menor que os números do problema?',
      explain: `A conta certa é ${p.a} ${p.op} ${p.b} = ${fmt(ans)}.`,
      options: labels.map((text, i) => (i === right ? { text } : { text, error: 'f2-mat-nao-conferiu' })),
      answer: right,
    };
  },
};

// ------------------------------------------------------------------ Sequências Secretas

function seqText(seq: (number | null)[]) {
  return seq.map((n) => (n === null ? '?' : fmt(n))).join(' , ');
}

export const sequenciasSecretas: LearnGameDef = {
  id: 'sequencias-secretas',
  name: 'Sequências Secretas',
  howTo: 'Descubra a regra secreta da sequência e o número escondido.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'ceu',
  generate(level, rng) {
    if (level <= 2) {
      const d = int(rng, 2, level === 1 ? 10 : 12);
      const down = level === 2 && rng() < 0.6;
      const start = down ? int(rng, 5 * d + 1, 99) : int(rng, 1, 30);
      const seq = Array.from({ length: 6 }, (_, i) => start + (down ? -d : d) * i);
      const miss = level === 1 ? 5 : int(rng, 1, 5);
      const ans = seq[miss];
      const step = down ? -d : d;
      return {
        mold: 'choice',
        key: `seq:${seq[0]}${down ? '-' : '+'}${d}:${miss}`,
        objective: 'mat-f2-sequencia-regra',
        prompt: 'Qual número está escondido?',
        visual: { kind: 'big', text: seqText(seq.map((n, i) => (i === miss ? null : n))) },
        hint: 'Quanto muda de um número para o seguinte? É sempre igual?',
        explain: `A regra é ${down ? '−' : '+'} ${d}: ${seq.join(', ')}.`,
        ...numOpts(rng, ans, miss === 5 ? [{ value: ans + step, error: 'padrao-incompleto' }] : [], {
          min: 0,
        }),
      };
    }
    if (level === 3) {
      const kind = pick(rng, ['+', '−', '×'] as const);
      let seq: number[];
      let rule: string;
      if (kind === '×') {
        const m = pick(rng, [2, 2, 3]);
        const s = int(rng, 1, m === 2 ? 6 : 3);
        seq = Array.from({ length: 5 }, (_, i) => s * m ** i);
        rule = `× ${m}`;
      } else {
        const d = int(rng, 2, 15);
        const s = kind === '+' ? int(rng, 1, 40) : int(rng, 4 * d + 1, 99);
        seq = Array.from({ length: 5 }, (_, i) => s + (kind === '+' ? d : -d) * i);
        rule = `${kind} ${d}`;
      }
      const d0 = seq[1] - seq[0];
      // armadilha: a regra que só vale para os dois primeiros números
      const traps: { text: string; error?: string }[] = [];
      if (kind === '×') traps.push({ text: `+ ${d0}`, error: 'padrao-incompleto' });
      if (kind === '+' && seq[1] % seq[0] === 0 && seq[1] / seq[0] > 1)
        traps.push({ text: `× ${seq[1] / seq[0]}`, error: 'padrao-incompleto' });
      const abs = Math.abs(d0);
      const sign = kind === '×' ? '+' : kind;
      const wrong = [
        ...traps,
        ...shuffle(rng, [
          { text: kind === '−' ? `+ ${abs}` : `− ${abs}`, error: 'f2-mat-trocou-operacao' },
          { text: `${sign} ${abs + 1}`, error: kind === '×' ? undefined : 'vizinho' },
          { text: `${sign} ${Math.max(1, abs - 1)}`, error: kind !== '×' && abs > 1 ? 'vizinho' : undefined },
        ]),
      ];
      return {
        mold: 'choice',
        key: `seq:regra:${seq[0]}${rule.replace(' ', '')}`,
        objective: 'mat-f2-sequencia-regra',
        prompt: 'Qual é a regra secreta?',
        visual: { kind: 'big', text: seqText(seq) },
        hint: 'Confira a regra em todos os números, não só nos dois primeiros.',
        explain: `A regra é ${rule}: ${seq.join(', ')}.`,
        ...textOpts(rng, rule, wrong, 3),
      };
    }
    if (level === 4) {
      const kind = pick(rng, ['cresce', 'alterna', 'dobra'] as const);
      let seq: number[];
      let explain: string;
      let repeat: number;
      if (kind === 'cresce') {
        const d0 = int(rng, 1, 4);
        const s = int(rng, 1, 20);
        seq = [s];
        for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + d0 + i - 1);
        explain = `Cada salto cresce 1: +${d0}, +${d0 + 1}, +${d0 + 2}... ${seq.join(', ')}.`;
        repeat = seq[4] + (seq[4] - seq[3]);
      } else if (kind === 'alterna') {
        const a = int(rng, 3, 9);
        const b = int(rng, 1, a - 1);
        const s = int(rng, 5, 30);
        seq = [s];
        for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? a : -b));
        explain = `A regra alterna: + ${a}, − ${b}, + ${a}, − ${b}... ${seq.join(', ')}.`;
        repeat = seq[4] - b;
      } else {
        const s = int(rng, 1, 5);
        seq = Array.from({ length: 6 }, (_, i) => s * 2 ** i);
        explain = `Cada número é o dobro do anterior: ${seq.join(', ')}.`;
        repeat = seq[4] + (seq[4] - seq[3]);
      }
      return {
        mold: 'choice',
        key: `seq:${kind}:${seq.slice(0, 3).join('.')}`,
        objective: 'mat-f2-sequencia-regra',
        prompt: 'Qual é o próximo número?',
        visual: { kind: 'big', text: seqText([...seq.slice(0, 5), null]) },
        hint: 'Escreva quanto muda de um número para o outro. Os saltos também têm uma regra!',
        explain,
        ...numOpts(rng, seq[5], [{ value: repeat, error: 'padrao-incompleto' }], { total: 4, min: 0 }),
      };
    }
    // nível 5: número escondido numa igualdade
    const form = int(rng, 0, 3);
    let text: string;
    let ans: number;
    let hint: string;
    if (form === 0) {
      const a = int(rng, 6, 45);
      ans = int(rng, 5, 50);
      text = `? + ${a} = ${ans + a}`;
      hint = `Faça a conta ao contrário: ${ans + a} − ${a}.`;
    } else if (form === 1) {
      ans = int(rng, 5, 40);
      const b = int(rng, 3, 40);
      text = `${ans + b} − ? = ${b}`;
      hint = `Quanto preciso tirar de ${ans + b} para chegar a ${b}?`;
    } else if (form === 2) {
      const a = int(rng, 2, 9);
      ans = int(rng, 2, 10);
      text = `? × ${a} = ${ans * a}`;
      hint = `Pense na tabuada do ${a}: ${a} vezes quanto dá ${ans * a}?`;
    } else {
      const q = int(rng, 2, 9);
      ans = int(rng, 2, 9);
      text = `${ans * q} ÷ ? = ${q}`;
      hint = `${q} vezes quanto dá ${ans * q}?`;
    }
    return {
      mold: 'type',
      key: `seq:igual:${text.replace(/ /g, '')}`,
      objective: 'mat-f2-numero-desconhecido',
      prompt: 'Que número faz a conta ficar certa?',
      visual: { kind: 'big', text },
      hint,
      explain: `${text.replace('?', String(ans))}.`,
      answer: String(ans),
      keyboard: 'numbers',
    };
  },
};
