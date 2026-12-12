import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../../src/app.js';
import { AppDatabase } from '../../src/db/database.js';
import { SqliteUserRepository } from '../../src/repositories/sqliteUserRepository.js';
import { AuthService } from '../../src/services/authService.js';

export interface TestContext {
  dbPath: string;
  db: AppDatabase;
  app: Express;
  cleanup: () => void;
  createAdminAndGetToken: () => Promise<string>;
  registerUserAndGetToken: (email?: string, name?: string) => Promise<{ token: string; userId: string }>;
}

export function createTestContext(prefix = 'event-booking'): TestContext {
  const dbPath = path.join(os.tmpdir(), `${prefix}-${Date.now()}-${Math.random()}.db`);
  const db = new AppDatabase(dbPath);
  const jwtSecret = 'test-jwt-secret-key';
  const app = createApp(db, { jwtSecret, jwtExpiresIn: '1h' });

  const cleanup = () => {
    db.close();
    for (const suffix of ['', '-wal', '-shm']) {
      const file = `${dbPath}${suffix}`;
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    }
  };

  const createAdminAndGetToken = async (): Promise<string> => {
    const userRepo = new SqliteUserRepository(db);
    const authService = new AuthService(userRepo, jwtSecret, '1h');
    await authService.ensureUser({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'AdminPassword123',
      role: 'admin'
    });
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'AdminPassword123'
    });
    return loginRes.body.token as string;
  };

  const registerUserAndGetToken = async (
    email = `user-${Math.random().toString(36).slice(2)}@test.com`,
    name = 'Regular User'
  ): Promise<{ token: string; userId: string }> => {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'UserPassword123'
    });
    return { token: res.body.token as string, userId: res.body.user.id as string };
  };

  return {
    dbPath,
    db,
    app,
    cleanup,
    createAdminAndGetToken,
    registerUserAndGetToken
  };
}
