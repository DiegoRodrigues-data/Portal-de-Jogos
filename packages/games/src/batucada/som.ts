// Som da Batucada: os tambores da criança (surdo, caixa, agogô, ganzá) e a música (melodia
// de pulso, baixo triangular, chimbal e a contagem), sintetizados em WebAudio no mesmo
// estilo de 8 bits de shared/audio/player.ts. O player comum só toca as trilhas MIDI
// embutidas; aqui as notas são agendadas uma a uma, no relógio do jogo, para o som ficar
// junto das notas na tela. Respeita o mudo comum (tecla M, botão do portal).
import { isMuted, subscribeMuted } from '../shared/audio/player';
import type { Drum, Sound } from './engine';

const LEVEL = 0.8;

const hz = (key: number) => 440 * Math.pow(2, (key - 69) / 12);

export class Batuque {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wave: PeriodicWave | null = null;
  private unsubscribe: (() => void) | null = null;
  private tone: AudioNode | null = null;

  /** Cria o áudio (chamar num gesto da criança: o navegador só deixa tocar depois de um). */
  ensure(): boolean {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return true;
    }
    try {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) {
        return false;
      }
      const ctx = new AC();
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 7000;
      tone.connect(ctx.destination);
      this.ctx = ctx;
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      // pulso de 25%: o timbre "NES" da melodia
      const n = 32;
      const real = new Float32Array(n);
      const imag = new Float32Array(n);
      for (let k = 1; k < n; k++) {
        real[k] = (2 * Math.sin(Math.PI * k * 0.25)) / (Math.PI * k);
      }
      this.wave = ctx.createPeriodicWave(real, imag);
      this.fresh(tone);
      this.unsubscribe = subscribeMuted(() => {
        if (isMuted()) {
          this.silence();
        }
      });
      return true;
    } catch {
      return false;
    }
  }

  // Uma saída nova: calar é soltar a antiga (com tudo o que estava agendado nela).
  private fresh(tone?: AudioNode) {
    if (tone) {
      this.tone = tone;
    }
    if (!this.ctx || !this.tone) {
      return;
    }
    const out = this.ctx.createGain();
    out.gain.value = LEVEL;
    out.connect(this.tone);
    this.out = out;
  }

  /** Relógio do áudio (s). */
  now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** Cala o que estava agendado (pausa, mudo, fim). */
  silence() {
    if (this.out && this.ctx) {
      const old = this.out;
      old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
      setTimeout(() => old.disconnect(), 200);
    }
    this.fresh();
  }

  close() {
    this.unsubscribe?.();
    void this.ctx?.close();
    this.ctx = null;
    this.out = null;
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.ctx || !this.out || isMuted()) {
      return null;
    }
    return { ctx: this.ctx, out: this.out };
  }

  private sweep(
    at: number,
    dur: number,
    level: number,
    type: OscillatorType | 'pulse',
    from: number,
    to: number,
  ) {
    const a = this.ready();
    if (!a) {
      return;
    }
    const osc = a.ctx.createOscillator();
    if (type === 'pulse' && this.wave) {
      osc.setPeriodicWave(this.wave);
    } else {
      osc.type = type === 'pulse' ? 'square' : type;
    }
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) {
      osc.frequency.exponentialRampToValueAtTime(to, at + dur);
    }
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g).connect(a.out);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  private hiss(at: number, dur: number, level: number, type: BiquadFilterType, freq: number) {
    const a = this.ready();
    if (!a || !this.noise) {
      return;
    }
    const src = a.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = a.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(a.out);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.02);
  }

  /** Um tambor agora (o toque da criança). */
  drum(d: Drum, at = this.now()) {
    switch (d) {
      case 'surdo':
        this.sweep(at, 0.4, 0.7, 'sine', 110, 48);
        this.hiss(at, 0.05, 0.15, 'lowpass', 900);
        break;
      case 'caixa':
        this.hiss(at, 0.16, 0.35, 'highpass', 1500);
        this.sweep(at, 0.08, 0.2, 'triangle', 240, 170);
        break;
      case 'agogo':
        this.sweep(at, 0.22, 0.16, 'square', 1046, 1040);
        this.sweep(at, 0.22, 0.1, 'sine', 1568, 1560);
        break;
      case 'ganza':
        this.hiss(at, 0.09, 0.3, 'highpass', 6000);
        this.hiss(at + 0.05, 0.06, 0.15, 'highpass', 7000);
        break;
    }
  }

  /** Um som da música, `delay` segundos depois de agora. */
  play(s: Sound, delay: number) {
    const at = this.now() + Math.max(0, delay);
    switch (s.kind) {
      case 'melody': {
        const a = this.ready();
        if (!a) {
          return;
        }
        const osc = a.ctx.createOscillator();
        if (this.wave) {
          osc.setPeriodicWave(this.wave);
        }
        osc.frequency.value = hz(s.key);
        const g = a.ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.08, at + 0.005);
        g.gain.setTargetAtTime(0.05, at + 0.01, 0.08);
        g.gain.setTargetAtTime(0, at + s.dur, 0.02);
        osc.connect(g).connect(a.out);
        osc.start(at);
        osc.stop(at + s.dur + 0.15);
        break;
      }
      case 'bass':
        this.sweep(at, s.dur, 0.18, 'triangle', hz(s.key), hz(s.key));
        break;
      case 'hat':
        this.hiss(at, 0.04, 0.05, 'highpass', 8000);
        break;
      case 'count':
        this.sweep(at, 0.06, s.key ? 0.2 : 0.12, 'square', s.key ? 1760 : 1320, s.key ? 1760 : 1320);
        break;
    }
  }
}
