import { z } from 'zod';

const bool = z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true' || v === '1');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3001),
  HOST: z.string().default('0.0.0.0'),
  /** postgres://... em produção; vazio = PGlite embutido (dev/test). */
  DATABASE_URL: z.string().optional(),
  PGLITE_DIR: z.string().optional(),
  JWT_SECRET: z.string().min(16).default('dev-secret-change-me-please-0123456789'),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  PUBLIC_WEB_URL: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: bool.default(false),
  /** Conta de administração da plataforma (senha fica só na variável). */
  ADMIN_EMAIL: z.string().trim().toLowerCase().email().default('admin@guaragames.local'),
  ADMIN_PASSWORD: z.string().min(8).default('admin12345'),
  /** Novos cadastros de escolas/famílias pelo site (desligue para só a administração criar). */
  SIGNUP_OPEN: bool.default(true),
  /** Banco vazio: cria uma escola e uma família de demonstração com partidas simuladas. */
  SEED_DEMO: bool.default(true),
  /** Servidor de e-mail do resumo semanal: smtp(s)://usuario:senha@host:porta. Vazio = não envia. */
  SMTP_URL: z.string().optional(),
  /** Remetente dos e-mails (precisa ser aceito pelo servidor SMTP). */
  MAIL_FROM: z.string().default('GuaráGames <nao-responda@guaragames.local>'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  MAX_SIGNUPS_PER_IP_PER_DAY: z.coerce.number().int().default(10),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().default(600),
  AUTH_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().default(20),
});

export type Config = z.infer<typeof schema>;

/** Carrega `.env` do diretório atual, se existir. Variáveis já definidas no ambiente têm prioridade. */
export function loadDotEnv(path = '.env') {
  try {
    process.loadEnvFile(path);
  } catch {
    /* sem .env: usa apenas o ambiente */
  }
}

export function loadConfig(
  env: Record<string, string | undefined> = process.env,
  overrides: Partial<Config> = {},
): Config {
  const cfg = { ...schema.parse(env), ...overrides };
  if (cfg.NODE_ENV === 'production') {
    // a demonstração (logins públicos do README) só nasce em produção se pedida de forma explícita
    // (o ambiente de apresentação); sem a variável, fica desligada
    if (env.SEED_DEMO === undefined && overrides.SEED_DEMO === undefined) cfg.SEED_DEMO = false;
    if (cfg.JWT_SECRET.startsWith('dev-secret'))
      throw new Error('JWT_SECRET precisa ser definido em produção');
    if (cfg.ADMIN_PASSWORD === 'admin12345')
      throw new Error('ADMIN_PASSWORD padrão não pode ser usado em produção');
  }
  return cfg;
}
