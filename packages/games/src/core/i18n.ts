// Idiomas dos jogos. Cada jogo tem a sua tabela `Localized` (text.ts da pasta dele);
// aqui ficam só os tipos e os ajudantes. O idioma em uso vem de `useLang()` (lang.ts).

export type Lang = 'pt-BR' | 'en' | 'es';

export const LANGS: Lang[] = ['pt-BR', 'en', 'es'];

export type Localized<T> = Record<Lang, T>;

export const tr = (pt: string, en: string, es: string): Localized<string> => ({ 'pt-BR': pt, en, es });

/** "N pontos" no idioma (resultado padrão de um minijogo). */
export const POINTS: Localized<(n: number) => string> = {
  'pt-BR': (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`,
  en: (n) => `${n} ${n === 1 ? 'point' : 'points'}`,
  es: (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`,
};

/** Tira um campo de cada idioma de uma tabela: `mapLocalized(TEXT, (t) => t.name)`. */
export function mapLocalized<T, U>(table: Localized<T>, f: (value: T) => U): Localized<U> {
  return { 'pt-BR': f(table['pt-BR']), en: f(table.en), es: f(table.es) };
}
