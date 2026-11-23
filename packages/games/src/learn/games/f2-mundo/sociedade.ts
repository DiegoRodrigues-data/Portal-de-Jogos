// Geografia e história (8–10 anos): Mapa do Brasil, Rosa dos Ventos, Volta ao Mundo,
// Linha do Tempo e Cidadão Guará.
import { choices, int, pick, sample, shuffle } from '../../gen';
import { STATES, type State } from '../../data/brasil';
import type { ChoiceItem, Item, LearnGameDef, Option } from '../../types';
import { type Fact, fresh, quiz } from './quiz';

// ------------------------------------------------------------------ Mapa do Brasil

const REGIONS = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'] as const;
/** Cidades grandes que NÃO são capitais (distrator clássico). */
const NAO_CAPITAL: Record<string, string> = {
  RR: 'Rorainópolis',
  AP: 'Santana',
  AM: 'Parintins',
  PA: 'Santarém',
  MA: 'Imperatriz',
  CE: 'Juazeiro do Norte',
  RN: 'Mossoró',
  AC: 'Cruzeiro do Sul',
  RO: 'Ji-Paraná',
  TO: 'Araguaína',
  PI: 'Parnaíba',
  PE: 'Caruaru',
  PB: 'Campina Grande',
  MT: 'Rondonópolis',
  GO: 'Anápolis',
  BA: 'Feira de Santana',
  SE: 'Itabaiana',
  AL: 'Arapiraca',
  MS: 'Dourados',
  MG: 'Uberlândia',
  ES: 'Vila Velha',
  SP: 'Campinas',
  RJ: 'Niterói',
  PR: 'Londrina',
  SC: 'Joinville',
  RS: 'Caxias do Sul',
};
const CT = 'f2-mundo-capital-trocada';
const EV = 'f2-mundo-estado-vizinho';
const sameRegion = (s: State) => STATES.filter((x) => x.region === s.region && x.uf !== s.uf);
const near = (s: State) =>
  STATES.filter((x) => x.uf !== s.uf)
    .map((x) => ({ x, d: Math.abs(x.tile[0] - s.tile[0]) + Math.abs(x.tile[1] - s.tile[1]) }))
    .sort((a, b) => a.d - b.d)
    .map((p) => p.x);

const BRASIL_FATOS: Fact[] = [
  {
    k: 'capital-br',
    q: 'Qual é a capital do Brasil?',
    a: 'Brasília',
    w: [
      ['Rio de Janeiro', CT],
      ['São Paulo', CT],
      ['Salvador', CT],
    ],
    hint: 'Ela fica no Distrito Federal, no Centro-Oeste.',
    ex: 'Brasília é a capital desde 1960. Antes foram Salvador e depois o Rio de Janeiro.',
  },
  {
    k: 'quantos',
    q: 'Quantos estados tem o Brasil, além do Distrito Federal?',
    a: '26',
    w: [['27', 'vizinho'], ['25', 'vizinho'], '30'],
    hint: 'Somando o Distrito Federal são 27 unidades.',
    ex: 'São 26 estados e o Distrito Federal: 27 unidades da federação.',
  },
  {
    k: 'regioes',
    q: 'Em quantas regiões o Brasil é dividido?',
    a: '5',
    w: ['4', '6', '27'],
    hint: 'Norte, Nordeste, Centro-Oeste...',
    ex: 'Norte, Nordeste, Centro-Oeste, Sudeste e Sul: 5 regiões.',
  },
  {
    k: 'maior-estado',
    q: 'Qual é o maior estado do Brasil em tamanho?',
    a: 'Amazonas',
    w: ['Pará', 'Minas Gerais', 'Bahia'],
    hint: 'Fica na região Norte e tem o nome de um rio.',
    ex: 'O Amazonas é o maior estado; o menor é Sergipe.',
  },
  {
    k: 'menor-estado',
    q: 'Qual é o menor estado do Brasil em tamanho?',
    a: 'Sergipe',
    w: ['Alagoas', 'Rio de Janeiro', 'Espírito Santo'],
    hint: 'Fica no Nordeste, entre a Bahia e Alagoas.',
    ex: 'Sergipe é o menor estado do Brasil.',
  },
  {
    k: 'mais-estados',
    q: 'Qual região tem mais estados?',
    a: 'Nordeste',
    w: ['Norte', 'Sudeste', 'Sul'],
    hint: 'São 9 estados nessa região.',
    ex: 'O Nordeste tem 9 estados; o Norte, 7; o Sudeste, 4; o Sul, 3; o Centro-Oeste, 3 e o DF.',
  },
];

export const mapaDoBrasil: LearnGameDef = {
  id: 'mapa-do-brasil',
  name: 'Mapa do Brasil',
  howTo: 'Ache estados, regiões e capitais no mapa do Brasil.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cidade',
  generate(level, rng, ctx) {
    if (level === 1) {
      const s = fresh(rng, STATES, ctx, (x) => `mapa:reg:${x.uf}`);
      const { options, answer } = choices(
        rng,
        { text: s.region },
        shuffle(
          rng,
          REGIONS.filter((r) => r !== s.region).map((r) => ({ text: r })),
        ),
        3,
      );
      return {
        mold: 'choice',
        key: `mapa:reg:${s.uf}`,
        objective: 'soc-f2-regioes-estados',
        prompt: `Em que região fica ${s.name} (${s.uf})?`,
        visual: { kind: 'map', highlight: [s.uf], regions: true },
        hint: 'Cada cor do mapa é uma região. Veja os vizinhos do estado.',
        explain: `${s.name} fica na região ${s.region}.`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const s = fresh(rng, STATES, ctx, (x) => `mapa:uf:${x.uf}`);
      const wrong = near(s)
        .slice(0, 4)
        .map((x) => ({ text: x.name, error: EV }));
      const { options, answer } = choices(rng, { text: s.name }, shuffle(rng, wrong), 3);
      return {
        mold: 'choice',
        key: `mapa:uf:${s.uf}`,
        objective: 'soc-f2-regioes-estados',
        prompt: 'Que estado é este?',
        visual: { kind: 'map', highlight: [s.uf], labels: 'none', regions: true },
        hint: `Ele fica na região ${s.region}.`,
        explain: `É ${s.name} (${s.uf}), na região ${s.region}.`,
        options,
        answer,
      };
    }
    if (level === 3) {
      if (rng() < 0.15)
        return quiz(rng, ctx, BRASIL_FATOS, { objective: 'soc-f2-capitais', prefix: 'mapa:fato' });
      const s = fresh(
        rng,
        STATES.filter((x) => x.uf !== 'DF'),
        ctx,
        (x) => `mapa:cap:${x.uf}`,
      );
      const wrong: Option[] = [
        { text: NAO_CAPITAL[s.uf], error: CT },
        ...shuffle(
          rng,
          sameRegion(s).filter((x) => x.capital !== s.capital),
        ).map((x) => ({ text: x.capital, error: CT })),
      ];
      const { options, answer } = choices(rng, { text: s.capital }, wrong, 3);
      return {
        mold: 'choice',
        key: `mapa:cap:${s.uf}`,
        objective: 'soc-f2-capitais',
        prompt: `Qual é a capital de ${s.name}?`,
        visual: { kind: 'map', highlight: [s.uf], labels: 'uf' },
        hint: `${NAO_CAPITAL[s.uf]} é uma cidade grande de lá, mas será a capital?`,
        explain: `A capital de ${s.name} é ${s.capital}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const region = pick(rng, ['Norte', 'Nordeste', 'Sudeste', 'Sul', 'Centro-Oeste'] as const);
      const pool = STATES.filter((x) => x.region === region && x.uf !== 'DF');
      const list = sample(rng, pool, Math.min(4, pool.length));
      return {
        mold: 'match',
        key: `mapa:par:${list
          .map((x) => x.uf)
          .sort()
          .join('.')}`,
        objective: 'soc-f2-capitais',
        prompt: `Região ${region}: ligue o estado à capital.`,
        visual: { kind: 'map', highlight: list.map((x) => x.uf), labels: 'uf' },
        hint: 'Comece pelas capitais que você já conhece.',
        pairs: list.map((x) => [{ text: `${x.name} (${x.uf})` }, { text: x.capital }] as [Option, Option]),
      };
    }
    const s = fresh(
      rng,
      STATES.filter((x) => x.uf !== 'DF' && x.uf !== 'SP' && x.uf !== 'RJ'),
      ctx,
      (x) => `mapa:inv:${x.uf}`,
    );
    const wrong = near(s)
      .filter((x) => x.uf !== 'DF')
      .slice(0, 3)
      .map((x) => ({ text: x.name, error: EV }));
    const { options, answer } = choices(rng, { text: s.name }, shuffle(rng, wrong), 3);
    return {
      mold: 'choice',
      key: `mapa:inv:${s.uf}`,
      objective: 'soc-f2-capitais',
      prompt: `${s.capital} é a capital de qual estado?`,
      visual: { kind: 'map', labels: 'uf', regions: true },
      hint: `Fica na região ${s.region}.`,
      explain: `${s.capital} é a capital de ${s.name} (${s.uf}).`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Rosa dos Ventos

type P = [number, number];
/** Direções: vetor (coluna, linha) com o norte para cima. */
const DIR8: { n: string; d: P }[] = [
  { n: 'Norte', d: [0, -1] },
  { n: 'Sul', d: [0, 1] },
  { n: 'Leste', d: [1, 0] },
  { n: 'Oeste', d: [-1, 0] },
  { n: 'Nordeste', d: [1, -1] },
  { n: 'Noroeste', d: [-1, -1] },
  { n: 'Sudeste', d: [1, 1] },
  { n: 'Sudoeste', d: [-1, 1] },
];
const LANDMARKS: { e: string }[] = [
  '🌳',
  '🏫',
  '⛲',
  '🏰',
  '⛰️',
  '🌉',
  '🚩',
  '🛶',
  '🌴',
  '🦜',
  '🗿',
  '⛺',
].map((e) => ({ e }));
const DO = 'f2-mundo-direcao-oposta';
const COL = 'f2-mundo-colateral';
const LETTERS = 'ABCDEFGH';
const coord = (p: P) => `${LETTERS[p[0]]}${p[1] + 1}`;
const dirName = (d: P) => DIR8.find((x) => x.d[0] === d[0] && x.d[1] === d[1])!.n;
const opposite = (n: string) => dirName(DIR8.find((x) => x.n === n)!.d.map((v) => -v) as P);
const NORTE_CIMA = '(norte ⬆️)';

function rosaDirecao(rng: () => number, level: number): ChoiceItem {
  const cols = 5;
  const rows = 5;
  const diag = level >= 2 && rng() < 0.6;
  const pool = DIR8.filter((x) => (diag ? x.d[0] !== 0 && x.d[1] !== 0 : x.d[0] === 0 || x.d[1] === 0));
  for (;;) {
    const dir = pick(rng, pool);
    const k = int(rng, 1, 3);
    const a: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
    const b: P = [a[0] + dir.d[0] * k, a[1] + dir.d[1] * k];
    if (b[0] < 0 || b[1] < 0 || b[0] >= cols || b[1] >= rows) continue;
    const [la, lb] = sample(rng, LANDMARKS, 2);
    const wrong: Option[] = [{ text: opposite(dir.n), error: DO }];
    if (diag) {
      const parts = DIR8.filter(
        (x) => (x.d[0] === dir.d[0] && x.d[1] === 0) || (x.d[1] === dir.d[1] && x.d[0] === 0),
      );
      wrong.push(...shuffle(rng, parts).map((x) => ({ text: x.n, error: COL })));
    } else {
      wrong.push(
        ...shuffle(
          rng,
          DIR8.filter((x) => (x.d[0] === 0 || x.d[1] === 0) && x.n !== dir.n && x.n !== opposite(dir.n)),
        ).map((x) => ({ text: x.n })),
      );
    }
    const { options, answer } = choices(rng, { text: dir.n }, wrong, level === 1 ? 3 : 4);
    return {
      mold: 'choice',
      key: `rosa:dir:${coord(a)}:${coord(b)}:${la.e}${lb.e}`,
      objective: 'soc-f2-pontos-cardeais',
      prompt: `Saindo de ${la.e}, para que lado fica ${lb.e}? ${NORTE_CIMA}`,
      visual: {
        kind: 'coords',
        cols,
        rows,
        marks: [
          { c: a[0], r: a[1], text: la.e },
          { c: b[0], r: b[1], text: lb.e },
        ],
      },
      hint: diag
        ? 'Na diagonal juntam-se dois: norte ou sul + leste ou oeste.'
        : 'Norte é para cima, sul para baixo, leste à direita e oeste à esquerda.',
      explain: `${lb.e} fica ${dir.n === 'Norte' || dir.n === 'Sul' ? 'ao' : 'a'} ${dir.n.toLowerCase()} de ${la.e}.`,
      options,
      answer,
    };
  }
}

function rosaAndar(rng: () => number): ChoiceItem {
  const cols = 6;
  const rows = 5;
  for (;;) {
    const dir = pick(rng, DIR8.slice(0, 4));
    const k = int(rng, 2, 4);
    const a: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
    const b: P = [a[0] + dir.d[0] * k, a[1] + dir.d[1] * k];
    if (b[0] < 0 || b[1] < 0 || b[0] >= cols || b[1] >= rows) continue;
    const opp: P = [a[0] - dir.d[0] * k, a[1] - dir.d[1] * k];
    const lm = sample(rng, LANDMARKS, 4);
    const marks = [
      { c: a[0], r: a[1], text: '🏠' },
      { c: b[0], r: b[1], text: lm[0].e },
    ];
    const wrong: Option[] = [];
    if (opp[0] >= 0 && opp[1] >= 0 && opp[0] < cols && opp[1] < rows) {
      marks.push({ c: opp[0], r: opp[1], text: lm[1].e });
      wrong.push({ text: lm[1].e, error: DO });
    }
    // uma marca a k-1 casas (contou errado) e outra solta
    const off: P = [a[0] + dir.d[0] * (k - 1), a[1] + dir.d[1] * (k - 1)];
    if (k - 1 >= 1) {
      marks.push({ c: off[0], r: off[1], text: lm[2].e });
      wrong.push({ text: lm[2].e, error: 'vizinho' });
    }
    const used = new Set(marks.map((m) => `${m.c},${m.r}`));
    for (let t = 0; t < 20; t++) {
      const f: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
      if (!used.has(`${f[0]},${f[1]}`)) {
        marks.push({ c: f[0], r: f[1], text: lm[3].e });
        wrong.push({ text: lm[3].e });
        break;
      }
    }
    if (!wrong.length) continue;
    const { options, answer } = choices(rng, { text: lm[0].e }, wrong, 3);
    return {
      mold: 'choice',
      key: `rosa:anda:${coord(a)}:${dir.n}:${k}:${lm[0].e}`,
      objective: 'soc-f2-pontos-cardeais',
      prompt: `Saia da 🏠 e ande ${k} casas para o ${dir.n.toLowerCase()}. Onde chega? ${NORTE_CIMA}`,
      visual: { kind: 'coords', cols, rows, marks },
      hint: 'Conte as casas com o dedo, sem contar a casa de onde saiu.',
      explain: `${k} casas para o ${dir.n.toLowerCase()} da 🏠 fica ${lm[0].e} (${coord(b)}).`,
      options,
      answer,
    };
  }
}

function rosaTesouro(rng: () => number): ChoiceItem {
  const cols = 6;
  const rows = 6;
  for (;;) {
    const a: P = [int(rng, 0, cols - 1), int(rng, 0, rows - 1)];
    const v = pick(rng, DIR8.slice(0, 2));
    const h = pick(rng, DIR8.slice(2, 4));
    const kv = int(rng, 1, 3);
    const kh = int(rng, 1, 3);
    const t: P = [a[0] + h.d[0] * kh, a[1] + v.d[1] * kv];
    if (t[0] < 0 || t[1] < 0 || t[0] >= cols || t[1] >= rows) continue;
    const flipH: P = [a[0] - h.d[0] * kh, a[1] + v.d[1] * kv];
    const flipV: P = [a[0] + h.d[0] * kh, a[1] - v.d[1] * kv];
    const swap: P = [a[0] + h.d[0] * kv, a[1] + v.d[1] * kh];
    const inside = (p: P) => p[0] >= 0 && p[1] >= 0 && p[0] < cols && p[1] < rows;
    const wrong: Option[] = [];
    if (inside(flipH)) wrong.push({ text: coord(flipH), error: DO });
    if (inside(flipV)) wrong.push({ text: coord(flipV), error: DO });
    if (inside(swap)) wrong.push({ text: coord(swap), error: 'ordem-trocada' });
    const close: P = [t[0], t[1] + (t[1] + 1 < rows ? 1 : -1)];
    wrong.push({ text: coord(close), error: 'vizinho' });
    const { options, answer } = choices(rng, { text: coord(t) }, wrong, 4);
    if (options.length < 3) continue;
    return {
      mold: 'choice',
      key: `rosa:tesouro:${coord(a)}:${kv}${v.n[0]}${kh}${h.n[0]}`,
      objective: 'soc-f2-legenda-mapa',
      prompt: `Da 🏠: ${kv} para o ${v.n.toLowerCase()} e ${kh} para o ${h.n.toLowerCase()}. Onde está o 💎?`,
      visual: { kind: 'coords', cols, rows, marks: [{ c: a[0], r: a[1], text: '🏠' }] },
      hint: 'Ande primeiro para cima ou para baixo, depois para o lado. A letra é a coluna; o número, a linha.',
      explain: `O tesouro está em ${coord(t)}.`,
      options,
      answer,
    };
  }
}

const ROSA_FATOS: Fact[] = [
  {
    k: 'sol-nasce',
    q: 'O Sol nasce em qual ponto cardeal?',
    a: 'Leste',
    w: [['Oeste', DO], 'Norte', 'Sul'],
    hint: 'É de onde vem a luz da manhã.',
    ex: 'O Sol nasce no lado leste e se põe no lado oeste.',
  },
  {
    k: 'sol-poe',
    q: 'O Sol se põe em qual ponto cardeal?',
    a: 'Oeste',
    w: [['Leste', DO], 'Norte', 'Sul'],
    hint: 'É o oposto de onde ele nasce.',
    ex: 'O pôr do sol acontece no lado oeste.',
  },
  {
    k: 'braco',
    q: 'Braço direito apontando para onde o Sol nasce: para onde fica a sua frente?',
    a: 'Norte',
    w: [['Sul', DO], 'Oeste', 'Leste'],
    hint: 'Direita = leste. Então a esquerda é oeste...',
    ex: 'Com a direita no leste, a frente é o norte, as costas o sul e a esquerda o oeste.',
  },
  {
    k: 'sombra',
    q: 'De manhã, para que lado aponta a sua sombra?',
    a: 'Oeste',
    w: [['Leste', DO], 'Norte', 'Sul'],
    hint: 'A sombra fica do lado contrário ao do Sol.',
    ex: 'De manhã o Sol está no leste; a sombra aponta para o oeste.',
  },
  {
    k: 'bussola',
    q: 'Que instrumento tem uma agulha que aponta para o norte?',
    a: 'Bússola',
    w: ['Relógio', 'Termômetro', 'Régua'],
    hint: 'A agulha é um ímã.',
    ex: 'A agulha imantada da bússola aponta para o norte.',
  },
  {
    k: 'legenda',
    q: 'Para que serve a legenda de um mapa?',
    a: 'Explica o que cada símbolo quer dizer',
    w: ['Diz o nome de quem fez', 'Mostra a hora certa'],
    hint: 'Sem ela, como saber o que é cada desenhinho?',
    ex: 'A legenda diz o que significa cada símbolo e cor do mapa.',
  },
  {
    k: 'rosa',
    q: 'Para que serve a rosa dos ventos no mapa?',
    a: 'Mostrar as direções: norte, sul, leste e oeste',
    w: ['Mostrar onde tem flores', 'Mostrar de onde vem o vento hoje'],
    hint: 'Ela tem pontas com N, S, L e O.',
    ex: 'A rosa dos ventos mostra os pontos cardeais e colaterais.',
  },
  {
    k: 'ne',
    q: 'Entre o norte e o leste fica o...',
    a: 'Nordeste',
    w: [['Sudoeste', DO], 'Noroeste', 'Sudeste'],
    hint: 'Junte as duas palavras: norte + leste.',
    ex: 'Norte + leste = nordeste.',
  },
  {
    k: 'so',
    q: 'Entre o sul e o oeste fica o...',
    a: 'Sudoeste',
    w: [['Nordeste', DO], 'Sudeste', 'Noroeste'],
    hint: 'Junte as duas palavras: sul + oeste.',
    ex: 'Sul + oeste = sudoeste.',
  },
  {
    k: 'cima',
    q: 'Na maioria dos mapas, o norte fica...',
    a: 'Para cima',
    w: [['Para baixo', DO], 'À direita', 'À esquerda'],
    hint: 'Olhe a rosa dos ventos de um mapa.',
    ex: 'Por combinação, os mapas costumam pôr o norte para cima.',
  },
  {
    k: 'escala',
    q: 'O que a escala de um mapa mostra?',
    a: 'Quanto o lugar de verdade foi diminuído no desenho',
    w: ['A altura das montanhas', 'Quantas pessoas moram lá'],
    hint: 'Por exemplo: 1 centímetro no mapa vale 1 quilômetro.',
    ex: 'A escala diz quantas vezes o desenho é menor que o lugar real.',
  },
  {
    k: 'am',
    q: 'Em que parte do Brasil fica o estado do Amazonas?',
    a: 'Noroeste',
    w: [['Sudeste', DO], 'Nordeste', 'Sul'],
    hint: 'Olhe o mapa: em cima e à esquerda.',
    ex: 'O Amazonas fica no noroeste do Brasil.',
    v: { kind: 'map', highlight: ['AM'], labels: 'uf' },
  },
  {
    k: 'rs',
    q: 'Em que parte do Brasil fica o Rio Grande do Sul?',
    a: 'Sul',
    w: [['Norte', DO], 'Leste', 'Oeste'],
    hint: 'Olhe o mapa: lá embaixo.',
    ex: 'O Rio Grande do Sul é o estado mais ao sul do Brasil.',
    v: { kind: 'map', highlight: ['RS'], labels: 'uf' },
  },
  {
    k: 'rn',
    q: 'Para que lado do Brasil fica a ponta onde está o Rio Grande do Norte?',
    a: 'Leste',
    w: [['Oeste', DO], 'Sul', 'Sudoeste'],
    hint: 'Olhe o mapa: é a ponta da direita.',
    ex: 'O Rio Grande do Norte e a Paraíba ficam na ponta leste do Brasil.',
    v: { kind: 'map', highlight: ['RN'], labels: 'uf' },
  },
];

export const rosaDosVentos: LearnGameDef = {
  id: 'rosa-dos-ventos',
  name: 'Rosa dos Ventos',
  howTo: 'Use norte, sul, leste e oeste para andar no mapa e achar o tesouro.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cerrado',
  generate(level, rng, ctx) {
    if (level <= 2) return rosaDirecao(rng, level);
    if (level === 3) return rosaAndar(rng);
    if (level === 4) return rosaTesouro(rng);
    return quiz(rng, ctx, ROSA_FATOS, { objective: 'soc-f2-legenda-mapa', prefix: 'rosa:fato' });
  },
};

// ------------------------------------------------------------------ Volta ao Mundo

const CONTINENTES = ['América', 'Europa', 'África', 'Ásia', 'Oceania'];
const PAISES: [string, string][] = [
  ['Argentina', 'América'],
  ['Chile', 'América'],
  ['Peru', 'América'],
  ['Colômbia', 'América'],
  ['México', 'América'],
  ['Canadá', 'América'],
  ['Estados Unidos', 'América'],
  ['Cuba', 'América'],
  ['Portugal', 'Europa'],
  ['Espanha', 'Europa'],
  ['França', 'Europa'],
  ['Itália', 'Europa'],
  ['Alemanha', 'Europa'],
  ['Grécia', 'Europa'],
  ['Noruega', 'Europa'],
  ['Egito', 'África'],
  ['Nigéria', 'África'],
  ['Angola', 'África'],
  ['Moçambique', 'África'],
  ['Quênia', 'África'],
  ['Marrocos', 'África'],
  ['África do Sul', 'África'],
  ['Cabo Verde', 'África'],
  ['China', 'Ásia'],
  ['Japão', 'Ásia'],
  ['Índia', 'Ásia'],
  ['Coreia do Sul', 'Ásia'],
  ['Tailândia', 'Ásia'],
  ['Vietnã', 'Ásia'],
  ['Austrália', 'Oceania'],
  ['Nova Zelândia', 'Oceania'],
  ['Fiji', 'Oceania'],
];
const CTR = 'f2-mundo-continente-trocado';

const MUNDO_GEO: Fact[] = [
  {
    k: 'maior-oceano',
    q: 'Qual é o maior oceano do mundo?',
    a: 'Pacífico',
    w: ['Atlântico', 'Índico', 'Glacial Ártico'],
    hint: 'Ele fica entre a América e a Ásia.',
    ex: 'O Pacífico é o maior oceano: maior que todos os continentes juntos.',
  },
  {
    k: 'oceano-br',
    q: 'Qual oceano banha o litoral do Brasil?',
    a: 'Atlântico',
    w: ['Pacífico', 'Índico'],
    hint: 'A mata do litoral brasileiro tem o mesmo nome dele.',
    ex: 'O litoral brasileiro é todo banhado pelo oceano Atlântico.',
  },
  {
    k: 'gelado',
    q: 'Qual continente é coberto de gelo e não tem cidades?',
    a: 'Antártida',
    w: ['Oceania', 'Europa', 'Ásia'],
    hint: 'Fica no Polo Sul.',
    ex: 'Na Antártida só há bases de pesquisa; é o continente mais frio.',
  },
  {
    k: 'maior-cont',
    q: 'Qual é o maior continente?',
    a: 'Ásia',
    w: ['América', 'África', 'Europa'],
    hint: 'É onde ficam a China e a Índia.',
    ex: 'A Ásia é o maior continente e também o que tem mais gente.',
  },
  {
    k: 'indico',
    q: 'Que oceano fica entre a África e a Austrália?',
    a: 'Índico',
    w: ['Pacífico', 'Atlântico'],
    hint: 'O nome lembra um país da Ásia.',
    ex: 'O oceano Índico fica entre a África, a Ásia e a Austrália.',
  },
  {
    k: 'separa-africa',
    q: 'Que oceano separa o Brasil da África?',
    a: 'Atlântico',
    w: ['Pacífico', 'Índico'],
    hint: 'É o oceano das praias brasileiras.',
    ex: 'Do outro lado do Atlântico fica a África.',
  },
  {
    k: 'equador',
    q: 'Que linha imaginária divide a Terra em norte e sul?',
    a: 'Linha do Equador',
    w: ['Trópico de Capricórnio', 'Meridiano de Greenwich'],
    hint: 'Ela passa pelo meio do planeta.',
    ex: 'A linha do Equador divide a Terra em hemisfério norte e hemisfério sul.',
  },
  {
    k: 'macapa',
    q: 'A linha do Equador passa por qual capital brasileira?',
    a: 'Macapá',
    w: ['Manaus', 'Belém', 'Fortaleza'],
    hint: 'É a capital do Amapá.',
    ex: 'Macapá, no Amapá, é cortada pela linha do Equador.',
  },
  {
    k: 'fronteira',
    q: 'Com quais países da América do Sul o Brasil NÃO faz fronteira?',
    a: 'Chile e Equador',
    w: ['Argentina e Uruguai', 'Peru e Bolívia', 'Paraguai e Venezuela'],
    hint: 'São dois países do lado do oceano Pacífico.',
    ex: 'O Brasil faz fronteira com quase todos da América do Sul, menos Chile e Equador.',
  },
  {
    k: 'saara',
    q: 'O deserto do Saara fica em que continente?',
    a: 'África',
    w: [
      ['Ásia', CTR],
      ['Oceania', CTR],
    ],
    hint: 'É o continente do Egito.',
    ex: 'O Saara, o maior deserto quente do mundo, fica no norte da África.',
  },
  {
    k: 'nilo',
    q: 'O rio Nilo fica em que continente?',
    a: 'África',
    w: [
      ['Ásia', CTR],
      ['Europa', CTR],
    ],
    hint: 'Ele passa pelo Egito.',
    ex: 'O Nilo atravessa o leste da África e deságua no mar Mediterrâneo, no Egito.',
  },
  {
    k: 'artico',
    q: 'Que oceano fica em volta do Polo Norte?',
    a: 'Glacial Ártico',
    w: ['Índico', 'Atlântico', 'Pacífico'],
    hint: '"Glacial" lembra gelo.',
    ex: 'O oceano Glacial Ártico fica no Polo Norte, quase todo congelado.',
  },
];

const MONUMENTOS: [string, string][] = [
  ['🐫 Pirâmides de Gizé', 'Egito'],
  ['Grande Muralha', 'China'],
  ['⛰️ Machu Picchu', 'Peru'],
  ['🗽 Estátua da Liberdade', 'Estados Unidos'],
  ['🏛️ Coliseu', 'Itália'],
  ['🕌 Taj Mahal', 'Índia'],
  ['🗻 Monte Fuji', 'Japão'],
  ['🎭 Ópera de Sydney', 'Austrália'],
  ['Cristo Redentor', 'Brasil'],
  ['Torre Eiffel', 'França'],
  ['Big Ben', 'Inglaterra'],
  ['Sagrada Família', 'Espanha'],
  ['Chichén Itzá', 'México'],
  ['🏛️ Acrópole', 'Grécia'],
  ['🏔️ Kilimanjaro', 'Tanzânia'],
];

const CULTURAS: Fact[] = [
  {
    k: 'angola',
    q: 'Que língua se fala em Angola e em Moçambique?',
    a: 'Português',
    w: ['Inglês', 'Francês', 'Árabe'],
    hint: 'É a mesma língua do Brasil.',
    ex: 'Angola, Moçambique, Cabo Verde e outros países africanos também falam português.',
  },
  {
    k: 'mexico-lingua',
    q: 'Que língua se fala no México e na Argentina?',
    a: 'Espanhol',
    w: ['Português', 'Inglês'],
    hint: 'É a língua da Espanha.',
    ex: 'A maioria dos países da América Latina fala espanhol.',
  },
  {
    k: 'canada',
    q: 'Quais são as línguas oficiais do Canadá?',
    a: 'Inglês e francês',
    w: ['Espanhol e português', 'Só inglês'],
    hint: 'Uma parte do Canadá foi colonizada pela França.',
    ex: 'O Canadá tem duas línguas oficiais: inglês e francês.',
  },
  {
    k: 'sushi',
    q: 'De que país vem o sushi?',
    a: 'Japão',
    w: ['Itália', 'México'],
    hint: 'É um país de ilhas na Ásia.',
    ex: 'O sushi é uma comida tradicional japonesa, com arroz e peixe.',
  },
  {
    k: 'pizza',
    q: 'Em que país nasceu a pizza?',
    a: 'Itália',
    w: ['Estados Unidos', 'França'],
    hint: 'A cidade de Nápoles é famosa por ela.',
    ex: 'A pizza nasceu na Itália; os imigrantes italianos a trouxeram para o Brasil.',
  },
  {
    k: 'tango',
    q: 'O tango é uma dança tradicional de qual país vizinho?',
    a: 'Argentina',
    w: ['Peru', 'Colômbia'],
    hint: 'A capital é Buenos Aires.',
    ex: 'O tango nasceu na região de Buenos Aires (Argentina) e Montevidéu (Uruguai).',
  },
  {
    k: 'mariachi',
    q: 'Tacos e mariachis são tradição de qual país?',
    a: 'México',
    w: ['Espanha', 'Chile'],
    hint: 'Fica na América do Norte, ao sul dos Estados Unidos.',
    ex: 'Os tacos e a música dos mariachis são símbolos do México.',
  },
  {
    k: 'canguru',
    q: 'O canguru e o coala são bichos nativos de qual país?',
    a: 'Austrália',
    w: ['Quênia', 'Índia'],
    hint: 'É um país-continente na Oceania.',
    ex: 'Cangurus e coalas vivem na natureza só na Austrália.',
  },
  {
    k: 'sari',
    q: 'O sári é uma roupa tradicional de qual país?',
    a: 'Índia',
    w: ['Japão', 'Egito'],
    hint: 'É o país do Taj Mahal.',
    ex: 'O sári, um tecido longo enrolado no corpo, é tradicional na Índia.',
  },
  {
    k: 'quimono',
    q: 'O quimono é uma roupa tradicional de qual país?',
    a: 'Japão',
    w: ['Índia', 'Marrocos'],
    hint: 'É o país do Monte Fuji.',
    ex: 'O quimono é a roupa tradicional japonesa.',
  },
  {
    k: 'fado',
    q: 'O fado é uma música tradicional de qual país?',
    a: 'Portugal',
    w: ['Espanha', 'Itália'],
    hint: 'É o país de onde veio a língua portuguesa.',
    ex: 'O fado é uma canção portuguesa, muito ouvida em Lisboa.',
  },
  {
    k: 'incas',
    q: 'Os incas construíram Machu Picchu. Em qual país ela fica hoje?',
    a: 'Peru',
    w: ['México', 'Chile'],
    hint: 'É vizinho do Brasil, na Cordilheira dos Andes.',
    ex: 'Machu Picchu fica nas montanhas dos Andes, no Peru.',
  },
  {
    k: 'russia',
    q: 'Qual é o maior país do mundo em tamanho?',
    a: 'Rússia',
    w: ['Brasil', 'China', 'Canadá'],
    hint: 'Ele fica na Europa e na Ásia ao mesmo tempo.',
    ex: 'A Rússia é o maior país; o Brasil é o quinto maior.',
  },
  {
    k: 'brasil-quinto',
    q: 'Em tamanho, o Brasil é o ... maior país do mundo.',
    a: '5º',
    w: ['1º', '10º', '20º'],
    hint: 'Ficam à frente Rússia, Canadá, Estados Unidos e China.',
    ex: 'O Brasil é o quinto maior país do mundo em território.',
  },
];

const MUNDO_HEMISFERIOS: Fact[] = [
  {
    k: 'japao-noite',
    q: 'Quando é meio-dia no Brasil, como está no Japão?',
    a: 'É noite',
    w: ['É meio-dia também', 'É de manhã'],
    hint: 'O Japão fica quase do outro lado do planeta.',
    ex: 'Por causa da rotação, quando aqui é meio-dia, no Japão é perto da meia-noite.',
  },
  {
    k: 'portugal-inverno',
    q: 'Quando é verão no Brasil, que estação é em Portugal?',
    a: 'Inverno',
    w: [['Verão também', 'f2-mundo-estacao-distancia'], 'Primavera'],
    hint: 'Portugal fica no hemisfério norte.',
    ex: 'Hemisférios norte e sul têm estações opostas.',
  },
  {
    k: 'br-hemisferio',
    q: 'A maior parte do Brasil fica em qual hemisfério?',
    a: 'Sul',
    w: ['Norte', 'Leste'],
    hint: 'A linha do Equador passa lá no Amapá.',
    ex: 'Só um pedacinho do Norte do Brasil fica acima da linha do Equador.',
  },
  {
    k: 'fusos',
    q: 'Por que existem fusos horários?',
    a: 'A Terra gira e o Sol ilumina um lado de cada vez',
    w: ['Cada país escolhe a hora que quiser, sem motivo', 'Porque os relógios atrasam'],
    hint: 'Quando aqui é dia, do outro lado é noite.',
    ex: 'Como a Terra gira, cada lugar vê o Sol em horários diferentes.',
  },
  {
    k: 'navio-europa',
    q: 'Para ir do Brasil à Europa de navio, que oceano se atravessa?',
    a: 'Atlântico',
    w: ['Pacífico', 'Índico'],
    hint: 'Foi o caminho das caravelas portuguesas.',
    ex: 'As caravelas de Portugal atravessaram o Atlântico até o Brasil.',
  },
  {
    k: 'hemisferio-norte',
    q: 'Qual destes países fica no hemisfério norte?',
    a: 'Japão',
    w: ['Argentina', 'Austrália', 'África do Sul'],
    hint: 'Procure o que fica acima da linha do Equador.',
    ex: 'O Japão fica no hemisfério norte; os outros, no sul.',
  },
  {
    k: 'vizinho',
    q: 'Qual destes países é vizinho do Brasil?',
    a: 'Uruguai',
    w: ['México', 'Equador', 'Cuba'],
    hint: 'Ele faz fronteira com o Rio Grande do Sul.',
    ex: 'O Uruguai faz fronteira com o Rio Grande do Sul.',
  },
  {
    k: 'perto-africa',
    q: 'Atravessando o Atlântico, que continente fica mais perto do Brasil?',
    a: 'África',
    w: ['Europa', 'Ásia', 'Oceania'],
    hint: 'O Nordeste brasileiro "aponta" para ele.',
    ex: 'A menor distância entre a América do Sul e outro continente é do Nordeste até a África.',
  },
];

export const voltaAoMundo: LearnGameDef = {
  id: 'volta-ao-mundo',
  name: 'Volta ao Mundo',
  howTo: 'Viaje pelos continentes, oceanos e países e conheça costumes de outros povos.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'mar',
  generate(level, rng, ctx) {
    if (level === 1) {
      const [p, c] = fresh(rng, PAISES, ctx, (x) => `mundo:pais:${x[0]}`);
      const { options, answer } = choices(
        rng,
        { text: c },
        shuffle(
          rng,
          CONTINENTES.filter((x) => x !== c).map((x) => ({ text: x, error: CTR })),
        ),
        3,
      );
      return {
        mold: 'choice',
        key: `mundo:pais:${p}`,
        objective: 'soc-f2-continentes',
        prompt: `Em que continente fica ${p}?`,
        visual: { kind: 'big', text: '🌍' },
        hint: 'Imagine o globo: perto do Brasil, do outro lado do oceano ou bem longe?',
        explain: `${p} fica na ${c}.`,
        options,
        answer,
      };
    }
    if (level === 2)
      return quiz(rng, ctx, MUNDO_GEO, { objective: 'soc-f2-continentes', prefix: 'mundo:geo' });
    if (level === 3) {
      const list = sample(rng, MONUMENTOS, 4);
      return {
        mold: 'match',
        key: `mundo:mon:${list
          .map((m) => MONUMENTOS.indexOf(m))
          .sort((a, b) => a - b)
          .join('.')}`,
        objective: 'soc-f2-culturas-mundo',
        prompt: 'Ligue cada lugar famoso ao seu país.',
        hint: 'Comece pelo que você já viu em livros ou desenhos.',
        pairs: list.map(([m, p]) => [{ text: m }, { text: p }] as [Option, Option]),
      };
    }
    if (level === 4)
      return quiz(rng, ctx, CULTURAS, { objective: 'soc-f2-culturas-mundo', prefix: 'mundo:cult' });
    return quiz(rng, ctx, MUNDO_HEMISFERIOS, { objective: 'soc-f2-continentes', prefix: 'mundo:hemi' });
  },
};

// ------------------------------------------------------------------ Linha do Tempo

type Ev = { e: string; t: string; y: number; d: string };
const EVENTOS: Ev[] = [
  { e: '🔥', t: 'Os humanos aprendem a fazer fogo', y: -300000, d: 'há mais de 300 mil anos' },
  { e: '🌾', t: 'Começa a agricultura', y: -8000, d: 'há cerca de 10 mil anos' },
  { e: '🛞', t: 'Inventam a roda', y: -3500, d: 'por volta de 3500 a.C.' },
  { e: '✍️', t: 'Inventam a escrita', y: -3200, d: 'por volta de 3200 a.C.' },
  { e: '🔺', t: 'Constroem as pirâmides do Egito', y: -2560, d: 'por volta de 2560 a.C.' },
  { e: '📜', t: 'Inventam o papel na China', y: 105, d: 'por volta do ano 105' },
  { e: '📖', t: 'Gutenberg cria a imprensa', y: 1450, d: 'por volta de 1450' },
  { e: '⛵', t: 'Os portugueses chegam ao Brasil', y: 1500, d: '1500' },
  { e: '🔭', t: 'Galileu observa o céu com uma luneta', y: 1609, d: '1609' },
  { e: '💉', t: 'Criam a primeira vacina', y: 1796, d: '1796' },
  { e: '🇧🇷', t: 'Independência do Brasil', y: 1822, d: '1822' },
  { e: '📷', t: 'Tiram a primeira fotografia', y: 1826, d: '1826' },
  { e: '☎️', t: 'Inventam o telefone', y: 1876, d: '1876' },
  { e: '💡', t: 'Edison mostra a lâmpada elétrica', y: 1879, d: '1879' },
  { e: '🚗', t: 'Fazem o primeiro automóvel a gasolina', y: 1886, d: '1886' },
  { e: '✊🏿', t: 'Lei Áurea: fim da escravidão no Brasil', y: 1888, d: '1888' },
  { e: '🏛️', t: 'Proclamação da República no Brasil', y: 1889, d: '1889' },
  { e: '✈️', t: 'Santos Dumont voa no 14-Bis', y: 1906, d: '1906' },
  { e: '🚢', t: 'Chegam os primeiros imigrantes japoneses', y: 1908, d: '1908' },
  { e: '📻', t: 'Primeira transmissão de rádio no Brasil', y: 1922, d: '1922' },
  { e: '📺', t: 'A televisão chega ao Brasil', y: 1950, d: '1950' },
  { e: '🛰️', t: 'Lançam o primeiro satélite artificial', y: 1957, d: '1957' },
  { e: '🏙️', t: 'Inauguram Brasília', y: 1960, d: '1960' },
  { e: '🌕', t: 'Pessoas pisam na Lua pela primeira vez', y: 1969, d: '1969' },
  { e: '💻', t: 'Surgem os primeiros computadores pessoais', y: 1977, d: '1977' },
  { e: '📜', t: 'Escrevem a Constituição atual do Brasil', y: 1988, d: '1988' },
  { e: '🌐', t: 'A internet chega às casas no Brasil', y: 1995, d: '1995' },
  { e: '📱', t: 'Celulares com tela de toque se popularizam', y: 2007, d: '2007' },
];

function pickEvents(rng: () => number, n: number, gap: number): Ev[] {
  for (let t = 0; t < 30; t++) {
    const out: Ev[] = [];
    for (const e of shuffle(rng, EVENTOS)) {
      if (out.every((o) => Math.abs(o.y - e.y) >= gap)) out.push(e);
      if (out.length === n) return out.sort((a, b) => a.y - b.y);
    }
  }
  return [EVENTOS[0], EVENTOS[7], EVENTOS[27]].slice(0, n);
}

const PT = 'f2-mundo-povo-trocado';
const POVOS: Fact[] = [
  {
    k: 'antes-1500',
    q: 'Quem já vivia nas terras do Brasil antes de 1500?',
    a: 'Muitos povos indígenas',
    w: [['Imigrantes japoneses', PT], 'Ninguém', ['Os portugueses', PT]],
    hint: 'Os portugueses chegaram em 1500 e encontraram pessoas aqui.',
    ex: 'Antes de 1500 viviam aqui milhões de indígenas, de centenas de povos diferentes.',
  },
  {
    k: 'tupi',
    q: 'Palavras como pipoca, abacaxi e capivara vêm de qual língua?',
    a: 'Do tupi, uma língua indígena',
    w: [['De línguas africanas', PT], 'Do italiano', 'Do inglês'],
    hint: 'É a língua de povos que já viviam no litoral.',
    ex: 'Muitas palavras do nosso dia a dia vêm do tupi: pipoca, abacaxi, capivara, jabuticaba.',
  },
  {
    k: 'banto',
    q: 'Palavras como cafuné, caçula e moleque vieram de...',
    a: 'Línguas africanas',
    w: [['Do tupi', PT], 'Do alemão', 'Do japonês'],
    hint: 'São de povos trazidos de Angola e do Congo.',
    ex: 'Cafuné, caçula e moleque vêm de línguas bantas, da África.',
  },
  {
    k: 'capoeira',
    q: 'Quem criou a capoeira, que mistura luta, dança e música?',
    a: 'Africanos escravizados e seus descendentes no Brasil',
    w: [
      ['Imigrantes portugueses', PT],
      ['Imigrantes japoneses', PT],
    ],
    hint: 'Ela tem berimbau e atabaque.',
    ex: 'A capoeira foi criada no Brasil por africanos e seus descendentes, como forma de resistência.',
  },
  {
    k: 'rede',
    q: 'Dormir na rede e fazer farinha de mandioca são heranças de quem?',
    a: 'Dos povos indígenas',
    w: [
      ['Dos portugueses', PT],
      ['Dos imigrantes alemães', PT],
    ],
    hint: 'A mandioca já era plantada aqui antes de 1500.',
    ex: 'A rede, a mandioca, a tapioca e muitos conhecimentos da mata são heranças indígenas.',
  },
  {
    k: 'portugues',
    q: 'A língua portuguesa chegou ao Brasil com quem?',
    a: 'Com os colonizadores portugueses',
    w: [
      ['Com os povos indígenas', PT],
      ['Com os imigrantes italianos', PT],
    ],
    hint: 'O nome da língua dá a pista.',
    ex: 'O português veio de Portugal e se misturou com palavras indígenas e africanas.',
  },
  {
    k: 'quilombo',
    q: 'O que eram os quilombos?',
    a: 'Comunidades de pessoas que fugiam da escravidão',
    w: ['Fazendas de café', 'Aldeias de imigrantes europeus'],
    hint: 'O mais famoso foi Palmares.',
    ex: 'Nos quilombos, pessoas escravizadas que fugiam viviam livres e resistiam.',
  },
  {
    k: 'zumbi',
    q: 'Quem foi Zumbi dos Palmares?',
    a: 'Líder do Quilombo dos Palmares, símbolo de resistência',
    w: ['Um rei de Portugal', 'Um imigrante italiano'],
    hint: 'O dia da morte dele, 20 de novembro, virou data nacional.',
    ex: 'Zumbi liderou Palmares e lutou contra a escravidão; 20 de novembro é o Dia da Consciência Negra.',
  },
  {
    k: '20-nov',
    q: 'Em 20 de novembro se celebra o Dia Nacional de...',
    a: 'Zumbi e da Consciência Negra',
    w: ['Os Povos Indígenas', 'A Independência'],
    hint: 'Lembra um líder do Quilombo dos Palmares.',
    ex: 'O 20 de novembro homenageia Zumbi dos Palmares e a luta do povo negro.',
  },
  {
    k: 'aurea',
    q: 'A Lei Áurea, de 1888, acabou com o quê?',
    a: 'A escravidão no Brasil',
    w: ['A monarquia', 'O uso do português'],
    hint: 'Foi o último país das Américas a fazer isso.',
    ex: 'A Lei Áurea aboliu a escravidão em 1888; a monarquia acabou no ano seguinte.',
  },
  {
    k: 'japoneses',
    q: 'O primeiro navio de imigrantes japoneses chegou ao Brasil em que ano?',
    a: '1908',
    w: ['1500', '1822', '1960'],
    hint: 'Foi no começo do século 20, no navio Kasato Maru.',
    ex: 'Em 1908 chegou o Kasato Maru; hoje o Brasil tem a maior comunidade japonesa fora do Japão.',
  },
  {
    k: 'italianos',
    q: 'Muitos italianos e alemães vieram para o Brasil, a partir do século 19, para...',
    a: 'Trabalhar nas lavouras e nas cidades, sobretudo no Sul e no Sudeste',
    w: ['Fazer turismo e voltar', 'Fugir do calor da Europa'],
    hint: 'Eles foram trabalhar no café e em colônias no Sul.',
    ex: 'Imigrantes europeus trabalharam no café, abriram colônias no Sul e ajudaram a formar cidades.',
  },
  {
    k: 'esfiha',
    q: 'Esfiha e quibe chegaram ao Brasil com imigrantes...',
    a: 'Árabes (sírios e libaneses)',
    w: [
      ['Japoneses', PT],
      ['Alemães', PT],
    ],
    hint: 'Vieram do Oriente Médio.',
    ex: 'Sírios e libaneses trouxeram a esfiha, o quibe e muitas outras receitas.',
  },
  {
    k: 'acaraje',
    q: 'O acarajé, da Bahia, é uma herança de qual povo?',
    a: 'Dos povos africanos',
    w: [
      ['Dos povos indígenas', PT],
      ['Dos portugueses', PT],
    ],
    hint: 'É feito com feijão-fradinho e azeite de dendê.',
    ex: 'O acarajé veio da culinária africana e é patrimônio cultural do Brasil.',
  },
  {
    k: 'juninas',
    q: 'As festas juninas vieram para o Brasil com quem?',
    a: 'Com os portugueses',
    w: [
      ['Com os povos indígenas', PT],
      ['Com os japoneses', PT],
    ],
    hint: 'São festas de santos católicos.',
    ex: 'As festas juninas vieram de Portugal e ganharam milho, quadrilha e forró por aqui.',
  },
  {
    k: '19-abr',
    q: 'Em 19 de abril se celebra o Dia dos...',
    a: 'Povos Indígenas',
    w: ['Imigrantes', 'Bandeirantes'],
    hint: 'Homenageia os primeiros habitantes do Brasil.',
    ex: 'O 19 de abril é o Dia dos Povos Indígenas.',
  },
  {
    k: 'africanos',
    q: 'Como a maioria dos africanos chegou ao Brasil entre 1500 e 1850?',
    a: 'Trazidos à força para serem escravizados',
    w: ['Vieram passear', 'Vieram de avião'],
    hint: 'Foi uma grande injustiça da nossa história.',
    ex: 'Milhões de africanos foram trazidos à força e escravizados; eles resistiram e ajudaram a formar o Brasil.',
  },
];

export const linhaDoTempo: LearnGameDef = {
  id: 'linha-do-tempo',
  name: 'Linha do Tempo',
  howTo: 'Ponha invenções e fatos em ordem, do mais antigo ao mais recente.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'cidade',
  generate(level, rng, ctx) {
    if (level === 5) return quiz(rng, ctx, POVOS, { objective: 'soc-f2-povos-brasil', prefix: 'tempo:povo' });
    const [n, gap] = [
      [3, 100],
      [3, 300],
      [4, 60],
      [5, 25],
    ][level - 1];
    const evs = pickEvents(rng, n, gap);
    return {
      mold: 'order',
      key: `tempo:${level}:${evs.map((e) => EVENTOS.indexOf(e)).join('.')}`,
      objective: 'soc-f2-linha-tempo',
      prompt: 'Do mais antigo para o mais recente.',
      hint:
        level === 1
          ? 'Olhe os anos: o menor vem primeiro (a.C. é antes do ano 1).'
          : 'O que precisava existir antes para essa invenção acontecer?',
      explain: evs.map((e) => `${e.t} (${e.d})`).join(' → '),
      pieces: evs.map((e) => ({ emoji: e.e, text: level === 1 ? `${e.d}: ${e.t}` : e.t })),
    };
  },
};

// ------------------------------------------------------------------ Cidadão Guará

const BEM_COMUM: Fact[] = [
  {
    k: 'embalagem',
    q: 'Na praça, você terminou o lanche. O que fazer com a embalagem?',
    a: 'Jogar no lixo ou levar para casa',
    w: ['Deixar no banco', 'Esconder no canteiro'],
    hint: 'A praça é de todos.',
    ex: 'Lixo no lixo mantém a praça limpa para todos.',
  },
  {
    k: 'balanco',
    q: 'O balanço da praça quebrou. O que fazer?',
    a: 'Avisar um adulto para pedir o conserto à prefeitura',
    w: ['Brincar nele assim mesmo', 'Quebrar o resto'],
    hint: 'Quem cuida das praças da cidade?',
    ex: 'A prefeitura cuida das praças; avisar ajuda a consertar e evita acidentes.',
  },
  {
    k: 'onibus',
    q: 'No ônibus, entra uma senhora idosa e não há lugar. O que fazer?',
    a: 'Oferecer o seu lugar',
    w: ['Fingir que está dormindo', 'Pedir para ela esperar o próximo'],
    hint: 'Quem precisa mais do assento?',
    ex: 'Idosos, gestantes e pessoas com deficiência têm prioridade nos assentos.',
  },
  {
    k: 'biblioteca',
    q: 'Como cuidar dos livros da biblioteca da escola?',
    a: 'Devolver no prazo e sem rabiscar',
    w: ['Rabiscar as partes de que gostou', 'Ficar com o livro para sempre'],
    hint: 'Depois de você, outros vão ler.',
    ex: 'Os livros são de todos: cuidar deles deixa outras crianças lerem também.',
  },
  {
    k: 'pichacao',
    q: 'Você vê alguém pichando o muro da escola. O que fazer?',
    a: 'Contar a um adulto da escola',
    w: ['Ajudar a pichar', 'Rir e filmar'],
    hint: 'O muro foi pago com dinheiro de todos.',
    ex: 'Estragar o que é público prejudica todo mundo; os adultos podem resolver.',
  },
  {
    k: 'torneira',
    q: 'A torneira do banheiro da escola está pingando. O que fazer?',
    a: 'Fechar bem e avisar a escola',
    w: ['Deixar pingar', 'Abrir mais para ver'],
    hint: 'Água desperdiçada faz falta.',
    ex: 'Fechar e avisar evita desperdício de água.',
  },
  {
    k: 'fila',
    q: 'Na fila do lanche, um colega chegou depois de você. Onde ele fica?',
    a: 'No fim da fila',
    w: ['Na frente, se for amigo', 'Onde ele quiser'],
    hint: 'A fila é justa para todos.',
    ex: 'Respeitar a fila é tratar todos de forma igual.',
  },
  {
    k: 'rio',
    q: 'O rio da cidade tem muito lixo boiando. Quem pode ajudar?',
    a: 'Todo mundo: não jogando lixo e cobrando a prefeitura',
    w: ['Ninguém: o rio é de ninguém', 'Só os peixes'],
    hint: 'O rio é de todos, então...',
    ex: 'O que é público é responsabilidade de todos: cidadãos e governo.',
  },
  {
    k: 'faixa',
    q: 'Para que servem a faixa de pedestres e o semáforo?',
    a: 'Para atravessar a rua com segurança',
    w: ['Para enfeitar a rua', 'Só para os carros'],
    hint: 'Eles organizam quem passa e quando.',
    ex: 'Atravessar na faixa e com o sinal verde para pedestres é mais seguro.',
  },
  {
    k: 'coco',
    q: 'O cachorro fez cocô na calçada durante o passeio. O que o dono faz?',
    a: 'Recolhe com um saquinho',
    w: ['Deixa lá, a chuva leva', 'Empurra para a rua'],
    hint: 'A calçada é caminho de todos.',
    ex: 'Recolher o cocô do cachorro é cuidar do espaço de todos.',
  },
];

const DIREITOS: { t: string; e: string }[] = [
  { t: 'Ter vaga na escola', e: '🏫' },
  { t: 'Ser atendido no posto de saúde', e: '🏥' },
  { t: 'Brincar e descansar', e: '🪁' },
  { t: 'Ter um nome e uma certidão', e: '📄' },
  { t: 'Ser protegido de violência', e: '🛡️' },
  { t: 'Ter comida e moradia', e: '🏠' },
  { t: 'Dar a sua opinião', e: '💬' },
  { t: 'Ter uma família que cuide', e: '👨‍👩‍👧' },
];
const DEVERES: { t: string; e: string }[] = [
  { t: 'Respeitar os colegas', e: '🤝' },
  { t: 'Cuidar do material da escola', e: '✏️' },
  { t: 'Fazer as tarefas', e: '📚' },
  { t: 'Jogar lixo no lixo', e: '🗑️' },
  { t: 'Seguir as regras combinadas', e: '📋' },
  { t: 'Ajudar nas tarefas de casa', e: '🧹' },
  { t: 'Cuidar dos espaços públicos', e: '🌳' },
  { t: 'Respeitar as diferenças', e: '🌈' },
];

const SITUACOES: Fact[] = [
  {
    k: 'trabalho',
    q: 'Uma criança vende balas no sinal em vez de ir à escola. Que direito falta a ela?',
    a: 'O direito de estudar e de brincar',
    w: ['O direito de dirigir', 'Nenhum direito'],
    hint: 'Criança pode trabalhar no lugar de estudar?',
    ex: 'No Brasil o trabalho infantil é proibido: criança tem direito a estudar e brincar.',
  },
  {
    k: 'racismo',
    q: 'Um colega é zoado por causa da cor da pele. Isso é...',
    a: 'Racismo, que é crime no Brasil',
    w: ['Uma brincadeira normal', 'Problema só dele'],
    hint: 'Todas as pessoas merecem respeito.',
    ex: 'Ofender alguém pela cor da pele é racismo, e a lei pune.',
  },
  {
    k: 'rampa',
    q: 'Um colega que usa cadeira de rodas não consegue entrar na sala. O que falta?',
    a: 'Acessibilidade, como uma rampa',
    w: ['Ele ficar em casa', 'Nada, ele que se vire'],
    hint: 'A escola precisa ser para todos.',
    ex: 'Pessoas com deficiência têm direito a lugares acessíveis.',
  },
  {
    k: 'votar-jogo',
    q: 'Na hora de escolher o jogo do recreio, a turma não concorda. O que fazer?',
    a: 'Votar ou combinar a vez de cada um',
    w: ['O mais forte escolhe', 'Ninguém brinca'],
    hint: 'Um jeito justo dá voz a todos.',
    ex: 'Votar e revezar são jeitos democráticos de decidir.',
  },
  {
    k: 'conselho',
    q: 'Se uma criança sofre maus-tratos, a quem se pode pedir ajuda?',
    a: 'Ao Conselho Tutelar ou ao Disque 100',
    w: ['A ninguém: é segredo', 'Só aos colegas'],
    hint: 'Existe um órgão só para proteger crianças.',
    ex: 'O Conselho Tutelar e o Disque 100 protegem os direitos das crianças.',
  },
  {
    k: 'iguais',
    q: 'Todas as crianças têm os mesmos direitos?',
    a: 'Sim, não importa a cor, a religião ou de onde vêm',
    w: [['Não, só as que tiram notas boas', 'f2-mundo-direito-dever'], 'Só as que moram na cidade'],
    hint: 'Direito não precisa ser conquistado com nota.',
    ex: 'Os direitos valem para todas as crianças, sem exceção.',
  },
  {
    k: 'leitura',
    q: 'Um colega lê devagar e alguém ri dele. O que fazer?',
    a: 'Defender o colega: cada um aprende no seu tempo',
    w: ['Rir também', 'Mudar de lugar'],
    hint: 'Como você se sentiria no lugar dele?',
    ex: 'Respeitar o tempo de cada um faz a turma toda aprender melhor.',
  },
  {
    k: 'eca',
    q: 'Que lei garante os direitos das crianças e adolescentes no Brasil?',
    a: 'O Estatuto da Criança e do Adolescente (ECA)',
    w: ['A Lei Áurea', 'O Código de Trânsito'],
    hint: 'A sigla tem três letras.',
    ex: 'O ECA, de 1990, garante direitos como educação, saúde, lazer e proteção.',
  },
  {
    k: 'escola-dever',
    q: 'Estudar é só um direito ou também um dever?',
    a: 'Os dois: a criança tem direito à escola e o dever de se esforçar',
    w: [['Só um direito: fazer a tarefa é opcional', 'f2-mundo-direito-dever'], 'Só um dever'],
    hint: 'A escola é garantida para você, e você faz a sua parte.',
    ex: 'Direitos e deveres andam juntos: o direito à escola vem com o dever de participar.',
  },
];

const PODER_PUBLICO: Fact[] = [
  {
    k: 'prefeitura',
    q: 'Quem cuida da coleta de lixo, das praças e das escolas da cidade?',
    a: 'A prefeitura',
    w: ['O presidente da República', 'Os vizinhos'],
    hint: 'É o governo do município.',
    ex: 'A prefeitura, comandada pelo prefeito, cuida dos serviços da cidade.',
  },
  {
    k: 'vereadores',
    q: 'Quem faz as leis da cidade?',
    a: 'Os vereadores, na câmara municipal',
    w: ['O prefeito sozinho', 'O diretor da escola'],
    hint: 'Eles são eleitos e se reúnem na câmara.',
    ex: 'Os vereadores criam as leis do município e fiscalizam a prefeitura.',
  },
  {
    k: '193',
    q: 'Para chamar os bombeiros, que número se liga?',
    a: '193',
    w: ['190', '192'],
    hint: 'É o número que termina em 3.',
    ex: 'Bombeiros: 193. Polícia Militar: 190. SAMU (ambulância): 192.',
  },
  {
    k: '192',
    q: 'Para chamar a ambulância do SAMU, que número se liga?',
    a: '192',
    w: ['190', '193'],
    hint: 'É o número que termina em 2.',
    ex: 'SAMU: 192. Polícia Militar: 190. Bombeiros: 193.',
  },
  {
    k: '190',
    q: 'Para chamar a Polícia Militar, que número se liga?',
    a: '190',
    w: ['192', '193'],
    hint: 'É o número que termina em 0.',
    ex: 'Polícia Militar: 190. SAMU: 192. Bombeiros: 193.',
  },
  {
    k: 'eleicao',
    q: 'Quem escolhe o prefeito e os vereadores?',
    a: 'Os eleitores, pelo voto',
    w: ['O presidente', 'Eles mesmos'],
    hint: 'Acontece numa eleição.',
    ex: 'Na democracia, a população escolhe os governantes pelo voto.',
  },
  {
    k: 'idade-voto',
    q: 'A partir de que idade o brasileiro pode votar?',
    a: '16 anos',
    w: ['12 anos', '21 anos', '30 anos'],
    hint: 'É antes dos 18, que é quando o voto passa a ser obrigatório.',
    ex: 'Pode votar a partir dos 16; dos 18 aos 70 o voto é obrigatório.',
  },
  {
    k: 'impostos',
    q: 'De onde vem o dinheiro que a prefeitura usa para fazer escolas e postos?',
    a: 'Dos impostos pagos pela população',
    w: ['Da fábrica de dinheiro da prefeitura', 'Do bolso do prefeito'],
    hint: 'Todo mundo contribui, inclusive ao comprar coisas.',
    ex: 'Os impostos pagam os serviços públicos: por isso o que é público é de todos.',
  },
  {
    k: 'governador',
    q: 'Quem governa o estado?',
    a: 'O governador',
    w: ['O prefeito', 'O vereador'],
    hint: 'Cada estado tem um, eleito pelo voto.',
    ex: 'O município tem prefeito; o estado, governador; o país, presidente.',
  },
];

export const cidadaoGuara: LearnGameDef = {
  id: 'cidadao-guara',
  name: 'Cidadão Guará',
  howTo: 'Decida como cuidar do que é de todos e descubra direitos e deveres.',
  levels: 4,
  rounds: 8,
  timed: true,
  scene: 'cidade',
  generate(level, rng, ctx): Item {
    if (level === 1) return quiz(rng, ctx, BEM_COMUM, { objective: 'soc-f2-bem-comum', prefix: 'cid:bem' });
    if (level === 2) {
      const d = sample(rng, DIREITOS, 3);
      const v = sample(rng, DEVERES, 3);
      const things = shuffle(rng, [
        ...d.map((x) => ({ text: x.t, emoji: x.e, bin: 0 })),
        ...v.map((x) => ({ text: x.t, emoji: x.e, bin: 1 })),
      ]);
      return {
        mold: 'sort',
        key: `cid:dd:${d
          .map((x) => DIREITOS.indexOf(x))
          .sort()
          .join('')}:${v
          .map((x) => DEVERES.indexOf(x))
          .sort()
          .join('')}`,
        objective: 'soc-f2-direitos-deveres',
        prompt: 'É um direito ou um dever da criança?',
        hint: 'Direito é o que você deve receber; dever é o que você faz pelos outros.',
        bins: [
          { text: 'Direito', emoji: '🎁' },
          { text: 'Dever', emoji: '🤝' },
        ],
        things,
      };
    }
    if (level === 3)
      return quiz(rng, ctx, SITUACOES, { objective: 'soc-f2-direitos-deveres', prefix: 'cid:sit' });
    return quiz(rng, ctx, PODER_PUBLICO, { objective: 'soc-f2-bem-comum', prefix: 'cid:pub' });
  },
};
