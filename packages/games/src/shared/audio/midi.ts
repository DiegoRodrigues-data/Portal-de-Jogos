// Leitor de arquivos MIDI (SMF formatos 0 e 1): transforma o arquivo numa lista de
// notas em segundos, que o sintetizador (player.ts) agenda. Puro, sem DOM: testado em
// midi.test.ts com as trilhas embutidas.

export type Note = {
  /** Início e duração em segundos. */
  t: number;
  dur: number;
  ch: number;
  key: number;
  /** 0..1 */
  vel: number;
  /** Programa (timbre General MIDI) do canal quando a nota começou. */
  program: number;
};

export type Song = {
  /** Ordenadas por início. */
  notes: Note[];
  /** Duração total (até o fim da faixa mais longa): o ponto em que o loop recomeça. */
  length: number;
};

type Raw = {
  tick: number;
  order: number;
  kind: 'on' | 'off' | 'program' | 'tempo';
  ch: number;
  a: number;
  b: number;
};

export function decodeBase64(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function parseMidi(data: Uint8Array): Song {
  let pos = 0;
  const u8 = () => data[pos++];
  const u16 = () => (u8() << 8) | u8();
  const u32 = () => ((u8() << 24) | (u8() << 16) | (u8() << 8) | u8()) >>> 0;
  const vlq = () => {
    let n = 0;
    let b: number;
    do {
      b = u8();
      n = (n << 7) | (b & 0x7f);
    } while (b & 0x80);
    return n;
  };
  const tag = () => String.fromCharCode(u8(), u8(), u8(), u8());

  if (tag() !== 'MThd') {
    throw new Error('não é um arquivo MIDI');
  }
  const headerLen = u32();
  const headerEnd = pos + headerLen;
  u16(); // formato
  const tracks = u16();
  const division = u16();
  if (division & 0x8000) {
    throw new Error('MIDI com divisão SMPTE não é suportado');
  }
  pos = headerEnd;

  const raw: Raw[] = [];
  let endTick = 0;
  for (let n = 0; n < tracks && pos < data.length; n++) {
    const type = tag();
    const len = u32();
    const end = pos + len;
    if (type !== 'MTrk') {
      pos = end;
      continue;
    }
    let tick = 0;
    let status = 0;
    while (pos < end) {
      tick += vlq();
      let byte = u8();
      if (byte === 0xff) {
        const metaType = u8();
        const metaLen = vlq();
        if (metaType === 0x51 && metaLen === 3) {
          const us = (data[pos] << 16) | (data[pos + 1] << 8) | data[pos + 2];
          raw.push({ tick, order: 0, kind: 'tempo', ch: 0, a: us, b: 0 });
        }
        pos += metaLen;
        if (metaType === 0x2f) {
          break;
        }
        continue;
      }
      if (byte === 0xf0 || byte === 0xf7) {
        pos += vlq();
        continue;
      }
      if (byte & 0x80) {
        status = byte;
        byte = u8();
      } // senão: running status, `byte` já é o primeiro dado
      const ch = status & 0x0f;
      switch (status & 0xf0) {
        case 0x80:
          raw.push({ tick, order: 1, kind: 'off', ch, a: byte, b: u8() });
          break;
        case 0x90: {
          const vel = u8();
          raw.push({ tick, order: vel ? 3 : 1, kind: vel ? 'on' : 'off', ch, a: byte, b: vel });
          break;
        }
        case 0xc0:
          raw.push({ tick, order: 2, kind: 'program', ch, a: byte, b: 0 });
          break;
        case 0xd0:
          break; // pressão do canal: 1 byte de dado, já lido
        default:
          u8(); // nota/controle/pitch bend: 2 bytes de dado, ignorados
      }
    }
    endTick = Math.max(endTick, tick);
    pos = end;
  }

  // tique → segundos pelo mapa de andamento (120 bpm até o primeiro evento de tempo)
  raw.sort((x, y) => x.tick - y.tick || x.order - y.order);
  let usPerBeat = 500000;
  let lastTick = 0;
  let lastSec = 0;
  const seconds = (tick: number) => lastSec + ((tick - lastTick) * usPerBeat) / 1e6 / division;
  const program = new Array<number>(16).fill(0);
  const open = new Map<number, Note[]>();
  const notes: Note[] = [];
  for (const e of raw) {
    const t = seconds(e.tick);
    if (e.kind === 'tempo') {
      lastSec = t;
      lastTick = e.tick;
      usPerBeat = e.a;
    } else if (e.kind === 'program') {
      program[e.ch] = e.a;
    } else if (e.kind === 'on') {
      const note: Note = { t, dur: 0, ch: e.ch, key: e.a, vel: e.b / 127, program: program[e.ch] };
      const id = e.ch * 128 + e.a;
      open.set(id, [...(open.get(id) ?? []), note]);
      notes.push(note);
    } else {
      const started = open.get(e.ch * 128 + e.a);
      const note = started?.shift();
      if (note) {
        note.dur = t - note.t;
      }
    }
  }
  const length = seconds(endTick);
  for (const list of open.values()) {
    for (const note of list) {
      note.dur = length - note.t; // nota sem fim: vai até o fim da música
    }
  }
  notes.sort((x, y) => x.t - y.t);
  return { notes, length };
}
