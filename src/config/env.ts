import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
  .object({
    BOT_TOKEN: z.string().min(1, 'BOT_TOKEN is required'),
    BOT_MODE: z.enum(['polling', 'webhook']).default('polling'),
    WEBHOOK_URL: z.string().url().optional(),

    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    DIRECT_URL: z.string().min(1).optional(),

    SUPABASE_URL: z.string().url().optional(),
    SUPABASE_SERVICE_KEY: z.string().optional(),
    SUPABASE_BUCKET: z.string().default('lovesync-media'),

    OPENWEATHER_API_KEY: z.string().optional(),
    TMDB_API_KEY: z.string().optional(),
    SPOTIFY_CLIENT_ID: z.string().optional(),
    SPOTIFY_CLIENT_SECRET: z.string().optional(),

    PORT: z.coerce.number().int().positive().default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  })
  .refine((cfg) => cfg.BOT_MODE !== 'webhook' || !!cfg.WEBHOOK_URL, {
    message: 'WEBHOOK_URL is required when BOT_MODE=webhook',
    path: ['WEBHOOK_URL'],
  });

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  â¢ ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    // Fail fast and loud before the bot ever boots.
    console.error(`â Invalid environment configuration:\n${issues}`);
    process.exit(1);
  }
  return parsed.data;
}

export const env = loadEnv();

export const hasWeather = (): boolean => !!env.OPENWEATHER_API_KEY;
export const hasStorage = (): boolean => !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY);
export const hasTmdb = (): boolean => !!env.TMDB_API_KEY;
