// Motor do Desvio Infinito: a nave fica embaixo, num corredor em retrato, e
// fileiras de blocos descem cada vez mais rápido. TypeScript puro (sem React nem
// desenho), testado com node --test. O estado é mutado no lugar a cada passo, e a
// aleatoriedade chega por `rng` para os testes serem determinísticos.
//
// Regras: A/D movem a nave de lado (com aceleração, teto de velocidade e freio ao
// soltar), presa entre as paredes do corredor. Tocar um bloco encerra a partida. A
// distância (metros) cresce com o tempo e com a velocidade atual; atravessar uma
// faixa de bônus soma metros extras. A cada `levelEvery` metros a descida acelera,
// as fileiras ficam mais juntas, mais cheias e com passagens mais estreitas, até
// um teto. Toda fileira tem uma passagem livre larga o bastante para a nave e
// alcançável a partir da passagem anterior na velocidade lateral da nave.
//
// Tela inteira: o motor trabalha em coordenadas da arena (shared/layout.ts
// `arenaLayout`, a área de trabalho toda). O corredor ocupa a altura inteira e
// fica centrado na faixa entre o placar e ela (`corridorFor`), de modo que nada do
// jogo passa atrás dela nem sob o placar; as paredes são colunas de blocos que o
// desenho põe logo fora das bordas do corredor (`RULES.corridor.wall`), também
// fora dela e do placar. Fora do corredor o cenário do portal aparece normalmente.
//
// Unidades: posições em pixels da arena, mas os números de `RULES` estão numa
// unidade de referência (`u`) em que o corredor tem `refWidth` de largura; `g.unit`
// converte. A largura do corredor é `aspect` × altura da tela (menos, se a faixa
// livre for estreita), então ele tem ~645 u de altura em qualquer monitor e a
// partida é a mesma; num corredor espremido ele fica mais alto em u, o que só dá
// mais tempo de reagir. Os metros não dependem da escala.

import { type AgeTuning, NO_TUNING } from '../shared/age';

export type Phase = 'start' | 'playing' | 'paused' | 'over';

/** Retângulo em pixels da arena. */
export type Box = { x: number; y: number; width: number; height: number };

export type Ship = {
  x: number;
  y: number;
  vx: number;
  /** Inclinação (rad) para o lado em que vai, só para o desenho. */
  angle: number;
  thrusting: boolean;
  alive: boolean;
};

/** Um bloco de uma fileira: começa em `x`, largura `w` (a altura é a da fileira). */
export type Block = { x: number; w: number };
/** Fileira de blocos: topo em `y`, altura `h`, passagem garantida centrada em `gapX` com largura `gapW`. */
export type Row = { y: number; h: number; gapX: number; gapW: number; blocks: Block[] };
/** Faixa de bônus: retângulo que desce junto com as fileiras. */
export type Bonus = { x: number; y: number; w: number; h: number; phase: number };
export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  life: number;
  color: 'bonus' | 'crash';
};
/** Texto que sobe e some onde algo aconteceu (+25 m). */
export type Popup = { x: number; y: number; text: string; ttl: number; life: number };

export type Input = { left: boolean; right: boolean };

export type EngineEvent =
  | { kind: 'start' }
  | { kind: 'bonus'; meters: number }
  | { kind: 'levelUp'; level: number }
  | { kind: 'over' };

export type Game = {
  phase: Phase;
  /** A arena (tela inteira). */
  width: number;
  height: number;
  /** Borda esquerda e largura do corredor (px da arena). */
  left: number;
  cw: number;
  /** Pixels por unidade de referência (largura do corredor / refWidth). */
  unit: number;
  ship: Ship;
  rows: Row[];
  bonuses: Bonus[];
  sparks: Spark[];
  popups: Popup[];
  /** Metros percorridos (com os bônus); o placar mostra a parte inteira. */
  distance: number;
  bonusesTaken: number;
  level: number;
  /** Velocidade de descida atual (u/s); persegue `speedAt(level)` sem degrau. */
  speed: number;
  /** Segundos de partida (não conta pausa). */
  time: number;
  /** Quanto falta descer (px) para nascer a próxima fileira. */
  untilRow: number;
  /** Distância (u) entre a última fileira e a próxima: limita quanto a passagem pode se deslocar. */
  lastSpacing: number;
  /** Centro (px) da passagem da última fileira gerada. */
  lastGap: number;
  rowsSpawned: number;
  /** Quanto o corredor já desceu (px), para as marcas das paredes. */
  scroll: number;
  /** Brilho do bônus e aviso de "VELOCIDADE +" (s restantes). */
  flash: number;
  notice: number;
  /** Ajuste pela idade de quem joga (shared/age): para os menores, descida mais lenta e passagens mais largas. */
  tuning: AgeTuning;
  /** Acontecimentos deste passo; quem desenha consome e esvazia. */
  events: EngineEvent[];
};

/** Todos os números de ajuste do jogo (distâncias em u, tempos em s). */
export const RULES = {
  refWidth: 400, // largura do corredor em u
  /**
   * Corredor na tela: largura = `aspect` × altura, limitada pela faixa entre o placar
   * e ela (com `margin` px de cada lado e as paredes de `wall` u); abaixo de
   * `minWidth` px de faixa (janela pequena), ignora o placar e depois ela.
   */
  corridor: { aspect: 0.62, margin: 24, wall: 18, minWidth: 240 },
  /** Blocos das paredes (só desenho): altura e fresta entre eles, em u. */
  wallBlock: { height: 48, gap: 6 },
  ship: {
    halfWidth: 11, // a nave de shared/draw: 22 de largura, da ponta (-16) à cauda (+12)
    bottom: 60, // do centro da nave até a base do campo
    accel: 2000, // u/s² segurando A ou D
    brake: 2600, // u/s² somado ao `accel` ao inverter o sentido (retropropulsão: o freio de verdade)
    coast: 500, // u/s² soltando: no espaço ela segue embalada e perde a velocidade aos poucos (~0,8 s)
    maxSpeed: 400, // u/s
    hitHalfWidth: 8.5, // caixa de colisão um pouco menor que o desenho
    hitHalfHeight: 10,
  },
  /** Descida (u/s): `start` no nível 1, +`step` por nível, até `max`; `ease` = u/s² para chegar lá. */
  speed: { start: 220, step: 30, max: 520, ease: 90 },
  /** Distância entre o topo de uma fileira e o da próxima (u). */
  spacing: { start: 260, step: 10, min: 170 },
  /** Largura da passagem garantida (u): sorteada entre o valor do nível e +`spread`. */
  gapWidth: { start: 160, step: 10, min: 70, spread: 0.3 },
  /** Chance de cada pedaço fora da passagem ser bloco (o resto vira fresta). */
  density: { start: 0.5, step: 0.05, max: 0.9 },
  rowHeight: 24,
  chunk: { min: 40, max: 110 }, // largura dos pedaços de uma fileira
  minPiece: 14, // sobra menor que isso se junta ao pedaço anterior
  reachSafety: 0.9, // fração do deslocamento lateral possível que a passagem pode andar
  firstRowAfter: 0.25, // fração da altura que desce antes da primeira fileira
  levelEvery: 150, // m por nível
  maxLevel: 11, // teto: velocidade, espaçamento, passagem e densidade param aqui
  metersPerUnit: 0.05, // 220 u/s = 11 m/s no começo, 26 m/s no teto
  bonus: { chance: 0.3, meters: 25, width: 70, height: 12, offset: 60, after: 2 },
  maxRows: 12,
  maxBonuses: 4,
  maxSparks: 120,
  sparkLife: 0.7,
  popupLife: 0.9,
  flashLife: 0.35,
  noticeLife: 1.6,
} as const;

const TAU = Math.PI * 2;

function clamp(v: number, lo: number, hi: number) {
  return Math.min(Math.max(v, lo), hi);
}

export function levelAt(distance: number) {
  return Math.min(RULES.maxLevel, 1 + Math.floor(distance / RULES.levelEvery));
}

/** Velocidade de descida do nível, em u/s (× `tuning.pace`: mais lenta para os menores). */
export function speedAt(level: number, tuning: AgeTuning = NO_TUNING) {
  const { start, step, max } = RULES.speed;
  return Math.min(max, start + step * (level - 1)) * tuning.pace;
}

export function spacingAt(level: number) {
  const { start, step, min } = RULES.spacing;
  return Math.max(min, start - step * (level - 1));
}

/** Largura mínima da passagem do nível, em u (× `tuning.size`: mais larga para os menores). */
export function gapWidthAt(level: number, tuning: AgeTuning = NO_TUNING) {
  const { start, step, min } = RULES.gapWidth;
  return Math.max(min, start - step * (level - 1)) * tuning.size;
}

export function densityAt(level: number) {
  const { start, step, max } = RULES.density;
  return Math.min(max, start + step * (level - 1));
}

/**
 * Maior deslocamento lateral (u) que a nave faz em `t` s saindo parada e chegando
 * parada: acelera com `accel`, freia com `accel + brake` (segurando o lado oposto),
 * respeitando `maxSpeed`. É o que limita quanto a passagem anda de uma fileira para a próxima.
 */
export function reachIn(t: number) {
  const { accel: a, brake, maxSpeed: vmax } = RULES.ship;
  const b = a + brake;
  if (t <= 0) {
    return 0;
  }
  const t1 = (t * b) / (a + b); // tempo acelerando no perfil triangular
  const peak = a * t1;
  if (peak <= vmax) {
    return (peak * t) / 2;
  }
  // trapézio: acelera até o teto, cruza, freia
  return vmax * (t - vmax / (2 * a) - vmax / (2 * b));
}

/**
 * Tempo (s) que a nave tem para ir de uma passagem à próxima: o intervalo em que
 * nenhuma das duas fileiras encosta nela verticalmente, na velocidade `speed` (u/s).
 */
export function transitTime(spacing: number, speed: number) {
  return Math.max(0, spacing - RULES.rowHeight - 2 * RULES.ship.hitHalfHeight) / speed;
}

function shipY(height: number, unit: number) {
  return height - RULES.ship.bottom * unit;
}

/**
 * Onde fica o corredor (borda esquerda e largura, px da arena): centrado na faixa
 * entre o placar (`hud`) e ela (`her`), sem que ele nem as paredes encostem neles.
 */
export function corridorFor(width: number, height: number, her: Box, hud: Box): { left: number; cw: number } {
  const { aspect, margin, wall, minWidth } = RULES.corridor;
  const herRight = her.x + her.width / 2 > width / 2;
  let lo = herRight ? hud.x + hud.width : her.x + her.width;
  let hi = herRight ? her.x : hud.x;
  if (hi - lo - 2 * margin < minWidth) {
    // janela pequena: o placar fica por cima do topo do corredor
    lo = herRight ? 0 : her.x + her.width;
    hi = herRight ? her.x : width;
  }
  if (hi - lo - 2 * margin < minWidth) {
    // ela ocupa quase tudo (navegador): usa a largura toda
    lo = 0;
    hi = width;
  }
  lo += margin;
  hi -= margin;
  // as paredes ficam fora do corredor: a largura total é cw × (1 + 2·wall/refWidth)
  const cw = Math.max(1, Math.min(height * aspect, (hi - lo) / (1 + (2 * wall) / RULES.refWidth)));
  return { left: (lo + hi) / 2 - cw / 2, cw };
}

export function createGame(
  width: number,
  height: number,
  her: Box,
  hud: Box,
  tuning: AgeTuning = NO_TUNING,
): Game {
  const { left, cw } = corridorFor(width, height, her, hud);
  const unit = cw / RULES.refWidth;
  return {
    phase: 'start',
    width,
    height,
    left,
    cw,
    unit,
    ship: { x: left + cw / 2, y: shipY(height, unit), vx: 0, angle: 0, thrusting: false, alive: true },
    rows: [],
    bonuses: [],
    sparks: [],
    popups: [],
    distance: 0,
    bonusesTaken: 0,
    level: 1,
    speed: speedAt(1, tuning),
    time: 0,
    untilRow: 0,
    lastSpacing: 0,
    lastGap: left + cw / 2,
    rowsSpawned: 0,
    scroll: 0,
    flash: 0,
    notice: 0,
    tuning,
    events: [],
  };
}

/** A tela mudou de tamanho (ou ela de lugar): o corredor se refaz e tudo dentro dele acompanha. */
export function resizeGame(g: Game, width: number, height: number, her: Box, hud: Box) {
  const { left, cw } = corridorFor(width, height, her, hud);
  const kx = cw / g.cw;
  const ky = height / g.height;
  const mx = (x: number) => left + (x - g.left) * kx;
  g.width = width;
  g.height = height;
  g.unit = cw / RULES.refWidth;
  g.ship.x = mx(g.ship.x);
  g.ship.vx *= kx;
  g.ship.y = shipY(height, g.unit);
  for (const r of g.rows) {
    r.y *= ky;
    r.h *= ky;
    r.gapX = mx(r.gapX);
    r.gapW *= kx;
    for (const b of r.blocks) {
      b.x = mx(b.x);
      b.w *= kx;
    }
  }
  for (const b of g.bonuses) {
    b.x = mx(b.x);
    b.w *= kx;
    b.y *= ky;
    b.h *= ky;
  }
  g.untilRow *= ky;
  g.lastGap = mx(g.lastGap);
  g.scroll *= ky;
  g.left = left;
  g.cw = cw;
}

/** Começa (ou recomeça) uma partida: nave no meio do corredor, vazio, primeira fileira logo em seguida. */
export function startMatch(g: Game) {
  g.phase = 'playing';
  g.ship = {
    x: g.left + g.cw / 2,
    y: shipY(g.height, g.unit),
    vx: 0,
    angle: 0,
    thrusting: true,
    alive: true,
  };
  g.rows = [];
  g.bonuses = [];
  g.sparks = [];
  g.popups = [];
  g.distance = 0;
  g.bonusesTaken = 0;
  g.level = 1;
  g.speed = speedAt(1, g.tuning);
  g.time = 0;
  g.untilRow = g.height * RULES.firstRowAfter;
  // a primeira fileira pode pôr a passagem em qualquer lugar: há a tela inteira para chegar lá
  g.lastSpacing = g.height / g.unit;
  g.lastGap = g.left + g.cw / 2;
  g.rowsSpawned = 0;
  g.scroll = 0;
  g.flash = 0;
  g.notice = 0;
  g.events.push({ kind: 'start' });
}

export function togglePause(g: Game) {
  if (g.phase === 'playing') {
    g.phase = 'paused';
  } else if (g.phase === 'paused') {
    g.phase = 'playing';
  }
}

// Preenche [from, to] com pedaços de largura sorteada, a partir da borda da
// passagem (`dir` = 1 para a direita, -1 para a esquerda). O pedaço colado à
// passagem é sempre bloco, para ela ficar visível; os outros são bloco com
// chance `density`, senão fresta.
function fillSide(
  blocks: Block[],
  edge: number,
  end: number,
  dir: 1 | -1,
  density: number,
  unit: number,
  rng: () => number,
) {
  let done = 0;
  const total = Math.abs(end - edge);
  let first = true;
  while (total - done > 0.5) {
    let w = (RULES.chunk.min + rng() * (RULES.chunk.max - RULES.chunk.min)) * unit;
    if (total - done - w < RULES.minPiece * unit) {
      w = total - done;
    }
    if (first || rng() < density) {
      const a = edge + dir * done;
      const b = edge + dir * (done + w);
      blocks.push({ x: Math.min(a, b), w });
    }
    first = false;
    done += w;
  }
}

/** Gera uma fileira com topo em `y` (px), a passagem alcançável a partir da anterior. */
export function spawnRow(g: Game, y: number, rng: () => number) {
  const u = g.unit;
  const level = g.level;
  const from = g.lastGap;
  const left = g.left;
  const right = g.left + g.cw;
  // passagem: sorteada entre o mínimo do nível e +spread; nunca tão larga que tire `from` do intervalo possível
  let gapW = gapWidthAt(level, g.tuning) * (1 + RULES.gapWidth.spread * rng()) * u;
  gapW = Math.min(gapW, 2 * (from - left), 2 * (right - from));
  // quanto a passagem pode andar: o que a nave desloca no tempo livre entre as duas fileiras,
  // na velocidade do próximo nível (a descida pode acelerar enquanto a fileira ainda desce)
  const speed = speedAt(Math.min(RULES.maxLevel, level + 1), g.tuning);
  const reach = reachIn(transitTime(g.lastSpacing, speed)) * RULES.reachSafety * u;
  const lo = Math.max(left + gapW / 2, from - reach);
  const hi = Math.min(right - gapW / 2, from + reach);
  const gapX = lo + rng() * Math.max(0, hi - lo);
  const blocks: Block[] = [];
  const density = densityAt(level);
  fillSide(blocks, gapX - gapW / 2, left, -1, density, u, rng);
  fillSide(blocks, gapX + gapW / 2, right, 1, density, u, rng);
  const row: Row = { y, h: RULES.rowHeight * u, gapX, gapW, blocks };
  g.rows.push(row);
  g.rowsSpawned += 1;
  g.lastGap = gapX;
  g.lastSpacing = spacingAt(level);

  // faixa de bônus no meio do espaço acima desta fileira, perto da passagem
  const B = RULES.bonus;
  if (g.rowsSpawned > B.after && g.bonuses.length < RULES.maxBonuses && rng() < B.chance) {
    const w = B.width * u;
    const h = B.height * u;
    const x = clamp(gapX - w / 2 + (rng() * 2 - 1) * B.offset * u, left, right - w);
    const mid = y - ((g.lastSpacing - RULES.rowHeight) * u) / 2;
    g.bonuses.push({ x, y: mid - h / 2, w, h, phase: rng() * TAU });
  }
  return row;
}

function burst(
  g: Game,
  x: number,
  y: number,
  count: number,
  speed: number,
  color: Spark['color'],
  rng: () => number,
) {
  for (let i = 0; i < count && g.sparks.length < RULES.maxSparks; i++) {
    const a = rng() * TAU;
    const v = speed * g.unit * (0.3 + 0.7 * rng());
    const life = RULES.sparkLife * (0.6 + 0.4 * rng());
    g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: life, life, color });
  }
}

function popup(g: Game, x: number, y: number, text: string) {
  g.popups.push({ x, y, text, ttl: RULES.popupLife, life: RULES.popupLife });
}

function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

/** Metros inteiros, como o placar mostra. */
export function meters(g: Game) {
  return Math.floor(g.distance);
}

/** Avança `dt` segundos. Pausado, nada se mexe; no fim, só os efeitos terminam. */
export function step(g: Game, input: Input, dt: number, rng: () => number = Math.random) {
  dt = Math.min(dt, 0.05); // uma aba que travou não faz tudo pular
  if (g.phase !== 'playing' && g.phase !== 'over') {
    return;
  }
  for (let i = g.sparks.length - 1; i >= 0; i--) {
    const s = g.sparks[i];
    s.ttl -= dt;
    if (s.ttl <= 0) {
      g.sparks.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  for (let i = g.popups.length - 1; i >= 0; i--) {
    const p = g.popups[i];
    p.ttl -= dt;
    p.y -= 40 * g.unit * dt;
    if (p.ttl <= 0) {
      g.popups.splice(i, 1);
    }
  }
  g.flash = Math.max(0, g.flash - dt);
  g.notice = Math.max(0, g.notice - dt);
  if (g.phase !== 'playing') {
    return;
  }
  g.time += dt;
  const u = g.unit;
  const ship = g.ship;
  const S = RULES.ship;

  // --- nave: acelera para o lado segurado, desliza ao soltar, freia forte ao inverter, presa às paredes
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const vmax = S.maxSpeed * u;
  if (dir !== 0) {
    const reversing = ship.vx * dir < 0;
    ship.vx += dir * (S.accel + (reversing ? S.brake : 0)) * u * dt;
  } else {
    const dv = S.coast * u * dt;
    ship.vx = Math.abs(ship.vx) <= dv ? 0 : ship.vx - Math.sign(ship.vx) * dv;
  }
  ship.vx = clamp(ship.vx, -vmax, vmax);
  ship.x += ship.vx * dt;
  const half = S.halfWidth * u;
  if (ship.x < g.left + half || ship.x > g.left + g.cw - half) {
    ship.x = clamp(ship.x, g.left + half, g.left + g.cw - half);
    ship.vx = 0;
  }
  ship.angle = (ship.vx / vmax) * 0.35;

  // --- descida: a velocidade persegue a do nível; a distância cresce com ela
  const target = speedAt(g.level, g.tuning);
  g.speed = g.speed < target ? Math.min(target, g.speed + RULES.speed.ease * dt) : target;
  const fall = g.speed * u * dt;
  g.distance += g.speed * dt * RULES.metersPerUnit;
  g.scroll += fall;
  for (let i = g.rows.length - 1; i >= 0; i--) {
    const r = g.rows[i];
    r.y += fall;
    if (r.y > g.height) {
      g.rows.splice(i, 1); // saiu pela base: some (sem voltar pelo topo)
    }
  }
  for (let i = g.bonuses.length - 1; i >= 0; i--) {
    const b = g.bonuses[i];
    b.y += fall;
    b.phase += dt * 4;
    if (b.y > g.height) {
      g.bonuses.splice(i, 1);
    }
  }
  g.untilRow -= fall;
  while (g.untilRow <= 0) {
    // nasce acima do topo, já descida o quanto passou do ponto
    const y = -RULES.rowHeight * u - g.untilRow;
    if (g.rows.length < RULES.maxRows) {
      spawnRow(g, y, rng);
    }
    g.untilRow += g.lastSpacing * u;
  }

  // --- colisão: qualquer bloco encerra a partida
  const hx = ship.x - S.hitHalfWidth * u;
  const hy = ship.y - S.hitHalfHeight * u;
  const hw = 2 * S.hitHalfWidth * u;
  const hh = 2 * S.hitHalfHeight * u;
  for (const r of g.rows) {
    if (r.y > hy + hh || r.y + r.h < hy) {
      continue;
    }
    for (const b of r.blocks) {
      if (overlaps(hx, hy, hw, hh, b.x, r.y, b.w, r.h)) {
        ship.alive = false;
        ship.thrusting = false;
        burst(g, ship.x, ship.y, 26, 190, 'crash', rng);
        g.phase = 'over';
        g.events.push({ kind: 'over' });
        return;
      }
    }
  }

  // --- bônus: atravessar a faixa soma metros, com brilho e texto
  for (let i = g.bonuses.length - 1; i >= 0; i--) {
    const b = g.bonuses[i];
    if (overlaps(hx, hy, hw, hh, b.x, b.y, b.w, b.h)) {
      g.bonuses.splice(i, 1);
      g.distance += RULES.bonus.meters;
      g.bonusesTaken += 1;
      g.flash = RULES.flashLife;
      burst(g, b.x + b.w / 2, b.y + b.h / 2, 14, 140, 'bonus', rng);
      popup(g, ship.x, ship.y - 30 * u, `+${RULES.bonus.meters} m`);
      g.events.push({ kind: 'bonus', meters: RULES.bonus.meters });
    }
  }

  // --- progressão por distância
  const level = levelAt(g.distance);
  if (level > g.level) {
    g.level = level;
    g.notice = RULES.noticeLife;
    g.events.push({ kind: 'levelUp', level });
  }
}
