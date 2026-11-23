// Contrato dos jogos de conteúdo. Um jogo é só dados + um gerador de itens: escolhe um
// MOLDE (tocar na resposta, ordenar, parear, montar, digitar, traçar, tocar no ritmo,
// programar o robô, separar, sudoku, pintar, respirar, estátua) e devolve itens com
// VISUAIS prontos (contagem, numeral, relógio, fração, reta, moedas, mapa...). O motor
// (engine.ts) cuida do nível, da revisão espaçada, das dicas e da telemetria por item.

// ------------------------------------------------------------------ visuais

export type ShapeName =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'rectangle'
  | 'star'
  | 'heart'
  | 'hexagon'
  | 'pentagon'
  | 'oval'
  | 'diamond';

export type Visual =
  /** Vários emoji iguais para contar (`scatter` espalha sem sobrepor, `dice` como no dado, `flash` some depois de `flashMs` do item). */
  | {
      kind: 'emojis';
      emoji: string;
      count: number;
      layout?: 'scatter' | 'row' | 'grid' | 'dice';
      seed?: number;
    }
  /** Texto, numeral ou emoji grande. */
  | { kind: 'big'; text: string; color?: string; font?: 'display' | 'school' }
  /** Quadro de dez (ou de vinte) com `filled` casas cheias. */
  | { kind: 'tenframe'; filled: number; size?: 10 | 20; emoji?: string }
  | { kind: 'clock'; h: number; m: number }
  | { kind: 'fraction'; num: number; den: number; shape?: 'pie' | 'bar'; color?: string }
  /** Reta numérica; `point` marca a posição pedida com "?", `jumps` desenha saltos. */
  | {
      kind: 'numberline';
      min: number;
      max: number;
      step?: number;
      labels?: number[];
      point?: number;
      jumps?: { from: number; to: number }[];
      marks?: { at: number; label: string }[];
    }
  /** Moedas e cédulas do real, em centavos (5, 10, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000). */
  | { kind: 'coins'; cents: number[] }
  | {
      kind: 'shape';
      shape: ShapeName;
      color?: string;
      size?: 'sm' | 'md' | 'lg';
      rotate?: number;
      outline?: boolean;
    }
  /** Gráfico de colunas simples (rótulo pode ser emoji). */
  | { kind: 'bars'; bars: { label: string; value: number }[]; max?: number; pictogram?: string }
  /** Balança de dois pratos; `tilt` -1 pende para a esquerda, 1 para a direita. */
  | { kind: 'balance'; left: string; right: string; tilt: -1 | 0 | 1 }
  | { kind: 'angle'; deg: number }
  /** Tabuleiro de xadrez: 8 linhas de 8 caracteres (FEN expandido: K Q R B N P / k q r b n p / . vazio), de cima (8ª fileira) para baixo. */
  | { kind: 'chess'; rows: string[]; highlight?: string[] }
  /** Malha com coordenadas (colunas A, B, C... e linhas 1, 2, 3...) e marcas. */
  | {
      kind: 'coords';
      cols: number;
      rows: number;
      marks: { c: number; r: number; text: string }[];
      path?: [number, number][];
    }
  /** Mapa do Brasil em ladrilhos (um por estado), com estados destacados. */
  | { kind: 'map'; highlight?: string[]; labels?: 'uf' | 'none'; regions?: boolean }
  /** Sequência (padrão) com uma casa faltando (`missing`, mostra "?"). Itens: emoji, ou cor `#rrggbb`, ou `shape:color` (ex.: "circle:#e03131"). */
  | { kind: 'pattern'; items: string[]; missing?: number }
  /** Cena com emoji posicionados (x, y em 0..100; s = tamanho relativo, 1 = normal). */
  | {
      kind: 'scene';
      items: { e: string; x: number; y: number; s?: number; flip?: boolean }[];
      ground?: boolean;
      sky?: 'day' | 'night';
    }
  /** Vários visuais lado a lado, com um separador opcional entre eles ("+", "=", "?"). */
  | { kind: 'row'; items: Visual[]; sep?: string[] };

/** Uma figura/opção: emoji, texto ou um visual. `error` diz qual engano revela quem escolhe esta opção errada. */
export type Option = { emoji?: string; text?: string; visual?: Visual; color?: string; error?: string };

// ------------------------------------------------------------------ itens (moldes)

export type ItemBase = {
  /** Identifica o item na telemetria e na revisão ("soma:3+4"). Igual para o mesmo conteúdo. */
  key: string;
  objective: string;
  /** Enunciado curto ("Quantas bolhas?"). */
  prompt: string;
  /** O que a narração fala (quando a voz estiver ligada); padrão: o enunciado. */
  say?: string;
  /** Estímulo principal. */
  visual?: Visual;
  /** O estímulo some depois deste tempo (subitização, memória). */
  flashMs?: number;
  /** Primeira dica (aponta o caminho). As outras são automáticas: tira opções erradas, depois mostra. */
  hint?: string;
  /** Explicação mostrada no erro e quando a resposta é revelada ("3 + 4 = 7"). */
  explain?: string;
};

export type ChoiceItem = ItemBase & { mold: 'choice'; options: Option[]; answer: number };
/** `pieces` na ordem certa; o jogo embaralha. */
export type OrderItem = ItemBase & { mold: 'order'; pieces: Option[] };
export type MatchItem = ItemBase & { mold: 'match'; pairs: [Option, Option][] };
/** Montar a resposta com fichas: `target` em ordem; `bank` = as fichas de `target` + distratores. */
export type BuildItem = ItemBase & { mold: 'build'; target: string[]; bank: string[] };
/** Digitar: `keyboard` escolhe o teclado da tela (`physical` = teclado do computador, digitação). */
export type TypeItem = ItemBase & {
  mold: 'type';
  answer: string;
  accept?: string[];
  keyboard: 'letters' | 'numbers' | 'physical';
};
/** Separar `things` nas caixas `bins` (`bin` = índice da caixa certa). */
export type SortItem = ItemBase & { mold: 'sort'; bins: Option[]; things: (Option & { bin: number })[] };
/** Traçar: cada traço é um caminho SVG numa caixa 0..100, na ordem e no sentido certos. */
export type TraceItem = ItemBase & { mold: 'trace'; strokes: string[]; label?: string };
/** Tocar: `count` toques (sílabas, quantidade) ou repetir o `rhythm` (instantes em ms). */
export type TapItem = ItemBase & { mold: 'tap'; count?: number; rhythm?: number[]; emoji?: string };
/** Programar o robô numa grade: chegar ao `goal` sem bater nas `walls`; `loops` libera o bloco "repetir 2×". */
export type RobotItem = ItemBase & {
  mold: 'robot';
  cols: number;
  rows: number;
  start: [number, number];
  /** Para onde o robô olha no começo: 0 = direita, 1 = baixo, 2 = esquerda, 3 = cima. */
  facing?: 0 | 1 | 2 | 3;
  goal: [number, number];
  walls: [number, number][];
  /** Comandos de giro (vira à direita/esquerda) em vez de setas absolutas. */
  turns?: boolean;
  loops?: boolean;
  maxBlocks?: number;
};
/** Sudoku 4×4 (ou 6×6) com figuras: `givens` = índice da figura ou null. */
export type SudokuItem = ItemBase & {
  mold: 'sudoku';
  size: 4 | 6;
  symbols: string[];
  givens: (number | null)[];
  solution: number[];
};
/** Pintar a malha igual ao `target` (índices de `palette`, -1 = em branco), copiando o modelo ou seguindo as coordenadas. */
export type PaintItem = ItemBase & {
  mold: 'paint';
  cols: number;
  rows: number;
  palette: string[];
  target: number[];
  show: 'model' | 'coords';
};
/** Respiração guiada (sem certo e errado). */
export type BreatheItem = ItemBase & { mold: 'breathe'; cycles: number; inMs: number; outMs: number };
/** Estátua: tocar enquanto a música toca, parar quando ela para. */
export type FreezeItem = ItemBase & { mold: 'freeze'; durationMs: number; stops: number };

export type Item =
  | ChoiceItem
  | OrderItem
  | MatchItem
  | BuildItem
  | TypeItem
  | SortItem
  | TraceItem
  | TapItem
  | RobotItem
  | SudokuItem
  | PaintItem
  | BreatheItem
  | FreezeItem;
export type Mold = Item['mold'];

// ------------------------------------------------------------------ jogo

export type GenContext = {
  /** Idade de quem joga (visitante ou criança). */
  age: number;
  /** Itens já usados nesta partida (para não repetir). */
  used: Set<string>;
  /** Primeiro nome de quem joga, em maiúsculas, quando há criança identificada (ex.: "ANA"). */
  name?: string;
};

export type LearnGameDef = {
  /** Mesmo id da ficha no catálogo (@portal/shared, catalog-learn). */
  id: string;
  name: string;
  /** Como se joga, em uma frase curta para a criança. */
  howTo: string;
  /** Níveis de dificuldade (1..levels). O motor sobe e desce sozinho. */
  levels: number;
  /** Itens por partida (padrão 8; partidas curtas para os menores). */
  rounds?: number;
  /** Mostra o relógio (só 8+; sempre há o modo sem tempo). */
  timed?: boolean;
  /** Fundo da cena. */
  scene?: 'cerrado' | 'sala' | 'ceu' | 'mar' | 'cidade';
  /** Gera um item do nível pedido. Deve ser puro dado o `rng`. */
  generate: (level: number, rng: () => number, ctx: GenContext) => Item;
};

/** Resultado de um item, como vai para a telemetria (igual a ItemResult do shared). */
export type ItemOutcome = {
  objective: string;
  item: string;
  correct: boolean;
  tries: number;
  ms: number;
  hints: number;
  error: string | null;
};
