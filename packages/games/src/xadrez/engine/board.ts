// Copiado do motor do Peão Brabo (../Xadrez/packages/engine/src/board.ts) em 2026-11-23, sem mudança de lógica.
// Cópia versionada: ao mexer no original, traga de novo e rode os testes de perft (engine/perft.test.ts).
// Representação do tabuleiro em 0x88, geração de lances, fazer/desfazer lance, FEN e zobrist.
//
// Casas: sq = (linha << 4) | coluna, linha 0 = primeira fileira (lado das brancas).
// Uma casa é válida quando (sq & 0x88) === 0.
// Peças: tipo | (cor << 3), com tipo 1..6 (P, N, B, R, Q, K) e cor 0 = brancas, 1 = pretas. 0 = vazio.
//
// Lance codificado em um inteiro (29 bits):
//   bits 0-6 origem, 7-13 destino, 14-16 promoção (tipo), 17-20 flags,
//   21-24 peça que se move, 25-28 peça capturada (0 se não houver).

import { EG_PST, MG_PST, PHASE_INC } from './pst';

export const WHITE = 0;
export const BLACK = 1;

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

export const F_EP = 1 << 18;
export const F_CASTLE = 1 << 19;
export const F_DOUBLE = 1 << 20;

export const CASTLE_WK = 1;
export const CASTLE_WQ = 2;
export const CASTLE_BK = 4;
export const CASTLE_BQ = 8;

export const KNIGHT_OFFSETS = [33, 31, 18, 14, -33, -31, -18, -14];
export const KING_OFFSETS = [1, -1, 16, -16, 15, 17, -15, -17];
export const DIAG_OFFSETS = [15, 17, -15, -17];
export const ORTHO_OFFSETS = [1, -1, 16, -16];

/** Número máximo de lances guardados na pilha de histórico (partida a partir da FEN + busca). */
const MAX_HIST = 1024;

export const moveFrom = (m: number): number => m & 127;
export const moveTo = (m: number): number => (m >> 7) & 127;
export const movePromo = (m: number): number => (m >> 14) & 7;
export const movePiece = (m: number): number => (m >> 21) & 15;
export const moveCaptured = (m: number): number => (m >> 25) & 15;

function mkMove(
  from: number,
  to: number,
  piece: number,
  captured: number,
  promo: number,
  flags: number,
): number {
  return from | (to << 7) | (promo << 14) | flags | (piece << 21) | (captured << 25);
}

// ---------------------------------------------------------------------------------------------
// Zobrist (gerado por PRNG determinístico; duas metades de 32 bits)

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
}

const Z_PIECE_LO = new Int32Array(16 * 128);
const Z_PIECE_HI = new Int32Array(16 * 128);
const Z_CASTLE_LO = new Int32Array(16);
const Z_CASTLE_HI = new Int32Array(16);
const Z_EP_LO = new Int32Array(8);
const Z_EP_HI = new Int32Array(8);
let Z_SIDE_LO = 0;
let Z_SIDE_HI = 0;
{
  const r = mulberry32(0x5eed1234);
  for (let i = 0; i < 16 * 128; i++) {
    Z_PIECE_LO[i] = r();
    Z_PIECE_HI[i] = r();
  }
  // Direitos de roque: cada combinação é o XOR dos bits individuais.
  const bitLo = [r(), r(), r(), r()];
  const bitHi = [r(), r(), r(), r()];
  for (let c = 0; c < 16; c++) {
    let lo = 0;
    let hi = 0;
    for (let b = 0; b < 4; b++) {
      if (c & (1 << b)) {
        lo ^= bitLo[b]!;
        hi ^= bitHi[b]!;
      }
    }
    Z_CASTLE_LO[c] = lo;
    Z_CASTLE_HI[c] = hi;
  }
  for (let f = 0; f < 8; f++) {
    Z_EP_LO[f] = r();
    Z_EP_HI[f] = r();
  }
  Z_SIDE_LO = r();
  Z_SIDE_HI = r();
}

/** Máscara de direitos de roque que sobrevivem a um lance que toca a casa. */
const CASTLE_MASK = new Int8Array(128).fill(15);
CASTLE_MASK[0x00] = 15 & ~CASTLE_WQ; // a1
CASTLE_MASK[0x04] = 15 & ~(CASTLE_WK | CASTLE_WQ); // e1
CASTLE_MASK[0x07] = 15 & ~CASTLE_WK; // h1
CASTLE_MASK[0x70] = 15 & ~CASTLE_BQ; // a8
CASTLE_MASK[0x74] = 15 & ~(CASTLE_BK | CASTLE_BQ); // e8
CASTLE_MASK[0x77] = 15 & ~CASTLE_BK; // h8

function charToPiece(ch: string): number {
  const lower = ch.toLowerCase();
  const type = 'pnbrqk'.indexOf(lower) + 1;
  if (type === 0) return 0;
  return ch === lower ? type | (BLACK << 3) : type;
}

function pieceToChar(p: number): string {
  const type = p & 7;
  const ch = ' pnbrqk'[type] ?? '?';
  return p >> 3 ? ch : ch.toUpperCase();
}

export function squareName(s: number): string {
  return 'abcdefgh'[s & 7]! + String((s >> 4) + 1);
}

export function parseSquare(name: string): number {
  if (name.length !== 2) return -1;
  const f = name.charCodeAt(0) - 97;
  const r = name.charCodeAt(1) - 49;
  if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
  return (r << 4) | f;
}

export function moveToUci(m: number): string {
  const promo = movePromo(m);
  return squareName(moveFrom(m)) + squareName(moveTo(m)) + (promo ? ' pnbrqk'[promo]! : '');
}

// ---------------------------------------------------------------------------------------------

export class Board {
  readonly sq = new Int8Array(128);
  side = WHITE;
  castling = 0;
  ep = -1;
  halfmove = 0;
  fullmove = 1;
  readonly king = new Int32Array(2);
  hashLo = 0;
  hashHi = 0;
  /** Soma material + PST de meio-jogo e final por cor (incremental). */
  readonly mg = new Int32Array(2);
  readonly eg = new Int32Array(2);
  phase = 0;
  /** Contagem de peças por código de peça. */
  readonly count = new Int8Array(16);
  /** Quantos lances foram feitos desde a posição carregada (índice da pilha de histórico). */
  ply = 0;

  private readonly hLo = new Int32Array(MAX_HIST);
  private readonly hHi = new Int32Array(MAX_HIST);
  private readonly hCastle = new Int8Array(MAX_HIST);
  private readonly hEp = new Int16Array(MAX_HIST);
  private readonly hHalf = new Int16Array(MAX_HIST);

  constructor(fen?: string) {
    if (fen !== undefined) this.load(fen);
  }

  // ------------------------------------------------------------------ FEN

  load(fen: string): void {
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 2) throw new Error(`FEN inválida: ${fen}`);
    this.sq.fill(0);
    this.mg.fill(0);
    this.eg.fill(0);
    this.count.fill(0);
    this.phase = 0;
    this.ply = 0;
    this.king[0] = -1;
    this.king[1] = -1;

    const rows = parts[0]!.split('/');
    if (rows.length !== 8) throw new Error(`FEN inválida (fileiras): ${fen}`);
    for (let i = 0; i < 8; i++) {
      const r = 7 - i;
      let f = 0;
      for (const ch of rows[i]!) {
        if (ch >= '1' && ch <= '8') {
          f += ch.charCodeAt(0) - 48;
          continue;
        }
        const p = charToPiece(ch);
        if (p === 0 || f > 7) throw new Error(`FEN inválida (peça '${ch}'): ${fen}`);
        const s = (r << 4) | f;
        if ((p & 7) === KING) {
          if (this.king[p >> 3]! !== -1) throw new Error(`FEN inválida (dois reis): ${fen}`);
          this.king[p >> 3] = s;
        }
        this.put(p, s);
        f++;
      }
      if (f !== 8) throw new Error(`FEN inválida (fileira ${8 - i}): ${fen}`);
    }
    if (this.king[0]! < 0 || this.king[1]! < 0) throw new Error(`FEN inválida (rei ausente): ${fen}`);

    const stm = parts[1];
    if (stm !== 'w' && stm !== 'b') throw new Error(`FEN inválida (vez): ${fen}`);
    this.side = stm === 'w' ? WHITE : BLACK;

    let c = 0;
    const cs = parts[2] ?? '-';
    if (cs.includes('K') && this.sq[0x04] === KING && this.sq[0x07] === ROOK) c |= CASTLE_WK;
    if (cs.includes('Q') && this.sq[0x04] === KING && this.sq[0x00] === ROOK) c |= CASTLE_WQ;
    if (cs.includes('k') && this.sq[0x74] === (KING | 8) && this.sq[0x77] === (ROOK | 8)) c |= CASTLE_BK;
    if (cs.includes('q') && this.sq[0x74] === (KING | 8) && this.sq[0x70] === (ROOK | 8)) c |= CASTLE_BQ;
    this.castling = c;

    this.ep = -1;
    const eps = parts[3] ?? '-';
    if (eps !== '-') {
      const e = parseSquare(eps);
      if (e >= 0) {
        // Só guarda a casa de en passant se houver peão inimigo que possa capturar (mantém o hash coerente).
        const captureRank = this.side === WHITE ? 5 : 2;
        if (e >> 4 === captureRank && this.epCapturable(e, this.side)) this.ep = e;
      }
    }
    const hm = parseInt(parts[4] ?? '0', 10);
    const fm = parseInt(parts[5] ?? '1', 10);
    this.halfmove = Number.isFinite(hm) && hm >= 0 ? hm : 0;
    this.fullmove = Number.isFinite(fm) && fm >= 1 ? fm : 1;
    this.computeHash();
  }

  toFen(): string {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.sq[(r << 4) | f]!;
        if (p === 0) {
          empty++;
          continue;
        }
        if (empty) out += String(empty);
        empty = 0;
        out += pieceToChar(p);
      }
      if (empty) out += String(empty);
      if (r > 0) out += '/';
    }
    let cs = '';
    if (this.castling & CASTLE_WK) cs += 'K';
    if (this.castling & CASTLE_WQ) cs += 'Q';
    if (this.castling & CASTLE_BK) cs += 'k';
    if (this.castling & CASTLE_BQ) cs += 'q';
    return [
      out,
      this.side === WHITE ? 'w' : 'b',
      cs || '-',
      this.ep >= 0 ? squareName(this.ep) : '-',
      String(this.halfmove),
      String(this.fullmove),
    ].join(' ');
  }

  /** Há peão do lado `by` que pode capturar en passant na casa `e`? */
  private epCapturable(e: number, by: number): boolean {
    const pawn = PAWN | (by << 3);
    // Peões que capturam en passant ficam ao lado do peão que avançou duas casas.
    const behind = by === WHITE ? e - 16 : e + 16;
    const a = behind - 1;
    const b = behind + 1;
    return (!(a & 0x88) && this.sq[a] === pawn) || (!(b & 0x88) && this.sq[b] === pawn);
  }

  private computeHash(): void {
    let lo = 0;
    let hi = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      const p = this.sq[s]!;
      if (p) {
        lo ^= Z_PIECE_LO[p * 128 + s]!;
        hi ^= Z_PIECE_HI[p * 128 + s]!;
      }
    }
    lo ^= Z_CASTLE_LO[this.castling]!;
    hi ^= Z_CASTLE_HI[this.castling]!;
    if (this.ep >= 0) {
      lo ^= Z_EP_LO[this.ep & 7]!;
      hi ^= Z_EP_HI[this.ep & 7]!;
    }
    if (this.side === BLACK) {
      lo ^= Z_SIDE_LO;
      hi ^= Z_SIDE_HI;
    }
    this.hashLo = lo;
    this.hashHi = hi;
  }

  // ------------------------------------------------------------------ peças (sem hash)

  private put(p: number, s: number): void {
    this.sq[s] = p;
    const c = p >> 3;
    this.mg[c] = this.mg[c]! + MG_PST[p * 128 + s]!;
    this.eg[c] = this.eg[c]! + EG_PST[p * 128 + s]!;
    this.count[p] = this.count[p]! + 1;
    this.phase += PHASE_INC[p & 7]!;
  }

  private remove(p: number, s: number): void {
    this.sq[s] = 0;
    const c = p >> 3;
    this.mg[c] = this.mg[c]! - MG_PST[p * 128 + s]!;
    this.eg[c] = this.eg[c]! - EG_PST[p * 128 + s]!;
    this.count[p] = this.count[p]! - 1;
    this.phase -= PHASE_INC[p & 7]!;
  }

  /** Move peça sem alterar contagem/fase. */
  private shift(p: number, from: number, to: number): void {
    this.sq[from] = 0;
    this.sq[to] = p;
    const c = p >> 3;
    this.mg[c] = this.mg[c]! - MG_PST[p * 128 + from]! + MG_PST[p * 128 + to]!;
    this.eg[c] = this.eg[c]! - EG_PST[p * 128 + from]! + EG_PST[p * 128 + to]!;
  }

  // ------------------------------------------------------------------ ataques

  /** A casa `s` é atacada por alguma peça da cor `by`? */
  attacked(s: number, by: number): boolean {
    const sq = this.sq;
    const c8 = by << 3;
    let t: number;
    if (by === WHITE) {
      t = s - 15;
      if (!(t & 0x88) && sq[t] === PAWN) return true;
      t = s - 17;
      if (!(t & 0x88) && sq[t] === PAWN) return true;
    } else {
      t = s + 15;
      if (!(t & 0x88) && sq[t] === (PAWN | 8)) return true;
      t = s + 17;
      if (!(t & 0x88) && sq[t] === (PAWN | 8)) return true;
    }
    const knight = KNIGHT | c8;
    for (let i = 0; i < 8; i++) {
      t = s + KNIGHT_OFFSETS[i]!;
      if (!(t & 0x88) && sq[t] === knight) return true;
    }
    const king = KING | c8;
    for (let i = 0; i < 8; i++) {
      t = s + KING_OFFSETS[i]!;
      if (!(t & 0x88) && sq[t] === king) return true;
    }
    const bishop = BISHOP | c8;
    const rook = ROOK | c8;
    const queen = QUEEN | c8;
    for (let i = 0; i < 4; i++) {
      const d = DIAG_OFFSETS[i]!;
      t = s + d;
      while (!(t & 0x88)) {
        const q = sq[t]!;
        if (q !== 0) {
          if (q === bishop || q === queen) return true;
          break;
        }
        t += d;
      }
    }
    for (let i = 0; i < 4; i++) {
      const d = ORTHO_OFFSETS[i]!;
      t = s + d;
      while (!(t & 0x88)) {
        const q = sq[t]!;
        if (q !== 0) {
          if (q === rook || q === queen) return true;
          break;
        }
        t += d;
      }
    }
    return false;
  }

  /** O lado que joga está em xeque? */
  inCheck(): boolean {
    return this.attacked(this.king[this.side]!, this.side ^ 1);
  }

  // ------------------------------------------------------------------ geração de lances

  /**
   * Gera lances pseudo-legais em `buf` a partir de `start`; devolve o índice final (exclusivo).
   * Com `noisy`, só capturas e promoções (apenas a dama, para a quiescência).
   */
  genMoves(buf: Int32Array, start: number, noisy: boolean): number {
    const sq = this.sq;
    const us = this.side;
    const them = us ^ 1;
    let n = start;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) {
        s += 7;
        continue;
      }
      const p = sq[s]!;
      if (p === 0 || p >> 3 !== us) continue;
      const type = p & 7;
      if (type === PAWN) {
        const fwd = us === WHITE ? 16 : -16;
        const rank = s >> 4;
        const t = s + fwd;
        if (rank === (us === WHITE ? 6 : 1)) {
          // Promoções
          if (sq[t] === 0) {
            buf[n++] = mkMove(s, t, p, 0, QUEEN, 0);
            if (!noisy) {
              buf[n++] = mkMove(s, t, p, 0, ROOK, 0);
              buf[n++] = mkMove(s, t, p, 0, BISHOP, 0);
              buf[n++] = mkMove(s, t, p, 0, KNIGHT, 0);
            }
          }
          for (let k = -1; k <= 1; k += 2) {
            const c = t + k;
            if (c & 0x88) continue;
            const q = sq[c]!;
            if (q !== 0 && q >> 3 === them) {
              buf[n++] = mkMove(s, c, p, q, QUEEN, 0);
              if (!noisy) {
                buf[n++] = mkMove(s, c, p, q, ROOK, 0);
                buf[n++] = mkMove(s, c, p, q, BISHOP, 0);
                buf[n++] = mkMove(s, c, p, q, KNIGHT, 0);
              }
            }
          }
        } else {
          if (!noisy && sq[t] === 0) {
            buf[n++] = mkMove(s, t, p, 0, 0, 0);
            if (rank === (us === WHITE ? 1 : 6) && sq[t + fwd] === 0) {
              buf[n++] = mkMove(s, t + fwd, p, 0, 0, F_DOUBLE);
            }
          }
          for (let k = -1; k <= 1; k += 2) {
            const c = t + k;
            if (c & 0x88) continue;
            const q = sq[c]!;
            if (q !== 0) {
              if (q >> 3 === them) buf[n++] = mkMove(s, c, p, q, 0, 0);
            } else if (c === this.ep) {
              buf[n++] = mkMove(s, c, p, PAWN | (them << 3), 0, F_EP);
            }
          }
        }
      } else if (type === KNIGHT || type === KING) {
        const offs = type === KNIGHT ? KNIGHT_OFFSETS : KING_OFFSETS;
        for (let i = 0; i < 8; i++) {
          const t = s + offs[i]!;
          if (t & 0x88) continue;
          const q = sq[t]!;
          if (q === 0) {
            if (!noisy) buf[n++] = mkMove(s, t, p, 0, 0, 0);
          } else if (q >> 3 === them) {
            buf[n++] = mkMove(s, t, p, q, 0, 0);
          }
        }
      } else {
        const lo = type === ROOK ? 4 : 0;
        const hi = type === BISHOP ? 4 : 8;
        for (let i = lo; i < hi; i++) {
          const d = i < 4 ? DIAG_OFFSETS[i]! : ORTHO_OFFSETS[i - 4]!;
          let t = s + d;
          while (!(t & 0x88)) {
            const q = sq[t]!;
            if (q === 0) {
              if (!noisy) buf[n++] = mkMove(s, t, p, 0, 0, 0);
            } else {
              if (q >> 3 === them) buf[n++] = mkMove(s, t, p, q, 0, 0);
              break;
            }
            t += d;
          }
        }
      }
    }

    // Roques (o lance só é gerado se o rei não passa por casa atacada).
    if (!noisy && this.castling) {
      if (us === WHITE) {
        if (this.castling & CASTLE_WK && sq[0x05] === 0 && sq[0x06] === 0 && sq[0x07] === ROOK) {
          if (!this.attacked(0x04, them) && !this.attacked(0x05, them) && !this.attacked(0x06, them)) {
            buf[n++] = mkMove(0x04, 0x06, KING, 0, 0, F_CASTLE);
          }
        }
        if (
          this.castling & CASTLE_WQ &&
          sq[0x03] === 0 &&
          sq[0x02] === 0 &&
          sq[0x01] === 0 &&
          sq[0x00] === ROOK
        ) {
          if (!this.attacked(0x04, them) && !this.attacked(0x03, them) && !this.attacked(0x02, them)) {
            buf[n++] = mkMove(0x04, 0x02, KING, 0, 0, F_CASTLE);
          }
        }
      } else {
        if (this.castling & CASTLE_BK && sq[0x75] === 0 && sq[0x76] === 0 && sq[0x77] === (ROOK | 8)) {
          if (!this.attacked(0x74, them) && !this.attacked(0x75, them) && !this.attacked(0x76, them)) {
            buf[n++] = mkMove(0x74, 0x76, KING | 8, 0, 0, F_CASTLE);
          }
        }
        if (
          this.castling & CASTLE_BQ &&
          sq[0x73] === 0 &&
          sq[0x72] === 0 &&
          sq[0x71] === 0 &&
          sq[0x70] === (ROOK | 8)
        ) {
          if (!this.attacked(0x74, them) && !this.attacked(0x73, them) && !this.attacked(0x72, them)) {
            buf[n++] = mkMove(0x74, 0x72, KING | 8, 0, 0, F_CASTLE);
          }
        }
      }
    }
    return n;
  }

  // ------------------------------------------------------------------ fazer / desfazer

  make(m: number): void {
    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const piece = (m >> 21) & 15;
    const captured = (m >> 25) & 15;
    const us = this.side;

    const k = this.ply;
    this.hLo[k] = this.hashLo;
    this.hHi[k] = this.hashHi;
    this.hCastle[k] = this.castling;
    this.hEp[k] = this.ep;
    this.hHalf[k] = this.halfmove;

    let lo = this.hashLo;
    let hi = this.hashHi;

    if (captured) {
      const capSq = m & F_EP ? (us === WHITE ? to - 16 : to + 16) : to;
      this.remove(captured, capSq);
      lo ^= Z_PIECE_LO[captured * 128 + capSq]!;
      hi ^= Z_PIECE_HI[captured * 128 + capSq]!;
    }

    lo ^= Z_PIECE_LO[piece * 128 + from]!;
    hi ^= Z_PIECE_HI[piece * 128 + from]!;
    if (promo) {
      const np = promo | (us << 3);
      this.remove(piece, from);
      this.put(np, to);
      lo ^= Z_PIECE_LO[np * 128 + to]!;
      hi ^= Z_PIECE_HI[np * 128 + to]!;
    } else {
      this.shift(piece, from, to);
      lo ^= Z_PIECE_LO[piece * 128 + to]!;
      hi ^= Z_PIECE_HI[piece * 128 + to]!;
      if ((piece & 7) === KING) {
        this.king[us] = to;
        if (m & F_CASTLE) {
          let rf: number;
          let rt: number;
          if (to === 0x06) [rf, rt] = [0x07, 0x05];
          else if (to === 0x02) [rf, rt] = [0x00, 0x03];
          else if (to === 0x76) [rf, rt] = [0x77, 0x75];
          else [rf, rt] = [0x70, 0x73];
          const rook = ROOK | (us << 3);
          this.shift(rook, rf, rt);
          lo ^= Z_PIECE_LO[rook * 128 + rf]! ^ Z_PIECE_LO[rook * 128 + rt]!;
          hi ^= Z_PIECE_HI[rook * 128 + rf]! ^ Z_PIECE_HI[rook * 128 + rt]!;
        }
      }
    }

    const oldC = this.castling;
    const newC = oldC & CASTLE_MASK[from]! & CASTLE_MASK[to]!;
    if (newC !== oldC) {
      lo ^= Z_CASTLE_LO[oldC]! ^ Z_CASTLE_LO[newC]!;
      hi ^= Z_CASTLE_HI[oldC]! ^ Z_CASTLE_HI[newC]!;
      this.castling = newC;
    }

    if (this.ep >= 0) {
      lo ^= Z_EP_LO[this.ep & 7]!;
      hi ^= Z_EP_HI[this.ep & 7]!;
      this.ep = -1;
    }
    if (m & F_DOUBLE) {
      const e = (from + to) >> 1;
      if (this.epCapturable(e, us ^ 1)) {
        this.ep = e;
        lo ^= Z_EP_LO[e & 7]!;
        hi ^= Z_EP_HI[e & 7]!;
      }
    }

    this.halfmove = captured || (piece & 7) === PAWN ? 0 : this.halfmove + 1;
    if (us === BLACK) this.fullmove++;
    this.side = us ^ 1;
    this.hashLo = lo ^ Z_SIDE_LO;
    this.hashHi = hi ^ Z_SIDE_HI;
    this.ply = k + 1;
  }

  unmake(m: number): void {
    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const piece = (m >> 21) & 15;
    const captured = (m >> 25) & 15;

    const k = this.ply - 1;
    this.ply = k;
    const us = this.side ^ 1;
    this.side = us;
    if (us === BLACK) this.fullmove--;
    this.hashLo = this.hLo[k]!;
    this.hashHi = this.hHi[k]!;
    this.castling = this.hCastle[k]!;
    this.ep = this.hEp[k]!;
    this.halfmove = this.hHalf[k]!;

    if (promo) {
      this.remove(promo | (us << 3), to);
      this.put(piece, from);
    } else {
      this.shift(piece, to, from);
      if ((piece & 7) === KING) {
        this.king[us] = from;
        if (m & F_CASTLE) {
          let rf: number;
          let rt: number;
          if (to === 0x06) [rf, rt] = [0x07, 0x05];
          else if (to === 0x02) [rf, rt] = [0x00, 0x03];
          else if (to === 0x76) [rf, rt] = [0x77, 0x75];
          else [rf, rt] = [0x70, 0x73];
          this.shift(ROOK | (us << 3), rt, rf);
        }
      }
    }
    if (captured) {
      const capSq = m & F_EP ? (us === WHITE ? to - 16 : to + 16) : to;
      this.put(captured, capSq);
    }
  }

  /** Faz o lance; se deixar o próprio rei em xeque, desfaz e devolve false. */
  makeLegal(m: number): boolean {
    this.make(m);
    if (this.attacked(this.king[this.side ^ 1]!, this.side)) {
      this.unmake(m);
      return false;
    }
    return true;
  }

  /** Lance nulo (passa a vez), usado na poda de lance nulo. */
  makeNull(): void {
    const k = this.ply;
    this.hLo[k] = this.hashLo;
    this.hHi[k] = this.hashHi;
    this.hCastle[k] = this.castling;
    this.hEp[k] = this.ep;
    this.hHalf[k] = this.halfmove;
    let lo = this.hashLo ^ Z_SIDE_LO;
    let hi = this.hashHi ^ Z_SIDE_HI;
    if (this.ep >= 0) {
      lo ^= Z_EP_LO[this.ep & 7]!;
      hi ^= Z_EP_HI[this.ep & 7]!;
      this.ep = -1;
    }
    this.hashLo = lo;
    this.hashHi = hi;
    this.halfmove = 0; // impede que a detecção de repetição atravesse o lance nulo
    this.side ^= 1;
    this.ply = k + 1;
  }

  unmakeNull(): void {
    const k = this.ply - 1;
    this.ply = k;
    this.side ^= 1;
    this.hashLo = this.hLo[k]!;
    this.hashHi = this.hHi[k]!;
    this.ep = this.hEp[k]!;
    this.halfmove = this.hHalf[k]!;
  }

  // ------------------------------------------------------------------ empates e utilidades

  /** A posição atual já ocorreu antes (desde o último lance irreversível)? */
  isRepetition(): boolean {
    const lo = this.hashLo;
    const hi = this.hashHi;
    const limit = Math.max(0, this.ply - this.halfmove);
    for (let k = this.ply - 4; k >= limit; k -= 2) {
      if (this.hLo[k] === lo && this.hHi[k] === hi) return true;
    }
    return false;
  }

  /** Material insuficiente para mate (K x K, K+B x K, K+N x K). */
  insufficientMaterial(): boolean {
    const c = this.count;
    if (c[PAWN]! || c[PAWN | 8]! || c[ROOK]! || c[ROOK | 8]! || c[QUEEN]! || c[QUEEN | 8]!) return false;
    return c[KNIGHT]! + c[BISHOP]! + c[KNIGHT | 8]! + c[BISHOP | 8]! <= 1;
  }

  /** O lado `color` tem alguma peça além de peões e rei? */
  hasNonPawn(color: number): boolean {
    const c8 = color << 3;
    const c = this.count;
    return c[KNIGHT | c8]! + c[BISHOP | c8]! + c[ROOK | c8]! + c[QUEEN | c8]! > 0;
  }

  /** Lista de lances legais (codificados). */
  legalMoves(): number[] {
    const buf = new Int32Array(256);
    const n = this.genMoves(buf, 0, false);
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const m = buf[i]!;
      if (this.makeLegal(m)) {
        this.unmake(m);
        out.push(m);
      }
    }
    return out;
  }

  /** Procura um lance legal pelo texto UCI; devolve 0 se não existir. */
  findUci(uci: string): number {
    const u = uci.toLowerCase();
    for (const m of this.legalMoves()) if (moveToUci(m) === u) return m;
    return 0;
  }

  perft(depth: number, buf: Int32Array = new Int32Array(256 * (depth + 1)), base = 0): number {
    if (depth === 0) return 1;
    const n = this.genMoves(buf, base, false);
    let total = 0;
    for (let i = base; i < n; i++) {
      const m = buf[i]!;
      if (!this.makeLegal(m)) continue;
      total += depth === 1 ? 1 : this.perft(depth - 1, buf, n);
      this.unmake(m);
    }
    return total;
  }
}
