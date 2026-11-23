// Conferência de itens: usada nos testes de todos os jogos de conteúdo (checkGame) para
// garantir que todo item gerado, em todo nível, é respondível e coerente.
import { OBJECTIVE_BY_ID, ERROR_BY_ID } from '@portal/shared';

import { seeded } from './gen';
import type { GenContext, Item, LearnGameDef, Option, Visual } from './types';

const hasContent = (o: Option) => !!(o.emoji || o.text || o.visual || o.color);
const label = (o: Option) =>
  `${o.text ?? ''}|${o.emoji ?? ''}|${o.color ?? ''}|${o.visual ? JSON.stringify(o.visual) : ''}`;

function checkVisual(v: Visual, where: string): string[] {
  const errs: string[] = [];
  switch (v.kind) {
    case 'emojis':
      if (v.count < 0 || v.count > 30) errs.push(`${where}: emojis.count fora de 0..30`);
      break;
    case 'tenframe':
      if (v.filled < 0 || v.filled > (v.size ?? 10)) errs.push(`${where}: tenframe.filled`);
      break;
    case 'clock':
      if (v.h < 0 || v.h > 23 || v.m < 0 || v.m > 59) errs.push(`${where}: clock`);
      break;
    case 'fraction':
      if (v.den < 1 || v.den > 12 || v.num < 0 || v.num > v.den * 3) errs.push(`${where}: fraction`);
      break;
    case 'numberline':
      if (v.max <= v.min) errs.push(`${where}: numberline min/max`);
      break;
    case 'chess':
      if (v.rows.length !== 8 || v.rows.some((r) => r.length !== 8))
        errs.push(`${where}: chess precisa de 8×8`);
      break;
    case 'row':
      v.items.forEach((x, i) => errs.push(...checkVisual(x, `${where}.row[${i}]`)));
      break;
    case 'pattern':
      if (v.missing !== undefined && (v.missing < 0 || v.missing >= v.items.length))
        errs.push(`${where}: pattern.missing`);
      break;
  }
  return errs;
}

function checkOption(o: Option, where: string): string[] {
  const errs: string[] = [];
  if (!hasContent(o)) errs.push(`${where}: opção vazia`);
  if (o.visual) errs.push(...checkVisual(o.visual, where));
  if (o.error && !ERROR_BY_ID[o.error])
    errs.push(`${where}: erro típico "${o.error}" não existe em ERROR_TAGS`);
  return errs;
}

/** Lista os problemas de um item (vazio = ok). */
export function validateItem(item: Item): string[] {
  const errs: string[] = [];
  const w = `${item.key}`;
  if (!item.key || item.key.length > 80) errs.push(`${w}: key vazia ou longa demais`);
  if (!OBJECTIVE_BY_ID[item.objective])
    errs.push(`${w}: objetivo "${item.objective}" não existe em OBJECTIVES`);
  if (!item.prompt.trim()) errs.push(`${w}: sem enunciado`);
  if (item.visual) errs.push(...checkVisual(item.visual, `${w}.visual`));
  switch (item.mold) {
    case 'choice': {
      if (item.options.length < 2 || item.options.length > 6)
        errs.push(`${w}: escolha precisa de 2 a 6 opções`);
      if (item.answer < 0 || item.answer >= item.options.length) errs.push(`${w}: resposta fora das opções`);
      const labels = item.options.map(label);
      if (new Set(labels).size !== labels.length) errs.push(`${w}: opções repetidas (${labels.join(', ')})`);
      item.options.forEach((o, i) => errs.push(...checkOption(o, `${w}.options[${i}]`)));
      if (item.options[item.answer]?.error) errs.push(`${w}: a opção certa não pode ter erro típico`);
      break;
    }
    case 'order':
      if (item.pieces.length < 2 || item.pieces.length > 8) errs.push(`${w}: ordenar precisa de 2 a 8 peças`);
      if (new Set(item.pieces.map(label)).size !== item.pieces.length) errs.push(`${w}: peças repetidas`);
      item.pieces.forEach((o, i) => errs.push(...checkOption(o, `${w}.pieces[${i}]`)));
      break;
    case 'match': {
      if (item.pairs.length < 2 || item.pairs.length > 6) errs.push(`${w}: parear precisa de 2 a 6 pares`);
      const left = item.pairs.map((p) => label(p[0]));
      const right = item.pairs.map((p) => label(p[1]));
      if (new Set(left).size !== left.length || new Set(right).size !== right.length)
        errs.push(`${w}: pares repetidos`);
      break;
    }
    case 'build': {
      if (item.target.length < 1 || item.target.length > 12)
        errs.push(`${w}: montar precisa de 1 a 12 fichas`);
      const bank = [...item.bank];
      for (const t of item.target) {
        const i = bank.indexOf(t);
        if (i < 0) errs.push(`${w}: ficha "${t}" falta no banco`);
        else bank.splice(i, 1);
      }
      if (item.bank.length > 16) errs.push(`${w}: banco com mais de 16 fichas`);
      break;
    }
    case 'type':
      if (!item.answer.trim()) errs.push(`${w}: digitar sem resposta`);
      if (item.keyboard === 'numbers' && !/^[0-9,.-]+$/.test(item.answer))
        errs.push(`${w}: teclado numérico com resposta "${item.answer}"`);
      break;
    case 'sort':
      if (item.bins.length < 2 || item.bins.length > 4) errs.push(`${w}: separar precisa de 2 a 4 caixas`);
      if (item.things.length < 2 || item.things.length > 10)
        errs.push(`${w}: separar precisa de 2 a 10 coisas`);
      if (item.things.some((t) => t.bin < 0 || t.bin >= item.bins.length))
        errs.push(`${w}: coisa em caixa que não existe`);
      break;
    case 'trace':
      if (item.strokes.length < 1) errs.push(`${w}: traçar sem traço`);
      break;
    case 'tap':
      if (item.count === undefined && !item.rhythm?.length) errs.push(`${w}: tocar sem count nem rhythm`);
      if (item.count !== undefined && (item.count < 1 || item.count > 12))
        errs.push(`${w}: count fora de 1..12`);
      break;
    case 'robot': {
      const inside = ([c, r]: [number, number]) => c >= 0 && r >= 0 && c < item.cols && r < item.rows;
      if (!inside(item.start) || !inside(item.goal)) errs.push(`${w}: início ou alvo fora da grade`);
      const key = (p: [number, number]) => `${p[0]},${p[1]}`;
      const walls = new Set(item.walls.map(key));
      if (walls.has(key(item.start)) || walls.has(key(item.goal)))
        errs.push(`${w}: parede no início ou no alvo`);
      // alcançável?
      const seen = new Set([key(item.start)]);
      const queue = [item.start];
      while (queue.length) {
        const [c, r] = queue.shift()!;
        for (const [dc, dr] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const n: [number, number] = [c + dc, r + dr];
          if (inside(n) && !walls.has(key(n)) && !seen.has(key(n))) {
            seen.add(key(n));
            queue.push(n);
          }
        }
      }
      if (!seen.has(key(item.goal))) errs.push(`${w}: alvo inalcançável`);
      break;
    }
    case 'sudoku': {
      const n = item.size;
      if (item.symbols.length !== n || item.solution.length !== n * n || item.givens.length !== n * n)
        errs.push(`${w}: tamanhos do sudoku`);
      const rowsOk = Array.from(
        { length: n },
        (_, r) => new Set(item.solution.slice(r * n, r * n + n)).size === n,
      ).every(Boolean);
      const colsOk = Array.from(
        { length: n },
        (_, c) => new Set(Array.from({ length: n }, (_, r) => item.solution[r * n + c])).size === n,
      ).every(Boolean);
      if (!rowsOk || !colsOk) errs.push(`${w}: solução do sudoku inválida`);
      if (item.givens.some((g, i) => g !== null && g !== item.solution[i]))
        errs.push(`${w}: dado diferente da solução`);
      if (item.givens.every((g) => g !== null)) errs.push(`${w}: sudoku já resolvido`);
      break;
    }
    case 'paint':
      if (item.target.length !== item.cols * item.rows) errs.push(`${w}: alvo da pintura com tamanho errado`);
      if (item.target.some((t) => t < -1 || t >= item.palette.length)) errs.push(`${w}: cor fora da paleta`);
      break;
    case 'breathe':
      if (item.cycles < 1 || item.inMs < 1000 || item.outMs < 1000)
        errs.push(`${w}: respiração curta demais`);
      break;
    case 'freeze':
      if (item.stops < 1 || item.durationMs < 5000) errs.push(`${w}: estátua curta demais`);
      break;
  }
  return errs;
}

/** Gera muitos itens em cada nível com várias sementes e devolve os problemas (para os testes). */
export function checkGame(
  def: LearnGameDef,
  opts: { seeds?: number; perLevel?: number; ages?: number[] } = {},
): string[] {
  const errs = new Set<string>();
  const { seeds = 6, perLevel = 12, ages = [4, 7, 10] } = opts;
  for (let level = 1; level <= def.levels; level++) {
    for (let s = 0; s < seeds; s++) {
      const rng = seeded(level * 1000 + s);
      for (const age of ages) {
        const ctx: GenContext = { age, used: new Set() };
        for (let i = 0; i < perLevel; i++) {
          const item = def.generate(level, rng, ctx);
          ctx.used.add(item.key);
          for (const e of validateItem(item)) errs.add(`nível ${level}: ${e}`);
        }
      }
    }
  }
  return [...errs].slice(0, 20);
}

/** Variedade: quantos itens diferentes o jogo produz em um nível (para não repetir sempre os mesmos). */
export function variety(def: LearnGameDef, level: number, tries = 200): number {
  const rng = seeded(level * 7 + 1);
  const keys = new Set<string>();
  for (let i = 0; i < tries; i++) keys.add(def.generate(level, rng, { age: 7, used: new Set() }).key);
  return keys.size;
}
