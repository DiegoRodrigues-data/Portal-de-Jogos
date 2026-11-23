// Jogos de escrita e leitura de palavras e frases do grupo f1-ling: Fábrica de Palavras,
// Letra que Falta, Leia e Ligue, Frase Bagunçada, Ditado de Figuras e Estante em Ordem.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import {
  ALL_WORDS,
  CCV,
  CONSONANTS,
  CV2,
  CV3,
  fig,
  FIG,
  letters,
  NEAR_LETTER,
  plain,
  SOUND_PAIR,
  VOWELS,
} from './data';

const school = (text: string): Visual => ({ kind: 'big', text, font: 'school' });
const bigEmoji = (text: string): Visual => ({ kind: 'big', text });

// ================================================================== Fábrica de Palavras

type Pair = { base: string; target: string; pos: number };

/** Pares de palavras (com figura) que mudam em uma letra só, na mesma posição. */
export const MINIMAL_PAIRS: Pair[] = (() => {
  const out: Pair[] = [];
  for (const a of ALL_WORDS) {
    const la = letters(a);
    for (const b of ALL_WORDS) {
      const lb = letters(b);
      if (a === b || la.length !== lb.length) continue;
      const diff = la.map((ch, i) => (ch === lb[i] ? -1 : i)).filter((i) => i >= 0);
      if (diff.length === 1) out.push({ base: a, target: b, pos: diff[0] });
    }
  }
  return out;
})();
const neighbors = (w: string) => MINIMAL_PAIRS.filter((p) => p.base === w).map((p) => p.target);
const ORD = ['primeira', 'segunda', 'terceira', 'quarta', 'quinta', 'sexta'];

/** Palavra inventada (que não existe) trocando a mesma letra, para completar as opções. */
function pseudo(rng: () => number, p: Pair): string {
  const l = letters(p.target);
  const pool = VOWELS.includes(l[p.pos]) ? VOWELS : CONSONANTS;
  for (const ch of shuffle(rng, [...pool])) {
    const w = [...l.slice(0, p.pos), ch, ...l.slice(p.pos + 1)].join('');
    if (w !== p.target && w !== p.base && !FIG[w]) return w;
  }
  return p.target + 'S';
}

export const fabricaDePalavras: LearnGameDef = {
  id: 'fabrica-de-palavras',
  name: 'Fábrica de Palavras',
  howTo: 'Troque uma letra da palavra para ela virar a figura.',
  levels: 4,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    const pool =
      level === 1
        ? MINIMAL_PAIRS.filter((p) => p.pos === 0)
        : level === 2
          ? MINIMAL_PAIRS.filter((p) => p.pos > 0)
          : level === 3
            ? MINIMAL_PAIRS.filter(
                (p) => letters(p.base).filter((c) => c === letters(p.base)[p.pos]).length === 1,
              )
            : MINIMAL_PAIRS;
    const p = pick(rng, pool);
    const oldL = letters(p.base)[p.pos];
    const newL = letters(p.target)[p.pos];
    const err = 'f1-ling-letra-que-muda';
    const explain = `${p.base} ➜ ${p.target}: trocando ${oldL} por ${newL}, nasce outra palavra.`;
    const others = shuffle(
      rng,
      neighbors(p.base).filter((t) => t !== p.target),
    );
    const key = `fab:${level}:${p.base}>${p.target}`;
    const objective = 'lin-f1-trocar-letra';
    const pairVisual: Visual = { kind: 'row', items: [school(p.base), bigEmoji(fig(p.target))], sep: ['➜'] };
    if (level <= 2) {
      const wrong: Option[] = [{ text: p.base, error: err }, ...others.map((t) => ({ text: t, error: err }))];
      if (wrong.length < 2) wrong.push({ text: pseudo(rng, p), error: err });
      return {
        mold: 'choice',
        key,
        objective,
        prompt:
          level === 1
            ? 'Troque a primeira letra. Que palavra é a figura?'
            : 'Troque uma letra só. Que palavra é a figura?',
        visual: pairVisual,
        hint:
          level === 1
            ? 'Diga o nome da figura devagar. Com que som ele começa?'
            : `Compare letra por letra: só a ${ORD[p.pos]} letra muda.`,
        explain,
        ...choices(rng, { text: p.target }, wrong, 3),
      };
    }
    if (level === 3) {
      const wrong: Option[] = [
        { emoji: fig(p.base), error: err },
        ...others.map((t) => ({ emoji: fig(t), error: err })),
      ];
      // poucos vizinhos: completa com outra figura de palavra do mesmo tamanho
      const size = letters(p.target).length;
      wrong.push(
        ...shuffle(
          rng,
          ALL_WORDS.filter((x) => x !== p.target && x !== p.base && letters(x).length === size),
        ).map((x) => ({ emoji: fig(x) })),
      );
      return {
        mold: 'choice',
        key,
        objective,
        prompt: `Em ${p.base}, troque ${oldL} por ${newL}. Que figura nasce?`,
        visual: school(p.base),
        hint: `Leia ${p.base} de novo, mas falando o som do ${newL} no lugar do ${oldL}.`,
        explain,
        ...choices(rng, { emoji: fig(p.target) }, wrong, 3),
      };
    }
    // nível 4: monta a palavra nova com as letras (a letra antiga fica no banco como armadilha)
    const target = letters(p.target);
    const extra = [oldL, ...(NEAR_LETTER[newL] ?? []), SOUND_PAIR[newL]].filter(
      (c): c is string => !!c && c !== newL,
    );
    return {
      mold: 'build',
      key,
      objective,
      prompt: 'Troque uma letra e monte a palavra da figura.',
      visual: pairVisual,
      hint: `Comece copiando ${p.base} e descubra qual letra precisa trocar.`,
      explain,
      target,
      bank: [...target, ...[...new Set(extra)].slice(0, 2)],
    };
  },
};

// ================================================================== Letra que Falta

/** "CA[RR]O" → palavra CARRO, falta RR. */
function parseSpec(spec: string) {
  const m = /^(.*)\[(.+)\](.*)$/u.exec(spec)!;
  const [, before, missing, after] = m;
  return { word: before + missing + after, before, missing, after, masked: `${before}_${after}` };
}

const DIGRAPHS = [
  'FO[LH]A',
  'ABE[LH]A',
  'COE[LH]O',
  'O[LH]O',
  'ORE[LH]A',
  'MI[LH]O',
  'PA[LH]AÇO',
  'VE[LH]O',
  'AGU[LH]A',
  'I[LH]A',
  'CO[LH]ER',
  'BO[LH]A',
  'ESPE[LH]O',
  'OVE[LH]A',
  'NI[NH]O',
  'GALI[NH]A',
  'ARA[NH]A',
  'U[NH]A',
  'MI[NH]OCA',
  'BA[NH]O',
  'MONTA[NH]A',
  'PI[NH]EIRO',
  'CAMI[NH]ÃO',
  'GOLFI[NH]O',
  'JOANI[NH]A',
  '[CH]AVE',
  '[CH]UVA',
  '[CH]APÉU',
  '[CH]INELO',
  'MO[CH]ILA',
  '[CH]OCOLATE',
  'BOLA[CH]A',
  'LAN[CH]E',
  'CA[CH]ORRO',
  '[CH]Á',
  'PEI[X]E',
  'CAI[X]A',
  'LI[X]O',
  '[X]ÍCARA',
  'ABACA[X]I',
  '[X]AMPU',
];
const R_WORDS = [
  'CA[RR]O',
  'CACHO[RR]O',
  'TE[RR]A',
  'A[RR]OZ',
  'TO[RR]E',
  'SO[RR]ISO',
  'BA[R]ATA',
  'TOU[R]O',
  'CENOU[R]A',
  'CADEI[R]A',
  'CO[R]AÇÃO',
  'TESOU[R]A',
  'PE[R]A',
  'A[R]ARA',
  'CO[R]UJA',
  'GI[R]AFA',
  'PI[R]ULITO',
  '[R]ATO',
  '[R]ODA',
  '[R]OSA',
  '[R]UA',
];
const S_WORDS = [
  'CA[S]A',
  'RO[S]A',
  'VA[S]O',
  'BLU[S]A',
  'CAMI[S]A',
  'MÚ[S]ICA',
  'PRE[S]ENTE',
  'TE[S]OURA',
  'CA[S]ACO',
  'SORRI[S]O',
  'PÁ[SS]ARO',
  'O[SS]O',
  'MA[SS]A',
  'PÊ[SS]EGO',
  'VA[SS]OURA',
  'GIRA[SS]OL',
  'BÚ[SS]OLA',
  'MA[Ç]Ã',
  'PALHA[Ç]O',
  'BRA[Ç]O',
  'LA[Ç]O',
  'ON[Ç]A',
  'TA[Ç]A',
  'CAL[Ç]A',
  'CORA[Ç]ÃO',
  '[S]APO',
  '[S]INO',
  '[S]UCO',
  '[S]OPA',
  '[S]OFÁ',
];
const M_WORDS = [
  'PO[M]BA',
  'BO[M]BEIRO',
  'LÂ[M]PADA',
  'TA[M]BOR',
  'CO[M]PUTADOR',
  'TRO[M]PETE',
  'BA[M]BU',
  'XA[M]PU',
];
const N_WORDS = [
  'A[N]JO',
  'MA[N]GA',
  'PA[N]DA',
  'ELEFA[N]TE',
  'PI[N]GUIM',
  'CA[N]GURU',
  'TE[N]DA',
  'PO[N]TE',
  'LARA[N]JA',
  'PA[N]QUECA',
  'DE[N]TE',
  'PE[N]TE',
  'VE[N]TO',
  'LA[N]CHE',
  'MO[N]TANHA',
];

/** Escolhe uma letra de uma palavra simples para tirar (vogal no nível 1, consoante no 2). */
function simpleSpec(rng: () => number, vowel: boolean): string {
  for (let t = 0; t < 40; t++) {
    const w = pick(rng, [...CV2, ...CV3]);
    const l = letters(w);
    const idx = l
      .map((c, i) => i)
      .filter((i) => (vowel ? VOWELS.includes(l[i]) : CONSONANTS.includes(l[i])) && l[i + 1] !== 'H');
    if (!idx.length) continue;
    const i = pick(rng, idx);
    return `${l.slice(0, i).join('')}[${l[i]}]${l.slice(i + 1).join('')}`;
  }
  return 'G[A]TO';
}

export const letraQueFalta: LearnGameDef = {
  id: 'letra-que-falta',
  name: 'Letra que Falta',
  howTo: 'Olhe a figura e toque na letra que completa a palavra.',
  levels: 5,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    let spec: string;
    if (level === 1) spec = simpleSpec(rng, true);
    else if (level === 2) spec = simpleSpec(rng, false);
    else if (level === 3) spec = pick(rng, DIGRAPHS);
    else if (level === 4) spec = pick(rng, rng() < 0.5 ? R_WORDS : S_WORDS);
    else spec = pick(rng, rng() < 0.5 ? M_WORDS : N_WORDS);
    const s = parseSpec(spec);
    const m = s.missing;
    const next = letters(s.after)[0] ?? '';
    const prev = [...s.before].pop() ?? '';
    let wrong: Option[] = [];
    let objective = 'lin-f1-completar-letra';
    let hint = 'Fale a palavra bem devagar, esticando cada som.';
    let explain = `${s.word}: a letra que falta é ${m}.`;
    if (level === 1) {
      wrong = shuffle(
        rng,
        [...VOWELS].filter((v) => v !== m),
      ).map((v) => ({ text: v, error: 'f1-ling-vogal-trocada' }));
    } else if (level === 2) {
      const pair = SOUND_PAIR[m];
      const cgOk = !'CG'.includes(m) || 'AOU'.includes(next);
      const near = (NEAR_LETTER[m] ?? []).filter((c) => !(m === 'C' && c === 'G' && !cgOk));
      if (pair) wrong.push({ text: pair, error: 'f1-ling-som-parecido' });
      if ((m === 'C' || m === 'G') && cgOk)
        wrong.push({ text: m === 'C' ? 'G' : 'C', error: 'f1-ling-som-parecido' });
      wrong.push(...shuffle(rng, near).map((c) => ({ text: c })));
      wrong.push(
        ...shuffle(
          rng,
          [...CONSONANTS].filter((c) => c !== m),
        ).map((c) => ({ text: c })),
      );
      hint = 'Fale devagar a parte que falta. Ponha a mão na garganta: ela treme?';
    } else if (level === 3) {
      objective = 'lin-f1-digrafos';
      hint = 'CH, LH e NH são duas letras com um som só. Qual combina com a palavra?';
      if (m === 'LH')
        wrong = shuffle(rng, ['NH', 'CH', 'L', 'LI']).map((t) => ({ text: t, error: 'f1-ling-digrafo' }));
      else if (m === 'NH')
        wrong = shuffle(rng, ['LH', 'CH', 'N', 'NI']).map((t) => ({ text: t, error: 'f1-ling-digrafo' }));
      else if (m === 'CH')
        wrong = [
          { text: 'X', error: 'f1-ling-ch-x' },
          ...shuffle(rng, ['LH', 'NH']).map((t) => ({ text: t, error: 'f1-ling-digrafo' })),
        ];
      else {
        wrong = [{ text: 'CH', error: 'f1-ling-ch-x' }, { text: 'S' }];
        hint = 'O som é de CH, mas nem sempre se escreve com CH. Lembra como se escreve?';
      }
      explain =
        m === 'X'
          ? `${s.word} se escreve com X, mas tem o mesmo som de CH.`
          : m === 'CH'
            ? `${s.word} se escreve com CH (o som é igual ao do X, mas a escrita é com CH).`
            : `${s.word} se escreve com ${m}: duas letras para um som só.`;
    } else if (level === 4) {
      objective = 'lin-f1-r-s';
      if (m === 'R' || m === 'RR') {
        wrong = [{ text: m === 'R' ? 'RR' : 'R', error: 'f1-ling-r-rr' }];
        hint = 'O som do R aqui é forte, como em RATO, ou fraco, como em PERA?';
        explain =
          m === 'RR'
            ? `${s.word}: entre vogais, o som forte do R se escreve com RR.`
            : !prev
              ? `${s.word}: no começo da palavra, um R só já tem som forte.`
              : `${s.word}: entre vogais, um R só tem som fraco.`;
      } else {
        wrong = ['S', 'SS', 'Ç'].filter((t) => t !== m).map((t) => ({ text: t, error: 'f1-ling-s-ss' }));
        hint = 'O som aqui é de S ou de Z? Entre vogais, um S sozinho tem som de Z.';
        explain =
          m === 'SS'
            ? `${s.word}: entre vogais, o som de S se escreve com SS (ou Ç).`
            : m === 'Ç'
              ? `${s.word}: Ç tem som de S e vem antes de A, O e U.`
              : !prev
                ? `${s.word}: no começo da palavra, um S só tem som de S.`
                : `${s.word}: entre vogais, um S só tem som de Z.`;
      }
    } else {
      objective = 'lin-f1-m-antes-pb';
      wrong = [{ text: m === 'M' ? 'N' : 'M', error: 'f1-ling-m-antes-pb' }];
      hint = `Olhe a letra que vem depois do espaço: é ${next}.`;
      explain = m === 'M' ? `${s.word}: antes de P e B, sempre M.` : `${s.word}: antes de ${next}, usamos N.`;
    }
    return {
      mold: 'choice',
      key: `falta:${spec}`,
      objective,
      prompt: 'Que letra falta no nome da figura?',
      visual: { kind: 'row', items: [bigEmoji(fig(s.word)), school(s.masked)] },
      hint,
      explain,
      ...choices(rng, { text: m }, wrong, level >= 4 ? 3 : level === 3 ? 4 : 3),
    };
  },
};

// ================================================================== Leia e Ligue

const PREFIX_GROUPS: string[][] = (() => {
  const g: Record<string, string[]> = {};
  for (const w of ALL_WORDS) {
    const k = letters(w).slice(0, 2).join('');
    (g[k] ??= []).push(w);
  }
  return Object.values(g).filter((l) => l.length >= 4);
})();

type Noun = { s: string; p: string; f?: boolean; e: string };
const NOUNS: Noun[] = [
  { s: 'GATO', p: 'GATOS', e: '🐱' },
  { s: 'PATO', p: 'PATOS', e: '🦆' },
  { s: 'BOLA', p: 'BOLAS', f: true, e: '⚽' },
  { s: 'VACA', p: 'VACAS', f: true, e: '🐄' },
  { s: 'PEIXE', p: 'PEIXES', e: '🐟' },
  { s: 'FLOR', p: 'FLORES', f: true, e: '🌸' },
  { s: 'BALÃO', p: 'BALÕES', e: '🎈' },
  { s: 'MAÇÃ', p: 'MAÇÃS', f: true, e: '🍎' },
  { s: 'PERA', p: 'PERAS', f: true, e: '🍐' },
  { s: 'SAPO', p: 'SAPOS', e: '🐸' },
  { s: 'ESTRELA', p: 'ESTRELAS', f: true, e: '⭐' },
  { s: 'CARRO', p: 'CARROS', e: '🚗' },
  { s: 'PÃO', p: 'PÃES', e: '🍞' },
  { s: 'OVO', p: 'OVOS', e: '🥚' },
  { s: 'BOLO', p: 'BOLOS', e: '🎂' },
  { s: 'ABELHA', p: 'ABELHAS', f: true, e: '🐝' },
  { s: 'COELHO', p: 'COELHOS', e: '🐰' },
  { s: 'CASA', p: 'CASAS', f: true, e: '🏠' },
  { s: 'PIPA', p: 'PIPAS', f: true, e: '🪁' },
  { s: 'BONECA', p: 'BONECAS', f: true, e: '🪆' },
];
const NUM_WORD = (n: number, f?: boolean) =>
  n === 1 ? (f ? 'UMA' : 'UM') : n === 2 ? (f ? 'DUAS' : 'DOIS') : 'TRÊS';

const SUBJECTS = [
  { t: 'O GATO', e: '🐱' },
  { t: 'O CACHORRO', e: '🐶' },
  { t: 'A MENINA', e: '👧' },
  { t: 'O MENINO', e: '👦' },
  { t: 'O MACACO', e: '🐒' },
  { t: 'O COELHO', e: '🐰' },
  { t: 'A VOVÓ', e: '👵' },
  { t: 'O URSO', e: '🐻' },
  { t: 'O VOVÔ', e: '👴' },
  { t: 'A GIRAFA', e: '🦒' },
];
const PREDICATES = [
  { t: 'COME PEIXE', e: '🐟' },
  { t: 'BEBE LEITE', e: '🥛' },
  { t: 'COME BANANA', e: '🍌' },
  { t: 'CHUTA A BOLA', e: '⚽' },
  { t: 'COME CENOURA', e: '🥕' },
  { t: 'LÊ UM LIVRO', e: '📖' },
  { t: 'COME BOLO', e: '🎂' },
  { t: 'TOCA TAMBOR', e: '🥁' },
  { t: 'DORME NA CAMA', e: '🛏️' },
  { t: 'ANDA DE BICICLETA', e: '🚲' },
  { t: 'TOCA VIOLÃO', e: '🎸' },
  { t: 'TOMA SORVETE', e: '🍦' },
  { t: 'SOLTA PIPA', e: '🪁' },
];

export const leiaELigue: LearnGameDef = {
  id: 'leia-e-ligue',
  name: 'Leia e Ligue',
  howTo: 'Toque numa palavra e depois na figura que combina com ela.',
  levels: 5,
  rounds: 6,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const words = level === 1 ? sample(rng, CV2, 3) : sample(rng, pick(rng, PREFIX_GROUPS), 4);
      return {
        mold: 'match',
        key: `ligue:${level}:${[...words].sort().join('-')}`,
        objective: 'lin-f1-ler-palavras',
        prompt: 'Leia a palavra e ligue à figura.',
        hint:
          level === 1
            ? 'Leia devagar, juntando as sílabas.'
            : 'As palavras começam igual: leia até o fim antes de ligar.',
        pairs: words.map((w) => [{ text: w }, { emoji: fig(w) }]),
      };
    }
    if (level === 3) {
      const [n1, n2] = sample(rng, NOUNS, 2);
      const [a, b] = sample(rng, [1, 2, 3], 2);
      const combos: [number, Noun][] = [
        [a, n1],
        [b, n1],
        [pick(rng, [a, b]), n2],
      ];
      return {
        mold: 'match',
        key: `ligue:3:${combos
          .map(([n, x]) => n + x.s)
          .sort()
          .join('-')}`,
        objective: 'lin-f1-ler-frases',
        prompt: 'Leia e ligue à figura certa.',
        hint: 'Leia as duas palavras: quantos são e o que é.',
        pairs: combos.map(([n, x]) => [
          { text: `${NUM_WORD(n, x.f)} ${n === 1 ? x.s : x.p}` },
          { emoji: x.e.repeat(n) },
        ]),
      };
    }
    const subs = sample(rng, SUBJECTS, 2);
    const preds = sample(rng, PREDICATES, 2);
    let combos = subs.flatMap((s) => preds.map((p) => [s, p] as const));
    if (level === 4) combos = sample(rng, combos, 3);
    return {
      mold: 'match',
      key: `ligue:${level}:${combos
        .map(([s, p]) => `${SUBJECTS.indexOf(s)}.${PREDICATES.indexOf(p)}`)
        .sort()
        .join('-')}`,
      objective: 'lin-f1-ler-frases',
      prompt: 'Leia cada frase e ligue à figura.',
      hint: 'Leia quem faz e o que faz: as duas partes contam.',
      pairs: combos.map(([s, p]) => [{ text: `${s.t} ${p.t}.` }, { emoji: s.e + p.e }]),
    };
  },
};

// ================================================================== Frase Bagunçada

type Sentence = { t: string; e: string };
const STATEMENTS: Sentence[] = [
  { t: 'O gato dorme.', e: '🐱💤' },
  { t: 'O sapo pula.', e: '🐸' },
  { t: 'O bebê chora.', e: '👶' },
  { t: 'A bola rola.', e: '⚽' },
  { t: 'O sol brilha.', e: '☀️' },
  { t: 'A chuva cai.', e: '🌧️' },
  { t: 'O cão late.', e: '🐕' },
  { t: 'O galo canta.', e: '🐓' },
  { t: 'A pipa voa.', e: '🪁' },
  { t: 'O trem apita.', e: '🚂' },
  { t: 'Davi come pão.', e: '👦🍞' },
  { t: 'Lia toma suco.', e: '👧🧃' },
  { t: 'A vaca muge.', e: '🐄' },
  { t: 'O leão ruge.', e: '🦁' },
  { t: 'O peixe nada.', e: '🐟' },
  { t: 'O gato bebe leite.', e: '🐱🥛' },
  { t: 'O macaco come banana.', e: '🐒🍌' },
  { t: 'A abelha faz mel.', e: '🐝🍯' },
  { t: 'O coelho come cenoura.', e: '🐰🥕' },
  { t: 'A vovó faz bolo.', e: '👵🎂' },
  { t: 'A girafa come folhas.', e: '🦒🍃' },
  { t: 'A galinha bota ovos.', e: '🐔🥚' },
  { t: 'Papai lava o carro.', e: '👨🚗' },
  { t: 'Mamãe toca violão.', e: '👩🎸' },
  { t: 'O sapo come mosca.', e: '🐸🪰' },
  { t: 'O menino chuta a bola.', e: '👦⚽' },
  { t: 'O cachorro roeu o osso.', e: '🐶🦴' },
  { t: 'O pássaro fez um ninho.', e: '🐦🪺' },
  { t: 'A aranha faz a teia.', e: '🕷️🕸️' },
  { t: 'O bombeiro apaga o fogo.', e: '🧑‍🚒🔥' },
  { t: 'O vovô planta uma árvore.', e: '👴🌳' },
  { t: 'A menina lê um livro.', e: '👧📖' },
  { t: 'O Guará come frutas.', e: '🐺🍇' },
];
const QUESTIONS: Sentence[] = [
  { t: 'Quem comeu o bolo?', e: '🎂' },
  { t: 'Quem quer pipoca?', e: '🍿' },
  { t: 'Qual é o seu nome?', e: '📛' },
  { t: 'Quem bateu na porta?', e: '🚪' },
  { t: 'Quem quer brincar?', e: '🧸' },
  { t: 'Qual é a sua cor favorita?', e: '🎨' },
  { t: 'Quem viu o Guará?', e: '🐺' },
  { t: 'Quem fez esse desenho?', e: '🖍️' },
];
const EXCLAMATIONS: Sentence[] = [
  { t: 'Que bolo gostoso!', e: '🎂😋' },
  { t: 'Que chuva forte!', e: '🌧️' },
  { t: 'Olha o arco-íris!', e: '🌈' },
  { t: 'Que medo do trovão!', e: '⛈️' },
  { t: 'Que sorvete gelado!', e: '🍦' },
  { t: 'Parabéns pra você!', e: '🎉' },
  { t: 'Cuidado com o degrau!', e: '🪜' },
];
const words = (s: Sentence) => s.t.slice(0, -1).split(' ');
const up = (s: string) => s.toLocaleUpperCase('pt-BR');

export const fraseBaguncada: LearnGameDef = {
  id: 'frase-baguncada',
  name: 'Frase Bagunçada',
  howTo: 'Toque nas palavras na ordem certa para montar a frase.',
  levels: 4,
  rounds: 6,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const pool = STATEMENTS.filter((s) => (level === 1 ? words(s).length === 3 : words(s).length >= 4));
      const s = pick(rng, pool);
      const w = words(s).map(up);
      w[w.length - 1] += '.';
      return {
        mold: 'build',
        key: `frase:${level}:${STATEMENTS.indexOf(s)}`,
        objective: 'lin-f1-ordem-frase',
        prompt: 'Arrume as palavras e monte a frase.',
        visual: bigEmoji(s.e),
        hint: 'Comece por quem aparece na figura. A palavra com ponto vai no fim.',
        explain: up(s.t),
        target: w,
        bank: [...w],
      };
    }
    const kind = level === 3 ? 's' : pick(rng, ['s', 'q', 'e'] as const);
    const pool =
      kind === 's'
        ? STATEMENTS.filter((s) => level === 4 || words(s).length <= 4)
        : kind === 'q'
          ? QUESTIONS
          : EXCLAMATIONS;
    const s = pick(rng, pool);
    const w = words(s);
    const mark = s.t.slice(-1);
    const target = [...w, mark];
    const lower = w[0].toLowerCase();
    const wrongMarks = level === 3 ? [] : kind === 'q' ? ['.', '!'] : ['?'];
    return {
      mold: 'build',
      key: `frase:${level}:${kind}${pool.indexOf(s)}`,
      objective: 'lin-f1-maiuscula-ponto',
      prompt:
        level === 3
          ? 'Monte a frase. Ela começa com letra maiúscula!'
          : 'Monte a frase e escolha o sinal do final.',
      visual: bigEmoji(s.e),
      hint:
        kind === 'q'
          ? 'É uma pergunta: começa com letra maiúscula e termina com "?".'
          : kind === 'e'
            ? 'A frase mostra surpresa ou emoção: termina com "!".'
            : 'A frase começa com letra maiúscula e termina com ponto final.',
      explain: s.t,
      target,
      bank: [...target, ...(lower !== w[0] ? [lower] : []), ...wrongMarks],
    };
  },
};

// ================================================================== Ditado de Figuras

/** Letras que confundem quem escreve esta palavra (som parecido, vogal parecida). */
function distractorLetters(rng: () => number, w: string, n: number): string[] {
  const l = letters(w);
  const cands = new Set<string>();
  for (const c of l) {
    if (SOUND_PAIR[c]) cands.add(SOUND_PAIR[c]);
    for (const x of NEAR_LETTER[c] ?? []) cands.add(x);
    if (c === 'E') cands.add('I');
    if (c === 'O') cands.add('U');
  }
  const pool = shuffle(
    rng,
    [...cands].filter((c) => !l.includes(c)),
  );
  const fill = shuffle(
    rng,
    [...CONSONANTS].filter((c) => !l.includes(c) && !pool.includes(c)),
  );
  return [...pool, ...fill].slice(0, n);
}

export const ditadoDeFiguras: LearnGameDef = {
  id: 'ditado-de-figuras',
  name: 'Ditado de Figuras',
  howTo: 'Escreva o nome da figura com as letras.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    const pool =
      level === 1 ? CV2 : level === 2 ? CV3 : level === 3 ? CCV : level === 4 ? [...CV2, ...CV3] : CCV;
    const w = pick(rng, pool);
    const l = letters(w);
    const objective = level === 3 || level === 5 ? 'lin-f1-silabas-complexas' : 'lin-f1-escrever-palavras';
    const explain = `${w}: ${l.join(' - ')} (${l.length} letras).`;
    if (level <= 3) {
      return {
        mold: 'build',
        key: `ditado:${level}:${w}`,
        objective,
        prompt: 'Escreva o nome da figura.',
        visual: bigEmoji(fig(w)),
        hint: 'Fale o nome bem devagar e escreva cada som que ouvir.',
        explain,
        target: l,
        bank: [...l, ...distractorLetters(rng, w, level === 1 ? 2 : 3)],
      };
    }
    return {
      mold: 'type',
      key: `ditado:${level}:${w}`,
      objective,
      prompt: 'Digite o nome da figura.',
      visual: bigEmoji(fig(w)),
      hint: `A palavra tem ${l.length} letras. Fale devagar cada pedaço.`,
      explain,
      answer: w,
      keyboard: 'letters',
    };
  },
};

// ================================================================== Estante em Ordem

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BOOKS = ['📕', '📗', '📘', '📙', '📓'];
const cmp = (a: string, b: string) => (plain(a) < plain(b) ? -1 : plain(a) > plain(b) ? 1 : 0);
/** Palavras que podem ir juntas na estante (nenhuma é começo da outra, nem iguais sem acento). */
const fits = (list: string[], w: string) =>
  list.every((x) => !plain(x).startsWith(plain(w)) && !plain(w).startsWith(plain(x)));
const byFirst = (k: number) => {
  const g: Record<string, string[]> = {};
  for (const w of ALL_WORDS) (g[plain(w).slice(0, k)] ??= []).push(w);
  return g;
};
const FIRST1 = byFirst(1);
const FIRST2 = byFirst(2);

function addDistinctInitials(rng: () => number, list: string[], n: number) {
  const used = new Set(list.map((w) => plain(w)[0]));
  for (const w of shuffle(rng, ALL_WORDS)) {
    if (list.length >= n) break;
    if (!used.has(plain(w)[0]) && fits(list, w)) {
      list.push(w);
      used.add(plain(w)[0]);
    }
  }
}

export const estanteEmOrdem: LearnGameDef = {
  id: 'estante-em-ordem',
  name: 'Estante em Ordem',
  howTo: 'Ponha os livros na estante em ordem alfabética.',
  levels: 5,
  rounds: 7,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      let ls: string[];
      if (level === 1) {
        const s = int(rng, 0, ABC.length - 3);
        ls = [...ABC.slice(s, s + 3)];
      } else {
        ls = sample(rng, [...ABC], 4).sort();
      }
      const books = shuffle(rng, BOOKS);
      return {
        mold: 'order',
        key: `estante:${level}:${ls.join('')}`,
        objective: 'lin-f1-ordem-alfabetica',
        prompt: 'Ponha as letras na ordem do alfabeto.',
        hint: 'Cante o alfabeto devagar: qual destas letras aparece primeiro?',
        explain: ls.join(' → '),
        pieces: ls.map((t, i) => ({ text: t, emoji: books[i] })),
      };
    }
    let list: string[] = [];
    if (level === 3) {
      addDistinctInitials(rng, list, 3);
    } else if (level === 4) {
      const groups = Object.values(FIRST1).filter((g) => new Set(g.map((w) => plain(w)[1])).size >= 2);
      const g = pick(rng, groups);
      const a = pick(rng, g);
      const b = pick(
        rng,
        g.filter((w) => plain(w)[1] !== plain(a)[1]),
      );
      list = [a, b];
      addDistinctInitials(rng, list, 4);
    } else {
      const groups = Object.values(FIRST2).filter((g) => g.length >= 2);
      for (let t = 0; t < 30 && list.length < 2; t++) {
        const g = pick(rng, groups);
        const a = pick(rng, g);
        const b = g.find((w) => w !== a && plain(w)[2] !== plain(a)[2] && fits([a], w));
        if (b) list = [a, b];
      }
      if (list.length < 2) list = ['CAMA', 'CASA'];
      const c = shuffle(rng, FIRST1[plain(list[0])[0]]).find(
        (w) => plain(w)[1] !== plain(list[0])[1] && fits(list, w),
      );
      if (c) list.push(c);
      addDistinctInitials(rng, list, 5);
    }
    const sorted = [...list].sort(cmp);
    return {
      mold: 'order',
      key: `estante:${level}:${[...sorted].join('-')}`,
      objective: 'lin-f1-ordem-alfabetica',
      prompt: 'Arrume os livros em ordem alfabética.',
      hint:
        level === 3
          ? 'Olhe a primeira letra de cada palavra.'
          : 'Olhe a primeira letra. Se for igual, olhe a segunda (e depois a terceira).',
      explain: sorted.join(' → '),
      pieces: sorted.map((w) => ({ text: w, emoji: fig(w) })),
    };
  },
};
