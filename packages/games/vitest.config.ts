import { defineConfig } from 'vitest/config';

// Os motores são puros (sem DOM); os testes de jogabilidade rodam pilotos automáticos longos.
export default defineConfig({ test: { include: ['src/**/*.test.ts'], testTimeout: 120_000, pool: 'forks' } });
