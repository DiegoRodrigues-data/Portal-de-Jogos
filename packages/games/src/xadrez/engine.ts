// Xadrez do Guará: a partida em cima do motor do Peão Brabo (engine/, cópia versionada).
// O motor sabe os lances legais (roque, en passant, promoção), xeque, mate e afogamento e
// escolhe o lance do Guará (`pickMove`, que joga "como gente" pelo Elo). Aqui ficam o que
// é da partida: vez de quem, seleção e lances possíveis da peça tocada, promoção com
// escolha, empates (repetição, 50 lances, material), dica, desfazer, pontos e o tempo que
// o Guará "pensa". Puro e determinístico: aleatoriedade por `rng`, relógio por `dt`, e a
// busca do motor limitada por nós (o relógio dela fica parado), nunca por tempo.
//
// Casas: 0..63, `rank * 8 + file`, rank 0 = 1ª fileira (lado das brancas), file 0 = coluna a.
import { AgeTuning, NO_TUNING } from '../shared/age';
import {
  BISHOP,
  Board,
  KNIGHT,
  moveCaptured,
  moveFrom,
  movePiece,
  movePromo,
  moveTo,
  moveToUci,
  PAWN,
  QUEEN,
  ROOK,
  F_CASTLE,
} from './engine/board';
import { analyze, pickMove, START_FEN } from './engine/index';

export { START_FEN };

export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Piece = { type: PieceType; color: Color };
export type Square = number;
export type Phase = 'start' | 'playing' | 'paused' | 'over';
export type Mode = 'guara' | 'dois';

/** Níveis do Guará (Elo do `pickMove`). `blunder`: chance extra de erro (o Filhote erra mais). `helpers`: dica e desfazer. */
export const LEVELS = [
  { id: 'guara-250', elo: 250, blunder: 0.25, helpers: true },
  { id: 'guara-400', elo: 400, blunder: 0, helpers: true },
  { id: 'guara-600', elo: 600, blunder: 0, helpers: true },
  { id: 'guara-800', elo: 800, blunder: 0, helpers: false },
  { id: 'guara-1000', elo: 1000, blunder: 0, helpers: false },
] as const;

/** `mode` da telemetria no jogo a dois no mesmo aparelho. */
export const TWO_PLAYERS = 'dois-jogadores';

export const RULES = {
  /** Segundos que o Guará "pensa" antes de jogar (os menores ganham mais tempo para ver). */
  thinkTime: 0.9,
  /** Busca da dica: profundidade e orçamento de nós. */
  hintDepth: 4,
  hintNodes: 40000,
  /** Mesma posição 3 vezes = empate; 100 meios-lances sem captura nem peão = empate (50 lances). */
  repetitions: 3,
  fiftyMoves: 100,
  /** Valor das peças (peão, cavalo, bispo, torre, dama) para os pontos de captura. */
  value: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as Record<PieceType, number>,
  /** Pontos: cada ponto de material capturado vale `capture`; vencer vale `win` + Elo / `eloDiv`; empate, metade. */
  capture: 10,
  win: 100,
  eloDiv: 5,
  /** Níveis a partir dos quais vencer mostra o convite ao Peão Brabo. */
  inviteFrom: 3,
};

/** Nível sugerido pela idade (6 anos: Filhote; 9 ou mais: o 4º). Sem idade, o 2º. */
export function levelForAge(age?: number | null): number {
  if (age === undefined || age === null || !Number.isFinite(age)) {
    return 1;
  }
  return Math.max(0, Math.min(3, Math.floor(age) - 6));
}

export type EndReason = 'mate' | 'afogamento' | 'repeticao' | 'cinquenta' | 'material';
export type Outcome = { winner: Color | null; reason: EndReason };

export type Message =
  | 'check' // o rei de quem joga está em xeque
  | 'giveCheck' // quem jogou deu xeque
  | 'leavesCheck' // tentou um lance que deixa o próprio rei em perigo
  | 'noMoves' // tocou numa peça que não tem lance
  | 'notYours'; // tocou numa peça do outro

export type EngineEvent =
  | { kind: 'move'; by: Color; capture: PieceType | null; check: boolean; castle: boolean; promo: boolean }
  | { kind: 'illegal' }
  | { kind: 'hint' }
  | { kind: 'undo' }
  | { kind: 'end'; outcome: Outcome };

export type Target = { to: Square; capture: boolean };

export type Game = {
  phase: Phase;
  mode: Mode;
  level: number;
  /** Cor de quem joga contra o Guará (no jogo a dois, as brancas são "a criança"). */
  human: Color;
  tuning: AgeTuning;
  board: Board;
  /** Posições (FEN) desde o início, a atual no fim; lances UCI e o que cada um capturou. */
  fens: string[];
  moves: string[];
  captures: (PieceType | null)[];
  legal: number[];
  selected: Square | null;
  targets: Target[];
  cursor: Square;
  /** Lance de peão até a última fileira esperando a escolha da peça. */
  promo: { from: Square; to: Square } | null;
  hint: { from: Square; to: Square } | null;
  hints: number;
  undos: number;
  /** Segundos até o Guará jogar. */
  think: number;
  outcome: Outcome | null;
  message: Message | null;
  flipped: boolean;
  time: number;
  events: EngineEvent[];
};

const TYPES: PieceType[] = ['p', 'p', 'n', 'b', 'r', 'q', 'k'];
const PROMO_CODE: Record<PieceType, number> = { p: 0, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: 0 };

/** Casa do motor (0x88) → casa do jogo (0..63) e volta. */
export const toSquare = (s88: number): Square => (s88 >> 4) * 8 + (s88 & 7);
export const to88 = (sq: Square): number => ((sq >> 3) << 4) | (sq & 7);
export const squareName = (sq: Square) => `${'abcdefgh'[sq & 7]}${(sq >> 3) + 1}`;
export const colorOf = (side: number): Color => (side === 0 ? 'w' : 'b');
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

export function createGame(tuning: AgeTuning = NO_TUNING): Game {
  const board = new Board(START_FEN);
  return {
    phase: 'start',
    mode: 'guara',
    level: 1,
    human: 'w',
    tuning,
    board,
    fens: [START_FEN],
    moves: [],
    captures: [],
    legal: board.legalMoves(),
    selected: null,
    targets: [],
    cursor: 12, // e2
    promo: null,
    hint: null,
    hints: 0,
    undos: 0,
    think: 0,
    outcome: null,
    message: null,
    flipped: false,
    time: 0,
    events: [],
  };
}

export type MatchOptions = { mode?: Mode; level?: number; human?: Color; fen?: string };

/** Começa uma partida (a posição inicial ou `fen`, para os testes). */
export function startMatch(g: Game, opts: MatchOptions = {}) {
  g.mode = opts.mode ?? g.mode;
  g.level = Math.max(0, Math.min(LEVELS.length - 1, opts.level ?? g.level));
  g.human = opts.human ?? g.human;
  const fen = opts.fen ?? START_FEN;
  g.board = new Board(fen);
  g.fens = [g.board.toFen()];
  g.moves = [];
  g.captures = [];
  g.legal = g.board.legalMoves();
  g.selected = null;
  g.targets = [];
  g.cursor = g.human === 'w' || g.mode === 'dois' ? 12 : 52; // e2 / e7
  g.promo = null;
  g.hint = null;
  g.hints = 0;
  g.undos = 0;
  g.outcome = null;
  g.message = null;
  g.flipped = g.mode === 'guara' && g.human === 'b';
  g.time = 0;
  g.events.length = 0;
  g.phase = 'playing';
  g.think = guaraTurn(g) ? thinkTime(g) : 0;
  g.message = g.board.inCheck() ? 'check' : null;
  finish(g);
}

export const turn = (g: Game): Color => colorOf(g.board.side);
/** É a vez do Guará (contra o Guará, na cor que não é a da criança)? */
export const guaraTurn = (g: Game) => g.mode === 'guara' && turn(g) !== g.human;
/** Quem toca no tabuleiro pode jogar agora? */
export const humanTurn = (g: Game) => g.phase === 'playing' && !g.outcome && !guaraTurn(g) && !g.promo;
/** Dica e desfazer valem no jogo a dois e nos níveis fáceis. */
export const helpersOn = (g: Game) => g.mode === 'dois' || LEVELS[g.level]!.helpers;
const thinkTime = (g: Game) => RULES.thinkTime * g.tuning.time;

export function pieceAt(g: Game, sq: Square): Piece | null {
  const p = g.board.sq[to88(sq)]!;
  if (!p) {
    return null;
  }
  return { type: TYPES[p & 7]!, color: p & 8 ? 'b' : 'w' };
}

/** Casa do rei em xeque (de quem está na vez), ou null. */
export function checkSquare(g: Game): Square | null {
  return g.board.inCheck() ? toSquare(g.board.king[g.board.side]!) : null;
}

/** Último lance (origem e destino), para o destaque e a animação. */
export function lastMove(g: Game): { from: Square; to: Square } | null {
  const uci = g.moves[g.moves.length - 1];
  return uci ? { from: parseName(uci.slice(0, 2)), to: parseName(uci.slice(2, 4)) } : null;
}

const parseName = (n: string): Square => (n.charCodeAt(1) - 49) * 8 + (n.charCodeAt(0) - 97);

/** Lances possíveis da peça em `sq` (a promoção conta uma vez: a peça é escolhida depois). */
export function targetsFrom(g: Game, sq: Square): Target[] {
  const from = to88(sq);
  const seen = new Set<number>();
  const out: Target[] = [];
  for (const m of g.legal) {
    if (moveFrom(m) !== from || seen.has(moveTo(m))) {
      continue;
    }
    seen.add(moveTo(m));
    out.push({ to: toSquare(moveTo(m)), capture: moveCaptured(m) !== 0 });
  }
  return out;
}

/** Lance pseudolegal (a peça anda assim) mas proibido porque deixa o próprio rei em perigo? */
function leavesKingInDanger(g: Game, from: Square, to: Square): boolean {
  const buf = new Int32Array(256);
  const n = g.board.genMoves(buf, 0, false);
  for (let i = 0; i < n; i++) {
    const m = buf[i]!;
    if (moveFrom(m) === to88(from) && moveTo(m) === to88(to)) {
      return true; // existe no gerador, mas não está entre os legais
    }
  }
  return false;
}

/** Toque (ou Enter) numa casa: escolhe a peça, joga para uma casa marcada ou desmarca. */
export function tap(g: Game, sq: Square) {
  if (!humanTurn(g)) {
    return;
  }
  g.cursor = sq;
  const piece = pieceAt(g, sq);
  const mine = piece?.color === turn(g);
  if (g.selected !== null && g.selected !== sq) {
    if (g.targets.some((t) => t.to === sq)) {
      play(g, g.selected, sq);
      return;
    }
    if (!mine && leavesKingInDanger(g, g.selected, sq)) {
      g.message = 'leavesCheck';
      g.events.push({ kind: 'illegal' });
      return;
    }
  }
  if (mine) {
    if (g.selected === sq) {
      deselect(g);
      return;
    }
    g.selected = sq;
    g.targets = targetsFrom(g, sq);
    g.message = g.targets.length === 0 ? 'noMoves' : g.board.inCheck() ? 'check' : null;
    return;
  }
  deselect(g);
  if (piece) {
    g.message = 'notYours';
  }
}

function deselect(g: Game) {
  g.selected = null;
  g.targets = [];
  g.message = g.board.inCheck() ? 'check' : null;
}

/** Joga de `from` para `to`; peão na última fileira espera a escolha da peça (`choosePromotion`). */
function play(g: Game, from: Square, to: Square) {
  const options = g.legal.filter((m) => moveFrom(m) === to88(from) && moveTo(m) === to88(to));
  if (options.length === 0) {
    return;
  }
  if (options.some((m) => movePromo(m) !== 0)) {
    g.promo = { from, to };
    g.selected = from;
    g.targets = [];
    return;
  }
  applyMove(g, options[0]!);
}

/** Escolha da peça na promoção (padrão: dama). */
export function choosePromotion(g: Game, type: PieceType = 'q') {
  const p = g.promo;
  if (!p || g.phase !== 'playing') {
    return;
  }
  const code = PROMO_CODE[type] || QUEEN;
  const m = g.legal.find(
    (x) => moveFrom(x) === to88(p.from) && moveTo(x) === to88(p.to) && movePromo(x) === code,
  );
  g.promo = null;
  if (m) {
    applyMove(g, m);
  } else {
    deselect(g);
  }
}

/** Desiste da promoção (tocou fora da escolha). */
export function cancelPromotion(g: Game) {
  if (g.promo) {
    g.promo = null;
    deselect(g);
  }
}

/** Joga um lance UCI (testes e piloto automático); devolve se era legal. */
export function playUci(g: Game, uci: string): boolean {
  const m = g.legal.find((x) => moveToUci(x) === uci);
  if (!m || g.phase !== 'playing' || g.outcome) {
    return false;
  }
  applyMove(g, m);
  return true;
}

function applyMove(g: Game, m: number) {
  const by = turn(g);
  const captured = moveCaptured(m);
  g.board.make(m);
  // o tabuleiro recomeça da FEN a cada lance: a pilha de histórico dele nunca enche
  const fen = g.board.toFen();
  g.board = new Board(fen);
  g.fens.push(fen);
  g.moves.push(moveToUci(m));
  g.captures.push(captured ? TYPES[captured & 7]! : null);
  g.legal = g.board.legalMoves();
  g.selected = null;
  g.targets = [];
  g.hint = null;
  g.cursor = toSquare(moveTo(m));
  const check = g.board.inCheck();
  g.events.push({
    kind: 'move',
    by,
    capture: captured ? TYPES[captured & 7]! : null,
    check,
    castle: (m & F_CASTLE) !== 0,
    promo: movePromo(m) !== 0 && (movePiece(m) & 7) === PAWN,
  });
  // contra o Guará: xeque no rei dele é "você deu xeque"; no rei da criança (ou no jogo a dois), "perigo"
  g.message = check ? (guaraTurn(g) ? 'giveCheck' : 'check') : null;
  g.think = guaraTurn(g) ? thinkTime(g) : 0;
  finish(g);
}

/** A partida acabou? (mate, afogamento, repetição, 50 lances, material insuficiente) */
export function outcomeOf(board: Board, fens: string[], legal = board.legalMoves()): Outcome | null {
  const side = colorOf(board.side);
  if (legal.length === 0) {
    return board.inCheck() ? { winner: other(side), reason: 'mate' } : { winner: null, reason: 'afogamento' };
  }
  if (board.insufficientMaterial()) {
    return { winner: null, reason: 'material' };
  }
  if (board.halfmove >= RULES.fiftyMoves) {
    return { winner: null, reason: 'cinquenta' };
  }
  const key = (f: string) => f.split(' ').slice(0, 4).join(' ');
  const now = key(fens[fens.length - 1]!);
  if (fens.filter((f) => key(f) === now).length >= RULES.repetitions) {
    return { winner: null, reason: 'repeticao' };
  }
  return null;
}

function finish(g: Game) {
  const o = outcomeOf(g.board, g.fens, g.legal);
  if (o) {
    g.outcome = o;
    g.phase = 'over';
    g.selected = null;
    g.targets = [];
    g.events.push({ kind: 'end', outcome: o });
  }
}

/** Relógio: conta o tempo e faz o Guará jogar quando termina de "pensar". */
export function step(g: Game, dt: number, rng: () => number) {
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (guaraTurn(g) && !g.outcome) {
    g.think -= dt;
    if (g.think <= 0) {
      guaraMove(g, rng);
    }
  }
}

/** O lance do Guará, já (o motor joga pelo Elo do nível; busca limitada por nós). */
export function guaraMove(g: Game, rng: () => number) {
  if (g.outcome || g.legal.length === 0) {
    return;
  }
  const level = LEVELS[g.level]!;
  const pick = pickMove(g.fens[g.fens.length - 1]!, {
    elo: level.elo,
    blunderRate: level.blunder,
    rng,
    now: () => 0,
  });
  playUci(g, pick.uci);
}

/** Dica: o melhor lance pelo motor (origem e destino ficam marcados). */
export function hint(g: Game): boolean {
  if (!humanTurn(g) || !helpersOn(g)) {
    return false;
  }
  const r = analyze(g.fens[g.fens.length - 1]!, {
    maxDepth: RULES.hintDepth,
    maxNodes: RULES.hintNodes,
    now: () => 0,
  });
  if (!r.best) {
    return false;
  }
  const from = parseName(r.best.slice(0, 2));
  g.hint = { from, to: parseName(r.best.slice(2, 4)) };
  g.selected = from;
  g.targets = targetsFrom(g, from);
  g.cursor = from;
  g.hints++;
  g.events.push({ kind: 'hint' });
  return true;
}

/** Desfaz o último lance de quem joga (contra o Guará, também a resposta dele). */
export function undo(g: Game): boolean {
  if (g.phase !== 'playing' || g.outcome || !helpersOn(g) || g.moves.length === 0) {
    return false;
  }
  let plies = 1;
  if (g.mode === 'guara' && !guaraTurn(g)) {
    plies = 2; // volta a resposta do Guará e o lance da criança
  }
  plies = Math.min(plies, g.moves.length);
  // não desfaz o primeiro lance do Guará quando ele começou de brancas
  if (g.mode === 'guara' && g.human === 'b' && g.moves.length - plies < 1) {
    if (g.moves.length < 2) {
      return false;
    }
    plies = g.moves.length - 1;
  }
  g.fens.length -= plies;
  g.moves.length -= plies;
  g.captures.length -= plies;
  g.board = new Board(g.fens[g.fens.length - 1]!);
  g.legal = g.board.legalMoves();
  g.selected = null;
  g.targets = [];
  g.hint = null;
  g.promo = null;
  g.undos++;
  g.message = g.board.inCheck() ? 'check' : null;
  g.think = guaraTurn(g) ? thinkTime(g) : 0;
  g.events.push({ kind: 'undo' });
  return true;
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** Gira o tabuleiro (a fileira de baixo passa a ser a de cima). */
export function flip(g: Game) {
  g.flipped = !g.flipped;
}

/** Cursor do teclado: as setas andam como aparecem na tela (o tabuleiro pode estar girado). */
export function moveCursor(g: Game, dx: number, dy: number) {
  const s = g.flipped ? -1 : 1;
  const file = Math.max(0, Math.min(7, (g.cursor & 7) + dx * s));
  const rank = Math.max(0, Math.min(7, (g.cursor >> 3) - dy * s));
  g.cursor = rank * 8 + file;
}

/** Material capturado por `by` (peão 1, cavalo e bispo 3, torre 5, dama 9). */
export function material(g: Game, by: Color): number {
  let sum = 0;
  g.captures.forEach((c, i) => {
    const mover = colorOf((startSide(g) + i) % 2);
    if (c && mover === by) {
      sum += RULES.value[c];
    }
  });
  return sum;
}

/** Peças capturadas por `by`, na ordem. */
export function capturedBy(g: Game, by: Color): PieceType[] {
  return g.captures.filter((c, i): c is PieceType => !!c && colorOf((startSide(g) + i) % 2) === by);
}

const startSide = (g: Game) => (g.fens[0]!.split(' ')[1] === 'b' ? 1 : 0);

/** Lances feitos por `by`. */
export const movesBy = (g: Game, by: Color) =>
  g.moves.filter((_, i) => colorOf((startSide(g) + i) % 2) === by).length;

/** Resultado para quem joga: 1 vitória, 0.5 empate, 0 derrota (no jogo a dois, pelas brancas). */
export function outcomeFor(g: Game): number {
  const o = g.outcome;
  if (!o) {
    return 0;
  }
  return o.winner === null ? 0.5 : o.winner === g.human ? 1 : 0;
}

/** Pontos da partida: material capturado × 10 + vitória (100 + Elo/5) ou metade no empate. */
export function scoreOf(g: Game): number {
  const elo = g.mode === 'guara' ? LEVELS[g.level]!.elo : 0;
  const bonus = RULES.win + elo / RULES.eloDiv;
  return Math.round(material(g, g.human) * RULES.capture + (g.outcome ? outcomeFor(g) * bonus : 0));
}

/** `mode` da telemetria: o nível do Guará ("guara-400") ou "dois-jogadores". */
export const modeId = (g: Game) => (g.mode === 'dois' ? TWO_PLAYERS : LEVELS[g.level]!.id);
