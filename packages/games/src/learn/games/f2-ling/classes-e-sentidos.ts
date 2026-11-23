// Classe das Palavras (separar substantivos, adjetivos e verbos) e Sinônimos e Antônimos
// (formar os pares; no último nível, escolher dentro de uma pergunta).
import { choices, pick, sample, shuffle } from '../../gen';
import type { LearnGameDef, Option } from '../../types';

// ------------------------------------------------------------------ classes

const SUBST = [
  'caderno',
  'bola',
  'gato',
  'mesa',
  'escola',
  'árvore',
  'livro',
  'janela',
  'cidade',
  'amigo',
  'pássaro',
  'mar',
  'flor',
  'sapato',
  'professora',
  'praia',
  'chuva',
  'lua',
  'cadeira',
  'bolo',
];
const SUBST_ABSTRATO = ['alegria', 'medo', 'amizade', 'saudade', 'coragem', 'beleza', 'corrida', 'viagem'];
const ADJ = [
  'bonito',
  'alto',
  'feliz',
  'triste',
  'grande',
  'pequeno',
  'rápido',
  'lento',
  'gelado',
  'quente',
  'colorido',
  'macio',
  'barulhento',
  'cheiroso',
  'corajoso',
  'gentil',
  'limpo',
  'sujo',
  'engraçado',
  'curioso',
  'educado',
];
const VERB = [
  'correr',
  'pular',
  'comer',
  'cantar',
  'dormir',
  'brincar',
  'ler',
  'escrever',
  'nadar',
  'desenhar',
  'beber',
  'falar',
  'abrir',
  'sorrir',
];
const VERB_CONJ = [
  'correu',
  'pulou',
  'cantava',
  'dorme',
  'brincamos',
  'escreveu',
  'nadam',
  'leu',
  'abriu',
  'voou',
  'chegou',
];

const BIN_S: Option = { emoji: '🏷️', text: 'Substantivo (nome)' };
const BIN_A: Option = { emoji: '🎨', text: 'Adjetivo (como é)' };
const BIN_V: Option = { emoji: '🏃', text: 'Verbo (ação)' };

const thing = (text: string, bin: number) => ({ text, bin, error: 'f2-ling-classe-trocada' });

export const classeDasPalavras: LearnGameDef = {
  id: 'classe-das-palavras',
  name: 'Classe das Palavras',
  howTo: 'Toque numa palavra e depois na caixa certa: nome, como é ou ação.',
  levels: 4,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 2) {
      const adj = level === 2;
      const a = sample(rng, SUBST, 3);
      const b = sample(rng, adj ? ADJ : VERB, 3);
      const things = shuffle(rng, [...a.map((t) => thing(t, 0)), ...b.map((t) => thing(t, 1))]);
      return {
        mold: 'sort',
        key: `classe:${level}:${[...a, ...b].sort().join('.')}`.slice(0, 80),
        objective: adj ? 'lin-f2-adjetivo' : 'lin-f2-substantivo-verbo',
        prompt: adj ? 'Separe: nome ou como é?' : 'Separe: nome ou ação?',
        hint: adj
          ? 'Substantivo dá nome (cabe "o" ou "a" antes). Adjetivo diz como algo é.'
          : 'Substantivo dá nome (cabe "o" ou "a" antes). Verbo é ação (cabe "eu vou..." antes).',
        explain: `Substantivos: ${a.join(', ')}. ${adj ? 'Adjetivos' : 'Verbos'}: ${b.join(', ')}.`,
        bins: [BIN_S, adj ? BIN_A : BIN_V],
        things,
      };
    }
    const n = level === 3 ? 2 : 3;
    const s =
      level === 3 ? sample(rng, SUBST, n) : [...sample(rng, SUBST, 1), ...sample(rng, SUBST_ABSTRATO, 2)];
    const a = sample(rng, ADJ, n);
    const v = level === 3 ? sample(rng, VERB, n) : [...sample(rng, VERB, 1), ...sample(rng, VERB_CONJ, 2)];
    const things = shuffle(rng, [
      ...s.map((t) => thing(t, 0)),
      ...a.map((t) => thing(t, 1)),
      ...v.map((t) => thing(t, 2)),
    ]);
    return {
      mold: 'sort',
      key: `classe:${level}:${[...s, ...a, ...v].sort().join('.')}`.slice(0, 80),
      objective: 'lin-f2-substantivo-verbo',
      prompt: 'Separe: nome, como é ou ação?',
      hint:
        level === 3
          ? 'Teste: cabe "o" ou "a" antes? Substantivo. Diz como é? Adjetivo. É ação? Verbo.'
          : 'Sentimentos também são nomes (a alegria). Verbos mudam: correu, dorme, brincamos.',
      explain: `Substantivos: ${s.join(', ')}. Adjetivos: ${a.join(', ')}. Verbos: ${v.join(', ')}.`,
      bins: [BIN_S, BIN_A, BIN_V],
      things,
    };
  },
};

// ------------------------------------------------------------------ sinônimos e antônimos

const ANTONIMOS: [string, string][] = [
  ['grande', 'pequeno'],
  ['alto', 'baixo'],
  ['quente', 'frio'],
  ['cheio', 'vazio'],
  ['claro', 'escuro'],
  ['rápido', 'lento'],
  ['alegre', 'triste'],
  ['novo', 'velho'],
  ['limpo', 'sujo'],
  ['forte', 'fraco'],
  ['aberto', 'fechado'],
  ['dia', 'noite'],
  ['molhado', 'seco'],
  ['longe', 'perto'],
  ['subir', 'descer'],
  ['entrar', 'sair'],
  ['ganhar', 'perder'],
  ['rir', 'chorar'],
  ['começo', 'fim'],
  ['muito', 'pouco'],
  ['cedo', 'tarde'],
  ['doce', 'amargo'],
  ['mole', 'duro'],
  ['pesado', 'leve'],
  ['largo', 'estreito'],
  ['antes', 'depois'],
  ['dentro', 'fora'],
  ['lembrar', 'esquecer'],
  ['acender', 'apagar'],
  ['verdade', 'mentira'],
  ['corajoso', 'medroso'],
  ['comprar', 'vender'],
];
const PREFIXO: [string, string][] = [
  ['feliz', 'infeliz'],
  ['possível', 'impossível'],
  ['paciente', 'impaciente'],
  ['justo', 'injusto'],
  ['capaz', 'incapaz'],
  ['visível', 'invisível'],
  ['útil', 'inútil'],
  ['completo', 'incompleto'],
  ['comum', 'incomum'],
  ['fazer', 'desfazer'],
  ['montar', 'desmontar'],
  ['ligar', 'desligar'],
  ['arrumar', 'desarrumar'],
  ['obedecer', 'desobedecer'],
  ['honesto', 'desonesto'],
  ['agradável', 'desagradável'],
  ['amarrar', 'desamarrar'],
  ['cobrir', 'descobrir'],
];
const SINONIMOS: [string, string][] = [
  ['bonito', 'lindo'],
  ['feliz', 'contente'],
  ['rápido', 'veloz'],
  ['falar', 'dizer'],
  ['casa', 'lar'],
  ['menino', 'garoto'],
  ['carro', 'automóvel'],
  ['acabar', 'terminar'],
  ['bravo', 'zangado'],
  ['gostoso', 'saboroso'],
  ['esperto', 'inteligente'],
  ['cheiroso', 'perfumado'],
  ['alegria', 'felicidade'],
  ['achar', 'encontrar'],
  ['pular', 'saltar'],
  ['colocar', 'pôr'],
  ['calmo', 'tranquilo'],
  ['barulho', 'ruído'],
];
const SINONIMOS_DIFICEIS: [string, string][] = [
  ['começar', 'iniciar'],
  ['morar', 'residir'],
  ['ajudar', 'auxiliar'],
  ['voltar', 'regressar'],
  ['cansado', 'exausto'],
  ['medo', 'receio'],
  ['caminho', 'trajeto'],
  ['longe', 'distante'],
  ['perto', 'próximo'],
  ['escolher', 'selecionar'],
  ['enorme', 'gigantesco'],
  ['professor', 'mestre'],
  ['guardar', 'conservar'],
  ['olhar', 'observar'],
  ['famoso', 'célebre'],
  ['difícil', 'complicado'],
];

const LEVELS: { list: [string, string][]; n: number; ant: boolean; obj: string }[] = [
  { list: ANTONIMOS, n: 3, ant: true, obj: 'lin-f2-sinonimos-antonimos' },
  { list: SINONIMOS, n: 3, ant: false, obj: 'lin-f2-sinonimos-antonimos' },
  { list: PREFIXO, n: 4, ant: true, obj: 'lin-f2-antonimos-prefixo' },
  { list: SINONIMOS_DIFICEIS, n: 4, ant: false, obj: 'lin-f2-sinonimos-antonimos' },
];

/** Para o último nível: palavra com um sinônimo e um antônimo conhecidos. */
const TRIOS: [string, string, string][] = [
  ['feliz', 'contente', 'triste'],
  ['rápido', 'veloz', 'lento'],
  ['bonito', 'lindo', 'feio'],
  ['começar', 'iniciar', 'terminar'],
  ['grande', 'enorme', 'pequeno'],
  ['perto', 'próximo', 'longe'],
  ['calmo', 'tranquilo', 'agitado'],
  ['achar', 'encontrar', 'perder'],
  ['alegria', 'felicidade', 'tristeza'],
  ['subir', 'escalar', 'descer'],
  ['limpo', 'asseado', 'sujo'],
  ['corajoso', 'valente', 'medroso'],
  ['gostoso', 'saboroso', 'ruim'],
  ['falar', 'dizer', 'calar'],
  ['voltar', 'regressar', 'partir'],
  ['forte', 'robusto', 'fraco'],
  ['acabar', 'terminar', 'começar'],
  ['difícil', 'complicado', 'fácil'],
];

export const sinonimosEAntonimos: LearnGameDef = {
  id: 'sinonimos-e-antonimos',
  name: 'Sinônimos e Antônimos',
  howTo: 'Ligue cada palavra ao seu par: o contrário ou a de mesmo sentido.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'ceu',
  generate(level, rng) {
    if (level <= 4) {
      const L = LEVELS[level - 1];
      // pares sem palavras repetidas entre si
      const pairs: [string, string][] = [];
      for (const p of shuffle(rng, L.list)) {
        if (pairs.length >= L.n) break;
        if (!pairs.some((q) => q.includes(p[0]) || q.includes(p[1]))) pairs.push(p);
      }
      const sorted = [...pairs].sort((a, b) => a[0].localeCompare(b[0]));
      return {
        mold: 'match',
        key: `sentido:${level}:${sorted.map((p) => p[0]).join('.')}`.slice(0, 80),
        objective: L.obj,
        prompt: L.ant ? 'Ligue cada palavra ao seu contrário.' : 'Ligue as palavras de mesmo sentido.',
        hint: L.ant
          ? level === 3
            ? 'Junte in-, im- ou des- ao começo da palavra para virar o contrário.'
            : 'Pense no oposto: se não é grande, é...'
          : 'Troque uma palavra pela outra numa frase: o sentido continua o mesmo?',
        explain: pairs.map((p) => `${p[0]} ${L.ant ? '×' : '='} ${p[1]}`).join('; '),
        pairs: pairs.map(([a, b]) => [{ text: a }, { text: b }]),
      };
    }
    const [w, syn, ant] = pick(rng, TRIOS);
    const wantAnt = rng() < 0.5;
    const cur = [w, syn, ant];
    const pool = TRIOS.filter((t) => !t.some((x) => cur.includes(x))).flatMap((t) => [t[1], t[2]]);
    const { options, answer } = choices(
      rng,
      { text: wantAnt ? ant : syn },
      [{ text: wantAnt ? syn : ant, error: 'f2-ling-sinonimo-antonimo' }, { text: pick(rng, pool) }],
      3,
    );
    return {
      mold: 'choice',
      key: `sentido:5:${w}:${wantAnt ? 'a' : 's'}`,
      objective: 'lin-f2-sinonimos-antonimos',
      prompt: wantAnt ? `Qual é o contrário de «${w}»?` : `Qual quer dizer o mesmo que «${w}»?`,
      visual: { kind: 'big', text: w },
      hint: wantAnt
        ? 'Antônimo é o contrário. Cuidado com a palavra de mesmo sentido!'
        : 'Sinônimo tem o mesmo sentido. Cuidado com o contrário!',
      explain: `«${w}»: mesmo sentido = ${syn}; contrário = ${ant}.`,
      options,
      answer,
    };
  },
};
