import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../src/app.js';
import { AppDatabase } from '../../src/db/database.js';

describe('Auth API (Integration)', () => {
  let dbPath: string;
  let db: AppDatabase;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `event-booking-auth-${Date.now()}-${Math.random()}.db`);
    db = new AppDatabase(dbPath);
  });

  afterEach(() => {
    db.close();
    for (const suffix of ['', '-wal', '-shm']) {
      const file = `${dbPath}${suffix}`;
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    }
  });

  it('POST /api/auth/register creates a new user and returns a JWT', async () => {
    const app = createApp(db);

    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123'
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user'
    });
    expect(res.body.user.id).toBeTypeOf('string');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register returns 409 when email already exists', async () => {
    const app = createApp(db);

    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123'
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Jane Two',
      email: 'JANE@example.com',
      password: 'Password456'
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error).toBeTruthy();
  });

  it('POST /api/auth/register returns 400 on invalid input', async () => {
    const app = createApp(db);

    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'invalid-email',
      password: '12'
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('POST /api/auth/login returns 200 with JWT on valid credentials', async () => {
    const app = createApp(db);

    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123'
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'Password123'
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTypeOf('string');
    expect(loginRes.body.user.email).toBe('jane@example.com');
  });

  it('POST /api/auth/login returns 401 on wrong password or unknown user', async () => {
    const app = createApp(db);

    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123'
    });

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'WrongPassword'
    });
    expect(wrongPass.status).toBe(401);

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'ghost@example.com',
      password: 'Password123'
    });
    expect(unknownUser.status).toBe(401);
  });

  it('rejects protected routes without a valid Bearer token', async () => {
    const app = createApp(db);

    const noAuth = await request(app).get('/api/events');
    expect(noAuth.status).toBe(401);

    const badAuth = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(badAuth.status).toBe(401);
  });
});
