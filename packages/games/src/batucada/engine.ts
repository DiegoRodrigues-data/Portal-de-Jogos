// Motor da Batucada: notas descem em 2 a 4 pistas até a linha dos tambores e a
// criança toca o tambor certo quando a nota chega. TypeScript puro: o relógio da
// música anda por `dt` (o mesmo que move as notas na tela e agenda o som), e o estado
// é mutado no lugar a cada passo.
//
// Regras: a partida é uma roda de quatro músicas, cada uma um nível — mais pistas e
// andamento mais rápido. Cada nota é julgada pela distância (em segundos) entre o toque
// e o tempo dela: até `windows.perfect` é "perfeito", até `windows.good` é "bom", e a
// nota que passa da linha sem toque é "errou". Tocar um tambor sem nota perto não tira
// pontos, mas quebra a sequência. A cada 10 seguidas o multiplicador sobe (até 4×).
// As músicas são padrões rítmicos brasileiros (ciranda, marchinha, baião, samba de
// roda) com melodias originais, tocadas pelo sintetizador (`musicFor` dá a lista de
// sons; o index.tsx agenda).
//
// Tela: as pistas ficam no lado livre do Guará, com os tambores embaixo e as notas
// nascendo abaixo do placar (`stageLayout`). Toque/clique numa pista toca o tambor dela.
import { type AgeTuning, NO_TUNING } from '../shared/age';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Os tambores, da pista da esquerda para a da direita. */
export const DRUMS = ['surdo', 'caixa', 'agogo', 'ganza'] as const;
export type Drum = (typeof DRUMS)[number];
export type LaneCount = 2 | 3 | 4;

/**
 * Uma música: `bars` é a partitura da criança, um texto de 8 colcheias por compasso
 * ('.' pausa, '0'..'3' a pista); `melody` são notas "C5:2" (nome e duração em
 * colcheias, '-' é pausa); `bass` é a nota do baixo de cada compasso (tempos 1 e 3).
 */
export type Song = {
  id: 'ciranda' | 'marchinha' | 'baiao' | 'samba';
  bpm: number;
  lanes: LaneCount;
  bars: string[];
  melody: string;
  bass: string[];
};

export const SONGS: Song[] = [
  {
    id: 'ciranda',
    bpm: 88,
    lanes: 2,
    bars: ['0.1.0.1.', '0.1.0.1.', '0.1.0.1.', '0...1...', '0.1.0.1.', '0.1.0.1.', '0.1.0.11', '0...0...'],
    melody:
      'E4:2 G4:2 A4:2 G4:2 | E4:2 D4:2 C4:4 | D4:2 E4:2 G4:2 E4:2 | D4:6 -:2 | ' +
      'E4:2 G4:2 A4:2 C5:2 | A4:2 G4:2 E4:4 | D4:2 E4:2 D4:2 B3:2 | C4:6 -:2',
    bass: ['C3', 'C3', 'C3', 'G2', 'C3', 'C3', 'G2', 'C3'],
  },
  {
    id: 'marchinha',
    bpm: 100,
    lanes: 3,
    bars: ['0.1.0.2.', '0.1.0.22', '0.2.1.2.', '0.1.0...', '0.1.0.2.', '0.1.0.22', '2.2.1.1.', '0...0...'],
    melody:
      'G4:1 G4:1 A4:2 G4:2 E4:2 | C5:2 B4:2 A4:2 G4:2 | F4:1 F4:1 G4:2 F4:2 D4:2 | B4:2 A4:2 G4:4 | ' +
      'G4:1 G4:1 A4:2 G4:2 E4:2 | C5:2 B4:2 A4:2 C5:2 | D5:2 C5:2 B4:2 G4:2 | C5:6 -:2',
    bass: ['C3', 'C3', 'G2', 'G2', 'C3', 'F2', 'G2', 'C3'],
  },
  {
    id: 'baiao',
    bpm: 108,
    lanes: 4,
    bars: ['0..0..1.', '2.3.2.3.', '0..0..1.', '2.3.1...', '0..0..1.', '2.3.2.3.', '0..0.1.1', '2.3.0...'],
    melody:
      'G4:2 B4:2 D5:2 C5:2 | B4:2 A4:2 G4:4 | F4:2 A4:2 C5:2 B4:2 | A4:2 G4:2 F4:4 | ' +
      'G4:2 B4:2 D5:2 F5:2 | E5:2 D5:2 C5:4 | B4:2 A4:2 F4:2 A4:2 | G4:6 -:2',
    bass: ['G2', 'G2', 'F2', 'F2', 'G2', 'C3', 'F2', 'G2'],
  },
  {
    id: 'samba',
    bpm: 116,
    lanes: 4,
    bars: ['0.21.0.3', '0.2.1.3.', '0.21.0.3', '1.1.2.0.', '0.21.0.3', '0.2.1.3.', '3.2.1.0.', '0.1.0...'],
    melody:
      'C5:1 A4:1 G4:2 A4:1 C5:1 D5:2 | E5:2 D5:2 C5:4 | A4:1 G4:1 E4:2 G4:1 A4:1 C5:2 | D5:2 C5:2 A4:4 | ' +
      'C5:1 A4:1 G4:2 A4:1 C5:1 D5:2 | E5:2 G5:2 E5:4 | D5:2 C5:1 A4:1 G4:2 A4:2 | C5:6 -:2',
    bass: ['C3', 'C3', 'A2', 'A2', 'F2', 'G2', 'G2', 'C3'],
  },
];

export type Judgement = 'perfect' | 'good' | 'miss';

export type Note = { t: number; lane: number; judged: Judgement | null };

/** Um som da música (o index.tsx agenda): melodia, baixo, chimbal ou a contagem. */
export type Sound = { t: number; kind: 'melody' | 'bass' | 'hat' | 'count'; key: number; dur: number };

export type Box = { x: number; y: number; width: number; height: number };

/** As pistas na arena (px): x da primeira, largura de cada uma, linha dos tambores e onde as notas nascem. */
export type Stage = { x: number; laneWidth: number; lanes: number; hitY: number; top: number; drumR: number };

export type Popup = { lane: number; kind: Judgement; ttl: number };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'song'; index: number; song: Song['id'] }
  | { kind: 'judge'; lane: number; judgement: Judgement; points: number }
  | { kind: 'drum'; lane: number }
  | { kind: 'extra'; lane: number }
  | { kind: 'combo'; streak: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  /** song: música tocando; break: entre duas músicas (o nome da próxima na tela). */
  stage: 'song' | 'break';
  breakLeft: number;
  /** Música atual (0..) e nível (1..). */
  songIndex: number;
  level: number;
  bpm: number;
  /** Relógio da música (s): 0 no primeiro tempo; começa negativo na contagem. */
  t: number;
  notes: Note[];
  /** Primeira nota que pode não estar julgada (as anteriores já estão). */
  next: number;
  score: number;
  streak: number;
  bestStreak: number;
  perfect: number;
  good: number;
  miss: number;
  extra: number;
  time: number;
  /** Tempo desde a última batida em cada pista (para o tambor tremer). */
  flash: number[];
  popups: Popup[];
  /** Pistas na tela para cada quantidade de pistas (o layout muda com a música). */
  arena: { width: number; height: number; her: Box; hud: Box };
  /**
   * Ajuste pela idade: andamento × pace (mais devagar), as notas aparecem mais cedo
   * (× time) e as janelas de acerto são mais largas (× size).
   */
  tuning: AgeTuning;
  events: EngineEvent[];
};

export const RULES = {
  /** Segundos que a nota leva do topo até o tambor. */
  lead: 1.8,
  /** Janelas de acerto (s, para cada lado). */
  windows: { perfect: 0.07, good: 0.15 },
  points: { perfect: 100, good: 50 },
  /** A cada `comboEvery` seguidas o multiplicador sobe um, até `maxMultiplier`. */
  comboEvery: 10,
  maxMultiplier: 4,
  /** Tempos de contagem antes da música. */
  countIn: 4,
  /** Depois da última nota, a música termina em (s). */
  tail: 1.2,
  /** Intervalo entre duas músicas (s). */
  breakTime: 2.6,
  /** Pistas: largura máxima e mínima (px), raio máximo do tambor e margens. */
  lane: { max: 150, min: 60 },
  drumMax: 46,
  margin: 12,
  bottom: 22,
  popupLife: 0.6,
} as const;

// --- notas musicais

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C4" → 60 (MIDI). Aceita sustenido/bemol: "F#4", "Bb3". */
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) {
    throw new Error(`nota inválida: ${name}`);
  }
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

/** Melodia em colcheias: [início, duração, nota MIDI ou null na pausa]. */
export function parseMelody(text: string): [number, number, number | null][] {
  const out: [number, number, number | null][] = [];
  let at = 0;
  for (const token of text.split(/\s+/)) {
    if (!token || token === '|') {
      continue;
    }
    const [name, dur] = token.split(':');
    const d = Number(dur);
    out.push([at, d, name === '-' ? null : midi(name)]);
    at += d;
  }
  return out;
}

/** Duração de uma colcheia (s) no andamento `bpm`. */
export const eighth = (bpm: number) => 30 / bpm;

export function bpmFor(song: Song, tuning: AgeTuning = NO_TUNING): number {
  return song.bpm * tuning.pace;
}

/** As notas da criança numa música, em segundos. */
export function chartFor(song: Song, bpm: number): Note[] {
  const e = eighth(bpm);
  const notes: Note[] = [];
  song.bars.forEach((bar, b) => {
    for (let i = 0; i < bar.length; i++) {
      if (bar[i] !== '.') {
        notes.push({ t: (b * 8 + i) * e, lane: Number(bar[i]), judged: null });
      }
    }
  });
  return notes;
}

/** Os sons da música: contagem, melodia, baixo nos tempos 1 e 3 e chimbal nos contratempos. */
export function musicFor(song: Song, bpm: number): Sound[] {
  const e = eighth(bpm);
  const out: Sound[] = [];
  for (let k = 0; k < RULES.countIn; k++) {
    out.push({ t: (k - RULES.countIn) * 2 * e, kind: 'count', key: k === 0 ? 1 : 0, dur: 0.05 });
  }
  for (const [at, d, key] of parseMelody(song.melody)) {
    if (key !== null) {
      out.push({ t: at * e, kind: 'melody', key, dur: d * e * 0.9 });
    }
  }
  song.bass.forEach((name, b) => {
    for (const beat of [0, 4]) {
      out.push({ t: (b * 8 + beat) * e, kind: 'bass', key: midi(name), dur: 3 * e });
    }
    for (const off of [1, 3, 5, 7]) {
      out.push({ t: (b * 8 + off) * e, kind: 'hat', key: 0, dur: 0.04 });
    }
  });
  return out.sort((a, b) => a.t - b.t);
}

/** Janelas de acerto para a idade. */
export function windowsFor(tuning: AgeTuning = NO_TUNING) {
  return { perfect: RULES.windows.perfect * tuning.size, good: RULES.windows.good * tuning.size };
}

/** Quanto tempo a nota leva do topo ao tambor, para a idade. */
export function leadFor(tuning: AgeTuning = NO_TUNING): number {
  return RULES.lead * tuning.time;
}

/**
 * As pistas na arena `width`×`height`: no lado livre do Guará (`her`), com os tambores
 * no pé da tela e as notas nascendo abaixo do placar (`hud`).
 */
export function stageLayout(width: number, height: number, her: Box, hud: Box, lanes: number): Stage {
  const m = RULES.margin;
  const herRight = her.x + her.width / 2 > width / 2;
  const left = herRight ? m : her.x + her.width + m;
  const right = herRight ? her.x - m : width - m;
  const span = Math.max(0, right - left);
  const laneWidth = Math.min(RULES.lane.max, span / lanes);
  const drumR = Math.min(RULES.drumMax, laneWidth * 0.42);
  return {
    x: left + (span - laneWidth * lanes) / 2,
    laneWidth,
    lanes,
    hitY: height - RULES.bottom - drumR,
    top: hud.y + hud.height + m,
    drumR,
  };
}

/** Pista (0..) sob o ponto x da arena, ou null fora das pistas. */
export function laneAt(s: Stage, x: number): number | null {
  const i = Math.floor((x - s.x) / s.laneWidth);
  return i >= 0 && i < s.lanes ? i : null;
}

/** y da arena de uma nota de tempo `t` (pode estar acima do topo: ainda não apareceu). */
export function noteY(g: Game, s: Stage, t: number): number {
  return s.hitY - ((t - g.t) / leadFor(g.tuning)) * (s.hitY - s.top);
}

export function song(g: Game): Song {
  return SONGS[g.songIndex];
}

export function stageFor(g: Game): Stage {
  const a = g.arena;
  return stageLayout(a.width, a.height, a.her, a.hud, song(g).lanes);
}

/** Multiplicador da sequência atual. */
export function multiplier(streak: number): number {
  return Math.min(RULES.maxMultiplier, 1 + Math.floor(streak / RULES.comboEvery));
}

/** Notas tocadas (perfeito ou bom) sobre todas as julgadas, em %. */
export function accuracy(g: Game): number {
  const total = g.perfect + g.good + g.miss;
  return total > 0 ? Math.round((100 * (g.perfect + g.good)) / total) : 0;
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  return {
    phase: 'start',
    stage: 'song',
    breakLeft: 0,
    songIndex: 0,
    level: 1,
    bpm: bpmFor(SONGS[0], tuning),
    t: -RULES.countIn * 2 * eighth(bpmFor(SONGS[0], tuning)),
    notes: [],
    next: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    perfect: 0,
    good: 0,
    miss: 0,
    extra: 0,
    time: 0,
    flash: [9, 9, 9, 9],
    popups: [],
    arena: { width, height, her, hud },
    tuning,
    events: [],
  };
}

export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  g.arena = { width, height, her, hud };
}

function loadSong(g: Game, index: number) {
  g.songIndex = index;
  g.level = index + 1;
  g.bpm = bpmFor(SONGS[index], g.tuning);
  g.notes = chartFor(SONGS[index], g.bpm);
  g.next = 0;
  g.t = -RULES.countIn * 2 * eighth(g.bpm);
  g.stage = 'song';
  g.events.push({ kind: 'song', index, song: SONGS[index].id });
}

export function startMatch(g: Game) {
  g.phase = 'playing';
  g.score = 0;
  g.streak = 0;
  g.bestStreak = 0;
  g.perfect = 0;
  g.good = 0;
  g.miss = 0;
  g.extra = 0;
  g.time = 0;
  g.flash = [9, 9, 9, 9];
  g.popups = [];
  g.events = [{ kind: 'start' }];
  loadSong(g, 0);
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

function judge(g: Game, n: Note, j: Judgement) {
  n.judged = j;
  let points = 0;
  if (j === 'miss') {
    g.miss += 1;
    g.streak = 0;
  } else {
    points = RULES.points[j] * multiplier(g.streak);
    g.score += points;
    g[j] += 1;
    g.streak += 1;
    g.bestStreak = Math.max(g.bestStreak, g.streak);
    if (g.streak % RULES.comboEvery === 0) {
      g.events.push({ kind: 'combo', streak: g.streak });
    }
  }
  g.popups.push({ lane: n.lane, kind: j, ttl: RULES.popupLife });
  g.events.push({ kind: 'judge', lane: n.lane, judgement: j, points });
}

/** Toque no tambor `lane`: julga a nota mais perto dele, se estiver na janela. */
export function hitLane(g: Game, lane: number): Judgement | null {
  if (g.phase !== 'playing' || g.stage !== 'song' || lane < 0 || lane >= song(g).lanes) {
    return null;
  }
  g.flash[lane] = 0;
  g.events.push({ kind: 'drum', lane });
  const w = windowsFor(g.tuning);
  let best: Note | null = null;
  for (let i = g.next; i < g.notes.length; i++) {
    const n = g.notes[i];
    if (n.t - g.t > w.good) {
      break;
    }
    if (n.judged || n.lane !== lane) {
      continue;
    }
    if (Math.abs(n.t - g.t) <= w.good && (!best || Math.abs(n.t - g.t) < Math.abs(best.t - g.t))) {
      best = n;
    }
  }
  if (!best) {
    g.extra += 1;
    g.streak = 0;
    g.events.push({ kind: 'extra', lane });
    return null;
  }
  const j: Judgement = Math.abs(best.t - g.t) <= w.perfect ? 'perfect' : 'good';
  judge(g, best, j);
  return j;
}

/** Avança `dt` segundos. */
export function step(g: Game, dt: number) {
  dt = Math.min(dt, 0.05);
  for (let i = 0; i < g.flash.length; i++) {
    g.flash[i] += dt;
  }
  for (let i = g.popups.length - 1; i >= 0; i--) {
    g.popups[i].ttl -= dt;
    if (g.popups[i].ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  if (g.stage === 'break') {
    g.breakLeft -= dt;
    if (g.breakLeft <= 0) {
      loadSong(g, g.songIndex + 1);
      g.events.push({ kind: 'levelUp', level: g.level });
    }
    return;
  }
  g.t += dt;
  // notas que passaram da janela sem toque
  const late = windowsFor(g.tuning).good;
  while (g.next < g.notes.length && g.notes[g.next].t < g.t - late) {
    const n = g.notes[g.next];
    if (!n.judged) {
      judge(g, n, 'miss');
    }
    g.next += 1;
  }
  const last = g.notes.length > 0 ? g.notes[g.notes.length - 1].t : 0;
  if (g.next >= g.notes.length && g.t > last + RULES.tail) {
    if (g.songIndex + 1 < SONGS.length) {
      g.stage = 'break';
      g.breakLeft = RULES.breakTime;
    } else {
      g.phase = 'over';
      g.events.push({ kind: 'over' });
    }
  }
}
