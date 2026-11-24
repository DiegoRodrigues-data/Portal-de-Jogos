// Iconografia do GuaráGames: ícones de traço (lucide, como no Peão Brabo) dentro de selos
// com gradiente, no estilo de ícone de aplicativo. Cada jogo e cada habilidade tem o seu;
// emoji ficam só no conteúdo das crianças (avatares e figuras da senha).
import { GAME_BY_ID, SKILL_INFO, type SkillId } from '@portal/shared';
import clsx from 'clsx';
import { useState, type CSSProperties } from 'react';
import {
  Blocks,
  Bomb,
  Brain,
  Calculator,
  CaseSensitive,
  Castle,
  Compass,
  Crosshair,
  Eye,
  Flashlight,
  Footprints,
  Gamepad2,
  Gem,
  Gift,
  Heart,
  Map as MapIcon,
  Microscope,
  Palette,
  Globe,
  Joystick,
  KeyRound,
  Languages,
  Layers,
  Moon,
  Music,
  Orbit,
  Paintbrush,
  PenLine,
  Puzzle,
  Rocket,
  Route,
  Satellite,
  ShieldHalf,
  Sparkles,
  Type,
  Volleyball,
  Worm,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const GAME_ICONS: Record<string, LucideIcon> = {
  'siga-o-mestre': Music,
  memoria: Layers,
  'pega-presente': Gift,
  'limpa-tela': Sparkles,
  'esconde-esconde': Flashlight,
  'labirinto-cronometrado': KeyRound,
  'duelo-reflexo': Zap,
  'salto-ritmico': Footprints,
  guardia: ShieldHalf,
  'serpente-orbital': Worm,
  rebatedor: Volleyball,
  'pintura-territorio': Paintbrush,
  'desvio-infinito': Rocket,
  forca: Type,
  'forca-ingles': Languages,
  'forca-espanhol': Globe,
  noteco: CaseSensitive,
  'blocos-caindo': Blocks,
  'coleta-orbital': Gem,
  fliperama: Joystick,
  'campo-minado': Bomb,
  'astro-defensor': Orbit,
  'defesa-de-base': Castle,
  'pouso-lunar': Moon,
  'lancamento-orbital': Satellite,
};

export const SKILL_ICONS: Record<SkillId, LucideIcon> = {
  coordenacao: Crosshair,
  agilidade: Zap,
  atencao: Eye,
  memoria: Brain,
  logica: Puzzle,
  espacial: Compass,
  ritmo: Music,
  planejamento: Route,
  linguagem: PenLine,
  matematica: Calculator,
  idiomas: Languages,
  ciencias: Microscope,
  sociedade: MapIcon,
  socioemocional: Heart,
  artes: Palette,
};

/** Mistura uma cor hex com branco (t > 0) ou preto (t < 0). */
export function shade(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(t >= 0 ? c + (255 - c) * t : c * (1 + t)),
  );
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Gradiente do selo de uma cor: claro no alto, escuro embaixo. */
export const badgeGradient = (color: string) =>
  `linear-gradient(150deg, ${shade(color, 0.28)} 0%, ${color} 52%, ${shade(color, -0.32)} 100%)`;

/** Ilustração do jogo (/icones/<id>.webp, gerada no estilo do Guará). */
export const gameArtUrl = (gameId: string) => `/icones/${gameId}.webp`;

/** Ilustração do jogo, ou o selo com ícone se ela não carregar. */
export function GameArt({ gameId, size, className }: { gameId: string; size: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <GameBadge gameId={gameId} size={size * 0.75} className={className} plain />;
  return (
    <img
      src={gameArtUrl(gameId)}
      alt=""
      aria-hidden
      draggable={false}
      loading="lazy"
      onError={() => setFailed(true)}
      className={clsx('shrink-0 object-contain drop-shadow-[0_6px_6px_rgb(0_0_0/0.35)]', className)}
      style={{ width: size, height: size }}
    />
  );
}

/**
 * Ícone pequeno de um jogo (listas e tabelas): a ilustração num círculo claro; sem ela,
 * o selo com ícone de traço. `size` em px.
 */
export function GameBadge({
  gameId,
  size = 40,
  className,
  plain,
}: {
  gameId: string;
  size?: number;
  className?: string;
  plain?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const game = GAME_BY_ID[gameId];
  if (!plain && !failed) {
    return (
      <span
        aria-hidden
        className={clsx('relative inline-grid shrink-0 place-items-center overflow-hidden', className)}
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.3,
          background: badgeGradient(game?.color ?? '#4cc9f0'),
        }}
      >
        <img
          src={gameArtUrl(gameId)}
          alt=""
          draggable={false}
          loading="lazy"
          onError={() => setFailed(true)}
          style={{ width: size * 0.92, height: size * 0.92, objectFit: 'contain' }}
        />
      </span>
    );
  }
  const Icon = GAME_ICONS[gameId] ?? Gamepad2;
  const color = game?.color ?? '#4cc9f0';
  return (
    <span
      aria-hidden
      className={clsx(
        'relative inline-grid shrink-0 place-items-center overflow-hidden text-white',
        className,
      )}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: badgeGradient(color),
        boxShadow: `inset 0 ${size * 0.04}px 0 rgb(255 255 255 / 0.35), inset 0 -${size * 0.06}px 0 rgb(0 0 0 / 0.18), 0 ${size * 0.08}px ${size * 0.2}px -${size * 0.06}px rgb(0 0 0 / 0.5)`,
      }}
    >
      <Icon
        size={size * 0.52}
        strokeWidth={2.25}
        style={{ filter: 'drop-shadow(0 1px 1px rgb(0 0 0 / 0.25))' }}
      />
    </span>
  );
}

/** Ícone de uma habilidade num círculo com a cor dela (a cor só identifica; o texto fica em tinta). */
export function SkillIcon({
  skill,
  size = 22,
  className,
}: {
  skill: SkillId;
  size?: number;
  className?: string;
}) {
  const Icon = SKILL_ICONS[skill];
  const color = SKILL_INFO[skill].color;
  return (
    <span
      aria-hidden
      className={clsx('inline-grid shrink-0 place-items-center rounded-full text-white', className)}
      style={{
        width: size,
        height: size,
        background: badgeGradient(color),
        boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.3)',
      }}
    >
      <Icon size={size * 0.58} strokeWidth={2.4} />
    </span>
  );
}

/**
 * Figurinha do álbum: a ilustração em /figurinhas/<id>.webp (gerada no estilo do Guará) ou,
 * enquanto ela não existe, o emoji. `size` em px; `style` vale para os dois (ex.: a sombra
 * das figurinhas que faltam).
 */
export function StickerArt({
  id,
  emoji,
  size,
  className,
  style,
}: {
  id: string;
  emoji: string;
  size: number;
  className?: string;
  style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <span
        aria-hidden
        className={clsx('leading-none', className)}
        style={{ fontSize: size * 0.82, ...style }}
      >
        {emoji}
      </span>
    );
  return (
    <img
      src={`/figurinhas/${id}.webp`}
      alt=""
      aria-hidden
      draggable={false}
      loading="lazy"
      onError={() => setFailed(true)}
      className={clsx('shrink-0 object-contain', className)}
      style={{ width: size, height: size, ...style }}
    />
  );
}
