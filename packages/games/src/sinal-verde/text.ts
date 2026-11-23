// Textos do Sinal Verde nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Color, Rule, Shape } from './engine';

export type SinalText = {
  name: string;
  goal: (name: string) => string;
  keys: { tap: string };
  touch: string;
  noRecord: string;
  over: string;
  /** "18 certas · 2 tocou sem dever · 1 deixou passar". */
  stats: (hits: number, falseAlarms: number, omissions: number) => string;
  reaction: (ms: number) => string;
  points: (score: number) => string;
  again: string;
  /** "círculo verde", "estrela amarela". */
  rule: (r: Rule) => string;
  hud: {
    only: string;
    newRule: string;
    firstRule: string;
    rule: string;
    figure: string;
    streak: string;
    oops: string;
    missed: string;
  };
};

const PT_SHAPE: Record<Shape, [string, boolean]> = {
  circulo: ['círculo', false],
  quadrado: ['quadrado', false],
  triangulo: ['triângulo', false],
  estrela: ['estrela', true],
};
const PT_COLOR: Record<Color, [string, string]> = {
  verde: ['verde', 'verde'],
  vermelho: ['vermelho', 'vermelha'],
  azul: ['azul', 'azul'],
  amarelo: ['amarelo', 'amarela'],
};
const EN_SHAPE: Record<Shape, string> = {
  circulo: 'circle',
  quadrado: 'square',
  triangulo: 'triangle',
  estrela: 'star',
};
const EN_COLOR: Record<Color, string> = { verde: 'green', vermelho: 'red', azul: 'blue', amarelo: 'yellow' };
const ES_SHAPE: Record<Shape, [string, boolean]> = {
  circulo: ['círculo', false],
  quadrado: ['cuadrado', false],
  triangulo: ['triángulo', false],
  estrela: ['estrella', true],
};
const ES_COLOR: Record<Color, [string, string]> = {
  verde: ['verde', 'verde'],
  vermelho: ['rojo', 'roja'],
  azul: ['azul', 'azul'],
  amarelo: ['amarillo', 'amarilla'],
};

export const TEXT: Localized<SinalText> = {
  'pt-BR': {
    name: 'Sinal Verde',
    goal: (name) =>
      `${name} mostra na placa a figura que vale. Toque só quando aparecer ela: a mesma cor e a mesma forma! Se for outra, espere. De vez em quando a placa muda: preste atenção!`,
    keys: { tap: 'espaço / clique  tocar' },
    touch: 'Toque na tela só quando aparecer a figura da placa.',
    noRecord: 'Ainda sem recorde.',
    over: 'Muito bem!',
    stats: (hits, fa, om) =>
      `${hits} ${hits === 1 ? 'certa' : 'certas'} · tocou sem dever: ${fa} · deixou passar: ${om}`,
    reaction: (ms) => `Tempo de reação: ${(ms / 1000).toFixed(2).replace('.', ',')} s`,
    points: (score) => `${score} pontos`,
    again: 'Jogar de novo (R)',
    rule: (r) => {
      const [shape, fem] = PT_SHAPE[r.shape];
      return `${shape} ${PT_COLOR[r.color][fem ? 1 : 0]}`;
    },
    hud: {
      only: 'SÓ TOQUE:',
      newRule: 'REGRA NOVA!',
      firstRule: 'PRESTE ATENÇÃO!',
      rule: 'REGRA',
      figure: 'FIGURA',
      streak: 'SEGUIDAS',
      oops: 'Opa!',
      missed: 'Era essa!',
    },
  },
  en: {
    name: 'Green Light',
    goal: (name) =>
      `${name} shows the right shape on the sign. Tap only when it appears: same color and same shape! If it's another one, wait. Now and then the sign changes: watch out!`,
    keys: { tap: 'space / click  tap' },
    touch: 'Tap the screen only when the shape on the sign appears.',
    noRecord: 'No record yet.',
    over: 'Well done!',
    stats: (hits, fa, om) => `${hits} right · tapped when not to: ${fa} · let it pass: ${om}`,
    reaction: (ms) => `Reaction time: ${(ms / 1000).toFixed(2)} s`,
    points: (score) => `${score} points`,
    again: 'Play again (R)',
    rule: (r) => `${EN_COLOR[r.color]} ${EN_SHAPE[r.shape]}`,
    hud: {
      only: 'TAP ONLY:',
      newRule: 'NEW RULE!',
      firstRule: 'GET READY!',
      rule: 'RULE',
      figure: 'SHAPE',
      streak: 'IN A ROW',
      oops: 'Oops!',
      missed: 'That one!',
    },
  },
  es: {
    name: 'Luz Verde',
    goal: (name) =>
      `${name} muestra en el cartel la figura que vale. Toca solo cuando aparezca: ¡el mismo color y la misma forma! Si es otra, espera. De vez en cuando el cartel cambia: ¡atención!`,
    keys: { tap: 'espacio / clic  tocar' },
    touch: 'Toca la pantalla solo cuando aparezca la figura del cartel.',
    noRecord: 'Todavía sin récord.',
    over: '¡Muy bien!',
    stats: (hits, fa, om) =>
      `${hits} ${hits === 1 ? 'acierto' : 'aciertos'} · tocó sin deber: ${fa} · dejó pasar: ${om}`,
    reaction: (ms) => `Tiempo de reacción: ${(ms / 1000).toFixed(2).replace('.', ',')} s`,
    points: (score) => `${score} puntos`,
    again: 'Jugar otra vez (R)',
    rule: (r) => {
      const [shape, fem] = ES_SHAPE[r.shape];
      return `${shape} ${ES_COLOR[r.color][fem ? 1 : 0]}`;
    },
    hud: {
      only: 'TOCA SOLO:',
      newRule: '¡REGLA NUEVA!',
      firstRule: '¡ATENCIÓN!',
      rule: 'REGLA',
      figure: 'FIGURA',
      streak: 'SEGUIDAS',
      oops: '¡Uy!',
      missed: '¡Era esa!',
    },
  },
};
