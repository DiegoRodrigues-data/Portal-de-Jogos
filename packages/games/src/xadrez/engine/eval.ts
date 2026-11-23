// Copiado do motor do Peão Brabo (../Xadrez/packages/engine/src/eval.ts) em 2026-11-23, sem mudança de lógica.
// Cópia versionada: ao mexer no original, traga de novo e rode os testes de perft (engine/perft.test.ts).
// Avaliação estática: PeSTO afunilado (meio-jogo/final) + termos pequenos
// (par de bispos, peões passados/isolados/dobrados, torre em coluna aberta,
// mobilidade leve, segurança do rei aproximada e "mop-up" em finais ganhos).
// Resultado em centipeões do ponto de vista de quem joga.

import {
  BISHOP,
  Board,
  DIAG_OFFSETS,
  KING,
  KNIGHT,
  KNIGHT_OFFSETS,
  ORTHO_OFFSETS,
  PAWN,
  QUEEN,
  ROOK,
  WHITE,
} from './board';

/** Distância de Chebyshev entre duas casas 0x88, indexada por (a - b + 119). */
const DIST = new Int8Array(240);
for (let a = 0; a < 128; a++) {
  if (a & 0x88) continue;
  for (let b = 0; b < 128; b++) {
    if (b & 0x88) continue;
    DIST[a - b + 119] = Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));
  }
}

// Bônus de peão passado por fileira relativa (0 = fileira inicial do lado).
const PASSED_MG = [0, 5, 10, 15, 30, 50, 80, 0];
const PASSED_EG = [0, 10, 20, 35, 60, 100, 150, 0];
// Peso de ataque à zona do rei por tipo de peça.
const KING_ATTACK_WEIGHT = [0, 0, 2, 2, 3, 5, 0, 0];
// Valores simples (em "peões") para escalar finais sem peões.
const SIMPLE_VALUE = [0, 1, 3, 3, 5, 9, 0, 0];

// Buffers de trabalho (índice de coluna + 1, para as colunas vizinhas não saírem do vetor).
const wMin = new Int8Array(10);
const wMax = new Int8Array(10);
const bMin = new Int8Array(10);
const bMax = new Int8Array(10);
const wCnt = new Int8Array(10);
const bCnt = new Int8Array(10);
const pawnList = new Int16Array(16);
const pieceList = new Int16Array(32);

export function evaluate(b: Board): number {
  const sq = b.sq;
  let mg = b.mg[0]! - b.mg[1]!;
  let eg = b.eg[0]! - b.eg[1]!;

  wMin.fill(8);
  bMin.fill(8);
  wMax.fill(-1);
  bMax.fill(-1);
  wCnt.fill(0);
  bCnt.fill(0);
  let np = 0;
  let nq = 0;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) {
      s += 7;
      continue;
    }
    const p = sq[s]!;
    if (p === 0) continue;
    const type = p & 7;
    if (type === PAWN) {
      const f = (s & 7) + 1;
      const r = s >> 4;
      if (p === PAWN) {
        wCnt[f] = wCnt[f]! + 1;
        if (r < wMin[f]!) wMin[f] = r;
        if (r > wMax[f]!) wMax[f] = r;
      } else {
        bCnt[f] = bCnt[f]! + 1;
        if (r < bMin[f]!) bMin[f] = r;
        if (r > bMax[f]!) bMax[f] = r;
      }
      if (np < 16) pawnList[np++] = s;
    } else if (type !== KING) {
      if (nq < 32) pieceList[nq++] = s;
    }
  }

  // ---------------------------------------------------------------- peões
  for (let i = 0; i < np; i++) {
    const s = pawnList[i]!;
    const f = (s & 7) + 1;
    const r = s >> 4;
    if (sq[s] === PAWN) {
      if (bMax[f - 1]! <= r && bMax[f]! <= r && bMax[f + 1]! <= r) {
        mg += PASSED_MG[r]!;
        eg += PASSED_EG[r]!;
      }
      if (wCnt[f - 1] === 0 && wCnt[f + 1] === 0) {
        mg -= 10;
        eg -= 12;
      }
    } else {
      if (wMin[f - 1]! >= r && wMin[f]! >= r && wMin[f + 1]! >= r) {
        mg -= PASSED_MG[7 - r]!;
        eg -= PASSED_EG[7 - r]!;
      }
      if (bCnt[f - 1] === 0 && bCnt[f + 1] === 0) {
        mg += 10;
        eg += 12;
      }
    }
  }
  for (let f = 1; f <= 8; f++) {
    if (wCnt[f]! > 1) {
      mg -= 8 * (wCnt[f]! - 1);
      eg -= 15 * (wCnt[f]! - 1);
    }
    if (bCnt[f]! > 1) {
      mg += 8 * (bCnt[f]! - 1);
      eg += 15 * (bCnt[f]! - 1);
    }
  }

  // ---------------------------------------------------------------- peças: mobilidade e ataques ao rei
  let attW = 0;
  let attB = 0;
  let attackersW = 0;
  let attackersB = 0;
  const kW = b.king[0]!;
  const kB = b.king[1]!;
  for (let i = 0; i < nq; i++) {
    const s = pieceList[i]!;
    const p = sq[s]!;
    const type = p & 7;
    const c = p >> 3;
    const ek = c === WHITE ? kB : kW;
    let mob = 0;
    let att = 0;
    if (type === KNIGHT) {
      for (let k = 0; k < 8; k++) {
        const t = s + KNIGHT_OFFSETS[k]!;
        if (t & 0x88) continue;
        const q = sq[t]!;
        if (q === 0 || q >> 3 !== c) mob++;
        if (DIST[t - ek + 119]! <= 1) att++;
      }
      const d = (mob - 4) * 4;
      if (c === WHITE) {
        mg += d;
        eg += d;
      } else {
        mg -= d;
        eg -= d;
      }
    } else {
      const lo = type === ROOK ? 4 : 0;
      const hi = type === BISHOP ? 4 : 8;
      for (let k = lo; k < hi; k++) {
        const d = k < 4 ? DIAG_OFFSETS[k]! : ORTHO_OFFSETS[k - 4]!;
        let t = s + d;
        while (!(t & 0x88)) {
          const q = sq[t]!;
          if (DIST[t - ek + 119]! <= 1) att++;
          if (q === 0) {
            mob++;
          } else {
            if (q >> 3 !== c) mob++;
            break;
          }
          t += d;
        }
      }
      let dm = 0;
      let de = 0;
      if (type === BISHOP) {
        dm = (mob - 6) * 5;
        de = (mob - 6) * 5;
      } else if (type === ROOK) {
        dm = (mob - 6) * 2;
        de = (mob - 6) * 4;
        const f = (s & 7) + 1;
        const own = c === WHITE ? wCnt[f]! : bCnt[f]!;
        const opp = c === WHITE ? bCnt[f]! : wCnt[f]!;
        if (own === 0) {
          dm += opp === 0 ? 25 : 12;
          de += opp === 0 ? 10 : 5;
        }
      } else if (type === QUEEN) {
        dm = mob - 13;
        de = (mob - 13) * 2;
      }
      if (c === WHITE) {
        mg += dm;
        eg += de;
      } else {
        mg -= dm;
        eg -= de;
      }
    }
    if (att > 0) {
      if (c === WHITE) {
        attW += att * KING_ATTACK_WEIGHT[type]!;
        attackersW++;
      } else {
        attB += att * KING_ATTACK_WEIGHT[type]!;
        attackersB++;
      }
    }
  }
  if (attackersW >= 2) mg += Math.min(500, (attW * attW) >> 2);
  if (attackersB >= 2) mg -= Math.min(500, (attB * attB) >> 2);

  // ---------------------------------------------------------------- escudo de peões do rei (só meio-jogo)
  mg += kingShield(sq, kW, WHITE) - kingShield(sq, kB, 1);

  // ---------------------------------------------------------------- par de bispos
  const cnt = b.count;
  if (cnt[BISHOP]! >= 2) {
    mg += 30;
    eg += 50;
  }
  if (cnt[BISHOP | 8]! >= 2) {
    mg -= 30;
    eg -= 50;
  }

  // Tempo (vantagem de ter a vez)
  mg += b.side === WHITE ? 10 : -10;

  const phase = b.phase > 24 ? 24 : b.phase;
  let score = ((mg * phase + eg * (24 - phase)) / 24) | 0;

  // ---------------------------------------------------------------- finais
  if (phase <= 8 && score !== 0) {
    const winner = score > 0 ? 0 : 1;
    const loser = winner ^ 1;
    const loserPawns = cnt[PAWN | (loser << 3)]!;
    const winnerPawns = cnt[PAWN | (winner << 3)]!;
    // Sem peões, pouca vantagem de peças costuma ser empate (K+B x K, K+R x K+B...).
    if (winnerPawns === 0) {
      const diff = nonPawnUnits(cnt, winner) - nonPawnUnits(cnt, loser);
      if (diff < 4) score = (score / 4) | 0;
    }
    // Mop-up: empurrar o rei perdedor para a borda e aproximar o rei vencedor.
    if (loserPawns === 0 && Math.abs(score) > 250) {
      const lk = b.king[loser]!;
      const wk = b.king[winner]!;
      const lf = lk & 7;
      const lr = lk >> 4;
      const center = Math.max(3 - lf, lf - 4) + Math.max(3 - lr, lr - 4);
      const manhattan = Math.abs(lf - (wk & 7)) + Math.abs(lr - (wk >> 4));
      const bonus = center * 10 + (14 - manhattan) * 4;
      score += winner === 0 ? bonus : -bonus;
    }
  }

  return b.side === WHITE ? score : -score;
}

function nonPawnUnits(cnt: Int8Array, color: number): number {
  const c8 = color << 3;
  let total = 0;
  for (let t = KNIGHT; t <= QUEEN; t++) total += cnt[t | c8]! * SIMPLE_VALUE[t]!;
  return total;
}

function kingShield(sq: Int8Array, k: number, color: number): number {
  const rel = color === WHITE ? k >> 4 : 7 - (k >> 4);
  if (rel > 1) return 0;
  const fwd = color === WHITE ? 16 : -16;
  const pawn = color === WHITE ? PAWN : PAWN | 8;
  const kf = k & 7;
  let shield = 0;
  for (let df = -1; df <= 1; df++) {
    const f = kf + df;
    if (f < 0 || f > 7) continue;
    const s1 = k + fwd + df;
    const s2 = s1 + fwd;
    if (!(s1 & 0x88) && sq[s1] === pawn) shield += 12;
    else if (!(s2 & 0x88) && sq[s2] === pawn) shield += 6;
    else shield -= 10;
  }
  return shield;
}
