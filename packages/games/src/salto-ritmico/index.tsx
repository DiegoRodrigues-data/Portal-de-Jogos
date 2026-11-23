// Salto Rítmico: um corredor que não para, numa pista que atravessa a tela no pé
// dela (no toque, logo acima dos botões); os obstáculos saem de trás dela e vêm até ele. Pule os
// blocos e buracos, agache sob as peças aéreas e vá o mais longe possível. A física
// e as regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado e os painéis (início, pausa, fim). O estado do jogo vive numa ref e o React
// só re-renderiza quando a fase muda.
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
import { ageTuning } from '../shared/age';
import { touchZones } from '../shared/screens';
import { COMMON } from '../shared/text';
import { TOUCH } from '../host/TouchControls';
import type { MiniGame, MiniGameProps } from '../types';
import {
  aboveButtons,
  createGame,
  EngineEvent,
  Game,
  Input,
  meters,
  OverReason,
  Phase,
  resizeGame,
  RULES,
  runnerHeight,
  startMatch,
  step,
  toArenaX,
  toArenaY,
  togglePause,
  TOUCH_CORNERS,
} from './engine';
import { draw } from './render';
import { SaltoText, TEXT } from './text';

const RESULTS_KEY = 'salto-ritmico:distancia';
const MODE = 'runner';

// teclas seguradas: pular (segurar sobe mais) e agachar
const HELD: Record<string, keyof Input> = {
  KeyW: 'jump',
  ArrowUp: 'jump',
  Space: 'jump',
  KeyS: 'crouch',
  ArrowDown: 'crouch',
};
const JUMP_KEYS = new Set(['KeyW', 'ArrowUp', 'Space']);

const NO_INPUT: Input = { jump: false, crouch: false, jumpPress: false };

type Result = {
  meters: number;
  cleared: number;
  jumps: number;
  level: number;
  reason: OverReason | null;
  record: boolean;
};

const recentLine = (t: SaltoText, r: Results) =>
  r.recent.length > 0 ? t.recent(r.recent.map((m) => `${m} m`).join(' · ')) : null;

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  jump: 'pulo',
  nearMiss: 'raspao',
  milestone: 'coleta',
  over: 'explosao',
};

function SaltoRitmico({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  // a tela inteira; o corpo dela é a saída dos obstáculos, o placar fica no canto oposto
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  // no toque, a pista sobe para os botões dos cantos de baixo não cobrirem o corredor
  const scale = useContext(HostScaleContext);
  const body = useMemo(() => {
    const b = herBody(layout.her);
    return isTouch() ? aboveButtons(b, touchZones(width, height, scale, TOUCH_CORNERS).strip) : b;
  }, [layout, scale, width, height]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const results = useRef<Results>(loadResults(RESULTS_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({
    meters: 0,
    cleared: 0,
    jumps: 0,
    level: 1,
    reason: null,
    record: false,
  });

  // a janela cresce depois de o jogo montar: acompanha o tamanho e a posição dela
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, body, layout.hudBox);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, body]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores a pista corre mais devagar
    startMatch(g);
    input.current = { ...NO_INPUT };
    setPhase(g.phase);
  }, [age]);

  // perder o foco (clicou noutro app) pausa
  useGameKeys(
    HELD,
    input,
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
      } else if (JUMP_KEYS.has(code) && g.phase === 'playing') {
        // guarda o aperto: um toque mais rápido que um quadro também pula
        input.current.jumpPress = true;
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, result?: string, metrics?: Record<string, number>) =>
    audio.onEvent(event, { mode: MODE, score: meters(game.current!), result, metrics });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'milestone':
        report('hit'); // a cada 100 m
        break;
      case 'jump':
      case 'nearMiss':
        break; // só o som e o "raspou!" na tela
      case 'over': {
        const m = meters(g);
        const { results: next, record } = recordResult(RESULTS_KEY, m, false);
        results.current = next;
        setResult({
          meters: m,
          cleared: g.cleared,
          jumps: g.jumps,
          level: g.level,
          reason: e.reason,
          record,
        });
        report(record ? 'record' : 'over', `${m} m`, {
          level: g.level,
          cleared: g.cleared,
          jumps: g.jumps,
          seconds: Math.round(g.time),
        });
        break;
      }
      default:
        report(e.kind);
    }
  };

  // um passo e um desenho por quadro
  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, input.current, dt);
    input.current.jumpPress = false;
    for (const e of g.events) {
      audio.engine(e.kind);
      handle(e);
    }
    g.events.length = 0;
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, { stars: stars.current, best: results.current.best, width, height, layout, t, common });
    }
    // ela acompanha o corredor com o olhar
    if (g.phase === 'playing') {
      const r = g.runner;
      onLook?.(
        layout.arena.x + toArenaX(g, RULES.runnerX + RULES.runner.width / 2),
        layout.arena.y + toArenaY(g, r.y - runnerHeight(r) / 2),
      );
    }
  });

  const best = results.current.best;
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
              <Text style={panel.body}>{t.goal(characterName, RULES.metersPerLevel)}</Text>
              <Keys lines={[t.keys.jump, t.keys.crouch, common.keys.pause]} />
              <Text style={panel.hint}>{best !== null ? common.record(`${best} m`) : t.noRecord}</Text>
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
              {result.reason && <Text style={panel.mode}>{t.reason[result.reason]}</Text>}
              <Text style={panel.score}>{result.meters} m</Text>
              <Text style={panel.body}>{t.stats(result.cleared, result.jumps, result.level)}</Text>
              <Text style={panel.body}>
                {result.record ? common.newRecord : common.record(`${best ?? 0} m`)}
              </Text>
              {recentLine(t, results.current) && (
                <Text style={panel.hint}>{recentLine(t, results.current)}</Text>
              )}
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const saltoRitmico: MiniGame = {
  id: 'salto-ritmico',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: SaltoRitmico,
  // polegar esquerdo agacha, o direito pula (segurar o pulo sobe mais)
  touch: { left: [TOUCH.down], right: [{ ...TOUCH.up, color: 'rgba(240, 140, 0, 0.7)' }] },
  orientation: 'landscape',
};
