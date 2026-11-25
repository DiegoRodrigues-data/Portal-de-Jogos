// Caderno de revisão pedagógica: exporta para planilhas (CSV com ";", abre no Excel e no Google
// Planilhas) tudo o que um(a) pedagogo(a) precisa revisar antes de o portal ir para as escolas:
// objetivos com o código da BNCC, erros típicos, fichas dos jogos, itens de exemplo de cada nível de
// cada jogo de conteúdo e as frases automáticas dos painéis. Cada planilha tem colunas em branco
// "parecer" e "sugestão" para a revisão. Uso (da raiz do repositório):
//   pnpm revisao
// Grava em docs/revisao-pedagogica/. Os itens são sorteados com semente fixa: rodar de novo dá o
// mesmo caderno enquanto os jogos não mudarem.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ERROR_BY_ID,
  ERROR_TAGS,
  GAMES,
  MASTERY_INFO,
  MASTERY_LEVELS,
  OBJECTIVES,
  OBJECTIVE_BY_ID,
  SKILL_INFO,
  childSentence,
  type SkillId,
} from '../packages/shared/src/index';
import { seeded } from '../packages/games/src/learn/gen';
import { LEARN_DEFS } from '../packages/games/src/learn/games/index';
import type { Item, Option, Visual } from '../packages/games/src/learn/types';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'revisao-pedagogica');
/** Itens de exemplo por nível de cada jogo. */
const PER_LEVEL = 4;

// ------------------------------------------------------------------ CSV

const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function writeCsv(name: string, header: string[], rows: unknown[][]) {
  const text = [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  // BOM: o Excel em português só reconhece UTF-8 com ele
  writeFileSync(join(OUT, name), '﻿' + text + '\r\n');
  console.log(`${name}: ${rows.length} linhas`);
}

const area = (s: SkillId | undefined) => (s ? (SKILL_INFO[s]?.name ?? s) : '');
const ages = (a: [number, number]) => (a[0] === a[1] ? `${a[0]}` : `${a[0]} a ${a[1]}`);

// ------------------------------------------------------------------ itens em texto

function visual(v: Visual | undefined): string {
  if (!v) return '';
  switch (v.kind) {
    case 'emojis':
      return `${v.count} × ${v.emoji}`;
    case 'big':
      return v.text;
    case 'tenframe':
      return `quadro de ${v.size ?? 10} com ${v.filled} casas cheias`;
    case 'clock':
      return `relógio marcando ${v.h}:${String(v.m).padStart(2, '0')}`;
    case 'fraction':
      return `fração ${v.num}/${v.den} (${v.shape === 'bar' ? 'barra' : 'pizza'})`;
    case 'numberline':
      return `reta de ${v.min} a ${v.max}${v.point != null ? `, "?" em ${v.point}` : ''}${
        v.jumps?.length ? `, saltos ${v.jumps.map((j) => `${j.from}→${j.to}`).join(' ')}` : ''
      }`;
    case 'coins':
      return `dinheiro: ${v.cents.map((c) => (c >= 100 ? `R$ ${c / 100}` : `${c}¢`)).join(' + ')}`;
    case 'shape':
      return `forma: ${v.shape}${v.rotate ? ` girada ${v.rotate}°` : ''}`;
    case 'bars':
      return `gráfico: ${v.bars.map((b) => `${b.label}=${b.value}`).join(', ')}`;
    case 'balance':
      return `balança: ${v.left} | ${v.right}`;
    case 'angle':
      return `ângulo de ${v.deg}°`;
    case 'chess':
      return `tabuleiro de xadrez${v.highlight?.length ? ` (destaque ${v.highlight.join(', ')})` : ''}`;
    case 'coords':
      return `malha ${v.cols}×${v.rows}: ${v.marks.map((m) => `${m.text} em ${'ABCDEFGHIJ'[m.c]}${m.r + 1}`).join(', ')}`;
    case 'map':
      return `mapa do Brasil${v.highlight?.length ? `: ${v.highlight.join(', ')}` : ''}`;
    case 'pattern':
      return `sequência: ${v.items.map((x, i) => (i === v.missing ? '?' : x)).join(' ')}`;
    case 'scene':
      return `cena: ${v.items.map((i) => i.e).join(' ')}`;
    case 'row':
      return v.items.map((x, i) => visual(x) + (v.sep?.[i] ? ` ${v.sep[i]}` : '')).join(' ');
  }
}

const opt = (o: Option) => [o.text, o.emoji, visual(o.visual)].filter(Boolean).join(' ') || o.color || '?';
const errs = (os: Option[]) =>
  [...new Set(os.map((o) => o.error).filter(Boolean) as string[])]
    .map((e) => ERROR_BY_ID[e]?.label ?? e)
    .join(' | ');

/** [resposta certa, outras opções, erros típicos ligados às opções] */
function answer(it: Item): [string, string, string] {
  switch (it.mold) {
    case 'choice':
      return [
        opt(it.options[it.answer]!),
        it.options
          .filter((_, i) => i !== it.answer)
          .map(opt)
          .join(' | '),
        errs(it.options),
      ];
    case 'order':
      return [it.pieces.map(opt).join(' → '), '', errs(it.pieces)];
    case 'match':
      return [it.pairs.map(([a, b]) => `${opt(a)} ↔ ${opt(b)}`).join(' | '), '', ''];
    case 'build':
      return [it.target.join(''), it.bank.filter((b) => !it.target.includes(b)).join(' '), ''];
    case 'type':
      return [it.answer, (it.accept ?? []).join(' | '), ''];
    case 'sort':
      return [
        it.bins
          .map(
            (b, i) =>
              `${opt(b)}: ${it.things
                .filter((t) => t.bin === i)
                .map(opt)
                .join(' ')}`,
          )
          .join(' | '),
        '',
        errs(it.things),
      ];
    case 'trace':
      return [`traçar ${it.label ?? ''} (${it.strokes.length} traço(s))`.replace('  ', ' '), '', ''];
    case 'tap':
      return [it.count != null ? `${it.count} toques` : `ritmo de ${it.rhythm?.length ?? 0} batidas`, '', ''];
    case 'robot':
      return [
        `grade ${it.cols}×${it.rows}, de ${it.start} até ${it.goal}, ${it.walls.length} parede(s)${
          it.turns ? ', com giros' : ''
        }${it.loops ? ', com repetir' : ''}`,
        '',
        '',
      ];
    case 'sudoku':
      return [
        `sudoku ${it.size}×${it.size} com ${it.givens.filter((g) => g == null).length} casas vazias`,
        '',
        '',
      ];
    case 'paint':
      return [
        `pintar malha ${it.cols}×${it.rows} (${it.show === 'model' ? 'copiando o modelo' : 'pelas coordenadas'})`,
        '',
        '',
      ];
    case 'breathe':
      return [`${it.cycles} respirações`, '', ''];
    case 'freeze':
      return [`${it.stops} paradas`, '', ''];
  }
}

// ------------------------------------------------------------------ caderno

mkdirSync(OUT, { recursive: true });

const gamesByObjective = new Map<string, string[]>();
for (const g of GAMES)
  for (const o of g.objectives ?? []) gamesByObjective.set(o, [...(gamesByObjective.get(o) ?? []), g.name]);

writeCsv(
  'objetivos.csv',
  [
    'id',
    'área',
    'objetivo',
    'idades',
    'BNCC',
    'vem antes',
    'dica para casa',
    'dica para a sala',
    'jogos',
    'parecer',
    'sugestão',
  ],
  OBJECTIVES.map((o) => [
    o.id,
    area(o.skill),
    o.title,
    ages(o.ages),
    o.bncc,
    (o.prereqs ?? []).map((p) => OBJECTIVE_BY_ID[p]?.title ?? p).join(' | '),
    o.homeTip,
    o.classTip,
    (gamesByObjective.get(o.id) ?? []).join(' | '),
    '',
    '',
  ]),
);

writeCsv(
  'erros-tipicos.csv',
  ['id', 'engano', 'como retomar', 'parecer', 'sugestão'],
  ERROR_TAGS.map((e) => [e.id, e.label, e.tip, '', '']),
);

const KIND = { casual: 'habilidade (arcade)', educativo: 'educativo', aprendizagem: 'conteúdo' } as const;
writeCsv(
  'jogos.csv',
  [
    'id',
    'jogo',
    'tipo',
    'idades',
    'para a criança',
    'habilidades (peso)',
    'objetivos',
    'depende de voz',
    'parecer',
    'sugestão',
  ],
  GAMES.map((g) => [
    g.id,
    g.name,
    KIND[g.kind],
    ages(g.ages),
    g.pitch,
    Object.entries(g.skills)
      .map(([s, w]) => `${area(s as SkillId)} (${w})`)
      .join(' | '),
    (g.objectives ?? []).map((o) => OBJECTIVE_BY_ID[o]?.title ?? o).join(' | '),
    g.needsVoice ? 'sim' : '',
    '',
    '',
  ]),
);

const itemRows: unknown[][] = [];
for (const def of LEARN_DEFS) {
  for (let level = 1; level <= def.levels; level++) {
    const rng = seeded(level * 1000 + 7);
    const ctx = { age: 7, used: new Set<string>(), name: 'ANA' };
    for (let i = 0, tries = 0; i < PER_LEVEL && tries < PER_LEVEL * 10; tries++) {
      const it = def.generate(level, rng, ctx);
      if (ctx.used.has(it.key)) continue;
      ctx.used.add(it.key);
      i++;
      const [right, others, mistakes] = answer(it);
      itemRows.push([
        def.name,
        level,
        OBJECTIVE_BY_ID[it.objective]?.title ?? it.objective,
        it.prompt,
        it.say && it.say !== it.prompt ? it.say : '',
        visual(it.visual),
        right,
        others,
        mistakes,
        it.hint ?? '',
        it.explain ?? '',
        '',
        '',
      ]);
    }
  }
}
writeCsv(
  'itens.csv',
  [
    'jogo',
    'nível',
    'objetivo',
    'enunciado',
    'o que a narração fala',
    'o que aparece',
    'resposta certa',
    'outras opções',
    'erros típicos nas opções',
    'dica',
    'explicação',
    'parecer',
    'sugestão',
  ],
  itemRows,
);

// Frases dos painéis: os degraus e exemplos da frase-resumo da criança.
const ex = (id: string, level: (typeof MASTERY_LEVELS)[number], day: number) => ({
  objective: id,
  level,
  lastAt: `2026-11-${String(day).padStart(2, '0')}`,
  attempts: 10,
});
const [o1, o2, o3] = OBJECTIVES.filter((o) => o.ages[0] <= 6).map((o) => o.id);
writeCsv(
  'textos-dos-paineis.csv',
  ['onde aparece', 'texto', 'parecer', 'sugestão'],
  [
    ...MASTERY_LEVELS.map((l) => [`degrau "${MASTERY_INFO[l].label}"`, MASTERY_INFO[l].about, '', '']),
    ['frase da criança: sem dados', childSentence('Ana', []), '', ''],
    ['frase da criança: só aprendendo', childSentence('Ana', [ex(o1!, 'aprendendo', 20)]), '', ''],
    [
      'frase da criança: sabe e aprendendo',
      childSentence('Ana', [ex(o1!, 'sabe', 20), ex(o2!, 'sabe', 18), ex(o3!, 'quase', 21)]),
      '',
      '',
    ],
  ],
);
console.log(`gravado em ${OUT}`);
