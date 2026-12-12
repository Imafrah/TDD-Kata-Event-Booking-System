import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, TestContext } from '../helpers/testContext.js';

describe('Bookings API (Integration)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let user1Token: string;
  let user2Token: string;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestContext('bookings-int');
    adminToken = await ctx.createAdminAndGetToken();
    user1Token = (await ctx.registerUserAndGetToken('u1@test.com', 'User One')).token;
    user2Token = (await ctx.registerUserAndGetToken('u2@test.com', 'User Two')).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function createSampleEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        name: 'Tech Conference',
        venue: 'City Hall',
        category: 'conference',
        dateTime: futureDate(7),
        ticketPrice: 120,
        seatsAvailable: 10,
        ...overrides
      });
    return res.body;
  }

  it('POST /api/events/:id/book books tickets, records totalPrice at booking time, and decrements seats', async () => {
    const event = await createSampleEvent({ ticketPrice: 80, seatsAvailable: 10 });

    const bookRes = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body).toMatchObject({
      eventId: event.id,
      tickets: 3,
      totalPrice: 240,
      status: 'confirmed'
    });
    expect(bookRes.body.bookedAt).toBeTypeOf('string');

    // Update event ticket price afterwards; existing booking must retain price at time of booking
    await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 150 });

    const myBookings = await request(ctx.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body).toHaveLength(1);
    expect(myBookings.body[0].totalPrice).toBe(240);

    const eventsRes = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(eventsRes.body[0].seatsAvailable).toBe(7);
  });

  it('rejects invalid ticket counts (0, negative, decimal, exceeding seats) without changing seats', async () => {
    const event = await createSampleEvent({ seatsAvailable: 5 });

    for (const badTickets of [0, -1, 2.5, 6, 'two']) {
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: badTickets });
      expect(res.status).toBe(400);
    }

    const eventsRes = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(eventsRes.body[0].seatsAvailable).toBe(5);
  });

  it('rejects booking an event whose dateTime has already passed', async () => {
    const pastEvent = await createSampleEvent({ dateTime: pastDate(1), seatsAvailable: 20 });

    const res = await request(ctx.app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past/i);
  });

  it('POST /api/events/:id/add-seats allows admin to add seats and forbids regular users', async () => {
    const event = await createSampleEvent({ seatsAvailable: 10 });

    const userAttempt = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ seats: 50 });
    expect(userAttempt.status).toBe(403);

    const adminAttempt = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(adminAttempt.status).toBe(200);
    expect(adminAttempt.body.seatsAvailable).toBe(60);
  });

  it('GET /api/bookings/me returns only the logged-in user bookings', async () => {
    const event = await createSampleEvent({ seatsAvailable: 20 });

    await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2 });

    await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ tickets: 4 });

    const u1Bookings = await request(ctx.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(u1Bookings.status).toBe(200);
    expect(u1Bookings.body).toHaveLength(1);
    expect(u1Bookings.body[0].tickets).toBe(2);
    expect(u1Bookings.body[0].event.name).toBe('Tech Conference');
  });

  it('POST /api/bookings/:id/cancel enforces owner-only, returns seats, and rejects double cancel', async () => {
    const event = await createSampleEvent({ seatsAvailable: 10 });

    const bookRes = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.id;

    // Another user cannot cancel
    const otherUserCancel = await request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(otherUserCancel.status).toBe(403);

    // Owner cancels
    const cancelRes = await request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');

    // Seats returned
    const eventsAfterCancel = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(eventsAfterCancel.body[0].seatsAvailable).toBe(10);

    // Cannot cancel twice
    const doubleCancel = await request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(doubleCancel.status).toBe(409);
  });

  it('prevents cancelling a booking after the event has started', async () => {
    const event = await createSampleEvent({ dateTime: futureDate(2), seatsAvailable: 10 });
    const bookRes = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2 });

    // Simulate time passing by updating event dateTime to the past
    await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dateTime: pastDate(1) });

    const cancelRes = await request(ctx.app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelRes.status).toBe(400);
  });
});
