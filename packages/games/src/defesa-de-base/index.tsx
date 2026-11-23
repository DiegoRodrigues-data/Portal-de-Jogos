// Defesa de Base: gire o canhão fixo e abata os mísseis antes que cheguem à base.
// As regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o
// teclado e os painéis (início, pausa, fim). Tela inteira (shared/layout.ts →
// arenaLayout): ela está de pé no fim da base e também é alvo dos mísseis. O estado
// do jogo vive numa ref e o React só re-renderiza quando a fase muda.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import type { GameEvent } from '../core/signals';
import { mapLocalized, POINTS } from '../core/i18n';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import { createGame, EngineEvent, Game, Input, mostDangerous, Phase, resizeGame, RULES, startMatch, step, togglePause } from './engine';
import { draw } from './render';
import { TEXT } from './text';

const BEST_KEY = 'defesa-de-base:recorde';
const MODE = 'base';

const HELD: Record<string, keyof Input> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'fire',
};

const NO_INPUT: Input = { left: false, right: false, fire: false };

type Result = { score: number; wave: number; kills: number; bestChain: number; accuracy: number; baseHits: number; herHits: number; record: boolean };

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { shot: 'tiro', hit: 'estouro', combo: 'combo', struck: 'estouro', lifeLost: 'explosao' };

function DefesaDeBase({ width, height, character, characterName, onEvent, onLook, onExit }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, layout.her, layout.hudBox);
  const input = useRef<Input>({ ...NO_INPUT });
  // toque rápido no espaço (apertou e soltou dentro de um quadro) ainda dispara
  const tapped = useRef(false);
  const stars = useRef(makeStars(140));
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('orbita', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, wave: 1, kills: 0, bestChain: 0, accuracy: 0, baseHits: 0, herHits: 0, record: false });

  // a janela cresce depois de o jogo montar: acompanha o tamanho e a posição dela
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
    input.current = { ...NO_INPUT };
    tapped.current = false;
    setPhase(g.phase);
  }, []);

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
      } else if (code === 'Space') {
        tapped.current = g.phase === 'playing';
      } else if ((code === 'KeyR' && g.phase === 'over') || (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))) {
        start();
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
  );

  const report = (event: GameEvent) => audio.onEvent(event, { mode: MODE, score: game.current!.score });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    if (e.kind === 'over') {
      const record = g.score > best.current;
      if (record) {
        best.current = g.score;
        saveBest(BEST_KEY, g.score);
      }
      setResult({
        score: g.score,
        wave: g.wave,
        kills: g.kills,
        bestChain: g.bestChain,
        accuracy: g.shots > 0 ? Math.round((100 * g.shotHits) / g.shots) : 0,
        baseHits: g.baseHits,
        herHits: g.herHits,
        record,
      });
      report(record ? 'record' : 'over');
    } else if (e.kind !== 'shot') {
      report(e.kind); // o tiro só tem som
    }
  };

  // um passo e um desenho por quadro
  useFrameLoop((dt) => {
    const g = game.current!;
    const held = input.current;
    const fire = held.fire || tapped.current;
    tapped.current = false;
    step(g, fire === held.fire ? held : { ...held, fire }, dt);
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
      draw(ctx, g, { stars: stars.current, best: best.current, layout, width, height, name: characterName, t, common });
    }
    // ela olha para o míssil mais perigoso (o que chega primeiro) ou, sem nenhum, para o canhão
    if (g.phase === 'playing') {
      const target = mostDangerous(g) ?? g.cannon;
      onLook?.(layout.arena.x + target.x, layout.arena.y + target.y);
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas ref={canvas} style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: phase === 'playing' ? 'none' : 'default' }} />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.baseDamage, RULES.herDamage)}</Text>
              <Keys lines={[t.keys.aim, t.keys.fire, common.keys.pause]} />
              <Text style={panel.hint}>{best.current > 0 ? common.record(best.current) : t.noRecord}</Text>
              <PanelButtons primary={common.start} onPrimary={start} onExit={onExit} />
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
              <Text style={panel.title}>{common.gameOver}</Text>
              <Text style={panel.mode}>{t.fell(result.wave)}</Text>
              <Text style={panel.score}>{POINTS[lang](result.score)}</Text>
              <Text style={panel.body}>{t.summary(result.kills, Math.max(1, result.bestChain), result.accuracy)}</Text>
              <Text style={panel.body}>{t.hits(result.baseHits, characterName, result.herHits)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const defesaDeBase: MiniGame = {
  id: 'defesa-de-base',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: DefesaDeBase,
};
