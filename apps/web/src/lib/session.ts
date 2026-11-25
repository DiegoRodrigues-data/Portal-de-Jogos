// Sessão do adulto (gestor, educador, responsável): token só em memória, refresh em cookie httpOnly.
import type { AuthResponse, MeDto } from '@portal/shared';
import { create } from 'zustand';
import { onSessionChange, post, refreshSession, refreshUnreachable, setAccessToken } from './api';
import { queryClient } from './queries';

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
    // sem rede ou com a API reiniciando (deploy), tenta de novo antes de mandar a pessoa para o login
    let r = await refreshSession();
    for (let i = 0; !r && refreshUnreachable && i < 3; i++) {
      await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
      r = await refreshSession();
    }
    set({ me: r?.me ?? null, ready: true });
  },
  apply(r) {
    if (useSession.getState().me?.id !== r.me.id) queryClient.clear();
    setAccessToken(r.accessToken);
    set({ me: r.me, ready: true });
  },
  async logout() {
    await post('/auth/logout').catch(() => undefined);
    setAccessToken(null);
    set({ me: null });
    // computador da escola é compartilhado: quem entra depois não pode ver os dados em cache de quem saiu
    queryClient.clear();
  },
}));

onSessionChange((r) => {
  const before = useSession.getState().me?.id ?? null;
  const after = r?.me?.id ?? null;
  if (before && before !== after) queryClient.clear();
  useSession.setState({ me: r?.me ?? null });
});

export const isAdmin = (me: MeDto | null) => !!me?.roles.includes('admin');
