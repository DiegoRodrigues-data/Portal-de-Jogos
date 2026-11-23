// Motor da Forca dos Balões: a Lumi segura um buquê de balões e cada letra errada estoura
// um; sem balões, a palavra se perde. TypeScript puro, testado com vitest; o motor recebe
// a lista de palavras por parâmetro e não sabe de idioma (a Forca em Inglês e a em
// Espanhol só trocam a lista).
//
// Regras: cada palavra começa com o buquê cheio. Acentos e cedilha não importam (A cobre
// Á, Ã, Â; C cobre Ç; N cobre Ñ). Repetir letra não pune. Palavra completa dá pontos e
// vem a próxima, sem repetir enquanto houver palavras. A partida acaba na primeira palavra
// perdida: a sequência de palavras é o placar. Palavras longas são mais fáceis (têm mais
// letras comuns), então a partida começa nelas e as curtas entram com o nível.
import { ArenaLayout, Box, herBody } from '../shared/layout';

export type Phase = 'start' | 'playing' | 'paused' | 'over';
/** `guess`: adivinhando; `solved`: pausa com a palavra completa; `lost`: acabaram os balões. */
export type Stage = 'guess' | 'solved' | 'lost';
export type Category = 'animal' | 'food' | 'place' | 'object' | 'nature' | 'job';
export type WordEntry = { word: string; category: Category };

export const RULES = {
  balloons: 7,
  wordsPerLevel: 5,
  /** Tamanho mínimo da palavra em cada nível (o último vale daí em diante). */
  minLength: [7, 6, 5, 4],
  /** Pontos: base mais um tanto por nível, por balão que sobrou e por palavra sem erro. */
  pointsPerWord: 100,
  pointsPerLevel: 25,
  pointsPerBalloon: 20,
  cleanBonus: 100,
  /** Tempo com a palavra completa na tela antes da próxima. */
  solvedTime: 1.4,
  popTime: 0.35,
  /** O buquê novo infla nesse tempo. */
  inflateTime: 0.35,
  flashTime: 0.45,
  // geometria (pixels)
  margin: 24,
  gap: 20,
  balloonR: 38,
  minBalloonR: 24,
  /** Balanço dos balões, para cima e para baixo. */
  bob: 4,
  columnMax: 760,
  /** Largura mínima da coluna antes de ela invadir a faixa do placar. */
  columnMin: 500,
  keyMax: 64,
  keyGap: 8,
  /** Abaixo disso o teclado QWERTY vira a grade em ordem alfabética, de 7 colunas (celular em pé). */
  keyMin: 44,
  abcColumns: 7,
  /** Folga no topo para os botões do portal (pausa, som, sair) não cobrirem a palavra. */
  topClear: 60,
  cellMax: 62,
  cellGap: 6,
  hintHeight: 34,
  wordHeight: 76,
  wordToKeys: 40,
  pauseHeight: 36,
  pauseWidth: 150,
  /** Folga para o painel de fim de jogo (no meio da tela) não cobrir a palavra. */
  panelClear: 190,
};

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'right'; letter: string; count: number }
  | { kind: 'wrong'; letter: string; balloon: number }
  | { kind: 'repeat'; letter: string }
  | { kind: 'word'; clean: boolean; points: number }
  | { kind: 'next' }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over'; word: string };

export type Game = {
  phase: Phase;
  stage: Stage;
  entry: WordEntry | null;
  /** Letras como aparecem (com acento) e sem acento, posição por posição. */
  shown: string[];
  plain: string[];
  /** Letras já tentadas nesta palavra (A–Z) e se estavam certas. */
  tried: Map<string, boolean>;
  /** Balões vivos: os de índice menor que este. */
  balloons: number;
  /** Balões estourando agora, para a animação. */
  pops: { index: number; ttl: number }[];
  /** Tecla que acabou de ser usada, para piscar no teclado. */
  flash: { letter: string; ttl: number; kind: 'right' | 'wrong' | 'repeat' } | null;
  /** Palavras acertadas em sequência (o placar). */
  words: number;
  level: number;
  score: number;
  time: number;
  /** Tempo desde que esta palavra entrou. */
  wordTime: number;
  timer: number;
  /** A lista e o que falta sair dela: vale entre partidas, para não repetir logo. */
  pool: WordEntry[];
  unused: WordEntry[];
  events: EngineEvent[];
};

export function createGame(): Game {
  return {
    phase: 'start',
    stage: 'guess',
    entry: null,
    shown: [],
    plain: [],
    tried: new Map(),
    balloons: RULES.balloons,
    pops: [],
    flash: null,
    words: 0,
    level: 1,
    score: 0,
    time: 0,
    wordTime: 0,
    timer: 0,
    pool: [],
    unused: [],
    events: [],
  };
}

/** A letra-base A–Z de um caractere, sem acento nem cedilha; null se não for letra latina. */
export function normalizeLetter(char: string): string | null {
  const base = char.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  return /^[A-Z]$/.test(base) ? base : null;
}

/**
 * A letra de uma tecla. Vale o caractere digitado (Ç no ABNT2, Ñ no espanhol, A no
 * AZERTY mesmo na tecla física de Q); o código físico só serve quando o teclado não
 * é latino.
 */
export function letterFromKey(key: string, code: string): string | null {
  const typed = normalizeLetter(key);
  if (typed) {
    return typed;
  }
  // teclas nomeadas (Enter, Tab, Dead) têm mais de um caractere e não são letras
  return Array.from(key).length === 1 && /^Key[A-Z]$/.test(code) ? code[3] : null;
}

/** Letras de uma palavra sem acento, posição por posição. */
export function plainLetters(word: string): string[] {
  return Array.from(word.normalize('NFC')).map((c) => normalizeLetter(c) ?? c);
}

export const minLengthAt = (level: number) => RULES.minLength[Math.min(level, RULES.minLength.length) - 1];

export function wordPoints(level: number, balloons: number, clean: boolean): number {
  return (
    RULES.pointsPerWord +
    (level - 1) * RULES.pointsPerLevel +
    balloons * RULES.pointsPerBalloon +
    (clean ? RULES.cleanBonus : 0)
  );
}

function drawWord(g: Game, rng: () => number) {
  if (g.unused.length === 0) {
    // a lista acabou: recomeça, sem repetir de cara a última palavra
    g.unused = g.pool.filter((e) => e !== g.entry || g.pool.length === 1);
  }
  const min = minLengthAt(g.level);
  const long = g.unused.filter((e) => plainLetters(e.word).length >= min);
  const from = long.length > 0 ? long : g.unused;
  const entry = from[Math.floor(rng() * from.length) % from.length];
  g.unused.splice(g.unused.indexOf(entry), 1);
  g.entry = entry;
  g.shown = Array.from(entry.word.normalize('NFC'));
  g.plain = plainLetters(entry.word);
  g.tried = new Map();
  g.balloons = RULES.balloons;
  g.pops = [];
  g.flash = null;
  g.stage = 'guess';
  g.wordTime = 0;
}

export function startMatch(g: Game, words: WordEntry[], rng: () => number = Math.random) {
  // a mesma lista segue de onde parou: perder não traz as mesmas palavras de volta
  const same = g.pool === words;
  const previous = g.entry;
  Object.assign(g, createGame(), {
    phase: 'playing',
    pool: words,
    unused: same ? g.unused : [...words],
    entry: same ? previous : null,
  });
  drawWord(g, rng);
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

/** A posição está à mostra? No fim da partida a palavra inteira aparece. */
export const isRevealed = (g: Game, i: number) => g.stage === 'lost' || g.tried.has(g.plain[i]);

/** Tenta uma letra (com ou sem acento). Fora de hora ou fora de A–Z, não faz nada. */
export function guess(g: Game, char: string) {
  const letter = normalizeLetter(char);
  if (g.phase !== 'playing' || g.stage !== 'guess' || !letter) {
    return;
  }
  if (g.tried.has(letter)) {
    g.flash = { letter, ttl: RULES.flashTime, kind: 'repeat' };
    g.events.push({ kind: 'repeat', letter });
    return;
  }
  const count = g.plain.filter((p) => p === letter).length;
  g.tried.set(letter, count > 0);
  g.flash = { letter, ttl: RULES.flashTime, kind: count > 0 ? 'right' : 'wrong' };
  if (count === 0) {
    g.balloons -= 1;
    g.pops.push({ index: g.balloons, ttl: RULES.popTime });
    g.events.push({ kind: 'wrong', letter, balloon: g.balloons });
    if (g.balloons <= 0) {
      g.stage = 'lost';
      g.phase = 'over';
      g.events.push({ kind: 'over', word: g.entry!.word });
    }
    return;
  }
  if (!g.plain.every((p) => g.tried.has(p))) {
    g.events.push({ kind: 'right', letter, count });
    return;
  }
  const clean = g.balloons === RULES.balloons;
  const points = wordPoints(g.level, g.balloons, clean);
  g.words += 1;
  g.score += points;
  g.stage = 'solved';
  g.timer = RULES.solvedTime;
  g.events.push({ kind: 'word', clean, points });
  if (g.words % RULES.wordsPerLevel === 0) {
    g.level += 1;
    g.events.push({ kind: 'levelUp', level: g.level });
  }
}

export function step(g: Game, dt: number, rng: () => number = Math.random) {
  if (g.phase === 'paused' || g.phase === 'start') {
    return;
  }
  // o último balão ainda estoura com a partida encerrada
  for (const p of g.pops) {
    p.ttl -= dt;
  }
  g.pops = g.pops.filter((p) => p.ttl > 0);
  if (g.phase === 'over') {
    return;
  }
  g.time += dt;
  g.wordTime += dt;
  if (g.flash) {
    g.flash.ttl -= dt;
    if (g.flash.ttl <= 0) {
      g.flash = null;
    }
  }
  if (g.stage === 'solved') {
    g.timer -= dt;
    if (g.timer <= 0) {
      drawWord(g, rng);
      g.events.push({ kind: 'next' });
    }
  }
}

// --- geometria: a cena no espaço livre, em coordenadas da arena -------------------------

export type Balloon = { x: number; y: number; r: number };
export type KeyBox = Box & { letter: string };
export type Scene = {
  /** Sem lugar acima dela (encostada no topo), o buquê vai para o lado. */
  beside: boolean;
  balloons: Balloon[];
  /** Onde os barbantes se juntam: na mão dela, por trás do corpo. */
  anchor: { x: number; y: number };
  /** A coluna da palavra e do teclado, encostada nela. */
  column: Box;
  hintY: number;
  wordRow: Box;
  keys: KeyBox[];
  pause: Box;
};

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
/** O alfabeto em fileiras de `RULES.abcColumns`, para telas estreitas (celular em pé). */
const ABC_ROWS = Array.from({ length: Math.ceil(26 / RULES.abcColumns) }, (_, i) =>
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(i * RULES.abcColumns, (i + 1) * RULES.abcColumns),
);

/** O buquê em unidades do raio: três fileiras, sem balões se cobrindo. O índice maior estoura primeiro. */
const BOUQUET: [number, number][] = [
  [-1.05, 1.75],
  [1.05, 1.75],
  [-2.1, 0],
  [2.1, 0],
  [0, 0],
  [-1.05, -1.75],
  [1.05, -1.75],
];
const BOUQUET_W = 6.2;
const BOUQUET_H = 5.5;
/** Altura extra embaixo: o nó do balão. */
const KNOT = 0.25;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function sceneLayout(l: Pick<ArenaLayout, 'arena' | 'her' | 'herRight' | 'free' | 'hudBox'>): Scene {
  const { width, height } = l.arena;
  const { her, herRight, free, hudBox } = l;
  const { margin, gap, bob } = RULES;
  const body = herBody(her);
  const towardFree = herRight ? -1 : 1;
  const anchor = { x: her.x + her.width * (0.5 + towardFree * 0.2), y: her.y + her.height * 0.3 };
  // em pé (celular ou tablet em retrato, com ela embaixo): o buquê fica ao lado dela e a
  // palavra e o teclado usam a largura toda, acima dos dois
  const tall = height > width;

  // o buquê acima dela, enquanto couber inteiro; senão, ao lado, no espaço livre
  const roomAbove = (body.y - margin - gap - bob * 2) / (BOUQUET_H + KNOT);
  const beside = tall || roomAbove < RULES.minBalloonR;
  const r = tall
    ? Math.max(
        0,
        Math.min(
          RULES.balloonR,
          (free.width - gap * 2) / BOUQUET_W,
          (height - margin - bob * 2) / (BOUQUET_H + KNOT),
        ),
      )
    : beside
      ? Math.min(RULES.balloonR, (free.width * 0.35) / BOUQUET_W)
      : Math.min(RULES.balloonR, roomAbove);
  const w = BOUQUET_W * r;
  const h = (BOUQUET_H + KNOT) * r;
  const cx = beside
    ? herRight
      ? free.x + free.width - gap - w / 2
      : free.x + gap + w / 2
    : clamp(her.x + her.width / 2, margin + w / 2, width - margin - w / 2);
  const top = beside
    ? clamp(her.y + her.height * 0.12, margin + bob, height - margin - bob - h)
    : body.y - gap - bob - h;
  const cy = top + (BOUQUET_H * r) / 2;
  const balloons = BOUQUET.map(([dx, dy]) => ({ x: cx + dx * r, y: cy + dy * r, r }));

  // a coluna fica no espaço livre que o buquê deixou, do lado dela (em pé, na largura toda)
  let left = tall ? 0 : free.x;
  let right = tall ? width : free.x + free.width;
  if (tall) {
    // nada a cortar: o buquê fica embaixo, e a coluna termina acima dele
  } else if (herRight) {
    right = Math.min(right, cx - w / 2 - gap);
  } else {
    left = Math.max(left, cx + w / 2 + gap);
  }
  const colW = Math.max(0, Math.min(right - left - margin * 2, RULES.columnMax));
  let colX = herRight ? right - margin - colW : left + margin;
  let columnW = colW;
  // o placar fica no canto oposto: a coluna encolhe para sair de baixo dele enquanto der
  const hudRight = hudBox.x + hudBox.width;
  let clearOfHud = true;
  if (herRight && colX < hudRight) {
    const narrowed = colX + colW - hudRight - gap;
    if (narrowed >= RULES.columnMin) {
      colX = hudRight + gap;
      columnW = narrowed;
    } else {
      clearOfHud = false;
    }
  } else if (!herRight && colX + colW > hudBox.x) {
    const narrowed = hudBox.x - gap - colX;
    if (narrowed >= RULES.columnMin) {
      columnW = narrowed;
    } else {
      clearOfHud = false;
    }
  }

  // de cima para baixo: dica, palavra e teclado, com a palavra acima do painel de fim
  const blockH = RULES.hintHeight + RULES.wordHeight;
  const wanted = height / 2 - RULES.panelClear - blockH;
  const hintY = Math.max(clearOfHud ? RULES.topClear : hudBox.y + hudBox.height + gap, wanted);
  const wordRow = { x: colX, y: hintY + RULES.hintHeight, width: columnW, height: RULES.wordHeight };
  const keysTop = wordRow.y + wordRow.height + RULES.wordToKeys;
  const bottom = tall ? Math.min(her.y, top - bob) - gap : height - margin;
  const roomForKeys = bottom - keysTop - RULES.pauseHeight - RULES.keyGap;
  const keySize = (rows: string[]) => {
    const cols = Math.max(...rows.map((row) => row.length));
    return Math.max(
      0,
      Math.min(
        RULES.keyMax,
        (columnW - (cols - 1) * RULES.keyGap) / cols,
        roomForKeys / rows.length - RULES.keyGap,
      ),
    );
  };
  // numa coluna estreita, o QWERTY fica miúdo: a grade alfabética tem teclas maiores
  const rows =
    keySize(KEY_ROWS) < RULES.keyMin && keySize(ABC_ROWS) > keySize(KEY_ROWS) ? ABC_ROWS : KEY_ROWS;
  const key = keySize(rows);
  const keysCx = colX + columnW / 2;
  const keys: KeyBox[] = rows.flatMap((row, ri) => {
    const rowW = row.length * key + (row.length - 1) * RULES.keyGap;
    return Array.from(row).map((letter, i) => ({
      letter,
      x: keysCx - rowW / 2 + i * (key + RULES.keyGap),
      y: keysTop + ri * (key + RULES.keyGap),
      width: key,
      height: key,
    }));
  });
  const pause = {
    x: keysCx - RULES.pauseWidth / 2,
    y: keysTop + rows.length * (key + RULES.keyGap),
    width: RULES.pauseWidth,
    height: RULES.pauseHeight,
  };
  return {
    beside,
    balloons,
    anchor,
    column: { x: colX, y: hintY, width: columnW, height: pause.y + pause.height - hintY },
    hintY,
    wordRow,
    keys,
    pause,
  };
}

const inside = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;

/** A letra do teclado da tela nesse ponto (coordenadas da arena). */
export const keyAt = (s: Scene, x: number, y: number): string | null =>
  s.keys.find((k) => inside(k, x, y))?.letter ?? null;

export const onPause = (s: Scene, x: number, y: number) => inside(s.pause, x, y);

/** Caixa de cada letra da palavra, centradas na fileira. */
export function wordCells(s: Scene, count: number): Box[] {
  const cell = Math.min(RULES.cellMax, (s.wordRow.width - (count - 1) * RULES.cellGap) / Math.max(1, count));
  const total = count * cell + (count - 1) * RULES.cellGap;
  const x0 = s.wordRow.x + (s.wordRow.width - total) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: x0 + i * (cell + RULES.cellGap),
    y: s.wordRow.y,
    width: cell,
    height: s.wordRow.height,
  }));
}
