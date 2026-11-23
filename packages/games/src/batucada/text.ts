// Textos da Batucada nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Drum, Judgement, Song } from './engine';

export type BatucadaText = {
  name: string;
  goal: (name: string) => string;
  keys: { lanes: string };
  touch: string;
  noRecord: string;
  over: string;
  /** "40 perfeitos · 12 bons · 3 errou". */
  stats: (perfect: number, good: number, miss: number) => string;
  streak: (n: number) => string;
  points: (score: number) => string;
  again: string;
  songs: Record<Song['id'], string>;
  drums: Record<Drum, string>;
  hud: { song: string; streak: string; next: string; judgement: Record<Judgement, string> };
};

export const TEXT: Localized<BatucadaText> = {
  'pt-BR': {
    name: 'Batucada',
    goal: (name) =>
      `${name} chamou a roda! As notas descem até os tambores: toque o tambor da nota quando ela chegar na linha. São quatro músicas, cada uma mais rápida.`,
    keys: { lanes: 'D F J K / espaço / setas  tocar (a tecla aparece no tambor)' },
    touch: 'Toque o tambor quando a nota chegar nele.',
    noRecord: 'Ainda sem recorde.',
    over: 'Que batucada!',
    stats: (p, g, m) =>
      `${p} ${p === 1 ? 'perfeito' : 'perfeitos'} · ${g} ${g === 1 ? 'bom' : 'bons'} · ${m} errou`,
    streak: (n) => `Maior sequência: ${n}`,
    points: (score) => `${score} pontos`,
    again: 'Tocar de novo (R)',
    songs: { ciranda: 'Ciranda', marchinha: 'Marchinha', baiao: 'Baião', samba: 'Samba de roda' },
    drums: { surdo: 'surdo', caixa: 'caixa', agogo: 'agogô', ganza: 'ganzá' },
    hud: {
      song: 'MÚSICA',
      streak: 'SEQUÊNCIA',
      next: 'PRÓXIMA MÚSICA',
      judgement: { perfect: 'PERFEITO!', good: 'BOM!', miss: 'ERROU' },
    },
  },
  en: {
    name: 'Drum Circle',
    goal: (name) =>
      `${name} started the circle! Notes fall down to the drums: tap the note's drum when it reaches the line. Four songs, each one faster.`,
    keys: { lanes: 'D F J K / space / arrows  play (the key is on the drum)' },
    touch: 'Tap the drum when the note reaches it.',
    noRecord: 'No record yet.',
    over: 'What a beat!',
    stats: (p, g, m) => `${p} perfect · ${g} good · ${m} missed`,
    streak: (n) => `Best streak: ${n}`,
    points: (score) => `${score} points`,
    again: 'Play again (R)',
    songs: { ciranda: 'Ciranda', marchinha: 'Carnival March', baiao: 'Baião', samba: 'Samba de Roda' },
    drums: { surdo: 'bass drum', caixa: 'snare', agogo: 'agogô', ganza: 'shaker' },
    hud: {
      song: 'SONG',
      streak: 'STREAK',
      next: 'NEXT SONG',
      judgement: { perfect: 'PERFECT!', good: 'GOOD!', miss: 'MISS' },
    },
  },
  es: {
    name: 'Batucada',
    goal: (name) =>
      `¡${name} armó la ronda! Las notas bajan hasta los tambores: toca el tambor de la nota cuando llegue a la línea. Son cuatro canciones, cada una más rápida.`,
    keys: { lanes: 'D F J K / espacio / flechas  tocar (la tecla está en el tambor)' },
    touch: 'Toca el tambor cuando la nota llegue a él.',
    noRecord: 'Todavía sin récord.',
    over: '¡Qué batucada!',
    stats: (p, g, m) =>
      `${p} ${p === 1 ? 'perfecto' : 'perfectos'} · ${g} ${g === 1 ? 'bueno' : 'buenos'} · ${m} fallos`,
    streak: (n) => `Mejor racha: ${n}`,
    points: (score) => `${score} puntos`,
    again: 'Tocar otra vez (R)',
    songs: { ciranda: 'Ciranda', marchinha: 'Marchinha', baiao: 'Baião', samba: 'Samba de roda' },
    drums: { surdo: 'bombo', caixa: 'caja', agogo: 'agogó', ganza: 'maraca' },
    hud: {
      song: 'CANCIÓN',
      streak: 'RACHA',
      next: 'PRÓXIMA CANCIÓN',
      judgement: { perfect: '¡PERFECTO!', good: '¡BIEN!', miss: 'FALLO' },
    },
  },
};
