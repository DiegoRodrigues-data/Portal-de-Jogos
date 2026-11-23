// Ajudantes do grupo f2-ling (8 a 10 anos: português, inglês e espanhol).
import { pick } from '../../gen';
import type { GenContext } from '../../types';

export type Lang = 'en' | 'es';
export const LANG_NAME: Record<Lang, string> = { en: 'inglês', es: 'espanhol' };

/**
 * Idioma da partida nos jogos de idiomas: o primeiro item sorteia inglês ou espanhol e os
 * seguintes mantêm o mesmo (as keys desses jogos começam com `<prefixo>:<idioma>:`).
 * Puro: depende só do `rng` e dos itens já usados.
 */
export function sessionLang(rng: () => number, ctx: GenContext, prefix: string): Lang {
  for (const k of ctx.used) {
    if (k.startsWith(`${prefix}:en:`)) return 'en';
    if (k.startsWith(`${prefix}:es:`)) return 'es';
  }
  return pick(rng, ['en', 'es'] as const);
}

/** Primeira letra maiúscula (respeita acentos e o "¿"/"¡" do espanhol). */
export const cap = (s: string) => {
  const i = s.search(/\p{L}/u);
  return i < 0 ? s : s.slice(0, i) + s[i].toLocaleUpperCase('pt-BR') + s.slice(i + 1);
};

export const lower = (s: string) => s.toLocaleLowerCase('pt-BR');

/** Tira acento agudo e circunflexo (mantém til e cedilha). */
export const stripAcute = (s: string) =>
  s
    .replace(/[ÁÂ]/g, 'A')
    .replace(/[ÉÊ]/g, 'E')
    .replace(/[ÍÎ]/g, 'I')
    .replace(/[ÓÔ]/g, 'O')
    .replace(/[ÚÛ]/g, 'U')
    .replace(/[áâ]/g, 'a')
    .replace(/[éê]/g, 'e')
    .replace(/[íî]/g, 'i')
    .replace(/[óô]/g, 'o')
    .replace(/[úû]/g, 'u');

const ACUTE: Record<string, string> = { A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };

/** Põe acento agudo na vogal principal da sílaba (pula o U de QU/GU). */
export function acuteSyllable(syl: string): string {
  const s = stripAcute(syl);
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!ACUTE[ch]) continue;
    if (ch === 'U' && i > 0 && /[QG]/.test(s[i - 1]) && /[AEIO]/.test(s[i + 1] ?? '')) continue;
    return s.slice(0, i) + ACUTE[ch] + s.slice(i + 1);
  }
  return s;
}

/** Hash curto e estável de um texto (para keys de itens com frases longas). */
export function shortHash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}
