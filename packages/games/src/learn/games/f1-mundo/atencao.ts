// Detetive da Atenção (achar o diferente; contar só um bicho no meio de outros) e
// Memória de Sequência (ver a fila, ela some, montar na mesma ordem).
import { int, numberChoices, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';

/** Pares [igual, diferente], do mais fácil (nível 1) ao mais parecido (nível 3). */
const PARES: [string, string][][] = [
  [
    ['🐶', '🐱'],
    ['🍎', '🍌'],
    ['⭐', '🌙'],
    ['🚗', '🚌'],
    ['🐟', '🐢'],
    ['🌸', '🍄'],
    ['⚽', '🏀'],
    ['🐔', '🐧'],
    ['🍓', '🍇'],
    ['🐰', '🐻'],
  ],
  [
    ['🐱', '🐯'],
    ['🐮', '🐷'],
    ['🍊', '🍋'],
    ['🚗', '🚕'],
    ['🌻', '🌼'],
    ['⚽', '⚾'],
    ['🌲', '🌳'],
    ['🐭', '🐹'],
    ['🐻', '🐼'],
    ['🍪', '🍩'],
    ['🦋', '🐝'],
  ],
  [
    ['😀', '😃'],
    ['😄', '😁'],
    ['🙂', '🙃'],
    ['😐', '😑'],
    ['⬆️', '⬇️'],
    ['⬅️', '➡️'],
    ['↗️', '↖️'],
    ['🕐', '🕑'],
    ['🕒', '🕘'],
    ['🐟', '🐠'],
    ['⭐', '🌟'],
    ['🌕', '🌖'],
    ['😺', '😸'],
    ['▶️', '◀️'],
  ],
];

/** Bichinhos para contar: o alvo e os parecidos (nível 5). */
const BICHINHOS: { e: string; n: string; quantos: string; parecidos: string[] }[] = [
  { e: '🐞', n: 'joaninhas', quantos: 'Quantas', parecidos: ['🪲', '🐜'] },
  { e: '🐝', n: 'abelhas', quantos: 'Quantas', parecidos: ['🪰', '🦋'] },
  { e: '🦋', n: 'borboletas', quantos: 'Quantas', parecidos: ['🐝', '🐛'] },
  { e: '🐌', n: 'caracóis', quantos: 'Quantos', parecidos: ['🐚', '🐛'] },
  { e: '🐜', n: 'formigas', quantos: 'Quantas', parecidos: ['🕷️', '🐞'] },
];
const OUTROS = ['🐞', '🐝', '🦋', '🐌', '🐜', '🐛', '🪲', '🕷️', '🦗'];

export const detetiveDaAtencao: LearnGameDef = {
  id: 'detetive-da-atencao',
  name: 'Detetive da Atenção',
  howTo: 'Olhe com atenção: ache a figura diferente ou conte só o bichinho pedido.',
  levels: 5,
  rounds: 7,
  scene: 'cerrado',
  generate(level, rng) {
    if (level <= 3) {
      const list = PARES[level - 1];
      const pi = int(rng, 0, list.length - 1);
      const troca = rng() < 0.5;
      const [igual, dif] = troca ? [list[pi][1], list[pi][0]] : list[pi];
      const n = level + 3; // 4, 5, 6 figuras
      const pos = int(rng, 0, n - 1);
      const options: Option[] = Array.from({ length: n }, (_, i) =>
        i === pos
          ? { emoji: dif, text: String(i + 1) }
          : { emoji: igual, text: String(i + 1), error: 'f1-mundo-olhou-rapido' },
      );
      return {
        mold: 'choice',
        key: `dif:${level}:${pi}:${troca ? 1 : 0}:${pos}`,
        objective: 'ate-f1-encontrar-diferente',
        prompt: 'Qual figura é diferente das outras?',
        hint: 'Compare cada figura com a vizinha, uma de cada vez.',
        explain: `A ${pos + 1}ª figura (${dif}) é diferente; as outras são ${igual}.`,
        options,
        answer: pos,
      };
    }
    // níveis 4 e 5: contar só um bicho no meio de outros
    const alvo = pick(rng, BICHINHOS);
    const n = level === 4 ? int(rng, 2, 6) : int(rng, 4, 8);
    const d = level === 4 ? int(rng, 3, 6) : int(rng, 7, 10);
    const pool =
      level === 4 ? OUTROS.filter((x) => x !== alvo.e && !alvo.parecidos.includes(x)) : alvo.parecidos;
    const others = Array.from({ length: d }, () => pick(rng, pool));
    const cols = level === 4 ? 5 : 6;
    const rows = level === 4 ? 3 : 4;
    const cells = sample(
      rng,
      Array.from({ length: cols * rows }, (_, i) => i),
      n + d,
    );
    const items = shuffle(rng, [...Array.from({ length: n }, () => alvo.e), ...others]).map((e, i) => {
      const c = cells[i] % cols;
      const r = Math.floor(cells[i] / cols);
      return {
        e,
        x: Math.round(((c + 0.5) / cols) * 100 + (rng() - 0.5) * 6),
        y: Math.round(((r + 0.5) / rows) * 100 + (rng() - 0.5) * 6),
        s: 0.8,
        flip: rng() < 0.5,
      };
    });
    const { options, answer } = numberChoices(rng, n, {
      min: 1,
      max: 20,
      total: 3,
      extra: [
        { value: n + d, error: 'f1-mundo-contou-todos' },
        { value: n + 1, error: 'contou-a-mais' },
        { value: n - 1, error: 'contou-a-menos' },
      ].filter((e) => e.value >= 1),
    });
    return {
      mold: 'choice',
      key: `conta:${level}:${alvo.e}:${n}:${d}`,
      objective: 'ate-f1-contar-distratores',
      prompt: `${alvo.quantos} ${alvo.n} ${alvo.e} há na cena?`,
      visual: { kind: 'scene', items },
      hint: `Toque em cada ${alvo.e} e conte só ${alvo.quantos === 'Quantas' ? 'elas' : 'eles'}.`,
      explain: `São ${n} ${alvo.n}. Os outros ${d} bichinhos não contam.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Memória de Sequência

const TEMAS: string[][] = [
  ['🐶', '🐱', '🐰', '🐸', '🐵', '🐷', '🐮', '🦁', '🐔', '🐟'],
  ['🍎', '🍌', '🍇', '🍓', '🍐', '🍉', '🍍', '🥝', '🍒', '🍋'],
  ['🚗', '🚌', '🚲', '🚀', '🚂', '⛵', '🚁', '🛵', '🚜', '🚒'],
  ['⚽', '🎈', '🧸', '🎁', '📚', '🔑', '⏰', '🎸', '🪁', '🖍️'],
];

export const memoriaDeSequencia: LearnGameDef = {
  id: 'memoria-de-sequencia',
  name: 'Memória de Sequência',
  howTo: 'Olhe a fila de figuras. Quando ela sumir, monte igualzinho, na mesma ordem.',
  levels: 5,
  rounds: 7,
  scene: 'ceu',
  generate(level, rng) {
    const tema = pick(rng, TEMAS);
    if (level === 3) {
      // pergunta sobre a fila que sumiu
      const fila = sample(rng, tema, 5);
      const fora = tema.filter((x) => !fila.includes(x));
      if (rng() < 0.5) {
        const novo = pick(rng, fora);
        const wrong = sample(rng, fila, 2).map((e) => ({ emoji: e, error: 'f1-mundo-esqueceu' }));
        const options = shuffle(rng, [{ emoji: novo }, ...wrong]);
        return {
          mold: 'choice',
          key: `seq:fora:${fila.join('')}:${novo}`,
          objective: 'mem-f1-sequencia',
          prompt: 'Qual destas figuras NÃO estava na fila?',
          visual: { kind: 'pattern', items: fila },
          flashMs: 5000,
          hint: 'Diga baixinho o nome de cada figura enquanto olha.',
          explain: `A fila era: ${fila.join(' ')}.`,
          options,
          answer: options.findIndex((x) => x.emoji === novo),
        };
      }
      const i = int(rng, 0, 3);
      const certo = fila[i + 1];
      const wrong: Option[] = [];
      if (i > 0) wrong.push({ emoji: fila[i - 1], error: 'f1-mundo-esqueceu' });
      if (i + 2 < fila.length) wrong.push({ emoji: fila[i + 2], error: 'f1-mundo-esqueceu' });
      wrong.push(
        ...fila
          .filter((x, j) => j !== i && j !== i + 1)
          .map((e) => ({ emoji: e, error: 'f1-mundo-esqueceu' })),
      );
      const uniq = wrong.filter((w, k) => wrong.findIndex((x) => x.emoji === w.emoji) === k).slice(0, 2);
      const options = shuffle(rng, [{ emoji: certo }, ...uniq]);
      return {
        mold: 'choice',
        key: `seq:depois:${fila.join('')}:${i}`,
        objective: 'mem-f1-sequencia',
        prompt: `Na fila, o que vinha logo depois de ${fila[i]}?`,
        visual: { kind: 'pattern', items: fila },
        flashMs: 5000,
        hint: 'Diga baixinho o nome de cada figura, na ordem, enquanto olha.',
        explain: `A fila era: ${fila.join(' ')}.`,
        options,
        answer: options.findIndex((x) => x.emoji === certo),
      };
    }
    const n = level === 1 ? 3 : level === 2 ? 4 : level === 4 ? 5 : 6;
    const fila = sample(rng, tema, n);
    return {
      mold: 'order',
      key: `seq:${fila.join('')}`,
      objective: 'mem-f1-sequencia',
      prompt: 'Olhe bem a fila. Quando ela sumir, monte na mesma ordem!',
      visual: { kind: 'pattern', items: fila },
      flashMs: 2500 + n * 700,
      hint: 'Diga baixinho o nome de cada figura, na ordem, como uma musiquinha.',
      explain: `A fila era: ${fila.join(' ')}.`,
      pieces: fila.map((e) => ({ emoji: e })),
    };
  },
};
