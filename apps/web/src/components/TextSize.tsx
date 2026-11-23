// Letra maior (acessibilidade): aumenta o texto do portal inteiro e dos jogos de conteúdo.
// A escolha fica no aparelho (mesma chave que os jogos leem).
import { BIG_TEXT_KEY } from '@portal/games/learn-store';
import clsx from 'clsx';
import { useState } from 'react';

const read = () => {
  try {
    return localStorage.getItem(BIG_TEXT_KEY) === '1';
  } catch {
    return false;
  }
};

/** Aplica a escolha na raiz (chamado ao abrir o portal). */
export function applyTextSize(big = read()) {
  document.documentElement.style.fontSize = big ? '112.5%' : '';
}

export function TextSizeToggle({ className }: { className?: string }) {
  const [big, setBig] = useState(read);
  const toggle = () => {
    const next = !big;
    try {
      localStorage.setItem(BIG_TEXT_KEY, next ? '1' : '0');
    } catch {
      // sem armazenamento: vale só agora
    }
    applyTextSize(next);
    setBig(next);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={big}
      aria-label={big ? 'Voltar a letra ao normal' : 'Letra maior'}
      title={big ? 'Letra normal' : 'Letra maior'}
      className={clsx(
        'grid h-9 min-w-9 place-items-center rounded-full border-2 px-2 font-display text-sm',
        big ? 'border-gold bg-gold text-night' : 'border-line bg-night-2 text-ink',
        className,
      )}
    >
      A<span className="text-[1.15em]">A</span>
    </button>
  );
}
