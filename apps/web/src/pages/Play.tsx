// Tela de jogo: o GameHost em tela cheia. A partida que termina vai para a fila da
// telemetria (lib/telemetry.ts), enviada quando houver criança identificada e rede.
import { GAME_COMPONENTS, GameHost, mergeLearnMemory, onLearnSave, setLearnPlayer } from '@portal/games';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { api } from '../lib/api';
import { playerAge, useKid } from '../lib/kid';
import { recordSession } from '../lib/telemetry';

export function Play() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const game = GAME_COMPONENTS[id];
  const kid = useKid();
  // nível e revisão dos jogos de conteúdo ficam guardados por jogador neste aparelho
  setLearnPlayer(kid.current?.kid.id ?? 'visitante', playerAge(kid) ?? 7, kid.current?.kid.name);
  // criança identificada: nível e revisão também ficam na API (valem em qualquer aparelho)
  const token = kid.current?.token ?? null;
  const kidId = kid.current?.kid.id ?? null;
  useEffect(() => {
    if (!token || !kidId) return;
    api<Record<string, { data: never; updatedAt: number }>>('/kids/me/learn-memory', { token })
      .then((remote) => mergeLearnMemory(kidId, remote))
      .catch(() => undefined);
    return onLearnSave((player, gameId, memory) => {
      if (player !== kidId) return;
      void api(`/kids/me/learn-memory/${gameId}`, {
        method: 'PUT',
        token,
        body: { data: memory, updatedAt: memory.updatedAt },
      }).catch(() => undefined);
    });
  }, [token, kidId]);
  if (!game) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="card">
          <p className="text-2xl font-black">Jogo não encontrado</p>
          <button className="btn-primary mt-4" onClick={() => navigate('/jogos')}>
            Voltar aos jogos
          </button>
        </div>
      </div>
    );
  }
  // os jogos para os menores ajustam velocidades e tempos pela idade de quem joga
  return (
    <GameHost
      key={id}
      game={game}
      onExit={() => {
        // aberto por link direto ou favorito: não há página anterior no site, volta para a vitrine
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate('/jogos');
      }}
      onSession={recordSession}
      age={playerAge(kid) ?? undefined}
    />
  );
}
