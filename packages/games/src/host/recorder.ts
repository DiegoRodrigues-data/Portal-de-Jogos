// Gravador de telemetria de uma tela de jogo: acompanha a fase (`onPhase`) e os
// acontecimentos (`onEvent`) e fecha um resumo por partida — tempo jogado sem pausas,
// pontos, nível, resultado, contagem de acertos e erros e as métricas do jogo. Puro
// (relógio injetado), testado em recorder.test.ts.
import { parseResult, type SessionInput } from '@portal/shared';

import type { Lang } from '../core/i18n';
import type { GameEvent, GamePhase } from '../core/signals';
import type { GameEventInfo } from '../types';

export type Device = 'touch' | 'mouse' | 'keyboard';

type Open = {
  id: string;
  startedAt: number;
  activeMs: number;
  /** Desde quando está correndo (relógio monotônico), null em pausa. */
  runningSince: number | null;
  score: number;
  levelUps: number;
  level: number | null;
  events: SessionInput['events'];
  metrics: Record<string, number>;
  mode: string | null;
  ended: 'win' | 'over' | null;
  result: string | undefined;
  items: SessionInput['items'];
};

/** Fases em que o relógio não corre. 'won' (Labirinto, Lançamento) é um fim de partida vencida. */
const IDLE: GamePhase[] = ['start', 'paused', 'over', 'won', 'gameover', 'lost'];
const ENDED: GamePhase[] = ['over', 'won', 'gameover', 'lost'];

export type RecorderOptions = {
  gameId: string;
  onSession: (s: SessionInput) => void;
  /** Relógio monotônico (ms) e de parede (ms desde 1970). */
  now?: () => number;
  wall?: () => number;
  uuid?: () => string;
  lang?: () => Lang;
};

export class SessionRecorder {
  private open: Open | null = null;
  private phase: GamePhase = 'start';
  private inputs: Record<Device, number> = { touch: 0, mouse: 0, keyboard: 0 };
  private readonly now: () => number;
  private readonly wall: () => number;
  private readonly uuid: () => string;

  constructor(private readonly opts: RecorderOptions) {
    this.now = opts.now ?? (() => performance.now());
    this.wall = opts.wall ?? (() => Date.now());
    this.uuid = opts.uuid ?? (() => crypto.randomUUID());
  }

  /** Uma entrada do jogador (para saber se jogou no toque, mouse ou teclado). */
  input(device: Device) {
    this.inputs[device]++;
  }

  setPhase(phase: GamePhase) {
    if (phase === this.phase) {
      return;
    }
    const prev = this.phase;
    this.phase = phase;
    const active = !IDLE.includes(phase);
    const o = this.open;
    if (active) {
      if (!o || o.ended) {
        if (o) {
          this.close(o.ended ?? 'over');
        }
        this.begin();
      } else if (o.runningSince === null) {
        o.runningSince = this.now();
      }
      return;
    }
    if (o) {
      this.pauseClock(o);
      if (ENDED.includes(phase)) {
        this.close(o.ended ?? (phase === 'won' ? 'win' : 'over'));
      } else if (phase === 'start' && prev !== 'start') {
        // voltou para a tela inicial sem terminar
        this.close(o.ended ?? 'quit');
      }
    }
  }

  event(event: GameEvent, info: GameEventInfo) {
    if (event === 'start') {
      if (this.open && !this.open.ended && this.open.activeMs + this.running(this.open) > 0) {
        this.close('quit');
      }
      if (!this.open) {
        this.begin();
      }
      return;
    }
    const o = this.open ?? (!IDLE.includes(this.phase) || this.phase === 'paused' ? this.begin() : null);
    if (!o) {
      return;
    }
    o.score = info.score;
    o.mode = info.mode || o.mode;
    if (info.result !== undefined) {
      o.result = info.result;
    }
    if (info.items) {
      o.items = info.items.slice(0, 200);
    }
    if (info.metrics) {
      Object.assign(o.metrics, info.metrics);
      if (typeof info.metrics.level === 'number') {
        o.level = info.metrics.level;
      }
    }
    switch (event) {
      case 'hit':
      case 'combo':
      case 'missed':
      case 'lifeLost':
      case 'struck':
      case 'levelUp':
        o.events[event]++;
        break;
      case 'record':
        o.events.record++;
        o.ended = parseResult(info.result)?.kind === 'time' ? 'win' : 'over';
        break;
      case 'win':
        o.ended = 'win';
        break;
      case 'over':
        o.ended = 'over';
        break;
      case 'quit':
        this.close('quit');
        break;
    }
  }

  /** O jogo fechou: a partida em andamento (se houver) vira abandono. */
  exit() {
    if (this.open) {
      this.pauseClock(this.open);
      this.close(this.open.ended ?? 'quit');
    }
  }

  private running(o: Open) {
    return o.runningSince === null ? 0 : this.now() - o.runningSince;
  }

  private pauseClock(o: Open) {
    o.activeMs += this.running(o);
    o.runningSince = null;
  }

  private begin(): Open {
    this.open = {
      id: this.uuid(),
      startedAt: this.wall(),
      activeMs: 0,
      runningSince: IDLE.includes(this.phase) ? null : this.now(),
      score: 0,
      levelUps: 0,
      level: null,
      events: { hit: 0, combo: 0, missed: 0, lifeLost: 0, struck: 0, levelUp: 0, record: 0 },
      metrics: {},
      mode: null,
      ended: null,
      result: undefined,
      items: [],
    };
    this.inputs = { touch: 0, mouse: 0, keyboard: 0 };
    return this.open;
  }

  private close(result: 'win' | 'over' | 'quit') {
    const o = this.open;
    this.open = null;
    if (!o) {
      return;
    }
    this.pauseClock(o);
    const parsed = parseResult(o.result);
    const device = (Object.entries(this.inputs) as [Device, number][]).sort((a, b) => b[1] - a[1])[0];
    const session: SessionInput = {
      id: o.id,
      gameId: this.opts.gameId,
      startedAt: new Date(o.startedAt).toISOString(),
      durationMs: Math.round(o.activeMs),
      result,
      score: Math.round(o.score),
      level: Math.max(1, Math.min(999, o.level ?? 1 + o.events.levelUp)),
      value: parsed ? parsed.value : Math.max(0, o.score),
      events: o.events,
      metrics: o.metrics,
      mode: o.mode,
      device: device && device[1] > 0 ? device[0] : 'mouse',
      lang: this.opts.lang?.() ?? 'pt-BR',
      items: o.items,
    };
    // partida que nem começou de verdade (abriu e saiu) não vira registro
    if (session.durationMs < 1000 && result === 'quit') {
      return;
    }
    this.opts.onSession(session);
  }
}
