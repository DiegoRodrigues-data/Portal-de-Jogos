// Palavras Cruzadas (adaptadas aos moldes): a criança lê a pista (o sentido da palavra) e
// completa a palavra. Nível 1: falta uma letra (tocar); 2: faltam algumas (montar com
// fichas); 3: uma cruzadinha de verdade, com a palavra da coluna dada e a da linha a
// digitar; 4: só a primeira letra e o tamanho (digitar).
import { choices, int, pick, shuffle } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';

/** [palavra, pista] */
type Clue = [string, string];

export const CLUES: Clue[] = [
  // bichos
  ['GIRAFA', 'Animal de pescoço muito comprido.'],
  ['TATU', 'Bicho de casco duro que cava buracos.'],
  ['ARARA', 'Ave colorida de bico forte.'],
  ['ONÇA', 'Felino pintado das matas do Brasil.'],
  ['CAVALO', 'Animal que galopa e tem crina.'],
  ['ABELHA', 'Inseto que faz mel.'],
  ['BALEIA', 'O maior animal do mar.'],
  ['CORUJA', 'Ave que enxerga bem à noite.'],
  ['SAPO', 'Pula e coaxa na beira da lagoa.'],
  ['TUCANO', 'Ave de bico grande e colorido.'],
  ['POLVO', 'Bicho do mar com oito braços.'],
  ['CAMELO', 'Animal com corcovas que vive no deserto.'],
  ['FORMIGA', 'Inseto pequeno que carrega folhas em fila.'],
  ['COELHO', 'Tem orelhas compridas e adora cenoura.'],
  ['ZEBRA', 'Parece um cavalo listrado.'],
  // natureza
  ['CHUVA', 'Água que cai das nuvens.'],
  ['NUVEM', 'Fica no céu e pode trazer chuva.'],
  ['PRAIA', 'Lugar com areia na beira do mar.'],
  ['LUA', 'Brilha no céu à noite e muda de forma.'],
  ['RIO', 'Água doce que corre até o mar.'],
  ['FLORESTA', 'Lugar com muitas e muitas árvores.'],
  ['VENTO', 'Ar em movimento.'],
  ['SEMENTE', 'Plantada na terra, vira uma planta.'],
  ['RAIZ', 'Parte da planta que fica embaixo da terra.'],
  ['OCEANO', 'Mar enorme entre os continentes.'],
  ['NEVE', 'Gelo branco e fofo que cai do céu no frio.'],
  // casa e escola
  ['CADERNO', 'Onde escrevemos as lições.'],
  ['MOCHILA', 'Bolsa que levamos nas costas.'],
  ['TESOURA', 'Serve para cortar papel.'],
  ['JANELA', 'Abertura na parede por onde entra luz.'],
  ['TOALHA', 'Serve para se enxugar depois do banho.'],
  ['VASSOURA', 'Serve para varrer o chão.'],
  ['LIVRO', 'Tem páginas cheias de histórias.'],
  ['ESCOVA', 'Usamos para limpar os dentes.'],
  ['TRAVESSEIRO', 'Apoio macio para a cabeça na cama.'],
  ['CHAVE', 'Abre e fecha a porta.'],
  // comida
  ['ABACAXI', 'Fruta com coroa e casca que espeta.'],
  ['PIPOCA', 'Milho que estoura na panela.'],
  ['BANANA', 'Fruta amarela que o macaco adora.'],
  ['TOMATE', 'Fruto vermelho da salada e do molho.'],
  ['CENOURA', 'Raiz cor de laranja que o coelho adora.'],
  ['MILHO', 'Grão amarelo que vem na espiga.'],
  ['QUEIJO', 'Feito de leite; o rato adora.'],
  ['MEL', 'Doce feito pelas abelhas.'],
  // corpo
  ['JOELHO', 'Dobra no meio da perna.'],
  ['COTOVELO', 'Dobra no meio do braço.'],
  ['NARIZ', 'Serve para sentir cheiros.'],
  ['ORELHA', 'Serve para ouvir.'],
  ['DENTE', 'Usamos para mastigar.'],
  // profissões
  ['PADEIRO', 'Faz pães e bolos para vender.'],
  ['DENTISTA', 'Cuida dos nossos dentes.'],
  ['CARTEIRO', 'Entrega as cartas.'],
  ['BOMBEIRO', 'Apaga incêndios.'],
  ['PILOTO', 'Conduz o avião.'],
];

/** Letras que costumam ser trocadas (com o erro típico que a troca revela). */
const CONFUSE: Record<string, [string, string?][]> = {
  G: [['J', 'f2-ling-g-j']],
  J: [['G', 'f2-ling-g-j']],
  S: [
    ['Z', 'f2-ling-s-z'],
    ['C', 'f2-ling-s-ss-c'],
  ],
  Z: [['S', 'f2-ling-s-z']],
  C: [['S', 'f2-ling-s-ss-c'], ['K']],
  Ç: [
    ['S', 'f2-ling-s-ss-c'],
    ['C', 'f2-ling-s-ss-c'],
  ],
  X: [['S'], ['Z']],
  H: [['L'], ['N']],
  M: [['N', 'f2-ling-m-n']],
  N: [['M']],
  R: [['L']],
  L: [['U'], ['R']],
  E: [['I', 'f2-ling-escreveu-como-fala']],
  I: [['E']],
  O: [['U', 'f2-ling-escreveu-como-fala']],
  U: [['O']],
  B: [['P'], ['D']],
  P: [['B']],
  D: [['T']],
  T: [['D']],
  V: [['F']],
  F: [['V']],
  A: [['E'], ['O']],
  Q: [['C']],
};
const TRICKY = 'GJSZCÇXHMNRL';

function confusers(rng: () => number, right: string, n: number): Option[] {
  const opts: Option[] = (CONFUSE[right] ?? []).map(([t, e]) => ({ text: t, error: e }));
  for (const t of shuffle(rng, [...'ABCDEFGILMNOPRSTUVZ'])) {
    if (opts.length >= n) break;
    if (t !== right && !opts.some((o) => o.text === t)) opts.push({ text: t });
  }
  return opts.slice(0, n);
}

/** Posições a esconder: prefere as letras "traiçoeiras". */
function blanks(rng: () => number, w: string, n: number): number[] {
  const letters = [...w];
  const tricky = shuffle(
    rng,
    letters.map((_, i) => i).filter((i) => TRICKY.includes(letters[i])),
  );
  const rest = shuffle(
    rng,
    letters.map((_, i) => i).filter((i) => !TRICKY.includes(letters[i])),
  );
  return [...tricky, ...rest].slice(0, n).sort((a, b) => a - b);
}

const pattern = (w: string, hidden: number[]): Visual => ({
  kind: 'big',
  text: [...w].map((c, i) => (hidden.includes(i) ? '_' : c)).join(' '),
  font: 'school',
});

export const palavrasCruzadas: LearnGameDef = {
  id: 'palavras-cruzadas',
  name: 'Palavras Cruzadas',
  howTo: 'Leia a pista e complete a palavra que falta.',
  levels: 4,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    const objective = 'lin-f2-palavra-pela-pista';
    if (level === 1) {
      const [w, clue] = pick(rng, CLUES);
      const [i] = blanks(rng, w, 1);
      const right = [...w][i];
      const { options, answer } = choices(rng, { text: right }, confusers(rng, right, 2), 3);
      return {
        mold: 'choice',
        key: `cruz:1:${w}:${i}`,
        objective,
        prompt: clue,
        visual: pattern(w, [i]),
        hint: 'Descubra a palavra pela pista e diga-a devagar, letra por letra.',
        explain: `${w}: ${clue}`,
        options,
        answer,
      };
    }
    if (level === 2) {
      const [w, clue] = pick(
        rng,
        CLUES.filter(([x]) => x.length >= 4),
      );
      const hidden = blanks(rng, w, w.length >= 6 ? 3 : 2);
      const target = hidden.map((i) => [...w][i]);
      const extra = confusers(rng, target[0], 2).map((o) => o.text!);
      return {
        mold: 'build',
        key: `cruz:2:${w}:${hidden.join('.')}`,
        objective,
        prompt: clue,
        visual: pattern(w, hidden),
        hint: 'Descubra a palavra e ponha as letras que faltam, da esquerda para a direita.',
        explain: `${w}: ${clue}`,
        target,
        bank: [...target, ...extra],
      };
    }
    if (level === 3) {
      // cruzadinha: a palavra da coluna (dada) cruza com a da linha (a digitar)
      const short = CLUES.filter(([x]) => x.length >= 3 && x.length <= 7);
      for (let t = 0; t < 30; t++) {
        const [h, clue] = pick(rng, short);
        const pairs: [string, number, number][] = [];
        for (const [v] of short) {
          if (v === h) continue;
          [...h].forEach((ch, hi) => {
            const vi = v.indexOf(ch);
            if (vi >= 0) pairs.push([v, hi, vi]);
          });
        }
        if (!pairs.length) continue;
        const [v, hc, vr] = pick(rng, pairs);
        const marks = [
          ...[...v].map((ch, r) => ({ c: hc, r, text: ch })),
          ...[...h].map((_, c) => ({ c, r: vr, text: '_' })).filter((m) => m.c !== hc),
        ];
        return {
          mold: 'type',
          key: `cruz:3:${h}:${v}:${hc}`,
          objective,
          prompt: clue,
          visual: { kind: 'coords', cols: h.length, rows: v.length, marks },
          hint: `A palavra da linha tem ${h.length} letras e cruza com ${v} na letra ${[...h][hc]}.`,
          explain: `${h}: ${clue}`,
          answer: h,
          keyboard: 'letters',
        };
      }
    }
    // nível 4 (e reserva do 3): só a primeira letra e o tamanho
    const [w, clue] = pick(
      rng,
      CLUES.filter(([x]) => x.length >= 5),
    );
    const show = level === 4 && w.length >= 7 ? [0] : [0, int(rng, 2, w.length - 1)];
    const hidden = [...w].map((_, i) => i).filter((i) => !show.includes(i));
    return {
      mold: 'type',
      key: `cruz:4:${w}:${show.join('.')}`,
      objective,
      prompt: clue,
      visual: pattern(w, hidden),
      hint: `São ${w.length} letras e começa com ${w[0]}.`,
      explain: `${w}: ${clue}`,
      answer: w,
      keyboard: 'letters',
    };
  },
};
