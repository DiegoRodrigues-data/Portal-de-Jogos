// O Guará (mascote) fora dos jogos e a marca do GuaráGames. Mesmo desenho do GameHost.
import type { Expression } from '@portal/games';
import { mascotSvg } from '@portal/games/mascot';
import clsx from 'clsx';

export function Guara({ size = 120, expression = 'neutral', className }: { size?: number; expression?: Expression; className?: string }) {
  return (
    <div
      aria-hidden
      className={clsx('shrink-0 drop-shadow-[0_8px_10px_rgb(0_0_0/0.45)]', className)}
      style={{ width: size * (137 / 200), height: size }}
      dangerouslySetInnerHTML={{ __html: mascotSvg(expression, { x: 0, y: 0 }, { glow: 0.8 }) }}
    />
  );
}

/** Só a cabeça do Guará (orelhas e rosto), para a marca e ícones. */
export function GuaraHead({ size = 32, expression = 'neutral', className }: { size?: number; expression?: Expression; className?: string }) {
  const svg = mascotSvg(expression, { x: 0, y: 0 }, { glow: 0 }).replace('viewBox="0 0 137 200"', 'viewBox="14 0 109 120"');
  return <span aria-hidden className={clsx('inline-block shrink-0', className)} style={{ width: size, height: size * (120 / 109) }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Marca: cabeça do Guará + GUARÁ em tinta e GAMES em dourado (como PEÃO BRABO no Xadrez). */
export function Brand({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const head = size === 'lg' ? 40 : size === 'md' ? 30 : 26;
  return (
    <span className="flex items-center gap-2">
      <GuaraHead size={head} />
      <span className={clsx('font-display tracking-wide whitespace-nowrap', size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-lg sm:text-xl' : 'text-lg')}>
        GUARÁ<span className="text-gold">GAMES</span>
      </span>
    </span>
  );
}
