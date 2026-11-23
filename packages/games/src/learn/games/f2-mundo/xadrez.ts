// Mini-Xadrez do Guará (8–10 anos): movimento das peças, capturas, xeque e xeque-mate
// em 1. Um gerador de lances pequeno (sem roque e sem en passant, que não aparecem nas
// posições) confere que cada xeque e cada mate são de verdade.
import { choices, int, pick, sample, shuffle } from '../../gen';
import type { ChoiceItem, LearnGameDef, Option } from '../../types';
import { type Fact, quiz } from './quiz';

/** b[r][f]: r = 0 é a 8ª fileira (como o visual `chess`), f = 0 é a coluna a. */
export type Board = string[][];
export type Move = { from: [number, number]; to: [number, number]; piece: string; capture: boolean };

const FILES = 'abcdefgh';
export const sq = (f: number, r: number) => `${FILES[f]}${8 - r}`;
const inside = (f: number, r: number) => f >= 0 && r >= 0 && f < 8 && r < 8;
const isWhite = (ch: string) => ch !== '.' && ch === ch.toUpperCase();
const colorOf = (ch: string) => (ch === '.' ? null : isWhite(ch) ? 'w' : 'b');
export const emptyBoard = (): Board => Array.from({ length: 8 }, () => Array<string>(8).fill('.'));
export const rowsOf = (b: Board) => b.map((r) => r.join(''));

const KNIGHT: [number, number][] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];
const KING: [number, number][] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
const ROOK_D: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const BISHOP_D: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/** Casas para onde a peça em (f, r) pode ir (sem olhar se o próprio rei fica em xeque). */
export function targets(b: Board, f: number, r: number): [number, number][] {
  const ch = b[r][f];
  const me = colorOf(ch);
  const p = ch.toUpperCase();
  const out: [number, number][] = [];
  const can = (nf: number, nr: number) => inside(nf, nr) && colorOf(b[nr][nf]) !== me;
  const slide = (dirs: [number, number][]) => {
    for (const [df, dr] of dirs) {
      let nf = f + df;
      let nr = r + dr;
      while (inside(nf, nr)) {
        if (b[nr][nf] === '.') out.push([nf, nr]);
        else {
          if (colorOf(b[nr][nf]) !== me) out.push([nf, nr]);
          break;
        }
        nf += df;
        nr += dr;
      }
    }
  };
  const steps = p === 'N' ? KNIGHT : p === 'K' ? KING : [];
  for (const [df, dr] of steps) if (can(f + df, r + dr)) out.push([f + df, r + dr]);
  if (p === 'R' || p === 'Q') slide(ROOK_D);
  if (p === 'B' || p === 'Q') slide(BISHOP_D);
  if (p === 'P') {
    const dir = me === 'w' ? -1 : 1;
    const home = me === 'w' ? 6 : 1;
    if (inside(f, r + dir) && b[r + dir][f] === '.') {
      out.push([f, r + dir]);
      if (r === home && b[r + 2 * dir][f] === '.') out.push([f, r + 2 * dir]);
    }
    for (const df of [-1, 1]) {
      const nf = f + df;
      const nr = r + dir;
      if (inside(nf, nr) && b[nr][nf] !== '.' && colorOf(b[nr][nf]) !== me) out.push([nf, nr]);
    }
  }
  return out;
}

/** Casas atacadas pela peça (o peão ataca só na diagonal). */
function attacks(b: Board, f: number, r: number): [number, number][] {
  const ch = b[r][f];
  if (ch.toUpperCase() !== 'P') return targets(b, f, r);
  const dir = isWhite(ch) ? -1 : 1;
  return (
    [
      [f - 1, r + dir],
      [f + 1, r + dir],
    ] as [number, number][]
  ).filter(([x, y]) => inside(x, y));
}

export function inCheck(b: Board, color: 'w' | 'b'): boolean {
  const king = color === 'w' ? 'K' : 'k';
  let kf = -1;
  let kr = -1;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (b[r][f] === king) [kf, kr] = [f, r];
  if (kf < 0) return false;
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const ch = b[r][f];
      if (ch !== '.' && colorOf(ch) !== color && attacks(b, f, r).some(([x, y]) => x === kf && y === kr))
        return true;
    }
  return false;
}

export function play(b: Board, m: Move): Board {
  const nb = b.map((row) => [...row]);
  let ch = nb[m.from[1]][m.from[0]];
  if (ch === 'P' && m.to[1] === 0) ch = 'Q';
  if (ch === 'p' && m.to[1] === 7) ch = 'q';
  nb[m.to[1]][m.to[0]] = ch;
  nb[m.from[1]][m.from[0]] = '.';
  return nb;
}

export function legalMoves(b: Board, color: 'w' | 'b'): Move[] {
  const out: Move[] = [];
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const ch = b[r][f];
      if (colorOf(ch) !== color) continue;
      for (const to of targets(b, f, r)) {
        const m: Move = { from: [f, r], to, piece: ch, capture: b[to[1]][to[0]] !== '.' };
        if (!inCheck(play(b, m), color)) out.push(m);
      }
    }
  return out;
}

export const isMate = (b: Board, color: 'w' | 'b') => inCheck(b, color) && legalMoves(b, color).length === 0;

const PT_LETTER: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C', P: '' };
export const PT_NAME: Record<string, string> = {
  K: 'rei',
  Q: 'dama',
  R: 'torre',
  B: 'bispo',
  N: 'cavalo',
  P: 'peão',
};

/** Lance em notação portuguesa (Dh5, Cxe5, exd5), sem + nem # para não entregar a resposta. */
export function san(b: Board, m: Move): string {
  const p = m.piece.toUpperCase();
  const dest = sq(m.to[0], m.to[1]);
  if (p === 'P') return m.capture ? `${FILES[m.from[0]]}x${dest}` : dest;
  const color = colorOf(m.piece) as 'w' | 'b';
  const twins = legalMoves(b, color).filter(
    (o) =>
      o.piece === m.piece &&
      o.to[0] === m.to[0] &&
      o.to[1] === m.to[1] &&
      (o.from[0] !== m.from[0] || o.from[1] !== m.from[1]),
  );
  let dis = '';
  if (twins.length)
    dis = twins.some((o) => o.from[0] === m.from[0]) ? String(8 - m.from[1]) : FILES[m.from[0]];
  return `${PT_LETTER[p]}${dis}${m.capture ? 'x' : ''}${dest}`;
}

const pieceKey = (b: Board) => {
  const out: string[] = [];
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) if (b[r][f] !== '.') out.push(`${b[r][f]}${sq(f, r)}`);
  return out.join('');
};
const kingsApart = (b: Board) => {
  const pos = (k: string) => {
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (b[r][f] === k) return [f, r];
    return [-9, -9];
  };
  const [a, c] = [pos('K'), pos('k')];
  return Math.max(Math.abs(a[0] - c[0]), Math.abs(a[1] - c[1])) > 1;
};

// ------------------------------------------------------------------ itens

const MOV = 'f2-mundo-xadrez-movimento';
/** Peça que confunde com cada uma (para os distratores). */
const CONFUSE: Record<string, string[]> = {
  R: ['B', 'N'],
  B: ['R', 'N'],
  N: ['B', 'R', 'K'],
  Q: ['N'],
  K: ['Q', 'N'],
  P: ['K', 'B'],
};

function moveItem(rng: () => number): ChoiceItem {
  for (;;) {
    const p = pick(rng, ['R', 'B', 'N', 'Q', 'K', 'P']);
    const f = int(rng, 0, 7);
    const r = p === 'P' ? int(rng, 2, 6) : int(rng, 0, 7);
    const b = emptyBoard();
    b[r][f] = p;
    const legal = targets(b, f, r);
    const isLegal = (x: number, y: number) => legal.some(([a, c]) => a === x && c === y);
    const right = pick(rng, legal);
    // distratores: casas onde outra peça iria (erro de movimento) e outras casas perto
    const wrong: Option[] = [];
    for (const other of shuffle(rng, CONFUSE[p])) {
      const ob = emptyBoard();
      ob[r][f] = other;
      for (const [x, y] of shuffle(rng, targets(ob, f, r)))
        if (!isLegal(x, y)) {
          wrong.push({ text: sq(x, y), error: MOV });
          break;
        }
    }
    if (p === 'P' && inside(f, r + 1)) wrong.push({ text: sq(f, r + 1), error: MOV }); // para trás
    for (let t = 0; t < 30 && wrong.length < 4; t++) {
      const x = int(rng, Math.max(0, f - 3), Math.min(7, f + 3));
      const y = int(rng, Math.max(0, r - 3), Math.min(7, r + 3));
      if (!isLegal(x, y) && (x !== f || y !== r)) wrong.push({ text: sq(x, y) });
    }
    const { options, answer } = choices(rng, { text: sq(right[0], right[1]) }, wrong, 3);
    if (options.length < 3) continue;
    const name = PT_NAME[p];
    return {
      mold: 'choice',
      key: `xad:mov:${p}${sq(f, r)}:${sq(right[0], right[1])}`,
      objective: 'log-f2-xadrez-pecas',
      prompt: `Para qual destas casas ${p === 'Q' || p === 'R' ? 'a' : 'o'} ${name} pode ir em um lance?`,
      visual: { kind: 'chess', rows: rowsOf(b), highlight: [sq(f, r)] },
      hint: {
        R: 'A torre anda em linha reta: na coluna ou na fileira.',
        B: 'O bispo anda só na diagonal.',
        N: 'O cavalo anda em L: duas casas para um lado e uma para o outro.',
        Q: 'A dama anda em linha reta e na diagonal.',
        K: 'O rei anda uma casa para qualquer lado.',
        P: 'O peão branco anda para a frente (para cima), uma casa (ou duas na primeira jogada).',
      }[p],
      explain: `${name[0].toUpperCase()}${name.slice(1)} em ${sq(f, r)} pode ir para ${sq(right[0], right[1])}.`,
      options,
      answer,
    };
  }
}

function captureItem(rng: () => number): ChoiceItem {
  for (;;) {
    const p = pick(rng, ['R', 'B', 'N', 'Q']);
    const b = emptyBoard();
    const f = int(rng, 1, 6);
    const r = int(rng, 1, 6);
    b[r][f] = p;
    const reach = targets(b, f, r);
    if (!reach.length) continue;
    const [tf, tr] = pick(rng, reach);
    // outras peças pretas que o branco NÃO alcança
    const others: [number, number][] = [];
    for (let t = 0; t < 60 && others.length < 2; t++) {
      const x = int(rng, 0, 7);
      const y = int(rng, 0, 7);
      if ((x === f && y === r) || (x === tf && y === tr) || b[y][x] !== '.') continue;
      b[y][x] = 'p';
      const ok = !targets(b, f, r).some(([a, c]) => a === x && c === y);
      b[y][x] = '.';
      if (ok) others.push([x, y]);
    }
    if (others.length < 2) continue;
    b[tr][tf] = pick(rng, ['p', 'n', 'b', 'r']);
    for (const [x, y] of others) b[y][x] = pick(rng, ['p', 'n', 'b', 'r']);
    // a peça certa continua alcançável e as outras não
    const now = targets(b, f, r);
    const hits = (x: number, y: number) => now.some(([a, c]) => a === x && c === y);
    if (!hits(tf, tr) || others.some(([x, y]) => hits(x, y))) continue;
    const wrong = others.map(([x, y]) => {
      const conf = CONFUSE[p].some((o) => {
        const cb = b.map((row) => [...row]);
        cb[r][f] = o;
        return targets(cb, f, r).some(([a, c]) => a === x && c === y);
      });
      return { text: sq(x, y), error: conf ? MOV : undefined };
    });
    const { options, answer } = choices(rng, { text: sq(tf, tr) }, wrong, 3);
    return {
      mold: 'choice',
      key: `xad:cap:${pieceKey(b)}`,
      objective: 'log-f2-xadrez-pecas',
      prompt: `Qual peça preta ${p === 'Q' || p === 'R' ? 'a' : 'o'} ${PT_NAME[p]} branc${p === 'Q' || p === 'R' ? 'a' : 'o'} pode comer?`,
      visual: { kind: 'chess', rows: rowsOf(b), highlight: [sq(f, r)] },
      hint: 'Siga com o dedo todos os caminhos dessa peça e veja onde ela para.',
      explain: `${PT_NAME[p][0].toUpperCase()}${PT_NAME[p].slice(1)} come a peça de ${sq(tf, tr)}.`,
      options,
      answer,
    };
  }
}

/** Posição com rei branco, rei preto e 1–2 peças brancas; preto não está em xeque. */
function randomPosition(rng: () => number, edge: boolean): Board | null {
  const b = emptyBoard();
  const place = (ch: string, f: number, r: number) => {
    if (b[r][f] !== '.') return false;
    b[r][f] = ch;
    return true;
  };
  const kf = int(rng, 0, 7);
  const kr = edge ? 0 : int(rng, 0, 4);
  place('k', kf, kr);
  if (edge && rng() < 0.6) {
    // peões pretos na frente do rei (mate do corredor)
    for (const df of [-1, 0, 1]) if (inside(kf + df, 1) && rng() < 0.85) place('p', kf + df, 1);
  }
  if (!place('K', int(rng, 0, 7), int(rng, 2, 7))) return null;
  for (const ch of sample(rng, ['Q', 'R', 'R', 'B', 'N'], edge ? int(rng, 1, 2) : 1))
    if (!place(ch, int(rng, 0, 7), int(rng, 1, 7))) return null;
  if (!kingsApart(b) || inCheck(b, 'b') || inCheck(b, 'w')) return null;
  return b;
}

function checkItem(rng: () => number): ChoiceItem {
  for (let t = 0; t < 400; t++) {
    const b = randomPosition(rng, false);
    if (!b) continue;
    const moves = legalMoves(b, 'w').filter((m) => m.piece !== 'K');
    const checks = moves.filter((m) => inCheck(play(b, m), 'b'));
    const quiet = moves.filter((m) => !inCheck(play(b, m), 'b'));
    if (!checks.length || quiet.length < 2) continue;
    const right = pick(rng, checks);
    const near = shuffle(
      rng,
      quiet.filter((m) => m.piece === right.piece),
    ).slice(0, 2);
    const wrong = [...near, ...shuffle(rng, quiet)].map((m) => ({ text: san(b, m) }));
    const { options, answer } = choices(rng, { text: san(b, right) }, wrong, 3);
    return {
      mold: 'choice',
      key: `xad:xeque:${pieceKey(b)}:${san(b, right)}`,
      objective: 'log-f2-xadrez-mate',
      prompt: 'Brancas jogam. Qual lance dá xeque no rei preto?',
      visual: { kind: 'chess', rows: rowsOf(b) },
      hint: 'Depois do lance, a peça branca ataca a casa do rei preto?',
      explain: `${san(b, right)} ataca o rei preto: é xeque.`,
      options,
      answer,
    };
  }
  return MATE_FALLBACK();
}

/** Mate em 1: posição verificada (preto sem xeque antes; depois do lance, xeque e sem saída). */
export function mateItem(rng: () => number): ChoiceItem {
  for (let t = 0; t < 600; t++) {
    const b = randomPosition(rng, true);
    if (!b) continue;
    if (legalMoves(b, 'b').length === 0) continue; // posição já afogada, não serve
    const moves = legalMoves(b, 'w');
    const mates = moves.filter((m) => isMate(play(b, m), 'b'));
    if (mates.length < 1 || mates.length > 2) continue;
    const others = moves.filter((m) => !mates.includes(m) && legalMoves(play(b, m), 'b').length > 0);
    const checks = shuffle(
      rng,
      others.filter((m) => inCheck(play(b, m), 'b')),
    );
    const quiet = shuffle(
      rng,
      others.filter((m) => !inCheck(play(b, m), 'b') && m.piece !== 'K'),
    );
    if (checks.length + quiet.length < 2) continue;
    const right = pick(rng, mates);
    const wrong: Option[] = [
      ...checks.slice(0, 2).map((m) => ({ text: san(b, m), error: 'f2-mundo-xeque-sem-mate' })),
      ...quiet.map((m) => ({ text: san(b, m) })),
    ];
    const { options, answer } = choices(rng, { text: san(b, right) }, wrong, 3);
    return {
      mold: 'choice',
      key: `xad:mate:${pieceKey(b)}`,
      objective: 'log-f2-xadrez-mate',
      prompt: 'Brancas jogam e dão xeque-mate. Qual é o lance?',
      visual: { kind: 'chess', rows: rowsOf(b) },
      hint: 'Procure um xeque em que o rei preto não consiga fugir, tapar nem comer.',
      explain: `${san(b, right)}: xeque-mate! O rei preto não tem para onde ir.`,
      options,
      answer,
    };
  }
  return MATE_FALLBACK();
}

/** Mate do corredor clássico (verificado no teste). */
const MATE_FALLBACK = (): ChoiceItem => ({
  mold: 'choice',
  key: 'xad:mate:fixo',
  objective: 'log-f2-xadrez-mate',
  prompt: 'Brancas jogam e dão xeque-mate. Qual é o lance?',
  visual: {
    kind: 'chess',
    rows: ['......k.', '.....ppp', '........', '........', '........', '........', '.....PPP', 'R.....K.'],
  },
  hint: 'Os peões pretos prendem o próprio rei.',
  explain: 'Ta8: xeque-mate do corredor!',
  options: [{ text: 'Ta8' }, { text: 'Ta7' }, { text: 'Tb1' }],
  answer: 0,
});

const XADREZ_FATOS: Fact[] = [
  {
    k: 'cavalo-l',
    q: 'Qual peça anda em "L"?',
    a: 'Cavalo',
    w: [['Bispo', MOV], ['Torre', MOV], 'Rei'],
    hint: 'Ela também pode pular por cima das outras.',
    ex: 'O cavalo anda duas casas para um lado e uma para o outro, formando um L.',
  },
  {
    k: 'bispo',
    q: 'Qual peça anda só na diagonal?',
    a: 'Bispo',
    w: [['Torre', MOV], 'Cavalo', 'Peão'],
    hint: 'Ela fica sempre na mesma cor de casa.',
    ex: 'O bispo anda na diagonal, quantas casas quiser.',
  },
  {
    k: 'torre',
    q: 'Qual peça anda em linha reta, na coluna e na fileira?',
    a: 'Torre',
    w: [['Bispo', MOV], 'Cavalo', 'Rei'],
    hint: 'Ela começa nos cantos do tabuleiro.',
    ex: 'A torre anda em linha reta, para a frente, para trás e para os lados.',
  },
  {
    k: 'dama',
    q: 'Qual peça anda em linha reta e na diagonal, quantas casas quiser?',
    a: 'Dama',
    w: [['Rei', MOV], 'Torre', 'Bispo'],
    hint: 'É a peça mais forte.',
    ex: 'A dama junta os movimentos da torre e do bispo.',
  },
  {
    k: 'rei',
    q: 'Qual peça anda só uma casa para qualquer lado?',
    a: 'Rei',
    w: [['Dama', MOV], 'Peão', 'Cavalo'],
    hint: 'É a peça que não pode ser capturada.',
    ex: 'O rei anda uma casa em qualquer direção.',
  },
  {
    k: 'peao',
    q: 'Qual peça anda para a frente, mas come na diagonal?',
    a: 'Peão',
    w: ['Rei', ['Bispo', MOV], 'Torre'],
    hint: 'Cada jogador começa com oito delas.',
    ex: 'O peão anda uma casa para a frente (duas na primeira vez) e captura na diagonal.',
  },
  {
    k: 'pula',
    q: 'Qual peça pode pular por cima das outras?',
    a: 'Cavalo',
    w: ['Dama', 'Torre', 'Bispo'],
    hint: 'É a que anda em L.',
    ex: 'Só o cavalo pula por cima de outras peças.',
  },
  {
    k: 'promocao',
    q: 'O que acontece quando o peão chega na última fileira?',
    a: 'Vira outra peça, como uma dama',
    w: ['Volta para o começo', 'Sai do jogo'],
    hint: 'Esse lance se chama promoção.',
    ex: 'Na promoção o peão vira dama, torre, bispo ou cavalo (quase sempre dama).',
  },
  {
    k: 'xeque',
    q: 'O que é xeque?',
    a: 'Quando o rei está sendo atacado',
    w: ['Quando uma torre é comida', 'Quando o jogo empata'],
    hint: 'O rei precisa sair do perigo no lance seguinte.',
    ex: 'Xeque é o ataque ao rei; quem está em xeque precisa se defender.',
  },
  {
    k: 'mate',
    q: 'O que é xeque-mate?',
    a: 'O rei está atacado e não tem como escapar',
    w: [['O rei está atacado, mas pode fugir', 'f2-mundo-xeque-sem-mate'], 'O rei comeu uma peça'],
    hint: 'É o fim da partida.',
    ex: 'No xeque-mate o rei está em xeque e não consegue fugir, tapar nem comer o atacante.',
  },
  {
    k: 'casas',
    q: 'Quantas casas tem o tabuleiro de xadrez?',
    a: '64',
    w: ['36', '100', '81'],
    hint: 'São 8 colunas e 8 fileiras.',
    ex: '8 × 8 = 64 casas.',
  },
  {
    k: 'comeca',
    q: 'Quem faz o primeiro lance da partida?',
    a: 'As brancas',
    w: ['As pretas', 'Quem for mais novo'],
    hint: 'É sempre a mesma cor.',
    ex: 'No xadrez, as brancas sempre começam.',
  },
  {
    k: 'escapar',
    q: 'Quais são os jeitos de sair de um xeque?',
    a: 'Fugir com o rei, tapar o ataque ou comer quem ataca',
    w: [['Só fugir com o rei', 'f2-mundo-xeque-sem-mate'], 'Passar a vez'],
    hint: 'São três jeitos.',
    ex: 'Fugir, tapar ou capturar: se nenhum funciona, é xeque-mate.',
  },
  {
    k: 'letra-dama',
    q: 'Na anotação em português, que letra representa a dama?',
    a: 'D',
    w: ['R', 'T', 'Q'],
    hint: 'É a primeira letra do nome dela.',
    ex: 'R = rei, D = dama, T = torre, B = bispo, C = cavalo; o peão não tem letra.',
  },
  {
    k: 'letra-cavalo',
    q: 'Na anotação "Cf3", que peça se moveu?',
    a: 'Cavalo',
    w: ['Torre', 'Rei', 'Bispo'],
    hint: 'C é a primeira letra do nome dela.',
    ex: 'C = cavalo: Cf3 quer dizer "cavalo vai para a casa f3".',
  },
  {
    k: 'casa-nome',
    q: 'Como se chama a casa da coluna e na 4ª fileira?',
    a: 'e4',
    w: [['4e', 'ordem-trocada'], 'd4', 'e5'],
    hint: 'Primeiro a letra da coluna, depois o número da fileira.',
    ex: 'As casas têm nome de coluna (a a h) + fileira (1 a 8): e4.',
  },
];

export const miniXadrezDoGuara: LearnGameDef = {
  id: 'mini-xadrez-do-guara',
  name: 'Mini-Xadrez do Guará',
  howTo: 'Mova as peças, capture, dê xeque e encontre o xeque-mate em um lance.',
  levels: 5,
  rounds: 8,
  timed: true,
  scene: 'sala',
  generate(level, rng, ctx) {
    if (level === 1) return moveItem(rng);
    if (level === 2)
      return quiz(rng, ctx, XADREZ_FATOS, { objective: 'log-f2-xadrez-pecas', prefix: 'xad:fato' });
    if (level === 3) return captureItem(rng);
    if (level === 4) return checkItem(rng);
    return mateItem(rng);
  },
};

export { MATE_FALLBACK };
