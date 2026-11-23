// Atenção e emoções (8–10 anos): Foco Total, Plano do Dia, No Lugar do Outro e Internet Segura.
import { choices, int, numberChoices, pick, sample, shuffle } from '../../gen';
import type { ChoiceItem, Item, LearnGameDef, Option, Visual } from '../../types';
import { type Fact, fresh, quiz, sampleInOrder } from './quiz';

// ------------------------------------------------------------------ Foco Total

/** Alvo e distrações: fáceis (bem diferentes) e difíceis (parecidas). */
const FOCO_FACIL: [string, string[]][] = [
  ['🦋', ['🐞', '🐝', '🌼']],
  ['⭐', ['🌙', '☁️', '🪐']],
  ['🐟', ['🐢', '🦀', '🐚']],
  ['🍎', ['🍌', '🍇', '🥕']],
  ['🚗', ['🚲', '✈️', '⛵']],
  ['🐸', ['🐦', '🐭', '🐌']],
  ['⚽', ['🎈', '🪁', '🧸']],
];
const FOCO_DIFICIL: [string, string[]][] = [
  ['🐟', ['🐠', '🐡']],
  ['🌲', ['🌳', '🌴']],
  ['🐶', ['🐺', '🦊']],
  ['🍊', ['🍑', '🍋']],
  ['🐝', ['🪲', '🪰']],
  ['🐄', ['🐂', '🐃']],
  ['🦆', ['🐥', '🐤']],
  ['🌕', ['🌖', '🌔']],
];
/** Pares para "ache o diferente" (forma diferente, não só a cor). */
const DIF_FACIL: [string, string][] = [
  ['🐶', '🐱'],
  ['⬆️', '⬇️'],
  ['🌙', '⭐'],
  ['🌲', '🌳'],
  ['🐟', '🐠'],
  ['🙂', '🙃'],
  ['🔺', '🔻'],
  ['🍐', '🍎'],
];
const DIF_DIFICIL: [string, string][] = [
  ['b', 'd'],
  ['p', 'q'],
  ['6', '9'],
  ['E', 'F'],
  ['M', 'N'],
  ['😀', '😃'],
  ['🕐', '🕜'],
  ['➡️', '↗️'],
  ['O', 'Q'],
  ['🐄', '🐂'],
];

function sceneOf(rng: () => number, items: string[]): Visual {
  const cols = 6;
  const rows = Math.ceil(items.length / cols) + 1;
  const cells = sample(
    rng,
    Array.from({ length: cols * rows }, (_, i) => i),
    items.length,
  );
  return {
    kind: 'scene',
    items: items.map((e, i) => ({
      e,
      x: 9 + ((cells[i] % cols) * 82) / (cols - 1) + (rng() - 0.5) * 5,
      y: 12 + (Math.floor(cells[i] / cols) * 76) / Math.max(1, rows - 1) + (rng() - 0.5) * 5,
      s: 0.7,
      flip: rng() < 0.3,
    })),
  };
}

function focoContar(rng: () => number, hard: boolean, flash: boolean): ChoiceItem {
  const [alvo, outros] = pick(rng, hard ? FOCO_DIFICIL : FOCO_FACIL);
  const n = int(rng, 2, hard ? 7 : 5);
  const extra = int(rng, hard ? 7 : 4, hard ? 11 : 7);
  const items = shuffle(rng, [
    ...Array<string>(n).fill(alvo),
    ...Array.from({ length: extra }, () => pick(rng, outros)),
  ]);
  const { options, answer } = numberChoices(rng, n, {
    min: 0,
    max: 30,
    total: 4,
    extra: [
      { value: n + extra, error: 'f2-mundo-distraido' },
      { value: n + 1, error: 'vizinho' },
      { value: n - 1, error: 'vizinho' },
    ].filter((e) => e.value >= 0),
  });
  return {
    mold: 'choice',
    key: `foco:${flash ? 'flash' : hard ? 'dif' : 'fac'}:${alvo}:${n}:${extra}`,
    objective: 'ate-f2-foco',
    prompt: flash ? `Olhe bem! Quantos ${alvo} havia?` : `Quantos ${alvo} tem aqui? Só eles!`,
    visual: sceneOf(rng, items),
    flashMs: flash ? 3500 : undefined,
    hint: flash
      ? 'Antes de sumir, conte só o alvo, em linhas, da esquerda para a direita.'
      : `Diga baixinho "${alvo}" e conte só quando achar um igual.`,
    explain: `Eram ${n} ${alvo}; as outras ${extra} figuras eram distrações.`,
    options,
    answer,
  };
}

function focoDiferente(rng: () => number, hard: boolean): ChoiceItem {
  const [base, odd] = shuffle(rng, pick(rng, hard ? DIF_DIFICIL : DIF_FACIL));
  const size = hard ? 5 : 4;
  const at = int(rng, 0, size * size - 1);
  const marks = Array.from({ length: size * size }, (_, i) => ({
    c: i % size,
    r: Math.floor(i / size),
    text: i === at ? odd : base,
  }));
  const L = 'ABCDE';
  const name = (i: number) => `${L[i % size]}${Math.floor(i / size) + 1}`;
  const others = shuffle(
    rng,
    Array.from({ length: size * size }, (_, i) => i).filter((i) => i !== at),
  );
  // um distrator vizinho do diferente (olhou rápido) e outro qualquer
  const near = others.filter(
    (i) => Math.abs((i % size) - (at % size)) + Math.abs(Math.floor(i / size) - Math.floor(at / size)) === 1,
  );
  const wrong: Option[] = [
    ...near.slice(0, 1).map((i) => ({ text: name(i), error: 'vizinho' })),
    ...others.slice(0, 3).map((i) => ({ text: name(i), error: 'chute' })),
  ];
  const { options, answer } = choices(rng, { text: name(at) }, wrong, 3);
  return {
    mold: 'choice',
    key: `foco:dif${hard ? 2 : 1}:${base}${odd}:${name(at)}`,
    objective: 'ate-f2-foco',
    prompt: 'Uma figura é diferente. Em que casa ela está?',
    visual: { kind: 'coords', cols: size, rows: size, marks },
    hint: 'Percorra linha por linha, devagar, comparando com a vizinha.',
    explain: `O diferente (${odd}) está em ${name(at)}.`,
    options,
    answer,
  };
}

function focoLembrar(rng: () => number): ChoiceItem {
  const pool = [...new Set(FOCO_FACIL.flatMap(([a, o]) => [a, ...o]))];
  const shown = sample(rng, pool, 6);
  const right = pick(rng, shown);
  const absent = sample(
    rng,
    pool.filter((e) => !shown.includes(e)),
    3,
  );
  const ask = rng() < 0.5;
  const { options, answer } = ask
    ? choices(
        rng,
        { emoji: right },
        absent.map((e) => ({ emoji: e, error: 'f2-mundo-distraido' })),
        4,
      )
    : choices(
        rng,
        { emoji: absent[0] },
        shown.slice(0, 3).map((e) => ({ emoji: e, error: 'f2-mundo-distraido' })),
        4,
      );
  return {
    mold: 'choice',
    key: `foco:mem:${ask ? 'sim' : 'nao'}:${[...shown].sort().join('')}`,
    objective: 'ate-f2-foco',
    prompt: ask
      ? 'Olhe bem! Qual destas figuras estava na cena?'
      : 'Olhe bem! Qual destas NÃO estava na cena?',
    visual: sceneOf(rng, shown),
    flashMs: 4000,
    hint: 'Diga o nome de cada figura em voz alta enquanto olha: ajuda a lembrar.',
    explain: `Na cena estavam: ${shown.join(' ')}.`,
    options,
    answer,
  };
}

export const focoTotal: LearnGameDef = {
  id: 'foco-total',
  name: 'Foco Total',
  howTo: 'Ache só o que se pede e não caia nas distrações.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'ceu',
  generate(level, rng): Item {
    if (level === 1) return focoContar(rng, false, false);
    if (level === 2) return focoDiferente(rng, false);
    if (level === 3) return focoContar(rng, true, false);
    if (level === 4) return rng() < 0.5 ? focoContar(rng, false, true) : focoLembrar(rng);
    return focoDiferente(rng, true);
  },
};

// ------------------------------------------------------------------ Plano do Dia

const ROTINAS: string[][] = [
  [
    '📖 Ler a receita',
    '🥚 Separar os ingredientes',
    '🥣 Misturar a massa',
    '🔥 Assar no forno',
    '🍰 Esfriar e cortar',
  ],
  ['🕳️ Fazer um buraco na terra', '🌰 Pôr a semente', '🟫 Cobrir com terra', '💧 Regar', '🌱 Esperar brotar'],
  ['🪥 Pegar a escova', '🧴 Pôr a pasta', '🦷 Escovar os dentes', '💧 Enxaguar a boca', '🧽 Lavar a escova'],
  [
    '📚 Abrir o caderno',
    '👀 Ler o enunciado',
    '✏️ Fazer a tarefa',
    '✅ Conferir as respostas',
    '🎒 Guardar na mochila',
  ],
  [
    '✍️ Escrever a carta',
    '✉️ Pôr no envelope',
    '🏷️ Escrever o endereço e colar o selo',
    '📮 Pôr na caixa do correio',
    '📬 A carta chega',
  ],
  ['🧼 Lavar as mãos', '🍞 Pegar o pão', '🧀 Pôr o recheio', '🥪 Fechar o sanduíche', '😋 Comer'],
  ['⏰ Acordar', '🚿 Tomar banho', '👕 Vestir a roupa', '🎒 Pegar a mochila', '🏫 Chegar à escola'],
];
const ATIVIDADES = [
  '🏊 Natação',
  '🦷 Dentista',
  '⚽ Futebol',
  '👵 Visita à vó',
  '📚 Biblioteca',
  '🎹 Aula de música',
  '🛒 Feira',
  '🎬 Cinema',
  '🎨 Aula de pintura',
  '🍽️ Almoço',
  '🐶 Passear com o cão',
];
const hhmm = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;

const TAREFAS: { t: string; m: number }[] = [
  { t: '🚿 Banho', m: 10 },
  { t: '🥣 Café da manhã', m: 15 },
  { t: '🛏️ Arrumar a cama', m: 5 },
  { t: '📖 Ler um capítulo', m: 20 },
  { t: '✏️ Lição de casa', m: 30 },
  { t: '🧸 Guardar os brinquedos', m: 10 },
  { t: '🪴 Regar as plantas', m: 5 },
  { t: '🐶 Passear com o cão', m: 20 },
  { t: '🎨 Terminar o desenho', m: 25 },
];

const PRIORIDADES: Fact[] = [
  {
    k: 'prova',
    q: 'Amanhã tem prova e hoje você quer jogar. O que fazer primeiro?',
    a: 'Estudar um pouco e depois jogar',
    w: ['Jogar até tarde e estudar de manhã', 'Não estudar'],
    hint: 'O que tem prazo mais perto?',
    ex: 'Primeiro o que é importante e tem prazo; depois, o lazer, sem culpa.',
  },
  {
    k: 'onibus',
    q: 'Faltam 10 minutos para o ônibus e você ainda está de pijama. O que fazer?',
    a: 'Trocar de roupa e pegar a mochila',
    w: ['Começar um desenho', 'Arrumar a coleção de figurinhas'],
    hint: 'O que não pode esperar?',
    ex: 'Com pouco tempo, faça só o essencial para sair.',
  },
  {
    k: 'trabalho-grande',
    q: 'Um trabalho grande é para daqui a uma semana. Qual o melhor plano?',
    a: 'Dividir em partes e fazer um pouco a cada dia',
    w: ['Fazer tudo na última noite', 'Esperar alguém fazer'],
    hint: 'Pedaços pequenos são mais fáceis.',
    ex: 'Dividir em partes e espalhar pelos dias evita correria e deixa o trabalho melhor.',
  },
  {
    k: 'plantas',
    q: 'Só dá tempo de uma coisa antes de sair: arrumar o quarto ou regar a planta que está murchando.',
    a: 'Regar a planta',
    w: ['Arrumar o quarto', 'Nenhuma das duas'],
    hint: 'Qual das duas não pode esperar?',
    ex: 'A planta murchando é urgente; o quarto pode ser arrumado na volta.',
  },
  {
    k: 'lista',
    q: 'Na sua lista de tarefas, o que fazer primeiro?',
    a: 'O que tem prazo para hoje',
    w: ['O mais divertido', 'O que está no fim da lista'],
    hint: 'Olhe as datas.',
    ex: 'Comece pelo que vence primeiro.',
  },
  {
    k: 'esqueceu',
    q: 'Você esqueceu a lição e já é hora de dormir. O que fazer?',
    a: 'Contar a um adulto e combinar quando fazer',
    w: ['Fingir que não tinha lição', 'Ficar acordado até muito tarde escondido'],
    hint: 'Ser sincero ajuda a resolver.',
    ex: 'Contar e combinar um horário (por exemplo, cedo de manhã) resolve sem perder o sono.',
  },
  {
    k: 'agenda',
    q: 'O que ajuda a não esquecer as tarefas da semana?',
    a: 'Escrever numa lista ou agenda',
    w: ['Confiar só na memória', 'Pedir para os colegas lembrarem'],
    hint: 'O que fica escrito não some da cabeça.',
    ex: 'Uma lista ou agenda deixa tudo à vista.',
  },
  {
    k: 'video',
    q: 'Você tem 30 minutos: lição de 20 minutos e um vídeo de 25 minutos. O que fazer?',
    a: 'Fazer a lição e deixar o vídeo para depois',
    w: [
      ['Ver o vídeo e depois a lição', 'f2-mundo-tempo-nao-cabe'],
      ['Fazer os dois agora', 'f2-mundo-tempo-nao-cabe'],
    ],
    hint: '20 + 25 cabe em 30?',
    ex: '20 + 25 = 45 minutos: não cabe. A lição vem primeiro.',
  },
];

export const planoDoDia: LearnGameDef = {
  id: 'plano-do-dia',
  name: 'Plano do Dia',
  howTo: 'Ponha as tarefas em ordem, calcule os horários e veja o que cabe no tempo.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    if (level === 1) {
      const i = int(rng, 0, ROTINAS.length - 1);
      const steps = sampleInOrder(rng, ROTINAS[i], 4);
      return {
        mold: 'order',
        key: `plano:rot:${i}:${steps.map((s) => ROTINAS[i].indexOf(s)).join('')}`,
        objective: 'ate-f2-tempo',
        prompt: 'Ponha os passos na ordem certa.',
        hint: 'O que precisa estar pronto antes de cada passo?',
        explain: steps.join(' → '),
        pieces: steps.map((t) => ({ text: t })),
      };
    }
    if (level === 2) {
      const acts = sample(rng, ATIVIDADES, 4);
      const times: number[] = [];
      for (let t = 0; times.length < 4 && t < 200; t++) {
        const m = int(rng, 32, 79) * 15; // 8h00 a 19h45
        if (times.every((x) => Math.abs(x - m) >= 30)) times.push(m);
      }
      const plan = acts.map((a, i) => ({ a, m: times[i] })).sort((x, y) => x.m - y.m);
      return {
        mold: 'order',
        key: `plano:hora:${plan.map((p) => `${ATIVIDADES.indexOf(p.a)}-${p.m}`).join('.')}`,
        objective: 'ate-f2-tempo',
        prompt: 'Monte a agenda do dia pelo horário.',
        hint: 'Compare primeiro as horas; se forem iguais, os minutos.',
        explain: plan.map((p) => `${hhmm(p.m)} ${p.a}`).join(' → '),
        pieces: plan.map((p) => ({ text: `${hhmm(p.m)} · ${p.a}` })),
      };
    }
    if (level === 3) {
      const start = int(rng, 7 * 12, 18 * 12) * 5;
      const dur = pick(rng, [20, 25, 30, 35, 40, 45, 50, 55, 70, 75, 90]);
      const end = start + dur;
      const wrong: Option[] = [];
      const naive = (start % 60) + dur;
      if (naive >= 60 && naive < 100 && dur < 60)
        wrong.push({ text: `${Math.floor(start / 60)}h${naive}`, error: 'f2-mundo-hora-centena' });
      wrong.push(
        { text: hhmm(end + 60) },
        { text: hhmm(end - 10), error: 'vizinho' },
        { text: hhmm(end + 10), error: 'vizinho' },
      );
      const what = pick(rng, ['O filme', 'O jogo', 'A aula', 'O passeio', 'A festa', 'A viagem']);
      const { options, answer } = choices(rng, { text: hhmm(end) }, wrong, 3);
      return {
        mold: 'choice',
        key: `plano:fim:${start}:${dur}`,
        objective: 'ate-f2-tempo',
        prompt: `${what} começa às ${hhmm(start)} e dura ${dur} minutos. Que horas termina?`,
        visual: { kind: 'clock', h: Math.floor(start / 60) % 12, m: start % 60 },
        hint: 'Complete primeiro até a hora cheia; uma hora tem 60 minutos.',
        explain: `${hhmm(start)} + ${dur} min = ${hhmm(end)}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const limit = pick(rng, [30, 35, 40, 45, 50]);
      for (let t = 0; t < 100; t++) {
        const pairs: [number, number][] = [];
        for (let a = 0; a < TAREFAS.length; a++)
          for (let b = a + 1; b < TAREFAS.length; b++) pairs.push([a, b]);
        const sum = (p: [number, number]) => TAREFAS[p[0]].m + TAREFAS[p[1]].m;
        const fits = pairs.filter((p) => sum(p) <= limit && sum(p) >= limit - 15);
        const over = pairs.filter((p) => sum(p) > limit && sum(p) <= limit + 20);
        if (!fits.length || over.length < 2) continue;
        const right = pick(rng, fits);
        const label = (p: [number, number]) =>
          `${TAREFAS[p[0]].t} (${TAREFAS[p[0]].m} min) + ${TAREFAS[p[1]].t} (${TAREFAS[p[1]].m} min)`;
        const { options, answer } = choices(
          rng,
          { text: label(right) },
          sample(rng, over, 2).map((p) => ({ text: label(p), error: 'f2-mundo-tempo-nao-cabe' })),
          3,
        );
        return {
          mold: 'choice',
          key: `plano:cabe:${limit}:${right.join('-')}`,
          objective: 'ate-f2-tempo',
          prompt: `Você tem ${limit} minutos. Qual plano cabe nesse tempo?`,
          hint: 'Some os minutos de cada plano e compare com o tempo que você tem.',
          explain: `${TAREFAS[right[0]].m} + ${TAREFAS[right[1]].m} = ${sum(right)} minutos: cabe em ${limit}.`,
          options,
          answer,
        };
      }
    }
    return quiz(rng, ctx, PRIORIDADES, { objective: 'ate-f2-prioridades', prefix: 'plano:prio' });
  },
};

// ------------------------------------------------------------------ No Lugar do Outro

const RV = 'f2-mundo-revidar';
const SL = 'f2-mundo-so-o-meu-lado';
type Story = {
  k: string;
  s: string;
  feel: { who: string; a: string };
  why: { q: string; a: string; w: [string, string?][] };
  fix: { a: string; w: [string, string?][] };
};
/** Sentimentos que não combinam com as situações (distratores claros). */
const FEEL_WRONG = ['😊 Alegre', '😆 Achando graça', '😌 Tranquilo', '😎 Orgulhoso', '😴 Com sono'];
const HISTORIAS: Story[] = [
  {
    k: 'bola',
    s: 'Caio pegou a bola de Ana sem pedir e saiu correndo.',
    feel: { who: 'Ana', a: '😠 Irritada' },
    why: {
      q: 'Por que Caio pode ter feito isso?',
      a: 'Queria muito brincar e não pensou em pedir',
      w: [
        ['Porque odeia a Ana', SL],
        ['Porque a bola era dele', SL],
      ],
    },
    fix: {
      a: 'Ana pede a bola com calma e os dois combinam de jogar juntos',
      w: [
        ['Ana empurra o Caio', RV],
        ['Ana nunca mais fala com ninguém', SL],
      ],
    },
  },
  {
    k: 'time',
    s: 'Bia não foi escolhida para nenhum time no recreio.',
    feel: { who: 'Bia', a: '😢 Triste e deixada de lado' },
    why: {
      q: 'O que a turma pode não ter percebido?',
      a: 'Que a Bia ficou sozinha esperando',
      w: [
        ['Que a Bia não gosta de jogar', SL],
        ['Nada: ela que escolha outro dia', SL],
      ],
    },
    fix: {
      a: 'Chamar a Bia e sortear os times da próxima vez',
      w: [
        ['Rir de quem sobrou', RV],
        ['Deixar como está', SL],
      ],
    },
  },
  {
    k: 'suco',
    s: 'Davi derrubou suco no desenho da Lia sem querer.',
    feel: { who: 'Lia', a: '😟 Chateada' },
    why: {
      q: 'Como Davi pode estar se sentindo?',
      a: '😳 Envergonhado e preocupado',
      w: [
        ['😆 Achando graça', SL],
        ['😌 Tranquilo, nem ligou', SL],
      ],
    },
    fix: {
      a: 'Davi pede desculpas e ajuda a Lia a fazer outro desenho',
      w: [
        ['Lia rasga o desenho do Davi', RV],
        ['Davi finge que não foi ele', SL],
      ],
    },
  },
  {
    k: 'riu',
    s: 'Theo ganhou o jogo e ficou rindo alto de Maya, que perdeu.',
    feel: { who: 'Maya', a: '😞 Frustrada e magoada' },
    why: {
      q: 'Por que Theo riu?',
      a: 'Estava empolgado e não pensou em como Maya se sentia',
      w: [
        ['Porque Maya é chata', SL],
        ['Porque quem perde merece', SL],
      ],
    },
    fix: {
      a: 'Theo diz "boa partida" e chama a Maya para jogar de novo',
      w: [
        ['Maya joga as peças no Theo', RV],
        ['Theo continua rindo', SL],
      ],
    },
  },
  {
    k: 'livro',
    s: 'Iara e Kauã querem o mesmo livro da biblioteca.',
    feel: { who: 'Kauã', a: '😟 Ansioso para ler' },
    why: {
      q: 'O que os dois têm em comum?',
      a: 'Os dois gostam muito daquela história',
      w: [
        ['Os dois querem brigar', SL],
        ['Nenhum deles gosta de ler', SL],
      ],
    },
    fix: {
      a: 'Um lê primeiro e passa para o outro, ou leem juntos',
      w: [
        ['Puxar o livro com força', RV],
        ['Esconder o livro na estante', SL],
      ],
    },
  },
  {
    k: 'lancheira',
    s: 'Rafa disse que a lancheira de Zoe é "de bebê".',
    feel: { who: 'Zoe', a: '😔 Magoada' },
    why: {
      q: 'Por que Rafa pode ter dito isso?',
      a: 'Queria parecer engraçado e não viu que magoava',
      w: [
        ['Porque Zoe é bebê mesmo', SL],
        ['Porque a lancheira é dele', SL],
      ],
    },
    fix: {
      a: 'Zoe diz que não gostou e Rafa pede desculpas',
      w: [
        ['Zoe xinga a lancheira do Rafa', RV],
        ['Zoe joga a lancheira fora', SL],
      ],
    },
  },
  {
    k: 'fila',
    s: 'Na fila do bebedouro, Juca passou na frente de Ana.',
    feel: { who: 'Ana', a: '😤 Irritada' },
    why: {
      q: 'O que pode ter acontecido com o Juca?',
      a: 'Estava com muita sede e não viu a fila',
      w: [
        ['Quer provocar a Ana de propósito, com certeza', SL],
        ['Acha que é melhor que todos', SL],
      ],
    },
    fix: {
      a: 'Ana avisa com calma: "a fila começa aqui atrás"',
      w: [
        ['Ana empurra o Juca', RV],
        ['Ana desiste de beber água', SL],
      ],
    },
  },
  {
    k: 'nova',
    s: 'Lia chegou nova na escola e não conhece ninguém.',
    feel: { who: 'Lia', a: '😟 Insegura e sozinha' },
    why: {
      q: 'Por que Lia fica quieta no recreio?',
      a: 'Ainda não conhece ninguém e tem vergonha',
      w: [
        ['Porque não gosta da turma', SL],
        ['Porque é metida', SL],
      ],
    },
    fix: {
      a: 'Apresentar a turma e chamar a Lia para o lanche',
      w: [
        ['Esperar ela se virar sozinha', SL],
        ['Cochichar sobre ela', RV],
      ],
    },
  },
  {
    k: 'segredo',
    s: 'Caio contou para a turma um segredo da Bia.',
    feel: { who: 'Bia', a: '😢 Traída e triste' },
    why: {
      q: 'O que Caio não pensou antes de contar?',
      a: 'Que a Bia confiou nele e ia se sentir exposta',
      w: [
        ['Que segredo é para contar mesmo', SL],
        ['Que a Bia nem ia ligar', SL],
      ],
    },
    fix: {
      a: 'Bia conta como se sentiu; Caio pede desculpas e não repete',
      w: [
        ['Bia espalha um segredo do Caio', RV],
        ['Bia guarda a raiva para sempre', SL],
      ],
    },
  },
  {
    k: 'lapis',
    s: 'Maya não quer emprestar o lápis novo para Theo.',
    feel: { who: 'Theo', a: '😕 Desapontado' },
    why: {
      q: 'Por que Maya pode não querer emprestar?',
      a: 'Tem medo de que o lápis quebre ou se perca',
      w: [
        ['Porque é egoísta e pronto', SL],
        ['Porque não gosta do Theo', SL],
      ],
    },
    fix: {
      a: 'Theo promete cuidado e devolver logo; ou pede outro lápis',
      w: [
        ['Theo pega o lápis escondido', RV],
        ['Theo diz que nunca mais empresta nada', SL],
      ],
    },
  },
  {
    k: 'grupo',
    s: 'No trabalho em grupo, Kauã e Iara querem fazer a mesma parte.',
    feel: { who: 'Iara', a: '😤 Frustrada' },
    why: {
      q: 'Por que os dois querem a mesma parte?',
      a: 'Os dois gostam daquela tarefa',
      w: [
        ['Porque um quer atrapalhar o outro', SL],
        ['Porque não querem fazer nada', SL],
      ],
    },
    fix: {
      a: 'Dividir a parte ou revezar, e ouvir as ideias dos dois',
      w: [
        ['Quem gritar mais alto fica com ela', RV],
        ['Cada um faz o trabalho sozinho', SL],
      ],
    },
  },
  {
    k: 'quieto',
    s: 'Davi está quieto e de cabeça baixa no recreio.',
    feel: { who: 'Davi', a: '😔 Triste ou preocupado' },
    why: {
      q: 'O que pode estar acontecendo com o Davi?',
      a: 'Algo o deixou triste e ele não sabe como contar',
      w: [
        ['Ele quer chamar atenção, só isso', SL],
        ['Ele está ótimo', SL],
      ],
    },
    fix: {
      a: 'Perguntar se ele está bem e se quer companhia',
      w: [
        ['Rir dele por estar quieto', RV],
        ['Fingir que não viu', SL],
      ],
    },
  },
  {
    k: 'erro-leitura',
    s: 'Rafa riu quando Juca errou a leitura em voz alta.',
    feel: { who: 'Juca', a: '😳 Envergonhado' },
    why: {
      q: 'Como Rafa se sentiria se fosse com ele?',
      a: 'Envergonhado também',
      w: [
        ['Achando graça', SL],
        ['Nem ligaria', SL],
      ],
    },
    fix: {
      a: 'Rafa pede desculpas; na turma, ninguém ri de quem erra',
      w: [
        ['Juca ri do Rafa na próxima vez', RV],
        ['Juca nunca mais lê em voz alta', SL],
      ],
    },
  },
];

const MEDIAR: Fact[] = [
  {
    k: 'briga-recreio',
    q: 'Você vê dois colegas brigando no recreio. Como ajudar?',
    a: 'Chamar os dois para conversar e, se precisar, um adulto',
    w: [
      ['Escolher um lado e brigar junto', RV],
      ['Filmar a briga', SL],
    ],
    hint: 'O que acalma em vez de aumentar a briga?',
    ex: 'Ajudar a conversar (e chamar um adulto se a briga for séria) resolve melhor.',
  },
  {
    k: 'raiva',
    q: 'Você ficou com muita raiva de um colega. Qual o primeiro passo?',
    a: 'Parar, respirar e só depois falar',
    w: [
      ['Gritar na hora', RV],
      ['Bater a porta e sair xingando', RV],
    ],
    hint: 'Com raiva, a gente fala coisas sem pensar.',
    ex: 'Respirar antes ajuda a falar do que sentiu sem ofender.',
  },
  {
    k: 'eu-sinto',
    q: 'Qual destas frases ajuda a resolver um conflito?',
    a: '"Eu fiquei chateado quando você pegou sem pedir."',
    w: [
      ['"Você é muito chato!"', RV],
      ['"Nunca mais falo com você!"', SL],
    ],
    hint: 'Fale do que você sentiu, sem ofender.',
    ex: 'Falar "eu senti..." mostra o problema sem atacar o outro.',
  },
  {
    k: 'ouvir',
    q: 'Num conflito, o que fazer enquanto o outro explica o lado dele?',
    a: 'Ouvir até o fim, sem interromper',
    w: [
      ['Falar por cima', SL],
      ['Fazer careta', RV],
    ],
    hint: 'Você também quer ser ouvido.',
    ex: 'Ouvir até o fim ajuda a entender o que o outro sentiu.',
  },
  {
    k: 'desculpa',
    q: 'Você magoou um amigo sem querer. O que fazer?',
    a: 'Pedir desculpas e perguntar como ajudar',
    w: [
      ['Dizer que ele é sensível demais', SL],
      ['Fingir que nada aconteceu', SL],
    ],
    hint: 'Mesmo sem querer, o outro ficou magoado.',
    ex: 'Pedir desculpas reconhece o sentimento do outro e conserta a amizade.',
  },
  {
    k: 'acordo',
    q: 'Dois amigos querem brincar de coisas diferentes. Qual é um acordo justo?',
    a: 'Brincar um pouco de cada, revezando',
    w: [
      ['Quem é mais forte decide', RV],
      ['Cada um vai para casa', SL],
    ],
    hint: 'Um acordo justo é bom para os dois.',
    ex: 'Revezar dá a vez a cada um: os dois saem ganhando.',
  },
  {
    k: 'diferente',
    q: 'Um colega pensa diferente de você sobre um desenho animado. O que fazer?',
    a: 'Respeitar: cada um pode ter a sua opinião',
    w: [
      ['Dizer que ele não entende nada', RV],
      ['Parar de ser amigo dele', SL],
    ],
    hint: 'Gostos diferentes não são erro.',
    ex: 'Respeitar opiniões diferentes é parte de conviver.',
  },
  {
    k: 'excluido',
    q: 'A turma combinou não brincar com um colega. O que você faz?',
    a: 'Não participar da exclusão e chamar o colega',
    w: [
      ['Seguir a turma para não ficar de fora', SL],
      ['Avisar o colega rindo', RV],
    ],
    hint: 'Como ele está se sentindo?',
    ex: 'Excluir machuca; incluir mostra coragem e empatia.',
  },
];

export const noLugarDoOutro: LearnGameDef = {
  id: 'no-lugar-do-outro',
  name: 'No Lugar do Outro',
  howTo: 'Leia a história, perceba o que cada um sente e escolha um jeito justo de resolver.',
  levels: 4,
  rounds: 8,
  scene: 'sala',
  generate(level, rng, ctx): Item {
    if (level === 4)
      return quiz(rng, ctx, MEDIAR, { objective: 'emo-f2-resolver-conflitos', prefix: 'outro:mediar' });
    const st = fresh(rng, HISTORIAS, ctx, (h) => `outro:${level}:${h.k}`);
    const toOpts = (w: [string, string?][]): Option[] => w.map(([t, e]) => ({ text: t, error: e }));
    if (level === 1) {
      const { options, answer } = choices(
        rng,
        { text: st.feel.a },
        sample(rng, FEEL_WRONG, 2).map((t) => ({ text: t, error: SL })),
        3,
      );
      return {
        mold: 'choice',
        key: `outro:1:${st.k}`,
        objective: 'emo-f2-empatia',
        prompt: `${st.s} Como ${st.feel.who} se sente?`,
        hint: `Imagine que aconteceu com você. Como ficaria?`,
        explain: `${st.feel.who} provavelmente se sente ${st.feel.a.replace(/^\S+ /, '').toLowerCase()}.`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const { options, answer } = choices(rng, { text: st.why.a }, toOpts(st.why.w), 3);
      return {
        mold: 'choice',
        key: `outro:2:${st.k}`,
        objective: 'emo-f2-empatia',
        prompt: `${st.s} ${st.why.q}`,
        hint: 'Pense no outro lado da história, sem julgar logo.',
        explain: `Entender o motivo do outro ajuda a resolver: ${st.why.a.toLowerCase()}.`,
        options,
        answer,
      };
    }
    const { options, answer } = choices(rng, { text: st.fix.a }, toOpts(st.fix.w), 3);
    return {
      mold: 'choice',
      key: `outro:3:${st.k}`,
      objective: 'emo-f2-resolver-conflitos',
      prompt: `${st.s} Qual o jeito mais justo de resolver?`,
      hint: 'Um bom jeito respeita os dois lados e ninguém sai machucado.',
      explain: `${st.fix.a}: assim os dois são ouvidos e respeitados.`,
      options,
      answer,
    };
  },
};

// ------------------------------------------------------------------ Internet Segura

const POSSO: { t: string; e: string }[] = [
  { t: 'Meu desenho animado favorito', e: '📺' },
  { t: 'Minha cor preferida', e: '🎨' },
  { t: 'Que eu gosto de futebol', e: '⚽' },
  { t: 'Minha comida preferida', e: '🍕' },
  { t: 'Um desenho de paisagem que eu fiz', e: '🖼️' },
  { t: 'Minha opinião sobre um livro', e: '📖' },
];
const NAO_POSSO: { t: string; e: string }[] = [
  { t: 'Meu endereço', e: '🏠' },
  { t: 'Minha senha', e: '🔑' },
  { t: 'O nome da minha escola', e: '🏫' },
  { t: 'Meu telefone', e: '📞' },
  { t: 'Onde estou agora', e: '📍' },
  { t: 'Foto com o uniforme da escola', e: '🤳' },
  { t: 'Os dados do cartão dos meus pais', e: '💳' },
  { t: 'Meu nome completo', e: '🪪' },
];
const DP = 'f2-mundo-dado-pessoal';
const CE = 'f2-mundo-confiou-estranho';

const CONFIAR: Fact[] = [
  {
    k: 'foto',
    q: 'Num jogo online, alguém que você não conhece pede uma foto sua.',
    a: 'Não envio e conto para um adulto',
    w: [
      ['Envio, se a pessoa for legal', CE],
      ['Envio só uma', DP],
    ],
    hint: 'Na internet, qualquer um pode fingir ser outra pessoa.',
    ex: 'Fotos são dados pessoais: não envie para desconhecidos e conte a um adulto.',
  },
  {
    k: 'premio',
    q: 'Chegou mensagem: "Você ganhou um celular! Clique aqui."',
    a: 'Não clico: pode ser golpe. Mostro a um adulto',
    w: [['Clico rápido para garantir o prêmio', CE], 'Passo a mensagem para os amigos'],
    hint: 'Você participou de algum sorteio?',
    ex: 'Prêmio que você nem disputou é golpe comum para roubar dados.',
  },
  {
    k: 'encontro',
    q: 'Um "amigo" da internet quer encontrar você pessoalmente.',
    a: 'Não vou e conto a um adulto de confiança',
    w: [
      ['Vou sozinho só para conhecer', CE],
      ['Vou, mas não conto para ninguém', CE],
    ],
    hint: 'Você sabe mesmo quem é essa pessoa?',
    ex: 'Nunca vá encontrar alguém da internet sem um adulto saber e ir junto.',
  },
  {
    k: 'brinde',
    q: 'Um site pede seu endereço para mandar um brinde.',
    a: 'Não preencho sem um adulto',
    w: [
      ['Preencho tudo', DP],
      ['Coloco só o nome da escola', DP],
    ],
    hint: 'Endereço é dado pessoal.',
    ex: 'Dados pessoais só com um adulto conferindo se o site é confiável.',
  },
  {
    k: 'segredo',
    q: 'Alguém diz ter a sua idade e pede para a conversa ficar em segredo.',
    a: 'Desconfio e conto a um adulto',
    w: [['Guardo o segredo, prometi', CE], 'Apago a conversa e continuo falando com ele'],
    hint: 'Pedido de segredo é sinal de alerta.',
    ex: 'Quem pede segredo para uma criança está agindo errado: conte a um adulto.',
  },
  {
    k: 'localizacao',
    q: 'Um aplicativo pede para usar a sua localização.',
    a: 'Peço ajuda a um adulto antes de permitir',
    w: [['Permito sempre, sem ler', DP], 'Desligo o celular para sempre'],
    hint: 'A localização mostra onde você está.',
    ex: 'Localização é um dado pessoal; decida junto com um adulto.',
  },
  {
    k: 'senha-amigo',
    q: 'Um colega pede a sua senha do jogo.',
    a: 'Não passo: senha é só minha e dos meus responsáveis',
    w: [
      ['Passo, ele é meu amigo', DP],
      ['Passo, mas troco amanhã', DP],
    ],
    hint: 'Com a senha, a pessoa pode se passar por você.',
    ex: 'Senha não se empresta, nem para amigos.',
  },
];

const INCOMODOU: Fact[] = [
  {
    k: 'ofensa-grupo',
    q: 'No grupo da turma, estão mandando mensagens ofendendo um colega.',
    a: 'Não repasso, apoio o colega e conto a um adulto',
    w: [['Respondo xingando também', RV], 'Repasso para mais gente ver'],
    hint: 'Isso é cyberbullying.',
    ex: 'Não espalhar, apoiar quem sofre e avisar um adulto ajuda a parar o cyberbullying.',
  },
  {
    k: 'video-medo',
    q: 'Apareceu um vídeo que deixou você com medo.',
    a: 'Saio do vídeo e conto para um adulto',
    w: ['Assisto até o fim sozinho', 'Mando para os amigos'],
    hint: 'Você não precisa lidar com isso sozinho.',
    ex: 'Sair e contar a um adulto de confiança é o certo; não é culpa sua.',
  },
  {
    k: 'xingando',
    q: 'Alguém está te xingando num jogo online.',
    a: 'Bloqueio, denuncio e conto a um adulto',
    w: [['Xingo de volta', RV], 'Continuo jogando e ignoro para sempre'],
    hint: 'Os jogos têm botões para isso.',
    ex: 'Bloquear e denunciar protege você; contar a um adulto ajuda a resolver.',
  },
  {
    k: 'link',
    q: 'Você clicou sem querer num link estranho.',
    a: 'Conto logo a um adulto, sem medo de bronca',
    w: ['Escondo para ninguém saber', ['Clico em mais links para ver o que acontece', CE]],
    hint: 'Quanto antes alguém souber, mais fácil resolver.',
    ex: 'Contar rápido ajuda a proteger o aparelho e as contas da família.',
  },
  {
    k: 'noticia',
    q: 'Uma notícia diz que comer chocolate faz a pessoa voar.',
    a: 'Desconfio e confiro em sites confiáveis',
    w: [['Acredito e compartilho', CE], 'Acredito, mas não conto para ninguém'],
    hint: 'Faz sentido?',
    ex: 'Notícias falsas existem: compare com fontes confiáveis antes de acreditar.',
  },
  {
    k: 'verdade',
    q: 'Como saber se uma notícia da internet é verdadeira?',
    a: 'Ver se sites confiáveis também contam',
    w: [
      ['Se tem muitas curtidas, é verdade', CE],
      ['Se tem foto, é verdade', CE],
    ],
    hint: 'Curtidas não provam nada.',
    ex: 'Conferir em várias fontes confiáveis é o jeito de checar.',
  },
  {
    k: 'foto-sem-pedir',
    q: 'Postaram uma foto sua sem pedir.',
    a: 'Peço para tirarem e conto a um adulto',
    w: ['Deixo para lá', ['Posto uma foto feia da pessoa', RV]],
    hint: 'A sua imagem é sua.',
    ex: 'Ninguém pode postar a sua imagem sem permissão; peça ajuda a um adulto.',
  },
];

const SENHAS = {
  palavras: ['Lobo', 'Pequi', 'Arara', 'Cometa', 'Tatu', 'Ipê', 'Buriti', 'Foguete', 'Sapo', 'Trovão'],
  simbolos: ['!', '#', '?', '*', '@'],
  fracas: ['123456', 'senha', 'abcdef', '111111', 'qwerty'],
};
const HABITOS: Fact[] = [
  {
    k: 'senha-quem',
    q: 'Com quem você pode compartilhar a sua senha?',
    a: 'Só com meus pais ou responsáveis',
    w: [
      ['Com meu melhor amigo', DP],
      ['Com quem pedir com educação', DP],
    ],
    hint: 'Quem cuida de você.',
    ex: 'Senha é segredo; só os responsáveis podem saber.',
  },
  {
    k: 'tempo-tela',
    q: 'Quanto tempo ficar no celular ou no computador?',
    a: 'O combinado com a família, com pausas',
    w: ['O dia inteiro, se for divertido', 'Até a bateria acabar'],
    hint: 'O corpo também precisa brincar, dormir e se mexer.',
    ex: 'Combinar o tempo de tela e fazer pausas faz bem aos olhos e ao corpo.',
  },
  {
    k: 'sair-conta',
    q: 'Terminou de usar o computador da escola. O que fazer?',
    a: 'Sair da minha conta',
    w: [['Deixar a conta aberta para o próximo', DP], 'Desligar puxando da tomada'],
    hint: 'Senão, o próximo pode usar a sua conta.',
    ex: 'Sair da conta protege seus dados em computadores compartilhados.',
  },
  {
    k: 'foto-amigo',
    q: 'Antes de postar uma foto de um amigo, o que fazer?',
    a: 'Pedir permissão a ele',
    w: [['Postar e avisar depois', DP], 'Postar sem falar nada'],
    hint: 'A imagem é dele.',
    ex: 'Cada um decide sobre a própria imagem.',
  },
  {
    k: 'troca',
    q: 'Alguém oferece presentes em troca de fotos e pede segredo.',
    a: 'Paro de falar e conto a um adulto agora',
    w: [
      ['Aceito, é só uma foto', CE],
      ['Guardo segredo e penso depois', CE],
    ],
    hint: 'Isso é muito perigoso.',
    ex: 'Presente em troca de foto e segredo é sinal de perigo: conte já a um adulto.',
  },
];

export const internetSegura: LearnGameDef = {
  id: 'internet-segura',
  name: 'Internet Segura',
  howTo: 'Decida o que compartilhar, em quem confiar e o que fazer se algo incomodar.',
  levels: 4,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng, ctx): Item {
    if (level === 1) {
      const a = sample(rng, POSSO, 3);
      const b = sample(rng, NAO_POSSO, 3);
      return {
        mold: 'sort',
        key: `net:sort:${a
          .map((x) => POSSO.indexOf(x))
          .sort()
          .join('')}:${b
          .map((x) => NAO_POSSO.indexOf(x))
          .sort()
          .join('')}`,
        objective: 'emo-f2-internet-dados',
        prompt: 'Na internet: posso contar ou é pessoal?',
        hint: 'Pessoal é o que mostra quem você é, onde mora ou estuda, e as senhas.',
        bins: [
          { text: 'Posso contar', emoji: '👍' },
          { text: 'É pessoal', emoji: '🔒' },
        ],
        things: shuffle(rng, [
          ...a.map((x) => ({ text: x.t, emoji: x.e, bin: 0 })),
          ...b.map((x) => ({ text: x.t, emoji: x.e, bin: 1 })),
        ]),
      };
    }
    if (level === 2)
      return quiz(rng, ctx, CONFIAR, { objective: 'emo-f2-internet-ajuda', prefix: 'net:confiar' });
    if (level === 3)
      return quiz(rng, ctx, INCOMODOU, { objective: 'emo-f2-internet-ajuda', prefix: 'net:ajuda' });
    if (rng() < 0.4) {
      const forte = `${sample(rng, SENHAS.palavras, 3).join('-')}${int(rng, 2, 9)}${pick(rng, SENHAS.simbolos)}`;
      const { options, answer } = choices(
        rng,
        { text: forte },
        [
          ...sample(rng, SENHAS.fracas, 1).map((t) => ({ text: t })),
          { text: `${pick(rng, ['ana', 'theo', 'bia', 'davi'])}${int(rng, 2012, 2018)}`, error: DP },
          { text: pick(rng, SENHAS.palavras).toLowerCase() },
        ],
        3,
      );
      return {
        mold: 'choice',
        key: `net:senha:${forte}`,
        objective: 'emo-f2-internet-dados',
        prompt: 'Qual destas senhas é a mais forte?',
        hint: 'Senha forte é comprida, mistura palavras, números e símbolos, e não tem seu nome.',
        explain: `${forte} é comprida e mistura palavras, número e símbolo; e não tem dados pessoais.`,
        options,
        answer,
      };
    }
    return quiz(rng, ctx, HABITOS, { objective: 'emo-f2-internet-dados', prefix: 'net:hab' });
  },
};
