// Aleatoriedade com semente e formatação, comuns aos motores dos minijogos. Puro:
// pode ser importado pelos engine.ts e pelos testes.

/** Gerador mulberry32: a mesma semente dá a mesma sequência (labirinto, relevo, percurso "Repetir"). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semente nova (inteiro positivo de 31 bits). */
export function newSeed(rng: () => number = Math.random): number {
  return Math.floor(rng() * 0x7fffffff) + 1;
}

/** Segundos → "mm:ss.cc". */
export function formatTime(seconds: number): string {
  const cs = Math.max(0, Math.round(seconds * 100));
  const m = Math.floor(cs / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}
