import assert from 'node:assert/strict';
import { test } from 'vitest';

import { decodeBase64, parseMidi } from './midi';
import { SONGS, SongId } from './songs';

const LOOPS: SongId[] = ['orbita', 'corrida', 'gravidade', 'enigma'];
const BPM: Partial<Record<SongId, number>> = { orbita: 126, corrida: 156, gravidade: 96, enigma: 112 };

test('todas as trilhas embutidas são MIDI legíveis, com notas dentro da música', () => {
  for (const [id, b64] of Object.entries(SONGS)) {
    const song = parseMidi(decodeBase64(b64));
    assert.ok(song.notes.length > 0, `${id} sem notas`);
    assert.ok(song.length > 0, `${id} sem duração`);
    for (const n of song.notes) {
      assert.ok(n.t >= 0 && n.dur > 0 && n.t + n.dur <= song.length + 1e-9, `${id}: nota fora da música`);
      assert.ok(n.vel > 0 && n.vel <= 1);
    }
    for (let i = 1; i < song.notes.length; i++) {
      assert.ok(song.notes[i].t >= song.notes[i - 1].t, `${id}: notas fora de ordem`);
    }
  }
});

test('as músicas em loop têm 8 compassos exatos no andamento certo (o loop não tropeça)', () => {
  for (const id of LOOPS) {
    const song = parseMidi(decodeBase64(SONGS[id]));
    const bars = (song.length * BPM[id]!) / 60 / 4;
    assert.ok(Math.abs(bars - 8) < 1e-4, `${id}: ${bars} compassos`);
  }
});

test('timbres: melodia em pulso, baixo triangular, bateria no canal 10', () => {
  const song = parseMidi(decodeBase64(SONGS.orbita));
  assert.ok(song.notes.some((n) => n.ch === 0 && n.program === 81));
  assert.ok(song.notes.some((n) => n.ch === 2 && n.program === 38));
  assert.ok(song.notes.some((n) => n.ch === 9 && n.key === 36));
});

test('running status, nota-ligada com velocidade 0 e troca de andamento', () => {
  // formato 0, 96 tiques por semínima; 120 bpm, uma semínima, depois 60 bpm
  const track = [
    0x00,
    0xc0,
    5, // programa 5 no canal 1
    0x00,
    0x90,
    60,
    100, // dó liga
    0x60,
    60,
    0, // (running status) dó desliga, uma semínima depois
    0x00,
    0xff,
    0x51,
    0x03,
    0x0f,
    0x42,
    0x40, // 60 bpm
    0x00,
    64,
    90, // mi liga
    0x60,
    0x80,
    64,
    0, // mi desliga
    0x00,
    0xff,
    0x2f,
    0x00,
  ];
  const data = new Uint8Array([
    ...[0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96],
    ...[0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, track.length],
    ...track,
  ]);
  const song = parseMidi(data);
  assert.equal(song.notes.length, 2);
  assert.deepEqual(
    song.notes.map((n) => [n.key, n.t, n.dur, n.program]),
    [
      [60, 0, 0.5, 5],
      [64, 0.5, 1, 5],
    ],
  );
  assert.equal(song.length, 1.5);
});
