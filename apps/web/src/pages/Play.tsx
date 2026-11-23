// Tela de jogo: o GameHost em tela cheia. A partida que termina vai para a fila da
// telemetria (lib/telemetry.ts), enviada quando houver criança identificada e rede.
import { GAME_COMPONENTS, GameHost } from '@portal/games';
import { useNavigate, useParams } from 'react-router';

import { recordSession } from '../lib/telemetry';

export function Play() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const game = GAME_COMPONENTS[id];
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
  return <GameHost key={id} game={game} onExit={() => navigate(-1)} onSession={recordSession} />;
}
