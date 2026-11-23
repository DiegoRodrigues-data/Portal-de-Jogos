// Esconde-Esconde: ela some e se esconde atrás de um dos esconderijos, e você procura
// com uma lanterna guiada pela pista. As regras estão em engine.ts, o desenho em
// render.ts; aqui ficam o laço, o teclado, o mouse e os painéis. Onde ela fica vem de
// `herSpot`, conferido a cada quadro: o motor manda, e pausar ou recomeçar não pedem
// tratamento à parte.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import { createGame, EngineEvent, Game, herSpot, Input, moveLamp, openHere, Phase, resizeGame, RULES, startMatch, step, togglePause } from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'esconde-esconde:melhor';
const MODE = 'hide-and-seek';
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { round: 'pulo', found: 'coleta', wrong: 'trava', nothing: 'passo', hotter: 'raspao', tick: 'quique' };
const HELD: Record<string, keyof Input> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const NO_INPUT: Input = { up: false, down: false, left: false, right: false };

type Result = { score: number; rounds: number; record: boolean };

const keyOf = (at: { x: number; y: number } | null) => (at ? `${Math.round(at.x)},${Math.round(at.y)}` : 'hidden');

function EscondeEsconde({ width, height, character, characterName, onEvent, onLook, onExit, onGesture, onPlaceHer }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
  const stars = useRef(makeStars(140));
  const held = useRef<Input>({ ...NO_INPUT });
  const best = useRef(loadBest(BEST_KEY));
  // na tela de início ela já está no lugar: só avisa quando mudar
  const placed = useRef(keyOf(herSpot(game.current)));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, rounds: 0, record: false });

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
    const c = canvas.current;
    if (c) {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout]);

  const start = useCallback(() => {
    const g = game.current!;
    startMatch(g);
    held.current = { ...NO_INPUT };
    setPhase(g.phase);
  }, []);

  useGameKeys<Input>(
    HELD,
    held,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'KeyP') {
        togglePause(g);
      } else if ((code === 'KeyR' && g.phase === 'over') || (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))) {
        start();
      } else if (code === 'Enter' || code === 'Space') {
        openHere(g);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score };
    switch (e.kind) {
      case 'found':
        onGesture?.('joy');
        audio.onEvent(e.streak >= RULES.comboAt ? 'combo' : 'hit', info);
        break;
      case 'wrong':
        audio.onEvent('missed', info);
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'over': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({ score: g.score, rounds: g.rounds, record });
        // ela venceu o esconde-esconde: volta ao lugar rindo
        onGesture?.('giggle');
        audio.onEvent(record ? 'record' : 'over', info);
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
    step(g, held.current, dt);
    for (const e of g.events) {
      audio.engine(e.kind);
      handle(e);
    }
    g.events.length = 0;
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const spot = herSpot(g);
    const key = keyOf(spot);
    if (key !== placed.current) {
      placed.current = key;
      onPlaceHer?.(spot && { x: spot.x + layout.arena.x, y: spot.y + layout.arena.y });
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, characterName, t, common });
    }
    if (g.phase === 'playing') {
      if (g.stage === 'found') {
        // onLook mede a partir do lugar de sempre: olhar para esse ponto é olhar para a frente
        onLook?.(character.x + character.width / 2, character.y + character.height * 0.3);
      } else {
        onLook?.(layout.arena.x + g.lamp.x, layout.arena.y + g.lamp.y);
      }
    }
  });

  const aim = (e: { clientX: number; clientY: number }) => moveLamp(game.current!, e.clientX - layout.arena.x, e.clientY - layout.arena.y);

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerMove={aim}
        onPointerDown={(e) => {
          if (e.button === 0) {
            aim(e);
            openHere(game.current!);
          }
        }}
        style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: phase === 'playing' ? 'none' : 'default' }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.wrongPenalty)}</Text>
              <Keys lines={[t.keys.move, t.keys.open, common.keys.pause]} />
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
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
              <Text style={panel.body}>{t.stats(result.rounds)}</Text>
              <Text style={panel.body}>{t.reveal(characterName)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const escondeEsconde: MiniGame = {
  id: 'esconde-esconde',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: EscondeEsconde,
  directsHer: true,
};
