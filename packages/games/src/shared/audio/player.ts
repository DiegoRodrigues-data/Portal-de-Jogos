// Som dos minijogos: um sintetizador de 8 bits em WebAudio que toca as trilhas MIDI
// (songs.ts) e os efeitos, todos sintetizados na hora — nenhum arquivo de áudio. Um só
// AudioContext para todos os jogos; o mudo (tecla M, botão nos painéis) vale para
// música, vinhetas e efeitos e fica guardado no localStorage.
import { decodeBase64, Note, parseMidi, Song } from './midi';
import { SONGS, SongId } from './songs';

export type { SongId } from './songs';

/** Efeitos sonoros comuns: cada jogo traduz os eventos do motor para estes. */
export type Sfx =
  | 'tiro'
  | 'estouro' // acertou algo pequeno: rocha, bloco, míssil
  | 'explosao' // a nave/foguete explodiu
  | 'coleta' // pegou algo bom: cristal, chave, checkpoint
  | 'combo'
  | 'perdeu' // deixou escapar
  | 'quique'
  | 'racha'
  | 'pulo'
  | 'passo'
  | 'trava' // porta trancada, sem combustível
  | 'largada'
  | 'raspao' // passou raspando
  | 'pouso';

const MUTE_KEY = 'minijogos:mudo';
const MASTER = 0.8;
const MUSIC = 0.7; // a música fica por baixo dos efeitos
const LOOKAHEAD = 0.3; // s agendados à frente
const TICK_MS = 100;
const DUCK = 0.3; // fração do volume da música enquanto toca uma vinheta

// ------------------------------------------------------------------ mudo

let muted = (() => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
})();
const listeners = new Set<() => void>();

export function isMuted() {
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    window.localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // segue sem guardar
  }
  if (audio) {
    audio.master.gain.setTargetAtTime(value ? 0 : MASTER, audio.ctx.currentTime, 0.02);
  }
  if (value) {
    releaseEngine();
  }
  sync();
  listeners.forEach((l) => l());
}

export function toggleMuted() {
  setMuted(!muted);
}

export function subscribeMuted(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// ------------------------------------------------------------------ contexto e timbres

type Audio = {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  fx: GainNode;
  noise: AudioBuffer;
  waves: Map<number, PeriodicWave>;
};

let audio: Audio | null = null;

function getAudio(): Audio | null {
  if (audio) {
    if (audio.ctx.state === 'suspended') {
      void audio.ctx.resume();
    }
    return audio;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) {
      return null;
    }
    const ctx = new AC();
    // um passa-baixa suave tira a aspereza das ondas quadradas
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 7000;
    tone.connect(ctx.destination);
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(tone);
    const music = ctx.createGain();
    music.gain.value = MUSIC;
    music.connect(master);
    const fx = ctx.createGain();
    fx.connect(master);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    audio = { ctx, master, music, fx, noise, waves: new Map() };
    return audio;
  } catch {
    return null; // sem áudio neste ambiente: segue mudo
  }
}

/** Onda de pulso com o ciclo de trabalho dado (0,5 = quadrada; 0,25 = o timbre "NES"). */
function pulse(a: Audio, duty: number): PeriodicWave {
  const id = Math.round(duty * 100);
  let wave = a.waves.get(id);
  if (!wave) {
    const n = 32;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      real[k] = (2 * Math.sin(Math.PI * k * duty)) / (Math.PI * k);
    }
    wave = a.ctx.createPeriodicWave(real, imag);
    a.waves.set(id, wave);
  }
  return wave;
}

type Voice = { stop: (at: number) => void };
const voices = new Set<Voice>();

function track(node: AudioScheduledSourceNode, gain: GainNode, bus: GainNode): Voice | null {
  if (bus !== audio?.music) {
    return null;
  }
  const v: Voice = {
    stop: (at) => {
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.01);
      try {
        node.stop(at + 0.06);
      } catch {
        // já parou
      }
    },
  };
  voices.add(v);
  node.onended = () => voices.delete(v);
  return v;
}

const hz = (key: number) => 440 * Math.pow(2, (key - 69) / 12);

/** Nota melódica: pulso, quadrada ou triangular conforme o programa General MIDI. */
function tone(a: Audio, bus: GainNode, n: Note, at: number) {
  const osc = a.ctx.createOscillator();
  let level = 0.09;
  if (n.program >= 32 && n.program < 40) {
    osc.type = 'triangle'; // baixos
    level = 0.22;
  } else if (n.program === 81) {
    osc.setPeriodicWave(pulse(a, 0.25));
  } else if (n.program === 82 || n.program === 87) {
    osc.setPeriodicWave(pulse(a, 0.125));
  } else {
    osc.setPeriodicWave(pulse(a, 0.5));
    level = 0.07;
  }
  osc.frequency.value = hz(n.key);
  const g = a.ctx.createGain();
  const peak = level * n.vel;
  const end = at + Math.max(0.03, n.dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.005);
  g.gain.setTargetAtTime(peak * 0.6, at + 0.01, 0.08); // decai até 60 %
  g.gain.setTargetAtTime(0, end, 0.02); // solta
  osc.connect(g).connect(bus);
  osc.start(at);
  osc.stop(end + 0.15);
  track(osc, g, bus);
}

function noiseHit(
  a: Audio,
  bus: GainNode,
  at: number,
  dur: number,
  level: number,
  type: BiquadFilterType,
  freq: number,
  freqTo?: number,
) {
  const src = a.ctx.createBufferSource();
  src.buffer = a.noise;
  const filter = a.ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, at);
  if (freqTo !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(freqTo, at + dur);
  }
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(g).connect(bus);
  src.start(at, Math.random() * 1.5);
  src.stop(at + dur + 0.02);
  track(src, g, bus);
}

function sweep(
  a: Audio,
  bus: GainNode,
  at: number,
  dur: number,
  level: number,
  wave: OscillatorType | number,
  from: number,
  to: number,
) {
  const osc = a.ctx.createOscillator();
  if (typeof wave === 'number') {
    osc.setPeriodicWave(pulse(a, wave));
  } else {
    osc.type = wave;
  }
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(bus);
  osc.start(at);
  osc.stop(at + dur + 0.02);
  track(osc, g, bus);
}

/** Bateria do canal 10 (General MIDI): bumbo, caixa, aro, chimbal, prato. */
function drum(a: Audio, bus: GainNode, n: Note, at: number) {
  const v = n.vel;
  switch (n.key) {
    case 35:
    case 36:
      sweep(a, bus, at, 0.16, 0.5 * v, 'sine', 150, 45);
      break;
    case 37:
      noiseHit(a, bus, at, 0.03, 0.18 * v, 'bandpass', 2500);
      break;
    case 38:
    case 40:
      noiseHit(a, bus, at, 0.13, 0.22 * v, 'highpass', 1200);
      sweep(a, bus, at, 0.07, 0.15 * v, 'triangle', 220, 160);
      break;
    case 46:
      noiseHit(a, bus, at, 0.2, 0.07 * v, 'highpass', 7000);
      break;
    case 49:
    case 57:
      noiseHit(a, bus, at, 0.9, 0.09 * v, 'highpass', 5000);
      break;
    default:
      noiseHit(a, bus, at, 0.04, 0.08 * v, 'highpass', 7000); // chimbal fechado e o resto
  }
}

function playNote(a: Audio, bus: GainNode, n: Note, at: number) {
  if (n.ch === 9) {
    drum(a, bus, n, at);
  } else {
    tone(a, bus, n, at);
  }
}

const parsed = new Map<SongId, Song>();

function song(id: SongId): Song {
  let s = parsed.get(id);
  if (!s) {
    s = parseMidi(decodeBase64(SONGS[id]));
    parsed.set(id, s);
  }
  return s;
}

// ------------------------------------------------------------------ música em loop

/** O que o jogo quer tocar; `sync()` liga ou desliga o agendador conforme isso e o mudo. */
let want: SongId | null = null;
let pos = 0; // segundos dentro do loop, guardados na pausa
let loop: {
  id: SongId;
  song: Song;
  start: number;
  next: number;
  timer: ReturnType<typeof setInterval>;
} | null = null;

function schedule() {
  const a = audio;
  if (!a || !loop) {
    return;
  }
  const { song: s } = loop;
  const horizon = a.ctx.currentTime + LOOKAHEAD;
  for (;;) {
    if (loop.next >= s.notes.length) {
      loop.start += s.length;
      loop.next = 0;
    }
    const n = s.notes[loop.next];
    const at = loop.start + n.t;
    if (at > horizon) {
      break;
    }
    if (at >= a.ctx.currentTime - 0.02) {
      playNote(a, a.music, n, Math.max(at, a.ctx.currentTime));
    }
    loop.next++;
  }
}

function halt() {
  if (!loop || !audio) {
    return;
  }
  clearInterval(loop.timer);
  const now = audio.ctx.currentTime;
  pos = (((now - loop.start) % loop.song.length) + loop.song.length) % loop.song.length;
  voices.forEach((v) => v.stop(now));
  voices.clear();
  loop = null;
}

function sync() {
  const run = want !== null && !muted;
  if (loop && (!run || loop.id !== want)) {
    halt();
  }
  if (!run || loop) {
    return;
  }
  const a = getAudio();
  const s = song(want!);
  if (!a || s.notes.length === 0 || s.length <= 0) {
    return;
  }
  const start = a.ctx.currentTime + 0.05 - pos;
  const next = s.notes.findIndex((n) => n.t >= pos - 1e-6);
  loop = {
    id: want!,
    song: s,
    start,
    next: next < 0 ? s.notes.length : next,
    timer: setInterval(schedule, TICK_MS),
  };
  schedule();
}

/** Toca a música em loop; `fromStart` recomeça (partida nova), senão continua de onde parou. */
export function playMusic(id: SongId, fromStart: boolean) {
  if (fromStart || id !== want) {
    halt();
    pos = 0;
  }
  want = id;
  sync();
}

/** Pausa a música guardando a posição (e cala o propulsor). */
export function pauseMusic() {
  want = null;
  sync();
  releaseEngine();
}

/** Para tudo (o jogo fechou). */
export function stopAll() {
  want = null;
  sync();
  pos = 0;
  releaseEngine();
}

// ------------------------------------------------------------------ vinhetas e efeitos

/** Toca uma vinheta MIDI uma vez, com a música abafada por baixo. */
export function jingle(id: SongId) {
  const a = muted ? null : getAudio();
  if (!a) {
    return;
  }
  const s = song(id);
  const at = a.ctx.currentTime + 0.02;
  for (const n of s.notes) {
    playNote(a, a.fx, n, at + n.t);
  }
  const g = a.music.gain;
  g.cancelScheduledValues(at);
  g.setTargetAtTime(MUSIC * DUCK, at, 0.03);
  g.setTargetAtTime(MUSIC, at + s.length, 0.15);
}

const lastSfx = new Map<Sfx, number>();

/** Um efeito sonoro curto. O mesmo efeito não se repete em menos de 40 ms. */
export function sfx(kind: Sfx) {
  const a = muted ? null : getAudio();
  if (!a) {
    return;
  }
  const t = a.ctx.currentTime + 0.005;
  if (t - (lastSfx.get(kind) ?? -1) < 0.04) {
    return;
  }
  lastSfx.set(kind, t);
  const bus = a.fx;
  switch (kind) {
    case 'tiro':
      sweep(a, bus, t, 0.09, 0.12, 0.25, 1400, 300);
      break;
    case 'estouro':
      noiseHit(a, bus, t, 0.22, 0.35, 'lowpass', 3000, 300);
      break;
    case 'explosao':
      noiseHit(a, bus, t, 0.7, 0.5, 'lowpass', 2000, 80);
      sweep(a, bus, t, 0.5, 0.25, 'triangle', 160, 40);
      break;
    case 'coleta':
      sweep(a, bus, t, 0.07, 0.12, 0.25, 1319, 1319);
      sweep(a, bus, t + 0.07, 0.14, 0.12, 0.25, 1976, 1976);
      break;
    case 'combo':
      [1047, 1319, 1568, 2093].forEach((f, i) => sweep(a, bus, t + i * 0.045, 0.08, 0.1, 0.25, f, f));
      break;
    case 'perdeu':
      sweep(a, bus, t, 0.25, 0.14, 0.5, 440, 180);
      break;
    case 'quique':
      sweep(a, bus, t, 0.06, 0.2, 'triangle', 660, 600);
      break;
    case 'racha':
      noiseHit(a, bus, t, 0.06, 0.25, 'bandpass', 1800);
      break;
    case 'pulo':
      sweep(a, bus, t, 0.14, 0.12, 0.25, 280, 760);
      break;
    case 'passo':
      sweep(a, bus, t, 0.025, 0.06, 'triangle', 900, 700);
      break;
    case 'trava':
      sweep(a, bus, t, 0.09, 0.12, 0.5, 110, 110);
      sweep(a, bus, t + 0.11, 0.12, 0.12, 0.5, 98, 98);
      break;
    case 'largada':
      sweep(a, bus, t, 0.22, 0.13, 0.5, 1568, 1568);
      break;
    case 'raspao':
      noiseHit(a, bus, t, 0.18, 0.15, 'bandpass', 600, 3000);
      break;
    case 'pouso':
      noiseHit(a, bus, t, 0.15, 0.25, 'lowpass', 600, 150);
      [523, 784].forEach((f, i) => sweep(a, bus, t + 0.1 + i * 0.09, 0.12, 0.1, 0.25, f, f));
      break;
  }
}

// ------------------------------------------------------------------ propulsor

let engine: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let engineOn = false;

/** Ronco contínuo do propulsor enquanto `on`. Barato: um ruído em loop, só o volume muda. */
export function thrust(on: boolean) {
  on = on && !muted;
  if (on === engineOn) {
    return;
  }
  engineOn = on;
  const a = on ? getAudio() : audio;
  if (!a) {
    return;
  }
  if (!engine && on) {
    const src = a.ctx.createBufferSource();
    src.buffer = a.noise;
    src.loop = true;
    const filter = a.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const gain = a.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(a.fx);
    src.start();
    engine = { src, gain };
  }
  engine?.gain.gain.setTargetAtTime(on ? 0.16 : 0, a.ctx.currentTime, on ? 0.03 : 0.06);
}

/** Solta o nó do propulsor fora da partida, para não deixar um ruído mudo rodando. */
function releaseEngine() {
  engineOn = false;
  if (engine && audio) {
    const now = audio.ctx.currentTime;
    engine.gain.gain.setTargetAtTime(0, now, 0.04);
    engine.src.stop(now + 0.3);
  }
  engine = null;
}
