// Textos do Astro Defensor nos três idiomas (os comuns vêm de shared/text.ts).
import type { Localized } from '../core/i18n';
import type { Mode } from './engine';

export type AstroText = {
  name: string;
  mode: (label: string) => string;
  modes: Record<Mode, string>;
  goal: Record<Mode, (name: string) => string>;
  banner: Record<Mode, (name: string) => string>;
  nextMode: string;
  shield: string;
};

export const TEXT: Localized<AstroText> = {
  'pt-BR': {
    name: 'Astro Defensor',
    mode: (label) => `Modo ${label}`,
    modes: { classic: 'Clássico', defend: 'Defesa' },
    goal: {
      classic: () => 'Destrua os asteroides e limpe a tela.',
      defend: (name) => `Os asteroides vêm atrás de ${name}. Defenda-a!`,
    },
    banner: { classic: () => 'DESTRUA OS ASTEROIDES!', defend: (name) => `DEFENDA ${name.toUpperCase()}!` },
    nextMode: 'A próxima partida sorteia o modo de novo.',
    shield: 'ESCUDO',
  },
  en: {
    name: 'Astro Defender',
    mode: (label) => `${label} mode`,
    modes: { classic: 'Classic', defend: 'Defense' },
    goal: {
      classic: () => 'Destroy the asteroids and clear the screen.',
      defend: (name) => `The asteroids are coming for ${name}. Protect him!`,
    },
    banner: { classic: () => 'DESTROY THE ASTEROIDS!', defend: (name) => `PROTECT ${name.toUpperCase()}!` },
    nextMode: 'The next match draws the mode again.',
    shield: 'SHIELD',
  },
  es: {
    name: 'Astro Defensor',
    mode: (label) => `Modo ${label}`,
    modes: { classic: 'Clásico', defend: 'Defensa' },
    goal: {
      classic: () => 'Destruye los asteroides y limpia la pantalla.',
      defend: (name) => `Los asteroides van tras ${name}. ¡Protégela!`,
    },
    banner: {
      classic: () => '¡DESTRUYE LOS ASTEROIDES!',
      defend: (name) => `¡PROTEGE A ${name.toUpperCase()}!`,
    },
    nextMode: 'La próxima partida vuelve a sortear el modo.',
    shield: 'ESCUDO',
  },
};
