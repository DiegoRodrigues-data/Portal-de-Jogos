// Lançamento Orbital: leve o foguete de dois estágios da plataforma até a órbita
// alvo antes que o combustível acabe. A física e as regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, o teclado, a semente, o recorde por nível
// e os painéis (início, pausa, fim). No toque: ◀ ▶ inclinam, ▲ é o propulsor e ✂
// separa o estágio. O estado do jogo vive numa ref e o React só
// re-renderiza quando a fase muda.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { isTouch, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { formatTime, newSeed } from '../shared/random';
import { COMMON } from '../shared/text';
import { TOUCH } from '../host/TouchControls';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  OverReason,
  Phase,
  resizeGame,
  Scene,
  RULES,
  screenY,
  separateStage,
  startMatch,
  step,
  togglePause,
  usableFuel,
} from './engine';
import { draw } from './render';
import { LancamentoText, TEXT } from './text';

const MODE = 'launch';
const resultsKey = (level: number) => `lancamento-orbital:nivel-${level}`;

const HELD: Record<string, keyof Input> = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const NO_INPUT: Input = { left: false, right: false, thrust: false };

type Result = {
  won: boolean;
  level: number;
  time: number;
  /** Combustível que sobrou (t) e a fração do que o nível deu. */
  fuel: number;
  fuelShare: number;
  maxAlt: number;
  targetAlt: number;
  reason: OverReason | null;
  record: boolean;
  results: Results;
};

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  launch: 'largada',
  separate: 'estouro',
  over: 'explosao',
};

function LancamentoOrbital({ width, height, character, onEvent, onPhase, onLook, onExit }: MiniGameProps) {
  const lang = useLang();
  const touch = isTouch();
  // no toque, o aviso de separar fala do botão ✂
  const t: LancamentoText = touch
    ? { ...TEXT[lang], separateHint: TEXT[lang].separateHintTouch }
    : TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  // a tela inteira é o céu; o foguete voa na faixa livre dela, longe do placar
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const scene = useMemo<Scene>(() => ({ free: layout.free, hudBox: layout.hudBox }), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, scene);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const level = useRef(1);
  // recorde do nível em jogo (null sem registro)
  const best = useRef<number | null>(loadResults(resultsKey(1)).best);
  // o próximo 'start' do motor vira 'levelUp' para ela quando é um nível novo
  const levelUpNext = useRef(false);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result | null>(null);

  // a janela cresce depois de o jogo montar: acompanha o tamanho e a posição dela
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, scene);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, scene]);

  // 'won' é um fim de partida para a telemetria (a vitória já foi avisada por 'win')
  useEffect(() => onPhase?.(phase === 'won' ? 'over' : phase), [phase, onPhase]);

  /** Lança com a semente e o nível dados (Repetir usa a mesma semente). Cada lançamento é uma partida. */
  const launch = useCallback(
    (seed: number, lvl: number) => {
      const g = game.current!;
      levelUpNext.current = lvl > level.current;
      level.current = lvl;
      best.current = loadResults(resultsKey(lvl)).best;
      startMatch(g, seed, lvl);
      input.current = { ...NO_INPUT };
      setPhase(g.phase);
      onEvent('start', { mode: MODE, score: lvl });
    },
    [onEvent],
  );
  const fresh = useCallback(() => launch(newSeed(), level.current), [launch]);
  const repeat = useCallback(() => launch(game.current!.seed, level.current), [launch]);
  const next = useCallback(() => launch(newSeed(), level.current + 1), [launch]);

  // perder o foco (clicou noutro app) pausa
  useGameKeys(
    HELD,
    input,
    (code) => {
      const g = game.current!;
      const ended = g.phase === 'over' || g.phase === 'won';
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'Space') {
        separateStage(g);
      } else if (code === 'Enter' && (g.phase === 'start' || ended)) {
        fresh();
      } else if (code === 'KeyR' && ended) {
        repeat();
      } else if (code === 'KeyN' && g.phase === 'won') {
        next();
      }
    },
    () => {
      const g = game.current;
      if (g && (g.phase === 'playing' || g.phase === 'countdown')) {
        togglePause(g);
      }
    },
  );

  const report = (event: GameEvent, result?: string) =>
    audio.onEvent(event, { mode: MODE, score: level.current, result });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const fuel = usableFuel(g.rocket);
    const given = (RULES.stage1.fuel + RULES.stage2.fuel) * g.target.fuelScale;
    const base = {
      level: g.target.level,
      fuel,
      fuelShare: fuel / given,
      maxAlt: g.maxAlt,
      targetAlt: g.target.targetAlt,
    };
    switch (e.kind) {
      case 'start':
        // o 'start' já foi avisado em launch(); aqui só o nível novo (vinheta e alegria dela)
        if (levelUpNext.current) {
          report('levelUp');
        }
        levelUpNext.current = false;
        break;
      case 'separate':
        report('hit');
        break;
      case 'win': {
        const { results, record } = recordResult(resultsKey(g.target.level), e.time, true);
        best.current = results.best;
        setResult({ ...base, won: true, time: e.time, reason: null, record, results });
        audio.onEvent(record ? 'record' : 'win', {
          mode: MODE,
          score: g.target.level,
          result: formatTime(e.time),
          metrics: {
            level: g.target.level,
            fuelLeft: Math.round(base.fuelShare * 100),
            maxAltKm: Math.round(g.maxAlt / 100) / 10,
          },
        });
        break;
      }
      case 'over':
        setResult({
          ...base,
          won: false,
          time: g.time,
          reason: e.reason,
          record: false,
          results: loadResults(resultsKey(g.target.level)),
        });
        audio.onEvent('over', {
          mode: MODE,
          score: g.target.level,
          result: t.reasonShort[e.reason],
          metrics: {
            level: g.target.level,
            fuelLeft: Math.round(base.fuelShare * 100),
            maxAltKm: Math.round(g.maxAlt / 100) / 10,
            // quanto do caminho até a órbita fez (%)
            progress: Math.round((100 * Math.min(g.maxAlt, g.target.targetAlt)) / g.target.targetAlt),
            seconds: Math.round(g.time),
          },
        });
        break;
      default:
        break;
    }
  };

  // um passo e um desenho por quadro
  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, input.current, dt);
    for (const e of g.events) {
      audio.engine(e.kind);
      handle(e);
    }
    g.events.length = 0;
    audio.thrust(g.phase === 'playing' && g.rocket.thrusting);
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, width, height, { stars: stars.current, layout, best: best.current, t, common });
    }
    // ela, de pé ao lado da plataforma, acompanha o foguete com o olhar
    if (g.phase === 'playing' || g.phase === 'countdown') {
      onLook?.(layout.arena.x + g.rocket.x, layout.arena.y + screenY(g, g.rocket.alt));
    }
  });

  const firstBest = phase === 'start' ? loadResults(resultsKey(1)).best : null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          cursor: phase === 'playing' || phase === 'countdown' ? 'none' : 'default',
        }}
      />
      {phase !== 'playing' && phase !== 'countdown' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal}</Text>
              {touch ? (
                <Text style={panel.hint}>{t.touchHelp}</Text>
              ) : (
                <Keys lines={[...t.keys, common.keys.pause]} />
              )}
              <Text style={panel.hint}>
                {firstBest !== null ? t.firstBest(formatTime(firstBest)) : t.noRecord}
              </Text>
              <PanelButtons primary={t.launch} onPrimary={fresh} onExit={onExit} />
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
          {(phase === 'won' || phase === 'over') && result && (
            <>
              <Text style={panel.title}>{result.won ? t.won : t.failed}</Text>
              <Text style={panel.mode}>
                {result.won
                  ? t.wonLevel(result.level, (result.targetAlt / 1000).toFixed(0))
                  : t.reasonLong[result.reason!]}
              </Text>
              <Text style={panel.score}>
                {result.won
                  ? formatTime(result.time)
                  : t.reached((result.maxAlt / 1000).toFixed(1), (result.targetAlt / 1000).toFixed(0))}
              </Text>
              <Text style={panel.body}>
                {result.won
                  ? t.fuelLeft(result.fuel.toFixed(2), Math.round(result.fuelShare * 100))
                  : t.flight(result.level, formatTime(result.time))}
              </Text>
              <Text style={panel.body}>
                {result.record
                  ? common.newRecord
                  : result.results.best !== null
                    ? t.levelBest(formatTime(result.results.best))
                    : t.noLevelRecord}
              </Text>
              {result.results.recent.length > 0 && (
                <Text style={panel.hint}>
                  {common.recent(result.results.recent.map(formatTime).join(' · '))}
                </Text>
              )}
              {result.won ? (
                <PanelButtons
                  primary={t.nextLevel}
                  onPrimary={next}
                  onExit={onExit}
                  more={[
                    { label: common.replay, onPress: repeat },
                    { label: t.newLaunch, onPress: fresh },
                  ]}
                />
              ) : (
                <PanelButtons
                  primary={t.newLaunch}
                  onPrimary={fresh}
                  onExit={onExit}
                  more={[{ label: common.replay, onPress: repeat }]}
                />
              )}
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const lancamentoOrbital: MiniGame = {
  id: 'lancamento-orbital',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: LancamentoOrbital,
  // polegar esquerdo inclina; o direito separa o estágio (✂, um toque) e segura o propulsor
  touch: {
    left: [TOUCH.left, TOUCH.right],
    right: [{ code: 'Space', label: '✂', color: 'rgba(240, 140, 0, 0.7)' }, TOUCH.up],
  },
  orientation: 'landscape',
};
