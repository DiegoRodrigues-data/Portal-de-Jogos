// Forca dos Balões: a Lumi segura um buquê de balões e cada letra errada estoura um. As
// regras estão em engine.ts, o desenho em render.ts, as palavras em words.ts; aqui ficam o
// laço, o teclado, o toque/mouse (o teclado da tela, desenhado no canvas) e os painéis.
// Três jogos no portal, um por língua das palavras: Forca (português), Forca em Inglês e
// Forca em Espanhol. O painel fica sempre no idioma do portal.
import { ComponentType, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from '../shared/ui';

import { isTouch, localPoint, renderRatio } from '../core/device';
import { mapLocalized, type Lang } from '../core/i18n';
import { useLang } from '../core/lang';
import { Sfx } from '../shared/audio/player';
import { useGameAudio } from '../shared/audio/useGameAudio';
import { makeStars } from '../shared/draw';
import { arenaLayout } from '../shared/layout';
import { loadBest, saveBest, useFrameLoop, useGameKeys } from '../shared/loop';
import { Keys, Panel, panel, PanelButtons } from '../shared/Panel';
import { COMMON, stripKeys } from '../shared/text';
import type { MiniGame, MiniGameProps } from '../types';
import {
  createGame,
  EngineEvent,
  Game,
  guess,
  keyAt,
  letterFromKey,
  onPause,
  Phase,
  RULES,
  sceneLayout,
  startMatch,
  step,
  togglePause,
} from './engine';
import { draw } from './render';
import { TEXT } from './text';
import { CATEGORIES, wordsFor } from './words';

const MODE = 'hangman';
const SOUNDS: Partial<Record<EngineEvent['kind'], Sfx>> = {
  start: 'largada',
  right: 'coleta',
  wrong: 'estouro',
  repeat: 'trava',
  word: 'combo',
  over: 'perdeu',
};
// Tab pausa na partida: como tecla "segurada", o navegador não troca o foco
const HELD = { Tab: 'tab' } as const;
type Held = { tab: boolean };

type Result = { words: number; score: number; level: number; word: string; record: boolean };

/** O jogo com as palavras de `wordLang`; `bestKey` guarda o recorde de cada versão. */
function makeForca(wordLang: Lang, bestKey: string): ComponentType<MiniGameProps> {
  return function Forca(props: MiniGameProps) {
    return <ForcaGame {...props} wordLang={wordLang} bestKey={bestKey} />;
  };
}

function ForcaGame({
  width,
  height,
  character,
  characterName,
  onEvent,
  onPhase,
  onLook,
  onExit,
  onGesture,
  age,
  wordLang,
  bestKey,
}: MiniGameProps & { wordLang: Lang; bestKey: string }) {
  const lang = useLang();
  const t = TEXT[lang];
  const touch = isTouch();
  const common = COMMON[lang];
  const herX = character.x + character.width / 2;
  const layout = useMemo(() => arenaLayout(width, height, character), [width, height, character]);
  const scene = useMemo(() => sceneLayout(layout), [layout]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Game | null>(null);
  game.current ??= createGame();
  const stars = useRef(makeStars(140));
  const held = useRef<Held>({ tab: false });
  const best = useRef(loadBest(bestKey));
  // letras certas e erradas da partida e palavras sem erro, para a telemetria
  const tally = useRef({ right: 0, wrong: 0, clean: 0 });
  const hover = useRef<{ letter: string | null; pause: boolean }>({ letter: null, pause: false });
  const [phase, setPhase] = useState<Phase>('start');
  const audio = useGameAudio('enigma', phase, onEvent, SOUNDS);
  const [result, setResult] = useState<Result>({ words: 0, score: 0, level: 1, word: '', record: false });

  useEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = renderRatio();
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
  }, [width, height]);

  useEffect(() => onPhase?.(phase), [phase, onPhase]);

  const start = useCallback(() => {
    const g = game.current!;
    // palavras da faixa etária de quem joga (7–8 anos: curtas; 9–10: maiores)
    startMatch(g, wordsFor(wordLang, age));
    tally.current = { right: 0, wrong: 0, clean: 0 };
    setPhase(g.phase);
    onEvent('start', { mode: MODE, score: 0 });
  }, [wordLang, age, onEvent]);

  // useGameKeys só passa o código físico, que não dá a letra fora do QWERTY nem a tecla Ç
  // ou Ñ: este ouvinte, registrado antes do dele, guarda o caractere da mesma tecla
  const typed = useRef<string | null>(null);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      typed.current = e.ctrlKey || e.metaKey ? null : letterFromKey(e.key, e.code);
    };
    window.addEventListener('keydown', down, true);
    return () => window.removeEventListener('keydown', down, true);
  }, []);

  useGameKeys<Held>(
    HELD,
    held,
    (code) => {
      const g = game.current!;
      if (code === 'Escape') {
        onExit();
      } else if (code === 'Tab' || (code === 'KeyP' && g.phase === 'paused')) {
        togglePause(g);
      } else if (
        (code === 'KeyR' && g.phase === 'over') ||
        (code === 'Enter' && (g.phase === 'start' || g.phase === 'over'))
      ) {
        start();
      } else if (g.phase === 'playing' && typed.current) {
        guess(g, typed.current);
      }
    },
    () => {
      if (game.current?.phase === 'playing') {
        togglePause(game.current);
      }
    },
    // na partida M é letra; fora dela, o som
    () => game.current?.phase === 'playing',
  );

  const handle = (e: EngineEvent) => {
    const g = game.current!;
    const info = { mode: MODE, score: g.score, result: t.words(g.words) };
    switch (e.kind) {
      case 'right':
        // cada letra certa é um acerto; a que completa a palavra chega como 'word'
        tally.current.right += 1;
        onGesture?.('nod');
        audio.onEvent('hit', info);
        break;
      case 'wrong':
        tally.current.wrong += 1;
        onGesture?.('shake');
        audio.onEvent('missed', info);
        break;
      case 'word':
        tally.current.right += 1;
        onGesture?.('celebrate');
        audio.onEvent('hit', info);
        if (e.clean) {
          tally.current.clean += 1;
          audio.onEvent('combo', info);
        }
        break;
      case 'levelUp':
        audio.onEvent('levelUp', info);
        break;
      case 'over': {
        const record = g.words > best.current;
        if (record) {
          best.current = g.words;
          saveBest(bestKey, g.words);
        }
        setResult({ words: g.words, score: g.score, level: g.level, word: e.word, record });
        const { right, wrong, clean } = tally.current;
        audio.onEvent(record ? 'record' : 'over', {
          ...info,
          metrics: {
            level: g.level,
            words: g.words,
            rightLetters: right,
            wrongLetters: wrong,
            cleanWords: clean,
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
      draw(ctx, g, {
        stars: stars.current,
        best: best.current,
        width,
        height,
        layout,
        scene,
        hover: hover.current.letter,
        hoverPause: hover.current.pause,
        categories: CATEGORIES[lang],
        t: touch ? { ...t, pauseButton: stripKeys(t.pauseButton) } : t,
        common,
      });
    }
    if (g.phase === 'playing') {
      // olha para o balão que acabou de estourar; senão, para a palavra
      const pop = g.pops[g.pops.length - 1];
      const at = pop
        ? scene.balloons[pop.index]
        : { x: scene.wordRow.x + scene.wordRow.width / 2, y: scene.wordRow.y + scene.wordRow.height / 2 };
      onLook?.(layout.arena.x + at.x, at.y);
    }
  });

  const pointer = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const p = localPoint(e, width, height);
    const x = p.x - layout.arena.x;
    return { letter: keyAt(scene, x, p.y), pause: onPause(scene, x, p.y) };
  };
  const name = t.names[wordLang];
  const wordsIn = t.wordsIn[wordLang];

  return (
    <View style={StyleSheet.absoluteFill}>
      <canvas
        ref={canvas}
        onPointerMove={(e) => {
          hover.current = pointer(e);
        }}
        onPointerLeave={() => {
          hover.current = { letter: null, pause: false };
        }}
        onPointerDown={(e) => {
          const g = game.current!;
          const hit = pointer(e);
          // no toque, a tecla não fica acesa depois que o dedo sai
          hover.current = touch ? { letter: null, pause: false } : hit;
          if (hit.pause) {
            togglePause(g);
          } else if (hit.letter) {
            guess(g, hit.letter);
          }
        }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          cursor: phase === 'playing' ? 'pointer' : 'default',
        }}
      />
      {phase !== 'playing' && (
        <Panel width={width} herX={herX}>
          {phase === 'start' && (
            <>
              <Text style={panel.title}>{name}</Text>
              <Text style={panel.body}>{t.goal(characterName, RULES.balloons)}</Text>
              {wordsIn !== '' && <Text style={panel.mode}>{wordsIn}</Text>}
              <Keys lines={[t.keys.letters, t.keys.pause, t.keys.note]} />
              <Text style={panel.hint}>
                {best.current > 0 ? common.record(t.words(best.current)) : t.noRecord}
              </Text>
              <PanelButtons primary={common.startEnter} onPrimary={start} onExit={onExit} />
            </>
          )}
          {phase === 'paused' && (
            <>
              <Text style={panel.title}>{common.paused}</Text>
              <Text style={panel.body}>{touch ? common.pausedHint : t.pausedHint}</Text>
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
              <Text style={panel.mode}>{t.wordWas(result.word)}</Text>
              <Text style={panel.score}>{t.words(result.words)}</Text>
              <Text style={panel.body}>{t.stats(result.score, result.level)}</Text>
              <Text style={panel.body}>
                {result.record ? common.newRecord : common.record(t.words(best.current))}
              </Text>
              <PanelButtons primary={t.again} onPrimary={start} onExit={onExit} />
            </>
          )}
        </Panel>
      )}
    </View>
  );
}

const names = (wordLang: Lang) => mapLocalized(TEXT, (t) => t.names[wordLang]);
// sem botões de toque: as letras se tocam no teclado desenhado na tela (em pé, em ordem alfabética)
const shared = { directsHer: true, orientation: 'any', pauseKey: 'Tab' } as const;

export const forca: MiniGame = {
  id: 'forca',
  name: names('pt-BR'),
  Component: makeForca('pt-BR', 'forca:palavras'),
  ...shared,
};
export const forcaIngles: MiniGame = {
  id: 'forca-ingles',
  name: names('en'),
  Component: makeForca('en', 'forca-ingles:palavras'),
  ...shared,
};
export const forcaEspanhol: MiniGame = {
  id: 'forca-espanhol',
  name: names('es'),
  Component: makeForca('es', 'forca-espanhol:palavras'),
  ...shared,
};
