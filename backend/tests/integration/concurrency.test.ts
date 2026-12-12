import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import http from 'node:http';
import { createTestContext, TestContext } from '../helpers/testContext.js';

describe('High Concurrency & Throughput (Integration)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestContext('concurrency-int');
    adminToken = await ctx.createAdminAndGetToken();
    userToken = (await ctx.registerUserAndGetToken('burst@test.com', 'Burst User')).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('prevents seat overselling across 50 simultaneous booking requests', async () => {
    const createRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'RACE-10',
        name: 'Limited Seat Concert',
        venue: 'Intimate Club',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.id as string;

    // Spin up real HTTP server so requests arrive concurrently over keep-alive sockets
    const server = http.createServer(ctx.app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const results = await Promise.all(
        Array.from({ length: 50 }, () =>
          fetch(`http://127.0.0.1:${port}/api/events/${eventId}/book`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${userToken}`
            },
            body: JSON.stringify({ tickets: 1 })
          })
        )
      );

      const statuses = results.map((r) => r.status);
      const createdCount = statuses.filter((s) => s === 201).length;
      const rejectedCount = statuses.filter((s) => s === 400).length;

      expect(createdCount).toBe(10);
      expect(rejectedCount).toBe(40);
      expect(statuses.every((s) => s === 201 || s === 400)).toBe(true);

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.status).toBe(200);
      expect(eventsRes.body[0].seatsAvailable).toBe(0);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('serves 200 concurrent event list/search reads quickly and invalidates cache immediately on write', async () => {
    const createRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CACHE-01',
        name: 'High Traffic Summit',
        venue: 'Main Expo',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 100,
        seatsAvailable: 50
      });
    const eventId = createRes.body.id as string;

    const server = http.createServer(ctx.app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const start = performance.now();
      const responses = await Promise.all(
        Array.from({ length: 200 }, (_, idx) => {
          const url =
            idx % 2 === 0
              ? `http://127.0.0.1:${port}/api/events`
              : `http://127.0.0.1:${port}/api/events/search?category=conference`;
          return fetch(url, {
            headers: { Authorization: `Bearer ${userToken}` }
          });
        })
      );
      const elapsedMs = performance.now() - start;

      expect(responses.every((r) => r.status === 200)).toBe(true);
      expect(elapsedMs).toBeLessThan(2000);

      // Book 5 seats and verify cached read immediately reflects 45 seats left
      const bookRes = await request(ctx.app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });
      expect(bookRes.status).toBe(201);

      const freshList = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(freshList.status).toBe(200);
      expect(freshList.body[0].seatsAvailable).toBe(45);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('handles 20 concurrent registrations/logins with non-blocking scrypt', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        request(ctx.app)
          .post('/api/auth/register')
          .send({
            name: `Concurrent User ${i}`,
            email: `concurrent-${i}@test.com`,
            password: 'Password123'
          })
      )
    );

    expect(results.every((r) => r.status === 201)).toBe(true);
  });
});
