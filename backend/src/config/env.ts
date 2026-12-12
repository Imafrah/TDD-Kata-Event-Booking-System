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
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-ticketpulse-jwt-secret-change-in-prod',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'event-booking.db'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? 'admin@ticketpulse.com',
    seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123',
    seedAdminName: process.env.SEED_ADMIN_NAME ?? 'Platform Admin'
  };
}
