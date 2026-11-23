// Cores e fontes dos jogos de conteúdo (as do portal: noite, dourado, Russo One + Inter).
export const T = {
  night: '#0b1026',
  night2: '#121a3a',
  night3: '#1b2550',
  line: '#2c3a78',
  ink: '#eef2ff',
  muted: '#aab4dc',
  gold: '#ffcc00',
  gold2: '#ffb300',
  go: '#2ee59d',
  hot: '#ff5a5a',
  sky: '#4cc9f0',
  violet: '#9b7bff',
  display: "'Russo One', system-ui, sans-serif",
  sans: "'Inter', system-ui, sans-serif",
  /** Letra de escola (bastão), para alfabetização. */
  school: "'Andika', 'Comic Neue', 'Inter', system-ui, sans-serif",
};

/** Estilos com animação (injetados uma vez pelo LearnGame). */
export const LEARN_CSS = `
@keyframes lg-pop { 0% { transform: scale(.85); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes lg-shake { 0%,100% { transform: translateX(0) } 25%,75% { transform: translateX(-8px) } 50% { transform: translateX(8px) } }
@keyframes lg-glow { 0%,100% { box-shadow: 0 0 0 4px rgba(46,229,157,.9), 0 0 22px 4px rgba(46,229,157,.6) } 50% { box-shadow: 0 0 0 4px rgba(46,229,157,.5), 0 0 8px 2px rgba(46,229,157,.3) } }
@keyframes lg-burst { 0% { transform: scale(.4); opacity: 0 } 40% { transform: scale(1.15); opacity: 1 } 100% { transform: scale(1); opacity: 0 } }
@keyframes lg-pulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.12) } }
@keyframes lg-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
.lg-pop { animation: lg-pop .35s cubic-bezier(.2,1.4,.4,1) both }
.lg-shake { animation: lg-shake .4s ease-in-out }
.lg-glow { animation: lg-glow 1.2s ease-in-out infinite }
.lg-burst { animation: lg-burst .9s ease-out forwards }
.lg-pulse { animation: lg-pulse .5s ease-in-out }
.lg-btn { transition: transform .12s, box-shadow .12s, opacity .2s; -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none; -webkit-user-select: none }
.lg-btn:active:not(:disabled) { transform: translateY(3px) }
@media (prefers-reduced-motion: reduce) { .lg-pop, .lg-shake, .lg-glow, .lg-burst, .lg-pulse { animation: none } }
`;
