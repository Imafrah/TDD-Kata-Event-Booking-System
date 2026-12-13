import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export interface AppConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  dbPath: string;
  corsOrigin: string;
  seedAdminEmail: string;
  seedAdminPassword: string;
  seedAdminName: string;
  rateLimitWindowMs: number;
  authRateLimitMax: number;
  apiRateLimitMax: number;
}

export function loadConfig(): AppConfig {
  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const defaultDbPath = isVercel
    ? '/tmp/event-booking.db'
    : path.resolve(process.cwd(), 'data', 'event-booking.db');

  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-ticketpulse-jwt-secret-change-in-prod',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    dbPath: process.env.DB_PATH ?? defaultDbPath,
    corsOrigin: process.env.CORS_ORIGIN ?? (isVercel ? '*' : 'http://localhost:5173'),
    seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? 'admin@ticketpulse.com',
    seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123',
    seedAdminName: process.env.SEED_ADMIN_NAME ?? 'Platform Admin',
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000),
    authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX ?? 60),
    apiRateLimitMax: Number(process.env.API_RATE_LIMIT_MAX ?? 1000)
  };
}
