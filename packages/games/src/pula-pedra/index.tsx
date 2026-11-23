// Pula-Pedra: o Guará atravessa o riacho pulando de pedra em pedra no tempo da música. As
// regras estão em engine.ts, o desenho em render.ts; aqui ficam o laço, o teclado, o
// toque e os painéis. O Guará é desenhado pulando no riacho (com a arte dele, `portrait`),
// por isso o do canto fica escondido durante o jogo.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized } from '../core/i18n';
import { useLang } from '../core/lang';
import type { Expression } from '../core/mascot';
import { ageTuning } from '../shared/age';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { HostScaleContext, Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  HUD_BOX,
  jump,
  Phase,
  portalBar,
  resizeGame,
  RULES,
  startMatch,
  step,
  tapAt,
  togglePause,
} from './engine';
import { draw, GuaraArt } from './render';
import { TEXT } from './text';

const BEST_KEY = 'pula-pedra:melhor';
const MODE = 'rhythm';
const NO_HELD: Record<string, never> = {};
const JUMP_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD']);
const FACES: Expression[] = ['neutral', 'joy', 'surprise', 'celebrate'];
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = { hop: 'pulo', wait: 'raspao', cross: 'pouso' };

type Result = { score: number; crossings: number; hops: number; record: boolean };

function PulaPedra({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onExit,
  onPlaceHer,
  portrait,
  age,
}: MiniGameProps) {
  const lang = useLang();
  const t = TEXT[lang];
  const common = COMMON[lang];
  const scale = useContext(HostScaleContext);
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const holes = useMemo(
    () => [HUD_BOX, portalBar(width, height, layout.arena.x, scale)],
    [width, height, layout, scale],
  );
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame(layout.arena.width, layout.arena.height, holes, ageTuning(age));
  const stars = useRef(makeStars(120));
  const held = useRef(NO_HELD);
  const art = useRef<GuaraArt>({});
  const best = useRef(loadBest(BEST_KEY));
  const [phase, setPhase] = useState<Phase>('start');
  // a música marca a hora de pular: o motor conta as batidas dela (RULES.beat)
  const audio = useGameAudio('gravidade', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ score: 0, crossings: 0, hops: 0, record: false });

  // o Guará pula no riacho: o do canto sai de cena (volta sozinho quando o jogo fecha)
  useEffect(() => {
    onPlaceHer?.(null);
  }, [onPlaceHer]);

  useEffect(() => {
    if (!portrait) {
      return;
    }
    for (const face of FACES) {
      const img = new Image();
      img.src = portrait(face).url;
      art.current[face] = img;
    }
    // a arte do mascote não muda durante o jogo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    resizeGame(game.current!, layout.arena.width, layout.arena.height, holes);
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height, layout, holes]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    g.tuning = ageTuning(age); // 4 e 5 anos: um pulo a cada duas batidas, janela maior, pedras maiores
    startMatch(g);
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [onEvent, age]);

  useGameKeys(
    NO_HELD,
    held,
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
      } else if (JUMP_KEYS.has(code)) {
        jump(g);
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
      case 'hop':
        audio.onEvent('hit', info);
        break;
      case 'wait':
        audio.onEvent('missed', info);
        break;
      case 'cross':
        audio.onEvent('combo', info);
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'timeUp': {
        const record = g.score > best.current;
        if (record) {
          best.current = g.score;
          saveBest(BEST_KEY, g.score);
        }
        setResult({ score: g.score, crossings: g.crossings, hops: g.hops, record });
        audio.onEvent(record ? 'record' : 'win', {
          ...info,
          metrics: {
            level: g.level,
            crossings: g.crossings,
            hops: g.hops,
            perfects: g.perfects,
            waits: g.waits,
            // erro de tempo médio dos pulos, em ms
            offsetMs: g.hops > 0 ? Math.round((1000 * g.offsetSum) / g.hops) : 0,
          },
        });
        break;
      }
    }
  };

  useFrameLoop((dt) => {
    const g = game.current!;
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
      draw(ctx, g, { stars: stars.current, best: best.current, width, height, layout, art: art.current });
    }
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.button !== 0) {
            return;
          }
          const p = localPoint(e, width, height);
          tapAt(
            game.current!,
            p.x - layout.arena.x,
            p.y - layout.arena.y,
            e.pointerType === 'mouse' ? RULES.aimSlack : RULES.touchSlack,
          );
        }}
        style={{ position: 'absolute', left: 0, top: 0, width, height, touchAction: 'none' }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>🪨 {t.name}</Text>
              <Text style={panel.body}>{t.goal(characterName)}</Text>
              {isTouch() ? (
                <Text style={panel.hint}>{t.touch}</Text>
              ) : (
                <Keys lines={[t.keys.jump, common.keys.pause]} />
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
              <Text style={panel.score}>⭐ {t.points(result.score)}</Text>
              <Text style={panel.body}>{t.stats(result.crossings, result.hops)}</Text>
              <Text style={panel.body}>{result.record ? common.newRecord : common.record(best.current)}</Text>
              <PanelButtons primary={common.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

export const pulaPedra: MiniGame = {
  id: 'pula-pedra',
  name: mapLocalized(TEXT, (t) => t.name),
  Component: PulaPedra,
  // o Guará do jogo é o que pula no riacho: o portal não anima o do canto (escondido)
  directsHer: true,
  // toca direto na pedra; em pé, o riacho é mais comprido e cabem mais pedras
  orientation: 'any',
};
