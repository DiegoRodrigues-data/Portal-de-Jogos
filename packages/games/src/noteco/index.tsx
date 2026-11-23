// NotEco: corrida contra o tempo pelo alfabeto. Pilote o foguete de A até a última
// letra, passando em ordem pelas letras, sem bater nos obstáculos. A física e as
// regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado (e
// os botões de toque, que apertam as mesmas teclas), o registro dos tempos e os
// painéis (início, pausa, chegada). O estado do jogo vive numa ref e o React só
// re-renderiza quando a fase muda.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, renderRatio } from '../core/device';
import type { GameEvent } from '../core/signals';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadResults, recordResult, Results, useFrameLoop, useGameKeys } from '../shared/loop';
import { Sfx, useGameAudio } from '../shared/audio/useGameAudio';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { formatTime, newSeed } from '../shared/random';
import { TOUCH } from '../host/TouchControls';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import { Box, createGame, EngineEvent, Game, Input, letter, Phase, resizeGame, RULES, startMatch, step, togglePause, totalTime } from './engine';
import { draw } from './render';
import { TEXT } from './text';

// um recorde por tamanho de percurso: mudar RULES.points não mistura os tempos
const RESULTS_KEY = `noteco:${RULES.points}-pontos`;
const MODE = 'race';

const HELD: Record<string, keyof Input> = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'brake',
  ArrowDown: 'brake',
};

const NO_INPUT: Input = { left: false, right: false, thrust: false, brake: false };

/**
 * Onde ficam os botões de toque (os dois cantos de baixo), em pixels da arena, para o
 * percurso não pôr letras embaixo deles. Segue o tamanho de host/TouchControls (botão
 * de 56 a 76 px da tela, dois por fileira, 14 px da borda e 12 entre eles).
 */
function touchZones(width: number, height: number, scale: number, arenaX: number): Box[] {
  if (!isTouch()) {
    return [];
  }
  const size = Math.max(56, Math.min(76, Math.min(width, height) * scale * 0.17));
  const w = (14 + size * 2 + 12) / scale;
  const h = (14 + size) / scale;
  return [
    { x: -arenaX, y: height - h, width: w, height: h },
    { x: width - arenaX - w, y: height - h, width: w, height: h },
  ];
}

type Result = { total: number; penalty: number; collisions: number; splits: number[]; record: boolean };

// efeitos sonoros dos eventos do motor (a música e as vinhetas vêm de useGameAudio)
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { go: 'largada', checkpoint: 'coleta', crash: 'explosao' };

function NotEco({ width, height, character, characterName, onEvent, onPhase, onLook, onExit }: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  // a tela inteira; ela faz parte da cena (parede) e o placar fica no canto oposto ao dela
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const scale = useContext(HostScaleContext);
  const controls = useMemo(() => touchZones(width, height, scale, layout.arena.x), [width, height, scale, layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, layout.her, layout.hudBox, controls);
  const input = useRef<Input>({ ...NO_INPUT });
  const stars = useRef(makeStars(140));
  const seed = useRef(0);
  const clock = useRef(0);
  const [results, setResults] = useState<Results>(() => loadResults(RESULTS_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ total: 0, penalty: 0, collisions: 0, splits: [], record: false });

  // a janela cresce depois de o jogo montar: acompanha o tamanho dela e onde ela está
  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, layout.her, layout.hudBox, controls);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, controls]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  // percurso novo (semente nova) ou o mesmo de antes
  const start = useCallback(
    (same: boolean) => {
      const g = game.current!;
      if (!same || seed.current === 0) {
        seed.current = newSeed();
      }
      startMatch(g, seed.current);
      input.current = { ...NO_INPUT };
      setPhase(g.phase);
      onEvent('start', { mode: MODE, score: 0 });
    },
    [onEvent],
  );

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
      } else if (code === 'Enter' && (g.phase === 'start' || g.phase === 'over')) {
        start(false);
      } else if (code === 'KeyR' && g.phase === 'over') {
        start(true);
      }
    },
    () => {
      const g = game.current;
      if (g && (g.phase === 'playing' || g.phase === 'countdown')) {
        togglePause(g);
      }
    },
  );

  const report = (event: GameEvent, result?: string) => audio.onEvent(event, { mode: MODE, score: game.current!.reached, result });
  const handle = (e: EngineEvent) => {
    const g = game.current!;
    switch (e.kind) {
      case 'checkpoint':
        report('hit');
        break;
      case 'crash':
        report('lifeLost');
        break;
      case 'finish': {
        const saved = recordResult(RESULTS_KEY, e.total, true);
        setResults(saved.results);
        setResult({ total: e.total, penalty: g.penalty, collisions: g.collisions, splits: [...g.splits], record: saved.record });
        audio.onEvent(saved.record ? 'record' : 'win', {
          mode: MODE,
          score: g.reached,
          result: formatTime(e.total),
          metrics: { collisions: g.collisions, penaltySeconds: g.penalty, flightSeconds: Math.round(g.time * 10) / 10, letters: g.reached },
        });
        break;
      }
      default:
        break;
    }
  };

  // um passo e um desenho por quadro
  useFrameLoop((dt) => {
    const g = game.current!;
    clock.current += Math.min(dt, 0.05);
    step(g, input.current, dt);
    for (const e of g.events) {
      audio.engine(e.kind);
      handle(e);
    }
    g.events.length = 0;
    audio.thrust(g.phase === 'playing' && g.ship.thrusting);
    if (g.phase !== phase) {
      setPhase(g.phase);
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      const dpr = canvas.current!.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, g, { stars: stars.current, best: results.best, layout, width, height, clock: clock.current, t, common });
    }
    // ela acompanha o foguete com o olhar (coordenadas da janela)
    if (g.phase === 'playing' || g.phase === 'countdown') {
      onLook?.(layout.arena.x + g.ship.x, layout.arena.y + g.ship.y);
    }
  });

  const g = game.current;
  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        style={{ position: 'absolute', left: 0, top: 0, width, height, cursor: phase === 'playing' || phase === 'countdown' ? 'none' : 'default' }}
      />
      {(phase === 'start' || phase === 'paused' || phase === 'over') && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{t.name}</Text>
              <Text style={panel.body}>{t.goal(letter(RULES.points - 1), RULES.penalty, characterName)}</Text>
              <Keys lines={[common.keys.thrust, common.keys.turn, t.brakeKey, common.keys.pause]} />
              <Text style={panel.hint}>{results.best !== null ? common.record(formatTime(results.best)) : t.noRecord}</Text>
              <PanelButtons primary={common.startEnter} onPrimary={() => start(false)} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{t.progress(formatTime(totalTime(g)), g.reached, g.points.length)}</Text>
              <Text style={panel.body}>{common.pausedHint}</Text>
              <PanelButtons primary={common.resume} onPrimary={() => togglePause(game.current!)} onExit={onExit} />
            </>
          )}
          {phase === 'over' && (
            <>
              <Text style={panel.title}>{t.finished}</Text>
              <Text style={panel.score}>{formatTime(result.total)}</Text>
              <Text style={panel.body}>{t.collisions(result.collisions, result.penalty)}</Text>
              <Keys lines={result.splits.map((s, i) => `${letter(i)}→${letter(i + 1)}  ${formatTime(s)}`)} />
              <Text style={panel.mode}>{result.record ? common.newRecord : common.record(results.best !== null ? formatTime(results.best) : '—')}</Text>
              {results.recent.length > 1 && <Text style={panel.hint}>{common.recent(results.recent.map(formatTime).join(' · '))}</Text>}
              <PanelButtons
                primary={t.newCourse}
                onPrimary={() => start(false)}
                onExit={onExit}
                more={[{ label: t.replayCourse, onPress: () => start(true) }]}
              />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const notEco: MiniGame = {
  id: 'noteco',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: NotEco,
  // polegar esquerdo gira, o direito freia e acelera
  touch: { left: [TOUCH.left, TOUCH.right], right: [TOUCH.down, TOUCH.up] },
  orientation: 'landscape',
};
