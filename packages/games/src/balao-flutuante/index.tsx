// Balão Flutuante: o Guará passeia de balão pelo Cerrado. As regras estão em engine.ts, o
// desenho em render.ts; aqui ficam o laço, o teclado, o toque/mouse e os painéis. Segurar
// em qualquer lugar da tela (ou espaço/↑/W) aquece o ar e o balão sobe; soltar, ele desce.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { isTouch, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { loadGuara, type GuaraSprite } from '../ponte-do-guara/guara';
import { ageTuning } from '../shared/age';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout, herBody } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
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
import { BalaoText, TEXT } from './text';

const RESULTS_KEY = 'balao-flutuante:distancia';
const MODE = 'balloon';
const HELD: Record<string, keyof Input> = { Space: 'up', ArrowUp: 'up', KeyW: 'up' };
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { seed: 'coleta', heal: 'combo', bump: 'racha' };

type Result = { meters: number; seeds: number; level: number; record: boolean };

const recentLine = (t: BalaoText, r: Results) =>
  r.recent.length > 0 ? t.recent(r.recent.map((m) => `${m} m`).join(' · ')) : null;

function BalaoFlutuante({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
  portrait,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const body = useMemo(() => herBody(layout.her), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, body, layout.hudBox, ageTuning(age));
  const stars = useRef(makeStars(140));
  const keys = useRef<Input>({ up: false });
  // o dedo (ou o botão do mouse) segurando na tela
  const finger = useRef(false);
  const sprite = useRef<GuaraSprite | null>(null);
  const results = useRef<Results>(loadResults(RESULTS_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ meters: 0, seeds: 0, level: 1, record: false });

  useEffect(() => {
    sprite.current = loadGuara(portrait, ['joy', 'surprise', 'sad']);
    // o mascote não muda durante o jogo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    g.tuning = ageTuning(age); // para os menores, rolagem mais lenta e vãos maiores
    startMatch(g);
    g.events.length = 0;
    finger.current = false;
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys<Input>(
    HELD,
    keys,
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
      finger.current = false;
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
      case 'seed':
        report('hit');
        break;
      case 'bump':
        if (g.lives > 0) {
          report('lifeLost');
        }
        break;
      case 'levelUp':
        report('levelUp');
        break;
      case 'over': {
        const m = meters(g);
        const { results: next, record } = recordResult(RESULTS_KEY, m, false);
        results.current = next;
        setResult({ meters: m, seeds: g.seedsCaught, level: g.level, record });
        report(record ? 'record' : 'over', `${m} m`, {
          level: g.level,
          seeds: g.seedsCaught,
          hits: g.bumps,
          seconds: Math.round(g.time),
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, { up: keys.current.up || finger.current }, dt);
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
      draw(ctx, g, {
        stars: stars.current,
        best: results.current.best,
        width,
        height,
        layout,
        t,
        common,
        herX,
        sprite: sprite.current,
      });
    }
    if (g.phase === 'playing') {
      // ele acompanha o balão com o olhar
      onLook?.(layout.arena.x + g.balloonX, layout.arena.y + g.y);
    }
  });

  const release = () => {
    finger.current = false;
  };
  const best = results.current.best;
  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button === 0) {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            finger.current = true;
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          touchAction: 'none',
          userSelect: 'none',
          cursor: phase === 'playing' ? 'pointer' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              <Text style={panel.hint}>{t.legend(RULES.seedsPerHeart)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.up, common.keys.pause]} />
              )}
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
              <Text style={panel.score}>{result.meters} m</Text>
              <Text style={panel.body}>{t.stats(result.seeds, result.level)}</Text>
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

export const balaoFlutuante: MiniGame = {
  id: 'balao-flutuante',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: BalaoFlutuante,
  // segura em qualquer lugar da tela para subir: sem botões; deitado, o Cerrado passa largo
  orientation: 'landscape',
};
