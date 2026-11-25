// Testes de ponta a ponta (Playwright): sobem a API com um banco PGlite novo (sem a demonstração) e o site
// no Vite, em portas próprias, e percorrem o caminho de verdade: criança entra pela turma, joga, e a
// partida aparece no painel da escola. Rodar: `pnpm --filter @portal/web test:e2e` (ver README).
import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3101;
const WEB_PORT = 5174;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      // banco novo a cada execução (a pasta é apagada antes de subir)
      command: 'rm -rf .data/e2e && pnpm exec tsx src/server.ts',
      cwd: '../api',
      port: API_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        PORT: String(API_PORT),
        PGLITE_DIR: '.data/e2e',
        DATABASE_URL: '',
        SEED_DEMO: 'false',
        LOG_LEVEL: 'warn',
        PUBLIC_WEB_URL: `http://localhost:${WEB_PORT}`,
        WEB_ORIGIN: `http://localhost:${WEB_PORT}`,
        MAX_SIGNUPS_PER_IP_PER_DAY: '1000',
        AUTH_RATE_LIMIT_PER_MINUTE: '1000',
        SMTP_URL: '',
      },
    },
    {
      command: `pnpm exec vite --port ${WEB_PORT} --strictPort`,
      port: WEB_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { VITE_API_PROXY: `http://localhost:${API_PORT}` },
    },
  ],
});
