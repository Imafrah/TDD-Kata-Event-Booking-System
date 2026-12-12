import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, TestContext } from '../helpers/testContext.js';

describe('Events API (Integration)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestContext('events-int');
    adminToken = await ctx.createAdminAndGetToken();
    const user = await ctx.registerUserAndGetToken();
    userToken = user.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('allows admin to create an event and forbids regular users', async () => {
    const payload = {
      eventCode: 'CONC-101',
      name: 'Midnight Symphony',
      venue: 'Grand Opera House',
      category: 'concert',
      dateTime: futureDate(10),
      ticketPrice: 75,
      seatsAvailable: 200
    };

    const userAttempt = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(userAttempt.status).toBe(403);

    const adminAttempt = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(adminAttempt.status).toBe(201);
    expect(adminAttempt.body).toMatchObject({
      eventCode: 'CONC-101',
      name: 'Midnight Symphony',
      venue: 'Grand Opera House',
      category: 'concert',
      ticketPrice: 75,
      seatsAvailable: 200
    });
    expect(adminAttempt.body.id).toBeTypeOf('string');
  });

  it('rejects duplicate event codes on creation and update with 409', async () => {
    const e1 = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQUE-01',
        name: 'First Event',
        venue: 'Hall 1',
        category: 'conference',
        dateTime: futureDate(5),
        ticketPrice: 25,
        seatsAvailable: 50
      });
    expect(e1.status).toBe(201);

    const dup = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'unique-01',
        name: 'Duplicate Code Event',
        venue: 'Hall 2',
        category: 'conference',
        dateTime: futureDate(6),
        ticketPrice: 30,
        seatsAvailable: 50
      });
    expect(dup.status).toBe(409);

    const e2 = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQUE-02',
        name: 'Second Event',
        venue: 'Hall 2',
        category: 'sports',
        dateTime: futureDate(7),
        ticketPrice: 40,
        seatsAvailable: 60
      });

    const dupUpdate = await request(ctx.app)
      .put(`/api/events/${e2.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'UNIQUE-01' });
    expect(dupUpdate.status).toBe(409);
  });

  it('GET /api/events returns only upcoming events sorted chronologically', async () => {
    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-01',
        name: 'Yesterday Show',
        venue: 'Old Theater',
        category: 'theatre',
        dateTime: pastDate(2),
        ticketPrice: 20,
        seatsAvailable: 10
      });

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-02',
        name: 'Later Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: futureDate(20),
        ticketPrice: 60,
        seatsAvailable: 100
      });

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-01',
        name: 'Sooner Conference',
        venue: 'Expo Hall',
        category: 'conference',
        dateTime: futureDate(3),
        ticketPrice: 120,
        seatsAvailable: 80
      });

    const res = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].eventCode).toBe('FUT-01');
    expect(res.body[1].eventCode).toBe('FUT-02');
  });

  it('GET /api/events/search filters by name, venue, category, date range, and price range', async () => {
    const d5 = futureDate(5);
    const d15 = futureDate(15);
    const d30 = futureDate(30);

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'S-1',
        name: 'Jazz Under Stars',
        venue: 'Blue Note Club',
        category: 'concert',
        dateTime: d5,
        ticketPrice: 45,
        seatsAvailable: 50
      });

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'S-2',
        name: 'AI DevCon',
        venue: 'Metro Convention Center',
        category: 'conference',
        dateTime: d15,
        ticketPrice: 250,
        seatsAvailable: 300
      });

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'S-3',
        name: 'Championship Finals',
        venue: 'National Stadium',
        category: 'sports',
        dateTime: d30,
        ticketPrice: 90,
        seatsAvailable: 500
      });

    // Search by name
    const byName = await request(ctx.app)
      .get('/api/events/search?name=jazz')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body).toHaveLength(1);
    expect(byName.body[0].eventCode).toBe('S-1');

    // Search by venue & category
    const byVenueCat = await request(ctx.app)
      .get('/api/events/search?venue=convention&category=conference')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenueCat.status).toBe(200);
    expect(byVenueCat.body).toHaveLength(1);
    expect(byVenueCat.body[0].eventCode).toBe('S-2');

    // Search by price range
    const byPrice = await request(ctx.app)
      .get('/api/events/search?minPrice=40&maxPrice=100')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPrice.status).toBe(200);
    expect(byPrice.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['S-1', 'S-3']);

    // Search by date range
    const byDate = await request(ctx.app)
      .get(`/api/events/search?startDate=${encodeURIComponent(futureDate(10))}&endDate=${encodeURIComponent(futureDate(20))}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDate.status).toBe(200);
    expect(byDate.body).toHaveLength(1);
    expect(byDate.body[0].eventCode).toBe('S-2');
  });

  it('allows admin to update and delete an event, and forbids regular users', async () => {
    const created = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UPD-1',
        name: 'Original Title',
        venue: 'Old Venue',
        category: 'theatre',
        dateTime: futureDate(8),
        ticketPrice: 55,
        seatsAvailable: 40
      });

    const eventId = created.body.id;

    const userUpdate = await request(ctx.app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked Title' });
    expect(userUpdate.status).toBe(403);

    const adminUpdate = await request(ctx.app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Title', ticketPrice: 65 });
    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.name).toBe('Updated Title');
    expect(adminUpdate.body.ticketPrice).toBe(65);

    const userDelete = await request(ctx.app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDelete.status).toBe(403);

    const adminDelete = await request(ctx.app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDelete.status).toBe(200);

    const listAfter = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listAfter.body).toHaveLength(0);
  });
});
