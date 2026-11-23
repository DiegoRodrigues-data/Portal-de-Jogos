// Regras do jogo de damas (regras oficiais brasileiras da Confederação Brasileira de Damas,
// jogo de 64 casas), puras e sem estado: posição inicial, gerador de lances, jogar um
// lance e fim de partida. Servem também à Dama Rápida (tabuleiro 6×6).
//
// Resumo das regras implementadas:
// - Joga-se nas casas escuras; a casa do canto de baixo à esquerda de cada jogador é escura.
//   As brancas (quem começa) ficam embaixo e sobem.
// - Peça comum anda uma casa para a frente na diagonal e captura para a frente E para trás.
// - Captura obrigatória, em cadeia (o lance só acaba quando não dá para capturar mais) e,
//   com `majority`, pela lei da maioria: deve-se capturar o maior número de peças possível
//   (a quantidade manda: uma dama vale o mesmo que uma peça).
// - As peças capturadas só saem do tabuleiro no fim do lance: não se pula a mesma peça duas
//   vezes e ela continua bloqueando o caminho.
// - A peça que chega à última fila durante uma captura e ainda pode capturar segue como peça
//   comum; só é promovida se terminar o lance lá.
// - Dama de longo alcance: anda quantas casas livres quiser na diagonal e captura de longe,
//   podendo parar em qualquer casa livre depois da peça capturada.
// - Perde quem não tem lance (sem peças ou bloqueado). Empate (regra simples escolhida):
//   `kingDraw` lances seguidos (contando os dois jogadores) só de damas, sem captura nem
//   movimento de peça comum, ou a mesma posição pela terceira vez com o mesmo jogador da vez.

/** 1 = brancas (embaixo, começam), -1 = pretas (em cima). */
export type Side = 1 | -1;

/** Conteúdo de uma casa: 0 vazia, ±1 peça comum, ±2 dama (o sinal é o lado). */
export type Cells = number[];

export type Position = {
  size: number;
  cells: Cells;
  turn: Side;
  /** Lances seguidos só de damas, sem captura (zera com captura ou movimento de peça comum). */
  quiet: number;
};

/** Um lance: a casa de saída, as casas onde pousa (uma por captura, ou só o destino) e as peças capturadas. */
export type Move = { from: number; path: number[]; captured: number[]; promotes: boolean };

export type BoardRules = {
  /** Lado do tabuleiro (8 na Dama, 6 na Dama Rápida). */
  size: number;
  /** Fileiras ocupadas por cada lado no começo. */
  rows: number;
  /** Lei da maioria: capturar o maior número de peças possível. */
  majority: boolean;
  /** Lances seguidos só de damas, sem captura, para o empate. */
  kingDraw: number;
  /** Vezes que a mesma posição se repete para o empate. */
  repetitions: number;
};

export const MAN = 1;
export const KING = 2;
const DIRS: [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

export const sideOf = (piece: number): Side | 0 => (piece > 0 ? 1 : piece < 0 ? -1 : 0);
export const isKing = (piece: number) => Math.abs(piece) === KING;
export const isDark = (size: number, sq: number) => (Math.floor(sq / size) + (sq % size)) % 2 === 1;
/** Fileira em que a peça de `side` vira dama. */
export const crownRow = (size: number, side: Side) => (side === 1 ? 0 : size - 1);
export const destination = (m: Move) => m.path[m.path.length - 1];

/** Casa a partir da notação "c3" (coluna a.., fileira 1 embaixo, do lado das brancas). */
export function square(size: number, name: string): number {
  const c = name.charCodeAt(0) - 97;
  const row = Number(name.slice(1));
  return (size - row) * size + c;
}

/** Notação "c3" de uma casa. */
export function squareName(size: number, sq: number): string {
  return `${String.fromCharCode(97 + (sq % size))}${size - Math.floor(sq / size)}`;
}

/** Posição inicial: `rows` fileiras de cada lado, nas casas escuras; as brancas começam. */
export function initialPosition(rules: Pick<BoardRules, 'size' | 'rows'>): Position {
  const { size, rows } = rules;
  const cells: Cells = new Array<number>(size * size).fill(0);
  for (let sq = 0; sq < size * size; sq++) {
    const r = Math.floor(sq / size);
    if (isDark(size, sq)) {
      if (r < rows) {
        cells[sq] = -MAN;
      } else if (r >= size - rows) {
        cells[sq] = MAN;
      }
    }
  }
  return { size, cells, turn: 1, quiet: 0 };
}

/** Posição montada à mão (testes): listas de casas em notação; `K` antes do nome é dama ("Kd4"). */
export function setupPosition(size: number, white: string[], black: string[], turn: Side = 1): Position {
  const cells: Cells = new Array<number>(size * size).fill(0);
  const put = (names: string[], side: Side) => {
    for (const n of names) {
      const king = n.startsWith('K');
      cells[square(size, king ? n.slice(1) : n)] = side * (king ? KING : MAN);
    }
  };
  put(white, 1);
  put(black, -1);
  return { size, cells, turn, quiet: 0 };
}

const inside = (size: number, r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size;

/** Lances sem captura do lado da vez. */
function quietMoves(pos: Position): Move[] {
  const { size, cells, turn } = pos;
  const out: Move[] = [];
  for (let sq = 0; sq < cells.length; sq++) {
    const piece = cells[sq];
    if (sideOf(piece) !== turn) {
      continue;
    }
    const r = Math.floor(sq / size);
    const c = sq % size;
    if (isKing(piece)) {
      for (const [dr, dc] of DIRS) {
        for (
          let rr = r + dr, cc = c + dc;
          inside(size, rr, cc) && cells[rr * size + cc] === 0;
          rr += dr, cc += dc
        ) {
          out.push({ from: sq, path: [rr * size + cc], captured: [], promotes: false });
        }
      }
    } else {
      const dr = turn === 1 ? -1 : 1;
      for (const dc of [-1, 1]) {
        const rr = r + dr;
        const cc = c + dc;
        if (inside(size, rr, cc) && cells[rr * size + cc] === 0) {
          out.push({ from: sq, path: [rr * size + cc], captured: [], promotes: rr === crownRow(size, turn) });
        }
      }
    }
  }
  return out;
}

/**
 * Busca em profundidade das capturas de uma peça (já tirada da casa de saída): as peças
 * capturadas ficam no tabuleiro (bloqueiam) e marcadas em `taken` (não se pula de novo).
 * Só guarda as sequências que não podem continuar.
 */
function captureTree(
  cells: Cells,
  size: number,
  piece: number,
  from: number,
  at: number,
  path: number[],
  captured: number[],
  taken: Uint8Array,
  out: Move[],
) {
  const side = sideOf(piece);
  const king = isKing(piece);
  const r = Math.floor(at / size);
  const c = at % size;
  let extended = false;
  for (const [dr, dc] of DIRS) {
    let rr = r + dr;
    let cc = c + dc;
    if (king) {
      while (inside(size, rr, cc) && cells[rr * size + cc] === 0) {
        rr += dr;
        cc += dc;
      }
    }
    if (!inside(size, rr, cc)) {
      continue;
    }
    const victim = rr * size + cc;
    if (sideOf(cells[victim]) !== -side || taken[victim]) {
      continue;
    }
    rr += dr;
    cc += dc;
    while (inside(size, rr, cc) && cells[rr * size + cc] === 0) {
      const land = rr * size + cc;
      taken[victim] = 1;
      path.push(land);
      captured.push(victim);
      captureTree(cells, size, piece, from, land, path, captured, taken, out);
      path.pop();
      captured.pop();
      taken[victim] = 0;
      extended = true;
      if (!king) {
        break; // a peça comum pousa logo atrás
      }
      rr += dr;
      cc += dc;
    }
  }
  if (!extended && path.length > 0) {
    const end = path[path.length - 1];
    out.push({
      from,
      path: [...path],
      captured: [...captured],
      promotes: !king && Math.floor(end / size) === crownRow(size, side as Side),
    });
  }
}

/** Todas as capturas completas do lado da vez (sem a lei da maioria). */
export function captureMoves(pos: Position): Move[] {
  const { size, turn } = pos;
  const cells = pos.cells.slice();
  const out: Move[] = [];
  const taken = new Uint8Array(cells.length);
  for (let sq = 0; sq < cells.length; sq++) {
    const piece = cells[sq];
    if (sideOf(piece) !== turn) {
      continue;
    }
    cells[sq] = 0; // a peça sai da casa: a dama pode passar por ela de novo
    captureTree(cells, size, piece, sq, sq, [], [], taken, out);
    cells[sq] = piece;
  }
  // mesma saída, mesmo destino e mesmas peças capturadas (em outra ordem) é o mesmo lance
  const seen = new Set<string>();
  return out.filter((m) => {
    const key = `${m.from}>${destination(m)}:${[...m.captured].sort((a, b) => a - b).join(',')}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/** Lances legais do lado da vez: captura obrigatória (pela maioria, se a regra valer). */
export function legalMoves(pos: Position, rules: Pick<BoardRules, 'majority'>): Move[] {
  const caps = captureMoves(pos);
  if (caps.length === 0) {
    return quietMoves(pos);
  }
  if (!rules.majority) {
    return caps;
  }
  const most = Math.max(...caps.map((m) => m.captured.length));
  return caps.filter((m) => m.captured.length === most);
}

/** A posição depois do lance (nova; a original não muda). */
export function play(pos: Position, move: Move): Position {
  const cells = pos.cells.slice();
  const piece = cells[move.from];
  cells[move.from] = 0;
  for (const sq of move.captured) {
    cells[sq] = 0;
  }
  cells[destination(move)] = move.promotes ? Math.sign(piece) * KING : piece;
  return {
    size: pos.size,
    cells,
    turn: -pos.turn as Side,
    quiet: isKing(piece) && move.captured.length === 0 ? pos.quiet + 1 : 0,
  };
}

/** Chave da posição (casas e lado da vez), para contar repetições. */
export function positionKey(pos: Position): string {
  return `${pos.turn}|${pos.cells.join(',')}`;
}

export type EndReason = 'pieces' | 'blocked' | 'kings' | 'repetition';
export type Outcome = { winner: Side | 0; reason: EndReason };

/**
 * Fim da partida, ou null se segue. `moves` são os lances legais da posição e `seen`
 * quantas vezes ela já apareceu (contando esta).
 */
export function outcome(pos: Position, moves: Move[], rules: BoardRules, seen = 1): Outcome | null {
  if (moves.length === 0) {
    const hasPieces = pos.cells.some((p) => sideOf(p) === pos.turn);
    return { winner: -pos.turn as Side, reason: hasPieces ? 'blocked' : 'pieces' };
  }
  if (pos.quiet >= rules.kingDraw) {
    return { winner: 0, reason: 'kings' };
  }
  if (seen >= rules.repetitions) {
    return { winner: 0, reason: 'repetition' };
  }
  return null;
}

/** Peças de um lado: [comuns, damas]. */
export function countPieces(pos: Position, side: Side): [number, number] {
  let men = 0;
  let kings = 0;
  for (const p of pos.cells) {
    if (sideOf(p) === side) {
      if (isKing(p)) {
        kings++;
      } else {
        men++;
      }
    }
  }
  return [men, kings];
}

/** Contagem de lances até a profundidade `depth` (perft), para testar o gerador. */
export function perft(pos: Position, rules: Pick<BoardRules, 'majority'>, depth: number): number {
  if (depth === 0) {
    return 1;
  }
  const moves = legalMoves(pos, rules);
  if (depth === 1) {
    return moves.length;
  }
  let n = 0;
  for (const m of moves) {
    n += perft(play(pos, m), rules, depth - 1);
  }
  return n;
}
