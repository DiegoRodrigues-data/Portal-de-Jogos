// Motor de aprendizagem, comum a todos os jogos de conteúdo (puro, testado em
// engine.test.ts). Numa partida:
// - NÍVEL que se ajusta: 3 acertos de primeira seguidos sobem um nível; 2 erros
//   seguidos descem (a criança fica perto de 80 % de acerto).
// - REVISÃO ESPAÇADA (Leitner): item errado volta 3 itens depois e de novo na próxima
//   partida; item certo volta depois de 1, 3, 7 e 21 dias.
// - INTERCALAÇÃO: a partir do nível 2, 1 em cada 4 itens é de um nível já vencido.
// - DICAS EM DEGRAUS: 1 aponta, 2 tira opções erradas, 3 mostra a resposta. Não tiram ponto.
// - RETORNO: errou, explica e deixa tentar de novo; errou duas vezes, mostra e segue.
import type { GenContext, Item, ItemOutcome, LearnGameDef } from './types';

const DAY = 86_400_000;
/** Intervalo de cada caixa da revisão (caixa 0 = errou). */
export const BOX_INTERVAL = [10 * 60_000, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
export const MAX_REVIEW = 60;

export type ReviewCard = { item: Item; box: number; due: number };
/** `updatedAt`: quando foi gravada (para sincronizar entre aparelhos; vale a mais nova). */
export type GameMemory = { level: number; review: ReviewCard[]; plays: number; updatedAt?: number };

/** Onde o motor guarda o nível e a revisão de cada jogo (localStorage no portal, memória nos testes). */
export interface LearnStore {
  load(gameId: string): GameMemory | null;
  save(gameId: string, memory: GameMemory): void;
}

export function memoryStore(): LearnStore & { data: Map<string, GameMemory> } {
  const data = new Map<string, GameMemory>();
  return { data, load: (id) => data.get(id) ?? null, save: (id, m) => void data.set(id, structuredClone(m)) };
}

/** Nível inicial pela idade, para a primeira partida (depois vale o que a criança alcançou). */
export function startLevel(def: LearnGameDef, age: number, ages: [number, number]) {
  const span = Math.max(1, ages[1] - ages[0]);
  const t = Math.max(0, Math.min(1, (age - ages[0]) / span));
  return Math.max(1, Math.min(def.levels, 1 + Math.floor(t * (def.levels - 1) * 0.5)));
}

export type AnswerResult = {
  /** Acabou este item (acertou, ou errou de novo e a resposta foi mostrada). */
  done: boolean;
  correct: boolean;
  /** Mostrar a resposta certa (errou duas vezes). */
  reveal: boolean;
  levelChange: -1 | 0 | 1;
};

type Current = {
  item: Item;
  level: number;
  shownAt: number;
  firstAnswerMs: number | null;
  tries: number;
  hints: number;
  error: string | null;
  fromReview: boolean;
};

export class LearnRun {
  readonly rounds: number;
  level: number;
  readonly results: ItemOutcome[] = [];
  private current: Current | null = null;
  private memory: GameMemory;
  private streak = 0;
  private misses = 0;
  private levelsSeen: number[] = [];
  private requeue: { item: Item; at: number }[] = [];
  private used = new Set<string>();
  private served = 0;

  constructor(
    private readonly def: LearnGameDef,
    private readonly opts: {
      rng: () => number;
      store: LearnStore;
      now: () => number;
      age: number;
      ages: [number, number];
      name?: string;
    },
  ) {
    this.rounds = def.rounds ?? 8;
    this.memory = opts.store.load(def.id) ?? {
      level: startLevel(def, opts.age, opts.ages),
      review: [],
      plays: 0,
    };
    this.level = Math.max(1, Math.min(def.levels, this.memory.level));
  }

  get index() {
    return this.served;
  }
  get item() {
    return this.current?.item ?? null;
  }
  get hints() {
    return this.current?.hints ?? 0;
  }
  get finished() {
    return this.served >= this.rounds && (!this.current || this.results.length >= this.served);
  }

  /** Próximo item, ou null quando a partida acabou. */
  next(): Item | null {
    if (this.served >= this.rounds) {
      return null;
    }
    const now = this.opts.now();
    let item: Item | null = null;
    let level = this.level;
    let fromReview = false;
    // 1) item errado nesta partida, 3 itens depois
    const again = this.requeue.findIndex((r) => r.at <= this.served);
    if (again >= 0) {
      item = this.requeue.splice(again, 1)[0].item;
      fromReview = true;
    }
    // 2) revisão vencida de outra partida (no máximo 1 a cada 3 itens)
    if (!item && this.served % 3 === 1) {
      const due = this.memory.review
        .filter((c) => c.due <= now && !this.used.has(c.item.key))
        .sort((a, b) => a.due - b.due)[0];
      if (due) {
        item = due.item;
        fromReview = true;
      }
    }
    // 3) intercalação: um nível já vencido de vez em quando
    if (!item && this.level >= 2 && this.served % 4 === 3) {
      level = 1 + Math.floor(this.opts.rng() * (this.level - 1));
    }
    if (!item) {
      const ctx: GenContext = { age: this.opts.age, used: this.used, name: this.opts.name };
      for (let i = 0; i < 12; i++) {
        item = this.def.generate(level, this.opts.rng, ctx);
        if (!this.used.has(item.key)) {
          break;
        }
      }
    }
    this.used.add(item!.key);
    this.current = {
      item: item!,
      level,
      shownAt: now,
      firstAnswerMs: null,
      tries: 0,
      hints: 0,
      error: null,
      fromReview,
    };
    this.served++;
    this.levelsSeen.push(level);
    return item;
  }

  /** Pede uma dica: devolve o degrau (1, 2 ou 3). */
  hint(): 1 | 2 | 3 {
    const c = this.current;
    if (!c) {
      return 1;
    }
    c.hints = Math.min(3, c.hints + 1);
    return c.hints as 1 | 2 | 3;
  }

  /** Responde o item atual. `error` = erro típico revelado pela resposta errada. */
  answer(correct: boolean, error?: string | null): AnswerResult {
    const c = this.current;
    if (!c) {
      return { done: true, correct, reveal: false, levelChange: 0 };
    }
    if (c.firstAnswerMs === null) {
      c.firstAnswerMs = this.opts.now() - c.shownAt;
    }
    c.tries++;
    if (!correct && c.error === null) {
      c.error = error ?? null;
    }
    // acerto na segunda tentativa encerra o item; errar duas vezes revela a resposta
    if (!correct && c.tries < 2) {
      return { done: false, correct: false, reveal: false, levelChange: 0 };
    }
    return this.finish(correct && c.tries === 1, !correct);
  }

  /** Itens sem certo/errado (respiração) ou concluídos pelo próprio molde. */
  complete(correct: boolean, info: { tries?: number; error?: string | null } = {}): AnswerResult {
    const c = this.current;
    if (c) {
      if (c.firstAnswerMs === null) {
        c.firstAnswerMs = this.opts.now() - c.shownAt;
      }
      c.tries = Math.max(1, info.tries ?? c.tries);
      if (!correct && c.error === null) {
        c.error = info.error ?? null;
      }
    }
    return this.finish(correct, false);
  }

  private finish(firstTry: boolean, reveal: boolean): AnswerResult {
    const c = this.current!;
    this.current = null;
    const clean = firstTry && c.hints === 0;
    this.results.push({
      objective: c.item.objective,
      item: c.item.key,
      correct: firstTry,
      tries: Math.max(1, c.tries),
      ms: Math.round(c.firstAnswerMs ?? 0),
      hints: c.hints,
      error: firstTry ? null : c.error,
    });
    this.schedule(c.item, clean);
    if (!firstTry && !c.fromReview) {
      this.requeue.push({ item: c.item, at: this.served + 2 });
    }
    let levelChange: -1 | 0 | 1 = 0;
    if (clean) {
      this.streak++;
      this.misses = 0;
      if (this.streak >= 3 && this.level < this.def.levels) {
        this.level++;
        this.streak = 0;
        levelChange = 1;
      }
    } else {
      this.streak = 0;
      if (!firstTry) {
        this.misses++;
        if (this.misses >= 2 && this.level > 1) {
          this.level--;
          this.misses = 0;
          levelChange = -1;
        }
      }
    }
    return { done: true, correct: firstTry, reveal, levelChange };
  }

  private schedule(item: Item, clean: boolean) {
    const now = this.opts.now();
    const review = this.memory.review.filter((c) => c.item.key !== item.key);
    const prev = this.memory.review.find((c) => c.item.key === item.key);
    const box = clean ? Math.min(BOX_INTERVAL.length, (prev?.box ?? 0) + 1) : 0;
    if (box < BOX_INTERVAL.length) {
      review.push({ item, box, due: now + BOX_INTERVAL[box] });
    }
    // guarda os mais urgentes
    this.memory.review = review.sort((a, b) => a.box - b.box || a.due - b.due).slice(0, MAX_REVIEW);
  }

  /** Pontuação de aprendizagem da partida (0..100): acertos de primeira sem dica (65 %) e nível alcançado (35 %). */
  score(): number {
    const n = this.results.length;
    if (n === 0) {
      return 0;
    }
    const clean = this.results.filter((r) => r.correct && r.hints === 0).length / n;
    const avg = this.levelsSeen.reduce((a, b) => a + b, 0) / Math.max(1, this.levelsSeen.length);
    const progress = this.def.levels > 1 ? (avg - 1) / (this.def.levels - 1) : 1;
    return Math.round(100 * (0.65 * clean + 0.35 * progress));
  }

  /** Grava o nível e a revisão para a próxima partida. */
  save() {
    this.memory.level = this.level;
    this.memory.plays++;
    this.opts.store.save(this.def.id, this.memory);
  }
}

/** Quantos itens de revisão estão vencidos num jogo (para a missão do dia). */
export function dueReviews(store: LearnStore, gameId: string, now: number): number {
  return store.load(gameId)?.review.filter((c) => c.due <= now).length ?? 0;
}
