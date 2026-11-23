// O mascote do portal (o Guará, um lobo-guará) faz o papel da personagem dos jogos originais: fica num
// canto da tela, faz parte da cena (parede, alvo, chão) e reage com gestos e caretas.

/** Gestos que os jogos pedem com `onGesture`. */
export type Gesture =
  | 'laugh'
  | 'giggle'
  | 'joy'
  | 'nod'
  | 'shake'
  | 'greet'
  | 'surprise'
  | 'wink'
  | 'tilt'
  | 'sway'
  | 'dance'
  | 'yawn'
  | 'celebrate'
  | 'groove';

export const GESTURES: Gesture[] = [
  'laugh',
  'giggle',
  'joy',
  'nod',
  'shake',
  'greet',
  'surprise',
  'wink',
  'tilt',
  'sway',
  'dance',
  'yawn',
  'celebrate',
  'groove',
];

/** Caretas do mascote (rosto desenhado em SVG). */
export const EXPRESSIONS = [
  'neutral',
  'joy',
  'surprise',
  'sleep',
  'wink',
  'sad',
  'laugh',
  'shy',
  'yawn',
  'hungry',
  'sick',
  'celebrate',
  'clock',
  'serious',
] as const;

export type Expression = (typeof EXPRESSIONS)[number];

/** Proporção (largura/altura) da caixa do mascote, a mesma da personagem original. */
export const MASCOT_ASPECT = 736 / 1075;
