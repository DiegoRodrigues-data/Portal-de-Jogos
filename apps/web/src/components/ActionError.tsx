// Aviso de ação que falhou. Botões do painel que disparam uma ação sem tela de erro própria (anotar,
// "combina?", limite diário, baixar dados...) não podem falhar em silêncio: um erro da API que ninguém
// tratou aparece aqui, embaixo da tela, por alguns segundos.
import { useEffect, useState } from 'react';
import { ApiError, errorMessage } from '../lib/api';

export function ActionError() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let timer = 0;
    const on = (e: PromiseRejectionEvent) => {
      if (!(e.reason instanceof ApiError)) return;
      e.preventDefault();
      setMsg(errorMessage(e.reason));
      clearTimeout(timer);
      timer = window.setTimeout(() => setMsg(null), 6000);
    };
    window.addEventListener('unhandledrejection', on);
    return () => {
      window.removeEventListener('unhandledrejection', on);
      clearTimeout(timer);
    };
  }, []);
  if (!msg) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-3 bottom-4 z-50 mx-auto max-w-md rounded-2xl border-2 border-hot bg-night-2 px-4 py-3 text-sm font-bold text-ink shadow-xl print:hidden"
    >
      Não deu certo: {msg}
      <button onClick={() => setMsg(null)} className="ml-2 text-muted underline" aria-label="Fechar aviso">
        fechar
      </button>
    </div>
  );
}
