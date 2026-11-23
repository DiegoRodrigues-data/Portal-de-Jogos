// A Lumi fora dos jogos (página inicial, telas das crianças): mesmo desenho do GameHost.
import type { Expression } from '@portal/games';
import { mascotSvg } from '@portal/games/mascot';
import clsx from 'clsx';

export function Lumi({ size = 120, expression = 'neutral', className }: { size?: number; expression?: Expression; className?: string }) {
  return (
    <div
      aria-hidden
      className={clsx('shrink-0 drop-shadow-[0_8px_10px_rgb(42_31_74/0.25)]', className)}
      style={{ width: size * (137 / 200), height: size }}
      dangerouslySetInnerHTML={{ __html: mascotSvg(expression, { x: 0, y: 0 }, { glow: 0.8 }) }}
    />
  );
}
