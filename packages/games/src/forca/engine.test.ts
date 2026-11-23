// Testes do motor da Forca dos Balões. Rodar com `pnpm exec vitest run src/forca`.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

import type { Lang } from '../core/i18n';
import { arenaLayout, Box, herBody } from '../shared/layout';
import { mulberry32 } from '../shared/random';
import {
  createGame,
  EngineEvent,
  Game,
  guess,
  isRevealed,
  keyAt,
  letterFromKey,
  minLengthAt,
  normalizeLetter,
  onPause,
  plainLetters,
  RULES,
  sceneLayout,
  startMatch,
  step,
  togglePause,
  WordEntry,
  wordCells,
  wordPoints,
} from './engine';
import { ageBand, CATEGORIES, RARE_WORDS, WORDS, WORDS_BY_AGE, wordsFor } from './words';

const LANGS: Lang[] = ['pt-BR', 'en', 'es'];
const HER = { width: 360, height: 525 };
const SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 525, ...HER } },
  { width: 1920, height: 1050, her: { x: 20, y: 525, ...HER } },
  { width: 1440, height: 900, her: { x: 1060, y: 375, ...HER } },
];
// encostada no topo, no meio da tela e pequena (o tamanho padrão dela é menor)
const SMALL = { width: 170, height: 248 };
const MORE_SCREENS = [
  { width: 1920, height: 1050, her: { x: 1540, y: 0, ...HER } },
  { width: 1920, height: 1050, her: { x: 20, y: 0, ...HER } },
  { width: 1440, height: 900, her: { x: 1060, y: 0, ...HER } },
  { width: 1440, height: 900, her: { x: 20, y: 40, ...HER } },
  { width: 1920, height: 1050, her: { x: 800, y: 300, ...HER } },
  { width: 1920, height: 1050, her: { x: 1740, y: 790, ...SMALL } },
  { width: 1920, height: 1050, her: { x: 10, y: 790, ...SMALL } },
  { width: 1440, height: 900, her: { x: 1260, y: 640, ...SMALL } },
  { width: 1440, height: 900, her: { x: 1260, y: 0, ...SMALL } },
];

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const within = (b: Box, w: number, h: number) =>
  b.x >= 0 && b.y >= 0 && b.x + b.width <= w && b.y + b.height <= h;
/** A caixa que o balão ocupa, com o balanço e o nó. */
const balloonBox = (b: { x: number; y: number; r: number }): Box => ({
  x: b.x - b.r,
  y: b.y - b.r - RULES.bob,
  width: b.r * 2,
  height: b.r * 2.25 + RULES.bob * 2,
});

const ENTRY = (word: string): WordEntry => ({ word, category: 'food' });
const kinds = (g: Game) => g.events.map((e) => e.kind);
const take = (g: Game): EngineEvent[] => g.events.splice(0);

function playing(word: string): Game {
  const g = createGame();
  startMatch(g, [ENTRY(word)], mulberry32(1));
  g.events.length = 0;
  return g;
}

/** A ordem de frequência de letras da lista: em quantas palavras cada uma aparece. */
function frequencyOrder(list: WordEntry[]): string[] {
  const count = new Map<string, number>();
  for (const e of list) {
    for (const c of new Set(plainLetters(e.word))) {
      count.set(c, (count.get(c) ?? 0) + 1);
    }
  }
  const letters = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  return letters.sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0) || a.localeCompare(b));
}

/**
 * A letra que chutaria uma criança que conhece as palavras da lista: a que mais aparece
 * entre as que ainda cabem no que está na tela (a dica, o tamanho, as letras reveladas no
 * lugar e nenhuma das já tentadas onde está o tracinho). Empate: a ordem de frequência.
 */
function knowerLetter(g: Game, list: WordEntry[], order: string[]): string | undefined {
  const fits = list.filter((e) => {
    const p = plainLetters(e.word);
    return (
      e.category === g.entry!.category &&
      p.length === g.plain.length &&
      p.every((c, i) => (isRevealed(g, i) ? c === g.plain[i] : !g.tried.has(c)))
    );
  });
  const count = new Map<string, number>();
  for (const e of fits) {
    for (const c of new Set(plainLetters(e.word))) {
      count.set(c, (count.get(c) ?? 0) + 1);
    }
  }
  return order.filter((c) => !g.tried.has(c)).sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0))[0];
}

describe('Forca com Ela', () => {
  describe('normalização', () => {
    it('acentos e cedilha não importam', () => {
      for (const [char, base] of [
        ['Á', 'A'],
        ['ã', 'A'],
        ['Â', 'A'],
        ['é', 'E'],
        ['ó', 'O'],
        ['Ç', 'C'],
        ['ñ', 'N'],
        ['ü', 'U'],
        ['z', 'Z'],
      ]) {
        assert.equal(normalizeLetter(char), base);
      }
      for (const char of ['1', ' ', '-', 'ß', 'ф', '', 'AB']) {
        assert.equal(normalizeLetter(char), null);
      }
    });

    it('A cobre Á, Ã e Â, e a palavra aparece com a grafia certa', () => {
      const g = playing('ÁÃÂB');
      guess(g, 'a');
      assert.equal(g.balloons, RULES.balloons);
      assert.deepEqual(
        [0, 1, 2, 3].map((i) => isRevealed(g, i)),
        [true, true, true, false],
      );
      assert.equal(g.shown.join(''), 'ÁÃÂB');
    });

    it('C cobre Ç e N cobre Ñ; digitar a letra com acento também vale', () => {
      const g = playing('MAÇÃ');
      guess(g, 'C');
      assert.ok(isRevealed(g, 2));
      const h = playing('NIÑO');
      guess(h, 'ñ');
      assert.deepEqual(
        [0, 2].map((i) => isRevealed(h, i)),
        [true, true],
      );
      assert.equal(h.balloons, RULES.balloons);
    });

    it('a letra sai do caractere digitado, com o código físico só de reserva', () => {
      assert.equal(letterFromKey('a', 'KeyQ'), 'A', 'AZERTY');
      assert.equal(letterFromKey('ç', 'Semicolon'), 'C', 'ABNT2');
      assert.equal(letterFromKey('ñ', 'Semicolon'), 'N', 'espanhol');
      assert.equal(letterFromKey('ф', 'KeyA'), 'A', 'teclado cirílico');
      for (const [key, code] of [
        ['Enter', 'Enter'],
        ['Tab', 'Tab'],
        ['Dead', 'Quote'],
        ['1', 'Digit1'],
        ['Escape', 'Escape'],
      ]) {
        assert.equal(letterFromKey(key, code), null, key);
      }
    });
  });

  describe('regras', () => {
    it('letra certa não custa balão; errada estoura um', () => {
      const g = playing('CASA');
      guess(g, 'A');
      assert.equal(g.balloons, RULES.balloons);
      assert.deepEqual(kinds(g), ['right']);
      take(g);
      guess(g, 'Z');
      assert.equal(g.balloons, RULES.balloons - 1);
      assert.deepEqual(
        g.pops.map((p) => p.index),
        [RULES.balloons - 1],
      );
      assert.deepEqual(kinds(g), ['wrong']);
    });

    it('repetir letra não pune, certa ou errada', () => {
      const g = playing('CASA');
      guess(g, 'A');
      guess(g, 'Z');
      take(g);
      const before = g.balloons;
      for (const char of ['A', 'á', 'Z', 'z']) {
        guess(g, char);
      }
      assert.equal(g.balloons, before);
      assert.deepEqual(kinds(g), ['repeat', 'repeat', 'repeat', 'repeat']);
    });

    it(`${RULES.balloons} erros encerram a partida, revelam a palavra e param o jogo`, () => {
      const g = playing('MAÇÃ');
      const wrong = 'BDEFGHIJKL';
      for (let i = 0; i < RULES.balloons; i++) {
        assert.equal(g.phase, 'playing');
        guess(g, wrong[i]);
      }
      assert.equal(g.balloons, 0);
      assert.equal(g.phase, 'over');
      assert.equal(g.stage, 'lost');
      assert.ok(g.shown.every((_, i) => isRevealed(g, i)));
      assert.deepEqual(g.events.at(-1), { kind: 'over', word: 'MAÇÃ' });
      take(g);
      guess(g, wrong[RULES.balloons]);
      assert.equal(g.events.length, 0, 'depois do fim, letra não faz nada');
      assert.equal(g.balloons, 0);
    });

    it('palavra concluída dá pontos; passado o tempo, vem a próxima com o buquê cheio', () => {
      const g = createGame();
      startMatch(g, [ENTRY('CASA'), ENTRY('BOLA')], mulberry32(2));
      take(g);
      guess(g, 'Z');
      for (const c of new Set(g.plain)) {
        guess(g, c);
      }
      assert.equal(g.stage, 'solved');
      assert.equal(g.words, 1);
      assert.equal(g.score, wordPoints(1, RULES.balloons - 1, false));
      const word = g.events.find((e) => e.kind === 'word');
      assert.deepEqual(word, { kind: 'word', clean: false, points: g.score });
      const first = g.entry;
      guess(g, 'X');
      assert.equal(g.balloons, RULES.balloons - 1, 'entre palavras, letra não pune');
      for (let t = 0; t < RULES.solvedTime + 0.1; t += 1 / 60) {
        step(g, 1 / 60, mulberry32(3));
      }
      assert.equal(g.stage, 'guess');
      assert.notEqual(g.entry, first);
      assert.equal(g.balloons, RULES.balloons);
      assert.equal(g.tried.size, 0);
    });

    it('palavra sem erro vale mais e avisa', () => {
      const g = playing('CASA');
      for (const c of new Set(g.plain)) {
        guess(g, c);
      }
      assert.ok(g.events.some((e) => e.kind === 'word' && e.clean));
      assert.ok(wordPoints(1, RULES.balloons, true) > wordPoints(1, RULES.balloons, false));
    });

    it(`sobe de nível a cada ${RULES.wordsPerLevel} palavras`, () => {
      const g = createGame();
      const rng = mulberry32(4);
      startMatch(g, WORDS.en, rng);
      take(g);
      let ups = 0;
      for (let w = 1; w <= RULES.wordsPerLevel * 3; w++) {
        for (const c of new Set(g.plain)) {
          guess(g, c);
        }
        ups += g.events.filter((e) => e.kind === 'levelUp').length;
        take(g);
        assert.equal(g.level, 1 + Math.floor(w / RULES.wordsPerLevel));
        assert.equal(ups, Math.floor(w / RULES.wordsPerLevel));
        step(g, RULES.solvedTime + 0.01, rng);
      }
    });

    it('não repete palavra enquanto houver palavras, nem de uma partida para a outra', () => {
      const list = WORDS['pt-BR'];
      const g = createGame();
      const rng = mulberry32(5);
      const seen = new Set<string>();
      startMatch(g, list, rng);
      while (seen.size < list.length) {
        assert.ok(!seen.has(g.entry!.word), `repetiu ${g.entry!.word}`);
        seen.add(g.entry!.word);
        if (seen.size % 7 === 0) {
          // perde esta e começa outra partida: a lista segue de onde parou
          startMatch(g, list, rng);
          continue;
        }
        for (const c of new Set(g.plain)) {
          guess(g, c);
        }
        step(g, RULES.solvedTime + 0.01, rng);
      }
      assert.equal(seen.size, list.length);
      // a lista acabou: recomeça sem repetir de cara a última
      const last = g.entry;
      for (const c of new Set(g.plain)) {
        guess(g, c);
      }
      step(g, RULES.solvedTime + 0.01, rng);
      assert.notEqual(g.entry, last);
    });

    it('as palavras longas vêm primeiro e as curtas entram com o nível', () => {
      const g = createGame();
      const rng = mulberry32(6);
      startMatch(g, WORDS['pt-BR'], rng);
      for (let w = 0; w < RULES.wordsPerLevel * RULES.minLength.length; w++) {
        assert.ok(g.plain.length >= minLengthAt(g.level), `${g.entry!.word} no nível ${g.level}`);
        for (const c of new Set(g.plain)) {
          guess(g, c);
        }
        step(g, RULES.solvedTime + 0.01, rng);
      }
      assert.equal(minLengthAt(99), RULES.minLength.at(-1));
    });

    it('a pausa ignora letras e congela o tempo; fora da partida também não entra letra', () => {
      const g = playing('CASA');
      togglePause(g);
      guess(g, 'A');
      assert.equal(g.tried.size, 0);
      const time = g.time;
      step(g, 5);
      assert.equal(g.time, time);
      togglePause(g);
      assert.equal(g.phase, 'playing');
      const fresh = createGame();
      guess(fresh, 'A');
      togglePause(fresh);
      assert.equal(fresh.phase, 'start');
      assert.equal(fresh.tried.size, 0);
    });

    it('o último balão ainda estoura na tela com a partida encerrada', () => {
      const g = playing('MAÇÃ');
      for (const c of 'BDEFGHI') {
        guess(g, c);
      }
      assert.equal(g.phase, 'over');
      assert.ok(g.pops.length > 0);
      step(g, RULES.popTime + 0.01);
      assert.equal(g.pops.length, 0);
    });

    it('partida nova zera o placar', () => {
      const g = playing('CASA');
      guess(g, 'Z');
      for (const c of new Set(g.plain)) {
        guess(g, c);
      }
      startMatch(g, [ENTRY('BOLA')], mulberry32(7));
      assert.equal(g.words, 0);
      assert.equal(g.score, 0);
      assert.equal(g.level, 1);
      assert.equal(g.balloons, RULES.balloons);
      assert.equal(g.phase, 'playing');
    });
  });

  describe('listas de palavras', () => {
    for (const lang of LANGS) {
      it(`${lang}: pelo menos 60 palavras válidas, sem duplicata, com dica existente`, () => {
        const list = WORDS[lang];
        assert.ok(list.length >= 60, `${list.length} palavras`);
        const seen = new Set<string>();
        for (const { word, category } of list) {
          const plain = plainLetters(word);
          assert.equal(word, word.normalize('NFC').toUpperCase(), `${word} em maiúsculas`);
          assert.ok(
            plain.every((c) => /^[A-Z]$/.test(c)),
            `${word} só com letras`,
          );
          assert.ok(plain.length >= 4 && plain.length <= 12, `${word} com 4 a 12 letras`);
          const key = plain.join('');
          assert.ok(!seen.has(key), `${word} duplicada`);
          seen.add(key);
          assert.ok(CATEGORIES[lang][category]?.length > 0, `${word} sem dica`);
        }
      });

      it(`${lang}: as seis categorias têm palavras`, () => {
        for (const category of Object.keys(CATEGORIES[lang])) {
          assert.ok(WORDS[lang].filter((e) => e.category === category).length >= 5, category);
        }
      });

      it(`${lang}: listas por faixa etária — 7–8 anos com palavras curtas, 9–10 com as maiores, sem repetir nem palavra rara`, () => {
        const { young, old } = WORDS_BY_AGE[lang];
        const size = (e: WordEntry) => plainLetters(e.word).length;
        const mean = (list: WordEntry[]) => list.reduce((n, e) => n + size(e), 0) / list.length;
        assert.ok(young.length >= 45, `${young.length} palavras para 7–8 anos`);
        for (const e of young) {
          assert.ok(size(e) >= 4 && size(e) <= 7, `${e.word}: 7–8 anos, de 4 a 7 letras`);
          assert.ok(CATEGORIES[lang][e.category]?.length > 0, `${e.word} sem dica`);
        }
        assert.ok(
          old.every((e) => size(e) >= 6),
          '9–10 anos: 6 letras ou mais',
        );
        assert.ok(
          mean(old) > mean(young) + 2,
          `média ${mean(young).toFixed(1)} × ${mean(old).toFixed(1)} letras`,
        );
        for (const category of Object.keys(CATEGORIES[lang])) {
          assert.ok(young.filter((e) => e.category === category).length >= 5, `7–8 anos, ${category}`);
        }
        const oldWords = new Set(old.map((e) => plainLetters(e.word).join('')));
        const youngWords = young.map((e) => plainLetters(e.word).join(''));
        assert.equal(new Set(youngWords).size, youngWords.length, '7–8 anos com palavra repetida');
        assert.ok(
          youngWords.every((w) => !oldWords.has(w)),
          'palavra nas duas faixas',
        );
        const rare = new Set(RARE_WORDS[lang].map((w) => plainLetters(w).join('')));
        for (const e of [...young, ...old]) {
          assert.ok(!rare.has(plainLetters(e.word).join('')), `${e.word} é rara`);
        }
      });

      it(`${lang}: a lista sai da idade de quem joga (sem idade, a de 9–10 anos)`, () => {
        assert.equal(wordsFor(lang, 7), WORDS_BY_AGE[lang].young);
        assert.equal(wordsFor(lang, 8), WORDS_BY_AGE[lang].young);
        assert.equal(wordsFor(lang, 9), WORDS_BY_AGE[lang].old);
        assert.equal(wordsFor(lang, 10), WORDS_BY_AGE[lang].old);
        assert.equal(wordsFor(lang), WORDS[lang]);
        assert.equal(WORDS[lang], WORDS_BY_AGE[lang].old);
        // a mesma referência a cada partida: o motor segue a lista de onde parou
        assert.equal(wordsFor(lang, 8), wordsFor(lang, 7));
        assert.equal(ageBand(5), 'young');
      });
    }
  });

  describe('geometria', () => {
    for (const s of [...SCREENS, ...MORE_SCREENS]) {
      const name = `${s.width}×${s.height}, ela em (${s.her.x}, ${s.her.y}) com ${s.her.width} de largura`;
      it(`nada fora da tela nem atrás dela: ${name}`, () => {
        const l = arenaLayout(s.width, s.height, s.her);
        const scene = sceneLayout(l);
        const body = herBody(l.her);
        assert.equal(scene.balloons.length, RULES.balloons);
        const boxes = scene.balloons.map(balloonBox);
        for (const b of boxes) {
          assert.ok(within(b, s.width, s.height), `balão fora da tela: ${JSON.stringify(b)}`);
          assert.ok(!overlaps(b, body), 'balão atrás dela');
          assert.ok(!overlaps(b, l.hudBox), 'balão sob o placar');
        }
        // os balões não se cobrem
        for (let i = 0; i < scene.balloons.length; i++) {
          for (let j = i + 1; j < scene.balloons.length; j++) {
            const [a, b] = [scene.balloons[i], scene.balloons[j]];
            assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, 'balões sobrepostos');
          }
        }
        const items: Box[] = [...scene.keys, scene.pause, ...wordCells(scene, 12), ...wordCells(scene, 4)];
        for (const b of items) {
          assert.ok(within(b, s.width, s.height), `fora da tela: ${JSON.stringify(b)}`);
          assert.ok(!overlaps(b, l.her), 'atrás dela');
          assert.ok(!overlaps(b, l.hudBox), 'sob o placar');
          for (const balloon of boxes) {
            assert.ok(!overlaps(b, balloon), 'sob os balões');
          }
        }
        // o barbante sai dela
        assert.ok(scene.anchor.x >= l.her.x && scene.anchor.x <= l.her.x + l.her.width);
      });

      it(`teclado inteiro, sem sobreposição e fácil de clicar: ${name}`, () => {
        const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
        assert.equal(new Set(scene.keys.map((k) => k.letter)).size, 26);
        for (const k of scene.keys) {
          assert.ok(k.width >= 40, `tecla de ${k.width}px`);
          assert.equal(keyAt(scene, k.x + k.width / 2, k.y + k.height / 2), k.letter);
          assert.ok(!onPause(scene, k.x + k.width / 2, k.y + k.height / 2));
        }
        for (const [i, a] of scene.keys.entries()) {
          for (const b of scene.keys.slice(i + 1)) {
            assert.ok(!overlaps(a, b), `${a.letter} e ${b.letter}`);
          }
          assert.ok(!overlaps(a, scene.pause));
        }
        assert.ok(onPause(scene, scene.pause.x + 2, scene.pause.y + 2));
        assert.equal(keyAt(scene, -10, -10), null);
        // a palavra de 12 letras cabe na fileira, com letra legível
        const cells = wordCells(scene, 12);
        assert.ok(cells[0].width >= 30, `célula de ${cells[0].width}px`);
        assert.ok(
          cells[0].x >= scene.wordRow.x &&
            cells[11].x + cells[11].width <= scene.wordRow.x + scene.wordRow.width + 0.01,
        );
      });
    }

    it('acima dela enquanto couber; encostada no topo, ao lado', () => {
      for (const s of SCREENS) {
        const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
        assert.equal(scene.beside, false);
        assert.ok(scene.balloons.every((b) => b.y + b.r < s.her.y));
        assert.equal(scene.balloons[0].r, RULES.balloonR);
      }
      for (const s of MORE_SCREENS.slice(0, 3)) {
        const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
        assert.equal(scene.beside, true);
        assert.ok(scene.balloons[0].r >= RULES.minBalloonR);
      }
    });

    it('a palavra fica acima do painel de fim, que é centrado na altura', () => {
      for (const s of SCREENS) {
        const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
        assert.ok(scene.wordRow.y + scene.wordRow.height <= s.height / 2 - RULES.panelClear + 0.01);
      }
    });

    it('fica perto dela: a coluna encosta no lado dela', () => {
      for (const s of SCREENS) {
        const l = arenaLayout(s.width, s.height, s.her);
        const c = sceneLayout(l).column;
        const distance = l.herRight ? l.her.x - (c.x + c.width) : c.x - (l.her.x + l.her.width);
        assert.ok(distance >= 0 && distance <= RULES.margin + RULES.gap, `a ${distance}px dela`);
      }
    });
  });

  describe('jogabilidade', () => {
    /**
     * Chuta como quem conhece as palavras de `list` até acertar a palavra ou ficar sem balões.
     * (O piloto antigo chutava as letras numa ordem fixa, sem olhar a tela: só acertava
     * palavras longas cheias de letras comuns, e por isso a lista tinha palavras raras como
     * ANTELOPE e RACCOON.)
     */
    function pilotWord(g: Game, list: WordEntry[], order: string[], press: (letter: string) => void) {
      while (g.stage === 'guess' && g.phase === 'playing') {
        const letter = knowerLetter(g, list, order);
        if (!letter) {
          return;
        }
        press(letter);
      }
    }

    for (const lang of LANGS) {
      for (const band of ['young', 'old'] as const) {
        it(`${lang}, ${band === 'young' ? '7–8' : '9–10'} anos: quem conhece as palavras acerta mais de 90 % delas`, () => {
          const list = WORDS_BY_AGE[lang][band];
          const order = frequencyOrder(list);
          let wins = 0;
          for (const entry of list) {
            const g = createGame();
            startMatch(g, [entry], mulberry32(1));
            pilotWord(g, list, order, (c) => guess(g, c));
            if (g.stage === 'solved') {
              wins += 1;
            }
          }
          assert.ok(
            wins / list.length > 0.9,
            `${wins}/${list.length} = ${Math.round((wins / list.length) * 100)} %`,
          );
        });
      }
    }

    for (const s of SCREENS) {
      it(`clicando no teclado da tela, o piloto vai longe: ${s.width}×${s.height}, ela em x=${s.her.x}`, () => {
        const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
        const centerOf = new Map(scene.keys.map((k) => [k.letter, [k.x + k.width / 2, k.y + k.height / 2]]));
        const click = (g: Game, letter: string) => {
          const [x, y] = centerOf.get(letter)!;
          const hit = keyAt(scene, x, y);
          assert.equal(hit, letter);
          guess(g, hit!);
        };
        // em muitas partidas, a melhor sequência precisa passar de alguns níveis
        const list = WORDS['pt-BR'];
        const order = frequencyOrder(list);
        const rng = mulberry32(s.her.x + 1);
        const g = createGame();
        let best = 0;
        let solved = 0;
        for (let match = 0; match < 200; match++) {
          startMatch(g, list, rng);
          // quem conhece as palavras quase não perde: a partida para em 6 níveis
          while (g.phase === 'playing' && g.words < RULES.wordsPerLevel * 6) {
            pilotWord(g, list, order, (c) => click(g, c));
            if (g.phase === 'playing') {
              solved += 1;
              step(g, RULES.solvedTime + 0.01, rng);
            }
          }
          best = Math.max(best, g.words);
        }
        assert.ok(solved > 0);
        assert.ok(best >= RULES.wordsPerLevel * 2, `melhor sequência: ${best}`);
      });
    }

    it('quem sabe a palavra atravessa a lista inteira e sobe de nível sem perder balão', () => {
      const list = WORDS.es;
      const g = createGame();
      const rng = mulberry32(9);
      startMatch(g, list, rng);
      for (let w = 0; w < list.length; w++) {
        for (const c of new Set(g.plain)) {
          guess(g, c);
        }
        assert.equal(g.balloons, RULES.balloons);
        step(g, RULES.solvedTime + 0.01, rng);
      }
      assert.equal(g.words, list.length);
      assert.equal(g.phase, 'playing');
      assert.equal(g.level, 1 + Math.floor(list.length / RULES.wordsPerLevel));
    });
  });
});

describe('Forca dos Balões nas telas do portal', () => {
  // deitadas e em pé (a Forca tem orientation: 'any'), com a escala com que o portal mostra a área
  const screens = async () => {
    const { PORTAL_SCREENS, hostLayout } = await import('../shared/screens');
    const sizes: Record<string, [number, number]> = {
      desktop: [1920, 1050],
      notebook: [1366, 768],
      tablet: [1024, 768],
      celular: [844, 390],
      'celular-retrato': [390, 844],
      'tablet-retrato': [768, 1024],
    };
    return PORTAL_SCREENS.map((s) => ({ ...s, scale: hostLayout(...sizes[s.name]).scale }));
  };

  it('balões, palavra e teclado na tela, fora do mascote e do placar, sem se cobrirem', async () => {
    for (const s of await screens()) {
      const l = arenaLayout(s.width, s.height, s.her);
      const scene = sceneLayout(l);
      const body = herBody(l.her);
      const boxes = scene.balloons.map(balloonBox);
      assert.equal(boxes.length, RULES.balloons);
      for (const b of boxes) {
        assert.ok(within(b, s.width, s.height), `${s.name}: balão fora da tela`);
        assert.ok(
          !overlaps(b, body) && !overlaps(b, l.hudBox),
          `${s.name}: balão atrás do mascote ou sob o placar`,
        );
      }
      const items: Box[] = [...scene.keys, scene.pause, ...wordCells(scene, 12), ...wordCells(scene, 4)];
      for (const b of items) {
        assert.ok(within(b, s.width, s.height), `${s.name}: fora da tela ${JSON.stringify(b)}`);
        assert.ok(
          !overlaps(b, l.her) && !overlaps(b, l.hudBox),
          `${s.name}: atrás do mascote ou sob o placar`,
        );
        assert.ok(
          boxes.every((balloon) => !overlaps(b, balloon)),
          `${s.name}: sob os balões`,
        );
      }
      // os botões do portal (pausa, som, sair) ficam no canto de cima: a palavra começa abaixo deles
      assert.ok(scene.wordRow.y >= 56 / s.scale, `${s.name}: palavra sob os botões do portal`);
    }
  });

  it('as 26 letras inteiras e grandes para o dedo (celular em pé: em ordem alfabética)', async () => {
    for (const s of await screens()) {
      const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
      assert.equal(new Set(scene.keys.map((k) => k.letter)).size, 26, s.name);
      for (const [i, k] of scene.keys.entries()) {
        // tamanho na tela de verdade (px CSS), com a área reduzida no celular
        assert.ok(
          k.width * s.scale >= 38,
          `${s.name}: tecla de ${(k.width * s.scale).toFixed(1)} px na tela`,
        );
        assert.equal(keyAt(scene, k.x + k.width / 2, k.y + k.height / 2), k.letter);
        assert.ok(!onPause(scene, k.x + k.width / 2, k.y + k.height / 2));
        for (const b of scene.keys.slice(i + 1)) {
          assert.ok(!overlaps(k, b), `${s.name}: ${k.letter} e ${b.letter}`);
        }
      }
      assert.ok(onPause(scene, scene.pause.x + 2, scene.pause.y + 2));
      assert.ok(wordCells(scene, 12)[0].width >= 30, `${s.name}: palavra de 12 letras apertada`);
      if (s.name === 'celular-retrato') {
        assert.equal(scene.keys[0].letter, 'A');
        assert.equal(scene.keys[1].letter, 'B');
      }
    }
  });

  for (const lang of LANGS) {
    it(`${lang}: tocando as letras do teclado da tela, o piloto acerta palavras em todas as telas`, async () => {
      const list = WORDS[lang];
      const order = frequencyOrder(list);
      for (const s of await screens()) {
        const scene = sceneLayout(arenaLayout(s.width, s.height, s.her));
        const center = new Map(scene.keys.map((k) => [k.letter, [k.x + k.width / 2, k.y + k.height / 2]]));
        const rng = mulberry32(11);
        const g = createGame();
        let best = 0;
        let rightLetters = 0;
        let wrongLetters = 0;
        for (let match = 0; match < 60; match++) {
          startMatch(g, list, rng);
          while (g.phase === 'playing' && g.words < RULES.wordsPerLevel * 6) {
            let letter: string | undefined;
            while (g.stage === 'guess' && g.phase === 'playing' && (letter = knowerLetter(g, list, order))) {
              const [x, y] = center.get(letter)!;
              guess(g, keyAt(scene, x, y)!);
            }
            rightLetters += g.events.filter((e) => e.kind === 'right' || e.kind === 'word').length;
            wrongLetters += g.events.filter((e) => e.kind === 'wrong').length;
            g.events.length = 0;
            if (g.phase === 'playing') {
              step(g, RULES.solvedTime + 0.01, rng);
            }
          }
          best = Math.max(best, g.words);
        }
        assert.ok(best >= RULES.wordsPerLevel, `${s.name}: melhor sequência ${best}`);
        assert.ok(
          rightLetters > 0 && wrongLetters > 0,
          `${s.name}: acertos ${rightLetters}, erros ${wrongLetters}`,
        );
      }
    });
  }
});
