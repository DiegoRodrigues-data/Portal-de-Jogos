// Idioma em uso nos jogos: um valor global (o portal escolhe; padrão português) lido
// pelos componentes com `useLang()`.
import { useSyncExternalStore } from 'react';

import type { Lang } from './i18n';

let current: Lang = 'pt-BR';
const listeners = new Set<() => void>();

export function setLang(lang: Lang) {
  if (lang !== current) {
    current = lang;
    listeners.forEach((l) => l());
  }
}

export function getLang(): Lang {
  return current;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang);
}
