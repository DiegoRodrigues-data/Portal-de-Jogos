import type { SessionInput } from '@portal/shared';
import { describe, expect, it } from 'vitest';

import { SessionRecorder } from './recorder';

function setup() {
  let t = 0;
  const out: SessionInput[] = [];
  let n = 0;
  const r = new SessionRecorder({
    gameId: 'memoria',
    onSession: (s) => out.push(s),
    now: () => t,
    wall: () => Date.UTC(2026, 10, 23) + t,
    uuid: () => `00000000-0000-4000-8000-00000000000${n++}`,
  });
  return { r, out, tick: (ms: number) => (t += ms) };
}
const info = { mode: 'm', score: 0 };

describe('gravador de telemetria', () => {
  it('mede só o tempo jogando (sem pausa) e fecha na vitória', () => {
    const { r, out, tick } = setup();
    r.setPhase('playing');
    tick(10_000);
    r.event('hit', { ...info, score: 100 });
    r.setPhase('paused');
    tick(60_000);
    r.setPhase('playing');
    tick(5_000);
    r.event('missed', info);
    r.event('win', { ...info, score: 300, result: '00:15.00', metrics: { level: 4 } });
    r.setPhase('over');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ result: 'win', durationMs: 15_000, score: 300, value: 15, level: 4 });
    expect(out[0]!.events).toMatchObject({ hit: 1, missed: 1 });
  });

  it('a fase "won" fecha como vitória; jogar de novo abre outra partida', () => {
    const { r, out, tick } = setup();
    r.setPhase('playing');
    tick(30_000);
    r.setPhase('won');
    r.setPhase('playing');
    tick(20_000);
    r.event('over', { ...info, score: 50 });
    r.setPhase('over');
    expect(out.map((s) => s.result)).toEqual(['win', 'over']);
    expect(out[1]!.durationMs).toBe(20_000);
    expect(out[0]!.id).not.toBe(out[1]!.id);
  });

  it('sair no meio vira abandono; abrir e sair logo não registra nada', () => {
    const { r, out, tick } = setup();
    r.exit();
    expect(out).toHaveLength(0);
    r.setPhase('playing');
    tick(25_000);
    r.event('hit', { ...info, score: 40 });
    r.exit();
    expect(out[0]).toMatchObject({ result: 'quit', durationMs: 25_000, score: 40, value: 40 });
  });

  it('o dispositivo é o mais usado na partida', () => {
    const { r, out, tick } = setup();
    r.setPhase('playing');
    r.input('touch');
    r.input('touch');
    r.input('keyboard');
    tick(5000);
    r.setPhase('over');
    expect(out[0]!.device).toBe('touch');
  });
});
