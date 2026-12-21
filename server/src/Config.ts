import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JELLYFIN_URL: z.url(),
  SUPERADMINS: z.string().default('evilo').transform((value) => value.split(',')),
  SESSION_DAYS: z.coerce.number().int().positive().default(30),
  COOKIE_SECURE: z.enum(['true', 'false']).default('true').transform((value) => value === 'true'),
  CATALOG_FILE: z.string().min(1),
  IMAGES_DIR: z.string().min(1),
  CATALOG_POLL_SECONDS: z.coerce.number().int().positive().default(60),
  TMDB_API_KEY: z.string().default(''),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
});

export type Config = z.infer<typeof schema>;

export function LoadConfig(env: NodeJS.ProcessEnv): Config {
  return schema.parse(env);
}
