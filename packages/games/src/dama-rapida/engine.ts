// Dama Rápida: a Dama num tabuleiro 6×6 com 6 peças de cada lado, para 5–7 anos. Usa o
// motor da Dama (dama/engine.ts) com a variante 'rapida': partidas curtas, só a captura
// obrigatória nos níveis 1–2 (a lei da maioria entra no nível 3), desfazer sempre liberado.
export { RULES } from '../dama/engine';

/** A variante da Dama que este jogo usa. */
export const VARIANT = 'rapida' as const;
