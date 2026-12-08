import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  AUTH_TOKEN_SECRET: z.string().min(32, 'AUTH_TOKEN_SECRET must be at least 32 characters.'),
  DEMO_AUTH_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /** Token lifetime in minutes. */
  TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(24 * 60).default(60),
});

export type AppConfig = z.output<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    // Report which variables are wrong, never their values.
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid API configuration. ${problems}`);
  }
  if (result.data.NODE_ENV === 'production' && result.data.DEMO_AUTH_ENABLED) {
    throw new Error('DEMO_AUTH_ENABLED must be false in production.');
  }
  return result.data;
}
