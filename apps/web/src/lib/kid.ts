// Quem está jogando neste aparelho: uma criança identificada (token da turma, 60 dias)
// ou um visitante que só disse a idade. Fica no localStorage do aparelho.
import type { KidDto, KidLoginResponse } from '@portal/shared';
import { create } from 'zustand';

const KEY = 'guara:kid';
const GUEST_KEY = 'guara:visitante';

type Stored = { token: string; kid: KidDto } | null;

function load(): Stored {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stored;
  } catch {
    return null;
  }
}

interface KidState {
  current: Stored;
  /** Idade do visitante (sem criança identificada). */
  guestAge: number | null;
  signIn(r: KidLoginResponse): void;
  signOut(): void;
  setGuestAge(age: number | null): void;
}

export const useKid = create<KidState>((set) => ({
  current: load(),
  guestAge: Number(localStorage.getItem(GUEST_KEY)) || null,
  signIn(r) {
    localStorage.setItem(KEY, JSON.stringify(r));
    set({ current: r });
  },
  signOut() {
    localStorage.removeItem(KEY);
    set({ current: null });
  },
  setGuestAge(age) {
    if (age) localStorage.setItem(GUEST_KEY, String(age));
    else localStorage.removeItem(GUEST_KEY);
    set({ guestAge: age });
  },
}));

/** Idade de quem joga agora (criança ou visitante), ou null. */
export const playerAge = (s: KidState) => s.current?.kid.age ?? s.guestAge;
