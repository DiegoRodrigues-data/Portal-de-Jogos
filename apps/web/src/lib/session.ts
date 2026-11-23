// Sessão do adulto (gestor, educador, responsável): token só em memória, refresh em cookie httpOnly.
import type { AuthResponse, MeDto } from '@portal/shared';
import { create } from 'zustand';
import { onSessionChange, post, refreshSession, setAccessToken } from './api';

interface SessionState {
  me: MeDto | null;
  ready: boolean;
  bootstrap(): Promise<void>;
  apply(r: AuthResponse): void;
  logout(): Promise<void>;
}

export const useSession = create<SessionState>((set) => ({
  me: null,
  ready: false,
  async bootstrap() {
    const r = await refreshSession();
    set({ me: r?.me ?? null, ready: true });
  },
  apply(r) {
    setAccessToken(r.accessToken);
    set({ me: r.me, ready: true });
  },
  async logout() {
    await post('/auth/logout').catch(() => undefined);
    setAccessToken(null);
    set({ me: null });
  },
}));

onSessionChange((r) => useSession.setState({ me: r?.me ?? null }));

export const isAdmin = (me: MeDto | null) => !!me?.roles.includes('admin');
