/**
 * Armazenamento efêmero em memória com validade: state do OAuth, tickets do WebSocket e convites.
 * O jogo roda numa instância só (partidas ao vivo ficam na memória do processo; ver DECISIONS.md).
 */
export class MemoryStore {
  private kv = new Map<string, { v: string; exp: number | null }>();
  constructor(private readonly now: () => number = Date.now) {}
  private alive(key: string) {
    const e = this.kv.get(key);
    if (!e) return undefined;
    if (e.exp !== null && e.exp <= this.now()) {
      this.kv.delete(key);
      return undefined;
    }
    return e;
  }
  get(key: string): string | null {
    return this.alive(key)?.v ?? null;
  }
  set(key: string, value: string, ttlMs?: number) {
    this.kv.set(key, { v: value, exp: ttlMs ? this.now() + ttlMs : null });
  }
  /** Lê e apaga (uso único). */
  take(key: string): string | null {
    const v = this.alive(key)?.v ?? null;
    this.kv.delete(key);
    return v;
  }
  del(key: string) {
    this.kv.delete(key);
  }
  /** Limpa entradas vencidas (chamado de tempos em tempos). */
  sweep() {
    for (const k of [...this.kv.keys()]) this.alive(k);
  }
}
