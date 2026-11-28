import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Carrega o .env local (no Railway, as variáveis já vêm injetadas em process.env)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL é obrigatória nas variáveis de ambiente'),
  DATABASE_SSL: z.enum(['true', 'false', 'auto']).default('auto'),
  PORT: z.coerce.number().int().positive().optional(),
  API_PORT: z.coerce.number().int().positive().optional(),
  API_HOST: z.string().default('0.0.0.0'),
  CORS_ORIGIN: z.string().default('http://localhost:8081'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET deve ter pelo menos 32 caracteres por segurança'),
  JWT_EXPIRES_IN: z.string().default('30m'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    '❌ Erro nas variáveis de ambiente:',
    parsed.error.flatten().fieldErrors
  );
  process.exit(1);
}

function shouldUseDatabaseSsl(
  databaseUrl: string,
  sslMode: 'true' | 'false' | 'auto',
  nodeEnv: string
): boolean {
  if (sslMode === 'true') return true;
  if (sslMode === 'false') return false;

  if (databaseUrl.includes('sslmode=require')) return true;

  try {
    const parsedUrl = new URL(databaseUrl);
    const host = parsedUrl.hostname.toLowerCase();
    const isLocalOrPrivateInternal =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === 'postgres' ||
      host.endsWith('.railway.internal');

    if (isLocalOrPrivateInternal) return false;
    return nodeEnv === 'production' || host.includes('.');
  } catch {
    return nodeEnv === 'production';
  }
}

const raw = parsed.data;

export const env = {
  ...raw,
  // Railway injeta PORT automaticamente; localmente aceita API_PORT ou 3333
  port: raw.PORT ?? raw.API_PORT ?? 3333,
  useDbSsl: shouldUseDatabaseSsl(raw.DATABASE_URL, raw.DATABASE_SSL, raw.NODE_ENV),
};
