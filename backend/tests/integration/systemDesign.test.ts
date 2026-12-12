import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../src/app.js';
import { AppDatabase } from '../../src/db/database.js';
import { SqliteUserRepository } from '../../src/repositories/sqliteUserRepository.js';
import { AuthService } from '../../src/services/authService.js';

describe('System Design: Idempotency, Rate Limiting & Observability (Integration)', () => {
  let dbPath: string;
  let db: AppDatabase;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `sysdesign-${Date.now()}-${Math.random()}.db`);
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

  async function setupUsers(app: ReturnType<typeof createApp>) {
    const userRepo = new SqliteUserRepository(db);
    const authService = new AuthService(userRepo, 'test-secret', '1h');
    await authService.ensureUser({
      name: 'Admin',
      email: 'admin@sd.com',
      password: 'Password123',
      role: 'admin'
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@sd.com',
      password: 'Password123'
    });
    const userReg = await request(app).post('/api/auth/register').send({
      name: 'Member',
      email: 'member@sd.com',
      password: 'Password123'
    });
    return {
      adminToken: adminLogin.body.token as string,
      userToken: userReg.body.token as string
    };
  }

  it('guarantees idempotent booking when Idempotency-Key is retried and rejects payload mismatch', async () => {
    const app = createApp(db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h' });
    const { adminToken, userToken } = await setupUsers(app);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'IDEMP-01',
        name: 'Idempotent Concert',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 100,
        seatsAvailable: 10
      });
    const eventId = eventRes.body.id as string;

    // First request with Idempotency-Key
    const first = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', 'req-key-123')
      .send({ tickets: 2 });

    expect(first.status).toBe(201);
    expect(first.body.tickets).toBe(2);

    // Retry with the exact same Idempotency-Key and payload -> returns original booking, no extra deduction
    const retry = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', 'req-key-123')
      .send({ tickets: 2 });

    expect(retry.status).toBe(201);
    expect(retry.body.id).toBe(first.body.id);
    expect(retry.headers['x-idempotent-replay']).toBe('true');

    // Seats should only be deducted once (10 - 2 = 8)
    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfter.body[0].seatsAvailable).toBe(8);

    // Reusing the same key with a different payload must be rejected with 409 Conflict
    const mismatch = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', 'req-key-123')
      .send({ tickets: 4 });
    expect(mismatch.status).toBe(409);
  });

  it('enforces rate limiting with 429 Too Many Requests and Retry-After header', async () => {
    const app = createApp(db, {
      jwtSecret: 'test-secret',
      jwtExpiresIn: '1h',
      authRateLimitMax: 3,
      rateLimitWindowMs: 60_000
    });

    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@sd.com',
        password: 'wrong'
      });
      expect(res.status).toBe(401);
      expect(res.headers['x-ratelimit-limit']).toBe('3');
    }

    const blocked = await request(app).post('/api/auth/login').send({
      email: 'nobody@sd.com',
      password: 'wrong'
    });
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeTruthy();
    expect(blocked.body.error).toMatch(/too many requests/i);
  });

  it('attaches X-Request-Id, reports DB readiness in /api/health, and exposes admin-only /api/metrics', async () => {
    const app = createApp(db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h' });
    const { adminToken, userToken } = await setupUsers(app);

    const healthRes = await request(app)
      .get('/api/health')
      .set('X-Request-Id', 'trace-abc-99');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['x-request-id']).toBe('trace-abc-99');
    expect(healthRes.body).toMatchObject({
      status: 'ok',
      database: 'connected'
    });
    expect(healthRes.body.uptimeSeconds).toBeTypeOf('number');

    // Regular user cannot read /api/metrics
    const userMetrics = await request(app)
      .get('/api/metrics')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userMetrics.status).toBe(403);

    // Trigger cache miss + cache hit
    await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);

    const adminMetrics = await request(app)
      .get('/api/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminMetrics.status).toBe(200);
    expect(adminMetrics.body.totalRequests).toBeGreaterThanOrEqual(4);
    expect(adminMetrics.body.cache.hits).toBeGreaterThanOrEqual(1);
    expect(adminMetrics.body.cache.misses).toBeGreaterThanOrEqual(1);
  });
});
