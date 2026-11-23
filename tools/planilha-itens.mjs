#!/usr/bin/env node
// Converte uma planilha de itens (CSV, separador ; ou ,) num banco de perguntas de um jogo
// de conteúdo. Uso:
//   node tools/planilha-itens.mjs content/curiosidades-do-cerrado.csv
// Gera packages/games/src/learn/banks/<nome-do-arquivo>.ts (exporta ROWS). Colunas:
//   nivel;objetivo;enunciado;figura;resposta;errada1;erro1;errada2;erro2;errada3;erro3;dica;explicacao
// - nivel: 1, 2, 3… (do mais fácil ao mais difícil)
// - objetivo: id de um objetivo de packages/shared/src/learn/objectives (ex.: cie-f2-biomas)
// - figura: emoji ou texto curto mostrado grande (opcional)
// - erroN: id de um erro típico (opcional) que revela quem escolhe a erradaN
// Depois: registrar o jogo com bankGame(...) e a ficha no catálogo, e rodar os testes
// (o teste de bancos confere objetivos, erros e itens).
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = process.argv[2];
if (!file) {
  console.error('Uso: node tools/planilha-itens.mjs <planilha.csv>');
  process.exit(1);
}
const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const sep =
  (raw.split('\n')[0].match(/;/g) ?? []).length >= (raw.split('\n')[0].match(/,/g) ?? []).length ? ';' : ',';

/** Lê CSV com aspas ("a;b" e "" dentro de aspas). */
function parse(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const [header, ...lines] = parse(raw);
const col = Object.fromEntries(header.map((h, i) => [h.trim().toLowerCase(), i]));
for (const need of ['nivel', 'objetivo', 'enunciado', 'resposta', 'errada1']) {
  if (col[need] === undefined) {
    console.error(
      `Falta a coluna "${need}". Cabeçalho esperado: nivel;objetivo;enunciado;figura;resposta;errada1;erro1;errada2;erro2;errada3;erro3;dica;explicacao`,
    );
    process.exit(1);
  }
}
const get = (r, k) => (col[k] === undefined ? '' : (r[col[k]] ?? '').trim());
const problems = [];
const items = lines.map((r, n) => {
  const line = n + 2;
  const nivel = Number(get(r, 'nivel'));
  if (!Number.isInteger(nivel) || nivel < 1) problems.push(`linha ${line}: nível inválido`);
  if (!get(r, 'enunciado') || !get(r, 'resposta'))
    problems.push(`linha ${line}: falta enunciado ou resposta`);
  const erradas = [1, 2, 3]
    .map((k) => ({ texto: get(r, `errada${k}`), erro: get(r, `erro${k}`) || undefined }))
    .filter((e) => e.texto);
  if (!erradas.length) problems.push(`linha ${line}: precisa de pelo menos uma resposta errada`);
  if (erradas.some((e) => e.texto === get(r, 'resposta')))
    problems.push(`linha ${line}: uma errada é igual à resposta`);
  return {
    nivel,
    objetivo: get(r, 'objetivo'),
    enunciado: get(r, 'enunciado'),
    figura: get(r, 'figura') || undefined,
    resposta: get(r, 'resposta'),
    erradas,
    dica: get(r, 'dica') || undefined,
    explicacao: get(r, 'explicacao') || undefined,
  };
});
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const name = basename(file).replace(/\.csv$/i, '');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'packages/games/src/learn/banks', `${name}.ts`);
writeFileSync(
  out,
  `// Gerado por tools/planilha-itens.mjs a partir de ${file.replace(/^.*?(content\/)/, '$1')} — não edite à mão.\nimport type { BankRow } from '../bank';\n\nexport const ROWS: BankRow[] = ${JSON.stringify(items, null, 2)};\n`,
);
console.log(`${items.length} itens → ${out.slice(root.length + 1)}`);
