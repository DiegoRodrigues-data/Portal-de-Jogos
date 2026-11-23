// Pouso Lunar: pouse a cápsula na plataforma, suave e reta, no menor tempo, com
// combustível limitado. A física e as regras estão em engine.ts, o desenho em
// render.ts; aqui ficam o laço, o teclado e os painéis (início, pausa, fim). No toque,
// ◀ ▶ giram e ▲ liga o propulsor; a plataforma nunca fica sob esses botões. O estado
// do jogo vive numa ref e o React só re-renderiza quando a fase muda.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { isTouch, renderRatio } from '../core/device';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { formatTime, newSeed } from '../shared/random';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import { TOUCH } from '../host/TouchControls';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  CrashReason,
  EngineEvent,
  Game,
  Input,
  levelAfter,
  nextLevel,
  Phase,
  resizeGame,
  RULES,
  Scene,
  startMatch,
  step,
  togglePause,
  Touch,
} from './engine';
import { draw } from './render';
import { PousoText, TEXT } from './text';

const MODE = 'landing';
const resultsKey = (level: number) => `pouso-lunar:nivel-${level}`;

const HELD: Record<string, keyof Input> = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const NO_INPUT: Input = { left: false, right: false, thrust: false };

function reasonText(text: PousoText, reason: CrashReason, t: Touch | null, name: string) {
  const L = RULES.landing;
  switch (reason) {
    case 'terrain':
      return text.crash.terrain;
    case 'hard':
      return text.crash.hard(`${t?.vy.toFixed(1)}`, L.vy);
    case 'drift':
      return text.crash.drift(Math.abs(t?.vx ?? 0).toFixed(1), L.vx);
    case 'tilt':
      return text.crash.tilt(Math.round(t?.tilt ?? 0), L.tilt);
    case 'fuel':
      return text.crash.fuel;
    case 'her':
      return text.crash.her(name);
  }
}

type Result = {
  outcome: 'landed' | CrashReason;
  level: number;
  time: number;
  /** Fração do tanque que sobrou. */
  fuel: number;
  touch: Touch | null;
  record: boolean;
  results: Results;
};

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  landed: 'pouso',
  crash: 'explosao',
  fuelOut: 'trava',
};

function PousoLunar({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  // tela inteira: ela de pé no relevo, o corpo dela é obstáculo, o placar no canto oposto
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const touch = isTouch();
  const scale = useContext(HostScaleContext);
  // no toque, a plataforma fica fora do canto dos botões ◀ ▶
  const scene = useMemo<Scene>(
    () => ({
      her: layout.her,
      body: herBody(layout.her),
      hud: layout.hudBox,
      controls: touch
        ? touchZones(width, layout.arena.height, scale, { at: { x: layout.arena.x, y: 0 } }).left!
        : undefined,
    }),
    [layout, touch, scale, width],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, scene);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  // recorde do nível em jogo (o painel inicial mostra o do nível 1)
  const best = useRef<number | null>(loadResults(resultsKey(1)).best);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result | null>(null);

  // a janela cresce depois de o jogo montar: acompanha o tamanho da arena e o lugar dela
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, scene);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, scene]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  // cada descida é uma partida (a telemetria mede o tempo de cada pouso)
  const began = useCallback(() => {
    const g = game.current!;
    best.current = loadResults(resultsKey(g.level)).best;
    input.current = { ...NO_INPUT };
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: g.level });
  }, [onEvent]);
  // Enter: relevo novo (no mesmo nível depois de um pouso, no 1 depois de uma queda)
  const fresh = useCallback(() => {
    const g = game.current!;
    startMatch(g, newSeed(), levelAfter(g));
    began();
  }, [began]);
  // R: a mesma semente
  const repeat = useCallback(() => {
    const g = game.current!;
    startMatch(g, g.seed, levelAfter(g));
    began();
  }, [began]);
  // N: depois de um pouso, o próximo nível
  const next = useCallback(() => {
    nextLevel(game.current!);
    began();
  }, [began]);

  // perder o foco (clicou noutro app) pausa
  useGameKeys(
    HELD,
    input,
    (code) => {
      const g = game.current!;
      const ended = g.phase === 'over';
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if (code === 'Enter' && (g.phase === 'start' || ended)) {
        fresh();
      } else if (code === 'KeyR' && ended) {
        repeat();
      } else if (code === 'KeyN' && ended && g.outcome === 'landed') {
        next();
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, result?: string) =>
    audio.onEvent(event, { mode: MODE, score: game.current!.level, result });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'start':
        break; // já avisado em began()
      case 'levelUp':
        report(e.kind);
        break;
      case 'landed': {
        const { results, record } = recordResult(resultsKey(g.level), e.time, true);
        best.current = results.best;
        setResult({
          outcome: 'landed',
          level: g.level,
          time: e.time,
          fuel: e.fuel / g.fuelMax,
          touch: g.touch,
          record,
          results,
        });
        audio.onEvent(record ? 'record' : 'win', {
          mode: MODE,
          score: g.level,
          result: formatTime(e.time),
          metrics: {
            level: g.level,
            fuelLeft: Math.round((100 * e.fuel) / g.fuelMax),
            touchVy: Math.round((g.touch?.vy ?? 0) * 10) / 10,
            touchVx: Math.round(Math.abs(g.touch?.vx ?? 0) * 10) / 10,
            tilt: Math.round(g.touch?.tilt ?? 0),
          },
        });
        break;
      }
      case 'crash':
        setResult({
          outcome: e.reason,
          level: g.level,
          time: g.time,
          fuel: g.fuel / g.fuelMax,
          touch: g.touch,
          record: false,
          results: loadResults(resultsKey(g.level)),
        });
        // nela: ela reage à batida ("ai!"); no resto, à queda
        audio.onEvent(e.reason === 'her' ? 'struck' : 'over', {
          mode: MODE,
          score: g.level,
          result: t.reasonShort[e.reason],
          metrics: {
            level: g.level,
            fuelLeft: Math.round((100 * g.fuel) / g.fuelMax),
            seconds: Math.round(g.time),
          },
        });
        break;
      case 'fuelOut':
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
    audio.thrust(g.phase === 'playing' && g.capsule.thrusting);
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, { stars: stars.current, layout, width, height, herX, best: best.current, t, common });
    }
    // ela acompanha a cápsula com o olhar
    if (g.phase === 'playing') {
      onLook?.(layout.arena.x + g.capsule.x, layout.arena.y + g.capsule.y);
    }
  });

  const landed = result?.outcome === 'landed';
  const recent = result?.results.recent ?? [];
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
          cursor: phase === 'playing' ? 'none' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Text style={panel.hint}>
                {t.limits(RULES.landing.vy, RULES.landing.vx, RULES.landing.tilt)}
              </Text>
              {touch ? (
                <Text style={panel.hint}>{t.touchHelp}</Text>
              ) : (
                <Keys lines={[t.keyThrust, common.keys.turn, common.keys.pause]} />
              )}
              <Text style={panel.hint}>
                {best.current !== null ? t.recordLevel1(formatTime(best.current)) : t.noRecord}
              </Text>
              <PanelButtons primary={common.startEnter} onPrimary={fresh} onExit={onExit} />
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
          {phase === 'over' && result && (
            <>
              <Text style={panel.title}>{landed ? t.landed : t.crashed}</Text>
              <Text style={panel.mode}>
                {landed
                  ? t.level(result.level)
                  : reasonText(t, result.outcome as CrashReason, result.touch, characterName)}
              </Text>
              <Text style={panel.score}>{formatTime(result.time)}</Text>
              <Text style={panel.body}>{t.fuelLeft(Math.round(result.fuel * 100))}</Text>
              {landed && result.touch && (
                <Text style={panel.hint}>
                  {t.touch(
                    result.touch.vy.toFixed(1),
                    Math.abs(result.touch.vx).toFixed(1),
                    Math.round(result.touch.tilt),
                  )}
                </Text>
              )}
              {!landed && result.level > 1 && <Text style={panel.body}>{t.backToLevel1(result.level)}</Text>}
              <Text style={panel.body}>
                {result.record
                  ? t.newLevelRecord(result.level)
                  : result.results.best !== null
                    ? t.levelRecord(result.level, formatTime(result.results.best))
                    : t.levelNoRecord(result.level)}
              </Text>
              {recent.length > 0 && (
                <Text style={panel.hint}>{t.recentLandings(recent.map(formatTime).join(' · '))}</Text>
              )}
              {landed ? (
                <PanelButtons
                  primary={t.nextLevel}
                  onPrimary={next}
                  onExit={onExit}
                  more={[
                    { label: common.replay, onPress: repeat },
                    { label: t.newTerrain, onPress: fresh },
                  ]}
                />
              ) : (
                <PanelButtons
                  primary={t.newTerrain}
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

export const pousoLunar: MiniGame = {
  id: 'pouso-lunar',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: PousoLunar,
  // polegar esquerdo gira, o direito liga o propulsor
  touch: { left: [TOUCH.left, TOUCH.right], right: [TOUCH.up] },
  orientation: 'landscape',
};
