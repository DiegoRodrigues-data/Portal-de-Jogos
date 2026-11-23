// Duelo de Reflexo: você contra ela, quem reagir primeiro ao sinal ganha. As regras estão
// em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o mouse e os painéis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, loadResults, recordResult, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import { createGame, EngineEvent, Game, Phase, press, RULES, startMatch, step, togglePause } from './engine';
import { draw } from './render';
import { TEXT } from './text';

const DUELS_KEY = 'duelo-reflexo:duelos';
const REACTION_KEY = 'duelo-reflexo:reacao';
const MODE = 'duel';
const NO_HELD = {};
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { bluff: 'passo', signal: 'largada', won: 'combo', lost: 'perdeu' };

type Result = { score: number; won: number; duels: number; reaction: number | null; duelsRecord: boolean; reactionRecord: boolean };

function DueloReflexo({ width, height, character, characterName, onEvent, onLook, onExit, onGesture }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame();
  const stars = useRef(makeStars(140));
  const input = useRef({});
  const bestDuels = useRef(loadBest(DUELS_KEY));
  const bestMs = useRef(loadResults(REACTION_KEY).best);
  // instante do último quadro: o aperto mede até o milissegundo, não até o quadro
  const lastFrame = useRef(0);
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, won: 0, duels: 0, reaction: null, duelsRecord: false, reactionRecord: false });

  useEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height]);

  const start = useCallback(() => {
    const g = game.current!;
    startMatch(g);
    setPhase(g.phase);
  }, []);

  const react = () => press(game.current!, (performance.now() - lastFrame.current) / 1000);

  useGameKeys(
    NO_HELD,
    input,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if ((code === 'KeyR' && g.phase === 'over') || (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))) {
        start();
      } else if (code === 'Space') {
        react();
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const finish = (g: Game) => {
    const duelsRecord = g.won > bestDuels.current;
    if (duelsRecord) {
      bestDuels.current = g.won;
      saveBest(DUELS_KEY, g.won);
    }
    const reaction = g.bestReaction === null ? null : Math.round(g.bestReaction * 1000);
    let reactionRecord = false;
    if (reaction !== null) {
      const { results, record } = recordResult(REACTION_KEY, reaction, true);
      bestMs.current = results.best;
      reactionRecord = record;
    }
    setResult({ score: g.score, won: g.won, duels: g.history.length, reaction, duelsRecord, reactionRecord });
    audio.onEvent(duelsRecord || reactionRecord ? 'record' : 'over', { mode: MODE, score: g.score });
  };

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'bluff':
        onGesture?.(e.move);
        break;
      case 'signal':
        onGesture?.('surprise');
        break;
      case 'won':
        onGesture?.('shake');
        audio.onEvent('hit', info);
        break;
      case 'lost':
        onGesture?.('laugh');
        audio.onEvent('lifeLost', info);
        break;
      case 'over':
        finish(g);
        break;
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    lastFrame.current = performance.now();
    step(g, dt);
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
      draw(ctx, g, { stars: stars.current, bestDuels: bestDuels.current, bestMs: bestMs.current, width, height, layout, name: characterName, t, common });
    }
    // ela encara você: olha para o meio do espaço livre
    if (g.phase === 'playing') {
      onLook?.(layout.arena.x + layout.free.x + layout.free.width / 2, height * 0.5);
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button === 0) {
            react();
          }
        }}
        style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: phase === 'playing' ? 'pointer' : 'default' }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.lives)}</Text>
              <Keys lines={[t.keys.react, common.keys.pause]} />
              {bestDuels.current > 0 && <Text style={panel.hint}>{t.recordDuels(bestDuels.current)}</Text>}
              {bestMs.current !== null && <Text style={panel.hint}>{t.recordReaction(bestMs.current)}</Text>}
              {bestDuels.current <= 0 && bestMs.current === null && <Text style={panel.hint}>{t.noRecord}</Text>}
              <PanelButtons primary={common.startEnter} onPrimary={start} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons primary={common.resume} onPrimary={() => togglePause(game.current!)} onExit={onExit} />
            </>
          )}
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{t.over}</Text>
              <Text style={panel.score}>{t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.won, result.duels)}</Text>
              {result.reaction !== null && <Text style={panel.body}>{t.reaction(result.reaction)}</Text>}
              <Text style={panel.body}>{result.duelsRecord ? t.newRecordDuels : t.recordDuels(bestDuels.current)}</Text>
              {result.reactionRecord && <Text style={panel.body}>{t.newRecordReaction}</Text>}
              {!result.reactionRecord && bestMs.current !== null && <Text style={panel.body}>{t.recordReaction(bestMs.current)}</Text>}
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const dueloReflexo: MiniGame = {
  id: 'duelo-reflexo',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: DueloReflexo,
  directsHer: true,
};
