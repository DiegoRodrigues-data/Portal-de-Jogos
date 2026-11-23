// Batucada: o Guará chamou a roda. As notas descem pelas pistas e a criança toca o
// tambor certo quando a nota chega na linha. As regras estão em engine.ts, o desenho em
// render.ts e o som em som.ts; aqui ficam o laço (que também agenda a música, no relógio
// do jogo), o teclado, o toque (tocar na pista) e os painéis.
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { isTouch, localPoint, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { jingle, sfx } from '../shared/audio/player';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { ageTuning } from '../shared/age';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  accuracy,
  createGame,
  DRUMS,
  EngineEvent,
  Game,
  hitLane,
  laneAt,
  musicFor,
  Phase,
  resizeGame,
  song,
  Sound,
  stageFor,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { Batuque } from './som';
import { TEXT } from './text';

const BEST_KEY = 'batucada:melhor';
const MODE = 'roda';
/** A música é agendada este tanto à frente do relógio do jogo (s). */
const LOOKAHEAD = 0.12;

// teclas de cada pista, pela quantidade de pistas (da esquerda para a direita)
const LANE_KEYS: Record<number, string[][]> = {
  2: [
    ['KeyD', 'KeyF', 'ArrowLeft'],
    ['KeyJ', 'KeyK', 'ArrowRight'],
  ],
  3: [
    ['KeyD', 'KeyF', 'ArrowLeft'],
    ['Space', 'ArrowDown', 'ArrowUp', 'KeyG', 'KeyH'],
    ['KeyJ', 'KeyK', 'ArrowRight'],
  ],
  4: [
    ['KeyD', 'ArrowLeft'],
    ['KeyF', 'ArrowDown'],
    ['KeyJ', 'ArrowUp'],
    ['KeyK', 'ArrowRight'],
  ],
};
const KEY_LABELS: Record<number, string[]> = { 2: ['F', 'J'], 3: ['F', '␣', 'J'], 4: ['D', 'F', 'J', 'K'] };

type Result = {
  score: number;
  perfect: number;
  good: number;
  miss: number;
  bestStreak: number;
  record: boolean;
};

function Batucada({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onGesture,
  onExit,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(
    layout.arena.width,
    layout.arena.height,
    layout.her,
    layout.hudBox,
    ageTuning(age),
  );
  const stars = useRef(makeStars(120));
  const best = useRef(loadBest(BEST_KEY));
  const noInput = useRef<Record<string, boolean>>({});
  const sound = useRef<Batuque | null>(null);
  sound.current ??= new Batuque();
  // a música da canção atual e o próximo som a agendar
  const music = useRef<{ song: number; sounds: Sound[]; next: number }>({ song: -1, sounds: [], next: 0 });
  const [phase, setPhase] = useState<Phase>('start');
  const [result, setResult] = useState<Result>({
    score: 0,
    perfect: 0,
    good: 0,
    miss: 0,
    bestStreak: 0,
    record: false,
  });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  // pausa: cala o que estava agendado e, na volta, retoma do ponto da música
  useEffect(() => {
    if (phase === 'playing') {
      const g = game.current!;
      const m = music.current;
      const i = m.sounds.findIndex((s) => s.t >= g.t);
      m.next = i < 0 ? m.sounds.length : i;
    } else {
      sound.current?.silence();
    }
  }, [phase]);
  useEffect(() => () => sound.current?.close(), []);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, mais devagar e com mais folga
    sound.current?.ensure();
    music.current = { song: -1, sounds: [], next: 0 };
    startMatch(g);
    setPhase(g.phase);
  }, [age]);

  /** Toque num tambor: o som sai na hora, o motor julga. */
  const strike = (lane: number) => {
    const g = game.current!;
    if (g.phase !== 'playing' || g.stage !== 'song' || lane >= song(g).lanes) {
      return;
    }
    sound.current?.drum(DRUMS[lane]);
    hitLane(g, lane);
  };

  useGameKeys(
    {},
    noInput,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (
        (code === 'KeyR' && g.phase === 'over') ||
        (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))
      ) {
        start();
      } else if (g.phase === 'playing') {
        const lane = LANE_KEYS[song(g).lanes].findIndex((keys) => keys.includes(code));
        if (lane >= 0) {
          strike(lane);
        }
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, metrics?: Record<string, number>) => {
    onEvent(event, { mode: MODE, score: game.current!.score, metrics });
  };
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'start':
        report('start');
        break;
      case 'song':
        onGesture?.('groove');
        break;
      case 'judge':
        if (e.judgement === 'miss') {
          report('missed');
          if (g.miss % 6 === 0) {
            onGesture?.('tilt');
          }
        } else {
          report('hit');
        }
        break;
      case 'combo':
        report('combo');
        sfx('combo');
        onGesture?.('dance');
        break;
      case 'levelUp':
        report('levelUp');
        jingle('nivel');
        break;
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({
          score: g.score,
          perfect: g.perfect,
          good: g.good,
          miss: g.miss,
          bestStreak: g.bestStreak,
          record,
        });
        report(record ? 'record' : 'win', {
          level: g.level,
          perfect: g.perfect,
          good: g.good,
          miss: g.miss,
          extra: g.extra,
          bestStreak: g.bestStreak,
          accuracy: accuracy(g),
        });
        jingle('vitoria');
        onGesture?.('celebrate');
        break;
      }
      default:
        break;
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, dt);
    for (const e of g.events) {
      handle(e);
    }
    g.events.length = 0;
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    // agenda a música no relógio do jogo
    if (g.phase === 'playing' && g.stage === 'song') {
      const m = music.current;
      if (m.song !== g.songIndex) {
        music.current = { song: g.songIndex, sounds: musicFor(song(g), g.bpm), next: 0 };
      }
      const cur = music.current;
      while (cur.next < cur.sounds.length && cur.sounds[cur.next].t <= g.t + LOOKAHEAD) {
        const s = cur.sounds[cur.next];
        if (s.t >= g.t - 0.03) {
          sound.current?.play(s, s.t - g.t);
        }
        cur.next += 1;
      }
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const touch = isTouch();
      draw(ctx, g, {
        stars: stars.current,
        best: best.current,
        width,
        height,
        layout,
        keys: (lanes) => (touch ? null : KEY_LABELS[lanes]),
        t,
        common,
      });
    }
    if (g.phase === 'playing') {
      const st = stageFor(g);
      onLook?.(layout.arena.x + st.x + (st.lanes * st.laneWidth) / 2, layout.arena.y + st.hitY);
    }
  });

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = game.current!;
    if (g.phase !== 'playing') {
      return;
    }
    const p = localPoint(e, width, height);
    const st = stageFor(g);
    if (p.y - layout.arena.y < st.top - 20) {
      return;
    }
    const lane = laneAt(st, p.x - layout.arena.x);
    if (lane !== null) {
      strike(lane);
    }
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={down}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          cursor: phase === 'playing' ? 'pointer' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.lanes, common.keys.pause]} />
              )}
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons primary={common.startEnter} onPrimary={start} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons
                primary={common.resume}
                onPrimary={() => togglePause(game.current!)}
                onExit={onExit}
              />
            </>
          )}
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{t.over}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.perfect, result.good, result.miss)}</Text>
              <Text style={panel.hint}>{t.streak(result.bestStreak)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const batucada: MiniGame = {
  id: 'batucada',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: Batucada,
  // o Guará dança com a roda
  directsHer: true,
  // toca direto nas pistas: sem botões de toque; em pé, as pistas ficam ao lado dele
  orientation: 'any',
};
