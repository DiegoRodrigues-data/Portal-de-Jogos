// Desvio Infinito: desça pelo corredor desviando das fileiras de blocos, que vêm
// cada vez mais rápido, e vá o mais longe possível. As regras estão em engine.ts,
// o desenho em render.ts; aqui ficam o laço, o teclado e os painéis (início, pausa,
// fim). Tela inteira (shared/layout.ts `arenaLayout`): o corredor, de paredes de
// blocos, fica na faixa entre o placar e o mascote, que assiste ao lado. No toque, um
// botão segurado em cada polegar (◀ e ▶) aperta as mesmas setas. O estado do jogo vive
// numa ref e o React só re-renderiza quando a fase muda.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { renderRatio } from '../core/device';
import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { TOUCH } from '../host/TouchControls';
import { ageTuning } from '../shared/age';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  Input,
  meters,
  Phase,
  resizeGame,
  RULES,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';

const RESULTS_KEY = 'desvio-infinito:distancia';
const MODE = 'corridor';

const HELD: Record<string, keyof Input> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const NO_INPUT: Input = { left: false, right: false };

type Result = { meters: number; level: number; bonuses: number; record: boolean };

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { bonus: 'coleta', over: 'explosao' };

function DesvioInfinito({ width, height, character, onEvent, onPhase, onLook, onExit, age }: MiniGameProps) {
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
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const results = useRef<Results>(loadResults(RESULTS_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('corrida', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ meters: 0, level: 1, bonuses: 0, record: false });

  // a janela cresce depois de o jogo montar: o corredor acompanha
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

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // para os menores, descida mais lenta e passagens mais largas
    startMatch(g);
    input.current = { ...NO_INPUT };
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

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
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent, result?: string) =>
    audio.onEvent(event, { mode: MODE, score: meters(game.current!), result });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'bonus':
        report('hit');
        break;
      case 'over': {
        const m = meters(g);
        const { results: saved, record } = recordResult(RESULTS_KEY, m, false);
        results.current = saved;
        setResult({ meters: m, level: g.level, bonuses: g.bonusesTaken, record });
        audio.onEvent(record ? 'record' : 'over', {
          mode: MODE,
          score: m,
          result: `${m} m`,
          metrics: { level: g.level, bonuses: g.bonusesTaken, seconds: Math.round(g.time) },
        });
        break;
      }
      case 'levelUp':
        report('levelUp');
        break;
      default:
        // 'start' já foi avisado em start()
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
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, width, height, { stars: stars.current, best: results.current.best, layout, t, common });
    }
    // ela acompanha a nave com o olhar (coordenadas da janela)
    if (g.phase === 'playing') {
      onLook?.(layout.arena.x + g.ship.x, layout.arena.y + g.ship.y);
    }
  });

  const best = results.current.best;
  // os últimos sem o desta partida, que já aparece em destaque
  const recent = (phase === 'over' ? results.current.recent.slice(1) : results.current.recent).slice(0, 4);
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
              <Text style={panel.body}>{t.goal(RULES.bonus.meters)}</Text>
              <Keys lines={[common.keys.move, common.keys.pause]} />
              <Text style={panel.hint}>{best !== null ? common.record(`${best} m`) : t.noRecord}</Text>
              <PanelButtons primary={common.start} onPrimary={start} onExit={onExit} />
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
              <Text style={panel.title}>{common.gameOver}</Text>
              <Text style={panel.mode}>{t.crash}</Text>
              <Text style={panel.score}>{result.meters} m</Text>
              <Text style={panel.body}>{t.summary(result.level, result.bonuses)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(`${best} m`)}</Text>
              {recent.length > 0 && (
                <Text style={panel.hint}>{t.recent(recent.map((m) => `${m} m`).join(' · '))}</Text>
              )}
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const desvioInfinito: MiniGame = {
  id: 'desvio-infinito',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: DesvioInfinito,
  // um lado em cada polegar: mais fácil para os pequenos do que os dois no mesmo canto
  touch: { left: [TOUCH.left], right: [TOUCH.right] },
  orientation: 'landscape',
};
