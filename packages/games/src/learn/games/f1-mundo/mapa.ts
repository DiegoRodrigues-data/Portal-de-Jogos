// Meu Bairro, Meu Mapa: um mapinha (malha com letras e números) cheio de lugares do
// bairro. Direita/esquerda e em cima/embaixo são as do mapa como a criança o vê.
import { int, pick, sample } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';
import { quizItem } from './util';

type Lugar = { id: string; e: string; n: string; de: string };

const LUGARES: Lugar[] = [
  { id: 'casa', e: '🏠', n: 'Casa', de: 'da casa' },
  { id: 'escola', e: '🏫', n: 'Escola', de: 'da escola' },
  { id: 'praca', e: '🌳', n: 'Praça', de: 'da praça' },
  { id: 'mercado', e: '🏪', n: 'Mercado', de: 'do mercado' },
  { id: 'hospital', e: '🏥', n: 'Hospital', de: 'do hospital' },
  { id: 'padaria', e: '🥖', n: 'Padaria', de: 'da padaria' },
  { id: 'correio', e: '📮', n: 'Correio', de: 'do correio' },
  { id: 'ponto', e: '🚏', n: 'Ponto de ônibus', de: 'do ponto de ônibus' },
  { id: 'biblioteca', e: '📚', n: 'Biblioteca', de: 'da biblioteca' },
  { id: 'campinho', e: '⚽', n: 'Campinho', de: 'do campinho' },
  { id: 'bombeiros', e: '🚒', n: 'Bombeiros', de: 'dos bombeiros' },
  { id: 'parquinho', e: '🛝', n: 'Parquinho', de: 'do parquinho' },
  { id: 'banco', e: '🏦', n: 'Banco', de: 'do banco' },
  { id: 'farmacia', e: '💊', n: 'Farmácia', de: 'da farmácia' },
  { id: 'fonte', e: '⛲', n: 'Fonte', de: 'da fonte' },
  { id: 'sorveteria', e: '🍦', n: 'Sorveteria', de: 'da sorveteria' },
];

type Dir = 'direita' | 'esquerda' | 'cima' | 'baixo';
const DELTA: Record<Dir, [number, number]> = {
  direita: [1, 0],
  esquerda: [-1, 0],
  cima: [0, -1],
  baixo: [0, 1],
};
const OPOSTO: Record<Dir, Dir> = { direita: 'esquerda', esquerda: 'direita', cima: 'baixo', baixo: 'cima' };
const PERP: Record<Dir, Dir[]> = {
  direita: ['cima', 'baixo'],
  esquerda: ['cima', 'baixo'],
  cima: ['direita', 'esquerda'],
  baixo: ['direita', 'esquerda'],
};
const FRASE: Record<Dir, string> = {
  direita: 'à direita',
  esquerda: 'à esquerda',
  cima: 'logo acima',
  baixo: 'logo abaixo',
};
const PARA: Record<Dir, string> = {
  direita: 'para a direita',
  esquerda: 'para a esquerda',
  cima: 'para cima',
  baixo: 'para baixo',
};
const SETA: Record<Dir, string> = { direita: '➡️', esquerda: '⬅️', cima: '⬆️', baixo: '⬇️' };
const LETRAS = 'ABCDEFGH';

/** Mapa cheio: um lugar diferente em cada casa da malha. */
function bairro(rng: () => number, cols: number, rows: number) {
  const lugares = sample(rng, LUGARES, cols * rows);
  const at = (c: number, r: number): Lugar | undefined =>
    c >= 0 && r >= 0 && c < cols && r < rows ? lugares[r * cols + c] : undefined;
  const visual: Visual = {
    kind: 'coords',
    cols,
    rows,
    marks: lugares.map((l, i) => ({ c: i % cols, r: Math.floor(i / cols), text: l.e })),
  };
  return { lugares, at, visual };
}

const card = (l: Lugar, error?: string): Option =>
  error ? { emoji: l.e, text: l.n, error } : { emoji: l.e, text: l.n };

export const meuBairroMeuMapa: LearnGameDef = {
  id: 'meu-bairro-meu-mapa',
  name: 'Meu Bairro, Meu Mapa',
  howTo: 'Olhe o mapinha do bairro e siga as pistas.',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng) {
    const [cols, rows] = level === 1 ? [4, 1] : level === 2 ? [3, 3] : [4, 3];
    const { at, visual } = bairro(rng, cols, rows);

    if (level <= 2) {
      // o que fica ao lado de um lugar
      const dirs: Dir[] = level === 1 ? ['direita', 'esquerda'] : ['direita', 'esquerda', 'cima', 'baixo'];
      for (;;) {
        const d = pick(rng, dirs);
        const c = int(rng, 0, cols - 1);
        const r = int(rng, 0, rows - 1);
        const [dc, dr] = DELTA[d];
        const a = at(c, r)!;
        const b = at(c + dc, r + dr);
        if (!b) continue;
        const wrong: Option[] = [];
        const [oc, or] = DELTA[OPOSTO[d]];
        const opp = at(c + oc, r + or);
        if (opp) wrong.push(card(opp, d === 'cima' || d === 'baixo' ? 'f1-mundo-cima-baixo' : 'direcao'));
        for (const p of PERP[d]) {
          const [pc, pr] = DELTA[p];
          const x = at(c + pc, r + pr);
          if (x) wrong.push(card(x, 'f1-mundo-eixo-trocado'));
        }
        // longe: um lugar a duas casas (na mesma direção), se houver
        const far = at(c + 2 * dc, r + 2 * dr);
        if (far) wrong.push(card(far, 'f1-mundo-contou-casas'));
        if (!wrong.length) continue;
        return quizItem(
          rng,
          {
            k: `${level}:${a.id}:${d}:${b.id}`,
            q: `O que fica ${FRASE[d]} ${a.de} ${a.e}?`,
            right: card(b),
            wrong,
            hint:
              d === 'direita' || d === 'esquerda'
                ? 'Ponha o dedo no lugar. Levante a mão direita: a direita é para esse lado.'
                : 'No mapa, "acima" é para o lado do alto da tela.',
            explain: `${b.e} ${b.n} fica ${FRASE[d]} ${a.de}.`,
          },
          'soc-f1-mapa-referencias',
          'mapa',
          3,
          visual,
        );
      }
    }

    if (level === 3 || level === 4) {
      // andar pelo mapa: uma direção (nível 3) ou duas (nível 4)
      for (;;) {
        const c = int(rng, 0, cols - 1);
        const r = int(rng, 0, rows - 1);
        const d1: Dir = pick(rng, ['direita', 'esquerda'] as Dir[]);
        const d2: Dir = pick(rng, ['cima', 'baixo'] as Dir[]);
        const n1 = level === 3 ? int(rng, 2, 3) : int(rng, 1, 2);
        const n2 = level === 3 ? 0 : int(rng, 1, 2);
        const go = (h: Dir, nh: number, v: Dir, nv: number) => {
          const [hc] = DELTA[h];
          const [, vr] = DELTA[v];
          return at(c + hc * nh, r + vr * nv);
        };
        const end = go(d1, n1, d2, n2);
        if (!end) continue;
        const a = at(c, r)!;
        const wrong: Option[] = [];
        const add = (x: Lugar | undefined, e: string) => {
          if (x && x.id !== end.id && x.id !== a.id) wrong.push(card(x, e));
        };
        add(go(d1, n1 - 1, d2, n2), 'f1-mundo-contou-casas');
        add(go(d1, n1 + 1, d2, n2), 'f1-mundo-contou-casas');
        add(go(OPOSTO[d1], n1, d2, n2), 'direcao');
        if (level === 4) {
          add(go(d1, n1, OPOSTO[d2], n2), 'f1-mundo-cima-baixo');
          add(go(d1, n1, d2, n2 - 1), 'f1-mundo-contou-casas');
          add(go(d1, n1, d2, 0), 'f1-mundo-contou-casas');
        }
        if (wrong.length < 2) continue;
        const passos =
          level === 3
            ? `ande ${n1} casas ${PARA[d1]}`
            : `ande ${n1} ${n1 === 1 ? 'casa' : 'casas'} ${PARA[d1]} e ${n2} ${n2 === 1 ? 'casa' : 'casas'} ${PARA[d2]}`;
        const setas = SETA[d1].repeat(n1) + (n2 ? ' ' + SETA[d2].repeat(n2) : '');
        return quizItem(
          rng,
          {
            k: `${level}:${a.id}:${d1}${n1}:${d2}${n2}`,
            q: `Saia ${a.de} ${a.e}, ${passos}. Onde você chega?`,
            right: card(end),
            wrong,
            hint: `Ponha o dedo ${a.de} e vá pulando de casa em casa: ${setas}`,
            explain: `${a.e} ${setas} ${end.e} ${end.n}.`,
          },
          'soc-f1-mapa-caminho',
          'mapa',
          3,
          visual,
        );
      }
    }

    // nível 5: coordenadas (letra da coluna + número da linha)
    const c = int(rng, 0, cols - 1);
    const r = int(rng, 0, rows - 1);
    const a = at(c, r)!;
    const name = (cc: number, rr: number) => `${LETRAS[cc]}${rr + 1}`;
    const neigh: [number, number][] = [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ].filter(([x, y]) => at(x, y)) as [number, number][];
    if (rng() < 0.5) {
      return quizItem(
        rng,
        {
          k: `5:${name(c, r)}:${a.id}`,
          q: `O que está na casa ${name(c, r)}?`,
          right: card(a),
          wrong: neigh.map(([x, y]) => card(at(x, y)!, 'f1-mundo-coordenada-trocada')),
          hint: `Ache a coluna ${LETRAS[c]} em cima e desça até a linha ${r + 1}.`,
          explain: `Na coluna ${LETRAS[c]}, linha ${r + 1}, está ${a.e} ${a.n}.`,
        },
        'soc-f1-mapa-caminho',
        'mapa',
        3,
        visual,
      );
    }
    return quizItem(
      rng,
      {
        k: `5:onde:${a.id}:${name(c, r)}`,
        q: `Em que casa do mapa está: ${a.e} ${a.n}?`,
        right: { text: name(c, r) },
        wrong: neigh.map(([x, y]) => ({ text: name(x, y), error: 'f1-mundo-coordenada-trocada' })),
        hint: 'Primeiro a letra (a coluna, em cima), depois o número (a linha, ao lado).',
        explain: `${a.e} está na coluna ${LETRAS[c]}, linha ${r + 1}: ${name(c, r)}.`,
      },
      'soc-f1-mapa-caminho',
      'mapa',
      3,
      visual,
    );
  },
};
