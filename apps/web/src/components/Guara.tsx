// O Guará (mascote) fora dos jogos e a marca do GuaráGames. Usa a arte final
// (/mascote/<pose>.webp) e, se ela faltar, o desenho em SVG.
import type { Expression } from '@portal/games';
import { mascotSvg } from '@portal/games/mascot';
import { artUrl, headUrl } from '@portal/games/mascot-art';
import clsx from 'clsx';
import { useState } from 'react';

export function Guara({
  size = 120,
  expression = 'neutral',
  className,
}: {
  size?: number;
  expression?: Expression | 'greet';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = artUrl(expression);
  const style = { width: size * (137 / 200), height: size };
  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        aria-hidden
        draggable={false}
        onError={() => setFailed(true)}
        className={clsx('shrink-0 object-contain drop-shadow-[0_8px_10px_rgb(0_0_0/0.45)]', className)}
        style={style}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={clsx('shrink-0 drop-shadow-[0_8px_10px_rgb(0_0_0/0.45)]', className)}
      style={style}
      dangerouslySetInnerHTML={{
        __html: mascotSvg(expression === 'greet' ? 'joy' : expression, { x: 0, y: 0 }),
      }}
    />
  );
}

/** Só a cabeça do Guará (orelhas e rosto), para a marca e ícones. */
export function GuaraHead({ size = 32, className }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = headUrl();
  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        aria-hidden
        draggable={false}
        onError={() => setFailed(true)}
        className={clsx('inline-block shrink-0 object-contain', className)}
        style={{ width: size, height: size }}
      />
    );
  }
  const svg = mascotSvg('neutral', { x: 0, y: 0 }).replace('viewBox="0 0 137 200"', 'viewBox="10 2 117 124"');
  return (
    <span
      aria-hidden
      className={clsx('inline-block shrink-0', className)}
      style={{ width: size, height: size * (124 / 117) }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/** Marca: cabeça do Guará + GUARÁ em tinta e GAMES em dourado (como PEÃO BRABO no Xadrez). */
export function Brand({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const head = size === 'lg' ? 42 : size === 'md' ? 34 : 28;
  return (
    <span className="flex items-center gap-2">
      <GuaraHead size={head} />
      <span
        className={clsx(
          'font-display tracking-wide whitespace-nowrap',
          size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-lg sm:text-xl' : 'text-lg',
        )}
      >
        GUARÁ<span className="text-gold">GAMES</span>
      </span>
    </span>
  );
}
