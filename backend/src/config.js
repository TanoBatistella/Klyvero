import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const flag = (value, fallback = false) => (value === undefined ? fallback : ['1', 'true', 'yes'].includes(value.toLowerCase()));

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  isProduction,
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL || 'postgres://klyvero:klyvero@localhost:5433/klyvero',
  databaseSsl: flag(process.env.DATABASE_SSL),
  corsOrigin: process.env.CORS_ORIGIN?.split(',').map((s) => s.trim()) ?? true,
  sessionDays: Number(process.env.SESSION_DAYS) || 30,
  autoInitDb: flag(process.env.AUTO_INIT_DB, isProduction),
  demoMode: flag(process.env.DEMO_MODE),
  demoIdleHours: Number(process.env.DEMO_IDLE_HOURS) || 6,
  demoMaxSpaces: Number(process.env.DEMO_MAX_SPACES) || 200,
  staticDir: process.env.STATIC_DIR
    ?? (isProduction ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist') : null),
};

export function sslOption(connectionString) {
  if (!config.databaseSsl) return undefined;
  const host = new URL(connectionString).hostname;
  return host === 'localhost' || host === '127.0.0.1' ? undefined : { rejectUnauthorized: false };
}
